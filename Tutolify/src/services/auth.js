import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { usernameHash } from './credentials.js';

const dummyHash = bcrypt.hash(randomBytes(32).toString('base64'), 12);
const genericError = { status: 401, error: 'Usuario o contraseña incorrectos' };
const lockedError = { status: 423, error: 'Cuenta bloqueada temporalmente. Intenta más tarde.' };

export async function audit(conn, usuarioId, evento, ip) {
  await conn.execute('INSERT INTO bitacora_seguridad (usuario_id, evento, ip) VALUES (?, ?, ?)', [usuarioId, evento, ip || '']);
}

export async function authenticate(pool, config, usuario, contrasena, ip) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[user]] = await conn.execute(`SELECT u.id, u.password_hash, u.intentos_fallidos,
      u.bloqueado_hasta, u.activo, r.nombre AS rol, t.id AS tutor_id, t.nombre_completo
      FROM usuarios u JOIN roles r ON r.id = u.rol_id
      LEFT JOIN tutores t ON t.usuario_id = u.id WHERE u.usuario_hash = ? FOR UPDATE`,
      [usernameHash(usuario, config)]);
    const blockedUntil = user?.bloqueado_hasta ? Date.parse(user.bloqueado_hasta.replace(' ', 'T') + 'Z') : 0;
    if (user && blockedUntil > Date.now()) {
      await conn.commit();
      return lockedError;
    }
    // También ejecuta bcrypt cuando el usuario no existe.
    const matches = await bcrypt.compare(contrasena, user?.password_hash || await dummyHash);
    if (!user || !user.activo || user.rol !== 'tutor' || !user.tutor_id || !matches) {
      await audit(conn, user?.id || null, 'login_fallido', ip);
      let locked = false;
      if (user && user.activo) {
        const attempts = (blockedUntil ? 0 : user.intentos_fallidos) + 1;
        locked = attempts >= config.maxLoginAttempts;
        await conn.execute('UPDATE usuarios SET intentos_fallidos = ?, bloqueado_hasta = ? WHERE id = ?',
          [attempts, locked ? new Date(Date.now() + config.lockoutMs) : null, user.id]);
        if (locked) await audit(conn, user.id, 'bloqueo', ip);
      }
      await conn.commit();
      return locked ? lockedError : genericError;
    }
    await conn.execute('UPDATE usuarios SET intentos_fallidos = ?, bloqueado_hasta = ?, ultimo_acceso = ? WHERE id = ?', [0, null, new Date(), user.id]);
    await audit(conn, user.id, 'login_correcto', ip);
    await conn.commit();
    return { tutor: { id: user.tutor_id, usuarioId: user.id, nombre: user.nombre_completo } };
  } catch (error) { await conn.rollback(); throw error; }
  finally { conn.release(); }
}
