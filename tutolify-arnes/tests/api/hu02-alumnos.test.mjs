import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase, startApp, httpClient } from '../helpers/api.mjs';

let context, tutorA, tutorB;
before(async () => {
  resetTestDatabase(); context = await startApp();
  tutorA = httpClient(context.baseURL); tutorB = httpClient(context.baseURL);
  assert.equal((await tutorA.login()).status, 200);
  assert.equal((await tutorB.login('tutor.lopez')).status, 200);
});
after(async () => { if (context) await context.close(); });

test('T-HU02-01 cada tutor recibe ocho alumnos propios y no hay acceso sin sesión', async () => {
  assert.equal((await fetch(context.baseURL + '/api/alumnos')).status, 401);
  const responseA = await tutorA.request('/api/alumnos');
  const responseB = await tutorB.request('/api/alumnos');
  assert.equal(responseA.status, 200); assert.equal(responseB.status, 200);
  const listA = (await responseA.json()).alumnos;
  const listB = (await responseB.json()).alumnos;
  assert.equal(listA.length, 8); assert.equal(listB.length, 8);
  assert.ok(listA.every(a => !listB.some(b => a.id === b.id)));
  const [sqlA] = await context.pool.execute('SELECT a.id FROM alumnos a JOIN tutores t ON t.id=a.tutor_id WHERE t.nombre_completo = ? ORDER BY a.id', ['Prof. María Elena García Ruiz']);
  assert.deepEqual(listA.map(a => a.id).sort((a,b) => a-b), sqlA.map(a => a.id));
});

test('T-HU02-02 DTO mínimo para la lista y resumen con conteo real del tutor', async () => {
  const { alumnos } = await (await tutorA.request('/api/alumnos')).json();
  for (const alumno of alumnos) {
    assert.deepEqual(Object.keys(alumno).sort(), ['id', 'nombre_completo', 'numero_control', 'carrera', 'semestre', 'grupo'].sort());
    assert.ok(alumno.nombre_completo && alumno.numero_control && alumno.carrera && alumno.semestre && alumno.grupo);
  }
  const summary = await tutorA.request('/api/inicio/resumen');
  assert.equal(summary.status, 200);
  assert.equal((await summary.json()).alumnos, 8);
  assert.equal((await fetch(context.baseURL + '/api/inicio/resumen')).status, 401);
});

test('T-HU02-03 búsqueda por nombre/control sin distinguir acentos, comodines literales y entrada hostil', async () => {
  for (const q of ['SOFIA', 'sofía', '20260001']) {
    const response = await tutorA.request('/api/alumnos?' + new URLSearchParams({ q }));
    assert.equal(response.status, 200);
    const { alumnos } = await response.json();
    assert.equal(alumnos.length, 1); assert.equal(alumnos[0].numero_control, '20260001');
  }
  for (const q of ['%', '_', "' OR '1'='1", '<script>', 'Lucía Castillo']) {
    const response = await tutorA.request('/api/alumnos?' + new URLSearchParams({ q }));
    assert.equal(response.status, 200); assert.deepEqual((await response.json()).alumnos, []);
  }
  for (const query of ['q=' + 'x'.repeat(500), 'q[]=Ana']) {
    assert.equal((await tutorA.request('/api/alumnos?' + query)).status, 400);
  }
  const [[row]] = await context.pool.execute('SELECT COUNT(id) AS cantidad FROM alumnos');
  assert.equal(row.cantidad, 24);
});

test('Destino provisional rechaza alumno ajeno con 404, sin revelar su nombre, y audita el intento', async () => {
  const [[other]] = await context.pool.execute('SELECT a.id, a.nombre_completo FROM alumnos a JOIN tutores t ON t.id=a.tutor_id WHERE t.nombre_completo = ? ORDER BY a.id LIMIT 1', ['Prof. Jorge Alberto López Díaz']);
  const [[before]] = await context.pool.execute('SELECT COUNT(id) AS cantidad FROM bitacora_seguridad WHERE evento = ?', ['acceso_denegado']);
  const response = await tutorA.request('/alumnos/' + other.id);
  assert.equal(response.status, 404);
  assert.ok(!(await response.text()).includes(other.nombre_completo));
  const [[after]] = await context.pool.execute('SELECT COUNT(id) AS cantidad FROM bitacora_seguridad WHERE evento = ?', ['acceso_denegado']);
  assert.equal(after.cantidad, before.cantidad + 1);
});
