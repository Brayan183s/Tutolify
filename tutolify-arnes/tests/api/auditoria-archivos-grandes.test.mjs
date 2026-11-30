import { appFileURL } from '../helpers/app-path.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createHash,randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';
import { resetTestDatabase,httpClient } from '../helpers/api.mjs';
import { snapshotFiles,cleanupCreatedFiles,testUploadDirectory } from '../helpers/uploads.mjs';
const { loadConfig } = await import(appFileURL('src/config.js'));

const MiB=1024*1024;
async function sha256(file){const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex');}
async function syntheticPdf(file,size){
 const handle=await fs.open(file,'wx');
 try{await handle.truncate(size);await handle.write(Buffer.from('%PDF-1.4\n'),0,9,0);await handle.write(Buffer.from('\n%%EOF'),0,6,size-6);}
 finally{await handle.close();}
}
function message(child,tipo){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{cleanup();reject(new Error('El servidor de auditoría no respondió: '+tipo));},15_000);
  const receive=value=>{if(value.tipo===tipo){cleanup();resolve(value);}};
  const exited=()=>{cleanup();reject(new Error('El servidor terminó antes de '+tipo));};
  function cleanup(){clearTimeout(timer);child.off('message',receive);child.off('exit',exited);}
  child.on('message',receive);child.on('exit',exited);
 });
}
async function upload(url,file,cookie,token){
 const boundary='auditoria-'+randomUUID();
 const prefix=Buffer.from('--'+boundary+'\r\nContent-Disposition: form-data; name="requisitada"\r\n\r\n1\r\n--'+boundary+'\r\nContent-Disposition: form-data; name="archivo"; filename="sintetico.pdf"\r\nContent-Type: application/pdf\r\n\r\n');
 const suffix=Buffer.from('\r\n--'+boundary+'--\r\n');
 const stat=await fs.stat(file);
 const request=http.request(url,{method:'POST',headers:{Cookie:cookie,'X-CSRF-Token':token,'Content-Type':'multipart/form-data; boundary='+boundary,'Content-Length':prefix.length+stat.size+suffix.length}});
 request.setTimeout(120_000,()=>request.destroy(new Error('Tiempo de subida agotado')));
 const source=createReadStream(file,{highWaterMark:256*1024});
 const response=new Promise((resolve,reject)=>{
  request.on('error',reject);source.on('error',reject);
  request.on('response',res=>{const chunks=[];res.on('data',chunk=>chunks.push(chunk));res.on('error',reject);res.on('end',()=>{try{resolve({status:res.statusCode,body:JSON.parse(Buffer.concat(chunks).toString('utf8'))});}catch(error){reject(error);}});});
 });
 request.write(prefix);
 source.on('end',()=>{if(!request.destroyed)request.end(suffix);});
 source.pipe(request,{end:false});
 // Un 413 puede llegar antes del último drain: leer la respuesta y cerrar la
 // fuente independientemente del productor conserva streaming y evita la espera.
 try{return await response;}
 finally{
  source.unpipe(request);const closed=source.closed?null:once(source,'close');
  source.destroy();request.destroy();if(closed)await closed;
 }
}

test('T-AUD-05 PDF de 300 MiB por streaming, límite real 800 MiB y rechazo limpio de 801 MiB', {timeout:180_000},async t=>{
 const disk=await fs.statfs(process.cwd());const free=disk.bsize*disk.bavail;
 const report={base:'tutolify_test',espacioLibreBytes:free,maxUploadMB:800};
 if(free<3*1024**3){report.omitido='Menos de 3 GiB libres';await fs.writeFile('evidencias/auditoria/archivos-grandes.json',JSON.stringify(report,null,2));t.skip(report.omitido);return;}
 resetTestDatabase();
 const files=await snapshotFiles();const tempRoot=path.resolve('tmp','auditoria-grandes-'+randomUUID());
 await fs.mkdir(tempRoot);
 const sources=[path.join(tempRoot,'300.pdf'),path.join(tempRoot,'801.pdf')];
 const child=spawn(process.execPath,['tests/helpers/auditoria-servidor.mjs'],{env:{...process.env,NODE_ENV:'test',MAX_UPLOAD_MB:'800',SESSION_IDLE_SECONDS_TEST:'60'},windowsHide:true,stdio:['ignore','pipe','pipe','ipc']});
 let logs='';child.stdout.on('data',chunk=>{logs+=chunk;});child.stderr.on('data',chunk=>{logs+=chunk;});
 let db;
 try{
  const ready=await message(child,'listo');assert.equal(ready.maxUploadBytes,800*MiB);
  const client=httpClient(ready.url);assert.equal((await client.login()).status,200);
  const {token}=await(await client.request('/api/csrf')).json();
  const config=loadConfig();assert.equal(config.db.database,'tutolify_test');
  db=await mysql.createConnection(config.db);
  for(const sizeMB of [300,801]){
   const file=sources[sizeMB===300?0:1];await syntheticPdf(file,sizeMB*MiB);
   const originalHash=await sha256(file);
   const started=message(child,'midiendo');child.send('medir');await started;
   const start=performance.now();const response=await upload(ready.url+'/api/alumnos/1/ficha',file,client.cookie,token);const duration=performance.now()-start;
   const measured=message(child,'memoria');child.send('resultado');const memory=await measured;
   const rssDelta=memory.peak.rss-memory.baseline.rss;
   const item={tamanoMiB:sizeMB,tamanoBytes:sizeMB*MiB,estado:response.status,duracionMs:Math.round(duration),memoria:memory,incrementoRssBytes:rssDelta,sha256Origen:originalHash};
   if(sizeMB===300){
    assert.equal(response.status,201);const [[stored]]=await db.execute('SELECT id,nombre_almacenado,tamano_bytes FROM fichas_identificacion WHERE id = ?',[response.body.id]);
    const target=path.join(testUploadDirectory,stored.nombre_almacenado);
    assert.equal(stored.tamano_bytes,sizeMB*MiB);assert.equal((await fs.stat(target)).size,sizeMB*MiB);
    item.sha256Disco=await sha256(target);assert.equal(item.sha256Disco,originalHash);
    assert.ok(rssDelta<150*MiB,'La memoria del servidor no debe crecer como un buffer del archivo de 300 MiB.');
   }else{
    assert.equal(response.status,413);
    const [[count]]=await db.execute('SELECT COUNT(id) AS n FROM fichas_identificacion');assert.equal(count.n,1);
    assert.equal((await snapshotFiles()).size,files.size+1);
   }
   report['archivo'+sizeMB]=item;
   await fs.writeFile('evidencias/auditoria/archivos-grandes.json',JSON.stringify(report,null,2));
   await fs.unlink(file);
  }
  assert.ok(!logs.includes('Error interno de aplicación'));
  for(const secret of [config.db.password,config.sessionSecret,config.encryptionKey.toString('base64'),config.hmacKey.toString('base64')])assert.equal(logs.includes(secret),false,'El log del servidor no debe contener secretos.');
  report.logServidorSinErrores=true;
  report.logServidorSinSecretos=true;
 }finally{
  if(db)await db.end();
  if(child.connected){const exited=once(child,'exit');child.send('cerrar');await exited;}
  else if(child.exitCode===null)child.kill();
  for(const file of sources)await fs.unlink(file).catch(error=>{if(error.code!=='ENOENT')throw error;});
  await fs.rmdir(tempRoot);
  await cleanupCreatedFiles(files);assert.deepEqual(await snapshotFiles(),files);
  report.temporalesEliminados=true;report.archivosPruebasFinales=(await snapshotFiles()).size;
  await fs.writeFile('evidencias/auditoria/archivos-grandes.json',JSON.stringify(report,null,2));
 }
});
