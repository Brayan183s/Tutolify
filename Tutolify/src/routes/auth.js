import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { csrfToken, checkCsrf, requiresTutor } from '../middleware/security.js';
import { authenticate, audit } from '../services/auth.js';

export function authRouter(pool, config) {
  const router = Router();
  router.get('/csrf', (req, res) => res.json({ token: csrfToken(req) }));
  router.post('/login', rateLimit({
    windowMs: config.loginRateWindowMs, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Demasiados intentos. Intenta de nuevo más tarde.' },
  }), checkCsrf, async (req, res) => {
    const { usuario, contrasena } = req.body || {};
    const campos = {};
    if (typeof usuario !== 'string' || !usuario.trim() || usuario.length > 128) campos.usuario = 'Ingresa tu usuario (máximo 128 caracteres).';
    if (typeof contrasena !== 'string' || !contrasena.trim() || contrasena.length > 128) campos.contrasena = 'Ingresa tu contraseña (máximo 128 caracteres).';
    if (Object.keys(campos).length) return res.status(400).json({ error: 'Revisa los campos indicados', campos });
    const result = await authenticate(pool, config, usuario, contrasena, req.ip);
    if (result.error) return res.status(result.status).json({ error: result.error });
    await new Promise((resolve, reject) => req.session.regenerate(error => error ? reject(error) : resolve()));
    req.session.tutor = result.tutor;
    req.session.rol = 'tutor';
    req.session.lastActive = Date.now();
    csrfToken(req);
    await new Promise((resolve, reject) => req.session.save(error => error ? reject(error) : resolve()));
    res.json({ nombre: result.tutor.nombre });
  });
  router.get('/yo', requiresTutor, (req, res) => res.json({ nombre: req.session.tutor.nombre }));
  router.post('/logout', requiresTutor, checkCsrf, async (req, res) => {
    await audit(pool, req.session.tutor.usuarioId, 'logout', req.ip);
    await new Promise((resolve, reject) => req.session.destroy(error => error ? reject(error) : resolve()));
    res.clearCookie('tutolify.sid', { httpOnly: true, sameSite: 'strict', path: '/' });
    res.status(204).end();
  });
  return router;
}
