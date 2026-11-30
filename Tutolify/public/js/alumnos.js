import { getJson, showPageError } from './http.js';

const input = document.querySelector('#buscar');
const tbody = document.querySelector('tbody');
const table = document.querySelector('table');
const status = document.querySelector('#list-status');
const empty = document.querySelector('#empty-state');
let request;

function render(alumnos) {
  const fragment = document.createDocumentFragment();
  for (const alumno of alumnos) {
    const row = document.createElement('tr');
    for (const [label, value] of [['Nombre', alumno.nombre_completo], ['Número de control', alumno.numero_control], ['Carrera', alumno.carrera], ['Semestre / grupo', `${alumno.semestre} / ${alumno.grupo}`]]) {
      const cell = document.createElement('td');
      cell.dataset.label = label;
      cell.textContent = value;
      row.append(cell);
    }
    const cell = document.createElement('td');
    const link = document.createElement('a');
    link.href = `/alumnos/${alumno.id}`;
    link.className = 'student-link';
    link.textContent = 'Ver expediente';
    cell.append(link); row.append(cell); fragment.append(row);
  }
  tbody.replaceChildren(fragment);
  empty.hidden = alumnos.length !== 0;
  table.hidden = alumnos.length === 0;
  status.textContent = `${alumnos.length} ${alumnos.length === 1 ? 'alumno' : 'alumnos'}`;
}

async function load() {
  request?.abort();
  request = new AbortController();
  document.querySelector('#page-error').hidden = true;
  status.textContent = 'Cargando…';
  try {
    const result = await getJson('/api/alumnos?' + new URLSearchParams({ q: input.value }), { signal: request.signal });
    render(result.alumnos);
  } catch (error) {
    if (error.name !== 'AbortError') { status.textContent = ''; showPageError(error); }
  }
}
input.addEventListener('input', load);
await load();
