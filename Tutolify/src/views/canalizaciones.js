import { escapeHtml as e } from './layout.js';
import { fechaLabel } from './tutorias.js';
export function canalizacionCards(rows,showStudent=false) {
  return rows.map(c=>`<article class="record" data-canalizacion="${c.id}">${showStudent?`<h2>${e(c.alumno_nombre)}</h2>`:''}<div class="section-heading"><p class="eyebrow">${e(c.area)} · ${fechaLabel(c.fecha)}</p><span class="badge ${c.estatus==='pendiente'?'pending':'attended'}">${c.estatus==='pendiente'?'Pendiente':'Atendida'}</span></div><p class="literal-text">${e(c.motivo)}</p><div class="record-actions"><a href="/canalizaciones/${c.id}/formato">Ver formato</a><a href="/canalizaciones/${c.id}/editar">Editar</a><button class="button secondary" data-delete-canalizacion="${c.id}" type="button">Eliminar</button></div></article>`).join('');
}
export function canalizacionDialog() {
  return '<dialog id="canalizacion-dialog" aria-labelledby="canalizacion-dialog-title" aria-modal="true"><h2 id="canalizacion-dialog-title">Eliminar canalización</h2><p>El registro se ocultará del expediente. ¿Deseas continuar?</p><p class="alert" data-dialog-error role="alert" hidden></p><div class="actions"><button class="button secondary" data-dialog-cancel type="button" autofocus>Cancelar</button><button class="button" data-dialog-confirm type="button">Eliminar</button></div></dialog>';
}
export function formatoPreview(c) {
  const datum=(label,value)=>`<div><dt>${label}</dt><dd class="literal-text">${e(value)}</dd></div>`;
  return `<article class="paper"><header><p class="institution">INSTITUTO TECNOLÓGICO SUPERIOR ZACATECAS NORTE</p><h1>FORMATO DE CANALIZACIÓN</h1></header><dl class="data-details">${datum('Alumno',c.alumno_nombre)}${datum('Número de control',c.numero_control)}${datum('Carrera',c.carrera)}${datum('Semestre / Grupo',c.semestre+' / '+c.grupo)}${datum('Área de apoyo',c.area)}${datum('Fecha',fechaLabel(c.fecha))}${datum('Tutor',c.tutor_nombre)}${datum('Motivo',c.motivo)}</dl><div class="signatures"><p>Tutor</p><p>Recibe — Área de apoyo</p></div></article>`;
}
