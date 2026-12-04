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

## Publicación automática (GitHub Actions)

El workflow `.github/workflows/deploy.yml` corre en cada push y pull request:

1. **Pruebas**: regenera las páginas, comprueba que el HTML subido coincide con `build/build.js` y pasa las pruebas del motor y de la interfaz. Si algo falla, no se publica nada.
2. **Build** (push a main): genera el sitio y junta en `dist/` solo lo que se publica, con el JavaScript minificado (`node build/dist.js`), y vuelve a pasar las pruebas de interfaz sobre esa versión (`TEST_ROOT=dist node tests/ui.test.js`). Queda descargable como artefacto "sitio" durante 14 días.
3. **Publicar** (push a main): sube `dist/` a Hostinger por FTPS, solo los archivos que cambiaron. Está apagado hasta que exista la variable `DEPLOY_ENABLED = true`.

Configuración en Settings > Secrets and variables > Actions:

- Secrets: `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` (cuenta FTP de Hostinger).
- Variables: `DEPLOY_ENABLED` (`true` para publicar), `SITE_URL` (dominio, para sitemap, robots y canonical) y `FTP_DIR` (carpeta destino terminada en `/`, obligatoria; en Hostinger suele ser `./public_html/`).

Antes de activar la publicación: si en `public_html` ya hay un `.htaccess` propio (por ejemplo, creado desde hPanel), el del repo lo sustituye; hay que pasar al del repo lo que se quiera conservar.

El `?v=` de los CSS y JS es un hash del contenido de cada archivo: cambia solo cuando cambia el archivo, así que no hay que subir ningún número a mano para que los navegadores carguen la versión nueva. Los finales de línea van fijados a LF (`.gitattributes`) para que el hash sea el mismo en Windows y en GitHub.

## Rendimiento y caché

- Las fuentes de Google cargan sin bloquear el primer pintado y los scripts van con `defer`.
- `.htaccess` (se publica con el sitio): compresión, caché de un año para CSS/JS/SVG (llevan `?v=` por hash) y revalidación del HTML, más cabeceras de seguridad básicas. El bloque para forzar HTTPS está comentado hasta que el dominio tenga SSL.
- Lighthouse en móvil (4 de diciembre de 2026, local): rendimiento 98–100, accesibilidad, buenas prácticas y SEO 100.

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
