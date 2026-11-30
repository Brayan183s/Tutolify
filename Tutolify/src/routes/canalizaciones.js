import { Router } from 'express';
import { requiresTutor,checkCsrf } from '../middleware/security.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { alumnoDetalle,listAlumnos } from '../services/alumnos.js';
import { canalizacionPropia,listCanalizaciones } from '../services/canalizaciones.js';
import { formatoWord } from '../services/formato-word.js';
import { audit } from '../services/auth.js';
import { renderShell,escapeHtml as e } from '../views/layout.js';
import { canalizacionCards,canalizacionDialog,formatoPreview } from '../views/canalizaciones.js';
import { validateCanalizacion } from '../../public/js/canalizacion-validacion.js';
import { hoyMexico } from '../../public/js/atencion-validacion.js';
const areas=async pool=>(await pool.execute('SELECT id,nombre FROM areas_apoyo ORDER BY id'))[0];
function owned(pool){return async(req,res,next)=>{
  req.canalizacion=await canalizacionPropia(pool,req.session.tutor.id,req.params.id);
  if(req.canalizacion)return next();
  await audit(pool,req.session.tutor.usuarioId,'acceso_denegado',req.ip);
  if(req.originalUrl.startsWith('/api/'))return res.status(404).json({error:'No encontrado'});
  res.status(404).send(renderShell({title:'No encontrado',tutorName:req.session.tutor.nombre,active:'/canalizaciones',body:'<h1>No encontrado</h1><a class="button secondary" href="/canalizaciones">Regresar</a>'}));
};}
function filter(req,res,next){
  const estatus=req.query.estatus;
  if(Object.keys(req.query).some(key=>key!=='estatus')||(estatus!==undefined&&estatus!==''&&!['pendiente','atendida'].includes(estatus)))return res.status(400).json({error:'Selecciona un estatus válido.'});
  req.estatus=estatus||null;next();
}
export function canalizacionesApi(pool) {
  const router=Router();
  async function save(req,res){
    const data=req.body||{},editing=Boolean(req.canalizacion);
    const allowed=editing?['alumno_id','area_apoyo_id','motivo','estatus']:['alumno_id','area_apoyo_id','motivo'];
    if(Object.keys(data).some(key=>!allowed.includes(key)))return res.status(400).json({error:'La solicitud contiene campos no editables.'});
    const {value,campos}=validateCanalizacion(data,(await areas(pool)).map(row=>row.id),editing);
    if(Object.keys(campos).length)return res.status(400).json({error:'Revisa los campos indicados.',campos});
    if(!await alumnoDetalle(pool,req.session.tutor.id,String(value.alumno_id))){await audit(pool,req.session.tutor.usuarioId,'acceso_denegado',req.ip);return res.status(404).json({error:'No encontrado'});}
    let id=req.canalizacion?.id;
    if(editing)await pool.execute('UPDATE canalizaciones SET alumno_id = ?,area_apoyo_id = ?,motivo = ?,estatus = ? WHERE id = ? AND tutor_id = ? AND eliminado_en IS NULL',[value.alumno_id,value.area_apoyo_id,value.motivo,value.estatus,id,req.session.tutor.id]);
    else{const [result]=await pool.execute('INSERT INTO canalizaciones (alumno_id,tutor_id,area_apoyo_id,motivo,fecha,estatus) VALUES (?,?,?,?,?,?)',[value.alumno_id,req.session.tutor.id,value.area_apoyo_id,value.motivo,hoyMexico(),'pendiente']);id=result.insertId;}
    req.session.flash=editing?'Canalización actualizada correctamente':'Canalización guardada correctamente';
    res.status(editing?200:201).json({canalizacion:await canalizacionPropia(pool,req.session.tutor.id,String(id))});
  }
  router.get('/canalizaciones',requiresTutor,filter,async(req,res)=>res.json({canalizaciones:await listCanalizaciones(pool,req.session.tutor.id,{estatus:req.estatus})}));
  router.post('/canalizaciones',requiresTutor,checkCsrf,save);
  router.get('/canalizaciones/:id',requiresTutor,owned(pool),(req,res)=>res.json({canalizacion:req.canalizacion}));
  router.put('/canalizaciones/:id',requiresTutor,checkCsrf,owned(pool),save);
  router.delete('/canalizaciones/:id',requiresTutor,checkCsrf,owned(pool),async(req,res)=>{
    await pool.execute('UPDATE canalizaciones SET eliminado_en = NOW() WHERE id = ? AND tutor_id = ? AND eliminado_en IS NULL',[req.canalizacion.id,req.session.tutor.id]);req.session.flash='Canalización eliminada correctamente';res.sendStatus(204);
  });
  router.get('/canalizaciones/:id/formato.docx',requiresTutor,owned(pool),async(req,res)=>{
    const c=req.canalizacion;const filename='Canalizacion_'+c.numero_control.replace(/[^a-zA-Z0-9_-]/g,'_')+'_'+c.fecha.replaceAll('-','')+'.docx';
    res.attachment(filename).type('application/vnd.openxmlformats-officedocument.wordprocessingml.document').send(await formatoWord(c));
  });
  return router;
}
export function canalizacionesPages(pool) {
  const router=Router();
  async function form(req,res){
    const c=req.canalizacion,alumnoId=c?.alumno_id||req.alumno?.id||'';
    const alumnos=await listAlumnos(pool,req.session.tutor.id),catalog=await areas(pool);
    const error=id=>`<p class="field-error" id="${id}-error" hidden></p>`;
    res.send(renderShell({title:c?'Editar canalización':'Nueva canalización',tutorName:req.session.tutor.nombre,active:'/canalizaciones',scripts:['/js/canalizacion-form.js'],body:`
      <section class="card form-card"><p class="eyebrow">Red de apoyo</p><h1>${c?'Editar canalización':'Nueva canalización'}</h1><p class="muted small">Solicita acompañamiento al área especializada.</p><p id="page-error" class="alert" role="alert" hidden></p>
      <form id="canalizacion-form" data-id="${c?.id||''}" novalidate>
      <div class="field"><label for="alumno_id">Alumno</label><select id="alumno_id" required aria-describedby="alumno_id-error"><option value="">Selecciona un alumno</option>${alumnos.map(a=>`<option value="${a.id}"${a.id===alumnoId?' selected':''}>${e(a.nombre_completo)} · ${e(a.numero_control)}</option>`).join('')}</select>${error('alumno_id')}</div>
      <div class="field"><label for="area_apoyo_id">Área de apoyo</label><select id="area_apoyo_id" required aria-describedby="area_apoyo_id-error"><option value="">Selecciona un área</option>${catalog.map(a=>`<option value="${a.id}"${a.id===c?.area_apoyo_id?' selected':''}>${e(a.nombre)}</option>`).join('')}</select>${error('area_apoyo_id')}</div>
      <div class="field"><label for="motivo">Motivo</label><textarea id="motivo" minlength="10" maxlength="1000" required aria-describedby="motivo-error">${e(c?.motivo||'')}</textarea><p class="small muted">De 10 a 1000 caracteres.</p>${error('motivo')}</div>
      ${c?`<div class="field"><label for="estatus">Estatus</label><select id="estatus" required aria-describedby="estatus-error"><option value="pendiente"${c.estatus==='pendiente'?' selected':''}>Pendiente</option><option value="atendida"${c.estatus==='atendida'?' selected':''}>Atendida</option></select>${error('estatus')}</div>`:''}
      <div class="actions"><a class="button secondary" href="${alumnoId?'/alumnos/'+alumnoId:'/canalizaciones'}">Cancelar</a><button class="button" type="submit">${c?'Guardar cambios':'Guardar canalización'}</button></div></form></section>`}));
  }
  router.get('/canalizaciones/nueva',requiresTutor,form);
  router.get('/alumnos/:id/canalizaciones/nueva',requiresTutor,ownsAlumno(pool),form);
  router.get('/canalizaciones/:id/editar',requiresTutor,owned(pool),form);
  router.get('/canalizaciones/:id/formato',requiresTutor,owned(pool),(req,res)=>{
    const c=req.canalizacion;
    res.send(renderShell({title:'Formato de canalización',tutorName:req.session.tutor.nombre,active:'/canalizaciones',body:formatoPreview(c)+`<div class="actions"><a class="button secondary" href="/alumnos/${c.alumno_id}">Regresar</a><a class="button" href="/api/canalizaciones/${c.id}/formato.docx">Descargar Word</a></div>`}));
  });
  router.get('/canalizaciones',requiresTutor,filter,async(req,res)=>{
    const rows=await listCanalizaciones(pool,req.session.tutor.id,{estatus:req.estatus}),notice=req.session.flash||'';delete req.session.flash;
    res.send(renderShell({title:'Canalizaciones',tutorName:req.session.tutor.nombre,active:'/canalizaciones',notice,scripts:['/js/canalizacion-list.js','/js/canalizacion-delete.js'],body:`
      <header class="page-header"><p class="eyebrow">Red de apoyo</p><h1>Canalizaciones</h1><p class="muted">Da seguimiento a las solicitudes de atención especializada.</p></header>
      <section class="card"><form class="filter-bar" id="canalizacion-filter" action="/canalizaciones" method="get"><div class="field"><label for="estatus">Estatus</label><select id="estatus" name="estatus"><option value="">Todos los estatus</option><option value="pendiente"${req.estatus==='pendiente'?' selected':''}>Pendiente</option><option value="atendida"${req.estatus==='atendida'?' selected':''}>Atendida</option></select></div><button class="button secondary" type="submit">Filtrar</button></form>
      <div class="section-heading"><p class="small muted">${rows.length} ${rows.length===1?'solicitud':'solicitudes'}</p><a class="button" href="/canalizaciones/nueva">Nueva canalización</a></div>
      ${rows.length?canalizacionCards(rows,true):'<div class="empty"><p>No hay canalizaciones con este estatus.</p></div>'}</section>${canalizacionDialog()}`}));
  });
  return router;
}
