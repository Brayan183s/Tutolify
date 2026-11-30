import { beforeEach, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase,startApp,httpClient } from '../helpers/api.mjs';
let ctx,client;
export const literal = `<script>window.__nota=1</script> D'Angelo "texto"; DROP TABLE alumnos;--\nSegunda línea ñ`;
const valid = ()=>({alumno_id:1,tipo:'entrevista_inicial',fecha:'2026-01-15',observaciones:literal});
const count=async()=> (await ctx.pool.execute('SELECT COUNT(id) AS n FROM tutorias'))[0][0].n;
const post=body=>client.request('/api/tutorias',{method:'POST',body});
beforeEach(async()=>{ctx=undefined;resetTestDatabase();ctx=await startApp();client=httpClient(ctx.baseURL);await client.login();await client.refreshCsrf();});
afterEach(async()=>{if(ctx)await ctx.close();});
test('T-HU06-01 crear asocia alumno y tutor; texto libre exacto en API y SQL',async()=>{
 const r=await post(valid());assert.equal(r.status,201);const {tutoria}=await r.json();assert.equal(tutoria.observaciones,literal);assert.equal(tutoria.tutor_id,undefined);
 const [[row]]=await ctx.pool.execute('SELECT alumno_id,tutor_id,tipo,fecha,observaciones,eliminado_en FROM tutorias WHERE id = ?',[tutoria.id]);assert.deepEqual(row,{...valid(),tutor_id:1,eliminado_en:null});
});
test('T-HU06-02 faltantes, tipos, fechas y límites inválidos no guardan',async()=>{
 const n=await count();const matrix={alumno_id:[undefined,null,0,true,'abc'],tipo:[undefined,'otro',[]],fecha:[undefined,'2099-01-01','31/02/2026','2026-02-31','2026-2-01',null],observaciones:[undefined,'abcd',' '.repeat(10),'a'.repeat(2001),{}]};
 for(const [field,values] of Object.entries(matrix))for(const value of values){const r=await post({...valid(),[field]:value});assert.equal(r.status,400,field+':'+value);assert.ok((await r.json()).campos[field]);assert.equal(await count(),n);}
 for(const observaciones of ['a'.repeat(5),'ñ'.repeat(2000)])assert.equal((await post({...valid(),observaciones})).status,201);
 assert.equal((await post({...valid(),tutor_id:2})).status,400);
});
test('T-HU06-03 propiedad, sesión y CSRF en altas',async()=>{
 const n=await count();assert.equal((await post({...valid(),alumno_id:9})).status,404);
 assert.equal((await httpClient(ctx.baseURL).request('/api/tutorias',{method:'POST',body:valid()})).status,401);
 assert.equal((await client.request('/api/tutorias',{method:'POST',body:valid(),csrf:false})).status,403);assert.equal(await count(),n);
});
test('T-HU06-04 editar persiste; eliminar oculta sin borrar; ajenos y ocultos inaccesibles',async()=>{
 const {tutoria}=await (await post(valid())).json();const edit={...valid(),alumno_id:2,tipo:'atencion_individual',observaciones:literal+' edición'};
 let r=await client.request('/api/tutorias/'+tutoria.id,{method:'PUT',body:edit});assert.equal(r.status,200);assert.equal((await r.json()).tutoria.observaciones,edit.observaciones);
 const [[row]]=await ctx.pool.execute('SELECT alumno_id,tipo,fecha,observaciones FROM tutorias WHERE id = ?',[tutoria.id]);assert.deepEqual(row,edit);
 assert.equal((await client.request('/api/tutorias/'+tutoria.id,{method:'PUT',body:{...edit,alumno_id:9}})).status,404);
 const [[foreign]]=await ctx.pool.execute('SELECT id FROM tutorias WHERE tutor_id = ? AND eliminado_en IS NULL LIMIT 1',[2]);
 for(const method of ['PUT','DELETE'])assert.equal((await client.request('/api/tutorias/'+foreign.id,{method,body:edit})).status,404);
 const n=await count();assert.equal((await client.request('/api/tutorias/'+tutoria.id,{method:'DELETE'})).status,204);assert.equal(await count(),n);
 const [[hidden]]=await ctx.pool.execute('SELECT eliminado_en FROM tutorias WHERE id = ?',[tutoria.id]);assert.ok(hidden.eliminado_en);
 assert.equal((await client.request('/api/tutorias/'+tutoria.id,{method:'PUT',body:edit})).status,404);
 const page=await client.request('/alumnos/2');assert.ok(!(await page.text()).includes('edición'));
});
