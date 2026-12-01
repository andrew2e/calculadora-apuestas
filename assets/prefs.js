/* Preferencias compartidas por todas las páginas: moneda y formato de cuota del menú, y ayudas de la cabecera móvil.
   Se guardan en el navegador con la misma clave que usa app.js. */
(function(){
"use strict";
const KEY = "calc-parley-v2";
const CURRENCIES = [["USD","US$ Dólar"],["VES","Bs. Bolívar"],["MXN","MX$ Peso mexicano"],["COP","COP Peso colombiano"],["ARS","AR$ Peso argentino"],["CLP","CLP Peso chileno"],["PEN","S/ Sol peruano"],["DOP","RD$ Peso dominicano"],["GTQ","Q Quetzal"],["CRC","₡ Colón"],["BRL","R$ Real"],["EUR","€ Euro"]];
function load(){ try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch(e) { return {}; } }
function save(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e) {} }
const settings = load();
const preset = window.CALC_PRESET || {};
const cur = document.getElementById("currency");
const fmt = document.getElementById("odds_format");
if (cur && !cur.options.length) cur.innerHTML = CURRENCIES.map(([c,l]) => `<option value="${c}">${l}</option>`).join("");
if (cur) {
  cur.value = preset.currency || settings.currency || "USD";
  if (!cur.value) cur.value = "USD";
  cur.addEventListener("change", () => { settings.currency = cur.value; save(settings); });
}
if (fmt) {
  fmt.value = preset.fmt || settings.odds_format || "A";
  if (!fmt.value) fmt.value = "A";
  fmt.addEventListener("change", () => { settings.odds_format = fmt.value; save(settings); });
}
window.CalcPrefs = { CURRENCIES, KEY, load, save };

// Cabecera móvil: "Leer más" en la introducción
const intro = document.querySelector(".intro");
if (intro && intro.querySelectorAll("p").length > 1) {
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "readmore"; btn.textContent = "Leer más";
  btn.addEventListener("click", () => { intro.classList.toggle("open"); btn.textContent = intro.classList.contains("open") ? "Leer menos" : "Leer más"; });
  intro.appendChild(btn);
}
})();
