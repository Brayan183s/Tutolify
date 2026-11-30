import { appFileURL } from '../helpers/app-path.mjs';
import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { resetTestDatabase, testCredentials } from '../helpers/api.mjs';
import { withTestDatabase } from '../helpers/browser.mjs';
import { pdf, snapshotFiles, cleanupCreatedFiles } from '../helpers/uploads.mjs';
import { wordXml, xmlText } from '../helpers/word.mjs';
const { hoyMexico } = await import(appFileURL('public/js/atencion-validacion.js'));
const { loadConfig } = await import(appFileURL('src/config.js'));

const output = 'evidencias/auditoria';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('T-AUD-01 recorrido continuo de tutor, SQL, descargas, teclado, aislamiento, bloqueo e inactividad', async ({ page, context, baseURL }) => {
  test.setTimeout(600_000);
  resetTestDatabase();
  const beforeFiles = await snapshotFiles();
  const report = { base: 'tutolify_test', pasos: [], capturas: [], teclado: [], errores: [], negativosEsperados: [], respuestasInspeccionadas: 0 };
  const config = loadConfig();
  const secrets = [config.db.password, config.sessionSecret, config.encryptionKey.toString('base64'), config.hmacKey.toString('base64')];
  const inspections = [];
  let keepAlive;
  const expectedHttp = (url, status) => url.pathname === '/api/login' && [401, 423].includes(status)
    || ['/alumnos/8', '/alumnos/8/editar'].includes(url.pathname) && status === 404;
  page.on('pageerror', error => report.errores.push(error.message));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const status = Number(message.text().match(/^Failed to load resource: the server responded with a status of (\d+)/)?.[1]);
    const location = message.location().url;
    if (location && expectedHttp(new URL(location), status)) {
      report.negativosEsperados.push({ consolaChromium: message.text(), ruta: new URL(location).pathname });
    } else report.errores.push('console: ' + message.text());
  });
  page.on('response', response => {
    if (response.status() >= 500) report.errores.push('HTTP ' + response.status() + ' ' + new URL(response.url()).pathname);
  });
  // Leer el cuerpo antes de entregarlo evita perderlo al navegar al siguiente paso.
  await page.route('**/*', async route => {
    if (!['document','fetch','xhr'].includes(route.request().resourceType())) return route.continue();
    const inspection = (async () => {
      const response=await route.fetch({maxRedirects:0});
      const body=await response.body();
      const type=response.headers()['content-type']||'';
      if(!/application\/json|text\/html/.test(type))return route.fulfill({response,body});
      const text=body.toString('utf8');
      for (const secret of secrets) expect(text.includes(secret),'respuesta sin secretos').toBe(false);
      expect(text).not.toMatch(/storage[\\/]|ER_PARSE_ERROR|sqlMessage|"stack"/);
      if ((response.headers()['content-type'] || '').includes('json')) {
        const inspect = value => {
          if (!value || typeof value !== 'object') return;
          for (const [key, child] of Object.entries(value)) {
            expect(['password','password_hash','usuario_cifrado','usuario_hash','tutor_id']).not.toContain(key);
            inspect(child);
          }
        };
        inspect(JSON.parse(text));
      }
      report.respuestasInspeccionadas++;
      await route.fulfill({response,body});
    })().catch(async error=>{report.errores.push('inspector: '+error.message);await route.abort();});
    inspections.push(inspection);
    await inspection;
  });
  const sql = async (query, values = []) => withTestDatabase(async db => {
    const [rows] = await db.execute(query, values);
    return rows;
  });
  const step = (numero, detalle, datos = {}) => report.pasos.push({ numero, detalle, ...datos });
  async function capture(name) {
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(async () => { await document.fonts.ready; scrollTo(0, 0); });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' sin desborde a ' + width).toBe(true);
      const file = `${output}/${name}-${width}.png`;
      await page.screenshot({ path: file, fullPage: true });
      report.capturas.push(file);
    }
  }
  async function keyboard(name) {
    const missingLabels = await page.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]),select,textarea')]
      .filter(el => !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')).map(el => el.id));
    expect(missingLabels, name + ' etiquetas').toEqual([]);
    const start = page.locator('.skip-link');
    if (await start.count()) await start.focus();
    else await page.getByLabel('Usuario', { exact: true }).focus();
    const required = await page.evaluate(() => [...document.querySelectorAll('a,button,input,select,textarea,summary')]
      .map((el,index)=>({el,index})).filter(({el})=>el.tabIndex>=0&&!el.disabled&&el.checkVisibility({visibilityProperty:true})).map(({index})=>index));
    const initial = await page.evaluate(() => [...document.querySelectorAll('a,button,input,select,textarea,summary')].indexOf(document.activeElement));
    const seen = new Set([initial]);
    for (let index = 0; index < 100 && required.some(key=>!seen.has(key)); index++) {
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        const style = getComputedStyle(el);
        const focusRule = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).find(rule => rule.selectorText?.split(',').some(selector=>selector.trim()===':focus-visible'));
        const reference=document.createElement('i');
        reference.style.cssText='position:absolute;left:-9999px;outline:2px solid #2d2d2d';
        document.body.append(reference);
        const referenceWidth=getComputedStyle(reference).outlineWidth;
        reference.remove();
        return { tag: el.tagName, key: [...document.querySelectorAll('a,button,input,select,textarea,summary')].indexOf(el), outline: style.outlineStyle, width: style.outlineWidth, declaredOutline:focusRule?.style.getPropertyValue('outline'), referenceWidth, dpr:devicePixelRatio, file: el.type === 'file' };
      });
      expect(focus.tag, name + ' foco presente').not.toBe('BODY');
      expect(focus.outline, name + ' foco visible').not.toBe('none');
      expect(focus.declaredOutline, name + ' anillo declarado de 2 px').toMatch(/^2px\s+solid\s+var\(--carbon\)$/);
      // En Chrome visible/Windows el CSSOM también calcula 1.6px para una referencia
      // inline de 2px (calibracion-foco.json), incluso con DPR emulado cercano a 1.
      expect(focus.width, name + ' anillo idéntico a referencia explícita de 2px').toBe(focus.referenceWidth);
      seen.add(focus.key);
      if (index === 0) report.teclado.push({ pantalla:name, muestraFoco:focus });
    }
    expect(required.filter(key=>!seen.has(key)), name+' todos los controles alcanzables por Tab').toEqual([]);
    await page.keyboard.press('Shift+Tab');
    report.teclado.push({ pantalla: name, controlesRecorridos: seen.size, etiquetas: 'correctas', foco: 'visible', tabInverso: true });
  }
  async function formLogin(username, password) {
    const credentials = await testCredentials(username);
    await page.getByLabel('Usuario', { exact: true }).fill(credentials.usuario);
    await page.getByLabel('Contraseña', { exact: true }).fill(password ?? credentials.contrasena);
    const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api/login');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    return response;
  }
  async function counters(tutor = 1) {
    const [expected] = await sql(`SELECT
      (SELECT COUNT(id) FROM alumnos WHERE tutor_id = ?) AS alumnos,
      (SELECT COUNT(id) FROM tutorias WHERE tutor_id = ? AND eliminado_en IS NULL) AS tutorias,
      (SELECT COUNT(id) FROM canalizaciones WHERE tutor_id = ? AND eliminado_en IS NULL) AS canalizaciones,
      (SELECT COUNT(DISTINCT f.alumno_id) FROM fichas_identificacion f JOIN alumnos a ON a.id=f.alumno_id WHERE a.tutor_id = ? AND f.eliminado_en IS NULL) AS expedientes`, [tutor,tutor,tutor,tutor]);
    await page.goto('/inicio');
    for (const [key, value] of Object.entries(expected)) await expect(page.locator(`[data-count=${key}]`)).toHaveText(String(value));
    return expected;
  }
  async function logout() {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole('navigation').getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  }
  async function dialogCheck(dialog, trigger, name) {
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancelar', exact: true })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: 'Eliminar', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Cancelar', exact: true })).toBeFocused();
    await capture(name);
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(dialog).not.toBeVisible();
  }
  try {
    await fs.mkdir(output, { recursive: true });
    await page.goto('/login');
    await keyboard('login');
    await capture('login');
    expect((await formLogin('tutor.garcia', 'Incorrecta9')).status()).toBe(401);
    await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos');
    await capture('login-error');
    expect((await formLogin('tutor.garcia')).status()).toBe(200);
    await expect(page).toHaveURL(/\/inicio$/);
    // El headed es deliberadamente lento: lecturas autenticadas mantienen activa la sesión
    // solo durante el recorrido; se detienen explícitamente para probar la inactividad real.
    keepAlive = setInterval(() => context.request.get(baseURL + '/api/yo').catch(error => report.errores.push(error.message)), 1000);
    const cookie = (await context.cookies()).find(c => c.name === 'tutolify.sid');
    expect(cookie.httpOnly).toBe(true); expect(cookie.sameSite).toBe('Strict');
    step(1, 'Login incorrecto/correcto, cookie segura y cuatro contadores SQL', { contadores: await counters() });
    await keyboard('inicio'); await capture('inicio');
    await page.locator('.profile-menu summary').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.profile-menu').getByRole('button', { name:'Cerrar sesión',exact:true })).toBeVisible();
    await page.keyboard.press('Enter');
    await page.setViewportSize({width:390,height:900});
    await page.locator('button[aria-controls="menu-lateral"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('navigation')).toBeVisible();
    await page.screenshot({path:output+'/menu-movil-390.png',fullPage:true});
    report.capturas.push(output+'/menu-movil-390.png');
    await page.keyboard.press('Escape');
    await expect(page.locator('button[aria-controls="menu-lateral"]')).toBeFocused();
    await page.setViewportSize({width:1280,height:900});

    await page.getByRole('link', { name: 'Consultar mis alumnos', exact: true }).click();
    await expect(page.locator('tbody tr')).toHaveCount(8);
    await keyboard('alumnos'); await capture('alumnos');
    await page.getByLabel('Buscar alumnos', { exact: true }).fill('20260008');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByLabel('Buscar alumnos', { exact: true }).fill('NoExisteAuditoria');
    await expect(page.getByText('No se encontraron alumnos', { exact: true })).toBeVisible();
    await capture('alumnos-vacio');
    await page.getByLabel('Buscar alumnos', { exact: true }).fill('20260008');
    await page.getByRole('link', { name: 'Ver expediente', exact: true }).click();
    await expect(page).toHaveURL(/\/alumnos\/8$/);
    step(2, 'Lista de ocho alumnos, búsqueda con/sin resultados y navegación al seleccionado');
    const [alumno] = await sql('SELECT a.nombre_completo,a.numero_control,a.correo,a.telefono,c.nombre AS carrera,a.semestre,a.grupo FROM alumnos a JOIN carreras c ON c.id=a.carrera_id WHERE a.id = ? AND a.tutor_id = ?', [8,1]);
    await expect(page.getByRole('region', { name: 'Información personal', exact: true }).locator('dd')).toHaveText([alumno.nombre_completo,alumno.numero_control,alumno.correo,alumno.telefono]);
    await expect(page.getByRole('region', { name: 'Información académica', exact: true }).locator('dd')).toHaveText([alumno.carrera,String(alumno.semestre),alumno.grupo]);
    for (const name of ['Editar información','Cargar ficha','Registrar tutoría','Ver historial','Canalizar alumno']) await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    await keyboard('expediente'); await capture('expediente-vacio');
    step(3, 'Siete datos cotejados con SQL y cinco acciones presentes');

    await page.getByRole('link', { name: 'Editar información', exact: true }).click();
    await keyboard('editar-alumno'); await capture('editar-alumno');
    await page.getByLabel('Teléfono', { exact: true }).fill('123');
    await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await expect(page.locator('#telefono-error')).toBeVisible();
    await expect(page.getByLabel('Teléfono', { exact: true })).toBeFocused();
    expect((await sql('SELECT telefono FROM alumnos WHERE id = ?', [8]))[0].telefono).toBe(alumno.telefono);
    await capture('editar-error');
    await page.getByLabel('Nombre completo', { exact: true }).fill('Emiliano Reyes Núñez Auditoría');
    await page.getByLabel('Teléfono', { exact: true }).fill('498 765 4321');
    await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await expect(page).toHaveURL(/\/alumnos\/8$/);
    await expect(page.getByRole('status')).toContainText('Información actualizada correctamente');
    expect((await sql('SELECT nombre_completo,telefono FROM alumnos WHERE id = ?', [8]))[0]).toEqual({ nombre_completo: 'Emiliano Reyes Núñez Auditoría', telefono: '4987654321' });
    step(4, 'Edición inválida sin escritura y válida persistida por SQL');

    await page.getByRole('link', { name: 'Cargar ficha', exact: true }).click();
    await keyboard('ficha'); await capture('ficha');
    await page.getByLabel('Seleccionar archivo', { exact: true }).setInputFiles({ name: 'ficha-auditoria.pdf', mimeType: 'application/pdf', buffer: pdf });
    await page.getByLabel('Ficha previamente requisitada', { exact: true }).check();
    await page.getByRole('button', { name: 'Guardar ficha', exact: true }).click();
    await expect(page).toHaveURL(/\/alumnos\/8$/);
    await expect(page.getByText('ficha-auditoria.pdf', { exact: true })).toBeVisible();
    const [ficha] = await sql('SELECT id,nombre_original,tamano_bytes FROM fichas_identificacion WHERE alumno_id = ? AND eliminado_en IS NULL', [8]);
    expect(ficha.nombre_original).toBe('ficha-auditoria.pdf'); expect(ficha.tamano_bytes).toBe(pdf.length);
    const [download] = await Promise.all([page.waitForEvent('download'),page.getByRole('link', { name: 'Descargar ficha', exact: true }).click()]);
    expect(hash(await fs.readFile(await download.path()))).toBe(hash(pdf));
    step(5, 'Ficha persistida, visible y descarga de contenido idéntico', { fichaId: ficha.id, sha256: hash(pdf) });

    await page.getByRole('link', { name: 'Ver historial', exact: true }).click();
    await expect(page.getByText('No hay tutorías registradas.', { exact: true })).toBeVisible();
    await capture('historial-vacio');
    await page.getByRole('link', { name: 'Nueva atención', exact: true }).click();
    await keyboard('registrar-tutoria'); await capture('registrar-tutoria');
    await page.getByLabel('Tipo de atención', { exact: true }).selectOption('atencion_individual');
    await page.getByLabel('Fecha de atención', { exact: true }).fill('2026-01-15');
    const notes = 'Acuerdos de auditoría ñ <script>window.__audit=1</script>';
    await page.getByLabel('Observaciones de la sesión', { exact: true }).fill(notes);
    await page.getByRole('button', { name: 'Guardar registro', exact: true }).click();
    await expect(page).toHaveURL(/\/alumnos\/8$/);
    const [tutoria] = await sql('SELECT id,alumno_id,tutor_id,tipo,fecha,observaciones,eliminado_en FROM tutorias WHERE alumno_id = ?', [8]);
    expect(tutoria).toMatchObject({ alumno_id:8,tutor_id:1,tipo:'atencion_individual',fecha:'2026-01-15',observaciones:notes,eliminado_en:null });
    await capture('expediente-con-registros');
    await page.getByRole('link', { name: 'Ver historial', exact: true }).click();
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText('15/01/2026');
    await expect(page.locator('tbody')).toContainText(notes);
    await keyboard('historial'); await capture('historial');
    await page.getByRole('navigation').getByRole('link', {name:'Tutorías',exact:true}).click();
    await expect(page.locator('tbody tr')).toHaveCount(7);
    await capture('tutorias-general');
    await page.getByLabel('Alumno',{exact:true}).selectOption('8');
    await expect(page).toHaveURL(/alumno_id=8/);
    await page.getByRole('link', { name: 'Volver al expediente', exact: true }).click();
    const tutorCard = () => page.locator(`[data-tutoria="${tutoria.id}"]`);
    await tutorCard().getByRole('link', { name: 'Editar', exact: true }).click();
    await keyboard('editar-tutoria'); await capture('editar-tutoria');
    await page.getByLabel('Observaciones de la sesión', { exact: true }).fill(notes + ' editado');
    await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await expect(tutorCard()).toContainText(notes + ' editado');
    expect((await sql('SELECT observaciones FROM tutorias WHERE id = ?', [tutoria.id]))[0].observaciones).toBe(notes + ' editado');
    const tutorDialog = page.getByRole('dialog', { name: 'Eliminar tutoría', exact: true });
    await dialogCheck(tutorDialog, tutorCard().getByRole('button', { name: 'Eliminar', exact: true }), 'dialogo-tutoria');
    expect((await sql('SELECT eliminado_en FROM tutorias WHERE id = ?', [tutoria.id]))[0].eliminado_en).toBeNull();
    await tutorCard().getByRole('button', { name: 'Eliminar', exact: true }).click();
    await tutorDialog.getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(tutorCard()).toHaveCount(0);
    expect((await sql('SELECT eliminado_en FROM tutorias WHERE id = ?', [tutoria.id]))[0].eliminado_en).toBeTruthy();
    step(6, 'Tutoría creada, consultada, editada y ocultada; Cancelar/Escape y foco atrapado; SQL en cada escritura', { tutoriaId: tutoria.id });

    await page.getByRole('link', { name: 'Canalizar alumno', exact: true }).click();
    await keyboard('nueva-canalizacion'); await capture('nueva-canalizacion');
    await page.getByLabel('Área de apoyo', { exact: true }).selectOption('1');
    const motive = 'Orientación & apoyo <script>window.__audit=1</script> D\'Angelo\nSegunda línea ñ';
    await page.getByLabel('Motivo', { exact: true }).fill(motive);
    await page.getByRole('button', { name: 'Guardar canalización', exact: true }).click();
    await expect(page).toHaveURL(/\/alumnos\/8$/);
    const [canal] = await sql('SELECT id,alumno_id,tutor_id,area_apoyo_id,motivo,fecha,estatus,eliminado_en FROM canalizaciones WHERE alumno_id = ?', [8]);
    expect(canal).toMatchObject({ alumno_id:8,tutor_id:1,area_apoyo_id:1,motivo:motive,fecha:hoyMexico(),estatus:'pendiente',eliminado_en:null });
    const canalCard = () => page.locator(`[data-canalizacion="${canal.id}"]`);
    await canalCard().getByRole('link', { name: 'Ver formato', exact: true }).click();
    await expect(page.locator('.paper')).toContainText(motive);
    await keyboard('formato'); await capture('formato');
    const [word] = await Promise.all([page.waitForEvent('download'),page.getByRole('link', { name: 'Descargar Word', exact: true }).click()]);
    const wordBytes = await fs.readFile(await word.path());
    const text = xmlText(await wordXml(wordBytes));
    for (const value of ['FORMATO DE CANALIZACIÓN','Emiliano Reyes Núñez Auditoría','20260008','Psicología',motive,'Tutor','Recibe']) expect(text).toContain(value);
    expect(word.suggestedFilename()).toBe('Canalizacion_20260008_' + hoyMexico().replaceAll('-','') + '.docx');
    await word.saveAs(output + '/canalizacion-auditoria.docx');
    await page.getByRole('link', { name: 'Regresar', exact: true }).click();
    await canalCard().getByRole('link', { name: 'Editar', exact: true }).click();
    await keyboard('editar-canalizacion'); await capture('editar-canalizacion');
    await page.getByLabel('Estatus', { exact: true }).selectOption('atendida');
    await page.getByLabel('Motivo', { exact: true }).fill(motive + ' editado');
    await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await expect(canalCard()).toContainText('Atendida');
    expect((await sql('SELECT motivo,estatus FROM canalizaciones WHERE id = ?', [canal.id]))[0]).toEqual({ motivo:motive+' editado',estatus:'atendida' });
    await page.getByRole('navigation').getByRole('link', { name: 'Canalizaciones', exact: true }).click();
    await keyboard('canalizaciones'); await capture('canalizaciones');
    const canalDialog = page.getByRole('dialog', { name: 'Eliminar canalización', exact: true });
    await dialogCheck(canalDialog, canalCard().getByRole('button', { name: 'Eliminar', exact: true }), 'dialogo-canalizacion');
    expect((await sql('SELECT eliminado_en FROM canalizaciones WHERE id = ?', [canal.id]))[0].eliminado_en).toBeNull();
    await canalCard().getByRole('button', { name: 'Eliminar', exact: true }).click();
    await canalDialog.getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(canalCard()).toHaveCount(0);
    expect((await sql('SELECT eliminado_en FROM canalizaciones WHERE id = ?', [canal.id]))[0].eliminado_en).toBeTruthy();
    step(7, 'Canalización creada, Word real validado, editada/atendida y ocultada con diálogo; SQL', { canalizacionId:canal.id,wordSha256:hash(wordBytes) });

    await page.getByRole('navigation').getByRole('link', { name: 'Expedientes', exact: true }).click();
    await expect(page.locator('tbody tr')).toHaveCount(8);
    const row = page.getByRole('row').filter({ hasText:'Emiliano Reyes Núñez Auditoría' });
    await expect(row).toContainText('Cargada');
    await expect(row.locator('[data-indicator=tutorias]')).toHaveText('0');
    await expect(row.locator('[data-indicator=canalizaciones]')).toHaveText('0');
    await keyboard('expedientes'); await capture('expedientes');
    step(8, 'Indicadores excluyen ocultos y los cuatro contadores coinciden con SQL', { contadores:await counters() });
    expect(await page.evaluate(() => window.__audit)).toBeUndefined();
    const stolen = (await context.cookies()).find(c => c.name === 'tutolify.sid');
    clearInterval(keepAlive); keepAlive = undefined;
    await logout();
    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name:'Panel principal',exact:true })).toHaveCount(0);
    await page.goto('/alumnos/8'); await expect(page).toHaveURL(/\/login$/);
    expect((await context.request.get(baseURL + '/api/yo', { headers:{ Cookie:stolen.name+'='+stolen.value } })).status()).toBe(401);
    step(9, 'Logout, atrás y URL privada sin sesión bloqueados; cookie robada invalidada');

    expect((await formLogin('tutor.lopez')).status()).toBe(200);
    await expect(page).toHaveURL(/\/inicio$/);
    await page.goto('/alumnos'); await expect(page.locator('tbody tr')).toHaveCount(8);
    await expect(page.locator('tbody')).not.toContainText('Emiliano Reyes Núñez Auditoría');
    for (const path of ['/alumnos/8','/alumnos/8/editar']) {
      expect((await page.goto(path)).status()).toBe(404);
      await expect(page.getByRole('heading', { name:'No encontrado',exact:true })).toBeVisible();
    }
    await capture('no-encontrado');
    step(10, 'Segundo tutor aislado en lista y URL directa');
    await logout();
    for (let i = 0; i < 5; i++) expect((await formLogin('tutor.ramos','Incorrecta9')).status()).toBe(i === 4 ? 423 : 401);
    await expect(page.getByRole('alert')).toContainText('Cuenta bloqueada temporalmente');
    const [locked] = await sql('SELECT intentos_fallidos,bloqueado_hasta FROM usuarios WHERE id = ?', [3]);
    expect(locked.intentos_fallidos).toBe(5); expect(locked.bloqueado_hasta).toBeTruthy();
    expect((await formLogin('tutor.ramos')).status()).toBe(423);
    await capture('login-bloqueado');
    await pause(3100);
    expect((await formLogin('tutor.ramos')).status()).toBe(200);
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.locator('[data-count=alumnos]')).toHaveText('8');
    await pause(4200);
    await page.goto('/alumnos'); await expect(page).toHaveURL(/\/login$/);
    step(11, 'Cinco fallos bloquean, clave correcta sigue bloqueada, desbloqueo en 3 s y sesión expira tras 4 s sin actividad');
    await Promise.all(inspections);
    expect(report.errores).toEqual([]);
    expect(report.pasos).toHaveLength(11);
  } finally {
    clearInterval(keepAlive);
    await Promise.all(inspections);
    await fs.writeFile(output + '/recorrido.json', JSON.stringify(report,null,2));
    await cleanupCreatedFiles(beforeFiles);
  }
});
