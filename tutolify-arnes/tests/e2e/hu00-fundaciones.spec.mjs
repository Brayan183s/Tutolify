import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';

test('T-HU00-05 login, paleta, fuentes locales, teclado y diseño sin desbordes', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`); });
  await page.goto('/login');
  await expect(page).toHaveTitle(/Tutolify/);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 248, 244)');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.getByLabel('Usuario', { exact: true })).toHaveAttribute('autocomplete', 'username');
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'password');
  await page.getByLabel('Usuario', { exact: true }).fill('tutor.ejemplo');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Contraseña', { exact: true })).toBeFocused();
  await page.getByLabel('Contraseña', { exact: true }).fill('Ejemplo123');
  await page.getByRole('button', { name: 'Mostrar contraseña', exact: true }).click();
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Ocultar contraseña', exact: true }).click();
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'password');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('400 16px Inter'))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('600 40px "Cormorant Garamond"'))).toBe(true);
  await fs.mkdir('evidencias/HU-00', { recursive: true });
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `evidencias/HU-00/login-${width}.png`, fullPage: true });
  }
  expect(errors).toEqual([]);
});
