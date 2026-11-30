import { positiveId } from './validacion.js';
export function validateCanalizacion(data,areas,editing=false) {
  const value={alumno_id:positiveId(data.alumno_id),area_apoyo_id:positiveId(data.area_apoyo_id),motivo:data.motivo};
  const campos={};
  if(!value.alumno_id)campos.alumno_id='Selecciona un alumno.';
  if(!areas.includes(value.area_apoyo_id))campos.area_apoyo_id='Selecciona un área de apoyo válida.';
  if(typeof value.motivo!=='string'||value.motivo.trim().length<10||value.motivo.length>1000)campos.motivo='Escribe un motivo de 10 a 1000 caracteres.';
  else if(!value.motivo.isWellFormed()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(value.motivo))campos.motivo='El motivo contiene caracteres de control no válidos.';
  if(editing){value.estatus=data.estatus;if(!['pendiente','atendida'].includes(value.estatus))campos.estatus='Selecciona un estatus válido.';}
  return {value,campos};
}
