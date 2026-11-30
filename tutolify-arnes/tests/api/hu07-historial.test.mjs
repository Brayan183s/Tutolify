import { beforeEach,afterEach,test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase,startApp,httpClient } from '../helpers/api.mjs';
let ctx,client;
beforeEach(async()=>{ctx=undefined;resetTestDatabase();ctx=await startApp();client=httpClient(ctx.baseURL);await client.login();});
afterEach(async()=>{if(ctx)await ctx.close();});
test('T-HU07-01 historial propio excluye ocultos y ordena fecha e id descendentes',async()=>{
 await ctx.pool.execute('INSERT INTO tutorias (alumno_id,tutor_id,tipo,fecha,observaciones) VALUES (?,?,?,?,?),(?,?,?,?,?)',[1,1,'entrevista_inicial','2026-01-15','Primera misma fecha',1,1,'atencion_individual','2026-01-15','Segunda misma fecha']);
 const r=await client.request('/api/alumnos/1/tutorias');assert.equal(r.status,200);const {tutorias}=await r.json();
 const [rows]=await ctx.pool.execute('SELECT id,alumno_id,tipo,fecha,observaciones FROM tutorias WHERE alumno_id = ? AND eliminado_en IS NULL ORDER BY fecha DESC,id DESC',[1]);
 assert.deepEqual(tutorias.map(({alumno_nombre,...row})=>row),rows);assert.ok(tutorias.every(row=>row.alumno_id===1&&!('tutor_id' in row)));assert.ok(rows.findIndex(row=>row.observaciones==='Segunda misma fecha')<rows.findIndex(row=>row.observaciones==='Primera misma fecha'));
});
test('T-HU07-02 ajeno 404, sin sesión 401, vacío y parámetros hostiles seguros',async()=>{
 assert.equal((await client.request('/api/alumnos/9/tutorias')).status,404);assert.equal((await httpClient(ctx.baseURL).request('/api/alumnos/1/tutorias')).status,401);
 assert.deepEqual(await (await client.request('/api/alumnos/8/tutorias')).json(),{tutorias:[]});
 for(const id of ['abc','-1','1%20OR%201=1','99999'])assert.equal((await client.request('/api/alumnos/'+id+'/tutorias')).status,404);
 for(const query of ['alumno_id=9','alumno_id=abc','alumno_id=1&alumno_id=2','q=x'])assert.ok([400,404].includes((await client.request('/api/tutorias?'+query)).status));
});
test('T-HU07-03 menú general devuelve solo registros del tutor en orden y filtra',async()=>{
 const all=await (await client.request('/api/tutorias')).json();assert.equal(all.tutorias.length,6);
 for(const t of all.tutorias)assert.ok(t.alumno_id<=8);
 const ids=all.tutorias.map(t=>t.id);const [rows]=await ctx.pool.execute('SELECT id FROM tutorias WHERE tutor_id = ? AND eliminado_en IS NULL ORDER BY fecha DESC,id DESC',[1]);assert.deepEqual(ids,rows.map(r=>r.id));
 const filtered=await (await client.request('/api/tutorias?alumno_id=1')).json();assert.ok(filtered.tutorias.every(t=>t.alumno_id===1));
 const other=httpClient(ctx.baseURL);await other.login('tutor.lopez');const result=await (await other.request('/api/tutorias')).json();assert.equal(result.tutorias.length,6);assert.ok(result.tutorias.every(t=>t.alumno_id>8&&t.alumno_id<=16));
 assert.equal((await httpClient(ctx.baseURL).request('/api/tutorias')).status,401);
});
