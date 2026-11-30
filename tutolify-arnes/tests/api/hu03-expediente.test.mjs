import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { resetTestDatabase, startApp, httpClient } from '../helpers/api.mjs';

let context, client;
before(async () => { resetTestDatabase(); context = await startApp(); client = httpClient(context.baseURL); assert.equal((await client.login()).status, 200); });
after(async () => { if (context) await context.close(); });

test('T-HU03-01 expediente propio devuelve los siete campos y el identificador de navegación', async () => {
  const response = await client.request('/api/alumnos/1');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { alumno: {
    id: 1, nombre_completo: 'Ana Sofía Martínez López', numero_control: '20260001',
    correo: 'alumno1@itszn.edu.mx', telefono: '4981000000', carrera: 'Ingeniería en Sistemas Computacionales', semestre: 1, grupo: 'A',
  } });
});

test('T-HU03-02 alumno ajeno, inexistente e IDs maliciosos no revelan datos ni causan 500', async () => {
  for (const id of ['9', '999999', 'abc', '-1', '1 OR 1=1', '4294967296']) {
    const response = await client.request('/api/alumnos/' + encodeURIComponent(id));
    assert.ok([400,404].includes(response.status));
    assert.deepEqual(await response.json(), { error: 'No encontrado' });
  }
});

test('T-HU03-03 expediente sin sesión devuelve 401 y páginas de acciones ajenas devuelven 404', async () => {
  assert.equal((await fetch(context.baseURL + '/api/alumnos/1')).status, 401);
  for (const suffix of ['', '/editar', '/ficha', '/tutorias/nueva', '/tutorias', '/canalizaciones/nueva']) {
    const response = await client.request('/alumnos/9' + suffix);
    assert.equal(response.status, 404);
    assert.ok(!(await response.text()).includes('Lucía Castillo Vargas'));
  }
});
