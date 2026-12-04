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

## Publicación automática

El workflow `.github/workflows/deploy.yml` corre en cada push y pull request:

1. **Pruebas**: regenera las páginas, comprueba que el HTML subido coincide con `build/build.js` y pasa las pruebas del motor y de la interfaz. Si algo falla, no se publica nada.
2. **Build**: genera el sitio y junta en `dist/` solo lo que se publica, con el JavaScript minificado (`node build/dist.js`), y vuelve a pasar las pruebas de interfaz sobre esa versión (`TEST_ROOT=dist node tests/ui.test.js`). Queda descargable como artefacto "sitio" durante 14 días.
3. **Publicar** (solo push a main): deja ese sitio generado en la rama `deploy`, con un `version.txt` que lleva el commit de main del que salió.

En Hostinger, una tarea programada ejecuta cada 10 minutos `hosting/actualizar-sitio.sh` (una copia que vive en el hosting, fuera de `public_html`). Si `version.txt` cambió, descarga la rama `deploy`, comprueba que es un sitio completo y actualiza `public_html`; deja un registro en `actualizar-sitio.log`. No hacen falta contraseñas ni Secrets: el repo es público y la rama se escribe con el token del propio workflow.

- Un cambio en main tarda hasta unos 10–15 minutos en verse.
- Para volver a una versión anterior: revertir el commit en main (se publica solo).
- Para pausar la publicación: desactivar la tarea programada en hPanel > Advanced > Cron Jobs.
- Opcional: la variable `SITE_URL` (Settings > Secrets and variables > Actions > Variables) con el dominio, para generar sitemap, robots y canonical.

El `?v=` de los CSS y JS es un hash del contenido de cada archivo: cambia solo cuando cambia el archivo, así que no hay que subir ningún número a mano para que los navegadores carguen la versión nueva. Los finales de línea van fijados a LF (`.gitattributes`) para que el hash sea el mismo en Windows y en GitHub.

## Protección ante caídas

- El script del hosting no deja correr dos pasadas a la vez, valida la descarga antes de tocar nada y guarda el sitio anterior en `.sitio-anterior` (junto al script). Si la copia falla o el sitio queda sin portada, lo restaura solo.
- `.github/workflows/vigilancia.yml` revisa el sitio cada 30 minutos: portada, una calculadora, los archivos de `assets/`, la página de error y que la versión publicada sea la de la rama `deploy`. Si falla, GitHub avisa por correo. Al cambiar de dominio hay que actualizar `SITIO` en ese archivo.
- `404.html` (lo genera `build.js`) es la página de error; la activa `.htaccess`. El dominio temporal de Hostinger sale con `X-Robots-Tag: noindex` para que no se indexe duplicado.
- Para volver atrás una publicación: revertir el commit en `main`; se publica solo como cualquier cambio.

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
