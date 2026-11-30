import { Router } from 'express';
import { requiresTutor, checkCsrf } from '../middleware/security.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { alumnoDetalle } from '../services/alumnos.js';
import { validateAlumno } from '../../public/js/validacion.js';
import { renderShell, escapeHtml } from '../views/layout.js';

const fields = ['nombre_completo', 'correo', 'telefono', 'carrera_id', 'semestre', 'grupo'];

export function editarApi(pool) {
  const router = Router();
  router.put('/alumnos/:id', requiresTutor, checkCsrf, ownsAlumno(pool), async (req, res) => {
    const body = req.body || {};
    if (Object.keys(body).some(key => !fields.includes(key))) return res.status(400).json({ error: 'La solicitud contiene campos no editables.' });
    const [careers] = await pool.execute('SELECT id FROM carreras ORDER BY id');
    const { value, campos } = validateAlumno(body, careers.map(row => row.id));
    if (Object.keys(campos).length) return res.status(400).json({ error: 'Revisa los campos indicados.', campos });
    await pool.execute(`UPDATE alumnos SET nombre_completo = ?, correo = ?, telefono = ?, carrera_id = ?, semestre = ?, grupo = ?
      WHERE id = ? AND tutor_id = ?`, [value.nombre_completo, value.correo, value.telefono, value.carrera_id, value.semestre, value.grupo, req.alumno.id, req.session.tutor.id]);
    const alumno = await alumnoDetalle(pool, req.session.tutor.id, req.params.id);
    if (!alumno) return res.status(404).json({ error: 'No encontrado' });
    req.session.flash = 'Información actualizada correctamente';
    res.json({ alumno });
  });
  return router;
}

export function editarPages(pool) {
  const router = Router();
  router.get('/alumnos/:id/editar', requiresTutor, ownsAlumno(pool), async (req, res) => {
    const alumno = req.alumno;
    const [careers] = await pool.execute('SELECT id, nombre FROM carreras ORDER BY id');
    const input = (id, label, value, attributes = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" value="${escapeHtml(value)}" aria-describedby="${id}-error" ${attributes}><p id="${id}-error" class="field-error" hidden></p></div>`;
    res.send(renderShell({ title: 'Editar información', tutorName: req.session.tutor.nombre, active: '/alumnos', scripts: ['/js/editar-alumno.js'],
      body: `<section class="card form-card"><p class="eyebrow">Expediente del alumno</p><h1>Editar información del alumno</h1><p class="muted small">Mantén actualizados sus datos personales y académicos.</p><p id="page-error" class="alert" role="alert" hidden></p>
      <form id="alumno-form" data-id="${alumno.id}" novalidate><fieldset class="form-section"><legend>Información personal</legend>
        ${input('nombre_completo', 'Nombre completo', alumno.nombre_completo, 'type="text" maxlength="120" autocomplete="name" required')}
        ${input('numero_control', 'Número de control', alumno.numero_control, 'type="text" readonly')}
        ${input('correo', 'Correo electrónico', alumno.correo, 'type="email" maxlength="254" autocomplete="email" required')}
        ${input('telefono', 'Teléfono', alumno.telefono, 'type="tel" maxlength="30" autocomplete="tel-national" required')}
      </fieldset><fieldset class="form-section"><legend>Información académica</legend>
        <div class="field"><label for="carrera_id">Carrera</label><select id="carrera_id" name="carrera_id" aria-describedby="carrera_id-error" required>${careers.map(row => `<option value="${row.id}"${row.nombre === alumno.carrera ? ' selected' : ''}>${escapeHtml(row.nombre)}</option>`).join('')}</select><p id="carrera_id-error" class="field-error" hidden></p></div>
        <div class="form-grid">${input('semestre', 'Semestre', alumno.semestre, 'type="number" min="1" max="12" step="1" required')}${input('grupo', 'Grupo', alumno.grupo, 'type="text" maxlength="10" required')}</div>
      </fieldset><div class="actions"><a class="button secondary" href="/alumnos/${alumno.id}">Cancelar</a><button class="button" type="submit">Guardar cambios</button></div></form></section>`,
    }));
  });
  return router;
}
