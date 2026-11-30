import { getJson, showPageError } from './http.js';

const form = document.querySelector('#ficha-form');
const alumno = document.querySelector('#alumno');
const archivo = document.querySelector('#archivo');
const requisitada = document.querySelector('#requisitada');
const zone = document.querySelector('.upload-zone');
const save = form.querySelector('[type=submit]');
const maxBytes = Number(form.dataset.maxBytes);

function fieldError(field, message) {
  const element = document.querySelector(`#${field.id}-error`);
  element.textContent = message;
  element.hidden = !message;
  field.setAttribute('aria-invalid', String(Boolean(message)));
}
function fileError() {
  const file = archivo.files[0];
  if (!file) return 'Selecciona un archivo para la ficha.';
  if (!/\.(pdf|docx?|png|jpe?g)$/i.test(file.name)) return 'Selecciona un archivo PDF, Word o imagen permitida.';
  if (file.size > maxBytes) return `El archivo supera el límite de ${maxBytes / 1024 / 1024} MB.`;
  return '';
}
archivo.addEventListener('change', () => {
  document.querySelector('#archivo-nombre').textContent = 'Archivo seleccionado: ' + (archivo.files[0]?.name || 'Ninguno');
  fieldError(archivo, fileError());
});
zone.addEventListener('dragover', event => { event.preventDefault(); zone.classList.add('dragging'); });
zone.addEventListener('dragleave', () => zone.classList.remove('dragging'));
zone.addEventListener('drop', event => {
  event.preventDefault(); zone.classList.remove('dragging');
  if (event.dataTransfer.files.length !== 1) { fieldError(archivo, 'Selecciona un solo archivo.'); return; }
  archivo.files = event.dataTransfer.files;
  archivo.dispatchEvent(new Event('change', { bubbles: true }));
});
form.addEventListener('submit', async event => {
  event.preventDefault(); if (save.disabled) return;
  document.querySelector('#page-error').hidden = true;
  const errors = [[alumno, alumno.value ? '' : 'Selecciona un alumno.'], [archivo, fileError()], [requisitada, requisitada.checked ? '' : 'Confirma que la ficha está previamente requisitada.']];
  for (const [field, message] of errors) fieldError(field, message);
  const first = errors.find(([,message]) => message);
  if (first) { first[0].focus(); return; }
  const selectedId = alumno.value;
  const data = new FormData(); data.append('archivo', archivo.files[0]); data.append('requisitada', '1');
  save.disabled = true; save.textContent = 'Guardando…';
  try {
    const { token } = await getJson('/api/csrf');
    await getJson(`/api/alumnos/${selectedId}/ficha`, { method: 'POST', headers: { 'X-CSRF-Token': token }, body: data });
    location.assign(`/alumnos/${selectedId}`);
  } catch (error) { showPageError(error); }
  finally { save.disabled = false; save.textContent = 'Guardar ficha'; }
});
