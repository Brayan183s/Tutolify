import { validateAlumno } from './validacion.js';
import { getJson, showPageError } from './http.js';

const form = document.querySelector('#alumno-form');
const fields = ['nombre_completo', 'correo', 'telefono', 'carrera_id', 'semestre', 'grupo'];
const button = form.querySelector('[type=submit]');
function errors(campos) {
  for (const field of fields) {
    const control = document.getElementById(field);
    const message = document.getElementById(field + '-error');
    message.textContent = campos[field] || ''; message.hidden = !campos[field];
    control.setAttribute('aria-invalid', String(Boolean(campos[field])));
  }
  const first = fields.find(field => campos[field]);
  if (first) document.getElementById(first).focus();
}
form.addEventListener('submit', async event => {
  event.preventDefault(); if (button.disabled) return;
  document.querySelector('#page-error').hidden = true;
  const data = Object.fromEntries(fields.map(field => [field, document.getElementById(field).value]));
  const careers = [...document.querySelector('#carrera_id').options].map(option => Number(option.value));
  const result = validateAlumno(data, careers); errors(result.campos);
  if (Object.keys(result.campos).length) return;
  button.disabled = true; button.textContent = 'Guardando…';
  try {
    const { token } = await getJson('/api/csrf');
    const response = await fetch(`/api/alumnos/${form.dataset.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token }, body: JSON.stringify(result.value) });
    if (response.status === 401) { location.replace('/login'); return; }
    const payload = await response.json();
    if (!response.ok) { errors(payload.campos || {}); throw new Error(payload.error || 'No se pudieron guardar los cambios.'); }
    location.assign(`/alumnos/${form.dataset.id}`);
  } catch (error) { showPageError(error); }
  finally { button.disabled = false; button.textContent = 'Guardar cambios'; }
});
