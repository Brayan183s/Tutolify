import { test,expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { resetTestDatabase } from '../helpers/api.mjs';
import { loginAs,observePage,withTestDatabase } from '../helpers/browser.mjs';

test.beforeEach(()=>resetTestDatabase());
test('T-HU05-06 editar, confirmar y consultar datos persistidos en MySQL',async({page})=>{
  const errors=observePage(page);await loginAs(page);await page.goto('/alumnos/1');
  await page.getByRole('link',{name:'Editar información',exact:true}).click();
  await page.getByLabel('Nombre completo',{exact:true}).fill("D'Angelo-Pérez Jr.");
  await page.getByLabel('Teléfono',{exact:true}).fill('498-765-4321');
  await page.getByLabel('Semestre',{exact:true}).fill('7');
  await fs.mkdir('evidencias/HU-05',{recursive:true});
  for(const width of [1280,768,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:`evidencias/HU-05/editar-${width}.png`,fullPage:true});}
  await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await expect(page).toHaveURL(/\/alumnos\/1$/);
  await expect(page.getByRole('status')).toContainText('Información actualizada correctamente');
  await expect(page.getByRole('heading',{name:"D'Angelo-Pérez Jr.",exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Información personal',exact:true})).toContainText('4987654321');
  await withTestDatabase(async db=>{const [[row]]=await db.execute('SELECT nombre_completo,telefono,semestre FROM alumnos WHERE id = ?',[1]);expect(row).toEqual({nombre_completo:"D'Angelo-Pérez Jr.",telefono:'4987654321',semestre:7});});
  expect(errors).toEqual([]);
});

test('T-HU05-07 cancelar descarta y los errores por campo enfocan el primero',async({page})=>{
  const errors=observePage(page);await loginAs(page);await page.goto('/alumnos/1/editar');
  await page.getByLabel('Nombre completo',{exact:true}).fill('Cambio descartado');await page.getByRole('link',{name:'Cancelar',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Ana Sofía Martínez López',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Editar información',exact:true}).click();
  for(const name of ['Nombre completo','Correo electrónico','Teléfono','Grupo'])await page.getByLabel(name,{exact:true}).fill('');
  await page.getByLabel('Semestre',{exact:true}).fill('0');
  await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();
  await expect(page.getByLabel('Nombre completo',{exact:true})).toBeFocused();
  for(const id of ['nombre_completo','correo','telefono','semestre','grupo']){await expect(page.locator(`#${id}-error`)).toBeVisible();await expect(page.locator(`#${id}`)).toHaveAttribute('aria-invalid','true');}
  await withTestDatabase(async db=>{const [[row]]=await db.execute('SELECT nombre_completo,semestre FROM alumnos WHERE id = ?',[1]);expect(row).toEqual({nombre_completo:'Ana Sofía Martínez López',semestre:1});});
  expect(errors).toEqual([]);
});

test('T-HU05-08 formulario precargado, cinco carreras y control solo lectura',async({page})=>{
  const errors=observePage(page);await loginAs(page);await page.goto('/alumnos/1/editar');
  await expect(page.getByLabel('Nombre completo',{exact:true})).toHaveValue('Ana Sofía Martínez López');
  await expect(page.getByLabel('Correo electrónico',{exact:true})).toHaveValue('alumno1@itszn.edu.mx');
  await expect(page.getByLabel('Número de control',{exact:true})).toHaveValue('20260001');await expect(page.getByLabel('Número de control',{exact:true})).toHaveAttribute('readonly','');
  await expect(page.getByRole('combobox',{name:'Carrera',exact:true}).locator('option')).toHaveCount(5);
  await expect(page.getByRole('combobox',{name:'Carrera',exact:true})).toHaveValue('1');
  expect(errors).toEqual([]);
});

test('T-HU05-05 fixture SQL de XSS almacenado se muestra como texto también en edición',async({page})=>{
  const errors=observePage(page);const payload='<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';
  await withTestDatabase(db=>db.execute('UPDATE alumnos SET nombre_completo = ? WHERE id = ?',[payload,1]));
  try{
    await loginAs(page);await page.goto('/alumnos/1');await expect(page.getByRole('heading',{name:payload,exact:true})).toBeVisible();
    await page.getByRole('link',{name:'Editar información',exact:true}).click();await expect(page.getByLabel('Nombre completo',{exact:true})).toHaveValue(payload);
    expect(await page.evaluate(()=>window.__xss)).toBeUndefined();expect(await page.locator('main img').count()).toBe(0);expect(errors).toEqual([]);
  }finally{await withTestDatabase(db=>db.execute('UPDATE alumnos SET nombre_completo = ? WHERE id = ?',['Ana Sofía Martínez López',1]));}
});
