import { appFileURL } from '../helpers/app-path.mjs';
import { beforeEach,afterEach,test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import bcrypt from 'bcryptjs';
import { resetTestDatabase,startApp,httpClient,testCredentials } from '../helpers/api.mjs';
import { form,snapshotFiles,cleanupCreatedFiles } from '../helpers/uploads.mjs';
import { apiInventory,declaredApiRoutes,preparedResources,alumnoBody,tutoriaBody,canalizacionBody } from '../helpers/api-inventory.mjs';
const { decryptUsername,usernameHash } = await import(appFileURL('src/services/credentials.js'));
const { loadConfig } = await import(appFileURL('src/config.js'));
let ctx,client,files;
beforeEach(async()=>{ctx=undefined;resetTestDatabase();ctx=await startApp({LOGIN_RATE_SECONDS_TEST:'900'});files=await snapshotFiles();client=httpClient(ctx.baseURL);await client.login();await client.refreshCsrf();});
afterEach(async()=>{if(ctx){await ctx.close();await cleanupCreatedFiles(files);}});
test('T-HU10-01 inventario completo y matriz de autorización de cada endpoint',async()=>{
 const refs=await preparedResources(client),inventory=apiInventory(refs);assert.deepEqual(inventory.map(r=>r.method+' '+r.path).sort(),await declaredApiRoutes());
 const other=httpClient(ctx.baseURL);await other.login('tutor.lopez');await other.refreshCsrf();const report=[];
 for(const item of inventory){
  if(item.scope==='public'){const publicClient=httpClient(ctx.baseURL);if(item.method==='GET')assert.equal((await publicClient.request(item.url)).status,200);else assert.equal((await publicClient.login()).status,200);report.push({ruta:item.method+' '+item.path,publica:true});continue;}
  const options=()=>({method:item.method,...item.options,...(item.options.upload?{rawBody:form()}:{})});
  assert.equal((await httpClient(ctx.baseURL).request(item.url,options())).status,401,item.path+' anónimo');
  let otherOptions=options(),foreignStatus=item.status;
  if(item.scope==='owned')foreignStatus=404;
  if(item.scope==='create'){foreignStatus=404;otherOptions={...otherOptions,body:{...otherOptions.body,alumno_id:1}};}
  const rb=await other.request(item.url,otherOptions);assert.equal(rb.status,foreignStatus,item.path+' tutor B');
  if(item.method==='GET'&&foreignStatus===200){const body=await rb.text();assert.ok(!body.includes('Ana Sofía Martínez López'));}
  const ra=await client.request(item.url,options());assert.equal(ra.status,item.status,item.path+' tutor A');
  if(ra.status===200&&!item.path.endsWith('/descargar')&&!item.path.endsWith('.docx')){const text=await ra.text();assert.ok(!/"(?:password_hash|usuario_cifrado|usuario_hash|tutor_id)"/.test(text));}
  report.push({ruta:item.method+' '+item.path,anonimo:401,tutor_b:foreignStatus,tutor_a:item.status});
 }
 await fs.mkdir('evidencias/HU-10',{recursive:true});await fs.writeFile('evidencias/HU-10/matriz-autorizacion.json',JSON.stringify(report,null,2));
});
test('T-HU10-03 sin rutas administrativas, rol inmutable y cuenta administrativa no inicia sesión',async()=>{
 for(const route of ['/api/admin/usuarios','/api/admin/roles','/admin'])assert.equal((await client.request(route)).status,404);
 for(const body of [{...alumnoBody,rol:'administrador'},{...alumnoBody,rol_id:2}])assert.equal((await client.request('/api/alumnos/1',{method:'PUT',body})).status,400);
 assert.equal((await client.request('/api/tutorias',{method:'POST',body:{...tutoriaBody,rol:'administrador'}})).status,400);assert.equal((await client.request('/api/canalizaciones',{method:'POST',body:{...canalizacionBody,rol_id:2}})).status,400);
 const [[row]]=await ctx.pool.execute('SELECT rol_id FROM usuarios WHERE id = ?',[1]);assert.equal(row.rol_id,1);
 await ctx.pool.execute('UPDATE usuarios SET rol_id = ? WHERE id = ?',[2,1]);try{assert.equal((await httpClient(ctx.baseURL).login()).status,401);}finally{await ctx.pool.execute('UPDATE usuarios SET rol_id = ? WHERE id = ?',[1,1]);}
});
test('T-HU10-04 SQL en rutas, query y cada campo de entrada sin 500 ni datos ajenos',async()=>{
 const refs=await preparedResources(client),credentials=await testCredentials();
 const payloads=["' OR '1'='1","admin'--",'1; DROP TABLE alumnos;--',"' UNION SELECT password_hash FROM usuarios--"];
 for(const payload of payloads){
  for(const item of apiInventory(refs).filter(r=>r.path.includes(':id'))){const path=item.path.replace(':id',encodeURIComponent(payload));const r=await client.request(path,{method:item.method,...(item.method==='PUT'?{body:item.path.includes('/alumnos/')?alumnoBody:item.path.includes('/tutorias/')?tutoriaBody:{...canalizacionBody,estatus:'pendiente'}}:{})});assert.ok([400,404].includes(r.status),path);}
  for(const path of ['/api/alumnos?q='+encodeURIComponent(payload),'/api/tutorias?alumno_id='+encodeURIComponent(payload),'/api/canalizaciones?estatus='+encodeURIComponent(payload)]){const r=await client.request(path);assert.ok([200,400].includes(r.status));const text=await r.text();assert.ok(!text.includes('Lucía Valentina'));assert.ok(!text.includes('password_hash'));}
  for(const key of Object.keys(alumnoBody))assert.equal((await client.request('/api/alumnos/1',{method:'PUT',body:{...alumnoBody,[key]:payload}})).status,400);
  for(const [base,body,free] of [['/api/tutorias',tutoriaBody,'observaciones'],['/api/canalizaciones',canalizacionBody,'motivo']])for(const key of Object.keys(body)){const input=key===free?payload+' texto de prueba':payload;const r=await client.request(base,{method:'POST',body:{...body,[key]:input}});assert.equal(r.status,key===free?201:400);if(key===free){const value=await r.json();assert.equal((value.tutoria||value.canalizacion)[free],input);}}
  for(const [path,body,free] of [['/api/tutorias/'+refs.tutoria,tutoriaBody,'observaciones'],['/api/canalizaciones/'+refs.canalizacion,{...canalizacionBody,estatus:'pendiente'},'motivo']])for(const key of Object.keys(body)){const input=key===free?payload+' texto de prueba':payload;const r=await client.request(path,{method:'PUT',body:{...body,[key]:input}});assert.equal(r.status,key===free?200:400);if(key===free){const value=await r.json();assert.equal((value.tutoria||value.canalizacion)[free],input);}}
  assert.equal((await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form({filename:payload+'.pdf'})})).status,201);
  assert.equal((await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form({requisitada:payload})})).status,400);
  assert.equal((await client.request('/api/fichas',{method:'POST',body:{alumno_id:payload}})).status,400);
  for(const key of ['usuario','contrasena']){const unauth=httpClient(ctx.baseURL);await unauth.refreshCsrf();assert.notEqual((await unauth.request('/api/login',{method:'POST',body:{usuario:credentials.usuario,contrasena:credentials.contrasena,[key]:payload}})).status,200);}
 }
 for(const path of ['/api/alumnos/%E0%A4%A','/api/tutorias/%ZZ','/api/canalizaciones/%E0%A4%A/formato.docx'])assert.ok([400,404].includes((await client.request(path,{method:path.includes('/tutorias/')?'DELETE':'GET'})).status),path);
 const [[counts]]=await ctx.pool.execute('SELECT (SELECT COUNT(id) FROM alumnos) AS alumnos,(SELECT COUNT(id) FROM usuarios) AS usuarios,(SELECT COUNT(id) FROM carreras) AS carreras,(SELECT COUNT(id) FROM areas_apoyo) AS areas,(SELECT COUNT(id) FROM tutorias) AS tutorias,(SELECT COUNT(id) FROM canalizaciones) AS canalizaciones');assert.deepEqual(counts,{alumnos:24,usuarios:3,carreras:5,areas:5,tutorias:26,canalizaciones:17});
});
test('T-HU10-05 XSS en API estructurada se rechaza y en texto libre se conserva literalmente',async()=>{
 const refs=await preparedResources(client),credentials=await testCredentials();
 for(const payload of ['<script>window.__xss=1</script>','<img src=x onerror="window.__xss=1">','"><svg onload="window.__xss=1">']){
  for(const key of Object.keys(alumnoBody))assert.equal((await client.request('/api/alumnos/1',{method:'PUT',body:{...alumnoBody,[key]:payload}})).status,400);
  for(const [path,body,free,key] of [['/api/tutorias',tutoriaBody,'observaciones','tutoria'],['/api/canalizaciones',canalizacionBody,'motivo','canalizacion']]){const r=await client.request(path,{method:'POST',body:{...body,[free]:payload}});assert.equal(r.status,201);assert.equal((await r.json())[key][free],payload);}
  for(const [path,body,free,key] of [['/api/tutorias/'+refs.tutoria,tutoriaBody,'observaciones','tutoria'],['/api/canalizaciones/'+refs.canalizacion,{...canalizacionBody,estatus:'pendiente'},'motivo','canalizacion']]){const r=await client.request(path,{method:'PUT',body:{...body,[free]:payload}});assert.equal(r.status,200);assert.equal((await r.json())[key][free],payload);}
  const upload=await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form({filename:payload+'.pdf'})});assert.equal(upload.status,201);const f=await upload.json();const [[stored]]=await ctx.pool.execute('SELECT nombre_original FROM fichas_identificacion WHERE id = ?',[f.id]);assert.ok(!/[<>"']/.test(stored.nombre_original));
  assert.equal((await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form({requisitada:payload})})).status,400);
  for(const key of ['usuario','contrasena']){const anonymous=httpClient(ctx.baseURL);await anonymous.refreshCsrf();const result=await anonymous.request('/api/login',{method:'POST',body:{usuario:credentials.usuario,contrasena:credentials.contrasena,[key]:payload}});assert.equal(result.status,401);assert.ok(!(await result.text()).includes(payload));}
  const r=await client.request('/api/alumnos?q='+encodeURIComponent(payload));assert.equal(r.status,200);assert.deepEqual((await r.json()).alumnos,[]);
 }
});
test('T-HU10-06 cabeceras, cookie y no-store en todos los endpoints privados de lectura',async()=>{
 const refs=await preparedResources(client);for(const item of apiInventory(refs).filter(r=>r.method==='GET'&&r.scope!=='public')){const r=await client.request(item.url);assert.equal(r.status,200);assert.equal(r.headers.get('x-powered-by'),null);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(r.headers.get('referrer-policy'),'no-referrer');assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('content-security-policy'),/script-src 'self'/);assert.ok(!r.headers.get('content-security-policy').includes('unsafe-inline'));}
 const session=httpClient(ctx.baseURL);const r=await session.login();const cookie=r.headers.getSetCookie().join(';');assert.match(cookie,/HttpOnly/i);assert.match(cookie,/SameSite=Strict/i);
});
test('T-HU10-07 cada modificación sin CSRF falla 403, incluidas login y logout',async()=>{
 const refs=await preparedResources(client);const before=(await ctx.pool.execute('SELECT COUNT(id) AS n FROM tutorias'))[0][0].n;
 for(const item of apiInventory(refs).filter(r=>r.method!=='GET')){const r=await client.request(item.url,{method:item.method,csrf:false,...item.options,...(item.options.upload?{rawBody:form()}:{})});assert.equal(r.status,403,item.path);}
 assert.equal((await ctx.pool.execute('SELECT COUNT(id) AS n FROM tutorias'))[0][0].n,before);assert.equal((await client.request('/api/yo')).status,200);
});
test('T-HU10-08 limitadores de login y API general activos, con Retry-After',async()=>{
 assert.equal(ctx.app.locals.config.loginRateWindowMs,900000);
 let result;for(let i=0;i<35;i++){result=await client.request('/api/login',{method:'POST',body:{}});if(result.status===429)break;assert.equal(result.status,400);}assert.equal(result.status,429);assert.ok(result.headers.get('retry-after'));
 let apiResult;const anonymous=httpClient(ctx.baseURL);for(let i=0;i<310;i++){apiResult=await anonymous.request('/api/yo');if(apiResult.status===429)break;assert.equal(apiResult.status,401);}assert.equal(apiResult.status,429);assert.ok(apiResult.headers.get('retry-after'));
});
test('T-HU10-08 ventana corta solo en pruebas y desarrollo conserva quince minutos',()=>{
 assert.equal(loadConfig({...process.env,NODE_ENV:'development',LOGIN_RATE_SECONDS_TEST:'5'}).loginRateWindowMs,900000);
 assert.equal(loadConfig({...process.env,NODE_ENV:'test',LOGIN_RATE_SECONDS_TEST:undefined}).loginRateWindowMs,5000);
 assert.equal(loadConfig({...process.env,NODE_ENV:'test',LOGIN_RATE_SECONDS_TEST:'900'}).loginRateWindowMs,900000);
});
test('T-HU10-08 error 500 simulado, JSON inválido y exceso de tamaño no revelan SQL ni stack',async()=>{
 const original=ctx.pool.execute,logger=console.error;const logs=[];
 ctx.pool.execute=function(sql,...args){if(sql.includes('a.nombre_completo')&&sql.includes('LIKE'))return Promise.reject(Object.assign(new Error('SELECT secreto FROM usuarios; stack privado'),{code:'ER_SIMULADO'}));return original.call(this,sql,...args);};console.error=(...args)=>logs.push(args.join(' '));
 try{const r=await client.request('/api/alumnos');assert.equal(r.status,500);assert.deepEqual(await r.json(),{error:'Ocurrió un error. Intenta de nuevo más tarde.'});assert.ok(!logs.join(' ').includes('SELECT'));}finally{ctx.pool.execute=original;console.error=logger;}
 assert.equal((await client.request('/api/tutorias',{method:'POST',rawBody:'{',headers:{'Content-Type':'application/json'}})).status,400);
 assert.equal((await client.request('/api/tutorias',{method:'POST',body:{observaciones:'a'.repeat(110000)}})).status,413);
});
test('T-HU10-10 auditoría de login correcto/fallido/bloqueo/logout sin credenciales',async()=>{
 const credentials=await testCredentials(),failed=httpClient(ctx.baseURL);await failed.refreshCsrf();for(let i=0;i<5;i++)await failed.request('/api/login',{method:'POST',body:{usuario:credentials.usuario,contrasena:'Incorrecta9'}});
 await client.request('/api/alumnos/9');assert.equal((await client.request('/api/logout',{method:'POST'})).status,204);
 const [rows]=await ctx.pool.execute('SELECT evento,detalle FROM bitacora_seguridad ORDER BY id');for(const name of ['login_correcto','login_fallido','bloqueo','logout','acceso_denegado'])assert.ok(rows.some(row=>row.evento===name),name);const dump=JSON.stringify(rows);for(const secret of [credentials.usuario,credentials.contrasena,'Incorrecta9'])assert.equal(dump.includes(secret),false);
});
test('T-HU10-11 escaneo original sin hallazgos',()=>{const r=spawnSync(process.execPath,['scripts/security-scan.mjs'],{encoding:'utf8'});assert.equal(r.status,0);assert.match(r.stdout,/limpio/);});
test('T-HU10-12 dump de usuarios sin credenciales claras, bcrypt y AES-GCM verificables',async()=>{
 const [rows]=await ctx.pool.execute('SELECT usuario_cifrado,usuario_hash,password_hash FROM usuarios ORDER BY id');const dump=JSON.stringify(rows);assert.equal(rows.length,3);
 for(const username of ['tutor.garcia','tutor.lopez','tutor.ramos']){const credentials=await testCredentials(username);assert.equal(dump.includes(credentials.usuario),false);assert.equal(dump.includes(credentials.contrasena),false);const row=rows.find(row=>row.usuario_hash===usernameHash(credentials.usuario));assert.ok(row);assert.equal(decryptUsername(row.usuario_cifrado)===credentials.usuario,true);assert.ok(bcrypt.getRounds(row.password_hash)>=12);assert.equal(await bcrypt.compare(credentials.contrasena,row.password_hash),true);assert.equal(row.usuario_cifrado.includes(Buffer.from(credentials.usuario)),false);}
});
