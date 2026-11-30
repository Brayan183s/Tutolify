# Tutolify

Aplicación local para docentes tutores del ITSZN: inicio de sesión, alumnos, expedientes, fichas, tutorías y canalizaciones con descarga Word. Implementa HU-01 a HU-10 con Node.js, Express, HTML, CSS, JavaScript y MySQL.

## Requisitos

Node.js 24 LTS con npm, MySQL 8 o posterior compatible con el esquema y un navegador actual. Fuentes Inter y Cormorant Garamond locales con sus licencias en public/fonts/.

## Instalación paso a paso

1. Abre una terminal en esta carpeta Tutolify y ejecuta `npm install`.
2. Para una instalación nueva, abre `db/preparar_mysql.sql`, cambia la contraseña de ejemplo y ejecútalo manualmente con una cuenta administradora de MySQL. Crea tutolify y tutolify_app con permisos solo sobre esa base y conexión por 127.0.0.1. No lo ejecutes sobre la instalación existente. La app nunca usa root ni crea bases o cuentas.
3. Ejecuta `Copy-Item .env.example .env` en PowerShell. Configura DB_PASSWORD con la contraseña elegida. Conserva DB_HOST=127.0.0.1, DB_USER=tutolify_app y DB_NAME=tutolify.
4. Ejecuta `npm run keys`. Solo completa claves vacías. Conserva .env y sus claves en privado con una copia de la base: cambiarlas impide acceder a usuarios existentes. .env se ignora en Git.
5. Ejecuta `npm run db:init` para crear esquema y datos ficticios en una base NUEVA y VACÍA. Se niega a ejecutar si existe cualquier tabla, incluso vacía. No reinicia instalaciones existentes. El esquema nuevo incluye los cambios de db/migraciones/; esas migraciones sirven para actualizaciones posteriores.
6. Ejecuta `npm run dev` y visita http://127.0.0.1:3000/login. También puedes usar `npm start` sin el monitor de cambios.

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

Las pruebas, evidencias y documentación del arnés están en una carpeta independiente.

## Cuentas de demostración y uso local

Todas las cuentas del seed y las personas y datos de alumnos son ficticios. Son datos de demostración aceptados; **estas cuentas nunca deben usarse en internet**. Se usa bcrypt para contraseñas y AES-GCM/HMAC para usuarios.

| Usuario ficticio | Contraseña ficticia | Tutor ficticio |
|---|---|---|
| `tutor.garcia` | `Tutolify-Garcia1` | Prof. María Elena García Ruiz |
| `tutor.lopez` | `Tutolify-Lopez2` | Prof. Jorge Alberto López Díaz |
| `tutor.ramos` | `Tutolify-Ramos3` | Prof. Laura Patricia Ramos Soto |

La app está pensada para **127.0.0.1**. Antes de publicarla están pendientes HTTPS, cuentas reales y preparación del entorno de producción. Subir el código a Git no despliega la aplicación.
