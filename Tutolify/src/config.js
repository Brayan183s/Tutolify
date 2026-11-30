import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

function keyBytes(env, name) {
  const value = env[name] || '';
  const bytes = Buffer.from(value, 'base64');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || bytes.length !== 32) {
    throw new Error(`Configuración inválida: ${name} debe contener 32 bytes en base64.`);
  }
  return bytes;
}

function positiveNumber(value, fallback, name) {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`Configuración inválida: ${name}.`);
  return parsed;
}

export function loadConfig(env = process.env) {
  const encryptionKey = keyBytes(env, 'ENCRYPTION_KEY');
  const hmacKey = keyBytes(env, 'HMAC_KEY');
  if (encryptionKey.equals(hmacKey)) throw new Error('Las claves de cifrado y búsqueda deben ser distintas.');
  if (Buffer.byteLength(env.SESSION_SECRET || '') < 32) throw new Error('SESSION_SECRET debe tener al menos 32 bytes.');
  const test = env.NODE_ENV === 'test';
  const database = test ? env.DB_NAME_TEST : env.DB_NAME;
  if (!database || (test && (!database.endsWith('_test') || database === env.DB_NAME))) {
    throw new Error('La configuración de la base de datos no es segura.');
  }
  if (!env.DB_USER || !env.DB_PASSWORD || env.DB_USER === 'root') throw new Error('Configura una cuenta MySQL de mínimo privilegio.');
  const seconds = (name, fallback) => test && env[`${name}_SECONDS_TEST`]
    ? positiveNumber(env[`${name}_SECONDS_TEST`], 1, name) * 1000
    : positiveNumber(env[`${name}_MINUTES`], fallback, name) * 60_000;
  const storageRoot = path.join(ROOT, 'storage');
  const uploadDir = path.resolve(ROOT, test ? 'storage/test-fichas' : (env.UPLOAD_DIR || 'storage/fichas'));
  const relativeUpload = path.relative(storageRoot, uploadDir);
  if (relativeUpload.startsWith('..') || path.isAbsolute(relativeUpload)) throw new Error('La carpeta de fichas debe estar dentro del almacenamiento privado del proyecto.');
  return {
    test, encryptionKey, hmacKey, sessionSecret: env.SESSION_SECRET, uploadDir,
    port: positiveNumber(env.PORT, 3000, 'PORT'),
    idleMs: seconds('SESSION_IDLE', 30), lockoutMs: seconds('LOCKOUT', 15),
    loginRateWindowMs: test ? positiveNumber(env.LOGIN_RATE_SECONDS_TEST, 5, 'LOGIN_RATE_SECONDS_TEST') * 1000 : 15 * 60_000,
    maxLoginAttempts: positiveNumber(env.MAX_LOGIN_ATTEMPTS, 5, 'MAX_LOGIN_ATTEMPTS'),
    maxUploadBytes: positiveNumber(env.MAX_UPLOAD_MB, 800, 'MAX_UPLOAD_MB') * 1024 * 1024,
    db: {
      host: env.DB_HOST || '127.0.0.1', port: positiveNumber(env.DB_PORT, 3306, 'DB_PORT'),
      user: env.DB_USER, password: env.DB_PASSWORD, database,
      charset: 'utf8mb4', timezone: 'Z', dateStrings: true,
      waitForConnections: true, connectionLimit: 8, multipleStatements: false,
    },
  };
}
