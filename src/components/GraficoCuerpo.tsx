"use client";

import type { TipoCuerpo } from "@/lib/types";

interface Def { titulo: string; eje: string; xmax: number; paso: number; series: [string, (t: number) => number][]; marca: { t: number; s: number; texto: string }; nota: string }

const DEF: Record<TipoCuerpo, Def> = {
  rio: { titulo: "Conductividad durante un vertimiento (µS/cm)", eje: "h", xmax: 12, paso: 2,
    series: [["Estación arriba", (t) => 205 + 4 * Math.sin(t * 1.7)], ["Estación abajo", (t) => 215 + 5 * Math.sin(t * 1.3) + 700 * Math.exp(-Math.pow((t - 3) / 0.45, 2))]],
    marca: { t: 9, s: 1, texto: "muestra semanal: no lo ve" }, nota: "Ilustrativo. El sensor de abajo registra el pulso de las 3 h; una muestra a las 9 h no ve nada." },
  lago: { titulo: "Concentración de un contaminante (índice relativo)", eje: "días", xmax: 60, paso: 10,
    series: [["Superficie", (t) => (t < 5 ? 10 : 10 + 80 * Math.exp(-(t - 5) / 12))], ["Fondo", (t) => (t < 5 ? 10 : 10 + 65 * (1 - Math.exp(-(t - 5) / 8)) * Math.exp(-(t - 5) / 90))]],
    marca: { t: 40, s: 1, texto: "el fondo sigue contaminado" }, nota: "Ilustrativo. La superficie se recupera en semanas; el fondo acumula y sigue contaminado meses después." },
  humedal: { titulo: "Contaminante acumulado (índice relativo)", eje: "meses", xmax: 24, paso: 6,
    series: [["En el agua", (t) => 20 + 8 * Math.sin(t * 0.9)], ["En el sedimento", (t) => 15 + 3.2 * t]],
    marca: { t: 18, s: 0, texto: "el agua engaña" }, nota: "Ilustrativo. El agua sube y baja con las lluvias, pero el sedimento acumula sin parar." },
  subterranea: { titulo: "Nitratos en dos pozos (mg/L)", eje: "años", xmax: 10, paso: 2,
    series: [["Pozo cerca de la fuente", (t) => (t < 1.5 ? 3 : 3 + 30 * (1 - Math.exp(-(t - 1.5) / 2.5)))], ["Pozo lejos de la fuente", (t) => (t < 5 ? 3 : 3 + 18 * (1 - Math.exp(-(t - 5) / 3)))]],
    marca: { t: 4, s: 1, texto: "aún no llega" }, nota: "Ilustrativo. El contaminante llega al pozo lejano años después." },
  costa: { titulo: "Coliformes (índice relativo)", eje: "h", xmax: 48, paso: 12,
    series: [["Cerca de la descarga", (t) => 55 + 40 * Math.cos((2 * Math.PI * t) / 12.4)], ["Mar adentro", (t) => 12 + 6 * Math.cos((2 * Math.PI * t) / 12.4)]],
    marca: { t: 6.2, s: 0, texto: "marea alta: parece limpio" }, nota: "Ilustrativo. Cerca de la descarga los coliformes suben con la marea baja: hay que comparar a la misma hora de marea." },
};

export function GraficoCuerpo({ tipo }: { tipo: TipoCuerpo }) {
  const d = DEF[tipo];
  const W = 560, H = 260, L = 44, R = 44, T = 16, B = 36, N = 160;
  const xs = Array.from({ length: N + 1 }, (_, i) => (d.xmax * i) / N);
  const ser = d.series.map(([n, f]) => ({ n, v: xs.map(f) }));
  const ymax = Math.max(...ser.flatMap((s) => s.v)) * 1.12;
  const paso = ymax > 600 ? 200 : ymax > 120 ? 40 : ymax > 60 ? 20 : 10;
  const top = Math.ceil(ymax / paso) * paso;
  const X = (t: number) => L + ((W - L - R) * t) / d.xmax;
  const Y = (v: number) => T + (H - T - B) * (1 - v / top);
  const cols = ["var(--s0)", "var(--s1)"];
  const ticksY: number[] = []; for (let v = 0; v <= top; v += paso) ticksY.push(v);
  const ticksX: number[] = []; for (let t = 0; t <= d.xmax; t += d.paso) ticksX.push(t);
  const mv = d.series[d.marca.s][1](d.marca.t), mx = X(d.marca.t), my = Y(mv);
  const fin = mx > W * 0.6;
  return (
    <div className="col" style={{ gap: 8 }}>
      <h3>{d.titulo}</h3>
      <div className="legend">{ser.map((s, i) => <span key={s.n}><i className="sw" style={{ background: cols[i] }} />{s.n}</span>)}</div>
      <div className="chart">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={d.titulo}>
          {ticksY.map((v) => (<g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--grid)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{v}</text></g>))}
          {ticksX.map((t) => <text key={t} x={X(t)} y={H - 12} textAnchor="middle" fontSize="12" fill="var(--muted)">{t} {d.eje}</text>)}
          {ser.map((s, i) => <polyline key={s.n} points={s.v.map((v, j) => `${X(xs[j])},${Y(v)}`).join(" ")} fill="none" stroke={cols[i]} strokeWidth="2" strokeLinejoin="round" />)}
          <circle cx={mx} cy={my} r="5" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
          <text x={mx + (fin ? -10 : 10)} y={my - 10} textAnchor={fin ? "end" : "start"} fontSize="12" fontWeight="600" fill="var(--ink)">{d.marca.texto}</text>
        </svg>
      </div>
      <p className="note">{d.nota}</p>
    </div>
  );
}
