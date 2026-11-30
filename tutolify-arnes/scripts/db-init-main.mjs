// Inicialización única: se niega a tocar una base que ya contenga tablas.
import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { loadConfig, ROOT } from '../src/config.js';
import seed from '../db/seed.mjs';

const config = loadConfig({ ...process.env, NODE_ENV: 'development' });
const conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
try {
  const [tables] = await conn.execute('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
  if (tables.length) throw new Error('La base principal ya contiene tablas. No se modificó ningún dato.');
  await conn.query(await fs.readFile(path.join(ROOT, 'db', 'schema.sql'), 'utf8'));
  await seed(conn);
  console.log('Base principal inicializada con datos ficticios. No se ejecutó un reinicio.');
} finally { await conn.end(); }
