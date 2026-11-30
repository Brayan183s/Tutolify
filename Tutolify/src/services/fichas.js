import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../config.js';

export const fileTypes = Object.freeze({
  '.pdf': 'application/pdf', '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
});
export const storedFilePattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(pdf|docx?|png|jpe?g)$/;

export class FichaError extends Error {
  constructor(status, message) { super(message); this.httpStatus = status; }
}

export function safeOriginalName(value) {
  const base = path.win32.basename(value.replaceAll('/', '\\')).normalize('NFC');
  const extension = path.extname(base).toLowerCase();
  const stem = base.slice(0, -extension.length).replace(/[^\p{L}\p{N} ._-]/gu, '_').replace(/^\.+/, '').slice(0, 200);
  return (stem || 'ficha') + extension;
}

export async function validateFile(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  const handle = await fs.open(file.path, 'r');
  const header = Buffer.alloc(16);
  try { await handle.read(header, 0, header.length, 0); }
  finally { await handle.close(); }
  const match = signature => header.subarray(0, signature.length).equals(signature);
  const valid = extension === '.pdf' ? match(Buffer.from('%PDF-'))
    : extension === '.doc' ? match(Buffer.from('d0cf11e0a1b11ae1', 'hex'))
    : extension === '.docx' ? match(Buffer.from('504b0304', 'hex'))
    : extension === '.png' ? match(Buffer.from('89504e470d0a1a0a', 'hex'))
    : ['.jpg', '.jpeg'].includes(extension) && match(Buffer.from('ffd8ff', 'hex'));
  if (!valid) throw new FichaError(415, 'El contenido del archivo no corresponde a su tipo.');
  return fileTypes[extension];
}

export async function removeUpload(file) {
  if (!file?.path) return;
  try { await fs.unlink(file.path); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

export async function saveFicha(pool, tutorId, alumnoId, file, mime, aborted) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[alumno]] = await conn.execute('SELECT id FROM alumnos WHERE id = ? AND tutor_id = ? FOR UPDATE', [alumnoId, tutorId]);
    if (!alumno) throw new FichaError(404, 'No encontrado');
    await conn.execute('UPDATE fichas_identificacion SET eliminado_en = ? WHERE alumno_id = ? AND eliminado_en IS NULL', [new Date(), alumnoId]);
    const [created] = await conn.execute(`INSERT INTO fichas_identificacion
      (alumno_id, subido_por_tutor_id, nombre_original, nombre_almacenado, ruta_relativa, mime, tamano_bytes, requisitada)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [alumnoId, tutorId, safeOriginalName(file.originalname), file.filename,
      path.relative(path.join(ROOT, 'storage'), file.path).replaceAll('\\', '/'), mime, file.size, 1]);
    if (aborted()) throw new FichaError(400, 'La carga fue interrumpida.');
    await conn.commit();
    return created.insertId;
  } catch (error) { await conn.rollback(); throw error; }
  finally { conn.release(); }
}

export async function fichaVigente(pool, alumnoId) {
  const [[row]] = await pool.execute(`SELECT id, nombre_original, mime, tamano_bytes, creado_en
    FROM fichas_identificacion WHERE alumno_id = ? AND eliminado_en IS NULL`, [alumnoId]);
  return row || null;
}
