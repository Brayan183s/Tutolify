import { positiveId } from '../../public/js/validacion.js';
export async function tutoriaPropia(pool,tutorId,id) {
  if (!positiveId(id)) return null;
  const [[row]]=await pool.execute(`SELECT t.id,t.alumno_id,a.nombre_completo AS alumno_nombre,t.tipo,t.fecha,t.observaciones FROM tutorias t JOIN alumnos a ON a.id=t.alumno_id
    WHERE t.id = ? AND t.tutor_id = ? AND a.tutor_id = ? AND t.eliminado_en IS NULL`,[Number(id),tutorId,tutorId]);
  return row || null;
}
export async function tutoriasAlumno(pool,tutorId,alumnoId) {
  const [rows]=await pool.execute(`SELECT t.id,t.alumno_id,a.nombre_completo AS alumno_nombre,t.tipo,t.fecha,t.observaciones FROM tutorias t JOIN alumnos a ON a.id=t.alumno_id
    WHERE t.tutor_id = ? AND a.tutor_id = ? AND t.alumno_id = ? AND t.eliminado_en IS NULL ORDER BY t.fecha DESC,t.id DESC`,[tutorId,tutorId,alumnoId]);
  return rows;
}
export async function tutoriasTutor(pool,tutorId) {
  const [rows]=await pool.execute(`SELECT t.id,t.alumno_id,a.nombre_completo AS alumno_nombre,t.tipo,t.fecha,t.observaciones FROM tutorias t JOIN alumnos a ON a.id=t.alumno_id
    WHERE t.tutor_id = ? AND a.tutor_id = ? AND t.eliminado_en IS NULL ORDER BY t.fecha DESC,t.id DESC`,[tutorId,tutorId]);
  return rows;
}
