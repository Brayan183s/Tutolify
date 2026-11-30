import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { testCredentials } from '../helpers/api.mjs';

async function login(page) {
  const credentials = await testCredentials();
  await page.goto('/login');
  await page.getByLabel('Usuario', { exact: true }).fill(credentials.usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(credentials.contrasena);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  return credentials;
}

test('T-HU01-10 credenciales válidas abren inicio con el nombre del tutor y shell adaptable', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const credentials = await login(page);
  await expect(page.getByText(credentials.nombre, { exact: true }).first()).toBeVisible();
  await fs.mkdir('evidencias/HU-01', { recursive: true });
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `evidencias/HU-01/inicio-${width}.png`, fullPage: true });
  }
  const menu = page.locator('button[aria-controls="menu-lateral"]');
  await expect(menu).toHaveAccessibleName('Abrir menú');
  await menu.click();
  await expect(menu).toHaveAccessibleName('Cerrar menú');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú', exact: true })).toBeFocused();
  expect(errors).toEqual([]);
});

test('T-HU01-11 campos vacíos, contraseña oculta y credenciales malas tienen errores accesibles', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.locator('#usuario-error')).toBeVisible();
  await expect(page.locator('#contrasena-error')).toBeVisible();
  await expect(page.getByLabel('Usuario', { exact: true })).toBeFocused();
  await page.getByLabel('Usuario', { exact: true }).fill('tutor.garcia');
  await page.getByLabel('Contraseña', { exact: true }).fill('Equivocada123');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos');
  await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeEnabled();
  await page.screenshot({ path: 'evidencias/HU-01/login-error.png', fullPage: true });
});

test('T-HU01-12 páginas privadas requieren sesión y atrás tras logout no revela contenido', async ({ page }) => {
  for (const route of ['/inicio', '/alumnos']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
  await login(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/login$/);
  const response = await page.request.get('/inicio', { maxRedirects: 0 });
  expect(response.status()).toBe(302);
  expect(response.headers()['cache-control']).toBe('no-store');
});

test('T-HU01-13 inspector sin cookie de sesión visible, almacenamiento sensible ni campos privados en respuestas', async ({ page }) => {
  const responses = [];
  page.on('response', response => {
    if (response.headers()['content-type']?.includes('application/json')) {
      responses.push(response.text().catch(() => ''));
    }
  });
  await login(page);
  expect(await page.evaluate(() => document.cookie)).not.toContain('tutolify.sid');
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  const bodies = await Promise.all(responses);
  expect(bodies.length).toBeGreaterThan(0);
  for (const body of bodies) expect(body).not.toMatch(/\"(?:password|password_hash|hash|usuario_cifrado|usuario_hash)\"/i);
  await page.locator('summary').click();
  await page.locator('.profile-menu').getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
});
