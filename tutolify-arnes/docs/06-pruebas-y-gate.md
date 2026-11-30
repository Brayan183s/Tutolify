# 06 · Pruebas y puerta de calidad (gate)

## Tipos de prueba
| Tipo | Herramienta | Carpeta | Base de datos |
|---|---|---|---|
| API / lógica | `node:test` + `fetch` contra la app (`createApp()` en un puerto aleatorio) | `tests/api/huNN-*.test.mjs` | `tutolify_test` |
| E2E en navegador | Playwright (Chromium) contra `http://127.0.0.1:3001` | `tests/e2e/huNN-*.spec.mjs` | `tutolify_test` |
| Escaneo de seguridad | `scripts/security-scan.mjs` | — | — |

- `NODE_ENV=test` hace que la app use `DB_NAME_TEST`. **Las pruebas jamás tocan `tutolify`.**
- Antes de cada ejecución se reinicia y repuebla `tutolify_test` (`npm run db:reset:test`; el e2e lo hace solo en `globalSetup`). Las pruebas deben ser independientes: cada prueba crea lo que necesita y no depende del orden.
- Helpers compartidos en `tests/helpers/` (iniciar app, login como tutor X, consulta SQL de verificación, generar archivos de prueba pequeños, cliente HTTP con cookies/CSRF).
- Tiempos configurables para pruebas: `LOCKOUT_MINUTES`, `SESSION_IDLE_MINUTES` aceptan decimales o `*_SECONDS_TEST` (p. ej. 2 s) para no esperar 15–30 min.

## Comandos
```
npm install                  # instalar dependencias del arnés y también en la web
npm run db:reset:test        # solo tutolify_test, con esquema/seed/.env de APP_DIR
npm run test:api             # todas las pruebas API
npm run test:e2e             # e2e sin ventana
npm run test:e2e:headed      # e2e con Chrome visible y lento
npm run scan                 # escaneo de seguridad
npm run gate -- HU-03        # puerta de calidad de la HU-03
```

## Qué hace `npm run gate -- HU-NN`
1. Verifica que la HU anterior esté **APROBADA** en `.gate/estado.json` (HU-00 no tiene previa).
2. Verifica que `PREGUNTAS.md` no tenga preguntas abiertas (`- [ ]` en *Preguntas abiertas*).
3. Verifica que existan pruebas `api` **y** `e2e` para HU-NN.
4. Corre el escaneo de seguridad (si ya existe `src/`).
5. Corre las pruebas API de HU-00…HU-NN (**regresión**) y las e2e de HU-00…HU-(NN-1) sin ventana.
6. Corre las e2e de **HU-NN con Chrome visible** (modo lento) para que el usuario vea el flujo en su computadora. Con `--sin-ventana` lo hace invisible (solo para depurar, no para aprobar).
7. Verifica la autoevaluación: `evidencias/HU-NN.md` existe, no tiene casillas `- [ ]` sin marcar, tiene mínimo 5 casillas marcadas y existe al menos una captura `evidencias/HU-NN/*.png`.
8. Si todo pasó: escribe `APROBADA` con fecha en `.gate/estado.json` y lo anuncia. Si algo falla: imprime qué falló y termina con error. **No avances.**

## Qué debe cubrir una buena prueba (checklist para escribirlas)
- Camino feliz **y** al menos un camino de error por cada regla de validación.
- Persistencia real: leer de la BD después de guardar (SQL directo), no confiar solo en la respuesta HTTP ni en la pantalla.
- Autorización: recurso propio vs. ajeno vs. sin sesión.
- Datos hostiles: vacíos, espacios, textos larguísimos, acentos, emojis, `'`, `"`, `<script>`, `%`, `_`.
- UI: que cada botón/enlace/campo de la HU exista, sea alcanzable por teclado y haga lo que dice; sin errores en consola (`page.on('console')`/`pageerror` deben fallar la prueba) y sin respuestas 4xx/5xx inesperadas.
- Nada de `waitForTimeout` arbitrarios: espera condiciones (`expect(...).toBeVisible()`).

## Si el gate falla
Lee el mensaje, reproduce, corrige **el código** (no la prueba, salvo que el requisito haya cambiado). Si lo intentaste 3 veces sin entender la causa, escribe la duda en `PREGUNTAS.md` con lo que ya probaste y detente.

## Diseño separado (2026-11-30)

APP_DIR se resuelve respecto al arnés y por defecto vale ../Tutolify. En PowerShell: `$env:APP_DIR = '../Tutolify'`. tests/helpers/app-path.mjs resuelve imports y lecturas de la web sin cambiar aserciones. scripts/, docs/, evidencias/ y .gate siguen perteneciendo al arnés.

Playwright mantiene todas sus opciones y arranca el servidor con cwd en la web. db-reset usa el .env, schema.sql y seed.mjs de la web y conserva las defensas de _test. security-scan conserva todas sus reglas y escanea src/, public/, db/ y .gitignore de APP_DIR. El gate conserva sus ocho etapas. Auditoría se ejecuta además explícitamente porque sus archivos no llevan prefijo huNN-.

Iniciar la web desde su carpeta con npm run dev. keys y db:init pertenecen solo a la web; db:init rechaza cualquier base que ya tenga tablas. No ejecutarlo sobre la principal existente. La plantilla usa tutolify_app limitado a tutolify; el arnés usa el .env local autorizado con acceso a tutolify_test.

Solo se autorizan cambios de rutas; SHA y diff por archivo en evidencias/separacion. Equivalencia: 67 API + 37 e2e, más 3 API + 2 e2e de auditoría; los mismos 24 endpoints.
