#!/usr/bin/env node
// Puerta de calidad de Tutolify. Uso: npm run gate -- HU-03 [--sin-ventana]
// NO modificar para saltarse verificaciones (ver AGENTS.md, regla 4).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_DIR = path.resolve(RAIZ, process.env.APP_DIR || '../Tutolify');
const HUS = ['HU-00', 'HU-01', 'HU-02', 'HU-03', 'HU-04', 'HU-05', 'HU-06', 'HU-07', 'HU-08', 'HU-09', 'HU-10'];
const ESTADO = path.join(RAIZ, '.gate', 'estado.json');
const sinVentana = process.argv.includes('--sin-ventana');

const rojo = (t) => `\x1b[31m${t}\x1b[0m`;
const verde = (t) => `\x1b[32m${t}\x1b[0m`;
const gris = (t) => `\x1b[90m${t}\x1b[0m`;

function falla(msg) {
  console.error(rojo(`\n✖ GATE NO APROBADO: ${msg}`));
  console.error(rojo('  No avances a la siguiente HU. Corrige y vuelve a ejecutar el gate.\n'));
  process.exit(1);
}
function paso(msg) { console.log(`\n▶ ${msg}`); }
function ok(msg) { console.log(verde(`  ✔ ${msg}`)); }

const hu = (process.argv[2] || '').toUpperCase();
if (!HUS.includes(hu)) {
  console.error(`Uso: npm run gate -- <${HUS.join('|')}> [--sin-ventana]`);
  process.exit(2);
}
const idx = HUS.indexOf(hu);
const nn = hu.slice(3);

const leerEstado = () => (fs.existsSync(ESTADO) ? JSON.parse(fs.readFileSync(ESTADO, 'utf8')) : {});
const estado = leerEstado();

// 1. HU previa aprobada
paso('1/8 HU previa aprobada');
if (idx > 0) {
  const prev = HUS[idx - 1];
  if (estado[prev]?.estado !== 'APROBADA') falla(`${prev} no está APROBADA. Termina y aprueba ${prev} primero.`);
  ok(`${prev} aprobada (${estado[prev].fecha})`);
} else ok('HU-00 no tiene previa');

// 2. Sin preguntas abiertas
paso('2/8 Preguntas pendientes');
const pregPath = path.join(RAIZ, 'PREGUNTAS.md');
if (fs.existsSync(pregPath)) {
  const texto = fs.readFileSync(pregPath, 'utf8');
  const m = texto.match(/## Preguntas abiertas([\s\S]*?)(?=\n## |$)/i);
  const abiertas = (m ? m[1] : '').split('\n').filter((l) => /^\s*- \[ \]/.test(l));
  if (abiertas.length) falla(`Hay ${abiertas.length} pregunta(s) abierta(s) en PREGUNTAS.md. El usuario debe responderlas primero.`);
}
ok('Sin preguntas abiertas');

// 3. Existen pruebas api y e2e
paso('3/8 Existen pruebas de la HU');
const listar = (dir, re) => {
  const d = path.join(RAIZ, dir);
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => re.test(f)).sort() : [];
};
const archivosHasta = (dir, ext, hasta) => {
  const res = [];
  for (let i = 0; i <= hasta; i++) {
    const n2 = String(i).padStart(2, '0');
    for (const f of listar(dir, new RegExp(`^hu${n2}-.*\\.${ext}$`))) res.push(`${dir}/${f}`); // siempre con / (Playwright las usa como patrón; en Windows \\ rompe)
  }
  return res;
};
const apiHU = listar('tests/api', new RegExp(`^hu${nn}-.*\\.test\\.mjs$`));
const e2eHU = listar('tests/e2e', new RegExp(`^hu${nn}-.*\\.spec\\.mjs$`));
if (!apiHU.length) falla(`No hay pruebas API: tests/api/hu${nn}-*.test.mjs`);
if (!e2eHU.length) falla(`No hay pruebas e2e: tests/e2e/hu${nn}-*.spec.mjs`);
// Cada ID de prueba de docs/02 debe aparecer en las pruebas
const doc02 = fs.readFileSync(path.join(RAIZ, 'docs', '02-historias-usuario.md'), 'utf8').replace(/\r\n/g, '\n'); // tolera finales de línea de Windows
const seccion = doc02.split(/\n---\n/).find((s) => new RegExp(`^\\s*## ${hu} `, 'm').test(s)) || '';
const ids = [...new Set([...seccion.matchAll(/T-HU\d\d-\d\d/g)].map((x) => x[0]))];
const codigoPruebas = [...apiHU.map((f) => path.join('tests/api', f)), ...e2eHU.map((f) => path.join('tests/e2e', f))]
  .map((f) => fs.readFileSync(path.join(RAIZ, f), 'utf8')).join('\n');
const faltan = ids.filter((id) => !codigoPruebas.includes(id));
if (faltan.length) falla(`Faltan pruebas para: ${faltan.join(', ')} (el ID debe aparecer en el nombre de la prueba).`);
ok(`${apiHU.length} archivo(s) API, ${e2eHU.length} e2e; ${ids.length} IDs cubiertos`);

// helper de ejecución
function correr(titulo, cmd, args, env = {}) {
  console.log(gris(`  $ ${cmd} ${args.join(' ')}`));
  const r = spawnSync(cmd, args, { cwd: RAIZ, stdio: 'inherit', shell: true, env: { ...process.env, APP_DIR, NODE_ENV: 'test', ...env } });
  if (r.status !== 0) falla(`${titulo} falló (código ${r.status}).`);
  ok(titulo);
}

// 4. Escaneo de seguridad
paso('4/8 Escaneo de seguridad');
correr('Escaneo de seguridad', 'node', ['scripts/security-scan.mjs']);

// 5. Regresión API
paso('5/8 Pruebas API (HU-00…' + hu + ')');
const api = archivosHasta('tests/api', 'test\\.mjs', idx);
correr('Pruebas API', 'node', ['--test', '--test-concurrency=1', ...api.map((f) => `"${f}"`)]);

// 6. Regresión e2e (sin ventana) de HU previas
paso('6/8 Regresión e2e de HU previas (sin ventana)');
if (idx > 0) {
  const prevE2E = archivosHasta('tests/e2e', 'spec\\.mjs', idx - 1);
  if (prevE2E.length) correr('Regresión e2e', 'npx', ['playwright', 'test', ...prevE2E.map((f) => `"${f}"`)]);
  else ok('No hay e2e previas');
} else ok('No aplica');

// 7. e2e de la HU actual, visible
paso(`7/8 Pruebas e2e de ${hu} ${sinVentana ? '(sin ventana: solo depuración)' : '(Chrome visible)'}`);
const argsE2E = ['playwright', 'test', ...e2eHU.map((f) => `"tests/e2e/${f}"`)];
if (!sinVentana) argsE2E.push('--headed');
correr(`e2e ${hu}`, 'npx', argsE2E);

// 8. Autoevaluación
paso('8/8 Autoevaluación y evidencias');
const evid = path.join(RAIZ, 'evidencias', `${hu}.md`);
if (!fs.existsSync(evid)) falla(`Falta evidencias/${hu}.md (plantilla en docs/07-autoevaluacion.md).`);
const t = fs.readFileSync(evid, 'utf8');
const sinMarcar = t.split('\n').filter((l) => /^\s*- \[ \]/.test(l));
const marcadas = t.split('\n').filter((l) => /^\s*- \[[xX]\]/.test(l));
if (sinMarcar.length) falla(`evidencias/${hu}.md tiene ${sinMarcar.length} casilla(s) sin marcar. Verifícalas y márcalas, o corrige lo que falte.`);
if (marcadas.length < 5) falla(`evidencias/${hu}.md tiene solo ${marcadas.length} casillas marcadas (mínimo 5).`);
if (!/## 5\. Autocr[ií]tica/i.test(t)) falla(`evidencias/${hu}.md no tiene la sección "5. Autocrítica".`);
const carpetaCap = path.join(RAIZ, 'evidencias', hu);
const capturas = fs.existsSync(carpetaCap) ? fs.readdirSync(carpetaCap).filter((f) => /\.png$/i.test(f)) : [];
if (!capturas.length) falla(`No hay capturas en evidencias/${hu}/ (.png).`);
ok(`${marcadas.length} casillas marcadas, ${capturas.length} captura(s)`);

// Aprobada
const nuevo = leerEstado();
nuevo[hu] = { estado: 'APROBADA', fecha: new Date().toISOString() };
fs.mkdirSync(path.dirname(ESTADO), { recursive: true });
fs.writeFileSync(ESTADO, JSON.stringify(nuevo, null, 2));
console.log(verde(`\n✔✔ ${hu} APROBADA. Actualiza PROGRESS.md y continúa con ${HUS[idx + 1] || '— (proyecto completo)'}.\n`));
