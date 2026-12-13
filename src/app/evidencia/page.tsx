"use client";

import { useEffect, useMemo, useState } from "react";
import { GraficoBandas } from "@/components/GraficoBandas";
import { PRESETS, SUPUESTOS, percentil, simular, type Params, type Resultado } from "@/lib/simulacion";
import { fmt } from "@/lib/catalogo";
import { Stat } from "@/components/ui";

export default function Evidencia() {
  const [P, setP] = useState<Params>(PRESETS.base);
  const [R, setR] = useState<Resultado | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setR(simular(P)), 80);
    return () => clearTimeout(t);
  }, [P]);

  const preset = useMemo(() => (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((k) => (Object.keys(P) as (keyof Params)[]).every((x) => PRESETS[k][x] === P[x])), [P]);
  const set = <K extends keyof Params>(k: K, v: Params[K]) => setP({ ...P, [k]: v });

  return (
    <>
      <div className="pagehead">
        <div className="t">
        <div className="crumb"><span className="tag">Analizar</span><span className="small">Simulación de 24 meses, 300 escenarios por lado</span></div>
        <h1>¿Cuánto ayuda Cuenca Viva?</h1>
        <p className="lede">El modelo simula mes a mes los puntos contaminantes de un tramo: aparecen, alguien los detecta o no, la entidad los corrige o no, y algunos reaparecen. Lo corre 300 veces sin el sistema y 300 con él, desde el mismo punto de partida.</p>
        </div>
      </div>
      <div className="grid">
      <div className="c8 stack">
      {!R ? <div className="skel" style={{ height: 420 }} /> : <Resultados R={R} />}
        <div className="card">
          <h2>Cómo leer esta evidencia</h2>
          <p className="lede">Es evidencia de modelo, no una medición. Muestra que, si los supuestos son razonables, el sistema reduce la contaminación porque los puntos se detectan antes, cada caso tiene un responsable que debe responder y la prevención hace que menos puntos vuelvan. Para convertirla en evidencia real, el piloto mide estos supuestos en sus primeros tres meses y se vuelve a correr el modelo con datos de campo.</p>
        </div>
      </div>
        <aside className="card c4" aria-labelledby="sup" style={{ alignSelf: "start", position: "sticky", top: 16 }}>
          <h2 id="sup">Supuestos</h2>
          <div className="seg" role="group" aria-label="Escenarios">
            <button type="button" aria-pressed={preset === "pes"} onClick={() => setP(PRESETS.pes)}>Pesimista</button>
            <button type="button" aria-pressed={preset === "base"} onClick={() => setP(PRESETS.base)}>Base</button>
            <button type="button" aria-pressed={preset === "opt"} onClick={() => setP(PRESETS.opt)}>Optimista</button>
          </div>
          <div className="ctrl">
            <label htmlFor="p-k"><span className="lab">Recorrido de verificación <output>cada {P.k} {P.k === 1 ? "mes" : "meses"}</output></span>
              <input id="p-k" type="range" min={1} max={6} step={1} value={P.k} onChange={(e) => set("k", Number(e.target.value))} /></label>
            <label htmlFor="p-ra"><span className="lab">Corrección mensual de descargas <output>{Math.round(P.ra * 100)} %</output></span>
              <input id="p-ra" type="range" min={0.04} max={0.4} step={0.02} value={P.ra} onChange={(e) => set("ra", Number(e.target.value))} /></label>
            <label htmlFor="p-prev"><span className="lab">Escombros que la prevención evita <output>{Math.round(P.prev * 100)} %</output></span>
              <input id="p-prev" type="range" min={0} max={0.8} step={0.05} value={P.prev} onChange={(e) => set("prev", Number(e.target.value))} /></label>
            <label htmlFor="p-rs"><span className="lab">Reaparición con sistema <output>{Math.round(P.rs * 100)} % al mes</output></span>
              <input id="p-rs" type="range" min={0.04} max={0.35} step={0.01} value={P.rs} onChange={(e) => set("rs", Number(e.target.value))} /></label>
            <label htmlFor="p-r0"><span className="lab">Reaparición sin sistema <output>{Math.round(P.r0 * 100)} % al mes</output></span>
              <input id="p-r0" type="range" min={0.1} max={0.6} step={0.01} value={P.r0} onChange={(e) => set("r0", Number(e.target.value))} /></label>
            <label className="check" htmlFor="p-bot"><input id="p-bot" type="checkbox" checked={P.bot} onChange={(e) => set("bot", e.target.checked)} /> Canal de WhatsApp</label>
            <label className="check" htmlFor="p-esc"><input id="p-esc" type="checkbox" checked={P.esc} onChange={(e) => set("esc", e.target.checked)} /> Derecho de petición si un caso se demora</label>
          </div>
          <details><summary>Todos los supuestos</summary>
            <div className="tbl"><table><tbody>{SUPUESTOS.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
          </details>
        </aside>
      </div>
    </>
  );
}

function Resultados({ R }: { R: Resultado }) {
  const s = R.series;
  const red = Math.round(percentil(R.reduccion12, 0.5) * 100);
  const redBaja = Math.round(percentil(R.reduccion12, 0.1) * 100);
  const gana = Math.round((R.reduccion12.filter((x) => x > 0).length / R.reduccion12.length) * 100);
  const t0 = s.total.sin[12].p50, t1 = s.total.con[12].p50;
  const nombres: Record<"agua" | "escombro" | "basura", string> = { agua: "Aguas negras", escombro: "Escombros", basura: "Otros desechos" };
  return (
    <>
      <div className="card">
        <p className="verdict">{red > 0
          ? `Con estos supuestos, al mes 12 hay en un escenario típico ${fmt(t1)} puntos contaminantes activos con Cuenca Viva, frente a ${fmt(t0)} sin ella: ${red} % menos. El sistema gana en el ${gana} % de los escenarios.`
          : "Con estos supuestos, Cuenca Viva no logra reducir los puntos activos al mes 12. Revisa qué supuesto cambió el resultado."}</p>
      </div>
      <div className="stats">
        <Stat acento valor={red} sufijo=" %" etiqueta="menos puntos activos al mes 12" detalle={`9 de cada 10 escenarios: al menos ${redBaja} %`} />
        <Stat valor={s.agua.con[12].p50} etiqueta={`descargas activas al mes 12, frente a ${fmt(s.agua.sin[12].p50)} sin sistema`} detalle="aguas negras" color="var(--s1)" />
        <Stat valor={R.tiempoCon} decimales={1} etiqueta={`meses hasta corregir un punto, frente a ${fmt(R.tiempoSin)}`} detalle="promedio" color="var(--ok)" />
        <Stat valor={percentil(R.area12, 0.5)} etiqueta="meses-punto de contaminación evitados en el primer año" detalle="suma mensual de la diferencia" color="var(--water)" />
      </div>
        <div className="card">
          <h2>Puntos contaminantes activos</h2>
          <p className="small">Línea: escenario típico (mediana). Franja: el 80 % central de los escenarios.</p>
          <div className="legend"><span><i className="sw" style={{ background: "var(--s0)" }} />Sin sistema</span><span><i className="sw" style={{ background: "var(--s1)" }} />Con Cuenca Viva</span></div>
          <GraficoBandas titulo="Puntos contaminantes activos por mes" sin={s.total.sin} con={s.total.con} />
        </div>
        <div className="card">
          <h2>Descargas de aguas negras activas</h2>
          <p className="small">La fuente que más contamina el agua y la más difícil de corregir sin inventario.</p>
          <div className="legend"><span><i className="sw" style={{ background: "var(--s0)" }} />Sin sistema</span><span><i className="sw" style={{ background: "var(--s1)" }} />Con Cuenca Viva</span></div>
          <GraficoBandas titulo="Descargas de aguas negras activas por mes" sin={s.agua.sin} con={s.agua.con} minTop={8} />
        </div>
      <div className="card">
        <h2>Resultado por tipo al mes 12</h2>
        <div className="tbl"><table>
          <thead><tr><th>Tipo</th><th className="num">Sin sistema</th><th className="num">Con Cuenca Viva</th><th className="num">Cambio</th></tr></thead>
          <tbody>{(["agua", "escombro", "basura"] as const).map((k) => {
            const a = s[k].sin[12].p50, b = s[k].con[12].p50, ch = a > 0 ? Math.round(((b - a) / a) * 100) : 0;
            return <tr key={k}><td>{nombres[k]}</td><td className="num">{fmt(a)}</td><td className="num">{fmt(b)}</td><td className="num">{ch > 0 ? "+" : ""}{ch} %</td></tr>;
          })}</tbody>
        </table></div>
      </div>
    </>
  );
}
