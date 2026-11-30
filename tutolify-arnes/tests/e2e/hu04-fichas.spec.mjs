import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { resetTestDatabase } from '../helpers/api.mjs';
import { loginAs, observePage, withTestDatabase } from '../helpers/browser.mjs';
import {pdf,snapshotFiles,cleanupCreatedFiles,testUploadDirectory} from '../helpers/uploads.mjs';

let beforeFiles;
test.beforeEach(async () => { beforeFiles=await snapshotFiles(); resetTestDatabase(); await fs.mkdir('evidencias/HU-04',{recursive:true}); });
test.afterEach(async () => { await cleanupCreatedFiles(beforeFiles); });

test('T-HU04-09 subir desde expediente, confirmar, verificar SQL/disco y descargar contenido idéntico',async ({page}) => {
  const errors=observePage(page); await loginAs(page); await page.goto('/alumnos/1');
  await page.getByRole('link',{name:'Cargar ficha',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'Alumno',exact:true})).toHaveValue('1');
  await page.getByLabel('Seleccionar archivo',{exact:true}).setInputFiles({name:'identificacion.pdf',mimeType:'application/pdf',buffer:pdf});
  await page.getByLabel('Ficha previamente requisitada',{exact:true}).check();
  for(const width of [1280,390]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:`evidencias/HU-04/formulario-${width}.png`,fullPage:true});
  }
  await page.getByRole('button',{name:'Guardar ficha',exact:true}).click();
  await expect(page).toHaveURL(/\/alumnos\/1$/);
  await expect(page.getByRole('status')).toContainText('Ficha guardada correctamente');
  const section=page.getByRole('region',{name:'Ficha de identificación',exact:true});
  await expect(section).toContainText('identificacion.pdf');
  await withTestDatabase(async db=>{
    const [[row]]=await db.execute('SELECT nombre_almacenado,nombre_original,requisitada FROM fichas_identificacion WHERE alumno_id = ? AND eliminado_en IS NULL',[1]);
    expect(row.nombre_original).toBe('identificacion.pdf'); expect(row.requisitada).toBe(1);
    expect(await fs.readFile(path.join(testUploadDirectory,row.nombre_almacenado))).toEqual(pdf);
  });
  const downloadEvent=page.waitForEvent('download');
  await section.getByRole('link',{name:'Descargar ficha',exact:true}).click();
  const download=await downloadEvent;
  expect(download.suggestedFilename()).toBe('identificacion.pdf');
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  expect(hash(await fs.readFile(await download.path()))).toBe(hash(pdf));
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'evidencias/HU-04/expediente-con-ficha-390.png',fullPage:true});
  expect(errors).toEqual([]);
});

test('T-HU04-10 cancelar no guarda y validaciones de archivo/casilla/tipo son visibles',async ({page}) => {
  const errors=observePage(page); await loginAs(page); await page.goto('/alumnos/1/ficha');
  await page.getByLabel('Seleccionar archivo',{exact:true}).setInputFiles({name:'cancelada.pdf',mimeType:'application/pdf',buffer:pdf});
  await page.getByLabel('Ficha previamente requisitada',{exact:true}).check();
  await page.getByRole('link',{name:'Cancelar',exact:true}).click();
  await expect(page).toHaveURL(/\/alumnos\/1$/);
  await withTestDatabase(async db=>{const [[row]]=await db.execute('SELECT COUNT(id) AS cantidad FROM fichas_identificacion');expect(row.cantidad).toBe(0);});
  expect(await snapshotFiles()).toEqual(beforeFiles);
  await page.goto('/fichas/nueva');
  await page.getByRole('button',{name:'Guardar ficha',exact:true}).click();
  await expect(page.locator('#alumno-error')).toBeVisible();
  await expect(page.locator('#archivo-error')).toBeVisible();
  await expect(page.locator('#requisitada-error')).toBeVisible();
  await page.getByLabel('Seleccionar archivo',{exact:true}).setInputFiles({name:'malware.exe',mimeType:'application/octet-stream',buffer:Buffer.from('MZ')});
  await expect(page.locator('#archivo-error')).toContainText('PDF, Word o imagen');
  expect(errors).toEqual([]);
});

test('T-HU04-11 arrastrar archivo actualiza nombre y guardar incrementa Expedientes',async ({page}) => {
  const errors=observePage(page); await loginAs(page);
  await expect(page.getByRole('region',{name:'Expedientes',exact:true})).toContainText('0');
  await page.goto('/fichas/nueva');
  await page.getByRole('combobox',{name:'Alumno',exact:true}).selectOption('1');
  const transfer=await page.evaluateHandle(bytes=>{const data=new DataTransfer();data.items.add(new File([new Uint8Array(bytes)],'arrastrada.pdf',{type:'application/pdf'}));return data;},Array.from(pdf));
  await page.locator('.upload-zone').dispatchEvent('drop',{dataTransfer:transfer}); await transfer.dispose();
  await expect(page.getByText('Archivo seleccionado: arrastrada.pdf',{exact:true})).toBeVisible();
  await page.getByLabel('Ficha previamente requisitada',{exact:true}).check();
  await page.getByRole('button',{name:'Guardar ficha',exact:true}).click();
  await expect(page).toHaveURL(/\/alumnos\/1$/);
  await page.getByRole('link',{name:'TUTOLIFY',exact:true}).click();
  await expect(page.getByRole('region',{name:'Expedientes',exact:true})).toContainText('1');
  await withTestDatabase(async db=>{const [[row]]=await db.execute('SELECT COUNT(id) AS cantidad FROM fichas_identificacion WHERE alumno_id = ? AND eliminado_en IS NULL',[1]);expect(row.cantidad).toBe(1);});
  expect(errors).toEqual([]);
});
