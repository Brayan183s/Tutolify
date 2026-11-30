import { appFileURL } from '../helpers/app-path.mjs';
import { test,expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { resetTestDatabase,httpClient } from '../helpers/api.mjs';
import { loginAs,observePage,withTestDatabase } from '../helpers/browser.mjs';
import { preparedResources,tutoriaBody,canalizacionBody } from '../helpers/api-inventory.mjs';
import { snapshotFiles,cleanupCreatedFiles } from '../helpers/uploads.mjs';
const { loadConfig } = await import(appFileURL('src/config.js'));
let files;
test.beforeEach(async()=>{resetTestDatabase();files=await snapshotFiles();});
test.afterEach(async()=>cleanupCreatedFiles(files));
const pages=refs=>['/inicio','/alumnos','/expedientes','/tutorias','/canalizaciones','/alumnos/1','/alumnos/1/editar','/alumnos/1/ficha','/fichas/nueva','/tutorias/nueva','/alumnos/1/tutorias/nueva','/tutorias/'+refs.tutoria+'/editar','/alumnos/1/tutorias','/canalizaciones/nueva','/alumnos/1/canalizaciones/nueva','/canalizaciones/'+refs.canalizacion+'/editar','/canalizaciones/'+refs.canalizacion+'/formato'];
async function postFromBrowser(page,path,body){return page.evaluate(async({path,body})=>{const {token}=await (await fetch('/api/csrf')).json();const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};},{path,body});}
test('T-HU10-02 cada página privada exige sesión y tutor B recibe No encontrado sobre A',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const path of pages({tutoria:1,canalizacion:1})){await page.goto(path);await expect(page).toHaveURL(/\/login$/);}
 await loginAs(page,'tutor.lopez');
 for(const path of ['/alumnos/1','/alumnos/1/editar','/alumnos/1/ficha','/alumnos/1/tutorias/nueva','/alumnos/1/tutorias','/alumnos/1/canalizaciones/nueva','/tutorias/1/editar','/canalizaciones/1/editar','/canalizaciones/1/formato']){const r=await page.goto(path);expect(r.status()).toBe(404);await expect(page.getByRole('heading',{name:'No encontrado',exact:true})).toBeVisible();expect(await page.locator('body').textContent()).not.toContain('Ana Sofía Martínez López');}
 await withTestDatabase(async db=>expect((await db.execute('SELECT COUNT(id) AS n FROM bitacora_seguridad WHERE evento = ?',['acceso_denegado']))[0][0].n).toBeGreaterThanOrEqual(9));
 await fs.mkdir('evidencias/HU-10',{recursive:true});await page.screenshot({path:'evidencias/HU-10/recurso-ajeno.png'});expect(errors).toEqual([]);
});
test('T-HU10-05 XSS almacenado en fixtures estructuradas y entradas reales de texto libre, sin ejecución',async({page})=>{
 const errors=observePage(page);const payloads=['<script>window.__security=1</script>','<img src=x onerror="window.__security=1">','"><svg onload="window.__security=1">'];let original,career,tutor;
 await withTestDatabase(async db=>{[[original]]=await db.execute('SELECT nombre_completo,correo,telefono,grupo FROM alumnos WHERE id = ?',[1]);[[career]]=await db.execute('SELECT nombre FROM carreras WHERE id = ?',[1]);[[tutor]]=await db.execute('SELECT nombre_completo FROM tutores WHERE id = ?',[1]);});
 try{
  await loginAs(page);
  for(const payload of payloads){
   const t=await postFromBrowser(page,'/api/tutorias',{...tutoriaBody,observaciones:payload});expect(t.status).toBe(201);expect(t.data.tutoria.observaciones).toBe(payload);
   const c=await postFromBrowser(page,'/api/canalizaciones',{...canalizacionBody,motivo:payload});expect(c.status).toBe(201);expect(c.data.canalizacion.motivo).toBe(payload);
   await withTestDatabase(async db=>{await db.execute('UPDATE alumnos SET nombre_completo = ?,correo = ?,telefono = ?,grupo = ? WHERE id = ?',[payload,payload,'<script>','"><svg>',1]);await db.execute('UPDATE carreras SET nombre = ? WHERE id = ?',[payload,1]);});
   await page.goto('/alumnos/1');await expect(page.getByRole('region',{name:'Información personal',exact:true}).locator('dd')).toHaveText([payload,'20260001',payload,'<script>']);await expect(page.getByRole('region',{name:'Información académica',exact:true}).locator('dd')).toHaveText([payload,'1','"><svg>']);await expect(page.locator(`[data-tutoria="${t.data.tutoria.id}"] .literal-text`)).toHaveText(payload);await expect(page.locator(`[data-canalizacion="${c.data.canalizacion.id}"] .literal-text`)).toHaveText(payload);
   for(const path of ['/alumnos/1/editar','/alumnos/1/ficha','/alumnos/1/tutorias','/alumnos/1/tutorias/nueva','/canalizaciones/'+c.data.canalizacion.id+'/editar','/canalizaciones/'+c.data.canalizacion.id+'/formato','/expedientes','/tutorias','/canalizaciones','/alumnos']){await page.goto(path);expect(await page.evaluate(()=>window.__security)).toBeUndefined();expect(await page.locator('main script, main img, main [onload], main [onerror]').count()).toBe(0);}
   await page.getByLabel('Buscar alumnos',{exact:true}).fill(payload);await expect(page.locator('tbody tr')).toHaveCount(1);await expect(page.locator('tbody')).toContainText(payload);
  }
  await withTestDatabase(db=>db.execute('UPDATE tutores SET nombre_completo = ? WHERE id = ?',[payloads[0],1]));
  const {token}=await page.evaluate(async()=> (await fetch('/api/csrf')).json());await page.evaluate(async token=>{await fetch('/api/logout',{method:'POST',headers:{'X-CSRF-Token':token}});},token);await loginAs(page);await expect(page.locator('.profile-name')).toHaveText(payloads[0]);expect(await page.evaluate(()=>window.__security)).toBeUndefined();
  expect(errors).toEqual([]);
 }finally{await withTestDatabase(async db=>{await db.execute('UPDATE alumnos SET nombre_completo = ?,correo = ?,telefono = ?,grupo = ? WHERE id = ?',[original.nombre_completo,original.correo,original.telefono,original.grupo,1]);await db.execute('UPDATE carreras SET nombre = ? WHERE id = ?',[career.nombre,1]);await db.execute('UPDATE tutores SET nombre_completo = ? WHERE id = ?',[tutor.nombre_completo,1]);});}
});
test('T-HU10-09 inspector de todo el sistema sin secretos, rutas de disco ni datos ajenos',async({page,baseURL})=>{
 const errors=observePage(page);await loginAs(page);const client=httpClient(baseURL);await client.login();await client.refreshCsrf();const refs=await preparedResources(client);
 const config=loadConfig(),sensitive=[config.db.password,config.sessionSecret,config.encryptionKey.toString('base64'),config.hmacKey.toString('base64')].filter(Boolean);const inspections=[];const paths=[];
 page.on('response',response=>{const type=response.headers()['content-type']||'';if(!/json|text\/html/.test(type))return;inspections.push((async()=>{const body=await response.text();paths.push(new URL(response.url()).pathname);for(const secret of sensitive)expect(body.includes(secret)).toBe(false);expect(body).not.toMatch(/storage[\\/]|ER_PARSE_ERROR|sqlMessage|"stack"/);if(type.includes('json')){const check=value=>{if(!value||typeof value!=='object')return;for(const [key,child]of Object.entries(value)){expect(['password','password_hash','usuario_cifrado','usuario_hash','tutor_id']).not.toContain(key);check(child);}};check(JSON.parse(body));}})());});
 for(const path of pages(refs)){await page.goto(path);await expect(page.locator('h1').first()).toBeVisible();}
 await page.evaluate(async refs=>{for(const path of ['/api/yo','/api/alumnos','/api/inicio/resumen','/api/expedientes','/api/alumnos/1','/api/alumnos/1/expediente','/api/alumnos/1/tutorias','/api/tutorias','/api/canalizaciones','/api/canalizaciones/'+refs.canalizacion]){const r=await fetch(path);if(!r.ok)throw new Error('Lectura no disponible');await r.json();}for(const path of ['/api/fichas/'+refs.ficha+'/descargar','/api/canalizaciones/'+refs.canalizacion+'/formato.docx']){const r=await fetch(path);if(!r.ok)throw new Error('Descarga no disponible');await r.arrayBuffer();}},refs);
 expect(await page.evaluate(()=>({cookie:document.cookie,local:Object.keys(localStorage),session:Object.keys(sessionStorage)}))).toEqual({cookie:'',local:[],session:[]});
 await fs.mkdir('evidencias/HU-10',{recursive:true});for(const width of [1280,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:`evidencias/HU-10/inspector-${width}.png`,fullPage:true});}
 await Promise.all(inspections);expect(paths.length).toBeGreaterThanOrEqual(27);expect(errors).toEqual([]);await fs.writeFile('evidencias/HU-10/inspector.json',JSON.stringify({respuestas_inspeccionadas:paths.length,rutas:[...new Set(paths)],sin_secretos:true,sin_almacenamiento_navegador:true,errores:errors},null,2));
});
