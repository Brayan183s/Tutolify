import { appFileURL } from './app-path.mjs';
import assert from 'node:assert/strict';
import mysql from 'mysql2/promise';
import { expect } from '@playwright/test';
import { testCredentials } from './api.mjs';
const { loadConfig } = await import(appFileURL('src/config.js'));

export async function withTestDatabase(action) {
  const config = loadConfig();
  assert.ok(config.test && config.db.database === 'tutolify_test');
  const connection = await mysql.createConnection(config.db);
  try { return await action(connection); }
  finally { await connection.end(); }
}

export function observePage(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`); });
  return errors;
}

export async function loginAs(page, username = 'tutor.garcia') {
  const credentials = await testCredentials(username);
  await page.goto('/login');
  await page.getByLabel('Usuario', { exact: true }).fill(credentials.usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(credentials.contrasena);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  const cookie = (await page.context().cookies()).find(cookie => cookie.name === 'tutolify.sid');
  const signed = decodeURIComponent(cookie.value);
  const sessionId = signed.slice(2, signed.lastIndexOf('.'));
  await withTestDatabase(async db => {
    const [[row]] = await db.execute('SELECT COUNT(session_id) AS cantidad FROM sesiones WHERE session_id = ?', [sessionId]);
    expect(row.cantidad).toBe(1);
  });
  return credentials;
}
