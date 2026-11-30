# 03 · Diseño visual

Los wireframes (`docs/referencias/wireframes/`) definen **estructura y navegación** (ya aprobados por el cliente). Tú aportas el **estilo**: elegante, minimalista, sereno, inspirado en la paleta "Marble Elegance" (`docs/referencias/paleta.png`). Mucho aire, pocas líneas, jerarquía clara, cero ruido.

## Paleta (tokens CSS en `public/css/tokens.css`)

| Token | Hex | Uso |
|---|---|---|
| `--marmol` | `#F8F8F4` | Fondo general de la app |
| `--marfil` | `#F2ECE5` | Superficies secundarias: menú lateral, tarjetas destacadas, hover suave |
| `--gris-claro` | `#D5D5D2` | Bordes, divisores, encabezados de tabla, fondos de campos deshabilitados |
| `--piedra` | `#A5A5A2` | Íconos, placeholders, detalles. **No usar como color de texto** (contraste insuficiente) |
| `--carbon` | `#2D2D2D` | Texto principal, botones primarios, títulos |

Derivados permitidos (solo estos):
- `--texto-suave: #5E5E5A` — texto secundario (contraste ≥ 4.5:1 sobre `--marmol`).
- `--superficie: #FFFFFF` — tarjetas y campos sobre `--marmol`, para dar elevación sutil.
- `--carbon-hover: #1F1F1F` — hover de botón primario.
- Estados (apagados): error `#8C3B3B` sobre `#F3E2E0`; pendiente `#7A5A1E` sobre `#F5EAD0`; atendida `#3F6B4F` sobre `#E1ECE3`; foco: anillo `--carbon` 2 px con separación 2 px.

**Verifica el contraste (WCAG AA ≥ 4.5:1 en texto) de cada combinación y documéntalo en `evidencias/HU-00.md`.** Si alguna falla, oscurece el texto, no la paleta base.

## Tipografía (fuentes locales con `@fontsource`, sin CDN)
- Títulos y marca: **Cormorant Garamond** (serif elegante, 500–600). "TUTOLIFY" en mayúsculas con espaciado de letras amplio (`letter-spacing: .18em`).
- Texto e interfaz: **Inter** (400/500/600). Tamaño base 16 px, interlineado 1.6.
- Escala: 12 / 14 / 16 / 20 / 28 / 40 px. Títulos de página 28–40 px serif.

## Forma y espacio
- Rejilla de 8 px. Contenedor de contenido máx. 1120 px. Espaciado generoso (tarjetas con padding 24–32 px).
- Radios: 10 px tarjetas, 8 px campos y botones. Bordes de 1 px `--gris-claro`. Sombras casi imperceptibles (`0 1px 2px rgba(45,45,45,.06)`), nada de degradados vistosos.
- Animaciones sutiles (150–200 ms, `ease`), respeta `prefers-reduced-motion`.
- Íconos: SVG en línea, trazo fino (estilo lineal), color `--carbon` o `--piedra`. Sin emojis.

## Componentes
- **Botón primario:** fondo `--carbon`, texto `--marmol`, hover `--carbon-hover`. **Secundario:** borde `--carbon`, fondo transparente. **Terciario/enlace:** texto con subrayado fino. Deshabilitado: `--gris-claro` con texto `--texto-suave`. Alto mínimo 44 px (área táctil).
- **Campos:** etiqueta arriba (siempre visible, enlazada con `for`), borde `--gris-claro`, foco con anillo `--carbon`, error con borde `#8C3B3B` + mensaje debajo con icono, `aria-invalid` y `aria-describedby`.
- **Tabla/lista:** encabezado `--gris-claro` en mayúsculas pequeñas; filas con separador fino; hover `--marfil`. En móvil, filas como tarjetas.
- **Insignias de estatus:** píldora con los colores de estado.
- **Diálogos (modal):** fondo velado `rgba(45,45,45,.45)`, tarjeta centrada, foco atrapado, `Esc` cierra, `role="dialog"` + `aria-modal`. **Se usan en lugar de `confirm()`/`alert()`.**
- **Avisos (toast):** esquina superior derecha, `role="status"`, desaparecen a los 4 s; errores `role="alert"`.
- **Estados vacíos:** ícono suave + mensaje + acción.
- **Carga:** texto "Cargando…" discreto o esqueleto gris; deshabilitar botón mientras se envía (evita doble envío).

## Estructura de pantallas (de los wireframes)
- **Login (`HU01.png`):** tarjeta centrada sobre `--marmol`; arriba un **espacio de logo** (placeholder SVG fácil de sustituir en `public/img/logo.svg`) y "TUTOLIFY"; título "Iniciar sesión"; campos Usuario y Contraseña (con botón mostrar/ocultar); botón primario "Iniciar sesión" a ancho completo; mensajes de error con `role="alert"`.
- **Shell de la app (`PANTALLA PRINCIPAL.png`, `HU02.png`):** cabecera superior con "TUTOLIFY" a la izquierda y a la derecha el nombre del tutor con avatar (ícono de persona) y menú desplegable (Cerrar sesión). Menú lateral en `--marfil` con título "MENÚ" y: Inicio, Mis alumnos, Expedientes, Tutorías, Canalizaciones, Cerrar sesión; la opción activa en negrita con indicador lateral. En pantallas < 900 px el menú se vuelve un panel deslizable con botón hamburguesa.
- **Inicio:** "Panel principal" + "Bienvenido al sistema de tutorías"; 4 tarjetas (Alumnos asignados, Tutorías registradas, Canalizaciones, Expedientes) con ícono, etiqueta y cifra grande en serif; sección "Acceso rápido" con botón "Consultar mis alumnos".
- **Mis alumnos (`HU02.png`):** título, buscador, tabla Nombre / datos básicas / Acción ("Ver expediente").
- **Expediente (`HU03.png`):** avatar + "Expediente del alumno" + nombre; tarjetas "Información personal" e "Información académica" (listas de etiqueta/valor); acciones en cuadrícula (Editar información, Cargar ficha, Registrar tutoría, Ver historial, Canalizar alumno); secciones de ficha, tutorías y canalizaciones (HU-09).
- **Cargar ficha (`HU04.png`), Editar (`HU05.png`), Registrar atención (`HU06.png`), Nueva canalización (`HU08.png`):** formularios en tarjeta centrada (máx. 720 px), campos agrupados por sección, botones Cancelar (secundario) y Guardar (primario) alineados a la derecha. Zona de archivo con borde punteado `--gris-claro` y soporte de arrastrar y soltar además del botón.
- **Historial (`HU07.png`):** selector de alumno, tabla Fecha / Tipo / Observaciones, botón "Nueva atención".
- **Formato de canalización (`HU08_DESCARGA.png`):** hoja de vista previa tipo papel (blanca, sombra suave, encabezado institucional centrado) + botones Regresar / Descargar Word.

## Reglas de calidad visual (se revisan en la autoevaluación)
- Un solo punto focal por pantalla; títulos serif, interfaz sans.
- Alineaciones y espaciados consistentes (solo múltiplos de 8). Sin desbordes horizontales a 390, 768 y 1280 px.
- Toda la app navegable con teclado; foco siempre visible; todos los campos con etiqueta.
- Colores solo de la paleta y derivados listados. Prohibido añadir colores nuevos o gradientes.
- Textos en español correcto, con acentos; sin textos "lorem". Fechas `DD/MM/AAAA`.
