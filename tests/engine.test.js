// Pruebas del motor. Se corren con: node tests/engine.test.js
// Cada caso cita de dónde sale el valor esperado. Si el motor cambia, esto tiene que seguir en verde.
const E = require("../assets/engine.js");
const assert = require("assert");
let n = 0;
function t(name, fn) { fn(); n++; console.log("ok  " + name); }
const W = (odds) => ({ status: "W", odds });
const L = (odds) => ({ status: "L", odds });
const V = () => ({ status: "V", odds: 1 });

// 1. Apuestas Royal, reglas del parley clásico: +115, -125, +130 sobre 10.000
//    = 2.15 × 1.80 × 2.30 = 8.901 → retorno 89.010, ganancia 79.010
t("parley de 3 (ejemplo Apuestas Royal)", () => {
  const r = E.calculate({ type: "TBL", stake: 10000, selections: [W("+115"), W("-125"), W("+130")] });
  assert.strictEqual(r.numberOfBets, 1);
  assert.strictEqual(r.totalReturn, 89010);
  assert.strictEqual(r.totalProfit, 79010);
});

// 2. TuParlay, fórmulas: macho -150 → monto/1.5 + monto; hembra +150 → monto×1.5 + monto; alta/baja -120
t("directa macho -150 (fórmula TuParlay)", () => {
  const r = E.calculate({ type: "SGL", stake: 100, selections: [W("-150")] });
  assert.strictEqual(r.totalReturn, 166.67);
});
t("directa hembra +150 (fórmula TuParlay)", () => {
  const r = E.calculate({ type: "SGL", stake: 100, selections: [W("+150")] });
  assert.strictEqual(r.totalReturn, 250);
});
t("alta/baja -120 (fórmula TuParlay)", () => {
  const r = E.calculate({ type: "SGL", stake: 100, selections: [W("-120")] });
  assert.strictEqual(r.totalReturn, 183.33);
});

// 3. Conversión de logros
t("conversión americano ↔ decimal ↔ fracción", () => {
  assert.strictEqual(E.parseOdds("+150"), 2.5);
  assert.ok(Math.abs(E.parseOdds("-120") - 1.8333333) < 1e-6);
  assert.strictEqual(E.parseOdds("7/2"), 4.5);
  assert.strictEqual(E.toAmerican(2.5), "+150");
  assert.strictEqual(E.toAmerican(1.5), "-200");
  assert.strictEqual(E.toFraction(4.5), "7/2");
});

// 4. Número de apuestas de cada sistema (definiciones estándar, coinciden con el PDF VIP de Apuestas Royal)
t("número de apuestas por sistema", () => {
  assert.strictEqual(E.betCount("TRX", 3), 4);
  assert.strictEqual(E.betCount("PAT", 3), 7);
  assert.strictEqual(E.betCount("YAN", 4), 11);
  assert.strictEqual(E.betCount("CAN", 5), 26);
  assert.strictEqual(E.betCount("HNZ", 6), 57);
  assert.strictEqual(E.betCount("SHZ", 7), 120);
  assert.strictEqual(E.betCount("GTH", 8), 247);
  assert.strictEqual(E.betCount("DBL", 3), 3);      // sistema 2 de 3
  assert.strictEqual(E.betCount("TBL", 4), 4);      // sistema 3 de 4
  assert.strictEqual(E.betCount("ACC", 6, 4), 15);  // sistema 4 de 6
  assert.strictEqual(E.betCount("ACC", 15, 15), 1); // parley de 15
});

// 5. Empate / no acción reduce el parley (Sella tu Parley, Apuestas Royal): parley de 2 con empate = directa
t("parley de 2 con empate = directa", () => {
  const a = E.calculate({ type: "DBL", stake: 50, selections: [W("-110"), V()] });
  const b = E.calculate({ type: "SGL", stake: 50, selections: [W("-110")] });
  assert.strictEqual(a.totalReturn, b.totalReturn);
});
t("parley de 3 con empate = parley de 2", () => {
  const a = E.calculate({ type: "TBL", stake: 50, selections: [W("1.85"), V(), W("2.10")] });
  const b = E.calculate({ type: "DBL", stake: 50, selections: [W("1.85"), W("2.10")] });
  assert.strictEqual(a.totalReturn, b.totalReturn);
});
t("parley con una perdida paga cero", () => {
  const r = E.calculate({ type: "ACC", stake: 20, selections: [W("1.5"), W("1.5"), L("1.5"), W("1.5")] });
  assert.strictEqual(r.totalReturn, 0);
  assert.strictEqual(r.totalProfit, -20);
});

// 6. Sistema paga las líneas acertadas (Ecuabet: "el valor correspondiente a las líneas del pronóstico ganadas")
t("sistema 2 de 3 con una perdida paga solo la doble acertada", () => {
  const r = E.calculate({ type: "DBL", stake: 10, selections: [W("2.0"), W("2.0"), L("2.0")] });
  assert.strictEqual(r.numberOfBets, 3);
  assert.strictEqual(r.totalStake, 30);
  assert.strictEqual(r.totalReturn, 40);
});

// 7. Bono por número de logros: % sobre la ganancia neta (Bet593 Combiyapa: 3 eventos = 4 %)
t("bono 4 % sobre ganancia neta en parley de 3", () => {
  const r = E.calculate({ type: "TBL", stake: 10, accBoost: 4, selections: [W("2.0"), W("2.0"), W("2.0")] });
  // 10 × 8 = 80 de retorno; ganancia 70; bono 2.80 → 82.80
  assert.strictEqual(r.totalReturn, 82.8);
});
t("el bono no aplica si el parley pierde", () => {
  const r = E.calculate({ type: "TBL", stake: 10, accBoost: 4, selections: [W("2.0"), L("2.0"), W("2.0")] });
  assert.strictEqual(r.totalReturn, 0);
});

// 8. Monto total repartido en un sistema (tipo de importe M y E)
t("monto total máximo se reparte entre las apuestas", () => {
  const r = E.calculate({ type: "YAN", stake: 110, stakeType: "M", selections: [W("2"), W("2"), W("2"), W("2")] });
  assert.strictEqual(r.unitStake, 10);
  assert.strictEqual(r.totalStake, 110);
});

console.log("\n" + n + " pruebas en verde");

// ---- v2.1: casos de regresión del informe de pruebas de usuario (1 dic 2026) ----
t("informe: parley venezolano de 5 con US$20 = 550.08", () => {
  const r = E.calculate({ type:"ACC", foldSize:5, stake:20, selections:[W("-150"),W("+130"),W("-110"),W("+105"),W("-120")] });
  assert.strictEqual(r.totalReturn, 550.08); assert.strictEqual(r.totalProfit, 530.08);
  const v = E.calculate({ type:"ACC", foldSize:5, stake:20, selections:[V(),W("+130"),W("-110"),W("+105"),W("-120")] });
  assert.strictEqual(v.totalReturn, 330.05);
});
t("informe: combinada decimal de Ecuador con US$5 = 108.97", () => {
  const r = E.calculate({ type:"ACC", foldSize:4, stake:5, selections:[W("1.85"),W("2.10"),W("1.65"),W("3.40")] });
  assert.strictEqual(r.totalReturn, 108.97);
  const v = E.calculate({ type:"ACC", foldSize:4, stake:5, selections:[W("1.85"),W("2.10"),W("1.65"),V()] });
  assert.strictEqual(v.totalReturn, 32.05);
});
t("informe: round robin 2 de 4 con -110 y US$10 por apuesta = 218.68", () => {
  const r = E.calculate({ type:"DBL", stake:10, selections:[W("-110"),W("-110"),W("-110"),W("-110")] });
  assert.strictEqual(r.numberOfBets, 6); assert.strictEqual(r.totalReturn, 218.68); assert.strictEqual(r.totalProfit, 158.68);
  const l = E.calculate({ type:"DBL", stake:10, selections:[W("-110"),W("-110"),W("-110"),L("-110")] });
  assert.strictEqual(l.totalReturn, 109.34);
  const v = E.calculate({ type:"DBL", stake:10, selections:[W("-110"),W("-110"),W("-110"),V()] });
  assert.strictEqual(v.totalReturn, 166.61);
  const p = E.calculate({ type:"ACC", foldSize:4, stake:10, selections:[W("-110"),W("-110"),W("-110"),W("-110")] });
  assert.strictEqual(p.totalReturn, 132.83);
});
t("informe: Yankee con cuatro 2.00 y US$10 por apuesta = 720; cuarto perdido 200; cuarto sin acción 460", () => {
  const w = E.calculate({ type:"YAN", stake:10, selections:[W("2"),W("2"),W("2"),W("2")] });
  assert.strictEqual(w.totalReturn, 720);
  assert.strictEqual(E.calculate({ type:"YAN", stake:10, selections:[W("2"),W("2"),W("2"),L("2")] }).totalReturn, 200);
  assert.strictEqual(E.calculate({ type:"YAN", stake:10, selections:[W("2"),W("2"),W("2"),V()] }).totalReturn, 460);
});
t("informe: Yankee repartido hacia abajo: 9.90 apostados, premio 64.80", () => {
  const r = E.calculate({ type:"YAN", stake:10, stakeType:"M", selections:[W("2"),W("2"),W("2"),W("2")] });
  assert.strictEqual(r.unitStake, 0.9); assert.strictEqual(r.totalStake, 9.9); assert.strictEqual(r.totalReturn, 64.8); assert.strictEqual(r.totalProfit, 54.9);
});
t("informe: Yankee repartido exacto: premio 65.45 con unidad 10/11", () => {
  const r = E.calculate({ type:"YAN", stake:10, stakeType:"E", selections:[W("2"),W("2"),W("2"),W("2")] });
  assert.strictEqual(r.totalReturn, 65.45); assert.ok(Math.abs(r.unitStake - 10/11) < 1e-6);
});
t("informe: Trixie 2.00 con una perdida y US$10 = 40; parley de 3 con una sin acción = 40", () => {
  assert.strictEqual(E.calculate({ type:"TRX", stake:10, selections:[W("2"),W("2"),L("2")] }).totalReturn, 40);
  assert.strictEqual(E.calculate({ type:"TBL", stake:10, selections:[W("2"),W("2"),V()] }).totalReturn, 40);
});
t("informe: principiante COP 10.000 con -150, +130, -110 = 73.182", () => {
  const r = E.calculate({ type:"TBL", stake:10000, selections:[W("-150"),W("+130"),W("-110")] });
  assert.strictEqual(Math.round(r.totalReturn), 73182);
});
t("redondeo bancario del motor en x.xx4, x.xx5 y x.xx6", () => {
  assert.strictEqual(E.round2(26.504), 26.5);
  assert.strictEqual(E.round2(26.505), 26.5);   // mitad al par: 50 es par
  assert.strictEqual(E.round2(26.515), 26.52);  // mitad al par: 52 es par
  assert.strictEqual(E.round2(26.506), 26.51);
});
console.log("\n" + n + " pruebas en verde (total)");
