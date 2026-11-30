import { beforeEach, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import http from 'node:http';
import { setTimeout } from 'node:timers/promises';
import { resetTestDatabase, startApp, httpClient } from '../helpers/api.mjs';
import { form,pdf,png,jpg,doc,docx,snapshotFiles,cleanupCreatedFiles,testUploadDirectory,uuidFile } from '../helpers/uploads.mjs';

let context, client, beforeFiles;
beforeEach(async () => {
  context=undefined; beforeFiles=await snapshotFiles(); resetTestDatabase();
  context=await startApp({MAX_UPLOAD_MB:'1'}); client=httpClient(context.baseURL);
  assert.equal((await client.login()).status,200); await client.refreshCsrf();
});
afterEach(async () => { if(context) await context.close(); if(beforeFiles) await cleanupCreatedFiles(beforeFiles); });
const upload = data => client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:data});

test('T-HU04-01 PDF válido se guarda en MySQL y disco con nombre UUID',async () => {
  const response=await upload(form()); assert.equal(response.status,201);
  const result=await response.json();
  const [[row]]=await context.pool.execute('SELECT id,nombre_original,nombre_almacenado,mime,tamano_bytes,ruta_relativa,requisitada FROM fichas_identificacion WHERE id = ?',[result.id]);
  assert.equal(row.nombre_original,'identificacion.pdf'); assert.match(row.nombre_almacenado,uuidFile);
  assert.equal(row.mime,'application/pdf'); assert.equal(row.tamano_bytes,pdf.length); assert.equal(row.requisitada,1);
  assert.ok(!path.isAbsolute(row.ruta_relativa) && !row.ruta_relativa.includes('..'));
  assert.deepEqual(await fs.readFile(path.join(testUploadDirectory,row.nombre_almacenado)),pdf);
  assert.ok(!JSON.stringify(result).match(/nombre_almacenado|ruta_relativa|storage/i));
});

test('T-HU04-02 alumno, archivo y casilla obligatorios sin filas ni archivos huérfanos',async () => {
  assert.equal((await client.request('/api/fichas',{method:'POST',rawBody:form()})).status,400);
  for(const data of [form({file:false}),form({requisitada:undefined}),form({requisitada:'0'})]) {
    const response=await upload(data); assert.equal(response.status,400); assert.ok((await response.json()).error);
    assert.deepEqual(await snapshotFiles(),beforeFiles);
  }
  const [[row]]=await context.pool.execute('SELECT COUNT(id) AS cantidad FROM fichas_identificacion'); assert.equal(row.cantidad,0);
});

test('T-HU04-03 extensión y firma reales, con los seis tipos permitidos',async () => {
  for(const filename of ['x.exe','x.js','x.html']) {
    assert.ok([400,415].includes((await upload(form({filename}))).status));
    assert.deepEqual(await snapshotFiles(),beforeFiles);
  }
  assert.equal((await upload(form({bytes:Buffer.from('MZ ejecutable'),filename:'falsa.pdf'}))).status,415);
  assert.equal((await upload(form({bytes:pdf,filename:'falsa.png'}))).status,415);
  assert.deepEqual(await snapshotFiles(),beforeFiles);
  for(const [filename,bytes] of [['a.pdf',pdf],['a.png',png],['a.jpg',jpg],['a.jpeg',jpg],['a.doc',doc],['a.docx',await docx()]]) {
    assert.equal((await upload(form({filename,bytes}))).status,201,filename);
  }
});

test('T-HU04-04 límite de 1 MB rechaza archivo de 2 MB y limpia el disco',async () => {
  const bytes=Buffer.concat([pdf,Buffer.alloc(2*1024*1024)]);
  assert.equal((await upload(form({bytes}))).status,413);
  assert.deepEqual(await snapshotFiles(),beforeFiles);
});

test('T-HU04-05 alumno ajeno y sin sesión se rechazan antes de guardar; falta CSRF rechazada',async () => {
  assert.equal((await client.request('/api/alumnos/9/ficha',{method:'POST',rawBody:form()})).status,404);
  const anonymous=httpClient(context.baseURL);
  assert.equal((await anonymous.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form()})).status,401);
  assert.equal((await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form(),csrf:false})).status,403);
  assert.deepEqual(await snapshotFiles(),beforeFiles);
});

test('T-HU04-06 nombres maliciosos se sanean y siempre se almacenan dentro del directorio privado',async () => {
  for(const filename of ['../../x.pdf','..\\..\\x.pdf','a<script>.pdf','ficha con ácentos.pdf','a'.repeat(280)+'.pdf']) {
    const response=await upload(form({filename})); assert.equal(response.status,201);
    const {id}=await response.json();
    const [[row]]=await context.pool.execute('SELECT nombre_original,nombre_almacenado FROM fichas_identificacion WHERE id = ?',[id]);
    assert.ok(!/[<>\\/\r\n]/.test(row.nombre_original)); assert.ok(row.nombre_original.length<=255);
    if (filename === 'ficha con ácentos.pdf') assert.equal(row.nombre_original,filename);
    assert.match(row.nombre_almacenado,uuidFile);
    assert.equal(path.dirname(path.resolve(testUploadDirectory,row.nombre_almacenado)),path.resolve(testUploadDirectory));
    assert.deepEqual(await fs.readFile(path.join(testUploadDirectory,row.nombre_almacenado)),pdf);
  }
});

test('T-HU04-07 descarga autenticada idéntica, attachment y sin acceso ajeno o directo',async () => {
  const {id}=await (await upload(form())).json();
  const response=await client.request(`/api/fichas/${id}/descargar`); assert.equal(response.status,200);
  assert.match(response.headers.get('content-disposition'),/^attachment;/);
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  assert.equal(hash(Buffer.from(await response.arrayBuffer())),hash(pdf));
  const other=httpClient(context.baseURL); assert.equal((await other.login('tutor.lopez')).status,200);
  assert.equal((await other.request(`/api/fichas/${id}/descargar`)).status,404);
  assert.equal((await fetch(context.baseURL+`/api/fichas/${id}/descargar`)).status,401);
  const [[row]]=await context.pool.execute('SELECT nombre_almacenado FROM fichas_identificacion WHERE id = ?',[id]);
  assert.equal((await client.request('/storage/'+row.nombre_almacenado)).status,404);
});

test('T-HU04-08 segunda ficha reemplaza lógicamente la primera y solo la vigente es descargable',async () => {
  const first=await (await upload(form())).json();
  const second=await (await upload(form({filename:'segunda.pdf'}))).json();
  const [rows]=await context.pool.execute('SELECT id,eliminado_en,nombre_almacenado FROM fichas_identificacion WHERE alumno_id = ? ORDER BY id',[1]);
  assert.equal(rows.length,2); assert.ok(rows[0].eliminado_en); assert.equal(rows[1].eliminado_en,null);
  assert.equal(rows[0].id,first.id); assert.equal(rows[1].id,second.id);
  assert.ok(await fs.stat(path.join(testUploadDirectory,rows[0].nombre_almacenado)));
  assert.equal((await client.request(`/api/fichas/${first.id}/descargar`)).status,404);
  assert.equal((await client.request(`/api/fichas/${second.id}/descargar`)).status,200);
  assert.equal((await (await client.request('/api/inicio/resumen')).json()).expedientes,1);
});

test('Carga interrumpida elimina el archivo parcial y no deja metadatos',async () => {
  const {token}=await (await client.request('/api/csrf')).json();
  const boundary='tutolify-prueba-interrumpida';
  const request=http.request(context.baseURL+'/api/alumnos/1/ficha',{method:'POST',headers:{
    Cookie:client.cookie,'X-CSRF-Token':token,'Content-Type':'multipart/form-data; boundary='+boundary,
  }});
  let requestError;
  request.on('error',error=>{requestError=error;});
  request.write(`--${boundary}\r\nContent-Disposition: form-data; name="requisitada"\r\n\r\n1\r\n--${boundary}\r\nContent-Disposition: form-data; name="archivo"; filename="parcial.pdf"\r\nContent-Type: application/pdf\r\n\r\n`);
  request.write(pdf);
  async function until(predicate) {
    const deadline=Date.now()+3000;
    while(!(await predicate())) { assert.ok(Date.now()<deadline,'La condición del streaming debe cumplirse.'); await setTimeout(20); }
  }
  try {
    await until(async()=> (await snapshotFiles()).size>beforeFiles.size);
  } finally {
    if (!request.destroyed) await new Promise(resolve=>{request.once('close',resolve);request.destroy();});
  }
  if (requestError) assert.equal(requestError.code,'ECONNRESET');
  await until(async()=> (await snapshotFiles()).size===beforeFiles.size);
  const [[row]]=await context.pool.execute('SELECT COUNT(id) AS cantidad FROM fichas_identificacion');
  assert.equal(row.cantidad,0);
});

test('Dos cargas concurrentes mantienen una sola ficha vigente',async () => {
  const responses=await Promise.all([upload(form({filename:'primera.pdf'})),upload(form({filename:'segunda.pdf'}))]);
  for(const response of responses) assert.equal(response.status,201);
  const [[row]]=await context.pool.execute('SELECT COUNT(id) AS total, SUM(eliminado_en IS NULL) AS vigentes FROM fichas_identificacion WHERE alumno_id = ?',[1]);
  assert.equal(row.total,2); assert.equal(Number(row.vigentes),1);
});
