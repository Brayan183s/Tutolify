# 01 · Contexto del proyecto

## Qué es Tutolify
Aplicación web para docentes tutores del **Instituto Tecnológico Superior Zacatecas Norte (ITSZN)**. Centraliza el expediente de los alumnos tutorados (datos personales y académicos, ficha de identificación, tutorías y canalizaciones) y genera el formato de canalización en Word. Cliente: la cliente. Metodología SCRUM; norma ISO 29110. Equipo: Brayan Torres Galván, Mario Alberto Ramírez Almaraz, Omar Rios Cerrillo, Luis Fabian Bautista Arceo.

Necesidades de negocio: centralizar información (ON-01, ON-04), que el tutor conozca la evolución de cada alumno (ON-02), reducir tiempo en registros manuales (ON-03), dar seguimiento a canalizaciones (ON-05). Restricción clave: **confidencialidad y seguridad de datos personales y académicos** (R-05).

## Estado
Existen wireframes de baja fidelidad aprobados (Sprint 1, ver `docs/referencias/wireframes/`). **No existe** diseño visual final ni base de datos: tú los creas (diseño en `03`, BD en `04`). Este es el Sprint 2: primera versión funcional de las 10 HU.

## Decisiones ya tomadas por el cliente/usuario (no las cuestiones)

| # | Decisión |
|---|---|
| D1 | Stack: HTML, CSS, JavaScript y MySQL; backend Node.js + Express. Todo corre en **localhost**, Windows 11. |
| D2 | Editor del usuario: VS Code. Codex se usa desde la app de Codex. |
| D3 | Paleta: la de `docs/referencias/paleta.png` (ver `03`). Sin logo por ahora (deja un espacio fácil de reemplazar). Estilo elegante y minimalista. |
| D4 | Interfaz en español. Fechas `DD/MM/AAAA`. |
| D5 | **Login con usuario (no correo).** El usuario se guarda **cifrado** (AES-256-GCM + índice HMAC para buscarlo). La contraseña se guarda con **hash bcrypt (no reversible)**: se valida comparando hashes, nunca "desencriptando". |
| D6 | Seguridad fuerte: consultas parametrizadas (anti inyección SQL), nada sensible hacia el navegador, sesión en cookie `HttpOnly`, bloqueo por intentos. Ver `05`. |
| D7 | Bloqueo: 5 intentos fallidos → 15 min. Sesión se cierra tras 30 min de inactividad. Usuario: 4–30 caracteres (letras, números, `.`, `_`). Contraseña: mínimo 8, con mayúscula, minúscula y número. |
| D8 | Solo rol **tutor** activo. La tabla de usuarios tiene `rol_id` (tutor / administrador). El administrador y su pantalla extra **no se construyen**; solo queda preparado el campo. |
| D9 | Ficha de identificación: **archivo** PDF, Word (`.doc/.docx`) o imagen (`.png/.jpg/.jpeg`), **máx. 800 MB**, guardado en carpeta del disco (no en MySQL). No se capturan sus campos. |
| D10 | Campos del alumno (todos): nombre completo, número de control, correo electrónico, teléfono, carrera, semestre, grupo. |
| D11 | Carreras: Ingeniería en Sistemas Computacionales, Ingeniería Electromecánica, Administración, Industrias Alimentarias, Contaduría. |
| D12 | Áreas de apoyo: Psicología, Servicios médicos, Asesoría académica, Trabajo social, Becas. Estatus de canalización: `pendiente`, `atendida`. |
| D13 | El tutor **puede editar y eliminar** tutorías y canalizaciones. Eliminar = **ocultar** (borrado lógico con confirmación previa). |
| D14 | Colores de estado (apagados, elegantes): error rojo tenue, pendiente ámbar tenue, atendida verde tenue. |
| D15 | Pruebas automáticas usan la BD `tutolify_test`, **nunca** `tutolify`. |
| D16 | Datos de prueba: 3 tutores, 8 alumnos por tutor, algunas tutorías y canalizaciones. Credenciales de prueba en `db/seed.mjs`. |
| D17 | Solo cifrar usuario y contraseña; los datos de alumnos van en claro en la BD (pero protegidos por permisos de acceso). |

## Decisiones menores que tomó el arnés (el usuario puede cambiarlas)
- Una sola **ficha vigente** por alumno; al subir otra, la anterior se oculta.
- El contador "Expedientes" del inicio = alumnos del tutor **con ficha cargada**.
- La fecha de una tutoría no puede ser futura. La fecha de una canalización es la de hoy y se fija al crearla.
- El número de control **no es editable** en HU-05 (el wireframe no lo muestra).
- Consultas a recursos ajenos devuelven **404** (no 403) para no revelar que existen.
- El `.docx` de canalización incluye, además de los 4 campos del wireframe, número de control, carrera, semestre, grupo, nombre del tutor y espacios de firma.

## Glosario
- **Tutor:** docente que usa el sistema. **Alumno tutorado:** estudiante asignado a un tutor.
- **Expediente:** vista que reúne todo lo del alumno. **Tutoría/atención:** sesión registrada (entrevista inicial o atención individual).
- **Canalización:** solicitud de atención a un área de apoyo, con formato Word descargable.
