#!/usr/bin/env node
// Recrea el esquema y repuebla datos de prueba.
//   node scripts/db-reset.mjs            -> base de PRUEBAS (DB_NAME_TEST, debe terminar en _test)
//   node scripts/db-reset.mjs --main --confirmar -> base PRINCIPAL (DB_NAME). Destruye datos. Solo si el usuario lo pide.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ARNES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ = path.resolve(ARNES, process.env.APP_DIR || '../Tutolify');
const args = process.argv.slice(2);
const principal = args.includes('--main');

const { default: dotenv } = await import('dotenv');
dotenv.config({ path: path.join(RAIZ, '.env') });
const mysql = await import('mysql2/promise');

const nombreBD = principal ? process.env.DB_NAME : process.env.DB_NAME_TEST;
if (!nombreBD) { console.error('Falta DB_NAME / DB_NAME_TEST en .env'); process.exit(1); }
if (!principal && !/_test$/.test(nombreBD)) {
  console.error(`Seguridad: la BD de pruebas debe terminar en "_test" (es "${nombreBD}").`); process.exit(1);
}
if (principal && !args.includes('--confirmar')) {
  console.error('Para tocar la BD principal agrega --confirmar (y solo si el usuario lo pidió).'); process.exit(1);
}
if (principal && /_test$/.test(nombreBD)) {
  console.error('DB_NAME apunta a una base _test; revisa tu .env.'); process.exit(1);
}

const schema = path.join(RAIZ, 'db', 'schema.sql');
if (!fs.existsSync(schema)) { console.error('Falta db/schema.sql'); process.exit(1); }
const sql = fs.readFileSync(schema, 'utf8');
if (/\b(create\s+database|use\s+\w+\s*;)/i.test(sql)) {
  console.error('db/schema.sql no debe contener CREATE DATABASE ni USE.'); process.exit(1);
}

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: nombreBD,
  multipleStatements: true,
  charset: 'utf8mb4',
});
try {
  console.log(`Recreando esquema en "${nombreBD}"…`);
  await conn.query(sql);
  const seedPath = path.join(RAIZ, 'db', 'seed.mjs');
  if (fs.existsSync(seedPath)) {
    console.log('Cargando datos de prueba…');
    const { default: seed } = await import(pathToFileURL(seedPath).href);
    await seed(conn);
  } else console.warn('No hay db/seed.mjs; solo se creó el esquema.');
  console.log('Listo.');
} finally {
  await conn.end();
}
