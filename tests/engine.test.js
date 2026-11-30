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
