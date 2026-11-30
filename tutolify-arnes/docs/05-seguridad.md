# 05 · Seguridad (reglas no negociables)

La confidencialidad de los datos de alumnos es una restricción del proyecto (R-05). Si una regla de aquí choca con la comodidad, gana la regla.

## 1. Credenciales
- **Contraseña:** hash con **bcrypt** (`bcryptjs`, coste ≥ 12). **Nunca** cifrado reversible. Se valida con `bcrypt.compare`. Esto cumple el objetivo del usuario ("validar credenciales sin exponer la contraseña") de forma más segura que desencriptar. Si el usuario insiste en cifrado reversible de contraseñas, **detente y pregunta**, explicando el riesgo.
- **Usuario:** se guarda **cifrado** con AES-256-GCM (`crypto` nativo de Node; IV aleatorio de 12 bytes por registro; se guarda IV‖TAG‖cifrado). Para buscar sin descifrar toda la tabla se guarda además `usuario_hash` = HMAC-SHA256(`HMAC_KEY`, usuario normalizado en minúsculas). El login: normalizar → HMAC → buscar fila → `bcrypt.compare` → (si procede) descifrar solo para mostrar o auditar.
- Comparaciones sensibles con `crypto.timingSafeEqual` cuando aplique. Para que el tiempo de respuesta no revele si el usuario existe, ejecuta siempre una comparación bcrypt (contra un hash "señuelo" si el usuario no existe).
- Política de bloqueo y sesión: ver D7 en `01-contexto.md`.

## 2. Inyección SQL
- **Todas** las consultas con parámetros (`?` con `execute`/`query` de `mysql2`). Prohibido concatenar o interpolar valores en SQL. Para nombres de columna u `ORDER BY` dinámicos, usar una lista blanca fija.
- Usuario MySQL de mínimo privilegio (ya configurado). `SELECT` con columnas explícitas (no `SELECT *`).
- `LIKE`: escapar `%` y `_` en la entrada del usuario.

## 3. Nada sensible hacia el navegador
- El servidor responde **solo** los campos que la pantalla necesita (DTOs explícitos). Nunca `password_hash`, `usuario_cifrado`, `usuario_hash`, claves, rutas de disco, ni ids internos de otros tutores.
- Lo que el tutor autorizado ve en pantalla (p. ej., el nombre de su alumno) inevitablemente viaja al navegador y es visible en sus herramientas de desarrollo: eso es correcto. Lo que no debe pasar es que viaje algo que el usuario no debería ver.
- Sesión en cookie `HttpOnly`, `SameSite=Strict`, `Secure` cuando haya HTTPS. Nada sensible en `localStorage`/`sessionStorage`/URLs/consola.
- Errores genéricos al cliente; detalle solo en el log del servidor (sin contraseñas ni claves).
- `Cache-Control: no-store` en respuestas y páginas privadas.

## 4. Autorización
- Cada ruta privada: middleware de autenticación + verificación de propiedad (el alumno/tutoría/canalización/ficha pertenece al tutor de la sesión). Recurso ajeno → **404**.
- El `tutor_id` se toma **de la sesión**, jamás del cuerpo o la URL.
- El campo `rol` existe, pero no hay rutas de administrador. Un middleware `requiereRol('tutor')` ya protege todo; el rol administrador se agregará después.

## 5. XSS / CSRF / cabeceras
- Mostrar datos con `textContent`; prohibido `innerHTML` con datos de usuario. CSP estricta con `helmet` (sin `unsafe-inline` en scripts: usa archivos `.js` externos; sin CDN: fuentes locales).
- CSRF: cookie `SameSite=Strict` **más** token por sesión que el frontend envía en un encabezado (`X-CSRF-Token`) en toda petición que modifique datos; el servidor lo valida.
- `helmet`, `x-powered-by` desactivado, `express-rate-limit` (login más estricto que la API general), límite de tamaño de JSON (p. ej. 100 KB), cabeceras de tipo correctas.

## 6. Archivos subidos (fichas)
- Hasta 800 MB: guardar por *streaming* a disco (`multer.diskStorage`), nunca en memoria ni en MySQL.
- Validar extensión **y** firma real (magic bytes: `%PDF`, `PK\x03\x04` para docx, `D0CF11E0` para doc, PNG `89504E47`, JPG `FFD8FF`). Nombre almacenado = UUID aleatorio + extensión validada. Carpeta `storage/fichas/` fuera de `public/` y fuera de cualquier ruta estática. Descarga solo con ruta autenticada y verificación de propiedad; `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`.
- Si el proceso falla o se aborta la carga, eliminar el archivo parcial.
- Límite configurable `MAX_UPLOAD_MB` (800 por defecto) para poder probarlo con valores pequeños.

## 7. Secretos y configuración
- `.env` con `DB_*`, `ENCRYPTION_KEY`, `HMAC_KEY`, `SESSION_SECRET`, etc.; incluido en `.gitignore`; `.env.example` sin valores reales. La app **no arranca** si faltan claves o miden menos de 32 bytes.
- Nunca registrar (log) contraseñas, claves, cookies ni tokens.

## 8. Auditoría
`bitacora_seguridad`: login correcto, login fallido, bloqueo, logout, acceso denegado a recurso ajeno (sin datos sensibles).

## 9. Revisión automática
`npm run scan` (parte del gate) busca: `SELECT *`, SQL concatenado o con `${}`, `innerHTML =`, `eval`/`new Function`, secretos incrustados. Cualquier hallazgo bloquea la HU.
