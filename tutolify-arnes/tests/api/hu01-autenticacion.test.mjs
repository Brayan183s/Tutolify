import { appFileURL } from '../helpers/app-path.mjs';
import { beforeEach, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';
import { performance } from 'node:perf_hooks';
import { resetTestDatabase, startApp, httpClient, testCredentials } from '../helpers/api.mjs';

let context;
let client;
beforeEach(async () => { resetTestDatabase(); context = await startApp(); client = httpClient(context.baseURL); });
afterEach(async () => { if (context) await context.close(); });

test('T-HU01-01 acceso válido devuelve solo nombre y cookie HttpOnly Strict; renueva la sesión', async () => {
  await client.refreshCsrf();
  const originalCookie = client.cookie;
  const response = await client.request('/api/login', { method: 'POST', body: await testCredentials() });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, { nombre: (await testCredentials()).nombre });
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  assert.notEqual(client.cookie, originalCookie);
  const [[row]] = await context.pool.execute('SELECT COUNT(session_id) AS cantidad FROM sesiones');
  assert.ok(row.cantidad >= 1);
});

test('T-HU01-02 usuario inexistente y contraseña errónea comparten error y coste bcrypt similar', async () => {
  await client.refreshCsrf();
  const knownTimes = [], unknownTimes = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const [usuario, times] of [['tutor.garcia', knownTimes], ['nadie.existe', unknownTimes]]) {
      const start = performance.now();
      const response = await client.request('/api/login', { method: 'POST', body: { usuario, contrasena: 'Equivocada123' } });
      times.push(performance.now() - start);
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'Usuario o contraseña incorrectos' });
    }
  }
  const mean = values => values.reduce((a,b) => a+b, 0) / values.length;
  assert.ok(mean(unknownTimes) > 80, 'El usuario inexistente debe ejecutar bcrypt.');
  assert.ok(Math.abs(mean(knownTimes) - mean(unknownTimes)) < 300, 'Tiempos comparables, con margen para carga del equipo.');
});

test('T-HU01-03 campos vacíos, espacios, tipos inválidos y largos devuelven errores por campo', async () => {
  await client.refreshCsrf();
  for (const value of ['', '   ', 'a'.repeat(129), null, [], {}]) {
    const response = await client.request('/api/login', { method: 'POST', body: { usuario: value, contrasena: value } });
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.ok(body.campos.usuario && body.campos.contrasena);
  }
});

test('T-HU01-04 api/yo exige sesión y devuelve únicamente el nombre del tutor autenticado', async () => {
  assert.equal((await client.request('/api/yo')).status, 401);
  assert.equal((await client.login('tutor.lopez')).status, 200);
  const response = await client.request('/api/yo');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { nombre: (await testCredentials('tutor.lopez')).nombre });
});

test('T-HU01-05 quinto fallo bloquea, caduca el bloqueo y el éxito reinicia el contador', async () => {
  await context.close();
  context = await startApp({ LOCKOUT_SECONDS_TEST: '1' });
  client = httpClient(context.baseURL);
  await client.refreshCsrf();
  const credentials = await testCredentials();
  for (let index = 0; index < 5; index++) {
    const response = await client.request('/api/login', { method: 'POST', body: { ...credentials, contrasena: 'Equivocada123' } });
    assert.equal(response.status, index === 4 ? 423 : 401);
  }
  assert.equal((await client.request('/api/login', { method: 'POST', body: credentials })).status, 423);
  await setTimeout(1200);
  assert.equal((await client.request('/api/login', { method: 'POST', body: credentials })).status, 200);
  const { usernameHash } = await import(appFileURL('src/services/credentials.js'));
  const [[row]] = await context.pool.execute('SELECT intentos_fallidos, bloqueado_hasta, ultimo_acceso FROM usuarios WHERE usuario_hash = ?', [usernameHash(credentials.usuario)]);
  assert.equal(row.intentos_fallidos, 0);
  assert.equal(row.bloqueado_hasta, null);
  assert.ok(row.ultimo_acceso);
});

test('T-HU01-06 la cookie antigua deja de autorizar tras inactividad', async () => {
  await context.close();
  context = await startApp({ SESSION_IDLE_SECONDS_TEST: '1' });
  client = httpClient(context.baseURL);
  assert.equal((await client.login()).status, 200);
  const oldCookie = client.cookie;
  await setTimeout(1200);
  const response = await fetch(context.baseURL + '/api/yo', { headers: { Cookie: oldCookie } });
  assert.equal(response.status, 401);
});

test('T-HU01-07 logout destruye sesión, invalida cookie vieja y exige token CSRF', async () => {
  assert.equal((await client.login()).status, 200);
  const oldCookie = client.cookie;
  const denied = await client.request('/api/logout', { method: 'POST', csrf: false });
  assert.equal(denied.status, 403);
  await client.refreshCsrf();
  assert.equal((await client.request('/api/logout', { method: 'POST' })).status, 204);
  const response = await fetch(context.baseURL + '/api/yo', { headers: { Cookie: oldCookie } });
  assert.equal(response.status, 401);
});

test('T-HU01-08 inyección SQL no autentica ni altera la tabla usuarios', async () => {
  await client.refreshCsrf();
  const payloads = ["' OR '1'='1", "admin'--", '\"; DROP TABLE usuarios;--', "' UNION SELECT id FROM usuarios--"];
  for (const payload of payloads) {
    for (const body of [{ usuario: payload, contrasena: payload }, { usuario: 'tutor.garcia', contrasena: payload }]) {
      const response = await client.request('/api/login', { method: 'POST', body });
      assert.equal(response.status, 401);
    }
  }
  const [[row]] = await context.pool.execute('SELECT COUNT(id) AS cantidad FROM usuarios');
  assert.equal(row.cantidad, 3);
});

test('T-HU01-09 AES-GCM round-trip, HMAC normalizado, IV distintos y rechazo de manipulación', async () => {
  const { encryptUsername, decryptUsername, usernameHash } = await import(appFileURL('src/services/credentials.js'));
  const first = encryptUsername('Tutor.Uno');
  const second = encryptUsername('tutor.dos');
  assert.equal(decryptUsername(first), 'tutor.uno');
  assert.notEqual(usernameHash('tutor.uno'), usernameHash('tutor.dos'));
  assert.equal(usernameHash(' TUTOR.UNO '), usernameHash('tutor.uno'));
  assert.notDeepEqual(first.subarray(0,12), second.subarray(0,12));
  for (const offset of [0,12,28]) {
    const tampered = Buffer.from(first); tampered[offset] ^= 1;
    assert.throws(() => decryptUsername(tampered));
  }
  const [[found]] = await context.pool.execute('SELECT id FROM usuarios WHERE usuario_hash = ?', [usernameHash('tutor.garcia')]);
  assert.ok(found.id);
});
