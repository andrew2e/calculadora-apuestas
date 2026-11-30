// Prueba de la interfaz en un DOM simulado: carga cada página con calculadora, ejecuta app.js y comprueba el ticket.
const { JSDOM } = require("jsdom");
const fs = require("fs"); const path = require("path");
const ROOT = path.join(__dirname, "..");
const engine = fs.readFileSync(path.join(ROOT, "assets/engine.js"), "utf8");
const app = fs.readFileSync(path.join(ROOT, "assets/app.js"), "utf8");
const pages = require("../build/pages.js").pages.filter(p => p.kind === "calc");
let ok = 0;
for (const p of pages) {
  const file = path.join(ROOT, p.slug, "index.html");
  const html = fs.readFileSync(file, "utf8");
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://example.test/" + (p.slug ? p.slug + "/" : "") });
  const w = dom.window;
  w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  const errors = [];
  w.addEventListener("error", e => errors.push(e.message));
  w.eval(engine);
  w.eval(`window.CALC_PRESET=${JSON.stringify(p.preset||{})};`);
  try { w.eval(app); } catch (e) { errors.push(e.message); }
  const d = w.document;
  const profit = d.getElementById("t_profit").textContent;
  const msg = d.getElementById("t_msg").textContent;
  const name = d.getElementById("t_name").textContent;
  if (errors.length || !/\d/.test(profit)) { console.log("FALLA", p.slug || "/", errors, profit, msg); process.exitCode = 1; continue; }
  // Comparar y copiar no deben romper
  d.getElementById("compare").click();
  const rows = d.querySelectorAll("#cmptable tbody tr").length;
  d.getElementById("copy").click();
  console.log("ok  /" + (p.slug ? p.slug + "/" : "") + "  " + name + "  ganancia " + profit + "  comparar: " + rows + " filas");
  ok++;
}
// Caso específico: parley de 3 con +115 -125 +130 y monto 10000 en la home → premio 89.010
{
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://example.test/" });
  const w = dom.window; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.eval(engine); w.eval("window.CALC_PRESET={mode:'parley',n:3};"); w.eval(app);
  const d = w.document;
  const set = (id, v) => { const el = d.getElementById(id); el.value = v; el.dispatchEvent(new w.Event("change", { bubbles: true })); };
  set("odds_0", "+115"); set("odds_1", "-125"); set("odds_2", "+130");
  d.getElementById("stake").value = "10000";
  d.getElementById("calc").click();
  const ret = d.getElementById("t_ret").textContent, odds = d.getElementById("t_odds").textContent;
  if (!/89,010\.00/.test(ret)) { console.log("FALLA premio", ret); process.exitCode = 1; } else { console.log("ok  premio Apuestas Royal en la interfaz: " + ret + " · logro combinado " + odds); ok++; }
  // Bono Bet593: 3 logros de 2.0, 10 USD → 82.80
  set("bonus_tpl", "bet593"); set("odds_format", "D");
  set("odds_0", "2.00"); set("odds_1", "2.00"); set("odds_2", "2.00"); d.getElementById("stake").value = "10"; d.getElementById("calc").click();
  const ret2 = d.getElementById("t_ret").textContent, bon = d.getElementById("t_bonus").textContent;
  if (!/82\.80/.test(ret2)) { console.log("FALLA bono", ret2, bon); process.exitCode = 1; } else { console.log("ok  bono Bet593 en la interfaz: premio " + ret2 + " · bono " + bon); ok++; }
  // Empate: parley de 3 con un empate = parley de 2
  const sel = d.querySelectorAll("#selbody select.st")[1]; sel.value = "V"; sel.dispatchEvent(new w.Event("change", { bubbles: true }));
  d.getElementById("calc").click();
  const ret3 = d.getElementById("t_ret").textContent;
  if (!/40\.00/.test(ret3)) { console.log("FALLA empate", ret3); process.exitCode = 1; } else { console.log("ok  empate reduce el parley: premio " + ret3 + " (2.0 × 2.0 × 10; el bono Bet593 no cubre parleys de 2)"); ok++; }
}
console.log("\n" + ok + " comprobaciones de interfaz en verde" + (process.exitCode ? " (con fallas arriba)" : ""));
