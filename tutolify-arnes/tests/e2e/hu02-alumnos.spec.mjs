import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { loginAs, observePage, withTestDatabase } from '../helpers/browser.mjs';

test('T-HU02-04 lista, búsqueda con acentos y vacío; diseño adaptable y consola limpia', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page);
  await page.getByRole('link', { name: 'Consultar mis alumnos', exact: true }).click();
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(8);
  await fs.mkdir('evidencias/HU-02', { recursive: true });
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `evidencias/HU-02/alumnos-${width}.png`, fullPage: true });
  }
  const search = page.getByRole('searchbox', { name: 'Buscar alumnos', exact: true });
  await search.fill('SOFIA');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Ana Sofía Martínez López');
  await search.fill('20260001');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Ana Sofía Martínez López');
  await search.fill('Noexiste');
  await expect(page.getByText('No se encontraron alumnos', { exact: true })).toBeVisible();
  await expect(rows).toHaveCount(0);
  await search.fill('');
  await expect(rows).toHaveCount(8);
  expect(errors).toEqual([]);
});

test('T-HU02-05 Ver expediente navega al alumno elegido y Regresar vuelve a la lista', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page);
  await page.getByRole('link', { name: 'Consultar mis alumnos', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(8);
  const first = page.locator('tbody tr').first();
  const name = await first.locator('td').first().textContent();
  await first.getByRole('link', { name: 'Ver expediente', exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Regresar', exact: true }).click();
  await expect(page).toHaveURL(/\/alumnos$/);
  await expect(page.locator('tbody tr')).toHaveCount(8);
  for (let index = 1; index < 8; index++) {
    const row = page.locator('tbody tr').nth(index);
    const selectedName = await row.locator('td').first().textContent();
    await row.getByRole('link', { name: 'Ver expediente', exact: true }).click();
    await expect(page.getByRole('heading', { name: selectedName, exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Regresar', exact: true }).click();
    await expect(page).toHaveURL(/\/alumnos$/);
    await expect(page.locator('tbody tr')).toHaveCount(8);
  }
  expect(errors).toEqual([]);
});

test('T-HU02-06 Inicio muestra ocho alumnos reales y acceso rápido funcional', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page);
  await expect(page.getByRole('region', { name: 'Alumnos asignados', exact: true })).toContainText('8');
  await page.getByRole('link', { name: 'Consultar mis alumnos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mis alumnos', exact: true })).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(8);
  expect(errors).toEqual([]);
});

test('T-HU02-07 segundo tutor recibe otros ocho alumnos, comparados con SQL independiente', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page, 'tutor.lopez');
  await page.getByRole('link', { name: 'Mis alumnos', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(8);
  await withTestDatabase(async db => {
    const [own] = await db.execute('SELECT a.nombre_completo FROM alumnos a JOIN tutores t ON t.id=a.tutor_id WHERE t.nombre_completo = ? ORDER BY a.nombre_completo', ['Prof. Jorge Alberto López Díaz']);
    const [other] = await db.execute('SELECT a.nombre_completo FROM alumnos a JOIN tutores t ON t.id=a.tutor_id WHERE t.nombre_completo = ?', ['Prof. María Elena García Ruiz']);
    for (const row of own) await expect(page.getByRole('cell', { name: row.nombre_completo, exact: true })).toBeVisible();
    for (const row of other) await expect(page.getByRole('cell', { name: row.nombre_completo, exact: true })).toHaveCount(0);
  });
  expect(errors).toEqual([]);
});
