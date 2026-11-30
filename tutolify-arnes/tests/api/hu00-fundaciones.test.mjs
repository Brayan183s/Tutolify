import { appFileURL } from '../helpers/app-path.mjs';
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { resetTestDatabase, startApp } from '../helpers/api.mjs';

let context;
before(async () => { resetTestDatabase(); context = await startApp(); });
after(async () => { if (context) await context.close(); });

test('T-HU00-01 conecta exclusivamente a pruebas y existen las once tablas', async () => {
  const [[database]] = await context.pool.execute('SELECT DATABASE() AS nombre');
  assert.equal(database.nombre, 'tutolify_test');
  const [tables] = await context.pool.execute(
    'SELECT TABLE_NAME AS nombre FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()',
  );
  assert.deepEqual(tables.map(row => row.nombre).sort(), [
    'roles', 'usuarios', 'tutores', 'carreras', 'alumnos', 'fichas_identificacion',
    'tutorias', 'areas_apoyo', 'canalizaciones', 'bitacora_seguridad', 'sesiones',
  ].sort());
});

test('T-HU00-02 seed con 3 tutores, 24 alumnos, 5 carreras, 5 áreas y 2 roles', async () => {
  const [[counts]] = await context.pool.execute(`SELECT
    (SELECT COUNT(id) FROM tutores) AS tutores,
    (SELECT COUNT(id) FROM alumnos) AS alumnos,
    (SELECT COUNT(id) FROM carreras) AS carreras,
    (SELECT COUNT(id) FROM areas_apoyo) AS areas,
    (SELECT COUNT(id) FROM roles) AS roles`);
  assert.deepEqual(counts, { tutores: 3, alumnos: 24, carreras: 5, areas: 5, roles: 2 });
  const [groups] = await context.pool.execute('SELECT tutor_id, COUNT(id) AS cantidad FROM alumnos GROUP BY tutor_id');
  assert.equal(groups.length, 3);
  assert.ok(groups.every(row => row.cantidad === 8));
  const [[records]] = await context.pool.execute(`SELECT
    (SELECT COUNT(id) FROM tutorias WHERE eliminado_en IS NULL) AS tutorias,
    (SELECT COUNT(id) FROM canalizaciones WHERE eliminado_en IS NULL) AS canalizaciones,
    (SELECT COUNT(id) FROM tutorias WHERE eliminado_en IS NOT NULL) AS tutorias_ocultas,
    (SELECT COUNT(id) FROM canalizaciones WHERE eliminado_en IS NOT NULL) AS canalizaciones_ocultas,
    (SELECT COUNT(id) FROM fichas_identificacion) AS fichas`);
  assert.ok(records.tutorias >= 18);
  assert.ok(records.canalizaciones >= 6);
  assert.ok(records.tutorias_ocultas >= 1 && records.canalizaciones_ocultas >= 1);
  assert.equal(records.fichas, 0);
});

test('T-HU00-03 usuarios cifrados con IV distinto, HMAC de 64 hex y bcrypt coste 12', async () => {
  const { decryptUsername, usernameHash } = await import(appFileURL('src/services/credentials.js'));
  const [rows] = await context.pool.execute('SELECT usuario_cifrado, usuario_hash, password_hash FROM usuarios ORDER BY id');
  assert.equal(rows.length, 3);
  for (const row of rows) {
    assert.match(row.password_hash, /^\$2[aby]\$/);
    assert.ok(bcrypt.getRounds(row.password_hash) >= 12);
    assert.match(row.usuario_hash, /^[a-f0-9]{64}$/);
    const username = decryptUsername(row.usuario_cifrado);
    assert.ok(!row.usuario_cifrado.includes(Buffer.from(username)));
    assert.equal(usernameHash(username), row.usuario_hash);
  }
  assert.equal(new Set(rows.map(row => row.usuario_cifrado.subarray(0, 12).toString('hex'))).size, 3);
});

test('T-HU00-04 helmet sin X-Powered-By, CSP local y errores sin detalles internos', async () => {
  const response = await fetch(`${context.baseURL}/login`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  const csp = response.headers.get('content-security-policy');
  assert.ok(csp.includes("script-src 'self'"));
  assert.ok(!csp.includes('unsafe-inline'));
  const missing = await fetch(`${context.baseURL}/api/no-existe`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'No encontrado' });
});

test('T-HU00-06 archivos privados y variantes de rutas nunca se sirven', async () => {
  for (const path of ['/.env', '/src/app.js', '/db/schema.sql', '/storage/', '/storage/fichas/a.pdf', '/docs/CREDENCIALES_PRUEBA.md', '/.git/config', '/%2eenv', '/css/../../.env']) {
    const response = await fetch(`${context.baseURL}${path}`);
    assert.equal(response.status, 404, `Ruta privada: ${path}`);
    const body = await response.text();
    assert.ok(!/DB_PASSWORD|ENCRYPTION_KEY|password_hash/.test(body));
  }
  for (const path of ['/inicio', '/alumnos', '/expedientes', '/tutorias', '/canalizaciones']) {
    const response = await fetch(`${context.baseURL}${path}`, { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/login');
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('Configuración segura: claves ausentes, iguales o cortas y base de pruebas errónea se rechazan', async () => {
  const { loadConfig } = await import(appFileURL('src/config.js'));
  for (const key of ['ENCRYPTION_KEY', 'HMAC_KEY', 'SESSION_SECRET']) {
    assert.throws(() => loadConfig({ ...process.env, [key]: '' }));
    assert.throws(() => loadConfig({ ...process.env, [key]: 'corta' }));
  }
  assert.throws(() => loadConfig({ ...process.env, HMAC_KEY: process.env.ENCRYPTION_KEY }));
  assert.throws(() => loadConfig({ ...process.env, DB_NAME_TEST: 'tutolify' }));
});
