// Generador del sitio. Uso: node build/build.js [https://dominio.com]
// Escribe index.html en la raíz y una carpeta por página rápida o de contenido.
const fs = require("fs");
const path = require("path");
const { site, pages, quick } = require("./pages.js");
const content = require("./content.js");
const ROOT = path.join(__dirname, "..");
// ?v= de cada archivo de assets: las 8 primeras cifras de su hash. Cambia solo cuando cambia el archivo,
// así el navegador y la caché del hosting cargan la versión nueva sin tener que subir el número a mano.
const crypto = require("crypto");
const hashes = {};
const v = (file) => (hashes[file] = hashes[file] || crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, "assets", file))).digest("hex").slice(0, 8));
const SITE_URL = (process.argv[2] || "").replace(/\/$/, "");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function nav(base, current) {
  const items = [["", "Inicio"], ["#rapidas", "Calculadoras rápidas"], ["#comparar", "Comparar"], ["glosario/", "Glosario"], ["ayuda/", "Ayuda"], ["#ajustes", "Ajustes"]];
  return `<nav class="menu" aria-label="Navegación principal"><div class="bar">
  <a class="brand" href="${base}">${site.brandHtml}</a>
  <ul>${items.map(([h, l]) => `<li><a class="item" href="${h.startsWith("#") ? (current.kind === "calc" ? h : base + h) : base + h}" ${h === current.slugHref ? 'aria-current="page"' : ""}>${l}</a></li>`).join("")}</ul>
  <div class="prefs">
    <div class="field"><label for="currency">Moneda</label><select id="currency"></select></div>
    <div class="field"><label for="odds_format">Formato</label><select id="odds_format"><option value="A">Logro · -110</option><option value="D">Decimal · 1.91</option><option value="F">Fracción · 10/11</option></select></div>
  </div>
</div></nav>`;
}

function quickGrid(base, slug) {
  return `<div class="quick" id="quick">${quick.map(([s, n, d]) => `<a href="${base}${s ? s + "/" : ""}" ${s === slug ? 'aria-current="page"' : ""}><b>${n}</b><small>${d || "&nbsp;"}</small></a>`).join("")}</div>`;
}

function footer(base) {
  return `<footer>
  <nav aria-label="Pie de página"><a href="${base}">Inicio</a><a href="${base}#rapidas">Calculadoras rápidas</a><a href="${base}glosario/">Glosario</a><a href="${base}ayuda/">Ayuda</a><a href="${base}como-se-financia/">Cómo se financia</a><a href="${base}juego-responsable/">Juego responsable</a><a href="${base}privacidad/">Privacidad</a><a href="${base}terminos/">Términos</a><a href="${base}contacto/">Contacto</a></nav>
  <div><span class="chip18">18+</span> ${site.rg}</div>
  <div>© 2026 ${site.brand} · versión ${site.version} · Motor de cálculo verificado contra reglas publicadas de operadores y contra la referencia británica (188 casos en v1.0).</div>
</footer>`;
}

const CALC = `
<div class="grid" id="calculadora">
  <div>
    <section class="card">
      <h2><span class="n">1</span> Tipo de apuesta</h2>
      <div class="modes" id="modes" role="group" aria-label="Tipo de apuesta"></div>
      <div id="sysrow" hidden><div class="types" id="types"></div></div>
      <div class="desc" id="desc"></div>
    </section>
    <section class="card">
      <h2><span class="n">2</span> Logros y monto</h2>
      <div class="row">
        <div class="field" id="k_field" hidden><label for="ksel">Logros por parley (k)</label><input type="number" id="ksel" min="2" max="14" step="1" value="2"><small>Tamaño de cada parley del sistema</small></div>
        <div class="field"><label for="nsel">Cantidad de logros</label><input type="number" id="nsel" min="1" max="15" step="1" value="3"><small id="nsel_help">2 a 15</small></div>
        <div class="field"><label for="stake" id="stake_label">Monto</label><input type="text" id="stake" inputmode="decimal" value="10"><small id="stake_help">Lo que pones en el ticket</small></div>
        <div class="field" id="stake_type_field" hidden><label for="stake_type">El monto es</label><select id="stake_type"><option value="U">Por cada apuesta</option><option value="M">Total, repartido (redondeo abajo)</option><option value="E">Total, repartido exacto</option></select></div>
      </div>
    </section>
    <section class="card">
      <h2><span class="n">3</span> Resultados</h2>
      <div class="tablewrap"><table id="seltable">
        <thead><tr><th>#</th><th>Resultado</th><th id="th_odds">Logro</th><th>Equivale a</th></tr></thead>
        <tbody id="selbody"></tbody>
      </table></div>
      <div class="actions">
        <button type="button" class="btn" id="calc">Calcular</button>
        <button type="button" class="btn alt" id="compare">Comparar</button>
        <button type="button" class="btn alt" id="clear">Limpiar</button>
      </div>
    </section>
    <details id="settings">
      <summary id="ajustes">Ajustes: bono por número de logros</summary>
      <div class="inner">
        <div class="row">
          <div class="field"><label for="bonus_tpl">Bono de tu casa</label><select id="bonus_tpl"></select><small id="bonus_help"></small></div>
        </div>
        <div class="bonus-table" id="bonus_custom" hidden></div>
        <p style="margin:0;font-size:13px;color:var(--muted)">El bono se suma a la ganancia neta de un parley ganador según cuántos logros tenga. Cada casa publica su tabla y su logro mínimo; si tu casa no está, usa Personalizado. Las tablas pueden cambiar: la cifra que manda es la de tu casa.</p>
      </div>
    </details>
    <details id="cmpbox" hidden>
      <summary id="comparar">Comparar tipos de apuesta</summary>
      <div class="inner cmp">
        <div class="field"><label>Comparar con</label><div class="seg" id="cmp_basis"><button type="button" data-v="unit" aria-pressed="true">Mismo monto por apuesta</button><button type="button" data-v="total" aria-pressed="false">Mismo monto total</button></div></div>
        <p id="cmp_note" style="margin:0;color:var(--muted);font-size:13px"></p>
        <div class="tablewrap scrollhint"><table id="cmptable"><thead><tr><th>Tipo</th><th>Apuestas</th><th>Por apuesta</th><th>Monto total</th><th>Premio</th><th>Ganancia neta</th></tr></thead><tbody></tbody></table></div>
        <p style="margin:0;color:var(--muted);font-size:12px">La fila en verde es la de mayor ganancia neta con estos resultados; mira también cuánto arriesga. En pantallas pequeñas la tabla se desliza hacia los lados.</p>
      </div>
    </details>
  </div>
  <aside>
    <div class="ticket">
      <div class="head"><span>Ticket</span><span class="name" id="t_name"></span></div>
      <dl>
        <dt>Apuestas</dt><dd id="t_bets">—</dd>
        <dt>Monto por apuesta</dt><dd id="t_unit">—</dd>
        <dt>Monto total</dt><dd id="t_stake">—</dd>
        <div style="display:contents" id="t_odds_row" hidden><dt>Logro combinado <small>producto de los logros</small></dt><dd id="t_odds">—</dd></div>
        <div style="display:contents" id="t_base_row" hidden><dt>Premio sin bono</dt><dd id="t_base">—</dd></div>
        <div style="display:contents" id="t_bonus_row" hidden><dt id="t_bonus_label">Bono por logros</dt><dd id="t_bonus">—</dd></div>
        <dt>Premio <small>lo que cobras, con tu monto incluido</small></dt><dd id="t_ret">—</dd>
      </dl>
      <div class="big"><div class="l">Ganancia neta <small>premio menos monto total</small></div><div class="v" id="t_profit">—</div></div>
      <div class="break" id="t_break"></div>
      <div class="msg" id="t_msg">Pulsa Calcular para ver el premio.</div>
      <div class="rg">Apuesta solo lo que puedes perder. 18+</div>
      <div class="tools"><button type="button" id="copy">Copiar ticket</button><button type="button" id="share">Compartir</button></div>
    </div>
  </aside>
</div>`;

const CONVERTER = `
<section class="card" style="margin-top:28px">
  <h2>Convertidor</h2>
  <div class="row">
    <div class="field"><label for="cv_in">Logro o cuota</label><input type="text" id="cv_in" inputmode="decimal" placeholder="-150, 2.50 o 3/2" value="-150"><small>Acepta americano con signo (-150, +150), decimal con punto o coma (2.50, 2,50) y fracción (3/2)</small></div>
  </div>
  <p class="cv-err" id="cv_err" role="alert" hidden></p>
  <div class="conv-box">
    <div><label>Americano</label><output id="cv_a">—</output></div>
    <div><label>Decimal</label><output id="cv_d">—</output></div>
    <div><label>Fracción</label><output id="cv_f">—</output></div>
    <div><label>Probabilidad implícita</label><output id="cv_p">—</output></div>
    <div><label>100 pagan</label><output id="cv_r">—</output></div>
  </div>
</section>`;

function faqHtml(faq) {
  if (!faq) return "";
  return `<section class="content faq" style="margin-top:28px"><h2>Preguntas frecuentes</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;
}
function faqSchema(faq) {
  if (!faq) return "";
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}</script>`;
}

function page(p) {
  const base = p.base || (p.slug ? "../" : "./");
  p.slugHref = p.slug ? p.slug + "/" : "";
  const url = SITE_URL ? `${SITE_URL}/${p.slugHref}` : "";
  const isCalc = p.kind === "calc";
  const appSchema = JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: p.title, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0" }, inLanguage: "es", url: url || undefined });
  const body = isCalc ? CALC : p.kind === "converter" ? CONVERTER : `<section class="content" style="margin-top:28px">${p.html || content[p.body]}</section>`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} | ${site.brand}</title>
<meta name="description" content="${esc(p.desc)}">
${url ? `<link rel="canonical" href="${url}">` : ""}
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:type" content="website">
${p.noindex ? `<meta name="robots" content="noindex">\n` : ""}<meta name="color-scheme" content="light dark">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Lato:wght@300;400;700&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Lato:wght@300;400;700&display=swap"></noscript>
<link rel="stylesheet" href="${base}assets/styles.css?v=${v("styles.css")}">
${isCalc || p.kind === "converter" ? `<script type="application/ld+json">${appSchema}</script>` : ""}
${faqSchema(p.faq)}
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: url ? SITE_URL + "/" : "./" }].concat(p.slug ? [{ "@type": "ListItem", position: 2, name: p.crumb, item: url || p.slugHref }] : []) })}</script>
</head>
<body>
${nav(base, p)}
<div class="wrap">
<main id="contenido">
  <header class="top" id="inicio">
    ${p.slug ? `<div class="crumbs"><a href="${base}">Inicio</a> › ${esc(p.crumb)}</div>` : ""}
    <div class="tag">${site.tagline}</div>
    <div class="titles"><h1>${p.h1}</h1><span class="version">versión ${site.version}</span></div>
    ${isCalc ? '<a class="gocalc" href="#calculadora">Ir a calcular</a>' : ""}
    <div class="intro-row">
      <div class="intro">${p.intro || ""}</div>
      <aside class="ad-slot" aria-label="Espacio publicitario"><div><b>Publicidad</b>Espacio reservado · 300 × 250</div></aside>
    </div>
  </header>
  ${body}
  ${faqHtml(p.faq)}
  <section class="card" id="rapidas" style="margin-top:28px">
    <h2>Calculadoras rápidas</h2>
    <p style="margin:0 0 12px;color:var(--muted);font-size:14px">Cada una abre la calculadora con el tipo de apuesta y la cantidad de logros ya puestos. Guárdala en la pantalla de inicio del teléfono.</p>
    ${quickGrid(base, p.slug)}
  </section>
</main>
  ${footer(base)}
</div>
<div class="toast" id="toast" role="status"></div>
<script>window.CALC_PRESET=${JSON.stringify(p.preset || {})};</script>
<script defer src="${base}assets/prefs.js?v=${v("prefs.js")}"></script>
${isCalc || p.kind === "converter" ? `<script defer src="${base}assets/engine.js?v=${v("engine.js")}"></script>` : ""}
${isCalc ? `<script defer src="${base}assets/app.js?v=${v("app.js")}"></script>` : ""}
${p.kind === "converter" ? `<script defer src="${base}assets/converter.js?v=${v("converter.js")}"></script>` : ""}
</body>
</html>
`;
}

// Página de error 404: la sirve .htaccess (ErrorDocument). Usa rutas desde la raíz porque puede salir en cualquier carpeta.
const notFound = { slug: "404", base: "/", kind: "error", noindex: true, crumb: "Página no encontrada",
  title: "Página no encontrada", desc: "La página que buscas no existe o cambió de dirección. Vuelve a la calculadora de parley o elige una calculadora rápida.",
  h1: "Página <span>no encontrada</span>", intro: "<p>La dirección que abriste no existe o cambió. Puedes volver al inicio o elegir una calculadora rápida aquí abajo.</p>",
  html: '<p><a class="gocalc" href="/">Ir a la calculadora de parley</a></p>' };
fs.writeFileSync(path.join(ROOT, "404.html"), page(notFound)
  .replace(/<link rel="canonical"[^>]*>\n?/, "")
  .replace(/<script type="application\/ld\+json">[^\n]*"BreadcrumbList"[^\n]*<\/script>\n?/, ""));

let count = 0;
for (const p of pages) {
  const dir = p.slug ? path.join(ROOT, p.slug) : ROOT;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), page(p));
  count++;
}
if (SITE_URL) {
  const urls = pages.map((p) => `<url><loc>${SITE_URL}/${p.slug ? p.slug + "/" : ""}</loc></url>`).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
}
console.log(`${count} páginas generadas` + (SITE_URL ? ` con sitemap para ${SITE_URL}` : " (sin sitemap: pasa el dominio como argumento)"));
