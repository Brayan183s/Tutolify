import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const env = path.join(root, '.env');
if (!fs.existsSync(env)) fs.copyFileSync(path.join(root, '.env.example'), env);
let text = fs.readFileSync(env, 'utf8');
for (const [name, size] of Object.entries({ ENCRYPTION_KEY: 32, HMAC_KEY: 32, SESSION_SECRET: 48 })) {
  const empty = new RegExp('^' + name + '=[ \t]*$', 'm');
  if (empty.test(text)) text = text.replace(empty, name + '=' + randomBytes(size).toString('base64'));
}
fs.writeFileSync(env, text, { mode: 0o600 });
console.log('Claves vacías completadas; las existentes se conservan. Valores reservados en .env.');
console.log('Conserva las claves con la base: cambiarlas impide acceder a usuarios existentes.');
