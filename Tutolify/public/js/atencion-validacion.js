import { positiveId } from './validacion.js';
export function hoyMexico() {
  return new Intl.DateTimeFormat('en-CA', {timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
export function fechaValida(fecha) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < '1000-01-01') return false;
  const date = new Date(fecha+'T12:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0,10) === fecha;
}
export function validateTutoria(data) {
  const value={alumno_id:positiveId(data.alumno_id),tipo:data.tipo,fecha:data.fecha,observaciones:data.observaciones};
  const campos={};
  if (!value.alumno_id) campos.alumno_id='Selecciona un alumno.';
  if (!['entrevista_inicial','atencion_individual'].includes(value.tipo)) campos.tipo='Selecciona el tipo de atención.';
  if (!fechaValida(value.fecha) || value.fecha > hoyMexico()) campos.fecha='Escribe una fecha válida que no sea futura.';
  if (typeof value.observaciones !== 'string' || value.observaciones.trim().length < 5 || value.observaciones.length > 2000) campos.observaciones='Escribe observaciones de 5 a 2000 caracteres.';
  return {value,campos};
}
