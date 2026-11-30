// Solo inicializa bases sin tablas: nunca reinicia una instalación.
import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { loadConfig, ROOT } from '../src/config.js';
import seed from './seed.mjs';
const config = loadConfig({ ...process.env, NODE_ENV: 'development' });
const conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
try {
  const [tables] = await conn.execute('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
  if (tables.length) throw new Error('La base ya contiene tablas. No se modificó ningún dato. Usa una base nueva y vacía.');
  const sql = await fs.readFile(path.join(ROOT, 'db', 'schema.sql'), 'utf8');
  if (/\b(create\s+database|use\s+\w+\s*;)/i.test(sql)) throw new Error('El esquema no debe cambiar la base seleccionada.');
  await conn.query(sql);
  await seed(conn);
  console.log('Base vacía inicializada con datos ficticios para uso local.');
} finally { await conn.end(); }
