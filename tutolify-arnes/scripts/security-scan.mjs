#!/usr/bin/env node
// Escaneo estático básico de seguridad. NO modificar para silenciar hallazgos (AGENTS.md, regla 4).
// Excepción puntual y justificada para innerHTML: agregar en la MISMA línea el comentario  // seguro-escapado: <motivo>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ARNES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ = path.resolve(ARNES, process.env.APP_DIR || '../Tutolify');
const CARPETAS = ['src', 'public', 'db'];
const EXT = /\.(js|mjs|cjs|html)$/i;
const IGNORAR = /(node_modules|[\\/]fonts[\\/]|\.min\.js$)/i;

const reglas = [
  { id: 'SQL-INTERPOLADO', re: /\.(query|execute)\s*\(\s*`[^`]*\$\{/, msg: 'SQL con ${} interpolado. Usa parámetros (?).' },
  { id: 'SQL-CONCATENADO', re: /\.(query|execute)\s*\(\s*(['"])[^'"]*\2\s*\+/, msg: 'SQL concatenado con +. Usa parámetros (?).' },
  { id: 'SELECT-ASTERISCO', re: /select\s+\*\s+from/i, msg: 'SELECT * prohibido: lista columnas explícitas.', soloSrc: true },
  { id: 'INNERHTML', re: /\.(innerHTML|outerHTML)\s*\+?=/, msg: 'innerHTML/outerHTML con asignación. Usa textContent.', permiteComentario: true },
  { id: 'DOC-WRITE', re: /document\.write\s*\(/, msg: 'document.write prohibido.' },
  { id: 'EVAL', re: /\b(eval\s*\(|new\s+Function\s*\()/, msg: 'eval/new Function prohibido.' },
  { id: 'SECRETO-INCRUSTADO', re: /(password|passwd|secret|api[_-]?key|encryption[_-]?key|hmac[_-]?key)\s*[:=]\s*['"][^'"\s]{8,}['"]/i, msg: 'Posible secreto incrustado en el código. Usa .env.', excluirDb: true },
  { id: 'CORS-ABIERTO', re: /origin\s*:\s*['"]\*['"]/, msg: 'CORS abierto a cualquier origen.' },
];

function* archivos(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (IGNORAR.test(p)) continue;
    if (e.isDirectory()) yield* archivos(p);
    else if (EXT.test(e.name)) yield p;
  }
}

let hallazgos = 0;
let revisados = 0;
for (const c of CARPETAS) {
  for (const f of archivos(path.join(RAIZ, c))) {
    revisados++;
    const rel = path.relative(RAIZ, f).replace(/\\/g, '/');
    const lineas = fs.readFileSync(f, 'utf8').split('\n');
    lineas.forEach((l, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
      for (const r of reglas) {
        if (r.soloSrc && !rel.startsWith('src/') && !rel.startsWith('db/')) continue;
        if (r.excluirDb && rel.startsWith('db/')) continue;
        if (r.re.test(l)) {
          if (r.permiteComentario && /\/\/\s*seguro-escapado:\s*\S+/.test(l)) continue;
          hallazgos++;
          console.error(`  ✖ [${r.id}] ${rel}:${i + 1}  ${r.msg}\n      ${l.trim().slice(0, 140)}`);
        }
      }
    });
  }
}

// .env no debe estar en carpetas públicas ni versionado por error
for (const p of ['public/.env', 'src/.env']) {
  if (fs.existsSync(path.join(RAIZ, p))) { hallazgos++; console.error(`  ✖ [ENV-EXPUESTO] ${p} no debe existir.`); }
}
const gi = path.join(RAIZ, '.gitignore');
if (!fs.existsSync(gi) || !/^\.env\s*$/m.test(fs.readFileSync(gi, 'utf8'))) {
  hallazgos++; console.error('  ✖ [GITIGNORE] .gitignore debe incluir .env');
}

if (hallazgos) {
  console.error(`\nEscaneo de seguridad: ${hallazgos} hallazgo(s) en ${revisados} archivo(s).`);
  process.exit(1);
}
console.log(`Escaneo de seguridad limpio (${revisados} archivo(s) revisados).`);
