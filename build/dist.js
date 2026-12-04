// Junta en dist/ solo lo que se publica: index.html, una carpeta por página, assets/ y, si existen,
// sitemap.xml, robots.txt, .htaccess, favicon y páginas de error. Uso: node build/dist.js (después de build.js)
const fs = require("fs");
const path = require("path");
const { pages } = require("./pages.js");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "dist");

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const copy = (rel) => {
  const from = path.join(ROOT, rel);
  if (!fs.existsSync(from)) return false;
  fs.cpSync(from, path.join(OUT, rel), { recursive: true });
  return true;
};

copy("assets");
for (const p of pages) copy(p.slug ? p.slug : "index.html");
const extras = ["sitemap.xml", "robots.txt", ".htaccess", "favicon.ico", "favicon.svg", "404.html"].filter(copy);
console.log(`dist/ listo: ${pages.length} páginas + assets` + (extras.length ? " + " + extras.join(", ") : ""));
