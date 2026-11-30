import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { loginAs, observePage, withTestDatabase } from '../helpers/browser.mjs';

async function openFirst(page) {
  await page.getByRole('link', { name: 'Consultar mis alumnos', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(8);
  await page.locator('tbody tr').first().getByRole('link', { name: 'Ver expediente', exact: true }).click();
}

test('T-HU03-04 expediente elegido muestra datos personales y académicos verificados con SQL', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page); await openFirst(page);
  await withTestDatabase(async db => {
    const [[row]] = await db.execute('SELECT a.nombre_completo, a.numero_control, a.correo, a.telefono, c.nombre AS carrera, a.semestre, a.grupo FROM alumnos a JOIN carreras c ON c.id=a.carrera_id WHERE a.numero_control = ?', ['20260001']);
    await expect(page.getByRole('heading', { name: row.nombre_completo, exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Información personal', exact: true }).locator('dd')).toHaveText([row.nombre_completo,row.numero_control,row.correo,row.telefono]);
    await expect(page.getByRole('region', { name: 'Información académica', exact: true }).locator('dd')).toHaveText([row.carrera, String(row.semestre), row.grupo]);
  });
  expect(errors).toEqual([]);
});

test('T-HU03-05 las cinco acciones navegan al alumno correcto y Regresar vuelve a alumnos', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page); await openFirst(page);
  const base = new URL(page.url()).pathname;
  for (const [name, suffix] of [['Editar información','/editar'],['Cargar ficha','/ficha'],['Registrar tutoría','/tutorias/nueva'],['Ver historial','/tutorias'],['Canalizar alumno','/canalizaciones/nueva']]) {
    const action = page.getByRole('link', { name, exact: true });
    await expect(action).toHaveAttribute('href', base + suffix);
    await action.click();
    expect(new URL(page.url()).pathname).toBe(base + suffix);
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Ana Sofía Martínez López', exact: true })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Regresar', exact: true }).click();
  await expect(page).toHaveURL(/\/alumnos$/);
  expect(errors).toEqual([]);
});

test('T-HU03-06 HTML almacenado aparece como texto y nunca se ejecuta', async ({ page }) => {
  const errors = observePage(page);
  const payload = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';
  let previous;
  await withTestDatabase(async db => {
    const [[row]] = await db.execute('SELECT nombre_completo FROM alumnos WHERE id = ?', [1]); previous = row.nombre_completo;
    await db.execute('UPDATE alumnos SET nombre_completo = ? WHERE id = ?', [payload,1]);
  });
  try {
    await loginAs(page); await page.goto('/alumnos/1');
    await expect(page.getByRole('heading', { name: payload, exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Información personal', exact: true })).toContainText(payload);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    expect(await page.locator('main img').count()).toBe(0);
    expect(errors).toEqual([]);
  } finally { await withTestDatabase(db => db.execute('UPDATE alumnos SET nombre_completo = ? WHERE id = ?', [previous,1])); }
});

test('T-HU03-07 tarjetas, texto largo y capturas sin desbordes a 1280, 768 y 390 px', async ({ page }) => {
  const errors = observePage(page);
  await loginAs(page); await openFirst(page);
  await fs.mkdir('evidencias/HU-03', { recursive: true });
  for (const width of [1280,768,390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('region', { name: 'Información personal', exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Información académica', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `evidencias/HU-03/expediente-${width}.png`, fullPage: true });
  }
  await withTestDatabase(db => db.execute('UPDATE alumnos SET nombre_completo = ? WHERE id = ?', ['Á'.repeat(120),1]));
  try {
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: 'evidencias/HU-03/nombre-largo-390.png', fullPage: true });
  } finally { await withTestDatabase(db => db.execute('UPDATE alumnos SET nombre_completo = ? WHERE id = ?', ['Ana Sofía Martínez López',1])); }
  expect(errors).toEqual([]);
});
