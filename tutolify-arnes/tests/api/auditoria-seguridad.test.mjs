import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { resetTestDatabase,startApp,httpClient } from '../helpers/api.mjs';
import { form,pdf,snapshotFiles,cleanupCreatedFiles } from '../helpers/uploads.mjs';
import { apiInventory,preparedResources,alumnoBody,tutoriaBody,canalizacionBody } from '../helpers/api-inventory.mjs';

test('T-AUD-03 ataques adicionales SQL/XSS en cada ruta, filtro y campo estructurado, sin 500',async()=>{
 resetTestDatabase();const app=await startApp({SESSION_IDLE_SECONDS_TEST:'60'}),files=await snapshotFiles();
 const report={base:'tutolify_test',rutas:[],campos:[],filtros:[]};
 try{
  const client=httpClient(app.baseURL);assert.equal((await client.login()).status,200);await client.refreshCsrf();
  const refs=await preparedResources(client);
  for(const payload of ["' OR '1'='1",'<img src=x onerror="window.__aud=1">','"><svg onload="window.__aud=1">']){
   for(const item of apiInventory(refs).filter(r=>r.path.includes(':id'))){
    const url=item.path.replace(':id',encodeURIComponent(payload));
    const body=item.path.includes('/alumnos/')?alumnoBody:item.path.includes('/tutorias/')?tutoriaBody:{...canalizacionBody,estatus:'pendiente'};
    const response=await client.request(url,{method:item.method,...(item.method==='PUT'?{body}:{})});
    assert.ok([400,404].includes(response.status),item.method+' '+url);
    report.rutas.push({ruta:item.method+' '+item.path,carga:payload,estado:response.status});
   }
   for(const key of Object.keys(alumnoBody)){const r=await client.request('/api/alumnos/1',{method:'PUT',body:{...alumnoBody,[key]:payload}});assert.equal(r.status,400);report.campos.push({ruta:'/api/alumnos/1',campo:key,carga:payload,estado:r.status});}
   for(const [route,body,free] of [['/api/tutorias',tutoriaBody,'observaciones'],['/api/canalizaciones',canalizacionBody,'motivo']]){
    for(const key of Object.keys(body).filter(k=>k!==free)){
     const response=await client.request(route,{method:'POST',body:{...body,[key]:payload}});assert.equal(response.status,400);
     report.campos.push({ruta:route,campo:key,carga:payload,estado:response.status});
    }
   }
   for(const route of ['/api/alumnos?q=','/api/tutorias?alumno_id=','/api/canalizaciones?estatus=']){
    const response=await client.request(route+encodeURIComponent(payload));assert.equal(response.status,route.includes('?q=')?200:400);
    if(route.includes('?q='))assert.deepEqual((await response.json()).alumnos,[]);
    report.filtros.push({ruta:route,carga:payload,estado:response.status});
   }
  }
  const [[rows]]=await app.pool.execute('SELECT (SELECT COUNT(id) FROM usuarios) AS usuarios,(SELECT COUNT(id) FROM alumnos) AS alumnos');
  assert.deepEqual(rows,{usuarios:3,alumnos:24});report.tablasIntactas=rows;
 }finally{await app.close();await cleanupCreatedFiles(files);await fs.writeFile('evidencias/auditoria/ataques-adicionales.json',JSON.stringify(report,null,2));}
});

test('T-AUD-04 archivos engañosos, traversal, doble extensión, descargas ajenas y sesión robada',async()=>{
 resetTestDatabase();const app=await startApp({SESSION_IDLE_SECONDS_TEST:'60'}),files=await snapshotFiles();
 const report={base:'tutolify_test',archivos:[],recursos:[]};
 try{
  const client=httpClient(app.baseURL);assert.equal((await client.login()).status,200);await client.refreshCsrf();
  for(const filename of ['ficha.pdf.exe','ficha.exe.pdf','../../ficha.pdf','ficha.pdf.pdf']){
   const bytes=filename==='../../ficha.pdf'||filename==='ficha.pdf.pdf'?pdf:Buffer.from('MZ ejecutable de prueba');
   const response=await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form({filename,bytes})});
   const expected=bytes===pdf?201:415;assert.equal(response.status,expected,filename);
   if(response.status===201){
    const {id}=await response.json();const [[row]]=await app.pool.execute('SELECT nombre_original,nombre_almacenado,ruta_relativa FROM fichas_identificacion WHERE id = ?',[id]);
    assert.ok(!row.nombre_original.includes('..'));assert.match(row.nombre_almacenado,/^[a-f0-9-]{36}\.pdf$/);
    assert.ok(!row.ruta_relativa.includes('..'));
    const other=httpClient(app.baseURL);assert.equal((await other.login('tutor.lopez')).status,200);
    assert.equal((await other.request('/api/fichas/'+id+'/descargar')).status,404);
    const downloaded=await client.request('/api/fichas/'+id+'/descargar');assert.equal(downloaded.status,200);assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()),pdf);
   }
   report.archivos.push({nombre:filename,estado:response.status,contenido:bytes===pdf?'PDF real':'MZ falso'});
  }
  for(const url of ['/storage','/storage/fichas','/.env','/src','/src/app.js']){const r=await client.request(url);assert.equal(r.status,404);report.recursos.push({ruta:url,estado:r.status});}
  const stolen=client.cookie;
  await client.refreshCsrf();assert.equal((await client.request('/api/logout',{method:'POST'})).status,204);
  assert.equal((await fetch(app.baseURL+'/api/yo',{headers:{Cookie:stolen}})).status,401);
  report.cookieRobadaTrasLogout=401;
  const [[count]]=await app.pool.execute('SELECT COUNT(id) AS n FROM fichas_identificacion');assert.equal(count.n,2);
 }finally{await app.close();await cleanupCreatedFiles(files);assert.deepEqual(await snapshotFiles(),files);await fs.writeFile('evidencias/auditoria/archivos-hostiles.json',JSON.stringify(report,null,2));}
});
