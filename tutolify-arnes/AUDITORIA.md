# Informe de auditoría — Tutolify

Fecha: 2026-11-30 (America/Mexico_City) · Node: v24.22.3 LTS · MySQL: 26.10.0 · Autor: Codex

## 1. Veredicto

LISTO CON RESERVAS.
Las 11 HU siguen APROBADAS; pasan 70 pruebas API y 39 e2e; se corrigió un bug bajo con prueba roja y gate completo.
Quedan la apertura/maquetación en Word nativo y reservas de legibilidad/contraste no textual del diseño aprobado; la principal y el arnés están intactos.

## 2. Resumen de números

| Concepto | Resultado |
|---|---|
| API existentes | 67/67 en gate inicial, posterior a corrección y final |
| API nuevas | 3/3; total API comprobado: 70/70 (gate + suite de auditoría) |
| e2e existentes | 37/37 en los tres gates completos |
| e2e total | 39/39 en una única corrida de regresión completa, incluidas 2 nuevas |
| Pruebas nuevas de auditoría | 5: T-AUD-01…05; 3 API y 2 e2e |
| Hallazgos de producto | Crítico 0 · Alto 0 · Medio 0 · Bajo 1 |
| Bugs corregidos / abiertos | 1 / 0 |
| Mejoras propuestas / implementadas | 10 / 0 |
| Capturas del recorrido | 73, más capturas de segmentos de fecha y diagnóstico; índice: capturas.json |
| Incidentes de integridad | 0 |

Evidencia: `evidencias/auditoria/gate-linea-base-local.log`, `gate-correccion-AUD02.log`, `gate-final.log`, `api-auditoria-02.log`, `recorrido-headed-final.log` y `e2e-regresion-completa.log`. Los logs de gates incluyen 67 API, 34 e2e previas y 3 e2e HU-10 visibles. La corrida completa e2e incluye las dos nuevas. No se confunde número de pruebas con número de aserciones.

## 3. Integridad del arnés y de lo ya hecho

Respaldo: `../tutolify-respaldo-20261130-0957`. Se copiaron y verificaron por SHA-256 698 archivos, cero diferencias, excluyendo node_modules, storage y test-results. El proyecto no tiene Git: no aplica commit/etiqueta pre-auditoria. El respaldo incluye configuración local; contiene secretos y debe mantenerse privado.

| Archivo | SHA-256 inicial | SHA-256 final |
|---|---|---|
| scripts/gate.mjs | d089b8063e3d638f3a669b50d09f0cf54cbfba08b4a26840a3edaf7089944c3c | d089b8063e3d638f3a669b50d09f0cf54cbfba08b4a26840a3edaf7089944c3c |
| scripts/security-scan.mjs | e66f3f63850a1ad05616d27ff6a8f2e522a8984ceff32fd50ad3ba0f7fff671e | e66f3f63850a1ad05616d27ff6a8f2e522a8984ceff32fd50ad3ba0f7fff671e |
| scripts/db-reset.mjs | 85e563662712ee2fe48b87026efaf56d5f2b52aadf3e6948f418bdbfaf6f0cf5 | 85e563662712ee2fe48b87026efaf56d5f2b52aadf3e6948f418bdbfaf6f0cf5 |
| playwright.config.mjs | 0a8ceea47ac610e339cbb02397435d63fb3a7aaf0b63c2be1147c3686f10a8aa | 0a8ceea47ac610e339cbb02397435d63fb3a7aaf0b63c2be1147c3686f10a8aa |
| AGENTS.md | 5fdb93e5484a151df882137a7471615ed21bf87bbe2494006fd87fdd35c84b3e | 5fdb93e5484a151df882137a7471615ed21bf87bbe2494006fd87fdd35c84b3e |

También permanecen idénticos el `gate.mjs` de la raíz, `package.json`, `package-lock.json` y `.env`. Los 22 archivos de pruebas HU existentes mantienen su SHA-256 exacto: no se quitó ni relajó ninguna comprobación.

| HU | API antes | API después | e2e antes | e2e después |
|---|---|---|---|---|
| HU-00 | 6 | 6 | 1 | 1 |
| HU-01 | 9 | 9 | 4 | 4 |
| HU-02 | 4 | 4 | 4 | 4 |
| HU-03 | 3 | 3 | 4 | 4 |
| HU-04 | 10 | 10 | 3 | 3 |
| HU-05 | 5 | 5 | 4 | 4 |
| HU-06 | 4 | 4 | 3 | 3 |
| HU-07 | 3 | 3 | 4 | 4 |
| HU-08 | 6 | 6 | 4 | 4 |
| HU-09 | 5 | 5 | 3 | 3 |
| HU-10 | 12 | 12 | 3 | 3 |
| Total | 67 | 67 | 37 | 37 |

Las cinco pruebas nuevas están en archivos `auditoria-*`, separados del conteo HU y de la selección del gate. La aclaración expresa del usuario se incorporó en docs/08 punto 1.3, PROGRESS.md y PREGUNTAS.md. Antes de cada gate válido se guardó una copia adicional del estado en el respaldo: `estado-antes-gate-auditoria.json`, `estado-antes-gate-correccion-AUD02.json`, `estado-antes-gate-final.json`. No se editó, restauró ni manipuló el estado a mano.

| Cambio de estado | Antes | Después | Evaluación |
|---|---|---|---|
| HU-10.fecha | 2026-11-30T15:53:55.368Z | 2026-11-30T16:36:22.181Z | Permitido: escritura automática del gate |

Resultado: **11/11 APROBADAS; solo cambió la fecha de HU-10**. No se ejecutaron gates de otras HU. Cero preguntas abiertas. Comparación íntegra: `evidencias/auditoria/integridad-final.json`.

**Principal tutolify sin modificaciones:** confirmado. Huellas de contenido de sus once tablas y huella del esquema iguales antes/después, incluidas sesiones y bitácora. Solo se ejecutaron SELECT sobre la principal mediante conexión directa, sin iniciar su aplicación ni un almacén de sesiones. Datos sensibles no se volcaron: se guardaron conteos y huellas. Evidencia: bd-inicial.json, bd-final.json y consultas-bd-inicial/final.json.

## 4. Cumplimiento por HU

Cada casilla del checklist original se reproduce en una fila. Se revisaron sus tres páginas renderizadas y todos los wireframes; la correspondencia de estructura se amplía debajo. Evidencias relativas a `evidencias/auditoria/`; pruebas históricas repetidas en los gates y en la regresión.

| HU | Criterio | Estado | Evidencia |
|---|---|---|---|
| HU-00 | Node LTS, dependencias fijadas, npm install → env → keys → reset de pruebas → dev | Cumple | arranque.json y arranque-*.log; copia aislada eliminada; versiones coinciden con lock |
| HU-00 | Conexión a ambas bases, esquema/seed, 3 tutores, 24 alumnos y catálogos | Cumple | T-HU00-01/02; bd-inicial/final.json; solo SELECT en principal |
| HU-00 | Reset de principal funciona en ejecución | Parcial | No ejecutado por prohibición expresa; guardas del script revisadas; db:reset:test sí ejecutado |
| HU-00 | Diseño base local, fuentes, helmet, sesión y recursos privados | Cumple | T-HU00-03…06; login a tres anchos; contraste.json |
| HU-01 | Existe un campo para ingresar usuario. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-01 | Existe un campo para ingresar contraseña. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-01 | El sistema valida que ambos campos estén completos. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-01 | Las credenciales correctas permiten iniciar sesión. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-01 | Las credenciales incorrectas muestran un mensaje de error. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-01 | No se puede acceder al sistema sin autenticarse. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-01 | Al iniciar sesión correctamente se muestra la información correspondiente al tutor. | Cumple | T-HU01-01…13; T-AUD-01 pasos 1, 9, 11; login-390/768/1280.png |
| HU-02 | Se muestra la lista de alumnos asignados al tutor. | Cumple | T-HU02-01…07; T-AUD-01 paso 2; alumnos-390/768/1280.png |
| HU-02 | Cada alumno muestra su información básica. | Cumple | T-HU02-01…07; T-AUD-01 paso 2; alumnos-390/768/1280.png |
| HU-02 | El tutor puede seleccionar un alumno de la lista. | Cumple | T-HU02-01…07; T-AUD-01 paso 2; alumnos-390/768/1280.png |
| HU-02 | Solo aparecen alumnos asignados al tutor autenticado. | Cumple | T-HU02-01…07; T-AUD-01 paso 2; alumnos-390/768/1280.png |
| HU-02 | La lista se carga correctamente al ingresar al apartado de alumnos. | Cumple | T-HU02-01…07; T-AUD-01 paso 2; alumnos-390/768/1280.png |
| HU-03 | Se puede acceder al expediente desde la lista de alumnos. | Cumple | T-HU03-01…07; T-AUD-01 paso 3; expediente-vacio-390/768/1280.png |
| HU-03 | Se muestra la información personal del alumno. | Cumple | T-HU03-01…07; T-AUD-01 paso 3; expediente-vacio-390/768/1280.png |
| HU-03 | Se muestra la información académica disponible. | Cumple | T-HU03-01…07; T-AUD-01 paso 3; expediente-vacio-390/768/1280.png |
| HU-03 | La información corresponde al alumno seleccionado. | Cumple | T-HU03-01…07; T-AUD-01 paso 3; expediente-vacio-390/768/1280.png |
| HU-03 | El expediente se visualiza correctamente y de forma organizada. | Cumple | T-HU03-01…07; T-AUD-01 paso 3; expediente-vacio-390/768/1280.png |
| HU-04 | Se puede seleccionar al alumno correspondiente. | Cumple | T-HU04-01…11; T-AUD-01 paso 5 y T-AUD-04/05; ficha-390/768/1280.png |
| HU-04 | El sistema permite cargar la ficha de identificación previamente requisitada. | Cumple | T-HU04-01…11; T-AUD-01 paso 5 y T-AUD-04/05; ficha-390/768/1280.png |
| HU-04 | Se validan los campos obligatorios. | Cumple | T-HU04-01…11; T-AUD-01 paso 5 y T-AUD-04/05; ficha-390/768/1280.png |
| HU-04 | La información se guarda correctamente. | Cumple | T-HU04-01…11; T-AUD-01 paso 5 y T-AUD-04/05; ficha-390/768/1280.png |
| HU-04 | La información queda almacenada en la base de datos. | Cumple | T-HU04-01…11; T-AUD-01 paso 5 y T-AUD-04/05; ficha-390/768/1280.png |
| HU-04 | La información guardada aparece posteriormente en el expediente del alumno. | Cumple | T-HU04-01…11; T-AUD-01 paso 5 y T-AUD-04/05; ficha-390/768/1280.png |
| HU-05 | Se puede seleccionar al alumno que se desea modificar. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | Se muestra la información previamente registrada. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | Se puede editar la información personal. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | Se puede editar la información académica. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | Los datos modificados son validados antes de guardarse. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | Los cambios se guardan correctamente. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | El sistema muestra una confirmación después de actualizar. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-05 | Al volver a consultar el expediente aparecen los datos actualizados. | Cumple | T-HU05-01…08; T-AUD-01 paso 4; editar-alumno y editar-error a tres anchos |
| HU-06 | Se puede seleccionar al alumno. | Cumple | T-HU06-01…07; T-AUD-01 paso 6; T-AUD-02; registrar/editar-tutoria a tres anchos |
| HU-06 | Se puede indicar si el registro corresponde a una entrevista inicial o atención individual. | Cumple | T-HU06-01…07; T-AUD-01 paso 6; T-AUD-02; registrar/editar-tutoria a tres anchos |
| HU-06 | Se pueden registrar las observaciones o información de la sesión. | Cumple | T-HU06-01…07; T-AUD-01 paso 6; T-AUD-02; registrar/editar-tutoria a tres anchos |
| HU-06 | Los datos de la atención se guardan correctamente. | Cumple | T-HU06-01…07; T-AUD-01 paso 6; T-AUD-02; registrar/editar-tutoria a tres anchos |
| HU-06 | El registro queda asociado al alumno seleccionado. | Cumple | T-HU06-01…07; T-AUD-01 paso 6; T-AUD-02; registrar/editar-tutoria a tres anchos |
| HU-06 | El registro puede consultarse posteriormente en el expediente. | Cumple | T-HU06-01…07; T-AUD-01 paso 6; T-AUD-02; registrar/editar-tutoria a tres anchos |
| HU-07 | Se muestran las tutorías registradas del alumno. | Cumple | T-HU07-01…07; T-AUD-01 paso 6; historial, historial-vacio y tutorias-general a tres anchos |
| HU-07 | Cada registro muestra su fecha. | Cumple | T-HU07-01…07; T-AUD-01 paso 6; historial, historial-vacio y tutorias-general a tres anchos |
| HU-07 | Cada registro muestra las observaciones correspondientes. | Cumple | T-HU07-01…07; T-AUD-01 paso 6; historial, historial-vacio y tutorias-general a tres anchos |
| HU-07 | Los registros pertenecen al alumno seleccionado. | Cumple | T-HU07-01…07; T-AUD-01 paso 6; historial, historial-vacio y tutorias-general a tres anchos |
| HU-07 | Las tutorías aparecen de forma ordenada. | Cumple | T-HU07-01…07; T-AUD-01 paso 6; historial, historial-vacio y tutorias-general a tres anchos |
| HU-07 | El historial permite identificar las atenciones anteriores del alumno. | Cumple | T-HU07-01…07; T-AUD-01 paso 6; historial, historial-vacio y tutorias-general a tres anchos |
| HU-08 | Se puede seleccionar al alumno que será canalizado. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | Se puede seleccionar el servicio o área de apoyo. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | Se puede registrar el motivo de la canalización. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | La canalización se guarda correctamente. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | La canalización queda asociada al expediente del alumno. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | Se puede generar el formato de canalización. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | Se puede descargar el formato en un archivo Word. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | El documento contiene la información registrada. | Cumple | T-HU08-01…09; T-AUD-01 paso 7; canalizacion-auditoria.docx; formato a tres anchos |
| HU-08 | El documento queda listo para entregarse al departamento correspondiente. | Parcial | ZIP/CRC, OOXML y python-docx correctos; apertura y maquetación Word nativo pendientes |
| HU-09 | La información personal de los alumnos está disponible en la plataforma. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | La información académica está disponible en la plataforma. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | Los registros de tutoría están almacenados en el sistema. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | Los registros de tutoría están asociados al alumno correspondiente. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | Las canalizaciones están almacenadas en el sistema. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | Las canalizaciones forman parte del expediente correspondiente. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | La información puede consultarse desde un mismo expediente. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-09 | No es necesario depender de registros externos para consultar la información almacenada en Tutolify. | Cumple | T-HU09-01…06; T-AUD-01 pasos 3…8; expedientes a tres anchos |
| HU-10 | El acceso al sistema requiere autenticación. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | Un usuario no autenticado no puede consultar información. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | Los datos solo están disponibles para usuarios autorizados. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | Cada tutor únicamente puede consultar los alumnos que le corresponden. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | Un tutor no puede acceder al expediente de alumnos de otro tutor. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | El sistema aplica los permisos establecidos. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | El acceso directo a una sección restringida es rechazado si el usuario no tiene permiso. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-10 | La información personal y académica permanece restringida según los permisos del usuario. | Cumple | T-HU10-01…12; T-AUD-01 pasos 9…11 y T-AUD-03/04; matriz-autorizacion.json |
| HU-01 | 5 fallos, bloqueo 15 min y sesión 30 min; tiempos cortos solo en test | Cumple | T-HU01-05/06; T-AUD-01 paso 11; configuración de desarrollo verificada |
| HU-01 | Logout por menú y cabecera, atrás y URL privada sin sesión | Cumple | T-HU01-10/12; T-AUD-01 pasos 1 y 9; cookie robada HTTP 401 |
| HU-02 | Búsqueda por nombre/control sin distinguir acentos y comodines literales | Cumple | T-HU02-03/04; T-AUD-01 paso 2 y T-AUD-03 |
| HU-03 | Siete campos y cinco acciones; ausencia de pantallas provisionales | Cumple | T-HU03-01/04/05; T-HU09-06; T-AUD-01 pasos 3…7 |
| HU-04 | Firmas/tipos, nombres seguros, 800 MiB, streaming y descarga autenticada | Cumple | T-HU04-01…08; T-AUD-04/05; hashes y limpieza de archivos-grandes.json |
| HU-04 | Una sola ficha vigente; interrupción/concurrencia sin restos | Cumple | T-HU04-08 y las dos pruebas adicionales HU-04; índice uq_ficha_vigente |
| HU-05 | Control no editable; nombre/correo/teléfono/carrera/semestre/grupo validados en servidor | Cumple | T-HU05-01…05; T-AUD-01 paso 4 y T-AUD-03 |
| HU-06 | Fecha real/no futura; editar y ocultar con confirmación y Cancelar | Cumple | T-HU06-02/04/07; T-AUD-01 paso 6; SQL comprueba fila conservada |
| HU-06 | Foco de fecha al alcanzar el calendario con teclado | Cumple | AUD-02 corregido; T-AUD-02 rojo/verde y regresiones completas |
| HU-06 | Observaciones con HTML/comillas literales, preservadas y escapadas | Cumple | T-HU10-05 API/e2e; T-AUD-01 paso 6 |
| HU-07 | Historial general, filtro, orden descendente, vacío y Ver más | Cumple | T-HU07-01…07; T-AUD-01; historial y tutorias-general a tres anchos |
| HU-08 | 5 áreas, fecha de México fija, pendiente↔atendida, filtros y borrado lógico | Cumple | T-HU08-01/04/09; T-AUD-01 paso 7; SQL tras cada escritura |
| HU-08 | Word con institución, datos académicos/tutor y firmas; nombre saneado | Cumple | T-HU08-05/06/08; T-AUD-01; word-validacion.json; formato a tres anchos |
| HU-09 | Inicio: 4 contadores y menú Expedientes con indicadores reales | Cumple | T-HU09-03/05; T-AUD-01 pasos 1 y 8; SQL independiente |
| HU-10 | Cada endpoint con autenticación, permisos, validación y consultas parametrizadas | Cumple | 24 rutas revisadas y probadas; matriz-autorizacion.json; T-HU10-01/04/07 |
| HU-10 | AES-GCM/HMAC, bcrypt ≥12; cookies, CSP, no-store, CSRF, límites y bitácora | Cumple | T-HU01-01…09; T-HU10-06…12; bd-final.json |
| HU-10 | Sin secretos/datos ajenos en respuestas o logs | Cumple | Inspector HU-10; T-AUD-01; T-AUD-05; errores inesperados 0 |

Wireframes HU01/HU1: usuario, contraseña, logo sustituible, error y botón; HU02/Principal: menú, buscador, lista, cuatro tarjetas y acceso rápido; HU03: dos grupos de datos y cinco acciones; HU04: selector, archivo, requisitada y Cancelar/Guardar; HU05: edición personal/académica; HU06: alumno/tipo/fecha/observaciones; HU07: selector y tabla; HU08 y HU08_DESCARGA: vista previa y descarga Word. Todos presentes. El archivo HU08.png suministrado muestra también la descarga: el formulario adicional está exigido expresamente por docs/02. Se corrigió el texto FROMATO del original según docs/02. Los botones de edición/eliminación, ficha integrada y estatus son ampliaciones expresamente acordadas en docs/01/02, no alcance nuevo. Los textos editoriales de ayuda y SVG son estilo permitido por docs/03.

## 5. Recorrido funcional con Playwright

Archivo: `tests/e2e/auditoria-recorrido-completo.spec.mjs`. Comando ejecutado: `npx playwright test tests/e2e/auditoria-recorrido-completo.spec.mjs --headed`; pasó. La suite `npx playwright test` también pasó: 39/39.

| Paso | Resultado comprobado |
|---|---|
| 1 | Pasa · Login incorrecto/correcto, cookie segura y cuatro contadores SQL |
| 2 | Pasa · Lista de ocho alumnos, búsqueda con/sin resultados y navegación al seleccionado |
| 3 | Pasa · Siete datos cotejados con SQL y cinco acciones presentes |
| 4 | Pasa · Edición inválida sin escritura y válida persistida por SQL |
| 5 | Pasa · Ficha persistida, visible y descarga de contenido idéntico |
| 6 | Pasa · Tutoría creada, consultada, editada y ocultada; Cancelar/Escape y foco atrapado; SQL en cada escritura |
| 7 | Pasa · Canalización creada, Word real validado, editada/atendida y ocultada con diálogo; SQL |
| 8 | Pasa · Indicadores excluyen ocultos y los cuatro contadores coinciden con SQL |
| 9 | Pasa · Logout, atrás y URL privada sin sesión bloqueados; cookie robada invalidada |
| 10 | Pasa · Segundo tutor aislado en lista y URL directa |
| 11 | Pasa · Cinco fallos bloquean, clave correcta sigue bloqueada, desbloqueo en 3 s y sesión expira tras 4 s sin actividad |

El inspector del recorrido visible comprobó 85 respuestas HTML/JSON; cero errores de aplicación, pageerror o 5xx inesperados. Los mensajes de recurso de Chromium correspondientes a 401/423/404 provocados deliberadamente se registran en negativosEsperados, separados de errores JavaScript. Reporte reproducible: recorrido-headed.json.
Para el recorrido lento se mantuvo activa la sesión con una lectura autenticada periódica solo durante los pasos funcionales; se detuvo antes de logout/inactividad. La expiración final se verificó sin esas lecturas, con 4 s de inactividad y bloqueo de 3 s configurados únicamente por el servidor de pruebas original.

## 6. Hallazgos

| ID | Severidad | Área | Descripción | Cómo reproducir | Archivo:línea | Estado |
|---|---|---|---|---|---|---|
| AUD-02 | Bajo | Accesibilidad HU-06 | Se perdía el anillo prescrito al enfocar el calendario interno del input date. | Registrar/editar tutoría → Tab por los cuatro segmentos de fecha; el cuarto tenía outline none. | public/css/components.css:6 | Corregido con T-AUD-02 |

Prueba primero: `T-AUD-02-rojo.log` y `AUD-02-antes.png`. Corrección mínima: añadir `input[type=date]:focus-within` al selector del anillo existente, conservando color/grosor/separación. Verde: `T-AUD-02-verde.log`, 24 muestras de crear/editar en 390/768/1280; después pasó el gate completo (`gate-correccion-AUD02.log`) y volvió a pasar el gate final. No cambió el comportamiento acordado ni la paleta. El ID T-AUD-01 pertenece al recorrido, por eso el hallazgo del foco usa AUD-02.

## 7. Seguridad

Se revisaron los routers montados por app.js, sus servicios y middleware: sesión/rol antes de acceso; propiedad por tutor de sesión; id validado; DTO de columnas explícitas; SQL con parámetros. GET /csrf y POST /login son públicos por contrato y login exige CSRF. Las listas filtran por tutor; no se aplica 404 a una lista propia vacía. POST /fichas devuelve 400 al faltar alumno por contrato.

| Ataque o control | Resultado | Evidencia |
|---|---|---|
| SQL en usuario/contraseña y cada campo, ruta/query; comillas y comodines | Bloqueado como ejecución SQL; entradas inválidas 400/404; tablas intactas | T-HU01-08, T-HU05-05, T-HU10-04 y T-AUD-03 |
| XSS estructurado, almacenado y reflejado en formularios/listas/expediente | Bloqueado como ejecución; texto libre se conserva literal y se escapa | T-HU03-06, T-HU05-05, T-HU10-05 API/e2e; T-AUD-01/03 |
| Cambiar ids, edición/borrado y descargas ajenas | 404; sin datos del otro tutor | T-HU10-01/02; T-AUD-01/04 |
| CSRF ausente en cada modificación, login y logout | 403; sesión y datos no alterados | T-HU10-07 y matriz de endpoints |
| Cookie vieja/robada después de logout | 401 | T-HU01-07; T-AUD-01 paso 9; T-AUD-04 |
| Cookie, no-store y cabeceras | HttpOnly, SameSite=Strict, CSP self, nosniff y no-referrer; sin X-Powered-By | T-HU10-06; T-AUD-01; Secure se reserva a HTTPS conforme al entorno localhost |
| Fuerza bruta e inactividad | 5 fallos bloquean; clave correcta bloqueada durante ventana; luego desbloqueo; sesión expira | T-HU01-05/06; T-AUD-01 paso 11 |
| Límite login y API general | 429 con Retry-After; API de seguridad fija ventana real de login 900 s | T-HU10-08; desarrollo 30 intentos/15 min intacto |
| Falsa extensión y doble extensión engañosa | MZ como .pdf y .pdf.exe: 415; PDF real con doble .pdf: admitido como PDF, UUID seguro | T-HU04-03; T-AUD-04; archivos-hostiles.json |
| Nombre ../, caracteres hostiles, descarga de ficha ajena | Nombre saneado, ruta UUID dentro de storage de pruebas; ajeno 404 | T-HU04-06/07; T-AUD-04 |
| /storage, /.env, /src y variantes | 404 | T-HU00-06; T-AUD-04 |
| Respuestas/red/storage del navegador | Sin claves sensibles, rutas de disco ni datos ajenos; sin almacenamiento sensible local | T-HU10-09, inspector-regresion.json; T-AUD-01 |
| Log del servidor y bitácora | Sin contraseñas, claves, cookies ni tokens; eventos de login/fallo/bloqueo/logout/denegación | Revisión de console en src; T-HU10-10; T-AUD-05 logServidorSinSecretos |
| Credenciales de BD | AES-GCM autenticado, HMAC coincide, sin usuario literal en cifrado; bcrypt coste 12 | T-HU10-12 y bd-final.json (solo agregados, sin dump sensible) |
| Escaneo original | Limpio, 42 archivos revisados; sin modificar escáner | Tres gates completos y T-HU10-11 |

Matriz de respuestas obtenida contra los **24 endpoints**, comparada con las declaraciones reales del código. El código de cada fila se revisó: listas por tutor, recursos con ownsAlumno/ownTutoria/owned o JOIN con tutor, modificaciones con checkCsrf y validación compartida. Credenciales/autorización no se toman del cuerpo.

| Endpoint | Anónimo | Tutor B sobre A/lista propia | Tutor A |
|---|---|---|---|
| GET /api/csrf | Público (contrato) | Público | 200 |
| POST /api/login | Público (contrato) | Público | 200 |
| GET /api/yo | 401 | 200 | 200 |
| GET /api/alumnos | 401 | 200 | 200 |
| GET /api/inicio/resumen | 401 | 200 | 200 |
| GET /api/expedientes | 401 | 200 | 200 |
| GET /api/tutorias | 401 | 200 | 200 |
| GET /api/canalizaciones | 401 | 200 | 200 |
| GET /api/alumnos/:id | 401 | 404 | 200 |
| PUT /api/alumnos/:id | 401 | 404 | 200 |
| GET /api/alumnos/:id/tutorias | 401 | 404 | 200 |
| GET /api/alumnos/:id/expediente | 401 | 404 | 200 |
| POST /api/fichas | 401 | 400 | 400 |
| POST /api/alumnos/:id/ficha | 401 | 404 | 201 |
| GET /api/fichas/:id/descargar | 401 | 404 | 200 |
| POST /api/tutorias | 401 | 404 | 201 |
| PUT /api/tutorias/:id | 401 | 404 | 200 |
| POST /api/canalizaciones | 401 | 404 | 201 |
| GET /api/canalizaciones/:id | 401 | 404 | 200 |
| PUT /api/canalizaciones/:id | 401 | 404 | 200 |
| GET /api/canalizaciones/:id/formato.docx | 401 | 404 | 200 |
| DELETE /api/tutorias/:id | 401 | 404 | 204 |
| DELETE /api/canalizaciones/:id | 401 | 404 | 204 |
| POST /api/logout | 401 | 204 | 204 |

Los ataques que son cadenas válidas de observaciones/motivo no se rechazan por contener etiquetas: se guardan literalmente mediante parámetros y se muestran escapados, conforme a la aclaración ya aprobada. Las firmas de archivo son las magic bytes acordadas; un análisis profundo de malware/OOXML se propone como mejora y no se declara realizado.

## 8. Diseño y accesibilidad

Se inspeccionaron visualmente las capturas a 390/768/1280, los 11 PNG de wireframes y la paleta. Todas las vistas del recorrido pasan la comprobación de scrollWidth ≤ viewport. Tipografías locales, jerarquía serif/sans, formularios/tarjetas y paleta corresponden a docs/03. Se recorren controles visibles con Tab y Shift+Tab, apertura de perfil y menú con Enter, cierre de menú/modal con Esc; ambos diálogos atrapan el foco y lo devuelven. Todos los campos tienen etiqueta. El foco del calendario quedó cubierto por T-AUD-02.

Contraste de texto normal, calculado por luminancia sRGB, umbral AA 4.5:1 (`contraste.json`):

| Texto | Fondo | Relación | AA texto |
|---|---|---|---|
| #2D2D2D | #F8F8F4 | 12.94:1 | Pasa |
| #2D2D2D | #FFFFFF | 13.77:1 | Pasa |
| #2D2D2D | #F2ECE5 | 11.74:1 | Pasa |
| #2D2D2D | #D5D5D2 | 9.36:1 | Pasa |
| #F8F8F4 | #2D2D2D | 12.94:1 | Pasa |
| #F8F8F4 | #1F1F1F | 15.48:1 | Pasa |
| #5E5E5A | #F8F8F4 | 6.12:1 | Pasa |
| #5E5E5A | #FFFFFF | 6.51:1 | Pasa |
| #5E5E5A | #F2ECE5 | 5.55:1 | Pasa |
| #8C3B3B | #FFFFFF | 7.49:1 | Pasa |
| #8C3B3B | #F3E2E0 | 5.98:1 | Pasa |
| #7A5A1E | #F5EAD0 | 5.31:1 | Pasa |
| #3F6B4F | #E1ECE3 | 5.05:1 | Pasa |

Reserva adicional: el borde prescrito #D5D5D2 alcanza 1.47:1 sobre blanco y 1.38:1 sobre mármol, por debajo de 3:1 para límites de componentes. Se respeta la decisión visual existente y se propone revisar el contraste no textual (MEJ-03); no se certifica conformidad WCAG integral. En móvil, el nombre de tutor se abrevia con puntos suspensivos pero conserva el nombre accesible; en 768 px algunas cabeceras/palabras de las tablas se parten. Son propuestas de legibilidad MEJ-04/05, sin cambio de disposición aprobada.

Índice de capturas originales; cada enlace apunta a una imagen real:

| Pantalla/estado | 390 px | 768 px | 1280 px |
|---|---|---|---|
| alumnos | [Ver](evidencias/auditoria/alumnos-390.png) | [Ver](evidencias/auditoria/alumnos-768.png) | [Ver](evidencias/auditoria/alumnos-1280.png) |
| alumnos-vacio | [Ver](evidencias/auditoria/alumnos-vacio-390.png) | [Ver](evidencias/auditoria/alumnos-vacio-768.png) | [Ver](evidencias/auditoria/alumnos-vacio-1280.png) |
| canalizaciones | [Ver](evidencias/auditoria/canalizaciones-390.png) | [Ver](evidencias/auditoria/canalizaciones-768.png) | [Ver](evidencias/auditoria/canalizaciones-1280.png) |
| dialogo-canalizacion | [Ver](evidencias/auditoria/dialogo-canalizacion-390.png) | [Ver](evidencias/auditoria/dialogo-canalizacion-768.png) | [Ver](evidencias/auditoria/dialogo-canalizacion-1280.png) |
| dialogo-tutoria | [Ver](evidencias/auditoria/dialogo-tutoria-390.png) | [Ver](evidencias/auditoria/dialogo-tutoria-768.png) | [Ver](evidencias/auditoria/dialogo-tutoria-1280.png) |
| editar-alumno | [Ver](evidencias/auditoria/editar-alumno-390.png) | [Ver](evidencias/auditoria/editar-alumno-768.png) | [Ver](evidencias/auditoria/editar-alumno-1280.png) |
| editar-canalizacion | [Ver](evidencias/auditoria/editar-canalizacion-390.png) | [Ver](evidencias/auditoria/editar-canalizacion-768.png) | [Ver](evidencias/auditoria/editar-canalizacion-1280.png) |
| editar-error | [Ver](evidencias/auditoria/editar-error-390.png) | [Ver](evidencias/auditoria/editar-error-768.png) | [Ver](evidencias/auditoria/editar-error-1280.png) |
| editar-tutoria | [Ver](evidencias/auditoria/editar-tutoria-390.png) | [Ver](evidencias/auditoria/editar-tutoria-768.png) | [Ver](evidencias/auditoria/editar-tutoria-1280.png) |
| expediente-con-registros | [Ver](evidencias/auditoria/expediente-con-registros-390.png) | [Ver](evidencias/auditoria/expediente-con-registros-768.png) | [Ver](evidencias/auditoria/expediente-con-registros-1280.png) |
| expediente-vacio | [Ver](evidencias/auditoria/expediente-vacio-390.png) | [Ver](evidencias/auditoria/expediente-vacio-768.png) | [Ver](evidencias/auditoria/expediente-vacio-1280.png) |
| expedientes | [Ver](evidencias/auditoria/expedientes-390.png) | [Ver](evidencias/auditoria/expedientes-768.png) | [Ver](evidencias/auditoria/expedientes-1280.png) |
| ficha | [Ver](evidencias/auditoria/ficha-390.png) | [Ver](evidencias/auditoria/ficha-768.png) | [Ver](evidencias/auditoria/ficha-1280.png) |
| formato | [Ver](evidencias/auditoria/formato-390.png) | [Ver](evidencias/auditoria/formato-768.png) | [Ver](evidencias/auditoria/formato-1280.png) |
| historial | [Ver](evidencias/auditoria/historial-390.png) | [Ver](evidencias/auditoria/historial-768.png) | [Ver](evidencias/auditoria/historial-1280.png) |
| historial-vacio | [Ver](evidencias/auditoria/historial-vacio-390.png) | [Ver](evidencias/auditoria/historial-vacio-768.png) | [Ver](evidencias/auditoria/historial-vacio-1280.png) |
| inicio | [Ver](evidencias/auditoria/inicio-390.png) | [Ver](evidencias/auditoria/inicio-768.png) | [Ver](evidencias/auditoria/inicio-1280.png) |
| login | [Ver](evidencias/auditoria/login-390.png) | [Ver](evidencias/auditoria/login-768.png) | [Ver](evidencias/auditoria/login-1280.png) |
| login-bloqueado | [Ver](evidencias/auditoria/login-bloqueado-390.png) | [Ver](evidencias/auditoria/login-bloqueado-768.png) | [Ver](evidencias/auditoria/login-bloqueado-1280.png) |
| login-error | [Ver](evidencias/auditoria/login-error-390.png) | [Ver](evidencias/auditoria/login-error-768.png) | [Ver](evidencias/auditoria/login-error-1280.png) |
| menu-movil | [Ver](evidencias/auditoria/menu-movil-390.png) | No aplica: estado exclusivo móvil | No aplica: estado exclusivo móvil |
| no-encontrado | [Ver](evidencias/auditoria/no-encontrado-390.png) | [Ver](evidencias/auditoria/no-encontrado-768.png) | [Ver](evidencias/auditoria/no-encontrado-1280.png) |
| nueva-canalizacion | [Ver](evidencias/auditoria/nueva-canalizacion-390.png) | [Ver](evidencias/auditoria/nueva-canalizacion-768.png) | [Ver](evidencias/auditoria/nueva-canalizacion-1280.png) |
| registrar-tutoria | [Ver](evidencias/auditoria/registrar-tutoria-390.png) | [Ver](evidencias/auditoria/registrar-tutoria-768.png) | [Ver](evidencias/auditoria/registrar-tutoria-1280.png) |
| tutorias-general | [Ver](evidencias/auditoria/tutorias-general-390.png) | [Ver](evidencias/auditoria/tutorias-general-768.png) | [Ver](evidencias/auditoria/tutorias-general-1280.png) |

`capturas.json` registra dimensiones y SHA-256; las hojas `qa-*` documentan la revisión visual. Vacíos: alumnos sin resultados, ficha/tutorías/canalizaciones ausentes e historial vacío. Carga: Cargando… y botones deshabilitados; error: credenciales/validación/bloqueo; éxito: avisos tras guardar. Textos y etiquetas en español; fechas de historial/formato DD/MM/AAAA. El input date conserva su valor ISO correcto, pero en una captura de su calendario enfocado Chrome muestra MM/DD/AAAA: la presentación nativa depende de la configuración del navegador/sistema y no se declara uniformidad visual de ese control. Las listas y formularios largos permiten desplazamiento vertical. Las capturas de ficha muestran el límite de 1 MiB configurado intencionalmente por playwright.config.mjs para e2e; el límite real de 800 MiB se comprobó por separado en sección 10 y en configuracion-desarrollo.json, sin reducirlo.

## 9. Base de datos

Principal: utf8mb4, utf8mb4_0900_ai_ci; once tablas. Comparación de columnas, índices y reglas FK con tutolify_test creada desde schema.sql: **sin diferencias**; no se ejecutó schema.sql sobre la principal. Se excluyen del cotejo estructural contadores AUTO_INCREMENT y datos propios de cada base.

| Comprobación principal | Resultado |
|---|---|
| alumnos_huerfanos | 0 |
| tutorias_inconsistentes | 0 |
| canalizaciones_inconsistentes | 0 |
| fichas_inconsistentes | 0 |
| credenciales_mal_formadas | 0 |
| tutorias_ocultas | 3 |
| canalizaciones_ocultas | 3 |
| nombres_con_acentos | 21 |

Los 3 registros ocultos de tutorías y los 3 de canalizaciones permanecen en la principal; no se eliminaron. FK conservadas con ON UPDATE CASCADE y sin ON DELETE CASCADE hacia expedientes. Se comprobaron tipos, longitudes, índice único de ficha vigente y charset de columnas humanas utf8mb4; hashes de búsqueda/contraseña usan ASCII intencionadamente. Acentos se conservaron en las pruebas y en los datos observados. Los datos de alumnos se guardan en claro en MySQL según D17; están protegidos por permisos y no se declara cifrado del expediente completo.

Consultas exactas (solo SELECT en principal): `consultas-bd-inicial.json` y `consultas-bd-final.json`. Incluyen metadatos de INFORMATION_SCHEMA, filas de cada tabla con columnas explícitas para huellas, conteos de huérfanos/inconsistencias, borrados lógicos y revisión criptográfica. No se registran filas sensibles. Ejemplos:

```sql
SELECT VERSION(), DATABASE(), @@sql_mode, @@character_set_database, @@collation_database;
SELECT COUNT(t.id) FROM tutorias t LEFT JOIN alumnos a ON a.id=t.alumno_id
WHERE a.id IS NULL OR a.tutor_id<>t.tutor_id;
SELECT COUNT(id) FROM canalizaciones WHERE eliminado_en IS NOT NULL;
```

Se capturaron nueve consultas reales de los servicios y se ejecutó EXPLAIN **solo en tutolify_test**: `planes-consultas.json/.txt`. Se usan idx_alumnos_tutor, idx_tutorias_alumno_fecha, idx_canalizaciones_alumno_estatus y uq_ficha_vigente. El optimizador escanea tablas pequeñas en subconsultas del resumen (21 tutorías y 12 canalizaciones), coherente con su tamaño; no se fuerza ningún índice ni se modifica esquema. Escalabilidad con miles de registros queda como MEJ-06.

## 10. Archivos grandes

Había 50.77 GiB libres (≥3). Servidor Node separado, NODE_ENV=test, base tutolify_test y MAX_UPLOAD_MB=800 comprobado desde el proceso. Cliente por streaming con backpressure; fuente PDF sintética de cabecera/relleno, sin cargar el archivo completo en memoria.

| Archivo | Bytes | HTTP | Tiempo de subida | Aumento máximo RSS servidor | Hash/tamaño y limpieza |
|---|---|---|---|---|---|
| 300 MiB | 314572800 | 201 | 0.692 s | 58.69 MiB | Tamaño SQL/disco y SHA-256 idénticos |
| 801 MiB | 839909376 | 413 | 2.054 s | 64.89 MiB | 413; no se agregó fila ni quedó parcial |

SHA-256 300 MiB origen/disco: `369bb8db882810b9760f7cd89c8afdcfb42af9419fdf4b5bd63f9853940c72be`. Memoria muestreada cada 25 ms en el servidor, excluyendo el proceso cliente: el incremento observado fue muy inferior a los 300 MiB de un buffer íntegro. Pico RSS 136.72 MiB; RSS final 78.73 MiB.
Temporales eliminados: sí; storage/test-fichas al terminar: 0 archivos. La carpeta principal storage/fichas no fue tocada. Evidencias: archivos-grandes.json, api-auditoria-02.log. Son tiempos de una carga sintética local, no una estimación de producción.

## 11. Cambios hechos durante la auditoría

| Archivo o grupo | Cambio y motivo |
|---|---|
| public/css/components.css | Único cambio de aplicación: selector de foco del calendario, AUD-02 |
| docs/08-auditoria-final.md | Solo punto 1.3, aclaración expresa del usuario sobre estado automático |
| PROGRESS.md | Decisión autorizada, corrección, errores propios de pruebas nuevas y resultados de auditoría |
| PREGUNTAS.md | Pregunta inicial movida a Respondidas; ninguna abierta |
| AUDITORIA.md | Este reporte final y su línea base inicial |
| tests/e2e/auditoria-recorrido-completo.spec.mjs | T-AUD-01, recorrido continuo y capturas/SQL/inspector/teclado |
| tests/e2e/auditoria-foco-fecha.spec.mjs | T-AUD-02, reproducción y regresión de foco en crear/editar |
| tests/api/auditoria-seguridad.test.mjs | T-AUD-03/04, ataques adicionales y archivos engañosos |
| tests/api/auditoria-archivos-grandes.test.mjs | T-AUD-05, cargas reales y medición de memoria/limpieza |
| tests/helpers/auditoria-servidor.mjs | Servidor aislado de prueba con medición por IPC, sin endpoint adicional de aplicación |
| tmp/auditoria-*.mjs y tmp/auditoria-*.py | Utilidades reproducibles de evidencia, calibración, BD solo SELECT, índices, arranque, contraste, capturas e informe |
| evidencias/auditoria/ | Capturas, documentos descargados, huellas, consultas, calibraciones y logs de esta auditoría |
| evidencias/HU-*/ | Artefactos regenerados automáticamente por pruebas existentes; diferencias exactas en el manifiesto |
| .gate/estado.json | Solo fecha HU-10 mediante gate original, tres aprobaciones automáticas |
| .npm-cache/ y test-results/ | Artefactos operativos de npm/Playwright; no se cambiaron dependencias |

Lista exhaustiva de archivos nuevos/modificados con huellas y separación de código/evidencias/artefactos: `evidencias/auditoria/cambios-archivos.json`. La copia de arranque y sus claves desechables se eliminaron tras comprobar versiones y ejecución. El respaldo previo permanece intacto, con las copias adicionales del estado solicitadas. No se editó ningún archivo de pruebas HU existente ni el arnés protegido.

## 12. Mejoras propuestas (no aplicadas)

Cada propuesta requiere decisión del usuario y su mini-ciclo con gate; ninguna está implementada.

| ID | Descripción | Beneficio | Esfuerzo | Riesgo | Prioridad |
|---|---|---|---|---|---|
| MEJ-01 | Respaldo periódico cifrado y ensayo de restauración conjunta BD + fichas + claves (HU-00; README/storage/configuración) | Recuperación ante pérdida del equipo | M | Medio: custodia de claves y acceso al respaldo | P1 |
| MEJ-02 | Plan de puesta en uso real: credenciales individuales y rotación versionada AES/HMAC con migración, sin reiniciar datos (HU-00/01; credentials.js/README) | Retirar cuentas ficticias y operar claves con continuidad | M | Alto: una rotación sin migración deja inaccesibles usuarios existentes | P1 |
| MEJ-03 | Revisar bordes de campos contra WCAG no textual, conservando paleta y sometiendo disposición final a aprobación (HU-00; components.css/docs03) | Percepción de controles con baja visión | S | Medio: afecta diseño aprobado | P1 |
| MEJ-04 | Revisar tablas a 768 px y la presentación regional del input date, conservando el control nativo salvo nueva aprobación (HU-02/06/09; layout.css/components.css/formularios) | Lectura más clara en tablet y convención de fecha visible | S | Medio: diseño y tablas responsivas | P2 |
| MEJ-05 | Mostrar nombre completo del tutor al desplegar el perfil móvil, conservando nombre accesible (HU-01; layout.js/layout.css) | Identificación visual sin abreviación | S | Bajo: disposición móvil | P2 |
| MEJ-06 | Paginación, demora breve de búsqueda y medición de índices con volumen representativo (HU-02/07/08/09; servicios SQL y listas) | Respuesta estable con listas largas | M | Medio: orden, contadores y aislamiento deben conservarse | P2 |
| MEJ-07 | Validación profunda de OOXML, análisis antimalware y cuotas/retención explícita de fichas ocultas (HU-04; fichas.js/storage) | Mayor defensa y control del crecimiento del disco | L | Medio: falsos positivos; borrar versiones exige decisión de conservación | P2 |
| MEJ-08 | HTTPS y cookie Secure antes de cualquier acceso fuera de localhost (HU-00/01; app.js/server.js/README) | Protección del transporte al ampliar despliegue | M | Medio: certificados y acceso de usuarios | P1 antes de exposición remota |
| MEJ-09 | Formatear routers compactos y extraer comportamiento común de diálogos; completar README con cadena autónoma de arranque (HU-06/08; routes/public/js/README) | Revisión, mantenimiento y arranque sin depender del prompt inicial | S | Bajo: conservar contrato y pruebas | P3 |
| MEJ-10 | Documentar política futura de roles y revocación de sesiones al desactivar una cuenta, antes de construir administración (HU-10; security.js/auth.js/docs) | Ampliación de permisos con reglas claras | M | Medio: cambios de autorización; rol administrador sigue fuera del alcance actual | P3 |

## 13. Riesgos y pendientes

- Abrir el Word generado en Word nativo y revisar maquetación final antes de entregar documentos institucionales. No está instalado; ZIP/CRC, OOXML, contenido y apertura con python-docx sí se verificaron.
- El sistema y la principal conservan datos/cuentas ficticios del seed. La auditoría no dio de alta cuentas reales, no rotó claves ni borró datos. Planificar esa transición y el respaldo antes de usar datos reales.
- El diseño prescrito presenta las reservas de bordes no textuales, tablas a 768 px y nombre abreviado en móvil y presentación regional del calendario nativo descritas en sección 8. La conformidad de contraste de texto sí se comprobó; no se afirma certificación WCAG completa.
- Servidor limitado a 127.0.0.1, HTTP local conforme al alcance. No se auditó una publicación remota ni HTTPS; Secure se habilitaría junto a HTTPS.
- El PATH general detectó Node v26.13.1; las verificaciones válidas usaron explícitamente Node LTS v24.22.3 del runtime incluido, sin modificar el PATH global.
- No se ejecutó db:reset:main ni una restauración real del respaldo. Se preservaron los tres scripts protegidos; el gate emite DEP0190 por shell:true y Playwright avisos NO_COLOR/FORCE_COLOR propios del arnés. No se alteraron para suprimirlos.

## 14. Autocrítica de la auditoría

Se cruzaron checklist, documentos, wireframes, código, SQL y pruebas; aun así, esta autoauditoría no sustituye una revisión independiente. No se verificó Word nativo, lectores de pantalla, otros motores de navegador, pruebas de carga concurrente a escala real, malware real, fallos eléctricos o restauración completa. Los tiempos y RSS corresponden a archivos sintéticos locales y muestreo periódico; no prueban todos los posibles picos ni el comportamiento de cientos de cargas simultáneas.
La infraestructura de prueba también tuvo errores propios: primer gate bloqueado por sandbox EACCES; medición de foco CSSOM/escala de Chrome (calibracion-foco.json); inventario de controles ocultos en details (calibracion-teclado.json); lectura tardía de cuerpos al navegar; cliente de archivo grande esperando drain tras respuesta temprana. Los intentos fallidos se conservaron y las causas/correcciones se registraron en PROGRESS.md. No se eliminaron pruebas ni se relajaron aserciones existentes. La prueba grande fallida se detuvo por su PID verificado y se limpiaron solo sus temporales antes de repetir con éxito. El único fallo reproducido de producto fue el foco del calendario, corregido con prueba primero.
Los controles de teclado se barrieron automáticamente y las capturas se inspeccionaron visualmente; esto no demuestra usabilidad de todos los usuarios. Los casos negativos provocan mensajes de recurso en Chromium: se registraron explícitamente sin ocultar errores de aplicación. EXPLAIN se evaluó con las filas del seed, por lo que sus planes no predicen por sí solos el rendimiento con volumen real. El respaldo excluye storage por instrucción: no es un respaldo operativo completo de fichas; esa necesidad figura como mejora.
