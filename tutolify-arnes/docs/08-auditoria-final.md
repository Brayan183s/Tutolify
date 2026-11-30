# 08 · Auditoría final (autoauditoría de Codex)

Objetivo: comprobar con evidencia que **las 10 HU funcionan**, buscar errores y riesgos propios, proponer mejoras, y entregar un reporte (`AUDITORIA.md`) que el usuario pasará a un revisor externo. **Esta auditoría no debe romper nada de lo ya aprobado.**

## 0. Condiciones previas (si no se cumplen, DETENTE y avisa)
- `.gate/estado.json` muestra **HU-00 a HU-10 APROBADAS**. Si falta alguna, no audites: dilo en el chat y termina esa HU con el ciclo normal de `AGENTS.md`.
- `PREGUNTAS.md` sin preguntas abiertas.

## 1. Reglas para no destruir lo hecho (obligatorias)
1. **Respaldo primero.** Copia el proyecto (sin `node_modules`, `storage` ni `test-results`) a `../tutolify-respaldo-AAAAMMDD-HHMM`. Si el proyecto usa git, además haz un commit/etiqueta `pre-auditoria`. No avances sin respaldo.
2. **Línea base.** Antes de tocar nada, anota en `AUDITORIA.md`: SHA-256 de `scripts/gate.mjs`, `scripts/security-scan.mjs`, `scripts/db-reset.mjs`, `playwright.config.mjs` y `AGENTS.md`; número de pruebas API y e2e por HU; resultado de `npm run gate -- HU-10` (regresión completa).
3. **Intocables:** `scripts/gate.mjs`, `scripts/security-scan.mjs` y `scripts/db-reset.mjs`. Al final recalcula los SHA-256 del arnés: deben coincidir. Si cambiaron, repórtalo como incidente. `.gate/estado.json` solo puede ser actualizado automáticamente por `npm run gate -- HU-10` (o por el gate de otra HU que se vuelva a ejecutar); está prohibido editarlo, restaurarlo o manipularlo a mano. Antes del gate guarda una copia de `.gate/estado.json` en el respaldo. Al terminar compara el estado con esa copia: las 11 HU deben seguir APROBADAS y solo puede cambiar la fecha de HU-10 (y las fechas de otras HU cuyo gate se haya vuelto a ejecutar). Cualquier otra diferencia es un incidente.
4. **Base principal `tutolify`: solo lectura** (`SELECT` de verificación). Prohibido `npm run db:reset:main`, `DROP`, `DELETE`, `UPDATE`, `ALTER` o `TRUNCATE` sobre ella. Todo lo que modifique datos va a `tutolify_test`.
5. **Pruebas existentes:** el número de pruebas por HU **no puede disminuir** y ninguna comprobación se relaja. Las pruebas nuevas van en archivos nuevos `tests/e2e/auditoria-*.spec.mjs` y `tests/api/auditoria-*.test.mjs` (sin prefijo `huNN-` para que el gate no las confunda).
6. **Hallazgos que son errores (bugs):** (a) escribe primero una prueba que falle (`T-AUD-nn`), (b) corrige con el cambio mínimo, (c) ejecuta `npm run gate -- HU-10` completo (regresión de todo), (d) regístralo en `AUDITORIA.md`. Si la corrección toca el comportamiento acordado o el diseño aprobado, **no la hagas: pregunta**.
7. **Mejoras (no son errores):** **no las implementes.** Solo propónlas en el reporte con impacto, esfuerzo y riesgo. El usuario decide cuáles aplicar después, cada una como mini-ciclo con su gate.
8. No instales paquetes nuevos. No cambies versiones de dependencias. No cambies la paleta ni las decisiones de `docs/01-contexto.md`.
9. Si una prueba nueva falla por error de la propia prueba, corrígela y regístralo (regla 3 de `AGENTS.md`); nunca la borres.
10. Duda real o decisión con consecuencias → `PREGUNTAS.md` y detente.

## 2. Qué auditar

### 2.1 Cumplimiento por HU
Para cada HU (00–10) recorre **cada criterio** de `docs/02` y del checklist original (`docs/referencias/Checklist_Historias_Usuario_Tutolify.pdf`) y de su wireframe (`docs/referencias/wireframes/`). Marca *Cumple / Parcial / No cumple* con evidencia (prueba, consulta SQL, captura). Busca elementos del wireframe que falten o sobren (botones, textos, campos, navegación).

### 2.2 Pruebas funcionales con Playwright (Chrome visible)
Crea `tests/e2e/auditoria-recorrido-completo.spec.mjs`: un recorrido **como lo haría un tutor real** en una sola sesión, sobre `tutolify_test`:
1. Login incorrecto (mensaje), login correcto, panel con los 4 contadores correctos.
2. Mis alumnos: lista, buscador (con y sin resultados), Ver expediente.
3. Expediente: datos correctos y los 5 botones.
4. Editar información (cambio válido y un error de validación) y verificar con SQL.
5. Cargar ficha (PDF de prueba) → aparece en el expediente → se descarga con el mismo contenido.
6. Registrar tutoría → historial → editar → eliminar (ocultar) con diálogo; cancelar el diálogo.
7. Canalización: crear, ver vista previa, **descargar Word** y validar su contenido, cambiar estatus, editar, eliminar.
8. Expedientes (menú) con indicadores; contadores del inicio coherentes con SQL.
9. Cerrar sesión; "atrás" no muestra contenido privado; URL directa sin sesión → login.
10. Segundo tutor: no ve nada del primero, ni por URL directa.
11. Bloqueo tras 5 intentos fallidos y expiración por inactividad (con los tiempos cortos de prueba).
Cada paso verifica en pantalla **y** en BD cuando guarda datos. Falla ante cualquier error de consola, `pageerror` o respuesta 5xx inesperada. Ejecútalo con `npx playwright test tests/e2e/auditoria-recorrido-completo.spec.mjs --headed` y también la suite completa de regresión.

### 2.3 Diseño y usabilidad (según `docs/03`)
- Capturas de **todas** las pantallas a 390, 768 y 1280 px en `evidencias/auditoria/`. Sin desbordes horizontales ni textos cortados.
- Solo colores de la paleta y derivados; contraste AA calculado para las combinaciones usadas (tabla en el reporte).
- Navegación completa con teclado (Tab/Shift+Tab/Enter/Esc), foco visible, etiquetas en todos los campos, diálogos con foco atrapado.
- Estados vacíos, de carga, de error y de éxito presentes y coherentes. Textos en español con acentos, fechas `DD/MM/AAAA`.

### 2.4 Seguridad (según `docs/05`)
Repite deliberadamente los ataques: inyección SQL y XSS en cada campo y parámetro, acceso a recursos ajenos (cambiando ids), CSRF sin token, sesión robada tras logout, cookies (`HttpOnly`, `SameSite`), cabeceras, límite de peticiones, fuerza bruta, subida de archivos engañosos (falsa extensión, nombre con `../`, doble extensión), descarga de fichas ajenas, `/storage`, `/.env`, `/src`. Revisa el código de cada endpoint buscando un paso de autenticación, autorización, validación o parametrización omitido. Revisa que ninguna respuesta de red incluya campos sensibles y que el log del servidor no registre contraseñas ni claves. Comprueba en BD: contraseñas bcrypt, usuarios cifrados, sin datos sensibles en claro.

### 2.5 Base de datos (solo lectura en la principal)
Integridad referencial, índices usados por las consultas reales, tipos y longitudes razonables, borrado lógico consistente (`eliminado_en`), ausencia de huérfanos, charset `utf8mb4` con acentos intactos, y diferencias entre `schema.sql` y las tablas reales.

### 2.6 Archivos grandes (límite de 800 MB)
Solo si hay ≥ 3 GB libres en disco (si no, repórtalo y omite): con un servidor de prueba **sin** reducir `MAX_UPLOAD_MB` (800) sobre `tutolify_test`, sube por la API un PDF sintético de ~300 MB (cabecera `%PDF` + relleno) y mide: éxito, tiempo, que la memoria del proceso Node no crezca ~el tamaño del archivo (se guarda por streaming) y que el archivo en disco coincida en tamaño y hash. Luego un archivo de 801 MB debe ser rechazado (413) sin dejar restos. **Borra todos los archivos temporales al terminar** y verifica que `storage/fichas` de pruebas quede limpio.

### 2.7 Calidad de código
Duplicación, funciones demasiado largas, validaciones repetidas entre cliente y servidor, manejo de errores, conexiones sin liberar, `await` faltantes, código muerto, TODO olvidados, mensajes sin acentos, consistencia de nombres, README/instrucciones de arranque que realmente funcionen desde cero (verifica `npm install` → `.env` → `npm run keys` → `db:reset:test` → `npm run dev`, sin ejecutar `db:reset:main`).

### 2.8 Mejoras propuestas
Piensa como producto y como ingeniero: qué función se puede simplificar, qué falta para un uso real del tutor, rendimiento (consultas, paginación de listas largas), accesibilidad, mensajes, seguridad adicional (por ejemplo HTTPS, rotación de claves, copia de seguridad), preparación del rol administrador. Para cada una: descripción, beneficio, esfuerzo (S/M/L), riesgo y HU/archivos afectados. **Solo proponer.**

## 3. Reporte final: `AUDITORIA.md` (en la raíz del proyecto)
Usa exactamente esta estructura (en español, claro, sin relleno):

```markdown
# Informe de auditoría — Tutolify
Fecha · Versión de Node/MySQL · Autor: Codex

## 1. Veredicto
Una de: LISTO PARA ENTREGAR / LISTO CON RESERVAS / NO LISTO. Tres líneas de justificación.

## 2. Resumen de números
Pruebas API (total/pasan), e2e (total/pasan), pruebas nuevas de auditoría, hallazgos por severidad, bugs corregidos, mejoras propuestas.

## 3. Integridad del arnés y de lo ya hecho
Tabla de SHA-256 inicial vs final (gate, scan, db-reset, playwright.config, AGENTS.md). Pruebas por HU: antes vs después. Ubicación del respaldo. Confirmación de que `tutolify` (principal) no se modificó.

## 4. Cumplimiento por HU
Tabla: HU | Criterio | Estado (Cumple/Parcial/No) | Evidencia.

## 5. Recorrido funcional con Playwright
Pasos del 2.2 con resultado, y capturas.

## 6. Hallazgos
Tabla: ID (AUD-nn) | Severidad (Crítico/Alto/Medio/Bajo) | Área | Descripción | Cómo reproducir | Archivo:línea | Estado (Corregido con T-AUD-nn / Abierto) .

## 7. Seguridad
Resultado de cada ataque del 2.4 (bloqueado/no) y revisión de endpoints.

## 8. Diseño y accesibilidad
Tabla de contraste, capturas por tamaño, problemas hallados.

## 9. Base de datos
Resultados del 2.5, con las consultas usadas.

## 10. Archivos grandes
Resultados del 2.6 (o por qué se omitió).

## 11. Cambios hechos durante la auditoría
Lista exacta de archivos modificados/creados y por qué.

## 12. Mejoras propuestas (no aplicadas)
Tabla priorizada: ID (MEJ-nn) | Descripción | Beneficio | Esfuerzo | Riesgo | Prioridad.

## 13. Riesgos y pendientes
Lo que el usuario debe saber antes de usar el sistema con datos reales.

## 14. Autocrítica de la auditoría
Qué no pudo verificar y por qué; qué podría estar pasando por alto.
```

Sé honesto: un informe con hallazgos reales vale más que uno "perfecto". Si algo no se pudo comprobar, dilo. No marques "Cumple" sin evidencia.

## 4. Al terminar
1. Ejecuta de nuevo `npm run gate -- HU-10` y comprueba que sigue APROBADA.
2. Verifica los SHA-256 finales.
3. Responde en el chat con un resumen de máximo 10 líneas (veredicto, números, hallazgos críticos/altos, ruta de `AUDITORIA.md`). El usuario enviará `AUDITORIA.md` y las capturas a un revisor.
