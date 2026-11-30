import { Router } from 'express';
import { requiresTutor } from '../middleware/security.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { fichaVigente } from '../services/fichas.js';
import { tutoriasAlumno } from '../services/tutorias.js';
import { listCanalizaciones } from '../services/canalizaciones.js';
import { renderShell,escapeHtml as e } from '../views/layout.js';

export async function expedienteIndicators(pool,tutorId){
 const [rows]=await pool.execute(`SELECT a.id,a.nombre_completo,a.numero_control,
 EXISTS(SELECT f.id FROM fichas_identificacion f WHERE f.alumno_id=a.id AND f.eliminado_en IS NULL) AS ficha_cargada,
 (SELECT COUNT(t.id) FROM tutorias t WHERE t.alumno_id=a.id AND t.tutor_id = ? AND t.eliminado_en IS NULL) AS tutorias,
 (SELECT COUNT(c.id) FROM canalizaciones c WHERE c.alumno_id=a.id AND c.tutor_id = ? AND c.eliminado_en IS NULL) AS canalizaciones
 FROM alumnos a WHERE a.tutor_id = ? ORDER BY a.nombre_completo,a.id`,[tutorId,tutorId,tutorId]);
 return rows;
}
export function expedientesApi(pool){
 const router=Router();
 router.get('/expedientes',requiresTutor,async(req,res)=>res.json({expedientes:await expedienteIndicators(pool,req.session.tutor.id)}));
 router.get('/alumnos/:id/expediente',requiresTutor,ownsAlumno(pool),async(req,res)=>{
  const a=req.alumno;
  const [ficha,tutorias,canalizaciones]=await Promise.all([fichaVigente(pool,a.id),tutoriasAlumno(pool,req.session.tutor.id,a.id),listCanalizaciones(pool,req.session.tutor.id,{alumnoId:a.id})]);
  res.json({personal:{nombre_completo:a.nombre_completo,numero_control:a.numero_control,correo:a.correo,telefono:a.telefono},academico:{carrera:a.carrera,semestre:a.semestre,grupo:a.grupo},ficha,tutorias,canalizaciones});
 });
 return router;
}
export function expedientesPages(pool){
 const router=Router();
 router.get('/expedientes',requiresTutor,async(req,res)=>{
  const rows=await expedienteIndicators(pool,req.session.tutor.id);
  res.send(renderShell({title:'Expedientes',tutorName:req.session.tutor.nombre,active:'/expedientes',body:`
   <header class="page-header"><p class="eyebrow">Información centralizada</p><h1>Expedientes</h1><p class="muted">Documentos y seguimiento de cada alumno, en un solo lugar.</p></header>
   <section class="card"><p class="small muted">${rows.length} ${rows.length===1?'alumno':'alumnos'} en seguimiento</p>${rows.length?`<table class="data-table"><caption class="sr-only">Indicadores de los expedientes de mis alumnos</caption><thead><tr><th scope="col">Alumno</th><th scope="col">Ficha</th><th scope="col">Tutorías</th><th scope="col">Canalizaciones</th><th scope="col">Acción</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${e(a.nombre_completo)}<p class="muted small">${e(a.numero_control)}</p></td><td>${a.ficha_cargada?'Cargada':'Sin ficha'}</td><td><span class="mobile-label">Tutorías · </span><span data-indicator="tutorias">${a.tutorias}</span></td><td><span class="mobile-label">Canalizaciones · </span><span data-indicator="canalizaciones">${a.canalizaciones}</span></td><td><a href="/alumnos/${a.id}">Ver expediente</a></td></tr>`).join('')}</tbody></table>`:'<div class="empty"><p>No tienes alumnos asignados.</p></div>'}</section>`}));
 });
 return router;
}
