// Junta en dist/ solo lo que se publica: index.html, una carpeta por página, assets/ y, si existen,
// sitemap.xml, robots.txt, .htaccess, favicon y páginas de error, con el JavaScript minificado.
// Uso: node build/dist.js (después de build.js). Para probar lo que se publica: TEST_ROOT=dist node tests/ui.test.js
const fs = require("fs");
const path = require("path");
const { pages } = require("./pages.js");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "dist");

// Se vacía el contenido (no la carpeta) para que no falle si otro programa la tiene abierta.
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
const copy = (rel) => {
  const from = path.join(ROOT, rel);
  if (!fs.existsSync(from)) return false;
  fs.cpSync(from, path.join(OUT, rel), { recursive: true });
  return true;
};

copy("assets");
for (const p of pages) copy(p.slug ? p.slug : "index.html");
const extras = ["sitemap.xml", "robots.txt", ".htaccess", "favicon.ico", "favicon.svg", "apple-touch-icon.png", "404.html"].filter(copy);

(async () => {
  const { minify } = require("terser");
  const dir = path.join(OUT, "assets");
  let before = 0, after = 0;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const file = path.join(dir, f);
    const src = fs.readFileSync(file, "utf8");
    const out = await minify(src, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
    fs.writeFileSync(file, out.code);
    before += src.length; after += out.code.length;
  }
  console.log(`dist/ listo: ${pages.length} páginas + assets (JS ${Math.round(before / 1024)} → ${Math.round(after / 1024)} KB)` + (extras.length ? " + " + extras.join(", ") : ""));
})().catch((e) => { console.error(e); process.exit(1); });
