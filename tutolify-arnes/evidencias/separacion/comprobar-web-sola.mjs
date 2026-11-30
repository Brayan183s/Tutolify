import { APP_DIR } from '../../tests/helpers/app-path.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';
import assert from 'node:assert/strict';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
const workspace = path.resolve('..');
const app = APP_DIR;
const evidence = path.resolve('evidencias/separacion');
const temp = await fs.mkdtemp(path.join(workspace, 'tmp-web-sola-'));
assert.equal(path.dirname(temp), workspace);
assert.ok(path.basename(temp).startsWith('tmp-web-sola-'));
const npm = 'C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js';
const env = { ...process.env, NODE_ENV: 'development' };
for (const key of Object.keys(env)) if (/^(DB_|ENCRYPTION_KEY$|HMAC_KEY$|SESSION_SECRET$)/.test(key)) delete env[key];
let logs = '', child;
const report = { base: 'tutolify_test', basePrincipalNoAccedida: true, carpetaSinEnvOriginal: true };
function runNpm(args) {
  const result = spawnSync(process.execPath, [npm, ...args], { cwd: temp, env, encoding: 'utf8', windowsHide: true });
  logs += '$ npm ' + args.join(' ') + '\n' + result.stdout + result.stderr;
  return result;
}
try {
  await fs.cp(app, temp, { recursive: true, filter: source => !['.env', 'node_modules', 'storage', 'test-results'].includes(path.basename(source)) });
  await assert.rejects(fs.access(path.join(temp, '.env')));
  assert.equal(runNpm(['install', '--offline', '--no-audit', '--no-fund', '--cache', path.join(workspace, '.npm-cache')]).status, 0);
  const local = dotenv.parse(await fs.readFile(path.join(app, '.env')));
  const settings = dotenv.parse(await fs.readFile(path.join(temp, '.env.example')));
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD']) settings[key] = local[key];
  settings.NODE_ENV = 'development'; settings.DB_NAME = 'tutolify_test';
  const reservation = createServer();
  await new Promise(resolve => reservation.listen(0, '127.0.0.1', resolve));
  settings.PORT = String(reservation.address().port);
  await new Promise(resolve => reservation.close(resolve));
  await fs.writeFile(path.join(temp, '.env'), Object.entries(settings).map(([k,v]) => k+'='+(v === '' ? '' : JSON.stringify(v))).join('\n')+'\n');
  assert.equal(runNpm(['run', 'keys']).status, 0);
  const generated = dotenv.parse(await fs.readFile(path.join(temp, '.env')));
  assert.equal(Buffer.from(generated.ENCRYPTION_KEY, 'base64').length, 32);
  assert.equal(Buffer.from(generated.HMAC_KEY, 'base64').length, 32);
  assert.notEqual(generated.ENCRYPTION_KEY, generated.HMAC_KEY);
  const firstKeys = await fs.readFile(path.join(temp, '.env'));
  assert.equal(runNpm(['run', 'keys']).status, 0);
  assert.deepEqual(await fs.readFile(path.join(temp, '.env')), firstKeys);
  report.clavesNuevasValidasYConservadas = true;
  const conn = await mysql.createConnection({ host:settings.DB_HOST, port:Number(settings.DB_PORT), user:settings.DB_USER, password:settings.DB_PASSWORD, database:'tutolify_test', multipleStatements:true });
  try {
    const [[selected]] = await conn.execute('SELECT DATABASE() AS nombre');
    assert.equal(selected.nombre, 'tutolify_test');
    const [tables] = await conn.execute('SELECT TABLE_NAME AS nombre FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
    const allowed = ['roles','usuarios','tutores','carreras','alumnos','fichas_identificacion','tutorias','areas_apoyo','canalizaciones','bitacora_seguridad','sesiones'];
    assert.deepEqual(tables.map(t=>t.nombre).sort(), allowed.slice().sort());
    const counts = async () => {
      const result = {};
      for (const name of allowed) { const [[row]] = await conn.query('SELECT COUNT(1) AS cantidad FROM `'+name+'`'); result[name] = row.cantidad; }
      return result;
    };
    const before = await counts();
    const refused = runNpm(['run','db:init']);
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /La base ya contiene tablas/);
    assert.deepEqual(await counts(), before);
    report.dbInitRechazaBaseConTablasSinCambios = true;
    // Exclusivamente las once tablas de tutolify_test, recreables por el gate.
    await conn.query('SET FOREIGN_KEY_CHECKS=0');
    for (const name of allowed) await conn.query('DROP TABLE `'+name+'`');
    await conn.query('SET FOREIGN_KEY_CHECKS=1');
    assert.equal(runNpm(['run','db:init']).status, 0);
    const [[rows]] = await conn.execute('SELECT (SELECT COUNT(id) FROM tutores) AS tutores, (SELECT COUNT(id) FROM alumnos) AS alumnos');
    assert.deepEqual(rows, {tutores:3,alumnos:24}); report.seed = rows;
  } finally { await conn.end(); }
  child = spawn(process.execPath, [npm,'run','dev'], {cwd:temp,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  child.stdout.on('data', data => { logs += data.toString(); });
  child.stderr.on('data', data => { logs += data.toString(); });
  const url = 'http://127.0.0.1:'+settings.PORT;
  let response;
  for (let i=0;i<100;i++) { try { response = await fetch(url+'/login'); if(response.status===200) break; } catch {} await pause(200); }
  assert.equal(response?.status,200);report.loginPaginaHTTP=200;
  const csrfResponse = await fetch(url+'/api/csrf');
  const { token } = await csrfResponse.json();
  const cookie = csrfResponse.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
  const sampleSeed = await fs.readFile(path.join(app, 'db', 'seed.mjs'), 'utf8');
  const sample = sampleSeed.match(/\bconst tutors = (\[[\s\S]*?\n\]);/);
  assert.ok(sample, 'El seed debe declarar las cuentas ficticias de prueba.');
  const row = JSON.parse(sample[1]).find(entry => entry[0] === 'tutor.garcia');
  assert.ok(row, 'La cuenta ficticia debe existir en el seed.');
  const login = await fetch(url+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token,Cookie:cookie},body:JSON.stringify({usuario:row[0],contrasena:row[1]})});
  assert.equal(login.status,200);report.loginPruebaHTTP=200;
  const authenticatedCookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
  const home=await fetch(url+'/inicio',{redirect:'manual',headers:{Cookie:authenticatedCookie}});
  assert.equal(home.status,200);report.inicioAutenticadoHTTP=200;
  report.npmDevFunciona=true;
  for (const secret of [settings.DB_PASSWORD,generated.ENCRYPTION_KEY,generated.HMAC_KEY,generated.SESSION_SECRET]) assert.ok(!logs.includes(secret),'El log no debe incluir secretos');
} finally {
  if (child?.pid) spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
  assert.equal(path.dirname(path.resolve(temp)), workspace);
  await fs.rm(temp,{recursive:true,force:true});
  await assert.rejects(fs.access(temp));
  report.temporalesEliminados=true;
  await fs.writeFile(path.join(evidence,'web-sola.log'),logs);
  await fs.writeFile(path.join(evidence,'web-sola.json'),JSON.stringify(report,null,2));
}
console.log(JSON.stringify(report));
