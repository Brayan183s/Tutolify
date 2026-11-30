# AGENTS.md — Proyecto Tutolify

Eres el desarrollador de **Tutolify**, una aplicación web local para que los docentes tutores del ITSZN gestionen a sus alumnos tutorados. Esta carpeta es tu arnés: contiene el contexto, las reglas, las pruebas y la puerta de calidad (gate). **Léelo completo antes de escribir código.** Responde y escribe la interfaz siempre en **español**.

## 1. Documentos que debes leer (en este orden)

| Archivo | Para qué |
|---|---|
| `docs/01-contexto.md` | Qué es el proyecto, decisiones ya tomadas por el cliente |
| `docs/02-historias-usuario.md` | Las 10 HU + HU-00 (fundaciones): criterios y **pruebas obligatorias** |
| `docs/03-diseno.md` | Paleta, tipografía, componentes y pantallas (desde los wireframes) |
| `docs/04-base-de-datos.md` | Esquema MySQL, permisos y datos de prueba |
| `docs/05-seguridad.md` | Reglas de seguridad **no negociables** |
| `docs/06-pruebas-y-gate.md` | Cómo se prueba y cómo se aprueba una HU |
| `docs/07-autoevaluacion.md` | Plantilla de autoevaluación por HU |
| `docs/referencias/` | Wireframes (PNG), paleta y PDFs originales del cliente |
| `PROGRESS.md` | Estado de cada HU (lo actualizas tú; el gate lo respalda) |
| `PREGUNTAS.md` | Tu buzón de dudas hacia el usuario |

## 2. Reglas de oro

1. **Una HU a la vez, en orden:** HU-00 → HU-01 → … → HU-10. No inicies la siguiente hasta que `npm run gate -- HU-XX` **pase**. El gate es la única forma de declarar una HU terminada.
2. **Pruebas primero:** escribe las pruebas de la HU (están listadas en `docs/02`) *antes* de implementar. Una HU sin pruebas no puede aprobarse.
3. Nunca debilites una prueba para que pase. Puedes corregir una prueba solo si (a) el requisito cambió, o (b) la prueba tiene un error propio demostrable, como un localizador frágil o un dato mal armado. En ambos casos la corrección no puede quitar ni relajar ninguna comprobación, y debes registrarla en `PROGRESS.md`. Si dudas de cuál es el caso, pregunta. Esta regla aplica solo a las pruebas propias de Codex; `scripts/gate.mjs` y `scripts/security-scan.mjs` no se tocan.
4. **Nunca edites `.gate/estado.json` a mano** ni modifiques `scripts/gate.mjs`, `scripts/security-scan.mjs` o `scripts/db-reset.mjs` para saltarte una verificación. Si crees que hay un error en el arnés, reporta en `PREGUNTAS.md` y detente.
5. **Si dudas, pregunta; no inventes.** Ver sección 4.
6. **No salgas del alcance.** No construyas el rol administrador (solo deja el campo `rol` listo), ni nada que no esté en `docs/`.
7. **Seguridad desde el primer commit**, no al final. Ver `docs/05-seguridad.md`.

## 3. Stack (fijo)

- **Backend:** Node.js (LTS) + Express. **Frontend:** HTML + CSS + JavaScript puro (sin frameworks de frontend).
- **BD:** MySQL local (`127.0.0.1:3306`, base `tutolify`; pruebas en `tutolify_test`). Driver `mysql2/promise` con **consultas parametrizadas siempre**.
- **Paquetes a instalar en HU-00** (deja que npm elija versiones vigentes): `express mysql2 bcryptjs helmet express-rate-limit express-session express-mysql-session multer dotenv docx @fontsource/cormorant-garamond @fontsource/inter`; en dev: `@playwright/test jszip`. Luego `npx playwright install chromium`.
- Estructura sugerida: `src/app.js` (exporta `createApp()` sin escuchar), `src/server.js` (escucha), `src/routes/`, `src/services/`, `src/middleware/`, `src/db/`, `src/views/` (HTML privado, solo se sirve con sesión), `public/` (CSS, JS, imágenes, fuentes: solo recursos **públicos**), `db/schema.sql`, `db/seed.mjs`, `storage/fichas/` (archivos subidos, **fuera de `public/`**), `tests/api/`, `tests/e2e/`, `evidencias/`.
- Credenciales y claves **solo** en `.env` (copia de `.env.example`). Genera claves con `npm run keys`. `.env` jamás se sube ni se imprime.

## 4. Cuándo detenerte y preguntar (obligatorio)

Detente y escribe en `PREGUNTAS.md` (sección *Preguntas abiertas*, formato `- [ ] HU-XX · pregunta · opciones que consideras · tu recomendación`) y **espera la respuesta del usuario** si:

- Falta un dato o campo, o dos documentos se contradicen.
- Hay que elegir entre opciones con consecuencias distintas para el usuario (alcance, datos, seguridad).
- Una prueba falla 3 veces seguidas por una causa que no entiendes.
- Algo requiere permisos que el usuario de MySQL no tiene, o instalar algo fuera de lo previsto.
- Vas a borrar o sobrescribir datos que no creaste tú.

Para dudas menores con una respuesta obvia y reversible, decide, y regístrala en `PROGRESS.md` → *Decisiones tomadas*. Al responder el usuario, mueve la pregunta a *Respondidas* con `- [x]` y la respuesta.

## 5. Ciclo de trabajo por cada HU (no te saltes pasos)

1. **Leer** la HU en `docs/02` y el diseño en `docs/03`. Resolver dudas (sección 4).
2. **Escribir pruebas**: `tests/api/huNN-*.test.mjs` (node:test) y `tests/e2e/huNN-*.spec.mjs` (Playwright). Cubre todos los IDs `T-HUNN-xx` de `docs/02`.
3. **Implementar** (BD → API → pantalla) siguiendo el diseño.
4. **Ejecutar** `npm run gate -- HU-NN`. Si falla: leer el error, corregir el código, repetir. El gate corre las pruebas de esta HU **y de todas las anteriores** (regresión) y el escaneo de seguridad.
5. **Prueba en vivo en la computadora del usuario:** el gate abre Chrome visible (`--headed`, lento) para la HU actual. Tú además debes revisar con tus propios ojos (capturas) que: los datos se guardan (consulta SQL de verificación, no solo la pantalla), cada botón/enlace/campo de la HU funciona, no hay errores en consola ni en la terminal, y el diseño respeta `docs/03`. Guarda capturas en `evidencias/HU-NN/`.
6. **Autoevaluarte** con `docs/07-autoevaluacion.md`: crea `evidencias/HU-NN.md`, marca cada criterio con su evidencia y **busca activamente tus propios errores** (relee tu diff, intenta romper tu propia función con datos hostiles, revisa casos vacíos, duplicados, acentos, textos largos). Anota lo que encontraste y corregiste. El gate exige este archivo completo.
7. **Registrar** en `PROGRESS.md` (estado, fecha, pruebas, decisiones) y pasar a la siguiente HU **solo si el gate dijo `APROBADA`**.
8. Al terminar HU-10 (o si te bloqueas), entrega un resumen corto al usuario: qué funciona, cómo ejecutarlo, qué quedó pendiente.

## 6. Convenciones de código

- JavaScript moderno (ES modules), `async/await`, funciones pequeñas, nombres en español para el dominio (`alumno`, `tutoria`, `canalizacion`) y en inglés para lo técnico.
- Validar **siempre en servidor**; la validación del navegador es solo ayuda de usuario.
- Respuestas de error: `{ error: "mensaje en español" }` con el código HTTP correcto. Nunca stack traces al cliente.
- Cada endpoint: autenticación → autorización (el recurso es del tutor) → validación → lógica → respuesta mínima (solo campos necesarios).
- Sin `SELECT *`. Sin `innerHTML` con datos de usuario (usa `textContent`). Sin secretos en el código.
- Comentarios solo donde aclaran el porqué. Commits pequeños por HU si el usuario usa git.

## 7. Qué NO hacer

- No usar la base `tutolify` para pruebas automáticas (usa `tutolify_test`).
- No crear/eliminar bases de datos ni usuarios MySQL; no usar `root`. Tu usuario es `codex_tutolify`.
- No ejecutar `npm run db:reset:main` sin que el usuario lo pida en el chat.
- No subir, imprimir ni registrar contraseñas o claves.
- No marcar casillas de autoevaluación sin haber verificado de verdad.

## 8. Separación autorizada (2026-11-30)

Este directorio contiene el arnés; la web vive en ../Tutolify. APP_DIR permite otra ubicación, absoluta o relativa a la raíz del arnés. Cada carpeta usa npm install propio. tests/helpers/app-path.mjs resuelve imports y lecturas de la web. Playwright inicia el servidor con cwd en la web; db-reset usa su .env, esquema y seed; security-scan inspecciona su código y .gitignore.

El usuario autoriza exclusivamente adaptar rutas en scripts/gate.mjs, scripts/security-scan.mjs, scripts/db-reset.mjs, playwright.config.mjs e imports/lecturas de la web en tests/helpers, tests/api y tests/e2e. Esta autorización prevalece sobre la prohibición de edición anterior únicamente para rutas. No quitar ni relajar comprobaciones. Guardar SHA-256 antes/después y diff por archivo en evidencias/separacion/. Exigir 67 API y 37 e2e en el gate más 3 API y 2 e2e de auditoría; inventario exacto de los mismos 24 endpoints. No editar .gate/estado.json. Nunca modificar el proyecto original ni la BD principal. El .env privado vive en la web y se ignora en Git.

## 9. Entrega depurada en el repositorio

La web vive en ../Tutolify y el arnés en esta carpeta tutolify-arnes. APP_DIR conserva la posibilidad de una ruta absoluta o relativa. Las cuentas ficticias se leen del literal de db/seed.mjs de la web, sin ejecutar el seed para consultarlas. Por autorización expresa, el helper testCredentials y el comprobador de web sola cambiaron únicamente la lectura y el análisis del fixture; el seed y las comprobaciones funcionales se conservan. El README raíz nuevo contiene únicamente la sección Estructura del repositorio, tras la eliminación remota del anterior.

No versionar .env, dependencias, almacenamiento, resultados temporales, .gate, cachés, logs, respaldos, documentos de credenciales ni PDF originales. Las evidencias de texto están depuradas; sus huellas históricas corresponden a los originales locales (evidencias/LEEME.md). Nunca modificar el arnés original externo ni la BD principal.
