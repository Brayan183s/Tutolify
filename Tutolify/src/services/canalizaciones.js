import { positiveId } from '../../public/js/validacion.js';
export async function canalizacionPropia(pool,tutorId,id) {
  if(!positiveId(id))return null;
  const [[row]]=await pool.execute(`SELECT c.id,c.alumno_id,a.nombre_completo AS alumno_nombre,a.numero_control,
    ca.nombre AS carrera,a.semestre,a.grupo,c.area_apoyo_id,ar.nombre AS area,c.motivo,c.fecha,c.estatus,t.nombre_completo AS tutor_nombre
    FROM canalizaciones c JOIN alumnos a ON a.id=c.alumno_id JOIN carreras ca ON ca.id=a.carrera_id
    JOIN areas_apoyo ar ON ar.id=c.area_apoyo_id JOIN tutores t ON t.id=c.tutor_id
    WHERE c.id = ? AND c.tutor_id = ? AND a.tutor_id = ? AND c.eliminado_en IS NULL`,[Number(id),tutorId,tutorId]);
  return row||null;
}
export async function listCanalizaciones(pool,tutorId,{alumnoId=null,estatus=null}={}) {
  const [rows]=await pool.execute(`SELECT c.id,c.alumno_id,a.nombre_completo AS alumno_nombre,c.area_apoyo_id,
    ar.nombre AS area,c.motivo,c.fecha,c.estatus FROM canalizaciones c JOIN alumnos a ON a.id=c.alumno_id JOIN areas_apoyo ar ON ar.id=c.area_apoyo_id
    WHERE c.tutor_id = ? AND a.tutor_id = ? AND c.eliminado_en IS NULL
    AND (? IS NULL OR c.alumno_id = ?) AND (? IS NULL OR c.estatus = ?) ORDER BY c.fecha DESC,c.id DESC`,[tutorId,tutorId,alumnoId,alumnoId,estatus,estatus]);
  return rows;
}
