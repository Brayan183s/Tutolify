import { beforeEach, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase,startApp,httpClient } from '../helpers/api.mjs';

let context,client;
const valid=()=>({nombre_completo:'Ana Sofía Martínez López',correo:'ana@itszn.edu.mx',telefono:'4981234567',carrera_id:1,semestre:3,grupo:'A'});
const snapshot=async()=> (await context.pool.execute('SELECT nombre_completo,correo,telefono,carrera_id,semestre,grupo,numero_control,tutor_id,actualizado_en FROM alumnos WHERE id = ?',[1]))[0][0];
const put=(body,id='1',extra={})=>client.request('/api/alumnos/'+id,{method:'PUT',body,...extra});
beforeEach(async()=>{context=undefined;resetTestDatabase();context=await startApp();client=httpClient(context.baseURL);assert.equal((await client.login()).status,200);await client.refreshCsrf();});
afterEach(async()=>{if(context)await context.close();});

test('T-HU05-01 edición válida persiste todos los valores normalizados y GET refleja cambios',async()=>{
  const body={...valid(),nombre_completo:'Ana Sofía Pérez',correo:' NUEVO@ITSZN.EDU.MX ',telefono:'498-123-4567',carrera_id:2,semestre:6,grupo:'B2'};
  const response=await put(body);assert.equal(response.status,200);
  const row=await snapshot();assert.equal(row.nombre_completo,body.nombre_completo);assert.equal(row.correo,'nuevo@itszn.edu.mx');assert.equal(row.telefono,'4981234567');assert.equal(row.carrera_id,2);assert.equal(row.semestre,6);assert.equal(row.grupo,'B2');
  assert.equal(row.numero_control,'20260001');assert.equal(row.tutor_id,1);
  const result=await (await client.request('/api/alumnos/1')).json();assert.equal(result.alumno.nombre_completo,body.nombre_completo);assert.equal(result.alumno.carrera,'Ingeniería Electromecánica');assert.equal(result.alumno.correo,row.correo);
});

test('T-HU05-02 correo válido normalizado y matriz de correos inválidos sin modificaciones',async()=>{
  for(const correo of ['ana.lopez@itszn.edu.mx','A@B.CO',' Ana.Perez+test@itszn.edu.mx ']) {
    assert.equal((await put({...valid(),correo})).status,200);assert.equal((await snapshot()).correo,correo.trim().toLowerCase());
  }
  const before=await snapshot();
  for(const correo of ['a@b','@x.com','a..b@x.com','a@x..com','a b@x.com','a@x.c','a'.repeat(249)+'@x.com','a'.repeat(65)+'@x.com','.a@x.com','a.@x.com','a@-x.com','a@x-.com']) {
    const response=await put({...valid(),correo});assert.equal(response.status,400,correo);assert.ok((await response.json()).campos.correo);assert.deepEqual(await snapshot(),before);
  }
});

test('T-HU05-03 cada campo valida tipo, longitud, dominio y rango sin actualizar parcialmente',async()=>{
  const before=await snapshot();
  const matrix={nombre_completo:['','  ','Ab','Ana2','Ana<>',null,[],{}],telefono:['123456789','12345678901','498ABC4567',null],carrera_id:[0,999,'abc',true],semestre:[0,13,'abc',1.2,true],grupo:['','A!','A'.repeat(11),null]};
  for(const [field,values] of Object.entries(matrix))for(const value of values){
    const response=await put({...valid(),[field]:value});assert.equal(response.status,400,field);assert.ok((await response.json()).campos[field]);assert.deepEqual(await snapshot(),before);
  }
});

test('T-HU05-04 autenticación, propiedad, campos inmutables y CSRF',async()=>{
  assert.equal((await httpClient(context.baseURL).request('/api/alumnos/1',{method:'PUT',body:valid()})).status,401);
  assert.equal((await put(valid(),'9')).status,404);
  const before=await snapshot();
  for(const extra of [{numero_control:'66666666'},{tutor_id:2},{rol:'administrador'}])assert.equal((await put({...valid(),...extra})).status,400);
  assert.equal((await put(valid(),'1',{csrf:false})).status,403);assert.deepEqual(await snapshot(),before);
});

test('T-HU05-05 nombres con apóstrofo, guion y punto se conservan; SQL/XSS inválidos se rechazan',async()=>{
  for(const nombre_completo of ["D'Angelo-Pérez Jr.","María O'Connor",'Ana-Pérez Jr.']){
    const response=await put({...valid(),nombre_completo});assert.equal(response.status,200);assert.equal((await response.json()).alumno.nombre_completo,nombre_completo);assert.equal((await snapshot()).nombre_completo,nombre_completo);
  }
  const before=await snapshot();
  const payloads=["' OR '1'='1",'1; DROP TABLE alumnos;--','<script>window.__xss=1</script>','\"><svg onload=alert(1)>'];
  for(const field of ['nombre_completo','correo','telefono','grupo','carrera_id','semestre'])for(const payload of payloads){
    assert.equal((await put({...valid(),[field]:payload})).status,400);assert.deepEqual(await snapshot(),before);
  }
  const [[counts]]=await context.pool.execute('SELECT (SELECT COUNT(id) FROM alumnos) AS alumnos,(SELECT COUNT(id) FROM usuarios) AS usuarios,(SELECT COUNT(id) FROM tutorias) AS tutorias,(SELECT COUNT(id) FROM canalizaciones) AS canalizaciones');
  assert.deepEqual(counts,{alumnos:24,usuarios:3,tutorias:21,canalizaciones:12});
});
