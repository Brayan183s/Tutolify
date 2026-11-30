// Antes de cada corrida e2e: recrea y repuebla la BD de PRUEBAS (tutolify_test). Nunca la principal.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export default async function globalSetup() {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const r = spawnSync('node', ['scripts/db-reset.mjs'], {
    cwd: raiz, stdio: 'inherit', env: { ...process.env, NODE_ENV: 'test' },
  });
  if (r.status !== 0) throw new Error('No se pudo reiniciar la BD de pruebas (tutolify_test).');
}
