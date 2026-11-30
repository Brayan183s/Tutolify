import { randomBytes, createCipheriv, createDecipheriv, createHmac } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { loadConfig } from '../config.js';

export const normalizeUsername = value => value.trim().toLowerCase();

export function usernameHash(value, config = loadConfig()) {
  return createHmac('sha256', config.hmacKey).update(normalizeUsername(value)).digest('hex');
}

export function encryptUsername(value, config = loadConfig()) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', config.encryptionKey, iv);
  const ciphertext = Buffer.concat([cipher.update(normalizeUsername(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptUsername(value, config = loadConfig()) {
  const data = Buffer.from(value);
  if (data.length < 29) throw new Error('Credencial cifrada inválida.');
  const decipher = createDecipheriv('aes-256-gcm', config.encryptionKey, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
}

export async function hashPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72 || !/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value)) {
    throw new Error('La contraseña de alta no cumple la política de seguridad.');
  }
  return bcrypt.hash(value, 12);
}
