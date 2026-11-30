# Reporte de depuración de Tutolify
Fecha: 2026-11-30.

## Estado
Depuración, equivalencia funcional y revisión del índice completas. Los 427 archivos reales del índice dieron cero coincidencias y cero archivos prohibidos. Se prepararon 363 cambios, con los 65 archivos de la web reindexados. Commit y push pendientes de ejecución. La confirmación y el hash exacto se añadirán a este reporte local después del push, sin crear un segundo commit ni reescribir el historial. Esa actualización posterior permanecerá local.

## Estado inicial y decisiones autorizadas
main y árbol limpios al comenzar. git pull --ff-only avanzó desde la entrega anterior al commit 54dd6c380cdc424f679cadfd647170132eda8542, que eliminó únicamente README.md raíz. Se detuvo el trabajo y el usuario autorizó crear un README nuevo con solo Estructura del repositorio; no se restauró texto eliminado.

Antes de excluir el documento de cuentas se encontraron dos lectores activos. El usuario autorizó adaptar exclusivamente la lectura y el análisis de sus datos a las mismas cuentas ficticias declaradas en db/seed.mjs. Se preservó el seed, no se ejecuta para leer fixtures, no se eliminó ninguna comprobación y se añadieron dos verificaciones del fixture en cada lector. La URL usada por la prueba de acceso 404 se conservó. No quedaron lectores activos del documento excluido.

## Respaldo y originales
Respaldo previo de Tutolify/ y tutolify-arnes/ en ../tutolify-antes-de-depurar respecto al repositorio, sin node_modules. La copia del arnés dentro del repositorio se depuró; el original externo conserva sus 377 archivos idénticos. El código de la web y el seed conservan sus bytes originales; únicamente se modificó su README y se actualizó la copia privada local de .env. La base principal no se consultó ni modificó; todas las pruebas usan tutolify_test. Los valores privados solo se leyeron en memoria, no se imprimieron ni registraron.

## Estructura y rutas
Tutolify/ contiene la aplicación y tutolify-arnes/ las pruebas, documentos y evidencias depuradas. APP_DIR por defecto es ../Tutolify, relativo al arnés. La ruta se actualizó en gate, escáner, db-reset y el helper de resolución, manteniendo reglas y comportamiento. Playwright conserva sus opciones y el cwd de la web resuelto por ese helper. AGENTS.md y docs apuntan al seed como fuente de cuentas ficticias. El README público ya no contiene la tabla de cuentas y contiene el aviso solicitado. El seed sigue idéntico.

## Conteos de censura
Los contadores se aplican por orden: una ruta completa censurada incluye y elimina el usuario contenido en ella, sin contabilizarlo de nuevo.

| Tipo | Reemplazos |
|---|---:|
| Rutas locales privadas | 3 |
| Usuario Windows fuera de rutas ya censuradas | 0 |
| Correos personales | 1 |
| Nombre de la cliente | 1 |
| Tablas de cuentas retiradas del README público | 1 |
| Lectores de fixtures adaptados por autorización | 2 |

No se incluyen valores reales en este reporte. Ver conteos-censura.json. Se conservan los correos ficticios de validación y las cuentas ficticias del seed aceptadas. Las casillas de las evidencias HU y la estructura verificada por el gate se conservan. Los 66 JSON candidatos examinados fueron válidos tras la censura.

## Exclusiones y binarios
.gitignore raíz excluye en ambas carpetas: configuración privada, dependencias, almacenamiento, resultados de pruebas, temporales, estado local del gate, cachés, logs y respaldos; además el documento de credenciales y todos los PDF. Se conserva .gitignore de la web.

Inventario de exclusiones observado: 1 archivo de configuración privada, 5 PDF, 1 documento de credenciales, 43 logs; 2 directorios de dependencias y un directorio por almacenamiento, resultados, temporales y estado. Las exclusiones siguen aplicándose a cualquier archivo nuevo de esos tipos. Lista relativa en exclusiones-depuracion.json.

Se conservan capturas PNG, wireframes y paleta. Se revisaron los 3 DOCX de evidencias, incluidos los regenerados por pruebas: todos tienen autores genéricos; 0 excluidos por nombres reales. No se editó ningún binario para censurarlo. Las capturas y documentos regenerados proceden de las pruebas autorizadas.

## SHA-256 antes y después
Estas huellas de código comparan el original local con la adaptación actual. Los diffs publicados también están depurados. Los registros históricos conservan sus huellas de originales locales, tal como explica evidencias/LEEME.md.

| Archivo | SHA-256 antes | SHA-256 después |
|---|---|---|
| scripts/gate.mjs | 37bd57d61161cc8a0379a6680d9b43b56f8fca32abf9c2eff1dbd5a9671cec77 | 315a2066027ac08e7ce1a5806fbcadb427368e15ca161aed58d3ea1da7212793 |
| scripts/security-scan.mjs | 3c76492bdf17b00b3413a129769e585f8852603a95b13ea40353d13119705210 | aab084aa72dc84ee2cf03fdce89a15bfb97268b828b7e7227b8440aa4ed51cb7 |
| scripts/db-reset.mjs | d4173b456e5610f84aa0e67e6f443e2e73b9e8371695c72be414a2b97dad3609 | 61857faf41f455c4c712292ddd9bd21b0417b7249d98b5cf2022a25af61eb765 |
| playwright.config.mjs | 56647a5798cef433af9ddbef8fac57b88ca23306823a16a92d7497214dfa2dfa | 56647a5798cef433af9ddbef8fac57b88ca23306823a16a92d7497214dfa2dfa |
| tests/helpers/app-path.mjs | 1bb56fa78d8b8b0c473df8af70f85506f700f7132910bf8b66564b2dff1a0ba7 | ad1a78dc7b44e773ecd06430b312816f7efab4fc9207b276bfb131e1dddcc17e |
| evidencias/separacion/comprobar-web-sola.mjs | fd4f8640f4f98617128c12c75e4a9c263c2555277197d19a3e088d6724d91e9f | 9cf8de7b4737834211b2e8a6a894a86c76dbb13fdc10f7f4e688bedd14cd5128 |
| tests/helpers/api.mjs | bb0298bd1346f7be28c3972337d46ad2b9321ba34085e2c0c76557692678cc4c | ef5a43618e5346905a220baf0b6a639850ac2dcea423e59e046f4bf34b873a44 |

sha256-depuracion.json verifica 39 archivos de código; depuracion-codigo.diff y los diffs individuales muestran los cambios. Ninguna aserción original se retiró ni relajó. Los 34 archivos de tests incluyen 32 idénticos y 2 con los cambios autorizados de rutas/fixtures. Las casillas HU se compararon antes/después. Ver equivalencia-estructural-depuracion.json y estado-gate-depuracion.json.

## Gate y auditoría
- npm run scan: limpio, 44 archivos de código revisados.
- Inventario: exactamente los mismos 24 endpoints.
- Gate HU-10: APROBADO, 67 API, 34 e2e de regresión y 3 e2e HU-10 con Chrome visible.
- Auditoría adicional: 3 API y 2 e2e con Chrome visible, 0 fallos y 0 omisiones.
- Total: 70 API y 39 e2e. Incluye streaming de 300 MiB y rechazo de 801 MiB con límite 800 y limpieza de sus temporales.
- Once HU siguen aprobadas; solo cambió automáticamente la fecha HU-10 en el estado local ignorado.

El primer intento del gate falló por error 1045 antes de preparar los datos: la copia privada de configuración tenía una contraseña desactualizada respecto al original local. Se actualizó la copia conforme al paso 7; la preparación de pruebas y el gate repetido pasaron. No se alteró la configuración de MySQL, ni sus cuentas, ni la base principal. Se preservan los logs locales, excluidos de Git. Los avisos heredados del arnés sobre shell:true y colores no son fallos de aplicación y no se silenciaron ni se cambió ese comportamiento.

## Verificación de depuración y Git
La primera revisión de 416 candidatos y la revisión posterior a pruebas de 423 candidatos dieron cero coincidencias. La revisión final comprobó los 427 blobs reales del índice, incluidos los nuevos registros y listas, con cero coincidencias en todas las categorías requeridas y cero archivos prohibidos. Se usaron los secretos locales actualizados solo en memoria y se guardaron únicamente conteos. verificacion-depuracion.json conserva esos conteos. Los prefijos y valores privados buscados no se reproducen en este reporte.

Se mantuvo la identidad local existente. Se reindexaron los 65 archivos de Tutolify/ con git rm --cached y git add, sin borrar archivos locales. El índice completo contiene 427 archivos y el commit preparado contiene 363 cambios: app depurada, arnés depurado, .gitignore y README raíz autorizado. Los archivos de la app que conservan el mismo contenido mantienen sus blobs originales, conforme al funcionamiento de Git. El índice completo está en archivos-versionados-depuracion.txt y los cambios del commit en archivos-commit-depuracion.txt; el estado exacto en git-status-depuracion.txt. El hash y la confirmación remota se añadirán al reporte local tras el push. Se compararán las otras ramas con ramas-antes-depuracion.json. No se despliega la web ni se cambian ajustes del repositorio.

## Cómo ejecutar
Desde la raíz del repositorio, con Node 24 LTS y MySQL local ya configurado:

```powershell
cd Tutolify
npm install
npm run dev
```

Desde otra terminal en la raíz:

```powershell
cd tutolify-arnes
npm install
npm run scan
npm run gate -- HU-10
npm run test:api
npm run test:e2e:headed
```

La configuración privada reside solo en la web. Las pruebas necesitan tutolify_test y su cuenta local con permisos. El estado .gate es local y no se distribuye; una copia recién clonada debe aprobar las HU en orden para generar su estado, sin editarlo a mano. La instalación nueva de la web se describe en su README. No inicializar la principal existente.

## Historial anterior
El historial anterior de GitHub sigue conteniendo la versión vieja. La medida real es hacer privado el repositorio. No se cambió su visibilidad, no se reescribió el historial, no se usó force y no se modificaron otras ramas.
