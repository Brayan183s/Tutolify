#!/usr/bin/env node
// Genera claves aleatorias en .env solo si están vacías. Crea .env desde .env.example si no existe.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = path.join(RAIZ, '.env');
const ejemplo = path.join(RAIZ, '.env.example');
if (!fs.existsSync(env)) fs.copyFileSync(ejemplo, env);

const claves = {
  ENCRYPTION_KEY: () => crypto.randomBytes(32).toString('base64'),
  HMAC_KEY: () => crypto.randomBytes(32).toString('base64'),
  SESSION_SECRET: () => crypto.randomBytes(48).toString('base64'),
};
let texto = fs.readFileSync(env, 'utf8');
const generadas = [];
for (const [k, gen] of Object.entries(claves)) {
  const re = new RegExp(`^${k}=\\s*$`, 'm');
  if (re.test(texto)) { texto = texto.replace(re, `${k}=${gen()}`); generadas.push(k); }
}
fs.writeFileSync(env, texto);
console.log(generadas.length ? `Claves generadas en .env: ${generadas.join(', ')}` : 'Las claves ya existían; no se cambió nada.');
console.log('IMPORTANTE: si cambias ENCRYPTION_KEY/HMAC_KEY después de crear usuarios, los usuarios existentes dejarán de poder entrar (haz db:reset).');
