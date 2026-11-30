# 07 · Autoevaluación por HU

Al terminar cada HU (antes del gate final) crea `evidencias/HU-NN.md` copiando la plantilla de abajo. **El objetivo es encontrar tus propios errores**, no confirmarte. Marca `[x]` solo cuando lo hayas verificado de verdad, y pon la evidencia al lado (ID de prueba, consulta SQL, captura). Si dejas una casilla `[ ]`, el gate no aprueba.

## Cómo buscar tus errores (haz esto, no solo lo leas)
1. **Relee tu propio diff** de principio a fin como si lo revisara otra persona: nombres, rutas, validaciones olvidadas, `await` faltantes, conexiones sin liberar, mensajes sin acentos.
2. **Contra los criterios:** recorre cada criterio de aceptación de `docs/02` y de los wireframes; busca el elemento que falta o sobra.
3. **Intenta romperlo:** datos vacíos, enormes, con comillas y `<script>`, doble clic en "Guardar", recargar a media operación, abrir la URL de otro alumno, repetir envíos, cambiar el `id` en la URL.
4. **Mira la pantalla de verdad:** abre la app visible (`npm run dev` o el modo headed), recorre la HU como el tutor, toma capturas a 1280 px y a 390 px. ¿Se ve elegante y alineado según `docs/03`? ¿Hay textos cortados, saltos, foco perdido?
5. **Mira la BD de verdad:** consulta las tablas tocadas; ¿los valores son los esperados (acentos intactos, fechas correctas, sin duplicados)?
6. **Mira las terminales:** sin errores ni advertencias en el servidor, en la consola del navegador ni en las pruebas.
7. **Regresión:** corre todas las HU anteriores; ¿algo se rompió?

## Plantilla `evidencias/HU-NN.md`

```markdown
# Evidencia HU-NN · <título>
Fecha: AAAA-MM-DD · Gate previo: <resultado>

## 1. Criterios de aceptación
- [ ] <criterio 1 de docs/02> → evidencia: T-HUNN-01, captura evidencias/HU-NN/01.png
- [ ] <criterio 2> → ...
(uno por cada criterio y por cada prueba T-HUNN-xx)

## 2. Prueba en vivo (navegador visible en la computadora del usuario)
- [ ] Recorrí el flujo completo con Chrome visible. Pasos: ...
- [ ] Cada botón/enlace/campo de la pantalla funciona (lista): ...
- [ ] Datos persistidos verificados en MySQL. Consulta: `SELECT ...` → resultado: ...
- [ ] Sin errores en consola del navegador ni en la terminal del servidor.
- [ ] Capturas a 1280 px y 390 px guardadas en evidencias/HU-NN/.

## 3. Diseño
- [ ] Usa solo colores de la paleta y derivados (docs/03). Contraste AA verificado.
- [ ] Tipografía, espaciado de 8 px, radios y componentes según docs/03.
- [ ] Navegable con teclado; foco visible; etiquetas en todos los campos.

## 4. Seguridad
- [ ] Consultas parametrizadas; sin SELECT *; sin innerHTML con datos; npm run scan limpio.
- [ ] Recurso ajeno → 404; sin sesión → 401/redirect; tutor_id viene de la sesión.
- [ ] Ninguna respuesta incluye campos sensibles.

## 5. Autocrítica (obligatoria)
Errores o riesgos que encontré revisando mi propio trabajo y qué hice:
1. <hallazgo> → <corrección> (o "ninguno" solo si de verdad probé romperlo y justifica cómo)
2. ...

## 6. Regresión y dudas
- [ ] Pruebas de todas las HU anteriores siguen pasando.
- [ ] No quedan preguntas abiertas en PREGUNTAS.md.
```
