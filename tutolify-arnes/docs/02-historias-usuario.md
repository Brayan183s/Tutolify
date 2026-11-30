# 02 · Historias de usuario y pruebas obligatorias

Cada HU lista: la historia, los criterios (del Product Backlog y del Checklist del cliente) y las **pruebas obligatorias** con ID. El gate exige archivos `tests/api/huNN-*.test.mjs` y `tests/e2e/huNN-*.spec.mjs`; cada ID `T-HUNN-xx` debe aparecer en el nombre de al menos una prueba (por ejemplo `test('T-HU01-03 credenciales incorrectas ...')`). Puedes añadir más pruebas, nunca menos.

Orden: HU-00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10.

Convenciones de API (sugeridas, puedes ajustar sin romper pruebas): prefijo `/api`, JSON, errores `{ error }`. Páginas privadas bajo `/inicio`, `/alumnos`, etc., que redirigen a `/login` sin sesión. Recursos ajenos → 404.

---

## HU-00 · Fundaciones (no es del cliente; es tu base)
Objetivo: proyecto ejecutable, BD creada y poblada, diseño base y estructura segura.
- `npm install`, `.env` (con `npm run keys`), conexión a `tutolify` y `tutolify_test` con `codex_tutolify`.
- `db/schema.sql` (según `04`) y `db/seed.mjs` (datos de prueba, usuario cifrado, contraseña bcrypt). `npm run db:reset:test` y `npm run db:reset:main` funcionan.
- Sistema de diseño en `public/css/` (variables de `03`, componentes), fuentes locales, layout (cabecera + menú lateral) como plantilla reutilizable, plantilla de página login.
- `src/app.js` con helmet, sesión, límites, manejo de errores, servidor estático seguro.

Pruebas:
- T-HU00-01 (api) Conecta a la BD de pruebas y existen todas las tablas de `04`.
- T-HU00-02 (api) Tras el seed hay 3 tutores, 24 alumnos (8 por tutor), 5 carreras, 5 áreas, 2 roles.
- T-HU00-03 (api) En la tabla de usuarios ninguna contraseña está en claro (empieza con `$2`) y `usuario_cifrado` no contiene el texto del usuario; `usuario_hash` es de 64 hex.
- T-HU00-04 (api) El servidor responde con cabeceras de helmet y sin `X-Powered-By`.
- T-HU00-05 (e2e) `/login` carga, el fondo del body es `#F8F8F4` (color calculado) y no hay errores de consola.
- T-HU00-06 (api) `/.env`, `/src/app.js`, `/db/schema.sql`, `/storage/` devuelven 404.

---

## HU-01 · Inicio de sesión
**Historia:** Como tutor quiero iniciar sesión en Tutolify con mis credenciales con el objetivo de acceder de manera segura a la información de mis alumnos tutorados.

**Criterios:** campo usuario; campo contraseña; valida que ambos estén completos; credenciales correctas permiten el acceso; incorrectas muestran mensaje de error; no se accede sin autenticarse; al iniciar sesión se muestra la información del tutor.

**Pantalla:** `docs/referencias/wireframes/HU01.png` (y `HU1.png`). Etiqueta **"Usuario"** (no correo). Botón "Iniciar Sesión". Espacio para logo (placeholder).

**Reglas de entrada:** usuario 4–30 caracteres `[A-Za-z0-9._]`, sin espacios; contraseña mínimo 8 con mayúscula, minúscula y número (estas reglas se validan en el **alta**/seed; en el login solo se exige no vacío y longitud máxima 128 para evitar abusos). Mensaje de fallo **genérico**: "Usuario o contraseña incorrectos" (igual para usuario inexistente o clave errónea). Tras 5 fallos seguidos: cuenta bloqueada 15 min ("Cuenta bloqueada temporalmente. Intenta más tarde."). Sesión: cookie `HttpOnly`, `SameSite=Strict`, expira a los 30 min de inactividad. Cerrar sesión desde menú o desde el menú del usuario en la cabecera. Tiempos configurables por `.env` para poder probarlos (`LOCKOUT_MINUTES`, `SESSION_IDLE_MINUTES`; en pruebas se pueden poner en segundos con `*_SECONDS_TEST`).

Pruebas:
- T-HU01-01 (api) Login válido → 200, cookie de sesión con `HttpOnly` y `SameSite=Strict`; el cuerpo trae solo nombre del tutor (nada de hashes, ids de usuario internos, ni `usuario_cifrado`).
- T-HU01-02 (api) Contraseña incorrecta → 401 con mensaje genérico. Usuario inexistente → 401 con **el mismo** mensaje y tiempo de respuesta similar.
- T-HU01-03 (api) Campos vacíos / solo espacios / demasiado largos → 400 con mensaje por campo.
- T-HU01-04 (api) `GET /api/yo` sin sesión → 401; con sesión → datos del tutor.
- T-HU01-05 (api) 5 fallos seguidos bloquean; el 6.º intento con clave correcta sigue bloqueado; pasado el tiempo (configurable en prueba) vuelve a funcionar; un login correcto reinicia el contador.
- T-HU01-06 (api) Sesión expira por inactividad (tiempo reducido en prueba).
- T-HU01-07 (api) Logout destruye la sesión (la cookie vieja ya no sirve).
- T-HU01-08 (api) Batería de inyección SQL en usuario y contraseña (`' OR '1'='1`, `admin'--`, `"; DROP TABLE usuarios;--`, `' UNION SELECT ...`) → nunca 200; la tabla `usuarios` sigue intacta.
- T-HU01-09 (api) El usuario guardado es descifrable por el servidor (round-trip AES-GCM) y buscarlo por `usuario_hash` funciona; dos usuarios distintos tienen hash e IV distintos; manipular el texto cifrado falla (autenticación GCM).
- T-HU01-10 (e2e) Flujo feliz: escribir usuario/clave de `db/seed.mjs` → llega a `/inicio` y se ve el nombre del tutor.
- T-HU01-11 (e2e) Credenciales malas → mensaje de error visible y accesible (`role="alert"`); campos vacíos → mensajes bajo cada campo; el campo contraseña es `type=password`.
- T-HU01-12 (e2e) Visitar `/inicio` o `/alumnos` sin sesión → redirige a `/login`. Tras cerrar sesión, el botón "atrás" no muestra contenido privado (`Cache-Control: no-store`).
- T-HU01-13 (e2e) Inspección: tras el login, `document.cookie` no contiene la cookie de sesión; `localStorage`/`sessionStorage` no guardan datos sensibles; ninguna respuesta de red contiene las claves `password`, `hash`, `usuario_cifrado`, `usuario_hash`.

---

## HU-02 · Consultar lista de alumnos
**Historia:** Como tutor quiero consultar la lista de mis alumnos asignados con el objetivo de tener centralizada la información de mis tutorados.

**Criterios:** muestra los alumnos asignados al tutor; muestra información básica de cada uno; permite seleccionar un alumno; solo aparecen los del tutor autenticado; la lista carga al entrar a "Mis alumnos".

**Pantalla:** `HU02.png` y `PANTALLA PRINCIPAL.png`. Buscador "Buscar alumnos…", tabla (Nombre, información básica: número de control, carrera, semestre, grupo; Acción: **"Ver expediente"**). Inicio: tarjeta "Alumnos asignados" con el conteo real y botón de acceso rápido "Consultar mis alumnos".

Pruebas:
- T-HU02-01 (api) `GET /api/alumnos` devuelve solo los 8 alumnos del tutor autenticado; con el otro tutor, otros 8 distintos; sin sesión 401.
- T-HU02-02 (api) Cada alumno trae nombre, número de control, carrera, semestre y grupo (y no trae campos que la lista no necesita).
- T-HU02-03 (api) Búsqueda `?q=` filtra por nombre o número de control (sin distinguir mayúsculas/acentos) y solo dentro de los alumnos del tutor; `q` con `%`, `_`, comillas o 500 caracteres no rompe nada.
- T-HU02-04 (e2e) Al entrar a "Mis alumnos" se ven 8 filas; escribir en el buscador filtra; búsqueda sin resultados muestra "No se encontraron alumnos".
- T-HU02-05 (e2e) "Ver expediente" lleva al alumno correcto (comprobar nombre en destino).
- T-HU02-06 (e2e) El inicio muestra "Alumnos asignados = 8" y el botón de acceso rápido abre "Mis alumnos".
- T-HU02-07 (e2e) El otro tutor no ve ningún alumno del primero.

---

## HU-03 · Consultar expediente del alumno
**Historia:** Como tutor quiero consultar el expediente de un alumno con el objetivo de conocer su información personal y académica.

**Criterios:** acceso desde la lista; información personal (nombre completo, número de control, correo, teléfono); información académica (carrera, semestre, grupo); corresponde al alumno seleccionado; organizado.

**Pantalla:** `HU03.png`. Secciones "Información personal" e "Información académica". Botones: Editar información (→HU-05), Cargar ficha (→HU-04), Registrar tutoría (→HU-06), Ver historial (→HU-07), Canalizar alumno (→HU-08). El expediente también muestra (a medida que existan las HU) ficha cargada con enlace de descarga, últimas tutorías y canalizaciones (HU-09). Mientras una función no exista, su botón debe llevar a una página "En construcción" claramente marcada, nunca a un error; se reemplaza al construir la HU.

Pruebas:
- T-HU03-01 (api) `GET /api/alumnos/:id` de un alumno propio → 200 con los 7 campos correctos.
- T-HU03-02 (api) De un alumno de otro tutor → 404; id inexistente, `abc`, `-1`, `1 OR 1=1` → 404/400, nunca 500.
- T-HU03-03 (api) Sin sesión → 401.
- T-HU03-04 (e2e) Desde la lista, abrir el expediente muestra los datos del alumno elegido (comparar contra el seed).
- T-HU03-05 (e2e) Los 5 botones existen y navegan al destino esperado; "Regresar" vuelve a la lista.
- T-HU03-06 (e2e) Un texto con `<script>`/`<img onerror>` en el nombre (insertado vía BD de prueba) se muestra como texto, no se ejecuta.
- T-HU03-07 (e2e) Captura visual: secciones en tarjetas, jerarquía clara, sin desbordes a 1280 px y 390 px de ancho.

---

## HU-04 · Cargar ficha de identificación
**Historia:** (Backlog) registrar información personal del alumno; **(Checklist, versión vigente)** cargar la ficha de identificación previamente requisitada. **Decisión del cliente: se sube un archivo; no se capturan sus campos.**

**Criterios:** seleccionar al alumno; adjuntar la ficha; validar obligatorios; guardar; queda en BD y en disco; aparece después en el expediente.

**Pantalla:** `HU04.png`. Selector de alumno (precargado si se llega desde el expediente), "Seleccionar archivo" con "Archivo seleccionado: Ninguno", casilla obligatoria "Ficha previamente requisitada", botones Cancelar / Guardar ficha.

**Reglas:** tipos `.pdf .doc .docx .png .jpg .jpeg` verificando **firma real del archivo (magic bytes)**, no solo extensión; tamaño máximo **800 MB** (`MAX_UPLOAD_MB`, reducible en pruebas); guardado en `storage/fichas/` con nombre aleatorio (UUID), fuera de `public/`; en BD: nombre original (saneado), nombre almacenado, mime, tamaño, ruta relativa; subida por streaming a disco (multer `diskStorage`, nunca en memoria); si falla algo a medias, borrar el archivo huérfano; una ficha vigente por alumno (la anterior queda oculta con `eliminado_en`); descarga solo mediante ruta autenticada que verifique que el alumno es del tutor.

Pruebas:
- T-HU04-01 (api) Subida válida (PDF pequeño de prueba) → 201; existe fila en `fichas_identificacion` y el archivo en disco con nombre aleatorio distinto al original.
- T-HU04-02 (api) Sin alumno, sin archivo o sin casilla "requisitada" → 400 con mensaje claro y **sin** dejar archivo en disco.
- T-HU04-03 (api) Tipos no permitidos (`.exe`, `.js`, `.html`) → 415/400. Un `.exe` renombrado a `.pdf` → rechazado por firma.
- T-HU04-04 (api) Archivo mayor al límite (con `MAX_UPLOAD_MB=1` en prueba y archivo de 2 MB) → 413 y sin restos en disco.
- T-HU04-05 (api) Alumno de otro tutor → 404 y sin archivo guardado. Sin sesión → 401.
- T-HU04-06 (api) Nombre de archivo malicioso (`../../x.pdf`, `a<script>.pdf`, nombres con acentos/espacios/muy largos) → se guarda seguro, sin escribir fuera de `storage/fichas/`.
- T-HU04-07 (api) Descarga autenticada devuelve el mismo contenido (hash igual) con `Content-Disposition: attachment`; otro tutor → 404; `/storage/...` directo → 404.
- T-HU04-08 (api) Subir una segunda ficha deja una sola vigente; la anterior queda oculta.
- T-HU04-09 (e2e) Flujo completo en navegador: elegir alumno, adjuntar archivo, marcar casilla, guardar → mensaje de confirmación → la ficha aparece en el expediente → verificación SQL de que la fila existe.
- T-HU04-10 (e2e) Cancelar no guarda nada; validaciones visibles (sin archivo, sin casilla, tipo inválido).
- T-HU04-11 (e2e) "Archivo seleccionado" refleja el nombre elegido; contador "Expedientes" del inicio sube.

---

## HU-05 · Modificar información del alumno
**Historia:** Como tutor quiero modificar la información personal y académica de un alumno con el objetivo de mantener sus datos actualizados.

**Criterios:** editar información registrada; validar datos modificados; guardar cambios; mostrar confirmación; al volver a consultar aparecen los datos nuevos.

**Pantalla:** `HU05.png`. Campos con valor actual precargado: nombre completo, correo, teléfono; carrera (lista de las 5), semestre, grupo. Botones Cancelar / Guardar cambios. Número de control: solo lectura.

**Reglas de validación:**
- Nombre: 3–120 caracteres, letras (con acentos, ñ), espacios, `.`, `'`, `-`.
- **Correo (reglas de producción de un correo válido):** obligatorio; recortar espacios y pasar a minúsculas; máx. 254 en total y 64 antes de `@`; exactamente un `@`; parte local con `[a-z0-9._%+-]`, sin empezar/terminar en `.`, sin `..`; dominio con etiquetas `[a-z0-9-]` (no empiezan ni terminan en `-`), al menos un `.` y extensión final de 2+ letras; sin espacios. Rechazar: `a@b`, `@x.com`, `a..b@x.com`, `a@x..com`, `a b@x.com`, `a@x.c`. Esta misma función se reutiliza en cliente y servidor.
- Teléfono: exactamente 10 dígitos (se aceptan espacios/guiones al escribir y se normalizan).
- Carrera: debe ser una de las 5. Semestre: entero 1–12. Grupo: 1–10 caracteres alfanuméricos.

Pruebas:
- T-HU05-01 (api) `PUT /api/alumnos/:id` válido → 200 y los datos cambian realmente en BD y en un nuevo `GET`.
- T-HU05-02 (api) Tabla de correos: acepta `ana.lopez@itszn.edu.mx`, `A@B.CO` (normaliza a minúsculas), rechaza los 6 casos inválidos de arriba, uno de 255 caracteres y uno con espacios.
- T-HU05-03 (api) Nombre vacío/muy corto/con números o símbolos raros; teléfono con 9 u 11 dígitos o letras; carrera inexistente; semestre 0, 13, `abc`; grupo vacío o con símbolos → 400 con mensaje por campo y **nada** se modifica.
- T-HU05-04 (api) Alumno ajeno → 404; sin sesión → 401; intentar cambiar `numero_control` o `tutor_id` por la API se ignora o se rechaza.
- T-HU05-05 (api/e2e) (1) Nombres válidos con apóstrofo, guion y punto, como `D'Angelo-Pérez Jr.`, se guardan y devuelven idénticos mediante consultas parametrizadas. (2) Cargas SQL/XSS no válidas en nombre, correo, teléfono, grupo, carrera y semestre responden 400, sin cambios en la BD y con las tablas intactas. (3) El XSS almacenado se verifica mediante fixtures SQL controladas exclusivamente en `tutolify_test`, renderizadas como texto en pantalla; no se relajan las validaciones de la API para introducir esas fixtures.
- T-HU05-06 (e2e) Editar nombre, teléfono y semestre → "Guardar cambios" → confirmación visible → el expediente muestra los nuevos datos → verificación SQL.
- T-HU05-07 (e2e) Cancelar descarta cambios. Cada error de validación se muestra junto a su campo y el foco va al primer error.
- T-HU05-08 (e2e) El formulario carga los datos actuales; la lista de carreras tiene 5 opciones.

---

## HU-06 · Registrar entrevista o atención individual
**Historia:** Como tutor quiero registrar una sesión de tutoría con un alumno con el objetivo de documentar la atención proporcionada.

**Criterios:** seleccionar al alumno; elegir si es entrevista inicial o atención individual; registrar la fecha; registrar observaciones; el registro queda asociado al alumno y se consulta después en el expediente.

**Pantalla:** `HU06.png`. Alumno (lista), Tipo de atención (Entrevista inicial / Atención individual), Fecha de atención (`DD/MM/AAAA`, usa `input type=date`), Observaciones de la sesión (textarea). Botones Cancelar / Guardar registro. Además: **editar** y **eliminar (ocultar)** una tutoría registrada (D13) con confirmación en un diálogo propio (no `confirm()` del navegador).

**Reglas:** alumno propio obligatorio; tipo ∈ {`entrevista_inicial`,`atencion_individual`}; fecha válida y no futura; observaciones 5–2000 caracteres.

**Texto libre (aclaración del usuario):** observaciones y motivo admiten `<script>` y comillas como texto literal. Deben guardarse y devolverse idénticos mediante la API y mostrarse escapados en pantalla; comprobar con entradas reales, respetando las longitudes y demás validaciones de la HU.

Pruebas:
- T-HU06-01 (api) `POST /api/tutorias` válido → 201; fila asociada al alumno y al tutor correctos.
- T-HU06-02 (api) Falta alumno/tipo/fecha/observaciones; tipo inválido; fecha futura o `31/02/2026`; observaciones de 4 o 2001 caracteres → 400 sin guardar.
- T-HU06-03 (api) Alumno de otro tutor → 404; sin sesión → 401.
- T-HU06-04 (api) `PUT` edita y persiste; `DELETE` marca `eliminado_en` (la fila sigue en BD) y desaparece del historial; editar/eliminar una tutoría ajena → 404.
- T-HU06-05 (e2e) Flujo completo: abrir desde el expediente ("Registrar tutoría", alumno precargado) → llenar → guardar → confirmación → aparece en el historial/expediente → verificación SQL.
- T-HU06-06 (e2e) Cancelar no guarda; errores visibles junto a cada campo; contador "Tutorías registradas" del inicio sube.
- T-HU06-07 (e2e) Editar y eliminar con diálogo de confirmación funcionan; cancelar en el diálogo no elimina.

---

## HU-07 · Consultar historial de tutorías
**Historia:** Como tutor quiero consultar el historial de tutorías de un alumno con el objetivo de conocer su evolución y las situaciones que se han presentado.

**Criterios:** muestra tutorías registradas; fecha de cada registro; observaciones; ordenadas.

**Pantalla:** `HU07.png`. Selector de alumno, tabla (Fecha, Tipo, Observaciones), botón "Nueva atención" (→HU-06 con alumno precargado). Menú "Tutorías": sin alumno elegido, lista todas las tutorías del tutor (más reciente primero); con alumno elegido, filtra. Observaciones largas se truncan con "ver más".

Pruebas:
- T-HU07-01 (api) `GET /api/alumnos/:id/tutorias` devuelve solo del alumno, sin las ocultas, ordenadas por fecha descendente (desempate por id).
- T-HU07-02 (api) Alumno ajeno → 404; sin sesión → 401; alumno sin tutorías → lista vacía.
- T-HU07-03 (api) `GET /api/tutorias` solo del tutor autenticado.
- T-HU07-04 (e2e) Elegir alumno muestra sus tutorías con fecha en `DD/MM/AAAA`, tipo y observaciones, en orden.
- T-HU07-05 (e2e) Alumno sin registros muestra estado vacío con mensaje y botón "Nueva atención".
- T-HU07-06 (e2e) "Nueva atención" abre HU-06 con el alumno precargado; al guardar, el historial se actualiza.
- T-HU07-07 (e2e) Observaciones con HTML se muestran como texto.

---

## HU-08 · Canalización de alumno y descarga del formato
**Historia:** Como tutor quiero canalizar a un alumno hacia un servicio de apoyo especializado con el objetivo de solicitar la atención que requiere por parte de otra área de la institución.

**Criterios:** seleccionar alumno; seleccionar servicio/área; registrar motivo; guardar; queda en el expediente; generar el formato; **descargarlo en Word**; contiene la información registrada; listo para entregar al departamento.

**Pantallas:** `HU08.png`, `HU08_DESCARGA.png`. Formulario: Alumno, Área de apoyo (Psicología, Servicios médicos, Asesoría académica, Trabajo social, Becas), Motivo (textarea, 10–1000 caracteres). Estatus inicial `pendiente`; el tutor puede cambiarlo a `atendida` y de vuelta. Fecha = hoy. Vista previa del formato (**"INSTITUTO TECNOLÓGICO SUPERIOR ZACATECAS NORTE" / "FORMATO DE CANALIZACIÓN"**, corrige el "FROMATO" del wireframe) con Alumno, Área de apoyo, Motivo, Fecha; botones Regresar / Descargar Word. Menú "Canalizaciones": lista con alumno, área, fecha, estatus (insignia), acciones Ver formato / Editar / Eliminar (ocultar con confirmación) y botón Nueva canalización; filtro por estatus.

**Documento Word (`.docx`, generado con la librería `docx`):** encabezado institucional centrado, título, tabla o líneas con: Alumno (nombre y número de control), Carrera/Semestre/Grupo, Área de apoyo, Motivo, Fecha (`DD/MM/AAAA`), Tutor (nombre), y al pie dos líneas de firma ("Tutor" y "Recibe — Área de apoyo"). Nombre del archivo: `Canalizacion_<numero_control>_<AAAAMMDD>.docx`, saneado. Debe abrir sin error en Word.

**Texto libre (aclaración del usuario):** observaciones y motivo admiten `<script>` y comillas como texto literal. Deben guardarse y devolverse idénticos mediante la API y mostrarse escapados en pantalla; comprobar con entradas reales, respetando las longitudes y demás validaciones de la HU.

Pruebas:
- T-HU08-01 (api) `POST /api/canalizaciones` válido → 201, estatus `pendiente`, fecha de hoy, asociada al alumno/tutor.
- T-HU08-02 (api) Falta alumno/área/motivo; área inexistente; motivo de 9 o 1001 caracteres → 400 sin guardar.
- T-HU08-03 (api) Alumno ajeno → 404; sin sesión → 401; canalización ajena (ver/editar/eliminar/descargar) → 404.
- T-HU08-04 (api) `PUT` cambia área, motivo y estatus (`pendiente`↔`atendida`; otro valor → 400); `DELETE` oculta (fila sigue en BD).
- T-HU08-05 (api) `GET /api/canalizaciones/:id/formato.docx` → 200, `Content-Type` de Word, `Content-Disposition: attachment`; el archivo es un zip válido; su `word/document.xml` contiene nombre del alumno, número de control, área, motivo, fecha y "FORMATO DE CANALIZACIÓN" (usa `jszip`).
- T-HU08-06 (api) Caracteres especiales (acentos, `&`, `<`, comillas, saltos de línea) en el motivo no corrompen el `.docx`.
- T-HU08-07 (e2e) Flujo completo: expediente → "Canalizar alumno" → llenar → guardar → confirmación → aparece en el expediente y en "Canalizaciones" → verificación SQL.
- T-HU08-08 (e2e) Vista previa muestra los datos; "Descargar Word" dispara una descarga real (evento `download`) con el nombre esperado y contenido correcto.
- T-HU08-09 (e2e) Cambiar estatus a atendida actualiza la insignia; editar y eliminar con diálogo; filtro por estatus; contador "Canalizaciones" del inicio correcto.

---

## HU-09 · Centralización de información (transversal)
**Historia:** Como tutor quiero que la información de mis alumnos se encuentre centralizada en una sola plataforma con el objetivo de evitar utilizar documentos, hojas de cálculo o registros físicos dispersos.

**Criterios:** información personal y académica disponible; registros de tutoría asociados al alumno; canalizaciones parte del expediente; todo consultable desde un mismo expediente.

No añade pantallas nuevas: verifica la integración. El expediente (HU-03) debe reunir en una sola vista: datos personales, académicos, ficha cargada (descarga), tutorías (con enlace al historial) y canalizaciones (con estatus y enlace al formato). Pulir el menú "Expedientes" (lista de alumnos con indicadores de ficha / # tutorías / # canalizaciones) y el inicio (4 contadores reales).

Pruebas:
- T-HU09-01 (api) `GET /api/alumnos/:id/expediente` devuelve en una sola respuesta personal, académico, ficha vigente, tutorías visibles y canalizaciones visibles del alumno.
- T-HU09-02 (api) Integridad: no hay tutorías, canalizaciones ni fichas huérfanas; las claves foráneas rechazan insertar con alumno inexistente.
- T-HU09-03 (api) Los 4 contadores del inicio (`/api/inicio/resumen`) coinciden con consultas SQL independientes para cada tutor.
- T-HU09-04 (e2e) Recorrido integral con el tutor 1: crear ficha + tutoría + canalización a un alumno y ver las tres cosas en su expediente, sin salir de él para consultarlas; ocultar la tutoría y verificar que desaparece del expediente.
- T-HU09-05 (e2e) El menú "Expedientes" lista a los 8 alumnos con sus indicadores y abre el expediente correcto.
- T-HU09-06 (e2e) Los datos persisten tras recargar y tras cerrar e iniciar sesión de nuevo.

---

## HU-10 · Protección de información (transversal)
**Historia:** Como tutor quiero que mi información y la de mis alumnos se mantenga protegida con el objetivo de preservar la confidencialidad de los datos personales y académicos.

**Criterios:** acceso con autenticación; datos solo para usuarios autorizados; un tutor no accede a información ajena; se respetan los permisos; acceso directo a sección restringida rechazado.

Pruebas:
- T-HU10-01 (api) **Matriz de autorización:** para *cada* endpoint de la API (se enumeran por código) probar sin sesión → 401, tutor B sobre recurso de tutor A → 404, tutor A → éxito.
- T-HU10-02 (e2e) Acceso directo por URL a cada página privada sin sesión → `/login`; el tutor 2 abriendo por URL el expediente/edición/tutoría/canalización del tutor 1 → "No encontrado".
- T-HU10-03 (api) Rutas de administrador inexistentes (`/api/admin/*`, `/admin`) → 404; el campo `rol` no puede cambiarse desde ninguna API.
- T-HU10-04 (api) Batería de inyección SQL sobre **todos** los parámetros de texto, de ruta y de query de cada endpoint; ninguno responde 500 ni devuelve datos de más; las tablas siguen intactas.
- T-HU10-05 (api/e2e) Batería XSS (almacenado y reflejado): `<script>`, `<img onerror>`, `"><svg onload>` en todos los campos de texto → siempre escapado en pantalla.
- T-HU10-06 (api) Cabeceras: helmet activo (CSP, `X-Content-Type-Options`, `Referrer-Policy`), sin `X-Powered-By`, `Cache-Control: no-store` en respuestas privadas; cookie `HttpOnly` + `SameSite=Strict`.
- T-HU10-07 (api) CSRF: una petición que modifica datos sin el token/encabezado requerido → rechazada (403).
- T-HU10-08 (api) Limitador de peticiones activo en login y en API general; errores 500 simulados no exponen stack ni SQL.
- T-HU10-09 (e2e) Inspector: recorrer todo el sistema capturando todas las respuestas de red; ninguna contiene las claves `password`, `password_hash`, `usuario_cifrado`, `usuario_hash`, `tutor_id` de otros tutores, rutas de disco (`storage`), ni mensajes SQL.
- T-HU10-10 (api) Auditoría: la tabla `bitacora_seguridad` registra login correcto, fallido, bloqueo y logout (sin guardar contraseñas).
- T-HU10-11 (gate) `npm run scan` sin hallazgos (SELECT *, SQL concatenado, innerHTML, eval, secretos en código).
- T-HU10-12 (api) Verificación de BD: ninguna contraseña en claro; ningún usuario en claro; dump de la tabla `usuarios` no revela credenciales.
