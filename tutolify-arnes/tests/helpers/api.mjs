import { appFileURL, appPath } from './app-path.mjs';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';

process.env.NODE_ENV = 'test';

export function resetTestDatabase() {
  const result = spawnSync(process.execPath, ['scripts/db-reset.mjs'], {
    cwd: process.cwd(), env: { ...process.env, NODE_ENV: 'test' }, encoding: 'utf8',
  });
  assert.equal(result.status, 0, 'El esquema y seed de pruebas deben ejecutarse sin errores.');
}

export async function startApp(envOverrides = {}) {
  const { createApp } = await import(appFileURL('src/app.js'));
  const { loadConfig } = await import(appFileURL('src/config.js'));
  const app = await createApp({ config: loadConfig({ ...process.env, ...envOverrides }) });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    app, pool: app.locals.pool, baseURL: `http://127.0.0.1:${server.address().port}`,
    async close() {
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      await app.locals.close();
    },
  };
}

export async function testCredentials(username = 'tutor.garcia') {
  const { readFile } = await import('node:fs/promises');
  const content = await readFile(appPath('db/seed.mjs'), 'utf8');
  const sample = content.match(/\bconst tutors = (\[[\s\S]*?\n\]);/);
  assert.ok(sample, 'El seed debe declarar las cuentas ficticias de prueba.');
  const row = JSON.parse(sample[1]).find(entry => entry[0] === username);
  assert.ok(row, 'La cuenta ficticia solicitada debe existir en el seed.');
  const [usuario, contrasena, nombre] = row;
  return { usuario, contrasena, nombre };
}

export function httpClient(baseURL) {
  let cookie = '';
  let token = '';
  return {
    get cookie() { return cookie; },
    async request(path, { method = 'GET', body, rawBody, csrf = true, headers = {}, ...options } = {}) {
      const response = await fetch(baseURL + path, {
        method, redirect: 'manual', ...options,
        headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(csrf && token ? { 'X-CSRF-Token': token } : {}), ...headers },
        body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
      });
      const received = response.headers.getSetCookie();
      if (received.length) cookie = received.map(value => value.split(';')[0]).join('; ');
      return response;
    },
    async refreshCsrf() {
      const response = await this.request('/api/csrf');
      assert.equal(response.status, 200);
      token = (await response.json()).token;
    },
    async login(username) {
      await this.refreshCsrf();
      return this.request('/api/login', { method: 'POST', body: await testCredentials(username) });
    },
  };
}
