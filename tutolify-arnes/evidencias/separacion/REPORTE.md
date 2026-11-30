# Separación de Tutolify — reporte
Fecha: 2026-11-30 (America/Mexico_City).

## Estado
COMPLETADA. Verificaciones aprobadas y push confirmado en origin/main: f68379dcd25dd3f7863b37c77a4d2905b1242d0b. Un único commit nuevo, 65 archivos exclusivamente dentro de Tutolify/.

## Copias y ubicaciones
- Original intacto: <RUTA_LOCAL>
- Respaldo: <RUTA_LOCAL>; excluye node_modules, storage y test-results. Comparados 889 archivos por SHA-256, sin diferencias con el original (original-intacto.json).
- Web: C:\Proyectos\tutolify-workspace\tutolify-repo\Tutolify. Incluye src/, public/ con fuentes/licencias, db/, package.json y lock solo de ejecución, plantilla .env.example, .gitignore y README en español. Paquetes de fuentes excluidos de ejecución porque los assets ya están incluidos.
- Arnés: C:\Proyectos\tutolify-workspace\tutolify-arnes. Incluye AGENTS, PROGRESS, PREGUNTAS, AUDITORIA, docs/, scripts/, tests/, evidencias/, Playwright, .gate/ y package/lock propios para pruebas, incluidos mysql2, dotenv y bcryptjs usados por las pruebas.
- .env original copiado únicamente a la web para uso local según el paso 3 de la solicitud. Valores nunca mostrados ni versionados. Copia autorizada tras verificar la instrucción expresa cuando la revisión automática la rechazó inicialmente; el reintento con esa evidencia fue aprobado.
- La web incorpora las mismas cuentas ficticias en seed.mjs, sin dependencia de docs/. db/preparar_mysql.sql es genérico y NO se ejecutó; crea tutolify y tutolify_app con contraseña de ejemplo y permisos solo sobre esa base.
- keys completa claves vacías y conserva las existentes. db:init se niega a tocar cualquier base con tablas; solo inicializa bases vacías.

## Autorización e integridad
Pregunta inicial de alcance movida a Respondidas. Decisión registrada en PROGRESS.md. El usuario autorizó solo rutas en gate/scan/db-reset/Playwright, imports y lecturas de archivos de la web en helpers/API/e2e. Ninguna aserción retirada o relajada. Verificados los 33 archivos originales de tests mediante comparación con las sustituciones exactas autorizadas. El inventario conserva exactamente los mismos 24 endpoints. Todos los módulos de funcionamiento originales de src/ permanecen idénticos; solo se añadió src/tools/keys.mjs.

Huellas originales y finales de los cuatro archivos autorizados:

| Archivo | SHA-256 antes | SHA-256 después |
|---|---|---|
| scripts/gate.mjs | d089b8063e3d638f3a669b50d09f0cf54cbfba08b4a26840a3edaf7089944c3c | 37bd57d61161cc8a0379a6680d9b43b56f8fca32abf9c2eff1dbd5a9671cec77 |
| scripts/security-scan.mjs | e66f3f63850a1ad05616d27ff6a8f2e522a8984ceff32fd50ad3ba0f7fff671e | 3c76492bdf17b00b3413a129769e585f8852603a95b13ea40353d13119705210 |
| scripts/db-reset.mjs | 85e563662712ee2fe48b87026efaf56d5f2b52aadf3e6948f418bdbfaf6f0cf5 | d4173b456e5610f84aa0e67e6f443e2e73b9e8371695c72be414a2b97dad3609 |
| playwright.config.mjs | 0a8ceea47ac610e339cbb02397435d63fb3a7aaf0b63c2be1147c3686f10a8aa | 56647a5798cef433af9ddbef8fac57b88ca23306823a16a92d7497214dfa2dfa |

sha256.json conserva la línea base completa. sha256-cambios.json y los archivos *.diff contienen huellas y diffs por cada archivo modificado, incluido el helper nuevo app-path.mjs y documentación; arnes.diff reúne los cambios. .gate/estado.json no se editó ni restauró: el gate actualizó únicamente la fecha HU-10, las 11 HU siguen APROBADAS (integridad-estado.json). No se cambió ninguna versión de dependencias respecto al lock original: 108 paquetes de ejecución y 30 de pruebas. Instalaciones separadas a partir de copia de caché, sin escribir en el original. La primera instalación de la web se invocó con el npm del sistema (Node 26, aviso de engine); todos los procesos de aplicación/API y el ensayo aislado usaron Node 24 LTS v24.22.1. El gate invocó npx instalado con Node 26 para el cliente Playwright; el servidor se lanzó con Node 24 del PATH. La auditoría adicional y su Playwright se ejecutaron directamente con Node 24.

## Gate HU-10
APROBADO (exit 0). 67/67 API, 34/34 e2e de regresión y 3/3 e2e de HU-10 con Chrome visible. Escaneo limpio de 44 archivos. Ocho etapas conservadas. Log: gate-HU-10.log. Se revisó visualmente inspector-390.png, sin desbordes en la vista de canalización. Persisten avisos heredados del arnés DEP0190 (shell:true) y NO_COLOR/FORCE_COLOR; no son errores de aplicación y no se modificó ese comportamiento.

## Auditoría adicional
3/3 API y 2/2 e2e con Chrome visible, sin fallos ni omisiones. Total: 70 API y 39 e2e. Incluye archivo 300 MiB por streaming y 801 MiB rechazado con límite real 800, ataques SQL/XSS, archivos engañosos, sesiones, recorrido completo, SQL, descargas y foco. Logs: auditoria-api.log y auditoria-e2e.log. Temporales de archivos grandes eliminados por la prueba.

## Controles negativos
Solo en copias temporales: quitar la prueba API HU-10 provocó rechazo del gate; SELECT * provocó SELECT-ASTERISCO; SQL interpolado provocó SQL-INTERPOLADO. Los tres terminaron con exit 1 como se esperaba. Temporales eliminados. Ver controles-negativos.json y negativo-*.log.

## Web sola desde cero
Copia sin .env, node_modules, storage, arnés ni pruebas; npm install offline con versiones del lock; .env nuevo desde .env.example usando solo las credenciales locales necesarias para tutolify_test y claves nuevas. npm run keys generó claves válidas distintas y las conservó al repetirlo. db:init rechazó la base con tablas sin modificar conteos. Se vaciaron únicamente las once tablas conocidas de tutolify_test y db:init creó el esquema y seed (3 tutores, 24 alumnos). npm run dev inició en 127.0.0.1 con puerto libre: /login 200, login ficticio 200, /inicio autenticado 200. Proceso detenido y carpeta temporal eliminada. Al terminar se repobló tutolify_test con el .env de la web para dejarla lista para el arnés. Nunca se accedió a tutolify principal.

El primer intento falló en el comprobador NUEVO porque serializaba valores vacíos como comillas vacías; se corrigió solo el fixture para conservar asignaciones vacías de .env.example. Falló antes de acceder a MySQL y limpió su temporal. El segundo pasó completamente. No se modificó la aplicación ni una prueba existente para resolverlo. Ver web-sola.json, web-sola.log y comprobar-web-sola.mjs.

## Seguridad antes de Git
65 archivos candidatos revisados. Sin secretos reales, valores locales de DB_USER/DB_PASSWORD o claves del .env, rutas C:/Users, tokens de GitHub/API/AWS ni claves privadas. Cuentas ficticias del seed y contraseña genérica de SQL aceptadas y documentadas. .env privado, node_modules/, storage/ y test-results/ ignorados con git check-ignore -v y ausentes de git status/lista preparada. Ver seguridad-pre-git.json, gitignore.log, sha256-entrega.json y git-status-precommit.log.

## Git y lista exacta
Remoto solicitado https://github.com/Brayan183s/Tutolify.git; main. HEAD inicial 6287d8d3ec09948916b012b3b5a4780e1b925399 (solo README.md). Tutolify/ y Documentación Tutolify/ no existían; README raíz revisado en lectura y conservado. Identidad local: luis bautista / <correo> git pull --ff-only indicó Already up to date. Solo se prepararon 65 archivos dentro de Tutolify/. Lista exacta: archivos-preparados.txt (también archivos-candidatos.txt). Commit único f68379dcd25dd3f7863b37c77a4d2905b1242d0b creado; commit padre 6287d8d3ec09948916b012b3b5a4780e1b925399. Push completado con exit 0 tras la autenticación del usuario. git log -1 y git ls-remote origin main confirmaron el mismo hash f68379dcd25dd3f7863b37c77a4d2905b1242d0b. Un único commit nuevo; árbol de trabajo limpio; cero cambios fuera de Tutolify/. README raíz idéntico y Documentación Tutolify/ sin modificaciones. Ver git-final.json, git-push.log, git-verificacion-remota.log y archivos-subidos.txt. No se desplegó ninguna aplicación ni se modificaron ajustes del repositorio.

### Archivos exactos del commit

```text
Tutolify/.env.example
Tutolify/.gitignore
Tutolify/README.md
Tutolify/db/init.mjs
Tutolify/db/migraciones/001_precision_bloqueo.sql
Tutolify/db/preparar_mysql.sql
Tutolify/db/schema.sql
Tutolify/db/seed.mjs
Tutolify/package-lock.json
Tutolify/package.json
Tutolify/public/.gitkeep
Tutolify/public/css/components.css
Tutolify/public/css/layout.css
Tutolify/public/css/tokens.css
Tutolify/public/fonts/cormorant-garamond-LICENSE.txt
Tutolify/public/fonts/cormorant-garamond-latin-500-normal.woff2
Tutolify/public/fonts/cormorant-garamond-latin-600-normal.woff2
Tutolify/public/fonts/inter-LICENSE.txt
Tutolify/public/fonts/inter-latin-400-normal.woff2
Tutolify/public/fonts/inter-latin-500-normal.woff2
Tutolify/public/fonts/inter-latin-600-normal.woff2
Tutolify/public/img/logo.svg
Tutolify/public/js/alumnos.js
Tutolify/public/js/atencion-validacion.js
Tutolify/public/js/canalizacion-delete.js
Tutolify/public/js/canalizacion-form.js
Tutolify/public/js/canalizacion-list.js
Tutolify/public/js/canalizacion-validacion.js
Tutolify/public/js/editar-alumno.js
Tutolify/public/js/fichas.js
Tutolify/public/js/historial.js
Tutolify/public/js/http.js
Tutolify/public/js/inicio.js
Tutolify/public/js/login.js
Tutolify/public/js/shell.js
Tutolify/public/js/tutoria-delete.js
Tutolify/public/js/tutoria-form.js
Tutolify/public/js/validacion.js
Tutolify/src/.gitkeep
Tutolify/src/app.js
Tutolify/src/config.js
Tutolify/src/db/pool.js
Tutolify/src/middleware/owned-alumno.js
Tutolify/src/middleware/security.js
Tutolify/src/routes/alumnos.js
Tutolify/src/routes/auth.js
Tutolify/src/routes/canalizaciones.js
Tutolify/src/routes/editar-alumno.js
Tutolify/src/routes/expedientes.js
Tutolify/src/routes/fichas.js
Tutolify/src/routes/historial.js
Tutolify/src/routes/tutorias.js
Tutolify/src/server.js
Tutolify/src/services/alumnos.js
Tutolify/src/services/auth.js
Tutolify/src/services/canalizaciones.js
Tutolify/src/services/credentials.js
Tutolify/src/services/fichas.js
Tutolify/src/services/formato-word.js
Tutolify/src/services/tutorias.js
Tutolify/src/tools/keys.mjs
Tutolify/src/views/canalizaciones.js
Tutolify/src/views/layout.js
Tutolify/src/views/login.html
Tutolify/src/views/tutorias.js
```

## Cómo ejecutar cada carpeta

Web:

```powershell
cd C:\Proyectos\tutolify-workspace\tutolify-repo\Tutolify
npm install
npm run dev
```

Abrir http://127.0.0.1:3000/login. El .env local ya existe y usa las claves originales de la base principal. NO ejecutar db:init contra la principal existente; el README explica la instalación sobre una base nueva. La web está detenida al entregar este reporte.

Arnés:

```powershell
cd C:\Proyectos\tutolify-workspace\tutolify-arnes
npm install
# APP_DIR opcional; por defecto ../Tutolify
$env:APP_DIR = '../Tutolify'
npm run gate -- HU-10
npm run test:api
npm run test:e2e:headed
```

Usar Node 24 LTS en PATH. Chromium existente verificado. Las pruebas y el arnés cargan el .env de la web; necesitan la cuenta local con permisos sobre tutolify_test. La plantilla de entrega usa tutolify_app, que no tiene permisos sobre pruebas. No copiar el .env privado a Git. HTTPS y cuentas reales siguen pendientes antes de publicar la app.
