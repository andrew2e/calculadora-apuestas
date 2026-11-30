/*
 * Motor de liquidación de apuestas — Calculadora de Apuestas LATAM
 * Reimplementación funcional del motor server-side de free-bet-calculator.co.uk
 * (/api/CalculateBet y /api/CompareBetTypes), validada contra su API.
 *
 * Sin dependencias. Funciona en navegador (global `BetEngine`) y en Node (ESM/CJS).
 *
 * v2.0: este archivo es el motor de la v1.0 extraído sin cambios. No editar sin
 * volver a pasar tests/engine.test.js.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BetEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------- Utilidades numéricas ----------
  const EPS = 1e-9;
  /** Redondeo a 2 decimales "half to even" (bancario), igual que decimal.Round de .NET. */
  function round2(x) {
    const s = x * 100;
    const f = Math.floor(s + EPS);
    const diff = s - f;
    let r;
    if (Math.abs(diff - 0.5) < 1e-7) r = f % 2 === 0 ? f : f + 1;
    else r = Math.round(s);
    return r / 100;
  }
  function floor2(x) {
    return Math.floor(x * 100 + EPS) / 100;
  }
  function combinations(n, k) {
    const out = [];
    const idx = [];
    (function rec(start) {
      if (idx.length === k) {
        out.push(idx.slice());
        return;
      }
      for (let i = start; i < n; i++) {
        idx.push(i);
        rec(i + 1);
        idx.pop();
      }
    })(0);
    return out;
  }
  function choose(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return Math.round(r);
  }

  // ---------- Cuotas ----------
  /**
   * Convierte una cuota en cualquier formato a decimal.
   *  - "7/2"  fraccionaria
   *  - "+150" / "-200" americana (momios)
   *  - "3.5"  decimal
   */
  function parseOdds(value) {
    if (typeof value === "number") return value;
    const s = String(value).trim().replace(",", ".");
    if (/^[+-]\d+(\.\d+)?$/.test(s)) {
      const a = parseFloat(s);
      if (a > 0) return 1 + a / 100;
      if (a < 0) return 1 + 100 / Math.abs(a);
      throw new Error("Cuota americana inválida");
    }
    if (/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(s)) {
      const [n, d] = s.split("/").map(Number);
      if (d <= 0) throw new Error("Cuota fraccionaria inválida");
      return 1 + n / d;
    }
    const dec = parseFloat(s);
    if (!isFinite(dec) || dec < 1) throw new Error("Cuota inválida: " + value);
    return dec;
  }
  function toAmerican(dec) {
    const f = dec - 1;
    if (f >= 1) return "+" + Math.round(f * 100);
    return "-" + Math.round(100 / f);
  }
  function toFraction(dec) {
    const f = dec - 1;
    const dens = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20, 25, 33, 40, 50, 66, 80, 100];
    let best = null;
    for (const d of dens) {
      const n = Math.round(f * d);
      const err = Math.abs(n / d - f);
      if (!best || err < best.err - 1e-12) best = { n, d, err };
      if (err < 1e-9) break;
    }
    return best.n + "/" + best.d;
  }
  function parsePlace(value) {
    if (!value) return { num: 1, den: 4 };
    if (typeof value === "object") return value;
    const [n, d] = String(value).split("/").map(Number);
    return { num: n, den: d };
  }

  // ---------- Catálogo de tipos de apuesta ----------
  const ATC = true;
  const TYPES = {
    SGL: { min: 1, max: 20, atc: false, name: "Single" },
    DBL: { min: 2, max: 20, atc: false, name: "Double" },
    TBL: { min: 3, max: 20, atc: false, name: "Treble" },
    ACC: { min: 4, max: 20, atc: false, name: "Accumulator" },
    TRX: { min: 3, max: 20, atc: false, name: "Trixie" },
    YAN: { min: 4, max: 20, atc: false, name: "Yankee" },
    CAN: { min: 5, max: 20, atc: false, name: "Canadian" },
    HNZ: { min: 6, max: 15, atc: false, name: "Heinz" },
    SHZ: { min: 7, max: 15, atc: false, name: "Super Heinz" },
    GTH: { min: 8, max: 15, atc: false, name: "Goliath" },
    BLK: { min: 9, max: 12, atc: false, name: "Block" },
    PAT: { min: 3, max: 20, atc: false, name: "Patent" },
    YAP: { min: 4, max: 20, atc: false, name: "Yap" },
    L15: { min: 4, max: 20, atc: false, name: "Lucky 15" },
    L31: { min: 5, max: 20, atc: false, name: "Lucky 31" },
    L63: { min: 6, max: 15, atc: false, name: "Lucky 63" },
    SHS: { min: 7, max: 15, atc: false, name: "Super Heinz with Singles" },
    GWS: { min: 8, max: 15, atc: false, name: "Goliath with Singles" },
    BWS: { min: 9, max: 12, atc: false, name: "Block with Singles" },
    SSA: { min: 2, max: 20, atc: ATC, name: "Single Stakes About" },
    DSA: { min: 2, max: 20, atc: ATC, name: "Double Stakes About" },
    RRN: { min: 3, max: 20, atc: ATC, name: "Round Robin" },
    FLG: { min: 4, max: 20, atc: ATC, name: "Flag" },
    SFG: { min: 5, max: 20, atc: ATC, name: "Super Flag" },
    HFG: { min: 6, max: 15, atc: ATC, name: "Heinz Flag" },
    SHF: { min: 7, max: 15, atc: ATC, name: "Super Heinz Flag" },
    GFG: { min: 8, max: 15, atc: ATC, name: "Goliath Flag" },
    RER: { min: 3, max: 20, atc: ATC, name: "Rounder" },
    RAB: { min: 3, max: 20, atc: ATC, name: "Roundabout" },
    LIV: { min: 3, max: 20, atc: ATC, name: "Liverpool RTC" },
    FSP: { min: 5, max: 5, atc: false, name: "Fivespot" },
    PON: { min: 6, max: 6, atc: false, name: "Pontoon" },
    MF7: { min: 7, max: 7, atc: false, name: "Magnificent 7" },
    ALB: { min: 6, max: 6, atc: false, name: "Alphabet" },
    BNM: { min: 9, max: 9, atc: ATC, name: "Bookies Nightmare" },
    UJT: { min: 9, max: 9, atc: false, name: "Union Jack Treble" },
    UJX: { min: 9, max: 9, atc: false, name: "Union Jack Trixie" },
    UJP: { min: 9, max: 9, atc: false, name: "Union Jack Patent" },
    UJR: { min: 9, max: 9, atc: ATC, name: "Union Jack Round Robin" },
  };
  const COMPARISON_ORDER = ["SGL","DBL","SSA","DSA","TBL","TRX","PAT","RRN","RER","RAB","LIV","ACC","YAN","YAP","L15","FLG","CAN","L31","SFG","FSP","HNZ","L63","HFG","PON","ALB","SHZ","SHS","SHF","MF7","GTH","GWS","GFG","BLK","BWS","BNM","UJT","UJX","UJP","UJR"];
  const BONUS_TYPES = { L15: 1, L31: 1, L63: 1, YAN: 1, CAN: 1, HNZ: 1, ALB: 1 };

  // ---------- Composición de apuestas ----------
  // Una "pieza" (leg) es un objeto:
  //   { kind: "multi", sel: [i,j,...] }
  //   { kind: "ssa", a, b, carry }            Single/Double Stakes About (a → b)
  //   { kind: "rounder", a, rest: [b,c], carry } Single con any-to-come sobre doble
  function multis(ids, k) {
    return combinations(ids.length, k).map((c) => ({ kind: "multi", sel: c.map((i) => ids[i]) }));
  }
  function fullCover(ids, withSingles) {
    let out = [];
    for (let k = withSingles ? 1 : 2; k <= ids.length; k++) out = out.concat(multis(ids, k));
    return out;
  }
  function ssaPairs(ids, carry) {
    const out = [];
    for (const [i, j] of combinations(ids.length, 2)) {
      out.push({ kind: "ssa", a: ids[i], b: ids[j], carry });
      out.push({ kind: "ssa", a: ids[j], b: ids[i], carry });
    }
    return out;
  }
  function rounder(ids, carry) {
    return ids.map((a) => ({ kind: "rounder", a, rest: ids.filter((x) => x !== a), carry }));
  }
  function sequential(ids) {
    const n = ids.length;
    const out = [];
    for (let k = 1; k <= n; k++) for (let s = 0; s + k <= n; s++) out.push({ kind: "multi", sel: ids.slice(s, s + k) });
    return out;
  }
  const UJ_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  /** Devuelve las piezas (bets) de un tipo base sobre un conjunto de ids (sin perms). */
  function composeBase(type, ids, foldSize) {
    const n = ids.length;
    switch (type) {
      case "SGL": return multis(ids, 1);
      case "DBL": return multis(ids, 2);
      case "TBL": return multis(ids, 3);
      case "ACC": return multis(ids, foldSize || n);
      case "TRX": case "YAN": case "CAN": case "HNZ": case "SHZ": case "GTH": case "BLK":
        return fullCover(ids, false);
      case "PAT": case "YAP": case "L15": case "L31": case "L63": case "SHS": case "GWS": case "BWS":
        return fullCover(ids, true);
      case "SSA": return ssaPairs(ids, 1);
      case "DSA": return ssaPairs(ids, 2);
      case "RRN": case "FLG": case "SFG": case "HFG": case "SHF": case "GFG":
        return fullCover(ids, false).concat(ssaPairs(ids, 1));
      case "RER": return rounder(ids, 1);
      case "RAB": return rounder(ids, 2);
      case "LIV": return fullCover(ids, false).concat(rounder(ids, 2), ssaPairs(ids, 2));
      case "FSP": case "PON": case "MF7": return sequential(ids);
      case "ALB": {
        const g = (a) => a.map((i) => ids[i]);
        return [].concat(fullCover(g([0,1,2]), true), fullCover(g([3,4,5]), true), fullCover(g([1,2,3,4]), false), multis(ids, 6));
      }
      case "BNM": {
        const g = (a) => a.map((i) => ids[i]);
        return [].concat(
          fullCover(g([0,1,2]), true), fullCover(g([6,7,8]), true),
          fullCover(g([0,1,2,3]), false), fullCover(g([5,6,7,8]), false),
          fullCover(g([3,4,5]), false), ssaPairs(g([3,4,5]), 1),
          multis(ids, 9));
      }
      case "UJT": return UJ_LINES.map((l) => ({ kind: "multi", sel: l.map((i) => ids[i]) }));
      case "UJX": return [].concat(...UJ_LINES.map((l) => fullCover(l.map((i) => ids[i]), false)));
      case "UJP": return [].concat(...UJ_LINES.map((l) => fullCover(l.map((i) => ids[i]), true)));
      case "UJR": return [].concat(...UJ_LINES.map((l) => { const g = l.map((i) => ids[i]); return fullCover(g, false).concat(ssaPairs(g, 1)); }));
      default: throw new Error("Tipo de apuesta desconocido: " + type);
    }
  }

  /**
   * Devuelve los "perms": lista de grupos de ids. Cada grupo se liquida como la
   * apuesta base (con sus propios bonos). Para tipos permeados (n > min) son
   * todas las combinaciones de `min` selecciones; ACC usa foldSize; Block usa n.
   */
  function permGroups(type, n, foldSize) {
    const info = TYPES[type];
    const ids = Array.from({ length: n }, (_, i) => i);
    if (type === "ACC") {
      const k = foldSize || n;
      if (k < 4 || k > n) throw new Error("Tamaño de combinada inválido");
      return [ids]; // composeBase genera C(n,k) multis
    }
    if (type === "BLK" || type === "BWS") return [ids];
    if (type === "SGL") return [ids];
    if (n === info.min) return [ids];
    if (n < info.min) throw new Error("Selecciones insuficientes para " + info.name);
    if (info.min === info.max) throw new Error(info.name + " no admite perms");
    return combinations(n, info.min).map((c) => c.map((i) => ids[i]));
  }

  // ---------- Factores por selección ----------
  function selectionFactors(sel) {
    const status = sel.status;
    let winOdds = 1, placeOdds = 1;
    if (status === "W" || status === "P") {
      const dec = parseOdds(sel.odds);
      let f = dec - 1;
      const r4 = sel.rule4 || 0;
      if (r4 > 0) f = f * (1 - r4 / 100);
      const pl = parsePlace(sel.place);
      winOdds = 1 + f;
      placeOdds = 1 + (f * pl.num) / pl.den;
    }
    const dh = sel.deadHeat;
    const jf = sel.jointFavourite;
    let win = 0, place = 0, winFrac = 1, placeFrac = 1;
    if (dh && dh.total > 1) {
      const places = dh.places || 0, pos = dh.position || 1;
      if (places === 0 || pos === 1) winFrac = 1 / dh.total;
      if (places > 0) placeFrac = Math.max(0, Math.min(places - pos + 1, dh.total)) / dh.total;
      else placeFrac = 1 / dh.total;
    }
    switch (status) {
      case "W":
        win = winFrac * winOdds;
        if (jf && jf.total > 1) win = ((jf.winners || 1) * winOdds + (jf.nonRunners || 0)) / jf.total;
        place = placeFrac * placeOdds;
        break;
      case "P":
        win = 0;
        place = placeFrac * placeOdds;
        break;
      case "V":
        win = 1; place = 1;
        break;
      default:
        win = 0; place = 0;
    }
    return { win, place, winOdds, placeOdds, status, frac: winOdds - 1, placeFracOdds: placeOdds - 1 };
  }

  // ---------- Liquidación de piezas ----------
  // Devuelve {win, place} retorno por 1 unidad en cada parte.
  function settleMulti(sel, F, ew, ewMode) {
    let win = 1, place = 1;
    if (!ew || ewMode !== "E") {
      for (const i of sel) { win *= F[i].win; place *= F[i].place; }
      return { win, place: ew ? place : 0 };
    }
    // Equally divided: el retorno total de cada tramo se reparte a partes iguales
    let w = 1, p = 1;
    for (const i of sel) {
      const tot = w * F[i].win + p * F[i].place;
      w = tot / 2; p = tot / 2;
    }
    return { win: w, place: p };
  }
  function carryFrom(winRet, placeRet, cap, ew, mode) {
    if (!ew) return { w: Math.min(winRet, cap), p: 0 };
    switch (mode) {
      case "E": { const t = winRet + placeRet; return { w: Math.min(t / 2, cap), p: Math.min(t / 2, cap) }; }
      case "W": { const t = winRet + placeRet; const w = Math.min(t, cap); return { w, p: Math.min(t - w, cap) }; }
      default: return { w: Math.min(winRet, cap), p: Math.min(placeRet, cap) };
    }
  }
  function settleATC(piece, F, ew, atcMode) {
    const a = F[piece.a];
    const winRet = a.win, placeRet = ew ? a.place : 0;
    const c = carryFrom(winRet, placeRet, piece.carry, ew, atcMode);
    let nextW = 1, nextP = 1;
    const targets = piece.kind === "ssa" ? [piece.b] : piece.rest;
    for (const i of targets) { nextW *= F[i].win; nextP *= F[i].place; }
    const win = winRet - c.w + c.w * nextW;
    const place = ew ? placeRet - c.p + c.p * nextP : 0;
    return { win, place };
  }

  // ---------- Cálculo principal ----------
  /**
   * @param {object} bet
   *  type, stake (number), stakeType "U"|"M"|"E", eachWay (bool),
   *  ewMultiple "P"|"E", ewAnyToCome "P"|"E"|"W", foldSize,
   *  bonus: { awb, olb, owc, type "R"|"W", ewPart "W"|"P", accBoost: {3:5,4:10,...} }
   *  selections: [{status, odds, place, rule4, deadHeat, jointFavourite}]
   */
  function calculate(bet) {
    const type = bet.type;
    const info = TYPES[type];
    if (!info) throw new Error("Tipo desconocido " + type);
    const sels = bet.selections;
    const n = sels.length;
    if (n < info.min) throw new Error("Se requieren al menos " + info.min + " selecciones");
    if (n > info.max) throw new Error("Máximo " + info.max + " selecciones");
    const ew = !!bet.eachWay;
    const ewMode = bet.ewMultiple || "P";
    const atcMode = bet.ewAnyToCome || "E";
    const F = sels.map(selectionFactors);
    const groups = permGroups(type, n, bet.foldSize);
    const bonus = bet.bonus || {};
    const applyBonus = BONUS_TYPES[type] && ((bonus.awb || 0) > 0 || (bonus.olb || 0) > 0 || (bonus.owc || 1) > 1);
    const bonusOnPlace = ew && bonus.ewPart === "P";
    // Bono con each way equally divided sólo aplica si ewPart === P (igual que el original)
    const bonusAllowed = applyBonus && (!ew || ewMode !== "E" || bonus.ewPart === "P");

    // Número de apuestas y unidad
    let numberOfBets = 0;
    const groupPieces = groups.map((g) => { const p = composeBase(type, g, bet.foldSize); numberOfBets += p.length; return p; });
    const partsPerBet = ew ? 2 : 1;
    const stake = Number(bet.stake);
    if (!(stake > 0)) throw new Error("Importe inválido");
    let unit;
    switch (bet.stakeType || "U") {
      case "M": unit = floor2(stake / (numberOfBets * partsPerBet)); break;
      case "E": unit = stake / (numberOfBets * partsPerBet); break;
      default: unit = stake;
    }
    const totalStake = unit * numberOfBets * partsPerBet;

    let totalReturn = 0;
    const breakdown = {}; // por tamaño de múltiple
    const addBreak = (key, bets, ret) => {
      const b = breakdown[key] || (breakdown[key] = { bets: 0, stake: 0, ret: 0 });
      b.bets += bets; b.stake += bets * unit * partsPerBet; b.ret += ret;
    };

    groupPieces.forEach((pieces, gi) => {
      const g = groups[gi];
      let gWin = 0, gPlace = 0;
      const singles = [];
      for (const piece of pieces) {
        let r;
        if (piece.kind === "multi") {
          r = settleMulti(piece.sel, F, ew, ewMode);
          if (piece.sel.length === 1) singles.push({ piece, r });
        } else r = settleATC(piece, F, ew, atcMode);
        const key = piece.kind === "multi" ? piece.sel.length : piece.kind;
        gWin += r.win; gPlace += r.place;
        addBreak(key, 1, (r.win + (ew ? r.place : 0)) * unit);
      }
      let gRet = (gWin + (ew ? gPlace : 0)) * unit;
      // Bonos y consolaciones (por perm): ninguna selección anulada
      if (bonusAllowed) {
        const st = g.map((i) => F[i].status);
        const noVoid = !st.includes("V");
        const winners = st.filter((s) => s === "W").length;
        const losers = st.filter((s) => s !== "W").length;
        const gStake = pieces.length * unit * partsPerBet;
        if (noVoid) {
          let pct = 0;
          if (winners === g.length && bonus.awb > 0) pct = bonus.awb;
          else if (losers === 1 && bonus.olb > 0) pct = bonus.olb;
          if (pct > 0) {
            const base = bonusOnPlace ? gRet : gWin * unit;
            const winnings = bonus.type === "W" ? base - (bonusOnPlace ? gStake : pieces.length * unit) : base;
            gRet += (winnings * pct) / 100;
          }
          if (winners === 1 && losers === g.length - 1 && (bonus.owc || 1) > 1 && g.length > 1) {
            const wi = g[st.indexOf("W")];
            const f = F[wi];
            const extraWin = f.frac * (bonus.owc - 1) * unit;
            gRet += extraWin;
            if (bonusOnPlace) gRet += f.placeFracOdds * (bonus.owc - 1) * unit;
          }
        }
      }
      totalReturn += gRet;
    });

    // Bono de combinada (parlay boost) — adaptación LATAM: % sobre la ganancia neta de la combinada ganadora
    if (bet.accBoost && bet.accBoost > 0 && (type === "ACC" || type === "DBL" || type === "TBL") && totalReturn > totalStake && groups.length === 1 && groupPieces[0].length === 1) {
      totalReturn += ((totalReturn - totalStake) * bet.accBoost) / 100;
    }

    const tr = round2(totalReturn);
    const ts = round2(totalStake);
    return {
      type,
      numberOfBets: numberOfBets * partsPerBet,
      unitStake: bet.stakeType === "E" ? Math.round(unit * 1e6) / 1e6 : round2(unit),
      totalStake: ts,
      totalReturn: tr,
      totalProfit: round2(tr - ts),
      eachWay: ew,
      breakdown: Object.entries(breakdown).map(([k, v]) => ({ key: k, bets: v.bets, stake: round2(v.stake), ret: round2(v.ret) })),
    };
  }

  /** Lista de tipos comparables para n selecciones (misma lógica que el original). */
  function comparableTypes(n) {
    const out = [];
    for (const t of COMPARISON_ORDER) {
      const info = TYPES[t];
      if (n < info.min) break;
      switch (t) {
        case "SGL": case "DBL": case "TBL": out.push({ type: t }); break;
        case "ACC": for (let f = 4; f <= n; f++) out.push({ type: t, foldSize: f }); break;
        case "BLK": case "BWS": if (n >= info.min && n <= info.max) out.push({ type: t }); break;
        default: if (n === info.min) out.push({ type: t });
      }
    }
    return out;
  }
  function compare(bet) {
    return comparableTypes(bet.selections.length).map((c) => {
      try {
        const r = calculate(Object.assign({}, bet, { type: c.type, foldSize: c.foldSize }));
        return Object.assign({ foldSize: c.foldSize }, r);
      } catch (e) {
        return { type: c.type, foldSize: c.foldSize, error: e.message };
      }
    });
  }

  function betCount(type, n, foldSize) {
    try { const g = permGroups(type, n, foldSize); return g.reduce((a, ids) => a + composeBase(type, ids, foldSize).length, 0); } catch (e) { return null; }
  }

  return { calculate, compare, comparableTypes, betCount, parseOdds, toAmerican, toFraction, round2, TYPES, COMPARISON_ORDER, BONUS_TYPES, choose };
});
