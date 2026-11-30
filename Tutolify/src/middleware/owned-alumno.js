import { alumnoDetalle } from '../services/alumnos.js';
import { audit } from '../services/auth.js';
import { renderShell } from '../views/layout.js';

export function ownsAlumno(pool) {
  return async (req, res, next) => {
    const alumno = await alumnoDetalle(pool, req.session.tutor.id, req.params.id);
    if (alumno) { req.alumno = alumno; return next(); }
    await audit(pool, req.session.tutor.usuarioId, 'acceso_denegado', req.ip);
    if (req.originalUrl.startsWith('/api/')) return res.status(404).json({ error: 'No encontrado' });
    return res.status(404).send(renderShell({
      title: 'No encontrado', tutorName: req.session.tutor.nombre, active: '/alumnos',
      body: '<h1>No encontrado</h1><a href="/alumnos" class="button secondary">Regresar</a>',
    }));
  };
}
