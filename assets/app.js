/* Calculadora de Parley v2.1 · interfaz. No contiene lógica de liquidación: todo el cálculo lo hace assets/engine.js.
   Política de redondeo (v2.1): el motor devuelve premio y ganancia redondeados a dos decimales con redondeo bancario
   (mitad al par). El bono por logros se calcula sobre la ganancia neta ya redondeada y se redondea aparte con la misma
   regla; el premio final es la suma de los dos números visibles. Así, premio base + bono = premio final siempre. */
(function(){
"use strict";
const E = window.BetEngine;
const $ = (id) => document.getElementById(id);
const PRESET = window.CALC_PRESET || {};

// ---------- Catálogo visible (11 tipos). El resto del motor queda oculto. ----------
const MODES = [["parley","Parley (combinada)"],["directa","Directa"],["sistema","Sistema"]];
const SYSTEMS = {
  KDN:{es:"Sistema k de n",d:"Eliges cuántas selecciones van en cada parley (k) y cuántas tienes (n). Se arman todos los parleys de k que se pueden hacer con tus n selecciones y cada uno se paga por separado. En Estados Unidos lo llaman round robin."},
  TRX:{es:"Trixie",d:"3 selecciones, 4 apuestas: 3 parleys de 2 y 1 parley de 3. Con 2 aciertos ya cobras algo."},
  PAT:{es:"Patente",d:"3 selecciones, 7 apuestas: 3 directas, 3 parleys de 2 y 1 parley de 3. Con un solo acierto ya hay premio."},
  YAN:{es:"Yankee",d:"4 selecciones, 11 apuestas: 6 parleys de 2, 4 de 3 y 1 de 4."},
  CAN:{es:"Canadiense",d:"5 selecciones, 26 apuestas: 10 parleys de 2, 10 de 3, 5 de 4 y 1 de 5. También se llama Super Yankee."},
  HNZ:{es:"Heinz",d:"6 selecciones, 57 apuestas: 15 parleys de 2, 20 de 3, 15 de 4, 6 de 5 y 1 de 6."},
  SHZ:{es:"Super Heinz",d:"7 selecciones, 120 apuestas: todos los parleys de 2 a 7."},
  GTH:{es:"Goliat",d:"8 selecciones, 247 apuestas: todos los parleys de 2 a 8."},
};
const SYS_N = { TRX:3, PAT:3, YAN:4, CAN:5, HNZ:6, SHZ:7, GTH:8 };
const STATUS = { W:"Ganó", L:"Perdió", V:"Empate / no acción" };
const CUR_FMT = { USD:["US$","en-US",2], VES:["Bs.","es-VE",2], MXN:["MX$","es-MX",2], COP:["COP $","es-CO",0], ARS:["AR$","es-AR",2], CLP:["CLP $","es-CL",0], PEN:["S/","es-PE",2], DOP:["RD$","es-DO",2], GTQ:["Q","es-GT",2], CRC:["₡","es-CR",2], BRL:["R$","pt-BR",2], EUR:["€","es-ES",2] };

// Bono por número de logros: plantillas publicadas por operadores. Porcentaje extra sobre la ganancia neta.
// base: lo que dice la fuente sobre a qué se aplica. Apuestas Royal publica un multiplicador sin aclarar la base;
// Bet593 publica un porcentaje sin aclarar la base. Aquí se aplica sobre la ganancia neta en todos los casos y se avisa.
const BONUS_TEMPLATES = {
  none:{ es:"Sin bono", min:0, cap:0, capCur:"", table:{}, src:"", srcName:"", date:"" },
  royal:{ es:"Apuestas Royal (Comboboost, Venezuela)", min:1.50, cap:0, capCur:"", table:{2:1,3:2,4:4,5:5,6:7,7:10,8:15,9:17,10:20,11:25,12:30,13:35,14:40,15:45,16:50,17:65,18:75,19:85,20:100}, src:"https://www.apuestasroyal.com/reglas/reglasparleyvip.pdf", srcName:"reglas del Parley VIP, sección 8.2.1", date:"30 nov 2026" },
  bet593:{ es:"Bet593 (Combiyapa, Ecuador)", min:1.20, cap:1000, capCur:"USD", table:{3:4,4:5,5:6,6:8,7:10,8:15,9:18,10:20,11:23,12:25,13:27,14:29,15:30}, src:"https://blog.bet593.ec/combi24/", srcName:"términos de Combiyapa", date:"30 nov 2026" },
  custom:{ es:"Personalizado (la tabla de tu casa)", min:1.20, cap:0, capCur:"", table:{}, src:"", srcName:"", date:"" },
};

// ---------- Estado ----------
const state = { mode:"parley", sys:"KDN", k:2, sels:[], fmt:"A", settings:{}, cmpBasis:"unit" };
let lastResult = null;

function loadSettings(){ try{ Object.assign(state.settings, JSON.parse(localStorage.getItem("calc-parley-v2")||"{}")); }catch(e){} }
function saveSettings(){ try{ localStorage.setItem("calc-parley-v2", JSON.stringify(state.settings)); }catch(e){} }
function setting(id, def){ const v = state.settings[id]; return v === undefined ? def : v; }

// ---------- Moneda ----------
function fmtIn(cur, v, decimals){
  const [sym, loc, dec] = CUR_FMT[cur] || [cur, "es-419", 2];
  const d = decimals === undefined ? dec : decimals;
  let n;
  try { n = new Intl.NumberFormat(loc, { minimumFractionDigits:d, maximumFractionDigits:d }).format(Math.abs(v)); }
  catch(e){ n = Math.abs(v).toFixed(d); }
  return (v < 0 ? "−" : "") + sym + " " + n;
}
function fmtMoney(v, decimals){ return fmtIn($("currency").value, v, decimals); }

// ---------- Logros (cuotas) ----------
function parseUserOdds(raw, fmt){
  const s = String(raw).trim().replace(",", ".").replace(/\s+/g, "");
  if (!s) throw new Error("vacío");
  if (/^(evs|evens|par|pareja|even)$/i.test(s)) return 2;
  if (s.includes("/")) { const m = s.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); if (!m || +m[2] <= 0) throw new Error("fracción inválida"); return 1 + (+m[1]) / (+m[2]); }
  if (/^[+-]/.test(s)) {
    if (!/^[+-]\d+(\.\d+)?$/.test(s)) throw new Error("logro inválido");
    const a = parseFloat(s);
    if (Math.abs(a) < 100) throw new Error("un logro americano va de +100 hacia arriba o de −100 hacia abajo");
    return a > 0 ? 1 + a / 100 : 1 + 100 / Math.abs(a);
  }
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error("formato no reconocido");
  const x = parseFloat(s);
  if (fmt === "A") { if (x >= 100) return 1 + x / 100; throw new Error("escribe el logro con signo, por ejemplo -110 o +150, o cambia el formato a decimal"); }
  if (fmt === "F") throw new Error("en formato fracción escribe algo como 7/2");
  if (x < 1) throw new Error("la cuota decimal debe ser 1.00 o mayor");
  return x;
}
function formatOdds(dec, fmt){
  if (fmt === "A") return dec > 1 ? E.toAmerican(dec) : "";
  if (fmt === "F") return dec > 1 ? E.toFraction(dec) : "";
  return (Math.round(dec * 100) / 100).toFixed(2);
}
function selDecimal(s){ return s.decLocked ? s.dec : parseUserOdds(s.odds, state.fmt); }
function oddsPlaceholder(){ return {D:"1.91",A:"-110",F:"10/11"}[state.fmt]; }
function convLabel(dec){
  if (!(dec > 1)) return "";
  const parts = [];
  if (state.fmt !== "A") parts.push(E.toAmerican(dec));
  if (state.fmt !== "D") parts.push(formatOdds(dec, "D"));
  return parts.join(" · ");
}

// ---------- Mapeo interfaz → motor (el motor no cambia) ----------
function nRange(){
  if (state.mode === "parley") return [2, 15];
  if (state.mode === "directa") return [1, 15];
  if (state.sys === "KDN") return [state.k + 1, 15];
  return [SYS_N[state.sys], SYS_N[state.sys]];
}
function engineType(n){
  if (state.mode === "directa") return { type:"SGL" };
  if (state.mode === "parley") return n === 2 ? { type:"DBL" } : n === 3 ? { type:"TBL" } : { type:"ACC", foldSize:n };
  if (state.sys === "KDN") return state.k === 2 ? { type:"DBL" } : state.k === 3 ? { type:"TBL" } : { type:"ACC", foldSize:state.k };
  return { type: state.sys };
}
function typeName(){
  const n = state.sels.length;
  if (state.mode === "directa") return n > 1 ? `${n} directas` : "Directa";
  if (state.mode === "parley") return `Parley de ${n} logros`;
  if (state.sys === "KDN") return `Sistema ${state.k} de ${n}`;
  return SYSTEMS[state.sys].es;
}
function betCount(){ const n = state.sels.length; const t = engineType(n); return E.betCount(t.type, n, t.foldSize); }

// ---------- Render ----------
function renderModes(){
  $("modes").innerHTML = MODES.map(([k,l]) => `<button type="button" data-m="${k}" aria-pressed="${k===state.mode}">${l}</button>`).join("");
  $("sysrow").hidden = state.mode !== "sistema";
  if (state.mode === "sistema") {
    $("types").innerHTML = Object.entries(SYSTEMS).map(([k,c]) => `<button type="button" data-s="${k}" aria-pressed="${k===state.sys}">${c.es}</button>`).join("");
    $("k_field").hidden = state.sys !== "KDN";
  }
  $("stake_type_field").hidden = state.mode !== "sistema";
  const st = $("stake_type").value;
  $("stake_label").textContent = state.mode === "sistema" && st !== "U" ? "Monto total" : state.mode === "sistema" ? "Monto por apuesta" : "Monto";
  $("stake_help").textContent = state.mode === "parley" ? "Lo que pones en el ticket" : state.mode === "directa" ? "Monto de cada directa" : ({U:"Cada apuesta del sistema lleva este monto",M:"Se reparte entre las apuestas y cada apuesta se redondea hacia abajo al centavo",E:"Se reparte exacto entre las apuestas, con decimales internos; el ticket muestra el monto por apuesta con cuatro decimales"})[st];
}
function renderDesc(){
  const n = state.sels.length, count = betCount();
  let d;
  if (state.mode === "parley") d = "Todas las selecciones tienen que ganar. El premio se calcula multiplicando los logros (cuotas) entre sí. Si una selección queda en empate o sin acción, sale del ticket y el parley se paga con las que quedan.";
  else if (state.mode === "directa") d = "Una sola selección por apuesta. Cada directa se calcula aparte: monto por logro.";
  else d = SYSTEMS[state.sys].d;
  $("desc").innerHTML = `<b>${typeName()}</b>${count ? ` · ${count} apuesta${count>1?"s":""}` : ""}<br>${d}`;
  $("t_name").textContent = typeName();
}
function applyRange(keepN){
  const [min, max] = nRange();
  $("nsel").min = min; $("nsel").max = max; $("nsel").disabled = min === max;
  $("nsel_help").textContent = min === max ? `Fijo: ${min} selecciones` : `${min} a ${max} selecciones`;
  let n = state.sels.length;
  if (!keepN) n = Math.min(Math.max(min, n), max);
  if (min === max) n = min;
  $("nsel").value = n;
  setSelections(n);
}
function newSel(){ return { status:"W", odds:"" }; }
function setSelections(n){
  while (state.sels.length < n) state.sels.push(newSel());
  state.sels.length = n;
  renderSelections();
}
function renderSelections(){
  $("th_odds").textContent = {A:"Logro (cuota)",D:"Cuota",F:"Cuota"}[state.fmt];
  $("selbody").innerHTML = state.sels.map((s,i) => {
    const needOdds = s.status === "W";
    let conv = "";
    if (needOdds && s.odds) { try { conv = convLabel(selDecimal(s)); } catch(e) { conv = ""; } }
    return `<tr class="sel ${s.status}">
      <td class="num">${i+1}</td>
      <td><select class="st" data-i="${i}" aria-label="Resultado de la selección ${i+1}">${Object.entries(STATUS).map(([k,v]) => `<option value="${k}" ${s.status===k?"selected":""}>${v}</option>`).join("")}</select></td>
      <td><input type="text" class="odds" id="odds_${i}" data-i="${i}" inputmode="decimal" placeholder="${oddsPlaceholder()}" value="${s.odds}" ${needOdds?"":"disabled"} aria-label="Logro ${i+1}"></td>
      <td class="conv" id="conv_${i}">${conv}</td>
    </tr>`;
  }).join("");
}

// ---------- Bono por número de logros ----------
function bonusTemplate(){ return setting("bonus_tpl", "none"); }
function bonusTable(){
  const tpl = bonusTemplate();
  if (tpl === "custom") return setting("bonus_custom", {});
  return BONUS_TEMPLATES[tpl].table;
}
function bonusMin(){ const tpl = bonusTemplate(); return tpl === "custom" ? +setting("bonus_min", 1.2) : BONUS_TEMPLATES[tpl].min; }
function renderBonus(){
  const tpl = bonusTemplate();
  $("bonus_tpl").value = tpl;
  const box = $("bonus_custom");
  box.hidden = tpl !== "custom";
  if (tpl === "custom") {
    const tab = setting("bonus_custom", {});
    box.innerHTML = `<div class="field" style="grid-column:1/-1"><label for="bonus_min">Logro mínimo por selección (decimal)</label><input type="number" id="bonus_min" min="1" step="0.01" value="${setting("bonus_min",1.2)}" style="max-width:160px"></div>` +
      Array.from({length:14},(_,i)=>i+2).map(k => `<div class="field"><label for="bc_${k}">${k} logros %</label><input type="number" id="bc_${k}" data-k="${k}" class="bc" min="0" max="500" step="0.5" value="${tab[k] ?? ""}"></div>`).join("");
  }
  const t = BONUS_TEMPLATES[tpl];
  const help = $("bonus_help");
  if (tpl === "none") help.innerHTML = "El premio se calcula sin bono.";
  else if (tpl === "custom") help.innerHTML = "Escribe el porcentaje extra sobre la ganancia neta por cada cantidad de logros, y el logro mínimo que exige tu casa.";
  else {
    const rows = Object.entries(t.table).map(([k,v]) => `${k}: ${v} %`).join(" · ");
    help.innerHTML = `Porcentaje extra sobre la ganancia neta según la cantidad de logros: ${rows}. Logro mínimo por selección ${t.min.toFixed(2)} en decimal.` +
      (t.cap ? ` Tope del bono: ${fmtIn(t.capCur, t.cap)}, en ${t.capCur === "USD" ? "dólares" : t.capCur} según el operador; no cambia con la moneda que elijas aquí.` : " Sin tope publicado.") +
      ` Fuente: <a href="${t.src}" rel="nofollow noopener" target="_blank">${t.srcName}</a>, consultada el ${t.date}. El operador no aclara si aplica a la ganancia o al premio; aquí se aplica a la ganancia neta. La tabla puede cambiar: la cifra que manda es la de tu casa.`;
  }
}
function bonusFor(selsDec){
  // Devuelve {pct, note, cap, capCur, name}. Cuenta solo las selecciones que no son empate / no acción.
  const tpl = bonusTemplate();
  if (state.mode !== "parley" || tpl === "none") return { pct:0 };
  const t = BONUS_TEMPLATES[tpl];
  const name = tpl === "custom" ? "tu casa" : t.es.split(" (")[0];
  const live = selsDec.filter(s => s.status !== "V");
  const pct = +(bonusTable()[live.length] || 0);
  if (!pct) return { pct:0, note:`El bono de ${name} no cubre parleys de ${live.length} logros.` };
  const min = bonusMin();
  const low = live.filter(s => s.status === "W" && s.odds < min);
  if (low.length) return { pct:0, note:`Sin bono: ${low.length} logro${low.length>1?"s":""} por debajo del mínimo ${min.toFixed(2)}.` };
  return { pct, cap: t.cap || 0, capCur: t.capCur || "", name };
}

// ---------- Cálculo ----------
function readBet(){
  const sels = state.sels.map((s,i) => {
    if (s.status === "W") {
      if (!s.odds.trim()) throw new Error(`Selección ${i+1}: escribe el logro.`);
      try { selDecimal(s); } catch(e) { throw new Error(`Selección ${i+1}: valor inválido (${s.odds}), ${e.message}.`); }
      return { status:"W", odds: selDecimal(s) };
    }
    return { status:s.status, odds:1 };
  });
  const stake = parseFloat(String($("stake").value).replace(",","."));
  if (!(stake > 0)) throw new Error("Escribe un monto mayor que cero.");
  const n = sels.length;
  const t = engineType(n);
  const bonus = bonusFor(sels);
  return { type:t.type, foldSize:t.foldSize, stake, stakeType: state.mode === "sistema" ? $("stake_type").value : "U", eachWay:false, selections:sels, _bonus:bonus };
}
/* Política de redondeo del bono (v2.1):
   1. El motor calcula premio base y ganancia neta y los redondea a dos decimales (redondeo bancario).
   2. bono = redondeo bancario (ganancia neta redondeada × porcentaje). Si hay tope, se aplica al bono.
   3. premio final = premio base + bono; ganancia final = ganancia neta + bono.
   Los tres números visibles concilian entre sí siempre. */
function run(bet){
  const r = E.calculate(Object.assign({}, bet, { accBoost:0 }));
  let bonusAmt = 0;
  const b = bet._bonus;
  if (b.pct > 0 && r.totalProfit > 0) {
    bonusAmt = E.round2(r.totalProfit * b.pct / 100);
    if (b.cap && bonusAmt > b.cap) bonusAmt = b.cap;
  }
  return Object.assign({}, r, {
    baseReturn: r.totalReturn,
    totalReturn: E.round2(r.totalReturn + bonusAmt),
    totalProfit: E.round2(r.totalProfit + bonusAmt),
    bonusAmt, bonusPct: bonusAmt > 0 ? b.pct : 0, bonusName: b.name || "", bonusNote: b.note || "",
  });
}
function combinedOdds(bet){
  if (state.mode !== "parley") return null;
  let p = 1; for (const s of bet.selections) p *= s.odds;
  return p;
}
function showResult(r, bet){
  lastResult = { r, bet };
  const exact = bet.stakeType === "E";
  $("t_bets").textContent = r.numberOfBets;
  $("t_unit").textContent = exact ? fmtMoney(r.unitStake, 4) : fmtMoney(r.unitStake);
  $("t_stake").textContent = fmtMoney(r.totalStake);
  const co = combinedOdds(bet);
  $("t_odds_row").hidden = !co;
  if (co) $("t_odds").textContent = `${formatOdds(co, state.fmt)} (${formatOdds(co, state.fmt === "D" ? "A" : "D")})`;
  const hasBonus = r.bonusAmt > 0;
  $("t_base_row").hidden = !hasBonus;
  $("t_bonus_row").hidden = !hasBonus;
  if (hasBonus) {
    $("t_base").textContent = fmtMoney(r.baseReturn);
    $("t_bonus").textContent = "+" + fmtMoney(r.bonusAmt);
    $("t_bonus_label").textContent = `Bono por logros (${r.bonusPct} %, ${r.bonusName})`;
  }
  $("t_ret").textContent = fmtMoney(r.totalReturn);
  const p = $("t_profit"); p.textContent = (r.totalProfit>0?"+":"") + fmtMoney(r.totalProfit);
  p.className = "v " + (r.totalProfit>0?"pos":r.totalProfit<0?"neg":"");
  const names = {1:"Directas",2:"Parleys de 2",3:"Parleys de 3"};
  if (r.breakdown.length > 1) {
    const rows = r.breakdown.map(b => `<tr><td>${names[b.key] || ("Parleys de " + b.key)}</td><td>${b.bets}</td><td style="text-align:right">${fmtMoney(b.ret)}</td></tr>`);
    const sumLines = E.round2(r.breakdown.reduce((a,b) => a + b.ret, 0));
    const diff = E.round2(r.baseReturn - sumLines);
    if (Math.abs(diff) >= 0.005) rows.push(`<tr><td colspan="2">Ajuste de redondeo (las líneas se redondean por separado)</td><td style="text-align:right">${(diff>0?"+":"")+fmtMoney(diff)}</td></tr>`);
    $("t_break").innerHTML = `<table><thead><tr><th>Desglose</th><th>Apuestas</th><th style="text-align:right">Premio</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  } else $("t_break").innerHTML = "";
  const notes = [];
  if (r.bonusNote) notes.push(r.bonusNote);
  if (exact) notes.push("Monto por apuesta con cuatro decimales; el motor usa el valor exacto.");
  notes.push(`Calculado ${new Date().toLocaleString("es-419")}.`);
  $("t_msg").className="msg"; $("t_msg").textContent = notes.join(" ");
}
function showError(msg){ lastResult=null; $("t_msg").className="msg err"; $("t_msg").textContent = msg; }
function resetResult(){ lastResult=null; for (const id of ["t_bets","t_unit","t_stake","t_ret","t_profit","t_odds","t_bonus","t_base"]) $(id).textContent="—"; $("t_profit").className="v"; $("t_break").innerHTML=""; $("t_odds_row").hidden = $("t_bonus_row").hidden = $("t_base_row").hidden = true; $("t_msg").className="msg"; $("t_msg").textContent="Pulsa Calcular para ver el premio."; $("cmpbox").hidden = true; }
function calculate(){ try { const bet = readBet(); showResult(run(bet), bet); } catch(e) { showError(e.message); } }

// Comparar: parley completo contra los sistemas disponibles con las mismas selecciones (solo tipos visibles)
const CMP_ALLOWED = { SGL:1, DBL:1, TBL:1, ACC:1, TRX:1, PAT:1, YAN:1, CAN:1, HNZ:1, SHZ:1, GTH:1 };
function cmpName(x, n){
  if (x.type === "SGL") return `${n} directas`;
  if (x.type === "DBL") return n === 2 ? "Parley de 2" : `Sistema 2 de ${n}`;
  if (x.type === "TBL") return n === 3 ? "Parley de 3" : `Sistema 3 de ${n}`;
  if (x.type === "ACC") return x.foldSize === n ? `Parley de ${n}` : `Sistema ${x.foldSize} de ${n}`;
  return SYSTEMS[x.type] ? SYSTEMS[x.type].es : x.type;
}
function compare(){
  try {
    const bet = readBet();
    const n = bet.selections.length;
    if (n < 2) throw new Error("Para comparar necesitas al menos 2 selecciones.");
    const current = run(bet);
    const sameTotal = state.cmpBasis === "total";
    // Mismo monto por apuesta: cada tipo lleva el monto unitario del ticket actual.
    // Mismo presupuesto total: el monto total del ticket actual se reparte exacto entre las apuestas de cada tipo.
    const base = Object.assign({}, bet, sameTotal ? { stake: current.totalStake, stakeType:"E" } : { stake: current.unitStake, stakeType:"U" });
    const list = E.compare(base).filter(x => !x.error && CMP_ALLOWED[x.type]);
    const best = list.reduce((a,b)=> (b.totalProfit > (a?a.totalProfit:-Infinity) ? b : a), null);
    $("cmp_note").textContent = sameTotal
      ? `Todas las filas arriesgan el mismo monto total (${fmtMoney(current.totalStake)}), repartido exacto entre las apuestas de cada tipo. Sin bono.`
      : `Todas las filas llevan el mismo monto por apuesta (${fmtMoney(current.unitStake)}); el monto total cambia según cuántas apuestas tenga cada tipo. Sin bono.`;
    $("cmptable").querySelector("tbody").innerHTML = list.map(x => `<tr class="${x===best?"best":""}"><td>${cmpName(x,n)}</td><td>${x.numberOfBets}</td><td>${sameTotal ? fmtMoney(x.unitStake, 4) : fmtMoney(x.unitStake)}</td><td>${fmtMoney(x.totalStake)}</td><td>${fmtMoney(x.totalReturn)}</td><td style="color:${x.totalProfit>0?"var(--win)":x.totalProfit<0?"var(--lose)":"inherit"}">${(x.totalProfit>0?"+":"")+fmtMoney(x.totalProfit)}</td></tr>`).join("");
    $("cmpbox").hidden = false; $("cmpbox").open = true; $("cmpbox").scrollIntoView({behavior:"smooth",block:"start"});
    showResult(current, bet);
  } catch(e) { showError(e.message); }
}
function ticketText(){
  const { r, bet } = lastResult;
  const lines = [`${typeName()}`];
  state.sels.forEach((s,i) => lines.push(`${i+1}. ${STATUS[s.status]}${s.status==="W"&&s.odds?" @ "+s.odds:""}`));
  const co = combinedOdds(bet);
  lines.push("", `Apuestas: ${r.numberOfBets}`, `Monto por apuesta: ${bet.stakeType === "E" ? fmtMoney(r.unitStake, 4) : fmtMoney(r.unitStake)}`, `Monto total: ${fmtMoney(r.totalStake)}`);
  if (co) lines.push(`Logro combinado: ${formatOdds(co, state.fmt)}`);
  if (r.bonusAmt > 0) lines.push(`Premio sin bono: ${fmtMoney(r.baseReturn)}`, `Bono por logros (${r.bonusPct} %, ${r.bonusName}): +${fmtMoney(r.bonusAmt)}`);
  lines.push(`Premio: ${fmtMoney(r.totalReturn)}`, `Ganancia neta: ${fmtMoney(r.totalProfit)}`, "", "Calculado con " + document.title.split(" | ")[1] + " · " + location.origin + location.pathname);
  return lines.join("\n");
}
function copyText(text, okMsg){
  const done = () => toast(okMsg);
  try { navigator.clipboard.writeText(text).then(done, () => fallback(text)); } catch(e) { fallback(text); }
  function fallback(t){ const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select(); try{document.execCommand("copy"); done();}catch(e){ toast("No se pudo copiar"); } ta.remove(); }
}
function copySummary(){
  if (!lastResult) { toast("Primero calcula el ticket"); return; }
  copyText(ticketText(), "Ticket copiado");
}
function shareTicket(){
  if (!lastResult) { toast("Primero calcula el ticket"); return; }
  const { r } = lastResult;
  const text = `${typeName()}: monto ${fmtMoney(r.totalStake)}, premio ${fmtMoney(r.totalReturn)}, ganancia ${fmtMoney(r.totalProfit)}.`;
  if (navigator.share) navigator.share({ title: document.title, text, url: location.href }).catch(()=>{});
  else copyText(ticketText(), "Este navegador no tiene menú de compartir. Copié el ticket: pégalo donde quieras.");
}
let toastT; function toast(m){ const t=$("toast"); t.textContent=m; t.classList.add("on"); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove("on"), m.length > 40 ? 3600 : 1800); }
function convertOddsFormat(to){
  const from = state.fmt;
  if (from !== to) for (const s of state.sels) {
    if (!s.odds || !s.odds.trim()) continue;
    try { const d = s.decLocked ? s.dec : parseUserOdds(s.odds, from); const txt = formatOdds(d, to); if (txt) { s.dec = d; s.odds = txt; s.decLocked = true; } } catch(e) {}
  }
  state.fmt = to;
}

// ---------- Eventos ----------
$("modes").addEventListener("click", e => { const b=e.target.closest("button"); if(!b) return; state.mode=b.dataset.m; renderModes(); applyRange(false); renderDesc(); resetResult(); });
$("types").addEventListener("click", e => { const b=e.target.closest("button"); if(!b) return; state.sys=b.dataset.s; renderModes(); applyRange(false); renderDesc(); resetResult(); });
$("ksel").addEventListener("change", () => { state.k = Math.min(Math.max(2, +$("ksel").value||2), 14); $("ksel").value = state.k; applyRange(false); renderDesc(); resetResult(); });
$("nsel").addEventListener("change", () => { const [min,max]=nRange(); let n=Math.min(Math.max(min, +$("nsel").value||min), max); $("nsel").value=n; setSelections(n); renderDesc(); resetResult(); });
$("stake").addEventListener("input", resetResult);
$("stake_type").addEventListener("change", () => { state.settings.stake_type=$("stake_type").value; saveSettings(); renderModes(); resetResult(); });
$("selbody").addEventListener("change", e => {
  const t=e.target, i=+t.dataset.i, s=state.sels[i]; if (!s) return;
  if (t.classList.contains("st")) { s.status=t.value; renderSelections(); }
  else if (t.classList.contains("odds")) { s.odds=t.value; s.decLocked=false; try { $("conv_"+i).textContent = convLabel(selDecimal(s)); } catch(err) { $("conv_"+i).textContent = ""; } }
  resetResult();
});
$("selbody").addEventListener("input", e => { if (e.target.classList.contains("odds")) { const s = state.sels[+e.target.dataset.i]; s.odds = e.target.value; s.decLocked = false; resetResult(); } });
$("calc").addEventListener("click", calculate);
$("compare").addEventListener("click", compare);
$("cmp_basis").addEventListener("click", e => { const b=e.target.closest("button"); if(!b) return; state.cmpBasis=b.dataset.v; for (const x of $("cmp_basis").children) x.setAttribute("aria-pressed", x===b); compare(); });
$("clear").addEventListener("click", () => { state.sels.forEach(s=>Object.assign(s,newSel())); renderSelections(); resetResult(); });
$("copy").addEventListener("click", copySummary);
$("share").addEventListener("click", shareTicket);
$("currency").addEventListener("change", () => { state.settings.currency=$("currency").value; saveSettings(); renderBonus(); if (lastResult) showResult(lastResult.r, lastResult.bet); });
$("odds_format").addEventListener("change", () => { state.settings.odds_format=$("odds_format").value; saveSettings(); convertOddsFormat($("odds_format").value); renderSelections(); resetResult(); });
$("bonus_tpl").addEventListener("change", () => { state.settings.bonus_tpl=$("bonus_tpl").value; saveSettings(); renderBonus(); resetResult(); });
$("bonus_custom").addEventListener("change", e => {
  const t = e.target;
  if (t.id === "bonus_min") { state.settings.bonus_min = +t.value || 1; }
  else if (t.classList.contains("bc")) { const tab = Object.assign({}, setting("bonus_custom", {})); if (t.value === "") delete tab[t.dataset.k]; else tab[t.dataset.k] = +t.value; state.settings.bonus_custom = tab; }
  saveSettings(); resetResult();
});
document.addEventListener("keydown", e => { if (e.key==="Enter" && e.target.matches("#seltable input, #stake, #nsel, #ksel")) { e.preventDefault(); calculate(); } });
document.querySelector("nav.menu").addEventListener("click", e => { const a=e.target.closest("a.item"); if(!a) return; if (a.getAttribute("href").endsWith("#comparar") && $("cmpbox").hidden) { e.preventDefault(); compare(); } });

// ---------- Inicio ----------
loadSettings();
if (!$("currency").options.length) $("currency").innerHTML = (window.CalcPrefs ? window.CalcPrefs.CURRENCIES : [["USD","US$ Dólar"]]).map(([c,l])=>`<option value="${c}">${l}</option>`).join("");
$("currency").value = PRESET.currency || setting("currency", "USD");
if (!$("currency").value) $("currency").value = "USD";
$("odds_format").value = PRESET.fmt || setting("odds_format", "A");
state.fmt = $("odds_format").value;
$("stake_type").value = setting("stake_type", "U");
$("bonus_tpl").innerHTML = Object.entries(BONUS_TEMPLATES).map(([k,t]) => `<option value="${k}">${t.es}</option>`).join("");
renderBonus();
// Preselección de la página (calculadoras rápidas) o ejemplo por defecto
state.mode = PRESET.mode || "parley";
state.sys = PRESET.sys || "KDN";
state.k = PRESET.k || 2;
$("ksel").value = state.k;
const exampleOdds = ["-150","+130","-110","+105","-120","+160","-105","+140","-130","+110","-115","+125","-140","+120","-110"];
const n0 = PRESET.n || (state.mode === "directa" ? 1 : state.mode === "sistema" && state.sys !== "KDN" ? SYS_N[state.sys] : state.mode === "sistema" ? state.k + 1 : 3);
state.sels = Array.from({length:n0}, (_,i) => { const d = E.parseOdds(exampleOdds[i % exampleOdds.length]); return { status:"W", odds: formatOdds(d, state.fmt), dec:d, decLocked:true }; });
$("stake").value = PRESET.stake || 10;
renderModes(); applyRange(true); renderDesc(); resetResult();
calculate();
$("t_msg").textContent = "Ejemplo cargado. Cambia los logros, los resultados y el monto.";
})();
