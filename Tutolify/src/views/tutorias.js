import { escapeHtml as e } from './layout.js';
export const tipoLabel=tipo=>tipo==='entrevista_inicial'?'Entrevista inicial':'Atención individual';
export const fechaLabel=fecha=>fecha.split('-').reverse().join('/');
export function tutoriaCards(rows) {
  return `<section class="card student-actions" aria-label="Tutorías registradas"><h2>Tutorías registradas</h2>${rows.length?rows.map(row=>`<article class="record" data-tutoria="${row.id}"><p class="eyebrow">${fechaLabel(row.fecha)} · ${tipoLabel(row.tipo)}</p><p class="literal-text">${e(row.observaciones)}</p><div class="record-actions"><a href="/tutorias/${row.id}/editar">Editar</a><button class="button secondary" type="button" data-delete-tutoria="${row.id}">Eliminar</button></div></article>`).join(''):'<p class="muted">No hay tutorías registradas.</p>'}</section>`;
}
export function deleteDialog() {
  return `<dialog id="delete-dialog" aria-labelledby="delete-title" aria-modal="true"><h2 id="delete-title">Eliminar tutoría</h2><p>El registro se ocultará del expediente. ¿Deseas continuar?</p><p id="delete-error" class="alert" role="alert" hidden></p><div class="actions"><button type="button" class="button secondary" data-dialog-cancel autofocus>Cancelar</button><button type="button" class="button" data-dialog-confirm>Eliminar</button></div></dialog>`;
}
