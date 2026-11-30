import { randomBytes, timingSafeEqual } from 'node:crypto';

export function noStore(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

export function requiresTutor(req, res, next) {
  if (!req.session.tutor || req.session.rol !== 'tutor') {
    if (req.originalUrl.startsWith('/api/')) return res.status(401).json({ error: 'Inicia sesión para continuar' });
    return res.redirect('/login');
  }
  next();
}

export function csrfToken(req) {
  req.session.csrfToken ||= randomBytes(32).toString('hex');
  return req.session.csrfToken;
}

export function checkCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const expected = Buffer.from(req.session.csrfToken || '');
  const supplied = Buffer.from(req.get('X-CSRF-Token') || '');
  if (!expected.length || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return res.status(403).json({ error: 'La solicitud no es válida. Actualiza la página e inténtalo de nuevo.' });
  }
  next();
}
