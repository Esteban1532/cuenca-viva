"use client";

import { useRef, useState } from "react";
import type { PuntoMes, EstadoTramo } from "@/lib/analitica";
import { fmt } from "@/lib/catalogo";

function pasoBonito(max: number, objetivo = 4): number {
  const bruto = max / objetivo;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(bruto, 1e-9))));
  const n = bruto / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

/** Barras agrupadas: casos nuevos y resueltos por mes. */
export function BarrasMensuales({ datos }: { datos: PuntoMes[] }) {
  const W = 640, H = 240, L = 34, R = 8, T = 12, B = 30;
  const max = Math.max(1, ...datos.flatMap((d) => [d.nuevos, d.resueltos]));
  const paso = Math.max(1, pasoBonito(max));
  const top = Math.ceil(max / paso) * paso;
  const ancho = (W - L - R) / datos.length;
  const bw = Math.min(18, ancho * 0.32);
  const Y = (v: number) => T + (H - T - B) * (1 - v / top);
  const [hover, setHover] = useState<number | null>(null);
  const ticks: number[] = []; for (let v = 0; v <= top; v += paso) ticks.push(v);
  const barra = (x: number, v: number, color: string) => {
    const y = Y(v), h = H - B - y; if (h <= 0) return null;
    const r = Math.min(4, h, bw / 2);
    return <path d={`M${x},${H - B} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${H - B} Z`} fill={color} />;
  };
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Casos nuevos y resueltos por mes" onPointerLeave={() => setHover(null)}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--grid)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v}</text></g>)}
        {datos.map((d, i) => {
          const cx = L + ancho * i + ancho / 2;
          return (
            <g key={d.clave} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
              <rect x={L + ancho * i} y={T} width={ancho} height={H - T - B} fill={hover === i ? "var(--grid)" : "transparent"} opacity={0.6} />
              {barra(cx - bw - 1, d.nuevos, "var(--s0)")}
              {barra(cx + 1, d.resueltos, "var(--s1)")}
              <text x={cx} y={H - 10} textAnchor="middle" fontSize="12" fill={hover === i ? "var(--ink)" : "var(--muted)"}>{d.etiqueta}</text>
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="tip" style={{ left: `min(calc(100% - 180px), ${((L + ancho * hover + ancho) / W) * 100}%)`, top: 0 }}>
          <b>{datos[hover].etiqueta}</b>
          <span style={{ color: "var(--muted)" }}>Nuevos:</span> {datos[hover].nuevos}<br />
          <span style={{ color: "var(--muted)" }}>Resueltos:</span> {datos[hover].resueltos}
        </div>
      )}
    </div>
  );
}

export interface SerieTiempo { nombre: string; color: string; puntos: { t: number; v: number }[] }

/** Serie de tiempo con umbral opcional y lectura al pasar el cursor. */
export function SerieTemporal({ series, umbral, unidad, alto = 220, minimo = 0 }: {
  series: SerieTiempo[]; umbral?: { v: number; texto: string }; unidad: string; alto?: number; minimo?: number;
}) {
  const W = 680, H = alto, L = 42, R = 12, T = 14, B = 26;
  const ref = useRef<SVGSVGElement>(null);
  const [hx, setHx] = useState<number | null>(null);
  const todos = series.flatMap((s) => s.puntos);
  if (todos.length < 2) return <div className="empty">Todavía no hay suficientes lecturas para graficar.</div>;
  const t0 = Math.min(...todos.map((p) => p.t)), t1 = Math.max(...todos.map((p) => p.t));
  const vmax = Math.max(...todos.map((p) => p.v), umbral?.v ?? 0) * 1.08;
  const paso = pasoBonito(vmax - minimo);
  const top = Math.ceil(vmax / paso) * paso;
  const X = (t: number) => L + ((W - L - R) * (t - t0)) / Math.max(1, t1 - t0);
  const Y = (v: number) => T + (H - T - B) * (1 - (v - minimo) / (top - minimo));
  const ticks: number[] = []; for (let v = minimo; v <= top + 1e-9; v += paso) ticks.push(Math.round(v * 100) / 100);
  const dias: number[] = [];
  const d0 = new Date(t0); d0.setHours(0, 0, 0, 0);
  for (let d = d0.getTime() + 86400000; d <= t1; d += 86400000) dias.push(d);
  const cadaDias = Math.max(1, Math.ceil(dias.length / 7));
  const mover = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = ref.current?.getBoundingClientRect(); if (!r) return;
    const px = ((e.clientX - r.left) * W) / r.width;
    setHx(t0 + ((px - L) / (W - L - R)) * (t1 - t0));
  };
  const cercano = (s: SerieTiempo) => {
    if (hx === null) return null;
    let mejor = s.puntos[0]; s.puntos.forEach((p) => { if (Math.abs(p.t - hx) < Math.abs(mejor.t - hx)) mejor = p; }); return mejor;
  };
  return (
    <div className="chart">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Serie de ${unidad}`} onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setHx(null)}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--grid)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(v, 1)}</text></g>)}
        {dias.filter((_, i) => i % cadaDias === 0).map((d) => <text key={d} x={X(d)} y={H - 7} textAnchor="middle" fontSize="11" fill="var(--muted)">{new Date(d).toLocaleDateString("es-CO", { day: "numeric", month: "short" })}</text>)}
        {umbral && umbral.v <= top && <g><line x1={L} x2={W - R} y1={Y(umbral.v)} y2={Y(umbral.v)} stroke="var(--crit)" strokeDasharray="5 4" strokeWidth="1.2" /><text x={W - R} y={Y(umbral.v) - 5} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--crit)">{umbral.texto}</text></g>}
        {series.map((s) => <polyline key={s.nombre} points={s.puntos.map((p) => `${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="1.8" strokeLinejoin="round" />)}
        {hx !== null && <line x1={X(hx)} x2={X(hx)} y1={T} y2={H - B} stroke="var(--muted)" opacity={0.5} />}
        {hx !== null && series.map((s) => { const p = cercano(s); return p ? <circle key={s.nombre} cx={X(p.t)} cy={Y(p.v)} r="4" fill={s.color} stroke="var(--surface)" strokeWidth="2" /> : null; })}
      </svg>
      {hx !== null && (
        <div className="tip" style={{ left: `min(calc(100% - 190px), ${(X(hx) / W) * 100}%)`, top: 0 }}>
          <b>{new Date(hx).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</b>
          {series.map((s) => { const p = cercano(s); return p ? <div key={s.nombre}><span style={{ color: s.color }}>●</span> {s.nombre}: {fmt(p.v)} {unidad}</div> : null; })}
        </div>
      )}
    </div>
  );
}

/** Minigráfico de línea sin ejes. */
export function Mini({ valores, color = "var(--water)", alto = 36 }: { valores: number[]; color?: string; alto?: number }) {
  if (valores.length < 2) return null;
  const W = 160, H = alto, min = Math.min(...valores), max = Math.max(...valores), r = max - min || 1;
  const pts = valores.map((v, i) => `${((i / (valores.length - 1)) * W).toFixed(1)},${(H - 3 - ((v - min) / r) * (H - 6)).toFixed(1)}`);
  const last = pts[pts.length - 1].split(",");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" aria-hidden="true" style={{ display: "block" }}>
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
    </svg>
  );
}

/** Perfil de la quebrada: los tramos de arriba hacia abajo, con los casos abiertos en cada uno. */
export function PerfilRio({ tramos, alSeleccionar }: { tramos: EstadoTramo[]; alSeleccionar?: (id: string) => void }) {
  if (tramos.length === 0) return <div className="empty">Este cuerpo de agua todavía no tiene tramos configurados.</div>;
  const W = 900, H = 170, L = 30, R = 30, yRio = 78;
  const n = tramos.length;
  const x = (i: number) => L + ((W - L - R) * (i + 0.5)) / n;
  const maxA = Math.max(1, ...tramos.map((t) => t.abiertos));
  const camino = `M${L - 10},${yRio - 22} ` + Array.from({ length: n * 2 + 1 }, (_, i) => {
    const px = L + ((W - L - R) * i) / (n * 2);
    const py = yRio - 22 + (44 * i) / (n * 2) + (i % 2 ? 10 : -6);
    return `L${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(" ") + ` L${W - R + 10},${yRio + 22}`;
  return (
    <div className="river">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Casos abiertos por tramo, de arriba hacia abajo">
        <path d={camino} fill="none" stroke="var(--water-soft)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
        <path d={camino} fill="none" stroke="var(--water)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x={L - 10} y={yRio - 40} fontSize="11" fill="var(--muted)">Nacimiento</text>
        <text x={W - R + 10} y={yRio + 50} fontSize="11" fill="var(--muted)" textAnchor="end">Desembocadura</text>
        {tramos.map((t, i) => {
          const cx = x(i), cy = yRio - 22 + (44 * (2 * i + 1)) / (n * 2) + 10;
          const r = 10 + (t.abiertos / maxA) * 16;
          const color = t.graves > 0 ? "var(--crit)" : t.abiertos > 0 ? "var(--warn)" : "var(--ok)";
          return (
            <g key={t.tramo.id} style={{ cursor: alSeleccionar ? "pointer" : undefined }} onClick={() => alSeleccionar?.(t.tramo.id)}>
              <circle cx={cx} cy={cy} r={r} fill={color} opacity={0.18} />
              <circle cx={cx} cy={cy} r={Math.max(9, r * 0.62)} fill={color} stroke="var(--surface)" strokeWidth="2" />
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{t.abiertos}</text>
              <text x={cx} y={H - 28} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--ink)">{t.tramo.nombre.length > 28 ? t.tramo.nombre.slice(0, 27) + "…" : t.tramo.nombre}</text>
              <text x={cx} y={H - 11} textAnchor="middle" fontSize="11.5" fill="var(--muted)">{t.graves > 0 ? `${t.graves} de prioridad alta` : t.abiertos > 0 ? "abiertos sin urgencia" : "sin casos abiertos"}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
