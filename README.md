# Calculadora de Parley

Sitio estático de calculadoras de apuestas para América Latina: directa, parley de 2 a 15 logros y sistemas (k de n, Trixie, Patente, Yankee, Canadiense, Heinz, Super Heinz, Goliat), con convertidor de logros, glosario y ayuda. Todo el cálculo ocurre en el navegador; no hay servidor.

## Estructura

- `assets/engine.js`: motor de cálculo. Es el motor de la v1.0 sin cambios (verificado contra 188 casos de la referencia británica). No se toca sin volver a pasar las pruebas.
- `assets/app.js`: interfaz. Decide qué tipos del motor se muestran y cómo se llaman; aplica el bono por número de logros y el tope.
- `assets/styles.css`: estilos.
- `build/pages.js`: lista de páginas (título, descripción, texto de introducción, preselección de la calculadora).
- `build/content.js`: textos del glosario, ayuda y páginas legales.
- `build/build.js`: genera `index.html` y una carpeta por página.
- `tests/engine.test.js`: pruebas del motor contra reglas publicadas de operadores.
- `tests/ui.test.js`: pruebas de la interfaz en un DOM simulado (jsdom), página por página.

## Cómo generar el sitio

```
npm install
node build/build.js                    # sin sitemap
node build/build.js https://tudominio.com   # con sitemap.xml y robots.txt
```

El resultado son `index.html`, las carpetas de cada página y `assets/`. Para publicar, se sube todo eso a la raíz del hosting (Hostinger: `public_html`).

## Cómo probar

```
node tests/engine.test.js
node tests/ui.test.js
```

## Cómo añadir una calculadora rápida

Añade una entrada en `build/pages.js` (slug, título, descripción, h1, preselección e introducción) y otra en la lista `quick`. Vuelve a generar.

## Decisiones

- Logro americano por defecto, con decimal y fracción como alternativa. Moneda por defecto USD.
- Empate / no acción: el logro sale del ticket y el parley se paga con los que quedan (regla de las casas de la región).
- Bono por número de logros: plantillas de Apuestas Royal (Comboboost) y Bet593 (Combiyapa), o tabla personalizada. Se aplica sobre la ganancia neta.
- No hay cuotas en vivo, ni afiliación, ni recomendaciones de apuesta.
