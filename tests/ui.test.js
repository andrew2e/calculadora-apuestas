// Prueba de la interfaz en un DOM simulado (jsdom): carga cada página generada, ejecuta los scripts y comprueba el ticket.
// Se corre con: node tests/ui.test.js (después de node build/build.js)
const { JSDOM } = require("jsdom");
const fs = require("fs"); const path = require("path");
// TEST_ROOT=dist prueba la versión minificada que se publica (node build/dist.js antes).
const ROOT = process.env.TEST_ROOT ? path.resolve(process.env.TEST_ROOT) : path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const engine = read("assets/engine.js"), app = read("assets/app.js"), prefs = read("assets/prefs.js"), converter = read("assets/converter.js");
const pages = require("../build/pages.js").pages;
let ok = 0, fail = 0; const pending = [];
function check(cond, msg){ if (cond) { ok++; console.log("ok  " + msg); } else { fail++; console.log("FALLA " + msg); } }

function open(slug, preset, width){
  const html = read(path.join(slug, "index.html"));
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://example.test/" + (slug ? slug + "/" : "") });
  const w = dom.window;
  w.HTMLElement.prototype.scrollIntoView = () => {};
  if (width) Object.defineProperty(w, "innerWidth", { value: width });
  const errors = [];
  w.addEventListener("error", e => errors.push(e.message));
  w.eval(`window.CALC_PRESET=${JSON.stringify(preset||{})};`);
  w.eval(prefs);
  const d = w.document;
  const isCalc = !!d.getElementById("calc");
  const isConv = !!d.getElementById("cv_in");
  if (isCalc || isConv) w.eval(engine);
  try { if (isCalc) w.eval(app); if (isConv) w.eval(converter); } catch (e) { errors.push(e.message); }
  const $ = (id) => d.getElementById(id);
  const set = (id, v) => { const el = $(id); el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); el.dispatchEvent(new w.Event("change", { bubbles: true })); };
  const click = (id) => $(id).click();
  const text = (id) => $(id).textContent;
  return { w, d, $, set, click, text, errors };
}

// 1. Todas las páginas cargan sin errores y los selectores del menú tienen valor
for (const p of pages) {
  const slug = p.slug;
  const preset = p.preset;
  const s = open(slug, preset);
  const cur = s.$("currency").value, fmt = s.$("odds_format").value;
  if (p.kind === "calc") {
    const profit = s.text("t_profit");
    check(!s.errors.length && /\d/.test(profit) && cur && fmt, `/${slug ? slug + "/" : ""} carga, calcula (${s.text("t_name")}: ${profit}) y el menú tiene moneda ${cur} y formato ${fmt}`);
  } else {
    check(!s.errors.length && cur && fmt, `/${slug}/ carga sin errores y el menú tiene moneda ${cur} y formato ${fmt}`);
  }
}

// 2. Convertidor (P0): tabla del informe, coma, fracción, inválidas
{
  const s = open("convertidor-de-logros");
  const cases = [["-150","-150","1.6667","2/3","60 %","166.67"],["+150","+150","2.50","3/2","40 %","250.00"],["2.10","+110","2.10","11/10","47.62 %","210.00"],["2,50","+150","2.50","3/2","40 %","250.00"],["3/2","+150","2.50","3/2","40 %","250.00"]];
  for (const [inp,a,dd,f,pr,r] of cases) {
    s.set("cv_in", inp);
    const got = [s.text("cv_a"), s.text("cv_d"), s.text("cv_f"), s.text("cv_p"), s.text("cv_r")];
    check(got.join("|") === [a,dd,f,pr,r].join("|"), `convertidor ${inp} → ${got.join(" · ")}`);
  }
  for (const bad of ["abc", "0", "150x", "0.90", "+50", ""]) {
    s.set("cv_in", bad);
    check(s.text("cv_a") === "—" && !s.$("cv_err").hidden && s.text("cv_err").length > 10, `convertidor rechaza "${bad}" con mensaje: ${s.text("cv_err").slice(0,50)}`);
  }
  // Enter y blur también calculan
  s.$("cv_in").value = "-200"; s.$("cv_in").dispatchEvent(new s.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  check(s.text("cv_d") === "1.50", "convertidor calcula con Enter");
  s.$("cv_in").value = "+200"; s.$("cv_in").dispatchEvent(new s.w.Event("blur"));
  check(s.text("cv_d") === "3.00", "convertidor calcula al perder el foco");
}

// 3. Política de redondeo del bono (P0): parley venezolano con Royal
{
  const s = open("parley-de-5-logros", { mode:"parley", n:5 });
  ["-150","+130","-110","+105","-120"].forEach((o,i) => s.set("odds_"+i, o));
  s.set("stake", "20"); s.click("calc");
  check(s.text("t_ret") === "US$ 550.08" && s.text("t_profit") === "+US$ 530.08", "sin bono: premio 550.08, ganancia 530.08");
  s.set("bonus_tpl", "royal"); s.click("calc");
  const base = s.text("t_base"), bono = s.text("t_bonus"), ret = s.text("t_ret"), prof = s.text("t_profit");
  check(bono === "+US$ 26.50", "bono Royal 5 % sobre 530.08 = 26.50 (antes 26.51)");
  check(base === "US$ 550.08" && ret === "US$ 576.58" && prof === "+US$ 556.58", `premio base + bono = premio final (${base} + ${bono} = ${ret}, ganancia ${prof})`);
  check(/5 %, Apuestas Royal/.test(s.text("t_bonus_label")), "la línea del bono dice porcentaje y casa: " + s.text("t_bonus_label"));
  check(/Fuente/.test(s.$("bonus_help").textContent) && /30 nov 2026/.test(s.$("bonus_help").textContent) && /1.50/.test(s.$("bonus_help").textContent), "ajustes muestran tabla, mínimo, fuente y fecha del bono");
  // Royal con diez 2.00 y US$10: bono 2.046
  s.set("nsel", "10"); for (let i=0;i<10;i++) s.set("odds_"+i, "+100"); s.set("stake", "10"); s.click("calc");
  check(s.text("t_bonus") === "+US$ 2,046.00" && s.text("t_ret") === "US$ 12,286.00", "Royal, diez logros 2.00 y US$10: bono 2,046, premio 12,286");
  // Cuota inferior a 1.50 excluye el bono
  s.set("odds_0", "-250"); s.click("calc");
  check(s.$("t_bonus_row").hidden && /mínimo 1.50/.test(s.text("t_msg")), "Royal: un logro por debajo de 1.50 deja el ticket sin bono y lo avisa");
}
// Bet593 Ecuador: 108.97 base, bono 5.20, premio 114.17; tope en dólares no cambia con la moneda
{
  const s = open("calculadora-parley-decimal", { mode:"parley", n:4, fmt:"D" });
  ["1.85","2.10","1.65","3.40"].forEach((o,i) => s.set("odds_"+i, o));
  s.set("stake", "5"); s.set("bonus_tpl", "bet593"); s.click("calc");
  check(s.text("t_base") === "US$ 108.97" && s.text("t_bonus") === "+US$ 5.20" && s.text("t_ret") === "US$ 114.17", "Bet593: 108.97 + 5.20 = 114.17");
  s.set("currency", "COP");
  check(/US\$ 1,000\.00/.test(s.$("bonus_help").textContent) && /dólares/.test(s.$("bonus_help").textContent), "el tope de Bet593 se muestra en dólares aunque la moneda elegida sea COP");
  // 1,85 con coma se acepta como decimal
  s.set("currency", "USD"); s.set("odds_0", "1,85"); s.click("calc");
  check(s.text("t_ret") === "US$ 114.17", "1,85 con coma se acepta como decimal");
}

// 4. Sistemas: sin logro combinado, reparto exacto con precisión y ajuste de redondeo
{
  const s = open("round-robin", { mode:"sistema", sys:"KDN", k:2, n:4 });
  for (let i=0;i<4;i++) s.set("odds_"+i, "-110"); s.set("stake", "10"); s.click("calc");
  check(s.$("t_odds_row").hidden && s.text("t_ret") === "US$ 218.68", "sistema 2 de 4: no muestra logro combinado; premio 218.68");
  const y = open("yankee", { mode:"sistema", sys:"YAN", n:4 });
  for (let i=0;i<4;i++) y.set("odds_"+i, "+100"); y.set("stake", "10"); y.set("stake_type", "E"); y.click("calc");
  check(y.text("t_unit") === "US$ 0.9091" && y.text("t_ret") === "US$ 65.45", "reparto exacto: monto por apuesta 0.9091 y premio 65.45");
  check(/Ajuste de redondeo/.test(y.$("t_break").innerHTML) && /−US\$ 0\.01/.test(y.$("t_break").innerHTML), "el desglose muestra el ajuste de redondeo de −0.01 para que las líneas concilien");
  y.set("stake_type", "M"); y.click("calc");
  check(y.text("t_unit") === "US$ 0.90" && y.text("t_stake") === "US$ 9.90" && y.text("t_ret") === "US$ 64.80" && y.text("t_profit") === "+US$ 54.90", "reparto hacia abajo: 0.90 × 11 = 9.90, premio 64.80, ganancia 54.90");
}

// 5. Comparar: mismo monto por apuesta y mismo monto total
{
  const s = open("parley-de-5-logros", { mode:"parley", n:5 });
  ["-150","+130","-110","+105","-120"].forEach((o,i) => s.set("odds_"+i, o));
  s.set("stake", "20"); s.click("compare");
  const rows = [...s.d.querySelectorAll("#cmptable tbody tr")].map(tr => [...tr.children].map(td => td.textContent));
  const totals = rows.map(r => r[3]);
  check(rows.length >= 6 && new Set(totals).size > 1 && /mismo monto por apuesta/.test(s.text("cmp_note")), `comparar por apuesta: ${rows.length} filas con montos totales distintos`);
  s.$("cmp_basis").querySelector('[data-v="total"]').click();
  const rows2 = [...s.d.querySelectorAll("#cmptable tbody tr")].map(tr => [...tr.children].map(td => td.textContent));
  const totals2 = new Set(rows2.map(r => r[3]));
  check(totals2.size === 1 && [...totals2][0] === "US$ 20.00" && /mismo monto total/.test(s.text("cmp_note")), "comparar con mismo monto total: todas las filas arriesgan US$ 20.00");
  check(rows2[0].length === 6, "la tabla de comparar muestra apuestas, por apuesta, monto total, premio y ganancia");
}

// 6. Validaciones y estado del ticket
{
  const s = open("", { mode:"parley", n:3 });
  s.set("odds_0", "150"); s.click("calc");
  check(s.text("conv_0") === "2.50" && /\d/.test(s.text("t_ret")), "150 sin signo en formato americano se toma como +150 y lo muestra al lado (2.50)");
  s.set("odds_0", "abc"); s.click("calc"); check(/inválido/.test(s.text("t_msg")), "letras: error claro");
  s.set("odds_0", "0"); s.click("calc"); check(/inválido|signo/.test(s.text("t_msg")), "cero: error claro");
  s.set("odds_0", "-150"); s.set("stake", ""); s.click("calc"); check(/monto mayor que cero/.test(s.text("t_msg")), "monto vacío: error claro");
  s.set("stake", "10"); s.set("odds_format", "D"); s.set("odds_0", "0.90"); s.click("calc"); check(/1\.00 o mayor/.test(s.text("t_msg")), "decimal 0.90: error claro");
  s.set("odds_0", "1.50"); s.set("nsel", "16"); check(s.$("nsel").value === "15" && s.d.querySelectorAll("#selbody tr").length === 15, "16 logros se limita a 15");
  s.click("calc"); const before = s.text("t_ret"); s.set("stake", "20");
  check(s.text("t_ret") === "—" && /Pulsa Calcular/.test(s.text("t_msg")), "cambiar el monto invalida el ticket calculado");
  s.click("copy"); check(/Primero calcula/.test(s.text("toast")), "copiar con el ticket invalidado pide calcular primero");
  Object.defineProperty(s.w.navigator, "clipboard", { value: { writeText: () => Promise.resolve() } });
  s.set("nsel", "3"); s.click("calc"); s.click("share");
  pending.push(new Promise(res => setTimeout(() => { check(/no tiene menú de compartir/.test(s.text("toast")), "compartir sin hoja nativa avisa y copia el ticket (toast: " + s.text("toast") + ")"); res(); }, 20)));
}

// 7. Móvil: botón Ir a calcular y Leer más existen en las páginas de calculadora
{
  const s = open("", { mode:"parley", n:3 }, 390);
  check(!!s.d.querySelector(".gocalc") && s.d.querySelector(".gocalc").getAttribute("href") === "#calculadora" && !!s.d.getElementById("calculadora"), "cabecera con botón Ir a calcular que lleva al formulario");
  check(!!s.d.querySelector(".intro .readmore"), "introducción con Leer más para móvil");
}

Promise.all(pending).then(() => {
  console.log(`\n${ok} comprobaciones de interfaz en verde` + (fail ? `, ${fail} con falla` : ""));
  if (fail) process.exitCode = 1;
});
