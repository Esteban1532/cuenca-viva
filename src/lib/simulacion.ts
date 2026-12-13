// Modelo de Monte Carlo: puntos contaminantes mes a mes, con y sin Cuenca Viva.
// Todos los valores son supuestos ajustables, no mediciones.

export interface Params {
  k: number;      // recorrido cada k meses
  ra: number;     // corrección mensual de descargas entregadas
  prev: number;   // escombros nuevos evitados por la prevención
  rs: number;     // reaparición mensual con sistema
  r0: number;     // reaparición mensual sin sistema
  bot: boolean;   // canal de WhatsApp
  esc: boolean;   // derecho de petición
}

export const PRESETS: Record<"pes" | "base" | "opt", Params> = {
  pes: { k: 6, ra: 0.08, prev: 0.15, rs: 0.25, r0: 0.3, bot: false, esc: false },
  base: { k: 3, ra: 0.18, prev: 0.45, rs: 0.12, r0: 0.35, bot: true, esc: true },
  opt: { k: 2, ra: 0.3, prev: 0.6, rs: 0.08, r0: 0.4, bot: true, esc: true },
};

type T = "agua" | "escombro" | "basura";
const TIPOS: T[] = ["agua", "escombro", "basura"];

export const FIJOS = {
  init: { agua: 7, escombro: 6, basura: 5 } as Record<T, number>,
  nuevos: { agua: 0.25, escombro: 1.2, basura: 0.9 } as Record<T, number>,
  det0: 0.15,
  res0: { agua: 0.05, escombro: 0.4, basura: 0.45 } as Record<T, number>,
  detRec: 0.9, detBot: 0.25, detNoBot: 0.05,
  res1: { escombro: 0.6, basura: 0.5 },
  obraShare: 0.15, resObra1: 0.03, resObra0: 0.01,
  prevAgua: 0.2, prevBasura: 0.25, escMult: 1.5,
  meses: 24, corridas: 300,
};

export const SUPUESTOS: [string, string][] = [
  ["Punto de partida", "7 descargas, 6 puntos de escombros, 5 basureros (inventario ilustrativo)"],
  ["Puntos nuevos al mes", "0,25 descargas, 1,2 de escombros, 0,9 basureros"],
  ["Sin sistema: alguien reporta un punto", "15 % al mes"],
  ["Sin sistema: corrección de un punto reportado", "5 % descargas, 40 % escombros, 45 % basura, al mes"],
  ["Con sistema: detección en un recorrido", "90 % de los puntos del tramo"],
  ["Con sistema: detección por WhatsApp entre recorridos", "25 % al mes (5 % sin el canal)"],
  ["Con sistema: corrección de escombros y basura", "60 % y 50 % al mes"],
  ["Descargas que necesitan obra de red", "15 %; se corrigen 3 % al mes con sistema y 1 % sin él"],
  ["Prevención de descargas y basura nuevas", "20 % y 25 % menos con sistema"],
  ["Derecho de petición", "casos con más de 2 meses: probabilidad × 1,5"],
];

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function poisson(l: number, r: () => number) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }

interface Punto { t: T; born: number; det: number; obra: boolean }
export interface Serie { total: number[]; agua: number[]; escombro: number[]; basura: number[] }
interface Corrida { s: Serie; arreglos: number[] }

function correr(P: Params, conSistema: boolean, seed: number): Corrida {
  const r = rng(seed), M = FIJOS.meses;
  const pts: Punto[] = [], limpios: T[] = [];
  const mk = (t: T, m: number): Punto => ({ t, born: m, det: -1, obra: t === "agua" && r() < FIJOS.obraShare });
  TIPOS.forEach((t) => { for (let i = 0; i < FIJOS.init[t]; i++) pts.push(mk(t, 0)); });
  const s: Serie = { total: [], agua: [], escombro: [], basura: [] }; const arreglos: number[] = [];
  const reg = () => { const c = { agua: 0, escombro: 0, basura: 0 }; pts.forEach((p) => c[p.t]++); s.agua.push(c.agua); s.escombro.push(c.escombro); s.basura.push(c.basura); s.total.push(c.agua + c.escombro + c.basura); };
  reg();
  for (let m = 1; m <= M; m++) {
    const red: Record<T, number> = { agua: conSistema ? FIJOS.prevAgua : 0, escombro: conSistema ? P.prev : 0, basura: conSistema ? FIJOS.prevBasura : 0 };
    TIPOS.forEach((t) => { const n = poisson(FIJOS.nuevos[t] * (1 - red[t]), r); for (let i = 0; i < n; i++) pts.push(mk(t, m)); });
    const rr = conSistema ? P.rs : P.r0;
    for (let i = limpios.length - 1; i >= 0; i--) if (r() < rr) { pts.push(mk(limpios[i], m)); limpios.splice(i, 1); }
    const recorrido = conSistema && (m - 1) % P.k === 0;
    pts.forEach((p) => {
      if (p.det >= 0) return;
      const pd = conSistema ? (recorrido ? FIJOS.detRec : P.bot ? FIJOS.detBot : FIJOS.detNoBot) : FIJOS.det0;
      if (r() < pd) p.det = m;
    });
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      if (p.det < 0 || (p.det === m && !conSistema)) continue;
      let pr: number;
      if (conSistema) {
        pr = p.t === "agua" ? (p.obra ? FIJOS.resObra1 : P.ra) : FIJOS.res1[p.t];
        if (P.esc && m - p.det >= 2) pr = Math.min(0.95, pr * FIJOS.escMult);
      } else {
        pr = p.t === "agua" ? (p.obra ? FIJOS.resObra0 : FIJOS.res0.agua) : FIJOS.res0[p.t];
      }
      if (r() < pr) { arreglos.push(m - p.born); pts.splice(i, 1); if (p.t !== "agua") limpios.push(p.t); }
    }
    reg();
  }
  return { s, arreglos };
}

export function percentil(a: number[], q: number): number {
  const b = a.slice().sort((x, y) => x - y); const i = (b.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return b[lo] + (b[hi] - b[lo]) * (i - lo);
}

export interface Banda { m: number; p10: number; p50: number; p90: number }
export interface Resultado {
  series: Record<keyof Serie, { sin: Banda[]; con: Banda[] }>;
  reduccion12: number[];
  area12: number[];
  tiempoSin: number;
  tiempoCon: number;
}

export function simular(P: Params): Resultado {
  const a: Corrida[] = [], b: Corrida[] = [];
  for (let i = 0; i < FIJOS.corridas; i++) { a.push(correr(P, false, 1000 + i)); b.push(correr(P, true, 1000 + i)); }
  const resumir = (rs: Corrida[], k: keyof Serie): Banda[] => Array.from({ length: FIJOS.meses + 1 }, (_, m) => {
    const v = rs.map((x) => x.s[k][m]); return { m, p10: percentil(v, 0.1), p50: percentil(v, 0.5), p90: percentil(v, 0.9) };
  });
  const keys: (keyof Serie)[] = ["total", "agua", "escombro", "basura"];
  const series = Object.fromEntries(keys.map((k) => [k, { sin: resumir(a, k), con: resumir(b, k) }])) as Resultado["series"];
  const reduccion12 = a.map((x, i) => { const s0 = x.s.total[12], s1 = b[i].s.total[12]; return s0 > 0 ? (s0 - s1) / s0 : 0; });
  const area12 = a.map((x, i) => { let d = 0; for (let m = 1; m <= 12; m++) d += x.s.total[m] - b[i].s.total[m]; return d; });
  const media = (xs: number[]) => (xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : 0);
  return {
    series, reduccion12, area12,
    tiempoSin: media(a.flatMap((x) => x.arreglos)),
    tiempoCon: media(b.flatMap((x) => x.arreglos)),
  };
}
