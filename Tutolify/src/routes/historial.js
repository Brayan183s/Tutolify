import { Router } from 'express';
import { requiresTutor } from '../middleware/security.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { alumnoDetalle,listAlumnos } from '../services/alumnos.js';
import { tutoriasAlumno,tutoriasTutor } from '../services/tutorias.js';
import { audit } from '../services/auth.js';
import { positiveId } from '../../public/js/validacion.js';
import { renderShell,escapeHtml as e } from '../views/layout.js';
import { fechaLabel,tipoLabel } from '../views/tutorias.js';

async function selectedAlumno(pool,req,res,next) {
  const id=req.query.alumno_id;
  if(Object.keys(req.query).some(key=>key!=='alumno_id')||(id!==undefined&&id!==''&&!positiveId(id)))return res.status(400).json({error:'Selecciona un alumno válido.'});
  if(id){
    req.alumno=await alumnoDetalle(pool,req.session.tutor.id,String(id));
    if(!req.alumno){await audit(pool,req.session.tutor.usuarioId,'acceso_denegado',req.ip);return res.status(404).json({error:'No encontrado'});}
  }
  next();
}
export function historialApi(pool) {
  const router=Router();
  router.get('/alumnos/:id/tutorias',requiresTutor,ownsAlumno(pool),async(req,res)=>res.json({tutorias:await tutoriasAlumno(pool,req.session.tutor.id,req.alumno.id)}));
  router.get('/tutorias',requiresTutor,(req,res,next)=>selectedAlumno(pool,req,res,next),async(req,res)=>res.json({tutorias:req.alumno?await tutoriasAlumno(pool,req.session.tutor.id,req.alumno.id):await tutoriasTutor(pool,req.session.tutor.id)}));
  return router;
}
export function historialPages(pool) {
  const router=Router();
  async function history(req,res) {
    const alumno=req.alumno,alumnos=await listAlumnos(pool,req.session.tutor.id);
    const rows=alumno?await tutoriasAlumno(pool,req.session.tutor.id,alumno.id):await tutoriasTutor(pool,req.session.tutor.id);
    const nueva=alumno?`/alumnos/${alumno.id}/tutorias/nueva`:'/tutorias/nueva';
    const notes=text=>text.length>160?`<details class="notes-details"><summary><span class="literal-text notes-preview">${e(text.slice(0,160))}…</span><span class="notes-more">Ver más</span><span class="notes-less">Ver menos</span></summary><p class="literal-text">${e(text)}</p></details>`:`<p class="literal-text">${e(text)}</p>`;
    res.send(renderShell({title:'Historial de tutorías',tutorName:req.session.tutor.nombre,active:'/tutorias',scripts:['/js/historial.js'],body:`
      <header class="page-header"><p class="eyebrow">Seguimiento y evolución</p><h1>Historial de tutorías</h1><p class="muted">Consulta las sesiones y los acuerdos de acompañamiento.</p></header>
      <section class="card"><form id="historial-filter" method="get" action="/tutorias" class="filter-bar"><div class="field"><label for="alumno_id">Alumno</label><select id="alumno_id" name="alumno_id"><option value="">Todos mis alumnos</option>${alumnos.map(a=>`<option value="${a.id}"${a.id===alumno?.id?' selected':''}>${e(a.nombre_completo)} · ${e(a.numero_control)}</option>`).join('')}</select></div><button class="button secondary" type="submit">Consultar historial</button></form>
      <div class="section-heading"><p class="small muted">${rows.length} ${rows.length===1?'registro':'registros'} · Más recientes primero</p><a class="button" href="${nueva}">Nueva atención</a></div>
      ${rows.length?`<table class="data-table history-table"><caption class="sr-only">Tutorías visibles, por fecha descendente</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Tipo</th><th scope="col">Observaciones</th></tr></thead><tbody>${rows.map(row=>`<tr><td>${fechaLabel(row.fecha)}</td><td>${tipoLabel(row.tipo)}${!alumno?`<p class="small muted">${e(row.alumno_nombre)}</p>`:''}</td><td>${notes(row.observaciones)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty"><p>No hay tutorías registradas.</p><p class="small">Registra una atención para comenzar el seguimiento.</p></div>'}
      </section><div class="actions"><a class="button secondary" href="${alumno?'/alumnos/'+alumno.id:'/alumnos'}">${alumno?'Volver al expediente':'Regresar a mis alumnos'}</a></div>`}));
  }
  router.get('/tutorias',requiresTutor,(req,res,next)=>selectedAlumno(pool,req,res,next),history);
  router.get('/alumnos/:id/tutorias',requiresTutor,ownsAlumno(pool),history);
  return router;
}
