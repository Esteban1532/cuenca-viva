"use client";

import { useRef, useState } from "react";
import type { Banda } from "@/lib/simulacion";
import { fmt } from "@/lib/catalogo";

export function GraficoBandas({ sin, con, minTop = 0, titulo }: { sin: Banda[]; con: Banda[]; minTop?: number; titulo: string }) {
  const W = 640, H = 300, L = 44, R = 120, T = 14, B = 36;
  const M = sin.length - 1;
  const ymax = Math.max(minTop, ...sin.map((d) => d.p90), ...con.map((d) => d.p90));
  const paso = ymax > 40 ? 10 : ymax > 16 ? 5 : ymax > 8 ? 2 : 1;
  const top = Math.ceil(ymax / paso) * paso || 1;
  const X = (m: number) => L + ((W - L - R) * m) / M;
  const Y = (v: number) => T + (H - T - B) * (1 - v / top);
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const banda = (s: Banda[]) => s.map((d) => `${X(d.m)},${Y(d.p90)}`).join(" ") + " " + s.slice().reverse().map((d) => `${X(d.m)},${Y(d.p10)}`).join(" ");
  const linea = (s: Banda[]) => s.map((d) => `${X(d.m)},${Y(d.p50)}`).join(" ");
  const e0 = sin[M], e1 = con[M];
  let y0 = Y(e0.p50), y1 = Y(e1.p50);
  if (Math.abs(y0 - y1) < 30) { if (y0 < y1) { y0 -= (30 - (y1 - y0)) / 2; y1 = y0 + 30; } else { y1 -= (30 - (y0 - y1)) / 2; y0 = y1 + 30; } }
  const ticksY: number[] = []; for (let v = 0; v <= top; v += paso) ticksY.push(v);
  const ticksX = [0, 6, 12, 18, 24].filter((m) => m <= M);

  function mover(ev: React.PointerEvent<SVGSVGElement>) {
    const r = svgRef.current?.getBoundingClientRect(); if (!r) return;
    const px = ((ev.clientX - r.left) * W) / r.width;
    setHover(Math.max(0, Math.min(M, Math.round(((px - L) / (W - L - R)) * M))));
  }

  return (
    <div className="chart">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={titulo} onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setHover(null)}>
        {ticksY.map((v) => (<g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--grid)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{v}</text></g>))}
        {ticksX.map((m) => <text key={m} x={X(m)} y={H - 12} textAnchor="middle" fontSize="12" fill="var(--muted)">{m === 0 ? "Inicio" : `Mes ${m}`}</text>)}
        <line x1={X(12)} x2={X(12)} y1={T} y2={H - B} stroke="var(--line)" strokeDasharray="3 4" />
        <polygon points={banda(sin)} fill="var(--s0)" opacity={0.14} />
        <polygon points={banda(con)} fill="var(--s1)" opacity={0.14} />
        <polyline points={linea(sin)} fill="none" stroke="var(--s0)" strokeWidth="2" strokeLinejoin="round" />
        <polyline points={linea(con)} fill="none" stroke="var(--s1)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx={X(M)} cy={Y(e0.p50)} r="4" fill="var(--s0)" stroke="var(--surface)" strokeWidth="2" />
        <circle cx={X(M)} cy={Y(e1.p50)} r="4" fill="var(--s1)" stroke="var(--surface)" strokeWidth="2" />
        <text x={X(M) + 10} y={y0 - 2} fontSize="12" fill="var(--muted)">Sin sistema</text>
        <text x={X(M) + 10} y={y0 + 13} fontSize="13" fontWeight="600" fill="var(--ink)">{fmt(e0.p50)}</text>
        <text x={X(M) + 10} y={y1 - 2} fontSize="12" fill="var(--muted)">Con Cuenca Viva</text>
        <text x={X(M) + 10} y={y1 + 13} fontSize="13" fontWeight="600" fill="var(--ink)">{fmt(e1.p50)}</text>
        {hover !== null && <line x1={X(hover)} x2={X(hover)} y1={T} y2={H - B} stroke="var(--muted)" opacity={0.5} />}
        <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" />
      </svg>
      {hover !== null && (
        <div className="tip" style={{ left: `min(calc(100% - 180px), ${(X(hover) / W) * 100}%)`, top: 8 }}>
          <b>{hover === 0 ? "Inicio" : `Mes ${hover}`}</b><br />
          <span style={{ color: "var(--muted)" }}>Sin sistema:</span> {fmt(sin[hover].p50)} ({fmt(sin[hover].p10)}–{fmt(sin[hover].p90)})<br />
          <span style={{ color: "var(--muted)" }}>Con Cuenca Viva:</span> {fmt(con[hover].p50)} ({fmt(con[hover].p10)}–{fmt(con[hover].p90)})
        </div>
      )}
    </div>
  );
}
