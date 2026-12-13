"use client";

import { useEffect, useState } from "react";
import { ESTADOS, ESTADO_NOMBRE } from "@/lib/catalogo";
import type { Estado } from "@/lib/types";

/** Número que sube suavemente al aparecer (se desactiva con movimiento reducido). */
export function Contador({ valor, decimales = 0 }: { valor: number; decimales?: number }) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(valor); return; }
    let raf = 0; const t0 = performance.now(); const dur = 650;
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / dur); setV(valor * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return <>{v.toLocaleString("es-CO", { maximumFractionDigits: decimales, minimumFractionDigits: decimales })}</>;
}

export function Stat({ valor, etiqueta, detalle, tendencia, color, acento, sufijo, decimales = 0 }: {
  valor: number; etiqueta: string; detalle?: string; tendencia?: "up" | "down"; color?: string; acento?: boolean; sufijo?: string; decimales?: number;
}) {
  return (
    <div className={`stat fade-in${acento ? " accent" : ""}`}>
      {color && <span className="bar" style={{ background: color }} />}
      <span className="v"><Contador valor={valor} decimales={decimales} />{sufijo}</span>
      <span className="l">{etiqueta}</span>
      {detalle && <span className={`d${tendencia ? " " + tendencia : ""}`}>{tendencia === "up" ? "▲" : tendencia === "down" ? "▼" : ""} {detalle}</span>}
    </div>
  );
}

export function EstadoPill({ e }: { e: Estado }) {
  return <span className={`pill p-${e}`}>{ESTADO_NOMBRE[e]}</span>;
}

export function Prioridad({ p }: { p: number }) {
  const nivel = p >= 12 ? "alta" : p >= 6 ? "media" : "baja";
  return <span className={`prio ${nivel}`} title={`Prioridad ${p} de 27`}>P{p}</span>;
}

export function Pasos({ actual }: { actual: Estado }) {
  const i = ESTADOS.findIndex((x) => x.k === actual);
  return (
    <div className="stepper" role="list" aria-label="Avance del caso">
      {ESTADOS.map((s, j) => (
        <div key={s.k} role="listitem" className={`s${j < i ? " done" : j === i ? (actual === "verificado" ? " done" : " now") : ""}`} aria-current={j === i ? "step" : undefined}>
          <span className="n">{j < i || (j === i && actual === "verificado") ? "✓" : j + 1}</span>
          {s.nombre}
        </div>
      ))}
    </div>
  );
}

export function Barras({ filas }: { filas: { nombre: string; partes: { v: number; color: string }[] }[] }) {
  const max = Math.max(1, ...filas.map((f) => f.partes.reduce((a, b) => a + b.v, 0)));
  return (
    <div>
      {filas.map((f) => {
        const total = f.partes.reduce((a, b) => a + b.v, 0);
        return (
          <div className="hbar" key={f.nombre}>
            <span>{f.nombre}</span>
            <span className="track" aria-hidden="true">{f.partes.map((p, i) => p.v > 0 && <span key={i} style={{ width: `${(p.v / max) * 100}%`, background: p.color, marginLeft: i > 0 ? 2 : 0 }} />)}</span>
            <span className="n">{total}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Esqueleto({ alto = 120 }: { alto?: number }) {
  return <div className="skel" style={{ height: alto }} aria-hidden="true" />;
}
