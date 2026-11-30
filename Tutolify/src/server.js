import { createApp } from './app.js';

try {
  const app = await createApp();
  const server = app.listen(app.locals.config.port, '127.0.0.1', () => {
    console.log(`Tutolify disponible en http://127.0.0.1:${app.locals.config.port}`);
  });
  const close = () => server.close(async () => { await app.locals.close(); process.exit(0); });
  process.on('SIGINT', close);
  process.on('SIGTERM', close);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
