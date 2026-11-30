import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { requiresTutor, checkCsrf } from '../middleware/security.js';
import { ownsAlumno } from '../middleware/owned-alumno.js';
import { listAlumnos, validId } from '../services/alumnos.js';
import { audit } from '../services/auth.js';
import { fileTypes, storedFilePattern, FichaError, validateFile, removeUpload, saveFicha } from '../services/fichas.js';
import { renderShell, escapeHtml } from '../views/layout.js';

export function fichasApi(pool, config) {
  const router = Router();
  const receive = multer({
    storage: multer.diskStorage({
      destination: config.uploadDir, flush: true,
      filename: (_req, file, callback) => callback(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
    }),
    defParamCharset: 'utf8',
    limits: { fileSize: config.maxUploadBytes, files: 1, fields: 3, fieldSize: 256, fieldNameSize: 64, parts: 4 },
    fileFilter: (_req, file, callback) => {
      if (!fileTypes[path.extname(file.originalname).toLowerCase()]) return callback(new FichaError(415, 'Selecciona un archivo PDF, Word o imagen permitida.'));
      callback(null, true);
    },
  }).single('archivo');

  router.post('/fichas', requiresTutor, checkCsrf, (_req, res) => res.status(400).json({ error: 'Selecciona un alumno.' }));
  router.post('/alumnos/:id/ficha', requiresTutor, checkCsrf, ownsAlumno(pool), (req, res, next) => {
    receive(req, res, error => { finish(error).catch(next); });
    async function finish(uploadError) {
      if (uploadError) {
        if (req.aborted) return;
        const status = uploadError.code === 'LIMIT_FILE_SIZE' ? 413 : uploadError instanceof FichaError ? uploadError.httpStatus : 400;
        return res.status(status).json({ error: status === 413 ? 'El archivo supera el tamaño máximo permitido.' : uploadError instanceof FichaError ? uploadError.message : 'La carga del archivo no es válida.' });
      }
      let committed = false;
      try {
        if (!req.file) throw new FichaError(400, 'Selecciona un archivo para la ficha.');
        if (req.body.requisitada !== '1') throw new FichaError(400, 'Confirma que la ficha está previamente requisitada.');
        if (Object.keys(req.body).some(key => key !== 'requisitada')) throw new FichaError(400, 'La solicitud contiene campos no válidos.');
        const mime = await validateFile(req.file);
        const id = await saveFicha(pool, req.session.tutor.id, req.alumno.id, req.file, mime, () => req.aborted);
        committed = true;
        req.session.flash = 'Ficha guardada correctamente';
        if (!req.aborted) res.status(201).json({ id, mensaje: 'Ficha guardada correctamente' });
      } catch (error) {
        if (!committed) await removeUpload(req.file);
        if (req.aborted) return;
        if (error instanceof FichaError) return res.status(error.httpStatus).json({ error: error.message });
        throw error;
      }
    }
  });
  router.get('/fichas/:id/descargar', requiresTutor, async (req, res, next) => {
    let file;
    if (validId(req.params.id)) {
      [[file]] = await pool.execute(`SELECT f.nombre_original, f.nombre_almacenado, f.mime
        FROM fichas_identificacion f JOIN alumnos a ON a.id=f.alumno_id
        WHERE f.id = ? AND a.tutor_id = ? AND f.eliminado_en IS NULL`, [Number(req.params.id), req.session.tutor.id]);
    }
    if (!file || !storedFilePattern.test(file.nombre_almacenado)) {
      await audit(pool, req.session.tutor.usuarioId, 'acceso_denegado', req.ip);
      return res.status(404).json({ error: 'No encontrado' });
    }
    const target = path.resolve(config.uploadDir, file.nombre_almacenado);
    if (path.dirname(target) !== path.resolve(config.uploadDir)) return res.status(404).json({ error: 'No encontrado' });
    res.download(target, file.nombre_original, { headers: { 'Content-Type': file.mime, 'Cache-Control': 'no-store' } }, error => {
      if (!error) return;
      if (res.headersSent) return res.destroy();
      if (error.code === 'ENOENT') return res.status(404).json({ error: 'No encontrado' });
      next(error);
    });
  });
  return router;
}

export function fichasPages(pool, config) {
  const router = Router();
  async function formPage(req, res) {
    const alumnos = await listAlumnos(pool, req.session.tutor.id);
    const selected = req.alumno?.id || '';
    res.send(renderShell({ title: 'Cargar ficha', tutorName: req.session.tutor.nombre, active: '/alumnos', scripts: ['/js/fichas.js'],
      body: `<section class="card form-card"><p class="eyebrow">Expediente del alumno</p><h1>Cargar ficha de identificación</h1><p class="muted small">Adjunta la ficha previamente requisitada para mantenerla disponible en el expediente.</p>
        <p id="page-error" class="alert" role="alert" hidden></p><form id="ficha-form" novalidate data-max-bytes="${config.maxUploadBytes}">
        <div class="field"><label for="alumno">Alumno</label><select id="alumno" name="alumno" required aria-describedby="alumno-error"><option value="">Selecciona un alumno</option>${alumnos.map(a => `<option value="${a.id}"${a.id === selected ? ' selected' : ''}>${escapeHtml(a.nombre_completo)} · ${escapeHtml(a.numero_control)}</option>`).join('')}</select><p id="alumno-error" class="field-error" hidden></p></div>
        <section class="upload-zone" aria-label="Adjuntar ficha"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/></svg><h2>Ficha de identificación</h2><p class="muted small">Arrastra tu archivo aquí o selecciónalo desde tu equipo.</p><input class="sr-only file-input" type="file" id="archivo" name="archivo" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" aria-describedby="archivo-error archivo-ayuda" required><label class="button secondary" for="archivo">Seleccionar archivo</label><p id="archivo-nombre" class="small file-name" role="status">Archivo seleccionado: Ninguno</p><p id="archivo-ayuda" class="muted small">PDF, Word o imagen · Máximo ${config.maxUploadBytes / 1024 / 1024} MB</p><p id="archivo-error" class="field-error" hidden></p></section>
        <div class="field checkbox-field"><label for="requisitada"><input id="requisitada" name="requisitada" type="checkbox" value="1" required aria-describedby="requisitada-error">Ficha previamente requisitada</label><p id="requisitada-error" class="field-error" hidden></p></div>
        <div class="actions"><a class="button secondary" href="${selected ? '/alumnos/' + selected : '/alumnos'}">Cancelar</a><button class="button" type="submit">Guardar ficha</button></div></form></section>`,
    }));
  }
  router.get('/fichas/nueva', requiresTutor, formPage);
  router.get('/alumnos/:id/ficha', requiresTutor, ownsAlumno(pool), formPage);
  return router;
}
