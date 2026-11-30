import { Router } from 'express';
import { requiresTutor,checkCsrf } from '../middleware/security.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { alumnoDetalle,listAlumnos } from '../services/alumnos.js';
import { tutoriaPropia } from '../services/tutorias.js';
import { audit } from '../services/auth.js';
import { renderShell,escapeHtml as e } from '../views/layout.js';
import { validateTutoria,hoyMexico } from '../../public/js/atencion-validacion.js';

function ownTutoria(pool) {
  return async(req,res,next)=>{
    req.tutoria=await tutoriaPropia(pool,req.session.tutor.id,req.params.id);
    if(req.tutoria)return next();
    await audit(pool,req.session.tutor.usuarioId,'acceso_denegado',req.ip);
    if(req.originalUrl.startsWith('/api/'))return res.status(404).json({error:'No encontrado'});
    res.status(404).send(renderShell({title:'No encontrado',tutorName:req.session.tutor.nombre,active:'/tutorias',body:'<h1>No encontrado</h1><a class="button secondary" href="/alumnos">Regresar</a>'}));
  };
}
export function tutoriasApi(pool) {
  const router=Router();
  async function save(req,res) {
    const data=req.body||{};
    if(Object.keys(data).some(key=>!['alumno_id','tipo','fecha','observaciones'].includes(key)))return res.status(400).json({error:'La solicitud contiene campos no editables.'});
    const {value,campos}=validateTutoria(data);
    if(Object.keys(campos).length)return res.status(400).json({error:'Revisa los campos indicados.',campos});
    if(!await alumnoDetalle(pool,req.session.tutor.id,String(value.alumno_id))){await audit(pool,req.session.tutor.usuarioId,'acceso_denegado',req.ip);return res.status(404).json({error:'No encontrado'});}
    let id=req.tutoria?.id;
    if(id)await pool.execute('UPDATE tutorias SET alumno_id = ?,tipo = ?,fecha = ?,observaciones = ? WHERE id = ? AND tutor_id = ? AND eliminado_en IS NULL',[value.alumno_id,value.tipo,value.fecha,value.observaciones,id,req.session.tutor.id]);
    else {const [result]=await pool.execute('INSERT INTO tutorias (alumno_id,tutor_id,tipo,fecha,observaciones) VALUES (?,?,?,?,?)',[value.alumno_id,req.session.tutor.id,value.tipo,value.fecha,value.observaciones]);id=result.insertId;}
    req.session.flash=req.tutoria?'Tutoría actualizada correctamente':'Tutoría guardada correctamente';
    res.status(req.tutoria?200:201).json({tutoria:await tutoriaPropia(pool,req.session.tutor.id,String(id))});
  }
  router.post('/tutorias',requiresTutor,checkCsrf,save);
  router.put('/tutorias/:id',requiresTutor,checkCsrf,ownTutoria(pool),save);
  router.delete('/tutorias/:id',requiresTutor,checkCsrf,ownTutoria(pool),async(req,res)=>{
    await pool.execute('UPDATE tutorias SET eliminado_en = NOW() WHERE id = ? AND tutor_id = ? AND eliminado_en IS NULL',[req.tutoria.id,req.session.tutor.id]);
    req.session.flash='Tutoría eliminada correctamente';res.sendStatus(204);
  });
  return router;
}
export function tutoriasPages(pool) {
  const router=Router();
  async function form(req,res) {
    const row=req.tutoria;const alumnoId=row?.alumno_id||req.alumno?.id||'';
    const alumnos=await listAlumnos(pool,req.session.tutor.id);
    const error=id=>`<p class="field-error" id="${id}-error" hidden></p>`;
    const back=alumnoId?'/alumnos/'+alumnoId:'/alumnos';
    res.send(renderShell({title:row?'Editar tutoría':'Registrar atención',tutorName:req.session.tutor.nombre,active:'/tutorias',scripts:['/js/tutoria-form.js'],body:`
      <section class="card form-card"><p class="eyebrow">Acompañamiento individual</p><h1>${row?'Editar tutoría':'Registrar atención'}</h1><p class="muted small">Documenta la sesión y los acuerdos con tu alumno.</p><p id="page-error" class="alert" role="alert" hidden></p>
      <form id="tutoria-form" data-id="${row?.id||''}" novalidate>
        <div class="field"><label for="alumno_id">Alumno</label><select id="alumno_id" required aria-describedby="alumno_id-error"><option value="">Selecciona un alumno</option>${alumnos.map(a=>`<option value="${a.id}"${a.id===alumnoId?' selected':''}>${e(a.nombre_completo)} · ${e(a.numero_control)}</option>`).join('')}</select>${error('alumno_id')}</div>
        <div class="form-grid"><div class="field"><label for="tipo">Tipo de atención</label><select id="tipo" required aria-describedby="tipo-error"><option value="">Selecciona el tipo</option>${[['entrevista_inicial','Entrevista inicial'],['atencion_individual','Atención individual']].map(([value,label])=>`<option value="${value}"${row?.tipo===value?' selected':''}>${label}</option>`).join('')}</select>${error('tipo')}</div>
        <div class="field"><label for="fecha">Fecha de atención</label><input type="date" id="fecha" max="${hoyMexico()}" value="${row?.fecha||hoyMexico()}" required aria-describedby="fecha-error">${error('fecha')}</div></div>
        <div class="field"><label for="observaciones">Observaciones de la sesión</label><textarea id="observaciones" minlength="5" maxlength="2000" required aria-describedby="observaciones-error">${e(row?.observaciones||'')}</textarea><p class="small muted">De 5 a 2000 caracteres.</p>${error('observaciones')}</div>
        <div class="actions"><a class="button secondary" href="${back}">Cancelar</a><button class="button" type="submit">${row?'Guardar cambios':'Guardar registro'}</button></div></form></section>`}));
  }
  router.get('/tutorias/nueva',requiresTutor,form);
  router.get('/alumnos/:id/tutorias/nueva',requiresTutor,ownsAlumno(pool),form);
  router.get('/tutorias/:id/editar',requiresTutor,ownTutoria(pool),form);
  return router;
}
