# Renta Fija en la Terminal Absoluta · guía para Silvio

La sección **Renta Fija** de la Terminal se arma con un solo archivo: `terminal/rf.js`, en este repo. Lo mantenés vos.
Un robot de la Terminal mira cada tanto (suele tardar unas horas, según GitHub) si cambió; si cambió, lo revisa, lo prueba en un navegador y lo publica solo.

## Si trabajás con tu Claude

Pedile siempre las dos cosas: el cambio en `index.html` (tu web) y el mismo cambio en `terminal/rf.js` (la Terminal). Si solo cambia
`index.html`, la Terminal no se entera. La versión publicada, para partir de ahí, está siempre en https://terminalabsoluta.com/app/js/rf.js

## Cambiar algo

1. Editá `terminal/rf.js` (por ejemplo, sumar una ON a `ONS_DEF`, una letra a `PESOS`, un bono a `CER` o una calificación a `CALIF`).
   Arriba de todo están los **DATOS**; después los **CÁLCULOS** (los mismos de tu web) y al final la **PANTALLA**.
2. Probalo en tu compu: abrí `terminal/prueba.html` con doble clic. Usa los estilos de la Terminal y tu `prices.json`.
3. Hacé commit en `main`. En unas horas está en la Terminal, sin pasar por Gonza.
4. Fijate cómo salió en **https://terminalabsoluta.com/rf_estado.json**:
   - `"publicado": true` → ya se ve en la Terminal.
   - `"publicado": false` → no se publicó y sigue la versión anterior; en `"motivos"` dice por qué. Lo corregís y volvés a subir.

Los precios no se tocan: la sección sigue leyendo el `prices.json` que publica tu robot de IOL.

## Qué rechaza la revisión

Para que nada de la sección pueda afectar al resto de la Terminal:

- Todo tiene que estar dentro de `rf.js` y armarse dentro de `document.getElementById("top-rf")`. Tiene que seguir existiendo `window.TA_rf`.
- Del documento solo se puede usar `getElementById("top-rf")`, `getElementById("rf-css")`, `createElement` y `head.appendChild` (para los estilos).
- Nada de cargar otros scripts, `eval`, `new Function`, `import`, `document.write`, cookies, `XMLHttpRequest`, `WebSocket` ni `sendBeacon`.
- Un solo `fetch`, el de `SITE + 'prices.json'`. Links solo a tu web y a terminalabsoluta.com.
- De la cuenta de la persona solo se lee la sesión (`getSession`). En la base, solo tablas y funciones `rf_…` (`rf_contenido`, `rf_cartera`, `rf_alertas`, `rf_suscriptores`, `rf_es_pro`, `rf_prueba`, `rf_alta`…).
- Que abra sin errores en compu y en celular, y que las tablas, la curva y la ficha tengan datos.

Los ids se escriben como en tu web (`#liq`, `#tbl`…): la función `$` les agrega `rf-` sola para que no choquen con el resto de la Terminal.

## Plan Pro (aparte de la Terminal Pro, misma cuenta)

- Cualquiera con cuenta de la Terminal puede activar **7 días de prueba gratis** desde la pestaña ★ Plan Pro.
- Vos (y Gonza) ven una pestaña más: **Administrar**. Ahí:
  - ves la lista de suscriptores (en prueba, pagos, vencidos) con **+1 mes**, **+1 año** y **Desactivar**;
  - das de alta a cualquiera por su mail (tiene que tener cuenta en la Terminal);
  - cargás las **carteras recomendadas** y las **fichas de empresas** (en JSON, con el mismo formato de tu web). Al guardar, ya las ven los suscriptores.
- **Alertas:** le llegan a la persona al celular (si activó los avisos de la Terminal) y por mail, desde no-responder@terminalabsoluta.com. Se revisan cada 15 minutos con la rueda abierta.
- Completá la constante `CONTACTO` (arriba de todo) con cómo querés que te contacten para suscribirse: el texto del botón y un link (WhatsApp, mail o formulario).

## Tu web de siempre

`index.html` y GitHub Pages siguen funcionando igual y aparte. Si cambiás datos (por ejemplo, una ON nueva), hacelo también en `terminal/rf.js` para que se vea en la Terminal.
