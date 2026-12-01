/* Convertidor de logros. Se carga después de engine.js. */
(function(){
"use strict";
const E = window.BetEngine;
const $ = (id) => document.getElementById(id);
const OUT = ["cv_a","cv_d","cv_f","cv_p","cv_r"];

// Acepta: americano con signo (-150, +150), decimal con punto o coma (2.50, 2,50), fracción (3/2).
// Un número sin signo se interpreta como decimal si es menor que 100 y como americano si es 100 o más.
function parse(raw){
  const s = String(raw).trim().replace(/\s+/g, "").replace(",", ".");
  if (!s) throw new Error("Escribe un logro, por ejemplo -150, +150, 2.50 o 3/2.");
  if (/^[+-]/.test(s)) {
    if (!/^[+-]\d+(\.\d+)?$/.test(s)) throw new Error("Un logro americano lleva signo y número, por ejemplo -150 o +150.");
    const a = parseFloat(s);
    if (Math.abs(a) < 100) throw new Error("Un logro americano va de +100 hacia arriba o de -100 hacia abajo.");
    return a > 0 ? 1 + a / 100 : 1 + 100 / Math.abs(a);
  }
  if (s.includes("/")) {
    const m = s.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (!m || +m[2] <= 0) throw new Error("Una fracción se escribe como 3/2 o 2/3.");
    return 1 + (+m[1]) / (+m[2]);
  }
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error("No reconozco ese formato. Prueba -150, +150, 2.50 o 3/2.");
  const x = parseFloat(s);
  if (x >= 100) return 1 + x / 100;
  if (x <= 1) throw new Error("Una cuota decimal tiene que ser mayor que 1.00.");
  return x;
}
function dec4(d){ let s = d.toFixed(4).replace(/0+$/, ""); if (/\.\d$/.test(s)) s += "0"; if (/\.$/.test(s)) s += "00"; return s; }
function go(){
  const err = $("cv_err");
  try {
    const d = parse($("cv_in").value);
    $("cv_a").textContent = E.toAmerican(d);
    $("cv_d").textContent = dec4(d);
    $("cv_f").textContent = E.toFraction(d);
    $("cv_p").textContent = (100 / d).toFixed(2).replace(/\.?0+$/, "") + " %";
    $("cv_r").textContent = (100 * d).toFixed(2);
    err.textContent = ""; err.hidden = true;
  } catch(e) {
    for (const k of OUT) $(k).textContent = "—";
    err.textContent = e.message; err.hidden = false;
  }
}
const input = $("cv_in");
if (input) {
  input.addEventListener("input", go);
  input.addEventListener("change", go);
  input.addEventListener("blur", go);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } });
  go();
}
window.CalcConverter = { parse, dec4 };
})();
