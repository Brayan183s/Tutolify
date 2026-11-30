export function positiveId(value) {
  if (typeof value === 'number') return Number.isInteger(value) && value > 0 && value <= 4294967295 ? value : null;
  return typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 4294967295 ? Number(value) : null;
}

export function validCorreo(value) {
  if (typeof value !== 'string') return false;
  const email = value.trim().toLowerCase();
  if (email.length > 254) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !/^[a-z0-9._%+-]+$/.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) && /^[a-z]{2,}$/.test(labels.at(-1));
}

export function validateAlumno(data, carreras) {
  const value = {
    nombre_completo: typeof data.nombre_completo === 'string' ? data.nombre_completo : '',
    correo: typeof data.correo === 'string' ? data.correo.trim().toLowerCase() : '',
    telefono: typeof data.telefono === 'string' ? data.telefono.replace(/[ -]/g, '') : '',
    carrera_id: positiveId(data.carrera_id), semestre: positiveId(data.semestre),
    grupo: typeof data.grupo === 'string' ? data.grupo : '',
  };
  const campos = {};
  if (value.nombre_completo.length > 120 || value.nombre_completo.trim().length < 3 || !/^[\p{L}\p{M} .'-]+$/u.test(value.nombre_completo) || !/\p{L}/u.test(value.nombre_completo)) campos.nombre_completo = 'Escribe un nombre de 3 a 120 caracteres, con letras, espacios, punto, apóstrofo o guion.';
  if (/'\s*--/.test(value.nombre_completo)) campos.nombre_completo = 'Escribe un nombre válido con letras, espacios, punto, apóstrofo o guion.';
  if (!validCorreo(value.correo)) campos.correo = 'Escribe un correo electrónico válido.';
  if (!/^\d{10}$/.test(value.telefono)) campos.telefono = 'Escribe un teléfono de 10 dígitos.';
  if (!carreras.includes(value.carrera_id)) campos.carrera_id = 'Selecciona una carrera válida.';
  if (!value.semestre || value.semestre > 12) campos.semestre = 'El semestre debe ser un entero de 1 a 12.';
  if (!/^[\p{L}\p{N}]{1,10}$/u.test(value.grupo)) campos.grupo = 'Escribe un grupo de 1 a 10 caracteres alfanuméricos.';
  return { value, campos };
}
