-- Ejecutar manualmente con una cuenta administradora en una instalación nueva.
-- Sustituye la contraseña DE EJEMPLO antes de ejecutarlo.
CREATE DATABASE IF NOT EXISTS tutolify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'tutolify_app'@'127.0.0.1' IDENTIFIED BY 'CAMBIAR_ESTA_CLAVE_DE_EJEMPLO_2026';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES
ON tutolify.* TO 'tutolify_app'@'127.0.0.1';
