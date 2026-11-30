import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import session from 'express-session';
import mysqlSession from 'express-mysql-session';
import path from 'node:path';
import { loadConfig, ROOT } from './config.js';
import { createPool } from './db/pool.js';
import { noStore } from './middleware/security.js';
import { authRouter } from './routes/auth.js';
import { alumnosApi, alumnosPages } from './routes/alumnos.js';
import { fichasApi, fichasPages } from './routes/fichas.js';
import { editarApi, editarPages } from './routes/editar-alumno.js';
import { tutoriasApi, tutoriasPages } from './routes/tutorias.js';
import { historialApi, historialPages } from './routes/historial.js';
import { canalizacionesApi,canalizacionesPages } from './routes/canalizaciones.js';
import { expedientesApi,expedientesPages } from './routes/expedientes.js';

export async function createApp({ config = loadConfig() } = {}) {
  const pool = createPool(config);
  try { await pool.execute('SELECT 1 AS disponible'); }
  catch { await pool.end(); throw new Error('No se pudo conectar a la base de datos configurada.'); }
  const MySQLStore = mysqlSession(session);
  const store = new MySQLStore({
    createDatabaseTable: false, endConnectionOnClose: false,
    schema: { tableName: 'sesiones' }, expiration: config.idleMs,
  }, pool);
  await store.onReady();
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"],
        fontSrc: ["'self'"], imgSrc: ["'self'"], connectSrc: ["'self'"],
        objectSrc: ["'none'"], baseUri: ["'none'"], frameAncestors: ["'none'"],
        formAction: ["'self'"], upgradeInsecureRequests: null,
      },
    }, referrerPolicy: { policy: 'no-referrer' },
    strictTransportSecurity: false,
  }));
  for (const folder of ['css', 'js', 'img', 'fonts']) {
    app.use(`/${folder}`, express.static(path.join(ROOT, 'public', folder), {
      dotfiles: 'deny', index: false, redirect: false, fallthrough: true,
    }));
  }
  app.use(noStore);
  app.use(session({
    name: 'tutolify.sid', secret: config.sessionSecret, store,
    resave: false, saveUninitialized: false, rolling: true,
    cookie: { httpOnly: true, sameSite: 'strict', secure: false, maxAge: config.idleMs },
  }));
  app.use((req, _res, next) => {
    if (req.session.tutor && Date.now() - req.session.lastActive >= config.idleMs) {
      return req.session.regenerate(next);
    }
    if (req.session.tutor) req.session.lastActive = Date.now();
    next();
  });
  app.use(express.json({ limit: '100kb', strict: true }));
  app.use('/api', rateLimit({
    windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' },
  }));
  app.use('/api', authRouter(pool, config));
  app.use('/api', fichasApi(pool, config));
  app.use('/api', editarApi(pool));
  app.use('/api', tutoriasApi(pool));
  app.use('/api', historialApi(pool));
  app.use('/api', canalizacionesApi(pool));
  app.use('/api', expedientesApi(pool));
  app.use('/api', alumnosApi(pool));
  app.get('/', (_req, res) => res.redirect('/login'));
  app.get('/login', (req, res) => req.session.tutor ? res.redirect('/inicio') : res.sendFile(path.join(ROOT, 'src', 'views', 'login.html')));
  app.use(fichasPages(pool, config));
  app.use(editarPages(pool));
  app.use(tutoriasPages(pool));
  app.use(historialPages(pool));
  app.use(canalizacionesPages(pool));
  app.use(expedientesPages(pool));
  app.use(alumnosPages(pool));
  app.use((_req, res) => res.status(404).json({ error: 'No encontrado' }));
  app.use((error, _req, res, _next) => {
    const status = error.type === 'entity.too.large' ? 413 : error.type === 'entity.parse.failed' || error instanceof URIError ? 400 : 500;
    if (status === 500) console.error('Error interno de aplicación:', error.code || error.name || 'Error');
    res.status(status).json({ error: status === 413 ? 'La solicitud es demasiado grande' : status === 400 ? 'La solicitud no es válida' : 'Ocurrió un error. Intenta de nuevo más tarde.' });
  });
  app.locals.pool = pool;
  app.locals.config = config;
  app.locals.close = async () => { await store.close(); await pool.end(); };
  return app;
}
