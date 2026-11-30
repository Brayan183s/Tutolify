# PREGUNTAS.md — buzón de dudas de Codex hacia el usuario

Codex: si te falta contexto, hay contradicción o una decisión con consecuencias, escríbela abajo y **detente** hasta que el usuario responda en el chat. El gate no aprueba mientras haya preguntas abiertas.

Formato: `- [ ] HU-XX · Pregunta · Opciones que consideras · Mi recomendación`
Al recibir respuesta, muévela a *Respondidas* como `- [x] … → Respuesta: …`

## Preguntas abiertas









## Respondidas

- [x] HU-10 · Depuración, paso 3: tests/helpers/api.mjs:32 y evidencias/separacion/comprobar-web-sola.mjs:83 leen docs/CREDENCIALES_PRUEBA.md. ¿Autorizas sustituir exclusivamente la lectura y el análisis de esa tabla Markdown por la lectura de las mismas cuentas ficticias declaradas en db/seed.mjs, sin modificar el seed ni retirar o relajar aserciones? · Opciones: adaptar ambos lectores o mantener la depuración detenida · Recomendación: adaptar ambos lectores y guardar SHA-256 y diff. → Respuesta del usuario: sí autoriza ambos cambios; conservar seed y aserciones.

- [x] HU-10 · Depuración, pasos 1 y 8: git pull --ff-only avanzó a un commit remoto que eliminó el README raíz. ¿Autorizas crear un README raíz nuevo que contenga únicamente la sección Estructura del repositorio con las dos carpetas? · Opciones: crear solo la nueva sección o restaurar el texto anterior y añadir la sección · Recomendación: crear únicamente la sección nueva para respetar la eliminación remota. → Respuesta del usuario: sí autoriza ambos cambios; conservar seed y aserciones.

- [x] HU-10 · Separación: tests/helpers/api-inventory.mjs:19 y :23 leen src/app.js y src/routes mediante fs.readFile relativo al arnés. La autorización actual solo permite modificar rutas de importación en tests. ¿Autorizas adaptar también esas rutas de lectura a APP_DIR, y las demás rutas de acceso a archivos de la web que lo requieran en tests/helpers, conservando todas las comprobaciones y documentando SHA-256 y diff? · Opciones: ampliar únicamente esta autorización de rutas, o mantener la separación detenida · Recomendación: autorizar esas adaptaciones de rutas sin cambiar ninguna aserción. → Respuesta del usuario (2026-11-30): autorizado adaptar APP_DIR en imports y lecturas de archivos de la web en tests/helpers, tests/api y tests/e2e; conservar todas las aserciones, SHA-256 y diff por archivo, inventario exacto de 24 endpoints y mismos conteos finales.

- [x] HU-10 · Auditoría final: actualización automática de `.gate/estado.json` al aprobar el gate. → Respuesta del usuario (2026-11-30): permite exclusivamente la actualización automática mediante el gate; prohíbe editar, restaurar o manipular el estado a mano. Ordena guardar copia en el respaldo antes del gate y comprobar al terminar que las 11 HU sigan APROBADAS y solo cambien las fechas de las HU cuyo gate se haya ejecutado. Cualquier otra diferencia se reportará como incidente. Regla 1.3 de docs/08 y Decisiones tomadas de PROGRESS.md actualizadas.

- [x] HU-05 · Validación estricta frente a payloads SQL/XSS. → Respuesta del usuario (2026-11-29): confirma opción A. Precisar T-HU05-05 conservando el ID: nombres válidos con apóstrofo, guion y punto se guardan idénticos; payloads inválidos en los seis campos devuelven 400 sin cambios ni daños a tablas; XSS almacenado mediante fixtures SQL de tutolify_test. En HU-06 y HU-08, observaciones y motivo son texto libre: se guardan etiquetas y comillas tal cual por la API y se muestran escapadas, comprobándolo con entradas reales.

- [x] HU-01 · Separadores Windows y tolerancia CRLF del gate. → Respuesta del usuario (2026-11-29): reemplazó scripts/gate.mjs por una versión corregida por el autor del arnés; corrige las rutas de regresión e2e y tolera CRLF. Ordena no modificarlo, volver a ejecutar el gate de HU-01 y continuar si aprueba. Versión nueva leída; no se ha modificado.

- [x] HU-01 · Error propio del localizador de T-HU01-10 tras cambiar el nombre del botón de «Abrir menú» a «Cerrar menú». → Respuesta del usuario (2026-11-29): autorizó el localizador estable `button[aria-controls="menu-lateral"]` y las comprobaciones de ambos nombres, conservando expansión y foco tras Escape; pidió registrar «error propio de la prueba, no cambio de requisito». Corrección aplicada. También autorizó actualizar la regla 3 para corregir errores demostrables de las pruebas propias sin quitar ni relajar comprobaciones. Gate y escaneo permanecen intactos.

- [x] HU-00 · Acceso denegado a `tutolify_test` (1044) y consulta del plugin sin permisos (1142). → Respuesta del usuario (2026-11-29): creó `tutolify_test`, concedió los permisos previstos a `codex_tutolify` para localhost y 127.0.0.1, indicó literalmente `<plugin>` y ordenó continuar sin volver a consultar `mysql.user`. Verificación: conexión a `tutolify_test` correcta, base vacía. El nombre real del plugin queda no confirmado, sin bloquear el trabajo autorizado.

- [x] HU-00 · MySQL rechazaba las credenciales de `.env` con ERROR 1045 para `codex_tutolify`. → Respuesta del usuario (2026-11-29): restableció la contraseña en MySQL y actualizó `.env`; pidió reintentar ambas conexiones y continuar HU-00. Verificación: autenticación y acceso a `tutolify` correctos; el acceso a `tutolify_test` queda como pregunta independiente de permisos.
