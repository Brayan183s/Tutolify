# Tutolify

Aplicación local para docentes tutores del ITSZN: inicio de sesión, alumnos, expedientes, fichas, tutorías y canalizaciones con descarga Word. Implementa HU-01 a HU-10 con Node.js, Express, HTML, CSS, JavaScript y MySQL.

Esta guía permite instalar la web desde cero. El recorrido principal usa **Windows y PowerShell**. Los comandos `npm` se ejecutan en la carpeta de la app, donde están `package.json`, `.env.example` y `db/`. No necesitas editar el código.

## Requisitos

- **Node 24 LTS o superior**, con npm. Se verificó Node 26.13.1 del PATH mediante instalación limpia, arranque, login y subida/descarga PDF; consulta la nota de versión más abajo.
- **MySQL 8 o posterior compatible con el esquema**, instalado y encendido en tu equipo, normalmente en `127.0.0.1:3306`. Workbench por sí solo no instala ni sustituye el servidor.
- **Git**, para descargar el repositorio, y un navegador actual.
- Opcional: **MySQL Workbench**, interfaz gráfica para conectarte a MySQL y ejecutar los archivos SQL.

Las fuentes Inter y Cormorant Garamond son locales; sus licencias están en `public/fonts/`. No hace falta descargarlas por separado.

### Instalar y comprobar Node.js en Windows

Si ya lo tienes, comprueba primero su versión. Si no está instalado, abre PowerShell y ejecuta:

```powershell
winget install OpenJS.NodeJS.LTS
```

Acepta el instalador y **cierra y vuelve a abrir la terminal**; si usas la terminal de VS Code, reinicia también VS Code. Comprueba:

```powershell
node -v
npm -v
```

Ambos deben mostrar un número. Para esta guía se recomienda Node 24 LTS. Si `winget` no existe, instala o actualiza **App Installer** desde Microsoft Store, o usa el [instalador oficial de Node.js](https://nodejs.org/en/download). En Mac/Linux usa la distribución de Node para tu sistema y las mismas comprobaciones.

**Nota de versión:** `package.json` conserva actualmente la declaración `>=24 <25`; con Node 26, `npm install` puede mostrar `npm WARN EBADENGINE`. No es un fallo si la instalación termina con código 0. No cambies `package.json` ni fuerces la instalación para ocultarlo. La validación aislada de esta guía se completó con Node 26.13.1 en Windows: instalación, claves, inicialización, servidor, login y PDF. Node 24 LTS evita ese aviso.

### Instalar y comprobar MySQL

1. Descarga [MySQL Community Server](https://dev.mysql.com/downloads/mysql/) para tu sistema. En Windows ejecuta el instalador y su configurador; instala el **servidor**, conserva el puerto **3306** y configura que arranque como servicio.
2. Define y guarda en privado la contraseña de administración de MySQL (`root`). Es distinta de la contraseña del usuario de la aplicación que crearás después.
3. En Windows pulsa **Win+R**, escribe `services.msc` y pulsa Enter. Busca el servicio **MySQL** (su nombre puede incluir la versión, por ejemplo MySQL80 o MySQL84). Debe mostrar **En ejecución / Running**. Si está detenido, clic derecho → **Iniciar**; el inicio de servicios puede pedir permisos de administrador. Puedes elegir inicio automático en sus propiedades.
4. Opcionalmente instala [MySQL Workbench](https://dev.mysql.com/downloads/workbench/). Crea o abre una conexión a **127.0.0.1**, puerto **3306**, usuario **root**; pulsa **Test Connection** e introduce la contraseña de administración. Poder conectarte confirma que el servidor responde. La aplicación usará después una cuenta limitada, nunca root.
5. Si el cliente está en PATH, `mysql --version` comprueba su instalación. Si PowerShell dice que no reconoce `mysql`, localiza `mysql.exe` dentro de la carpeta `bin` de tu instalación y añade esa carpeta al PATH. Como alternativa, en PowerShell puedes localizar e iniciar el cliente así:

```powershell
$mysqlExe = Get-ChildItem "$env:ProgramFiles\MySQL" -Filter mysql.exe -Recurse | Select-Object -First 1 -ExpandProperty FullName
& $mysqlExe -u root -p
```

Si no aparece ningún `mysql.exe`, instala también el cliente de MySQL. El comando anterior abre el indicador `mysql>`; escribe `exit;` para volver a PowerShell. En Mac/Linux instala MySQL con el instalador de tu sistema y verifica que su servicio esté iniciado antes de continuar.

### Instalar y comprobar Git

Descarga [Git](https://git-scm.com/downloads) o ejecuta `winget install Git.Git` en Windows. Abre una terminal nueva y comprueba `git --version`. Si el repositorio es privado, inicia sesión en la ventana de GitHub cuando Git la solicite.

## Obtener el código

Abre PowerShell en una carpeta donde quieras guardar el proyecto y ejecuta:

```powershell
git clone https://github.com/Brayan183s/Tutolify.git
cd Tutolify
cd Tutolify
```

**Hay dos carpetas llamadas Tutolify:** la primera es la raíz del repositorio descargado; la segunda es la aplicación. Por eso haces `cd Tutolify` dos veces. Desde la carpeta donde clonaste, la ruta de la app es `Tutolify/Tutolify/`; el arnés queda al lado de la app, en `Tutolify/tutolify-arnes/`. Si Git indica que el destino ya existe, usa otra carpeta para una instalación nueva.

Comprueba que estás en la app:

```powershell
Get-Item package.json, .env.example, db/schema.sql
```

## Instalación paso a paso

### 1. Instalar las dependencias

Desde la carpeta de la app:

```powershell
npm install
```

Esto crea `node_modules/`. Espera a que termine sin errores antes de seguir. Los avisos de auditoría no son un fallo del arranque: revísalos con quien mantiene el proyecto. No ejecutes `npm audit fix --force` para seguir esta guía, porque cambiaría dependencias y podría introducir cambios incompatibles.

### 2. Crear una base nueva y un usuario limitado

Este paso es para una **instalación nueva**. Si ya tienes una base y una cuenta preparadas, no vuelvas a ejecutar `CREATE USER`: usa sus datos en el paso 3. Para probar sin tocar una instalación existente, sigue la sección «Validación aislada con tutolify_test».

Abre `db/preparar_mysql.sql` y sustituye **solo** la contraseña de ejemplo que está después de `IDENTIFIED BY`. Elige una contraseña privada larga (al menos 16 caracteres) formada **solo por letras y números**, respetando mayúsculas y minúsculas. En el SQL conserva las comillas simples que rodean la contraseña. Guarda el archivo antes de ejecutarlo. El SQL crea `tutolify` y la cuenta `tutolify_app` para conexiones por `127.0.0.1`, con permisos solo sobre esa base.

Ejecuta el archivo usando **una** de estas opciones; no necesitas hacer las dos:

**Opción A: MySQL Workbench**

1. Abre la conexión local con una cuenta administradora (normalmente root).
2. Selecciona **File → Open SQL Script** y abre el archivo `db/preparar_mysql.sql` de la app descargada.
3. Revisa que guardaste tu contraseña elegida. Sin seleccionar un fragmento de texto, pulsa el **rayo de ejecutar todo / Execute All or Selection** para ejecutar el script completo.
4. Revisa **Action Output**: las sentencias deben terminar correctamente. Actualiza **Schemas**; debe aparecer `tutolify`. No continúes si hay errores.

**Opción B: línea de comandos**

En la terminal, todavía dentro de la app:

```powershell
mysql -u root -p
```

Introduce la contraseña de administración cuando la pida; no se muestra al escribirla. Ya en el indicador **mysql>**, ejecuta estas líneas SQL, no en PowerShell:

```sql
SOURCE db/preparar_mysql.sql;
SHOW DATABASES LIKE 'tutolify';
exit;
```

Si `mysql` no está en PATH, usa `$mysqlExe` como se explica en Requisitos. También puedes ejecutar el archivo y volver a la terminal con una sola orden del cliente:

```powershell
mysql -u root -p --execute="source db/preparar_mysql.sql"
```

No lo ejecutes sobre la instalación existente. El script no se ejecuta automáticamente; la app nunca usa root ni crea bases o cuentas. No publiques el SQL que editaste con tu contraseña real: conserva ese cambio solo local y nunca lo incluyas en un commit.

### 3. Crear y configurar .env

En **PowerShell**, dentro de la app:

```powershell
Copy-Item .env.example .env
notepad .env
```

Equivalente para **cmd**:

```bat
copy .env.example .env
notepad .env
```

Equivalente para **Mac/Linux**:

```sh
cp .env.example .env
```

En Mac/Linux abre después `.env` con tu editor de texto. No sobrescribas una configuración existente: copiar la plantilla es solo para una instalación nueva. En Windows comprueba que el editor no lo guardó como `.env.txt`.

Configura en `.env`:

```dotenv
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=tutolify_app
DB_PASSWORD=TUCLAVEALFANUMERICA
DB_NAME=tutolify
DB_NAME_TEST=tutolify_test
```

**Sustituye `TUCLAVEALFANUMERICA` por exactamente la contraseña que guardaste en el SQL.** En `DB_PASSWORD` usa solo letras y números, sin espacios ni comillas. En valores sin comillas, `#` inicia un comentario; espacios y comillas mal copiados también pueden alterar la lectura del valor. La elección alfanumérica evita esos problemas. No confundas esta contraseña con la de root.

Conserva las demás líneas de `.env.example`, incluidas las tres claves vacías; el siguiente paso las completa. Guarda `.env` antes de continuar. Este archivo es privado y está ignorado por Git.

### 4. Generar las claves privadas

```powershell
npm run keys
```

Solo completa claves vacías. Conserva `.env` y sus claves en privado junto con una copia de la base: cambiarlas impide acceder a usuarios existentes. No copies claves de otra instalación ni regeneres las claves para intentar arreglar un login. No publiques `.env`.

### 5. Inicializar esquema y datos ficticios

```powershell
npm run db:init
```

Debe mostrar que la base vacía quedó inicializada con datos ficticios. `DB_NAME` debe existir y estar **sin tablas**. El comando se niega si encuentra cualquier tabla, incluso vacía; no es un reinicio ni ejecuta `CREATE DATABASE`.

El esquema nuevo incluye los cambios de `db/migraciones/`; esas migraciones sirven para actualizaciones posteriores. Si la base ya contiene información, conserva sus datos y revisa «Problemas comunes» antes de decidir borrarlos.

### 6. Iniciar la web y entrar

```powershell
npm run dev
```

Deja abierta esa terminal. Cuando aparezca `Tutolify disponible en http://127.0.0.1:3000`, abre [http://127.0.0.1:3000/login](http://127.0.0.1:3000/login). No abras los archivos HTML haciendo doble clic.

Los usuarios de demostración están al inicio de **`db/seed.mjs`**, en la lista **`const tutors`**: cada entrada contiene usuario, contraseña y nombre ficticio. Abre el archivo en un editor y usa una entrada en el formulario «Usuario» / «Contraseña». No copies ni publiques esas contraseñas en el README. El seed crea 3 tutores y 24 alumnos ficticios.

Para confirmar que la instalación permite guardar archivos:

1. Entra con una cuenta ficticia y abre **Mis alumnos → Ver expediente → Cargar ficha**.
2. Selecciona un PDF real pequeño (puedes crear uno con **Imprimir → Guardar como PDF**), marca **Ficha previamente requisitada** y pulsa **Guardar ficha**.
3. Comprueba el mensaje de confirmación, que la ficha aparece en el expediente y que puedes descargarla.
4. Desde otra terminal en la app, comprueba `Get-ChildItem storage/fichas`. La aplicación crea automáticamente esta carpeta privada; no tienes que crearla ni copiarla del equipo de otra persona. No la muevas a `public/`.

También puedes usar `npm start` para iniciar sin el monitor de cambios.

### 7. Detener y volver a arrancar

En la terminal donde corre el servidor pulsa **Ctrl+C**. Si cmd pregunta si deseas terminar el trabajo por lotes, confirma. Para volver a iniciar, entra de nuevo a la carpeta de la app y ejecuta `npm run dev`. No repitas `db:init` cada vez que arrancas: los datos ya permanecen en MySQL.

## Variables de entorno

| Variable | Uso / ejemplo |
|---|---|
| NODE_ENV | development para uso local; test selecciona DB_NAME_TEST |
| PORT | 3000; escucha en 127.0.0.1 |
| DB_HOST / DB_PORT | 127.0.0.1 / 3306 |
| DB_USER / DB_PASSWORD | tutolify_app / contraseña privada configurada en MySQL |
| DB_NAME | tutolify; db:init exige que no tenga tablas |
| DB_NAME_TEST | tutolify_test; solo para el arnés, distinta de DB_NAME y terminada en _test |
| ENCRYPTION_KEY / HMAC_KEY | Dos claves distintas de 32 bytes en base64, generadas por keys |
| SESSION_SECRET | Clave de sesión aleatoria de al menos 32 bytes |
| LOCKOUT_MINUTES / MAX_LOGIN_ATTEMPTS | 15 minutos / 5 intentos |
| SESSION_IDLE_MINUTES | 30 minutos de inactividad |
| MAX_UPLOAD_MB | 800 |
| UPLOAD_DIR | storage/fichas, fuera de public/ |

No necesitas tutolify_test para ejecutar la web sola. El arnés necesita permisos sobre su base de pruebas; el usuario del SQL genérico solo tiene permisos sobre tutolify. Nunca ejecutar pruebas sobre la base principal.

## Scripts

| Comando | Función |
|---|---|
| npm start | Iniciar la web |
| npm run dev | Iniciar y reiniciar al cambiar el código |
| npm run keys | Completar claves vacías sin sustituir las existentes |
| npm run db:init | Crear esquema y seed solo en una base sin tablas |

## Estructura

- src/: servidor, rutas, servicios, middleware, vistas privadas y generador de claves.
- public/: CSS, JavaScript, imágenes, fuentes y licencias.
- db/: schema.sql, seed.mjs, init.mjs, preparar_mysql.sql y migraciones.
- storage/: archivos privados creados en ejecución; ignorados en Git.
- .env.example: plantilla pública. .env: configuración privada local.

Las pruebas, evidencias y documentación están en **`../tutolify-arnes/` dentro de este mismo repositorio**, al lado de la app. Desde la carpeta de la app, puedes ejecutar:

```powershell
cd ../tutolify-arnes
npm install
npm run gate -- HU-10
```

El arnés requiere su base `tutolify_test`, una cuenta con permisos sobre ella y las HU anteriores aprobadas en su estado local. `.gate/` no se versiona: en un clon nuevo primero se generan las aprobaciones ejecutando los gates HU-00, HU-01 y sucesivos en orden; no edites el estado a mano. `npm run gate -- HU-10` es para un arnés con esas aprobaciones. La app web funciona sin ejecutar el arnés. Vuelve a la app con `cd ../Tutolify`.

## Cuentas de demostración y uso local

Todas las cuentas del seed y las personas y datos de alumnos son ficticios. Son datos de demostración aceptados; **estas cuentas nunca deben usarse en internet**. Se usa bcrypt para contraseñas y AES-GCM/HMAC para usuarios.

Las cuentas de prueba ficticias se crean con db/seed.mjs; nunca las uses en un entorno accesible desde internet.

La app está pensada para **127.0.0.1**. Antes de publicarla están pendientes HTTPS, cuentas reales y preparación del entorno de producción. Subir el código a Git no despliega la aplicación.

## Problemas comunes

| Problema | Causa habitual | Solución |
|---|---|---|
| `ECONNREFUSED` al conectar a MySQL | Servidor apagado o host/puerto diferentes de `.env`. | En Windows abre `services.msc`, inicia el servicio MySQL y verifica `127.0.0.1:3306`. Si instalaste otro puerto, escribe ese mismo en `DB_PORT`. Workbench abierto no significa que el servidor esté encendido. |
| `Access denied` / error 1045 | Usuario, contraseña o host incorrectos. | Revisa `DB_USER`, que `DB_PASSWORD` coincida exactamente con el SQL y que `DB_HOST=127.0.0.1`. Usa una contraseña alfanumérica sin espacios ni comillas en `.env`. La cuenta creada por el SQL es para ese host. Si la cuenta ya existía, pide al administrador los datos correctos; no vuelvas a crearla a ciegas. |
| Acceso denegado a la base / error 1044 | La cuenta no tiene permisos sobre `DB_NAME`. | Pide al administrador permisos sobre esa base concreta. El SQL de instalación solo concede permisos sobre `tutolify`; no concede acceso a `tutolify_test`. No cambies a root en `.env`. |
| `Cannot find module` / `ERR_MODULE_NOT_FOUND` | Faltan dependencias o estás en la carpeta equivocada. | Entra a `Tutolify/Tutolify`, comprueba que contiene `package.json` y ejecuta `npm install`. No copies `node_modules` de otra computadora. Si falta npm o node, instala Node y abre una terminal nueva. |
| `EADDRINUSE` / puerto 3000 ocupado | Ya hay otro servidor usando ese puerto. | Detén tu otra instancia con Ctrl+C. Si no puedes, cambia `PORT=3002` en `.env`, reinicia `npm run dev` y abre `http://127.0.0.1:3002/login`. No cierres procesos desconocidos. |
| `.env` no encontrado o faltan claves/configuración | No copiaste la plantilla, quedó como `.env.txt`, faltan datos o se ejecuta desde otra carpeta. | Dentro de la app ejecuta `Get-ChildItem -Force .env*`. Crea `.env` desde `.env.example` si no existe, completa los datos y ejecuta `npm run keys`. No sobrescribas claves de una base ya poblada. |
| `db:init`: «La base ya contiene tablas» | La base ya fue inicializada o conserva tablas aunque no tengan filas. | No repitas el comando sobre una instalación existente. Para conservar datos, arranca la web sin reinicializar. Para una demostración descartable, sigue el procedimiento de reinicio de abajo. `DELETE` o `TRUNCATE` no bastan: dejan las tablas y el comando vuelve a negarse. |
| `CREATE USER` indica que la cuenta ya existe | Ejecutaste el SQL de preparación por segunda vez. | No lo repitas; usa la cuenta existente y su contraseña correcta. Si necesitas cambiarla, debe hacerlo quien administra MySQL y actualizar después `.env` para que coincida. |
| PowerShell bloquea `npm.ps1` | Política de ejecución de scripts de PowerShell. | Usa `npm.cmd install` y `npm.cmd run dev` (igual para keys y db:init), o abre cmd. No hace falta cambiar la política global del equipo. |

## Empezar de cero con la base de datos

Estos pasos **borran los datos** de la base elegida. Úsalos solo para tu propia demostración descartable y después de hacer una copia si necesitas conservar algo. Para una instalación con datos reales, no borres nada: consulta al responsable.

1. Detén la web con **Ctrl+C**.
2. En Workbench, comprueba la conexión y la base; si necesitas respaldo, usa **Server → Data Export** y guarda esquema y datos antes de seguir. También puedes abrir `mysql -u root -p` en la terminal.
3. Para **recrear `tutolify`**, ejecuta manualmente con la cuenta administradora:

```sql
DROP DATABASE tutolify;
CREATE DATABASE tutolify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

La cuenta `tutolify_app` existente conserva su concesión sobre `tutolify.*`; no necesitas volver a ejecutar `CREATE USER`. Si nunca se creó la cuenta, usa el SQL de preparación en vez de repetir este bloque.

Si prefieres **vaciar las once tablas de la app sin eliminar la base**, usa esta alternativa; no es necesario usar las dos opciones. Primero ejecuta **solo** este bloque y revisa sus resultados:

```sql
USE tutolify;
SELECT DATABASE();
SHOW TABLES;
```

Confirma que la base es la demostración que decidiste descartar y que no hay tablas ajenas a la app. Solo entonces ejecuta el borrado:

```sql
SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS fichas_identificacion, canalizaciones, tutorias,
  bitacora_seguridad, sesiones, alumnos, tutores, usuarios,
  areas_apoyo, carreras, roles;
SET FOREIGN_KEY_CHECKS=1;
SHOW TABLES;
```

Después del borrado, `SHOW TABLES` debe quedar vacío. Si aparecían tablas ajenas en la comprobación previa, detente: no las borres para forzar `db:init`.

4. Si usaste la consola mysql, escribe `exit;` para volver a la terminal. Conserva las claves de `.env` y, desde la carpeta de la app, ejecuta:

```powershell
npm run db:init
npm run dev
```

Se vuelven a crear los datos ficticios. Este reinicio de **base de datos** no elimina archivos anteriores de `storage/fichas`; si necesitas conservarlos, incluye esa carpeta en tu respaldo. No borres almacenamiento de otra instalación.

## Validación aislada con tutolify_test

Esta variante sirve para ensayar la instalación desde un **clon nuevo**, sin tocar `tutolify` ni usar sus datos. Necesitas una base `tutolify_test` ya creada y una cuenta local autorizada para ella; el administrador te debe proporcionar esas credenciales. El SQL normal de preparación solo crea `tutolify`, por lo que **se omite en esta variante**. No hace falta instalar otra copia de MySQL si el servicio ya está funcionando.

1. En una carpeta temporal vacía, repite «Obtener el código», entra a las dos carpetas Tutolify y ejecuta `npm install`. No copies `.env`, `node_modules` ni `storage` de otro proyecto.
2. Copia `.env.example` a una `.env` nueva con el comando de tu terminal. Escribe las credenciales de la cuenta de pruebas, dejando sus valores privados y usando la contraseña alfanumérica que te proporcionaron. Cambia **solo para este ensayo**:

```dotenv
NODE_ENV=development
DB_NAME=tutolify_test
```

Conserva `DB_NAME_TEST=tutolify_test` de la plantilla: no se usa al arrancar en development. **No uses `NODE_ENV=test` para esta comprobación de la web sola**; ese modo utiliza `storage/test-fichas` en vez de `storage/fichas`.

3. Conecta Workbench o el cliente mysql **a `tutolify_test`** con la cuenta autorizada. Comprueba las tablas con `SHOW TABLES FROM tutolify_test;`. Si ya hay datos de pruebas que está autorizado descartar, elimina **únicamente estas once tablas conocidas**; si aparece alguna tabla adicional, detente. Este bloque no crea ni elimina bases, usuarios o permisos:

```sql
SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS tutolify_test.fichas_identificacion,
  tutolify_test.canalizaciones, tutolify_test.tutorias,
  tutolify_test.bitacora_seguridad, tutolify_test.sesiones,
  tutolify_test.alumnos, tutolify_test.tutores, tutolify_test.usuarios,
  tutolify_test.areas_apoyo, tutolify_test.carreras, tutolify_test.roles;
SET FOREIGN_KEY_CHECKS=1;
SHOW TABLES FROM tutolify_test;
```

4. Con el resultado vacío, ejecuta desde la app de ese clon:

```powershell
npm run keys
npm run db:init
npm run dev
```

5. Sigue exactamente el login y la subida PDF del paso 6 de instalación. Comprueba que `storage/fichas` se creó sola, que la ficha aparece y que se descarga. Usa Node 26 del PATH si estás comprobando esa versión. No copies las cuentas de demostración a este documento.
6. Detén el servidor con Ctrl+C y elimina únicamente la carpeta temporal de ese clon. Nunca borres la carpeta de tu instalación habitual. La base de pruebas queda disponible para volver a inicializarse mediante el arnés; la principal permanece intacta.

## Documentación de las herramientas

- [Instalar con WinGet](https://learn.microsoft.com/en-us/windows/package-manager/winget/install) y [manifiesto de Node LTS](https://github.com/microsoft/winget-pkgs/tree/master/manifests/o/OpenJS/NodeJS/LTS).
- [Servicio MySQL en Windows](https://dev.mysql.com/doc/refman/8.4/en/windows-start-service.html), [ejecutar un archivo SQL](https://dev.mysql.com/doc/refman/8.4/en/mysql-batch-commands.html), [recrear una base y sus permisos](https://dev.mysql.com/doc/refman/8.4/en/drop-database.html) y [controles del editor de Workbench](https://dev.mysql.com/doc/workbench/en/wb-sql-editor-toolbar.html).
- [Lectura de comentarios y valores de .env en dotenv](https://github.com/motdotla/dotenv#what-rules-does-the-parsing-engine-follow).

## Resumen rápido

**Instalación nueva en Windows/PowerShell.** Instala los requisitos antes de este bloque. Ejecuta las líneas **en orden**, esperando cada instalación y terminando de editar y guardar cada archivo antes de la siguiente orden. En `.env`, conserva las tres claves vacías hasta ejecutar keys. Si estás usando la variante de pruebas, aplica sus nombres de base y credenciales y omite el SQL de creación normal.

```powershell
# Una sola vez, si falta Node; después cierra y vuelve a abrir la terminal:
winget install OpenJS.NodeJS.LTS

# En la terminal nueva; con MySQL instalado e iniciado:
node -v
npm -v
git --version
git clone https://github.com/Brayan183s/Tutolify.git
cd Tutolify
cd Tutolify
npm install

# Abre el SQL, cambia la contraseña de ejemplo por la tuya y GUARDA antes de seguir:
notepad db/preparar_mysql.sql
# Con mysql en PATH; pide la contraseña de administración:
mysql -u root -p --execute="source db/preparar_mysql.sql"

Copy-Item .env.example .env
# Configura DB_PASSWORD con la misma contraseña alfanumérica y GUARDA antes de seguir:
notepad .env
npm run keys
npm run db:init
npm run dev

# Abre http://127.0.0.1:3000/login en el navegador.
# Consulta las cuentas ficticias en db/seed.mjs; entra y sube un PDF pequeño.
# Para detener el servidor: Ctrl+C.
```
