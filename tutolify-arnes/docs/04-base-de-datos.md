# 04 · Base de datos (MySQL, local)

## Entorno
- Servidor MySQL local, `127.0.0.1:3306`. Bases: `tutolify` (principal, ya creada, vacía) y `tutolify_test` (pruebas, ya creada por el usuario con `db/00_crear_usuario_codex.sql`).
- Tu usuario: `codex_tutolify` con permisos **solo** sobre esas dos bases (SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES, TRIGGER, etc.). No puedes crear bases ni usuarios; no lo intentes.
- Antes de empezar, verifica la conexión y anota en `PROGRESS.md` la versión (`SELECT VERSION()`), el `sql_mode` y el `default_authentication_plugin`/plugin del usuario. Si `mysql2` no puede autenticar, **pregunta** (no cambies configuraciones del servidor).
- Charset `utf8mb4`, collation `utf8mb4_0900_ai_ci` (o `utf8mb4_unicode_ci` si la versión no la soporta). Motor InnoDB. Zona horaria: guarda fechas `DATE` / `DATETIME` y evita conversiones implícitas.
- `db/schema.sql` **no** debe contener `CREATE DATABASE` ni `USE`: la conexión ya elige la base. Empieza con `SET FOREIGN_KEY_CHECKS=0; DROP TABLE IF EXISTS …; SET FOREIGN_KEY_CHECKS=1;` y crea todo desde cero (idempotente). Una vez entregada la versión final al cliente, los cambios posteriores deben ir en `db/migraciones/NNN_descripcion.sql`.

## Esquema (nombres sugeridos; amplía solo con justificación)

| Tabla | Campos clave |
|---|---|
| `roles` | `id` PK, `nombre` UNIQUE (`tutor`, `administrador`) |
| `usuarios` | `id` PK, `usuario_cifrado` VARBINARY(255) (IV‖TAG‖texto cifrado AES-256-GCM), `usuario_hash` CHAR(64) UNIQUE (HMAC-SHA256 del usuario normalizado), `password_hash` VARCHAR(100) (bcrypt), `rol_id` FK→roles, `intentos_fallidos` TINYINT UNSIGNED DEFAULT 0, `bloqueado_hasta` DATETIME NULL, `ultimo_acceso` DATETIME NULL, `activo` TINYINT(1) DEFAULT 1, `creado_en` |
| `tutores` | `id` PK, `usuario_id` FK UNIQUE→usuarios, `nombre_completo` VARCHAR(120) |
| `carreras` | `id` PK, `nombre` UNIQUE (las 5 de D11) |
| `alumnos` | `id` PK, `tutor_id` FK→tutores, `numero_control` VARCHAR(20) UNIQUE, `nombre_completo` VARCHAR(120), `correo` VARCHAR(254), `telefono` CHAR(10), `carrera_id` FK→carreras, `semestre` TINYINT UNSIGNED CHECK 1–12, `grupo` VARCHAR(10), `creado_en`, `actualizado_en` |
| `fichas_identificacion` | `id` PK, `alumno_id` FK, `subido_por_tutor_id` FK, `nombre_original` VARCHAR(255), `nombre_almacenado` CHAR(36+ext) UNIQUE, `mime` VARCHAR(100), `tamano_bytes` BIGINT UNSIGNED, `requisitada` TINYINT(1), `creado_en`, `eliminado_en` NULL |
| `tutorias` | `id` PK, `alumno_id` FK, `tutor_id` FK, `tipo` ENUM('entrevista_inicial','atencion_individual'), `fecha` DATE, `observaciones` TEXT, `creado_en`, `actualizado_en`, `eliminado_en` NULL |
| `areas_apoyo` | `id` PK, `nombre` UNIQUE (las 5 de D12) |
| `canalizaciones` | `id` PK, `alumno_id` FK, `tutor_id` FK, `area_apoyo_id` FK, `motivo` TEXT, `fecha` DATE, `estatus` ENUM('pendiente','atendida') DEFAULT 'pendiente', `creado_en`, `actualizado_en`, `eliminado_en` NULL |
| `bitacora_seguridad` | `id` PK, `usuario_id` NULL, `evento` VARCHAR(40), `ip` VARCHAR(45), `detalle` VARCHAR(255) (**nunca** contraseñas), `creado_en` |
| `sesiones` | La crea/administra `express-mysql-session` (o equivalente). Permisos ya cubiertos. |

Reglas: claves foráneas con `ON UPDATE CASCADE` y **sin** `ON DELETE CASCADE` hacia datos del expediente (el borrado es lógico con `eliminado_en`). Índices en `alumnos(tutor_id)`, `tutorias(alumno_id, fecha)`, `canalizaciones(alumno_id, estatus)`, y las columnas únicas. `CHECK` para rangos donde el motor los soporte; **la validación real está en el servidor**.

## Datos de prueba (`db/seed.mjs`)
Exporta `export default async function seed(conn)`; usa las mismas funciones de cifrado/hash que la aplicación (no dupliques lógica).
- Roles, 5 carreras, 5 áreas de apoyo.
- 3 tutores (ver `db/seed.mjs`): `tutor.garcia` (Prof. María Elena García Ruiz), `tutor.lopez` (Prof. Jorge Alberto López Díaz), `tutor.ramos` (Prof. Laura Patricia Ramos Soto).
- 24 alumnos (8 por tutor) con nombres mexicanos realistas y distintos, números de control tipo `2026xxxx` (8 dígitos, únicos), correos `@itszn.edu.mx` de ejemplo, teléfonos de 10 dígitos, carreras repartidas entre las 5, semestres 1–10, grupos `A`, `B`, `C`.
- Por tutor: ≈6 tutorías repartidas en 3–4 alumnos (mezcla de ambos tipos y fechas de los últimos 2 meses), 2–3 canalizaciones (mezcla `pendiente`/`atendida`, distintas áreas). Una tutoría oculta y una canalización oculta (para probar el borrado lógico).
- No hay fichas en el seed (son archivos reales; las pruebas las crean).
- Idempotente: se puede ejecutar varias veces tras `db:reset`.

## Cifrado y claves (resumen; detalle en `05`)
`ENCRYPTION_KEY` (32 bytes, base64) cifra el usuario con AES-256-GCM (IV aleatorio de 12 bytes por registro). `HMAC_KEY` (32 bytes, base64, **distinta**) genera `usuario_hash` para buscar. Las claves de **pruebas** y de **desarrollo** pueden ser iguales en `.env`, pero nunca van en el repositorio.

## Verificación en cada HU
Además de comprobar por pantalla, cada prueba e2e que guarda datos debe **consultar la BD con SQL** para confirmar que la fila existe con los valores esperados. En la autoevaluación incluye la consulta usada y su resultado (sin datos sensibles).
