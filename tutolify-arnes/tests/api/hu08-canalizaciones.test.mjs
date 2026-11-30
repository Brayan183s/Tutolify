import { appFileURL } from '../helpers/app-path.mjs';
import { beforeEach,afterEach,test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase,startApp,httpClient } from '../helpers/api.mjs';
import { wordXml,xmlText } from '../helpers/word.mjs';
const { hoyMexico } = await import(appFileURL('public/js/atencion-validacion.js'));
let ctx,client;
const motive=`Atención psicológica & apoyo <script>window.__motivo=1</script> "comillas" D'Angelo\nSegunda línea ñ`;
const valid=()=>({alumno_id:1,area_apoyo_id:1,motivo:motive});
const post=body=>client.request('/api/canalizaciones',{method:'POST',body});
const count=async()=> (await ctx.pool.execute('SELECT COUNT(id) AS n FROM canalizaciones'))[0][0].n;
beforeEach(async()=>{ctx=undefined;resetTestDatabase();ctx=await startApp();client=httpClient(ctx.baseURL);await client.login();await client.refreshCsrf();});
afterEach(async()=>{if(ctx)await ctx.close();});
test('T-HU08-01 alta propia, fecha de México, pendiente y texto libre exacto',async()=>{
 const r=await post(valid());assert.equal(r.status,201);const {canalizacion:c}=await r.json();assert.equal(c.motivo,motive);assert.equal(c.fecha,hoyMexico());assert.equal(c.estatus,'pendiente');assert.equal(c.tutor_id,undefined);
 const [[row]]=await ctx.pool.execute('SELECT alumno_id,tutor_id,area_apoyo_id,motivo,fecha,estatus FROM canalizaciones WHERE id = ?',[c.id]);assert.deepEqual(row,{...valid(),tutor_id:1,fecha:hoyMexico(),estatus:'pendiente'});
});
test('T-HU08-02 campos obligatorios y límites sin cambios en BD',async()=>{
 const n=await count();for(const [key,values] of Object.entries({alumno_id:[undefined,0,true,[]],area_apoyo_id:[undefined,999,0,true,'abc'],motivo:[undefined,'a'.repeat(9),' '.repeat(20),'a'.repeat(1001),{}]}))for(const value of values){const r=await post({...valid(),[key]:value});assert.equal(r.status,400,key);assert.ok((await r.json()).campos[key]);assert.equal(await count(),n);}
 for(const motivo of ['a'.repeat(10),'ñ'.repeat(1000)])assert.equal((await post({...valid(),motivo})).status,201);
 for(const extra of [{fecha:'2000-01-01'},{estatus:'atendida'},{tutor_id:2}])assert.equal((await post({...valid(),...extra})).status,400);
});
test('T-HU08-03 aislamiento en crear, consultar, editar, eliminar y descargar',async()=>{
 assert.equal((await post({...valid(),alumno_id:9})).status,404);assert.equal((await httpClient(ctx.baseURL).request('/api/canalizaciones',{method:'POST',body:valid()})).status,401);
 const [[foreign]]=await ctx.pool.execute('SELECT id FROM canalizaciones WHERE tutor_id = ? AND eliminado_en IS NULL LIMIT 1',[2]);
 for(const [method,suffix] of [['GET',''],['PUT',''],['DELETE',''],['GET','/formato.docx']])assert.equal((await client.request('/api/canalizaciones/'+foreign.id+suffix,{method,...(method==='PUT'?{body:{...valid(),estatus:'pendiente'}}:{})})).status,404);
 assert.equal((await client.request('/canalizaciones/'+foreign.id+'/formato')).status,404);
});
test('T-HU08-04 edición de área, motivo, estatus ida y vuelta; ocultamiento conserva fila',async()=>{
 const {canalizacion:c}=await (await post(valid())).json();const changed={...valid(),area_apoyo_id:2,motivo:motive+' edición'};
 for(const estatus of ['atendida','pendiente']){const r=await client.request('/api/canalizaciones/'+c.id,{method:'PUT',body:{...changed,estatus}});assert.equal(r.status,200);const [[row]]=await ctx.pool.execute('SELECT area_apoyo_id,motivo,estatus,fecha FROM canalizaciones WHERE id = ?',[c.id]);assert.deepEqual(row,{area_apoyo_id:2,motivo:changed.motivo,estatus,fecha:hoyMexico()});}
 assert.equal((await client.request('/api/canalizaciones/'+c.id,{method:'PUT',body:{...changed,estatus:'otra'}})).status,400);
 const n=await count();assert.equal((await client.request('/api/canalizaciones/'+c.id,{method:'DELETE'})).status,204);assert.equal(await count(),n);assert.ok((await ctx.pool.execute('SELECT eliminado_en FROM canalizaciones WHERE id = ?',[c.id]))[0][0].eliminado_en);
 assert.equal((await client.request('/api/canalizaciones/'+c.id+'/formato.docx')).status,404);const list=await (await client.request('/api/canalizaciones')).json();assert.ok(!list.canalizaciones.some(r=>r.id===c.id));
});
test('T-HU08-05 descarga Word válida, datos institucionales, académicos y firmas',async()=>{
 const {canalizacion:c}=await (await post(valid())).json();const r=await client.request('/api/canalizaciones/'+c.id+'/formato.docx');assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/application\/vnd.openxmlformats-officedocument.wordprocessingml.document/);assert.match(r.headers.get('content-disposition'),new RegExp('attachment;.*Canalizacion_20260001_'+hoyMexico().replaceAll('-','')+'\\.docx'));
 const text=xmlText(await wordXml(await r.arrayBuffer()));for(const value of ['INSTITUTO TECNOLÓGICO SUPERIOR ZACATECAS NORTE','FORMATO DE CANALIZACIÓN','Ana Sofía Martínez López','20260001','Ingeniería en Sistemas Computacionales','Psicología',motive,hoyMexico().split('-').reverse().join('/'),'Prof. María Elena García Ruiz','Tutor','Recibe — Área de apoyo'])assert.ok(text.includes(value),value);
});
test('T-HU08-06 OOXML conserva caracteres especiales, saltos y límites',async()=>{
 for(const motivo of [motive,'<&> " \' \n ñ á é í ó ú','Á'.repeat(1000)]){const {canalizacion:c}=await (await post({...valid(),motivo})).json();const xml=await wordXml(await (await client.request('/api/canalizaciones/'+c.id+'/formato.docx')).arrayBuffer());assert.ok(xmlText(xml).includes(motivo));assert.ok(!xml.includes('<script>'));assert.ok(!xml.includes('undefined'));}
 const n=await count();for(const motivo of ['texto con nulo\u0000 inválido','texto inválido\uffff','texto inválido\ud800']){const r=await post({...valid(),motivo});assert.equal(r.status,400);assert.ok((await r.json()).campos.motivo);assert.equal(await count(),n);}
 const [[tables]]=await ctx.pool.execute('SELECT (SELECT COUNT(id) FROM alumnos) AS alumnos,(SELECT COUNT(id) FROM usuarios) AS usuarios');assert.deepEqual(tables,{alumnos:24,usuarios:3});
});
