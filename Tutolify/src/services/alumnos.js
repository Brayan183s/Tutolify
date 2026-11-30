export function validId(value) {
  return typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 4294967295;
}

export async function listAlumnos(pool, tutorId, search = '') {
  const literal = search.trim().replace(/[=%_]/g, character => '=' + character);
  const pattern = '%' + literal + '%';
  const [rows] = await pool.execute(`SELECT a.id, a.nombre_completo, a.numero_control,
    c.nombre AS carrera, a.semestre, a.grupo FROM alumnos a JOIN carreras c ON c.id=a.carrera_id
    WHERE a.tutor_id = ? AND (a.nombre_completo LIKE ? ESCAPE '=' OR a.numero_control LIKE ? ESCAPE '=')
    ORDER BY a.nombre_completo, a.id`, [tutorId, pattern, pattern]);
  return rows;
}

export async function alumnoDetalle(pool, tutorId, id) {
  if (!validId(id)) return null;
  const [[row]] = await pool.execute(`SELECT a.id, a.nombre_completo, a.numero_control, a.correo, a.telefono,
    c.nombre AS carrera, a.semestre, a.grupo FROM alumnos a JOIN carreras c ON c.id=a.carrera_id
    WHERE a.id = ? AND a.tutor_id = ?`, [Number(id), tutorId]);
  return row || null;
}

export async function inicioResumen(pool, tutorId) {
  const [[row]] = await pool.execute(`SELECT
    (SELECT COUNT(a.id) FROM alumnos a WHERE a.tutor_id = ?) AS alumnos,
    (SELECT COUNT(t.id) FROM tutorias t JOIN alumnos a ON a.id=t.alumno_id WHERE a.tutor_id = ? AND t.eliminado_en IS NULL) AS tutorias,
    (SELECT COUNT(c.id) FROM canalizaciones c JOIN alumnos a ON a.id=c.alumno_id WHERE a.tutor_id = ? AND c.eliminado_en IS NULL) AS canalizaciones,
    (SELECT COUNT(a.id) FROM alumnos a WHERE a.tutor_id = ? AND EXISTS (SELECT f.id FROM fichas_identificacion f WHERE f.alumno_id=a.id AND f.eliminado_en IS NULL)) AS expedientes`,
    [tutorId, tutorId, tutorId, tutorId]);
  return row;
}
