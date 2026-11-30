import { Router } from 'express';
import { requiresTutor } from '../middleware/security.js';
import { listAlumnos, inicioResumen } from '../services/alumnos.js';
import { renderShell, escapeHtml } from '../views/layout.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { fichaVigente } from '../services/fichas.js';
import { tutoriasAlumno } from '../services/tutorias.js';
import { tutoriaCards, deleteDialog } from '../views/tutorias.js';
import { listCanalizaciones } from '../services/canalizaciones.js';
import { canalizacionCards,canalizacionDialog } from '../views/canalizaciones.js';

export function alumnosApi(pool) {
  const router = Router();
  router.get('/alumnos', requiresTutor, async (req, res) => {
    const search = req.query.q ?? '';
    if (Object.keys(req.query).some(key => key !== 'q') || typeof search !== 'string' || search.length > 120) return res.status(400).json({ error: 'Usa una búsqueda de texto de hasta 120 caracteres.' });
    res.json({ alumnos: await listAlumnos(pool, req.session.tutor.id, search) });
  });
  router.get('/inicio/resumen', requiresTutor, async (req, res) => res.json(await inicioResumen(pool, req.session.tutor.id)));
  router.get('/alumnos/:id', requiresTutor, ownsAlumno(pool), (req, res) => res.json({ alumno: req.alumno }));
  return router;
}

const icons = [
  '<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M19 21v-2a6 6 0 0 0-3-5"/>',
  '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  '<path d="M4 12h16m-6-6 6 6-6 6M4 5v14"/>',
  '<path d="M3 7h7l2-3h9v16H3V7ZM3 10h18"/>',
];

export function alumnosPages(pool) {
  const router = Router();
  router.get('/inicio', requiresTutor, (req, res) => res.send(renderShell({
    title: 'Panel principal', tutorName: req.session.tutor.nombre, scripts: ['/js/inicio.js'],
    body: `<header class="page-header"><p class="eyebrow">Tu espacio de tutorías</p><h1>Panel principal</h1><p class="muted">Bienvenido al sistema de tutorías</p></header>
      <div class="stats-grid">${[['alumnos', 'Alumnos asignados'], ['tutorias', 'Tutorías registradas'], ['canalizaciones', 'Canalizaciones'], ['expedientes', 'Expedientes']].map(([key, label], index) => `<section class="card stat-card" aria-label="${label}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[index]}</svg><h2>${label}</h2><p class="stat-value" data-count="${key}">—</p></section>`).join('')}</div>
      <section class="quick-access"><h2>Acceso rápido</h2><p class="muted">Consulta a tus alumnos y acompaña su trayectoria.</p><a class="button" href="/alumnos">Consultar mis alumnos<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a></section>
      <p id="page-error" class="alert" role="alert" hidden></p>`,
  })));
  router.get('/alumnos', requiresTutor, (req, res) => res.send(renderShell({
    title: 'Mis alumnos', tutorName: req.session.tutor.nombre, active: '/alumnos', scripts: ['/js/alumnos.js'],
    body: `<header class="page-header"><p class="eyebrow">Acompañamiento cercano</p><h1>Mis alumnos</h1><p class="muted">Cada trayectoria merece atención.</p></header>
      <section class="card student-list" aria-label="Alumnos asignados">
        <div class="field search-field"><label for="buscar">Buscar alumnos</label><div class="search-input"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><input id="buscar" type="search" placeholder="Buscar alumnos…" maxlength="120" autocomplete="off"></div></div>
        <p id="list-status" class="small muted" role="status">Cargando…</p><p id="page-error" class="alert" role="alert" hidden></p>
        <div id="empty-state" class="empty" hidden><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><p>No se encontraron alumnos</p></div>
        <table class="data-table"><caption class="sr-only">Alumnos asignados a tu tutoría</caption><thead><tr><th scope="col">Nombre</th><th scope="col">Número de control</th><th scope="col">Carrera</th><th scope="col">Semestre / grupo</th><th scope="col">Acción</th></tr></thead><tbody></tbody></table>
      </section>`,
  })));
  router.get('/alumnos/:id', requiresTutor, ownsAlumno(pool), async (req, res) => {
    const alumno = req.alumno;
    const ficha = await fichaVigente(pool, alumno.id);
    const tutorias = await tutoriasAlumno(pool, req.session.tutor.id, alumno.id);
    const canalizaciones = await listCanalizaciones(pool,req.session.tutor.id,{alumnoId:alumno.id});
    const notice = req.session.flash || '';
    delete req.session.flash;
    const data = pairs => `<dl class="data-details">${pairs.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
    res.send(renderShell({ title: 'Expediente del alumno', tutorName: req.session.tutor.nombre, active: '/alumnos', notice, scripts: ['/js/tutoria-delete.js','/js/canalizacion-delete.js'],
      body: `<header class="page-header student-heading"><div class="student-avatar"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/></svg></div><div><p class="eyebrow">Expediente del alumno</p><h1>${escapeHtml(alumno.nombre_completo)}</h1><p class="muted small">Número de control · ${escapeHtml(alumno.numero_control)}</p></div></header>
        <div class="detail-grid"><section class="card" aria-labelledby="personal-title"><h2 id="personal-title">Información personal</h2>${data([['Nombre completo', alumno.nombre_completo], ['Número de control', alumno.numero_control], ['Correo electrónico', alumno.correo], ['Teléfono', alumno.telefono]])}</section>
        <section class="card" aria-labelledby="academic-title"><h2 id="academic-title">Información académica</h2>${data([['Carrera', alumno.carrera], ['Semestre', alumno.semestre], ['Grupo', alumno.grupo]])}</section></div>
        <section class="card student-actions" aria-label="Acciones del expediente"><h2>Acompañamiento</h2><div class="actions-grid">${[['Editar información','/editar'],['Cargar ficha','/ficha'],['Registrar tutoría','/tutorias/nueva'],['Ver historial','/tutorias'],['Canalizar alumno','/canalizaciones/nueva']].map(([label,suffix]) => `<a class="button secondary" href="/alumnos/${alumno.id}${suffix}">${label}</a>`).join('')}</div></section>
        <section class="card student-actions" aria-label="Ficha de identificación"><h2>Ficha de identificación</h2>${ficha ? `<p class="file-name">${escapeHtml(ficha.nombre_original)}</p><p class="muted small">${Math.max(1,Math.ceil(ficha.tamano_bytes/1024))} KB</p><a class="button secondary" href="/api/fichas/${ficha.id}/descargar">Descargar ficha</a>` : '<p class="muted">No hay ficha cargada.</p>'}</section>
        ${tutoriaCards(tutorias)}${deleteDialog()}
        <section class="card student-actions" aria-label="Canalizaciones del alumno"><h2>Canalizaciones</h2>${canalizaciones.length?canalizacionCards(canalizaciones):'<p class="muted">No hay canalizaciones registradas.</p>'}</section>${canalizacionDialog()}
        <div class="actions"><a href="/alumnos" class="button secondary">Regresar</a></div>`,
    }));
  });
  return router;
}
