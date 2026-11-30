import { beforeEach,afterEach,test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase,startApp,httpClient } from '../helpers/api.mjs';
import { form,snapshotFiles,cleanupCreatedFiles } from '../helpers/uploads.mjs';
let ctx,client,files;
beforeEach(async()=>{ctx=undefined;resetTestDatabase();ctx=await startApp();files=await snapshotFiles();client=httpClient(ctx.baseURL);await client.login();await client.refreshCsrf();});
afterEach(async()=>{if(ctx){await ctx.close();await cleanupCreatedFiles(files);}});
test('T-HU09-01 respuesta integrada personal/académico/ficha/tutorías/canalizaciones propia',async()=>{
 assert.equal((await client.request('/api/alumnos/1/ficha',{method:'POST',rawBody:form({filename:'ficha.pdf'})})).status,201);
 const r=await client.request('/api/alumnos/1/expediente');assert.equal(r.status,200);const data=await r.json();assert.equal(data.personal.nombre_completo,'Ana Sofía Martínez López');assert.equal(data.personal.numero_control,'20260001');assert.equal(data.academico.carrera,'Ingeniería en Sistemas Computacionales');assert.equal(data.academico.semestre,1);assert.equal(data.academico.grupo,'A');assert.ok(data.ficha.id);assert.equal(data.ficha.nombre_original,'ficha.pdf');
 for(const table of ['tutorias','canalizaciones']){const [rows]=table==='tutorias'?await ctx.pool.execute('SELECT id FROM tutorias WHERE alumno_id = ? AND eliminado_en IS NULL ORDER BY fecha DESC,id DESC',[1]):await ctx.pool.execute('SELECT id FROM canalizaciones WHERE alumno_id = ? AND eliminado_en IS NULL ORDER BY fecha DESC,id DESC',[1]);assert.deepEqual(data[table].map(r=>r.id),rows.map(r=>r.id));}
 assert.ok(!JSON.stringify(data).includes('storage'));assert.ok(!JSON.stringify(data).includes('tutor_id'));
 assert.equal((await client.request('/api/alumnos/9/expediente')).status,404);assert.equal((await httpClient(ctx.baseURL).request('/api/alumnos/1/expediente')).status,401);
 const empty=await (await client.request('/api/alumnos/8/expediente')).json();assert.equal(empty.ficha,null);assert.deepEqual(empty.tutorias,[]);assert.deepEqual(empty.canalizaciones,[]);
});
test('T-HU09-02 ninguna fila huérfana y claves foráneas rechazan las tres tablas',async()=>{
 const [[orphans]]=await ctx.pool.execute(`SELECT
 (SELECT COUNT(t.id) FROM tutorias t LEFT JOIN alumnos a ON a.id=t.alumno_id WHERE a.id IS NULL) AS tutorias,
 (SELECT COUNT(c.id) FROM canalizaciones c LEFT JOIN alumnos a ON a.id=c.alumno_id WHERE a.id IS NULL) AS canalizaciones,
 (SELECT COUNT(f.id) FROM fichas_identificacion f LEFT JOIN alumnos a ON a.id=f.alumno_id WHERE a.id IS NULL) AS fichas`);assert.deepEqual(orphans,{tutorias:0,canalizaciones:0,fichas:0});
 await assert.rejects(()=>ctx.pool.execute('INSERT INTO tutorias (alumno_id,tutor_id,tipo,fecha,observaciones) VALUES (?,?,?,?,?)',[99999,1,'entrevista_inicial','2026-01-15','Sin padre']),e=>e.code==='ER_NO_REFERENCED_ROW_2');
 await assert.rejects(()=>ctx.pool.execute('INSERT INTO canalizaciones (alumno_id,tutor_id,area_apoyo_id,motivo,fecha) VALUES (?,?,?,?,?)',[99999,1,1,'Sin alumno padre','2026-01-15']),e=>e.code==='ER_NO_REFERENCED_ROW_2');
 await assert.rejects(()=>ctx.pool.execute('INSERT INTO fichas_identificacion (alumno_id,subido_por_tutor_id,nombre_original,nombre_almacenado,mime,tamano_bytes,ruta_relativa,requisitada) VALUES (?,?,?,?,?,?,?,?)',[99999,1,'test.pdf','00000000-0000-4000-8000-000000000000.pdf','application/pdf',20,'storage/test-fichas/test.pdf',1]),e=>e.code==='ER_NO_REFERENCED_ROW_2');
});
test('T-HU09-03 contadores de los tres tutores coinciden con consultas SQL independientes',async()=>{
 for(const [id,user] of [[1,'tutor.garcia'],[2,'tutor.lopez'],[3,'tutor.ramos']]){const c=httpClient(ctx.baseURL);await c.login(user);const response=await (await c.request('/api/inicio/resumen')).json();const [alumnos]=await ctx.pool.execute('SELECT id FROM alumnos WHERE tutor_id = ?',[id]);let tutorias=0,canalizaciones=0,expedientes=0;for(const a of alumnos){tutorias+=(await ctx.pool.execute('SELECT COUNT(id) AS n FROM tutorias WHERE alumno_id = ? AND eliminado_en IS NULL',[a.id]))[0][0].n;canalizaciones+=(await ctx.pool.execute('SELECT COUNT(id) AS n FROM canalizaciones WHERE alumno_id = ? AND eliminado_en IS NULL',[a.id]))[0][0].n;expedientes+=Number((await ctx.pool.execute('SELECT COUNT(id) AS n FROM fichas_identificacion WHERE alumno_id = ? AND eliminado_en IS NULL',[a.id]))[0][0].n>0);}assert.deepEqual(response,{alumnos:alumnos.length,tutorias,canalizaciones,expedientes});}
});
test('T-HU09-05 indicadores de ocho expedientes sin multiplicar filas ni contar ocultos',async()=>{
 const r=await client.request('/api/expedientes');assert.equal(r.status,200);const {expedientes}=await r.json();assert.equal(expedientes.length,8);for(const a of expedientes){assert.ok(a.id<=8);assert.equal(a.ficha_cargada,0);assert.equal(a.tutorias,(await ctx.pool.execute('SELECT COUNT(id) AS n FROM tutorias WHERE alumno_id = ? AND eliminado_en IS NULL',[a.id]))[0][0].n);assert.equal(a.canalizaciones,(await ctx.pool.execute('SELECT COUNT(id) AS n FROM canalizaciones WHERE alumno_id = ? AND eliminado_en IS NULL',[a.id]))[0][0].n);}
 assert.equal((await httpClient(ctx.baseURL).request('/api/expedientes')).status,401);
});
test('Secciones integradas sin pantallas provisionales y rutas desconocidas devuelven 404',async()=>{
 for(const path of ['/inicio','/alumnos','/expedientes','/tutorias','/canalizaciones']){const r=await client.request(path);assert.equal(r.status,200);assert.ok(!(await r.text()).includes('En construcción'));}
 for(const path of ['/alumnos/1/no-existe','/tutorias/no-existe','/canalizaciones/no-existe'])assert.equal((await client.request(path)).status,404);
});
