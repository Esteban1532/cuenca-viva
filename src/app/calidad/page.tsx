"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { GraficoCuerpo } from "@/components/GraficoCuerpo";
import { SerieTemporal, type SerieTiempo } from "@/components/Graficos";
import { MapaElegir } from "@/components/MapaDinamico";
import { Icon } from "@/components/Icon";
import { supabase } from "@/lib/supabase";
import { useMediciones, fechaCorta, haceCuanto } from "@/lib/datos";
import { estaciones } from "@/lib/analitica";
import { ANALISIS, OBSERVACIONES, evaluar, siguientePaso } from "@/lib/reglas";
import { CUERPOS, ORDEN_CUERPOS, ORDEN_TIPOS, TIPOS_PROBLEMA, codigo } from "@/lib/catalogo";
import type { Caso, Hallazgo, Medicion, TipoCuerpo, TipoProblema } from "@/lib/types";

type Pestana = "monitoreo" | "registrar" | "historial" | "guia";

export default function Calidad() {
  const [tab, setTab] = useState<Pestana>("monitoreo");
  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><span className="tag">Medir</span></div>
          <h1>Calidad del agua</h1>
          <p className="lede">Los sensores dan la alarma; los kits de campo y el laboratorio confirman qué contaminante hay. Cada hallazgo grave se convierte en un caso con responsable.</p>
        </div>
        <div className="seg" role="tablist" aria-label="Secciones">
          {([["monitoreo", "Monitoreo"], ["registrar", "Registrar medición"], ["historial", "Kits y laboratorio"], ["guia", "Guía técnica"]] as [Pestana, string][]).map(([k, t]) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>
          ))}
        </div>
      </div>
      {tab === "guia" ? <Guia /> : <Gate>{tab === "monitoreo" ? <Monitoreo /> : tab === "registrar" ? <Registrar /> : <Historial />}</Gate>}
    </>
  );
}

const COLORES = ["var(--s1)", "var(--s0)", "var(--water)", "var(--ochre)"];

function Monitoreo() {
  const { cuerpo } = useApp();
  const [dias, setDias] = useState(7);
  const { mediciones, cargando } = useMediciones(cuerpo?.id, { origen: "sensor", dias: 14, limite: 1000 });
  const est = useMemo(() => {
    const ultima = mediciones.reduce((mx, m) => Math.max(mx, new Date(m.created_at).getTime()), 0);
    const desde = (ultima || Date.now()) - dias * 86400000;
    return estaciones(mediciones.filter((m) => new Date(m.created_at).getTime() >= desde));
  }, [mediciones, dias]);
  const serie = (campo: keyof Pick<Medicion, "cond" | "turb" | "od">): SerieTiempo[] =>
    est.map((s, i) => ({ nombre: s.punto, color: COLORES[i % COLORES.length], puntos: s.serie.filter((m) => m[campo] !== null).map((m) => ({ t: new Date(m.created_at).getTime(), v: Number(m[campo]) })) }));
  const alertas = est.flatMap((s) => s.serie.filter((m) => m.hallazgos.some((h) => h.nivel === "alerta")).map((m) => ({ m, punto: s.punto }))).sort((a, b) => b.m.created_at.localeCompare(a.m.created_at));

  if (!cargando && est.length === 0) {
    return (
      <div className="card">
        <h2>Este cuerpo de agua todavía no tiene estaciones con sensores</h2>
        <p className="lede">Cuando una estación envíe lecturas, aquí aparecerán sus series de conductividad, turbidez y oxígeno. Mientras tanto se pueden registrar mediciones con kits de campo.</p>
      </div>
    );
  }

  return (
    <div className="grid">
      <div className="c12 row between">
        <div className="row">{est.map((s) => {
          const alerta = s.ultima.hallazgos.some((h) => h.nivel === "alerta");
          return <span key={s.punto} className="row small" style={{ gap: 6 }}><span className={`live${alerta ? "" : " ok"}`} />{s.punto}: {alerta ? "alerta" : "normal"} ({haceCuanto(s.ultima.created_at)})</span>;
        })}</div>
        <div className="seg" role="group" aria-label="Periodo">
          {[2, 7, 14].map((d) => <button key={d} type="button" aria-pressed={dias === d} onClick={() => setDias(d)}>{d} días</button>)}
        </div>
      </div>

      <div className="card c12">
        <div className="card-h"><h2>Conductividad (µS/cm)</h2><span className="small">Si la estación de abajo dobla a la de arriba sin lluvia, hay un vertimiento entre las dos</span></div>
        <div className="legend">{est.map((s, i) => <span key={s.punto}><i className="sw" style={{ background: COLORES[i % COLORES.length] }} />{s.punto}</span>)}</div>
        <SerieTemporal series={serie("cond")} unidad="µS/cm" alto={250} />
      </div>
      <div className="card c6">
        <div className="card-h"><h2>Oxígeno disuelto (mg/L)</h2></div>
        <SerieTemporal series={serie("od")} unidad="mg/L" umbral={{ v: 4, texto: "mínimo para la vida acuática" }} />
      </div>
      <div className="card c6">
        <div className="card-h"><h2>Turbidez (NTU)</h2><span className="small">Los picos en ambas estaciones a la vez suelen ser lluvia</span></div>
        <SerieTemporal series={serie("turb")} unidad="NTU" />
      </div>
      <div className="card c12">
        <div className="card-h"><h2>Alertas del periodo</h2><span className="small">{alertas.length} lecturas con alerta</span></div>
        {alertas.length === 0 ? <div className="empty">Sin alertas en este periodo.</div> : (
          <div className="tbl"><table>
            <thead><tr><th>Cuándo</th><th>Estación</th><th>Hallazgo</th></tr></thead>
            <tbody>{alertas.slice(0, 12).map(({ m, punto }) => <tr key={m.id}><td>{fechaCorta(m.created_at)}</td><td>{punto}</td><td>{m.hallazgos.map((h) => h.texto).join(". ")}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

function num(s: string): number | null { const v = parseFloat(s.replace(",", ".")); return isNaN(v) ? null : v; }

function Registrar() {
  const { cuerpo, session } = useApp();
  const [f, setF] = useState({ punto: "", origen: "kit", ph: "", od: "", cond: "", condRef: "", turb: "", turbRef: "", amonio: "", dtemp: "", analisis: "", resultado: "" });
  const [lluvia, setLluvia] = useState(false);
  const [obs, setObs] = useState<string[]>([]);
  const [punto, setPunto] = useState<[number, number] | null>(null);
  const [res, setRes] = useState<{ hallazgos: Hallazgo[]; casos: Caso[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  if (!cuerpo) return null;
  if (!session) return <div className="card"><h2>Necesitas una cuenta</h2><p><Link href="/ingresar">Ingresa</Link> para registrar mediciones.</p></div>;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!cuerpo) return;
    setEnviando(true); setErr(null); setRes(null);
    const datos = { cuerpo: cuerpo.tipo, lluvia, ph: num(f.ph), od: num(f.od), cond: num(f.cond), condRef: num(f.condRef), turb: num(f.turb), turbRef: num(f.turbRef), amonio: num(f.amonio), dtemp: num(f.dtemp), observaciones: obs, analisis: f.analisis, resultado: f.resultado };
    const hallazgos = evaluar(datos);
    const sb = supabase();
    const ins = await sb.from("mediciones").insert({
      cuerpo_id: cuerpo.id, punto: f.punto.trim() || "Sin nombre", lat: punto?.[0] ?? null, lng: punto?.[1] ?? null, origen: f.origen,
      ph: datos.ph, od: datos.od, cond: datos.cond, cond_ref: datos.condRef, turb: datos.turb, turb_ref: datos.turbRef, amonio: datos.amonio, dtemp: datos.dtemp,
      lluvia, observaciones: obs, analisis: f.analisis || null, resultado: f.resultado || null, hallazgos,
    });
    if (ins.error) { setErr(`No se pudo guardar la medición: ${ins.error.message}`); setEnviando(false); return; }
    const tipos = [...new Set(hallazgos.filter((h) => h.nivel !== "seguimiento").map((h) => h.tipo))] as TipoProblema[];
    const creados: Caso[] = [];
    for (const t of tipos) {
      const texto = hallazgos.filter((h) => h.tipo === t).map((h) => h.texto).join(". ");
      const r = await sb.from("casos").insert({
        cuerpo_id: cuerpo.id, tipo_problema: t, descripcion: `Medición en ${f.punto.trim() || "punto sin nombre"} (${f.origen}): ${texto}.`,
        lat: punto?.[0] ?? null, lng: punto?.[1] ?? null, distancia: 3, recurrencia: 1, lluvia, origen: "medicion",
      }).select().single();
      if (!r.error && r.data) creados.push(r.data as Caso);
    }
    setRes({ hallazgos, casos: creados });
    setEnviando(false);
  }

  return (
    <div className="grid">
      <div className="card c7">
        <h2>Nueva medición</h2>
        <form className="form" onSubmit={enviar}>
          <label htmlFor="q-pt">Punto<input id="q-pt" type="text" value={f.punto} onChange={set("punto")} placeholder="Ej.: plazoleta El Triunfo" required /></label>
          <label htmlFor="q-org">Origen del dato
            <select id="q-org" value={f.origen} onChange={set("origen")}><option value="kit">Kit de campo</option><option value="sensor">Sensor</option><option value="laboratorio">Laboratorio</option></select>
          </label>
          <label htmlFor="q-ph">pH<input id="q-ph" type="text" inputMode="decimal" value={f.ph} onChange={set("ph")} /></label>
          <label htmlFor="q-od">Oxígeno disuelto (mg/L)<input id="q-od" type="text" inputMode="decimal" value={f.od} onChange={set("od")} /></label>
          <label htmlFor="q-cond">Conductividad (µS/cm)<input id="q-cond" type="text" inputMode="decimal" value={f.cond} onChange={set("cond")} /></label>
          <label htmlFor="q-condr">Conductividad de referencia<input id="q-condr" type="text" inputMode="decimal" value={f.condRef} onChange={set("condRef")} placeholder="Aguas arriba o habitual" /></label>
          <label htmlFor="q-turb">Turbidez (NTU)<input id="q-turb" type="text" inputMode="decimal" value={f.turb} onChange={set("turb")} /></label>
          <label htmlFor="q-turbr">Turbidez de referencia<input id="q-turbr" type="text" inputMode="decimal" value={f.turbRef} onChange={set("turbRef")} /></label>
          <label htmlFor="q-nh4">Amonio (mg/L)<input id="q-nh4" type="text" inputMode="decimal" value={f.amonio} onChange={set("amonio")} /></label>
          <label htmlFor="q-dt">Diferencia de temperatura (°C)<input id="q-dt" type="text" inputMode="decimal" value={f.dtemp} onChange={set("dtemp")} /></label>
          <label className="check full" htmlFor="q-rain"><input id="q-rain" type="checkbox" checked={lluvia} onChange={(e) => setLluvia(e.target.checked)} /> Llovió en las últimas 24 horas</label>
          <fieldset className="full">
            <legend>Lo que se observa</legend>
            {OBSERVACIONES.map((o) => (
              <label key={o.k} className="check" htmlFor={`o-${o.k}`}>
                <input id={`o-${o.k}`} type="checkbox" checked={obs.includes(o.k)} onChange={(e) => setObs(e.target.checked ? [...obs, o.k] : obs.filter((x) => x !== o.k))} /> {o.nombre}
              </label>
            ))}
          </fieldset>
          <label htmlFor="q-lab">Análisis de laboratorio
            <select id="q-lab" value={f.analisis} onChange={set("analisis")}>{ANALISIS.map((a) => <option key={a.k} value={a.k}>{a.nombre}</option>)}</select>
          </label>
          <label htmlFor="q-labv">Resultado<input id="q-labv" type="text" value={f.resultado} onChange={set("resultado")} placeholder="Valor, o “detectado”" /></label>
          <div className="full field">Ubicación (opcional)
            <MapaElegir centro={[cuerpo.lat, cuerpo.lng]} zoom={cuerpo.zoom} punto={punto} onPick={(lat, lng) => setPunto([lat, lng])} />
          </div>
          <div className="full row"><button className="btn primary" type="submit" disabled={enviando}>{enviando ? "Evaluando…" : "Evaluar y guardar"}</button></div>
        </form>
        {err && <p className="msg-err">{err}</p>}
      </div>
      <div className="c5 stack">
        <div className="card" aria-live="polite">
          <h2>Qué detecta el sistema</h2>
          {!res ? <p className="small">Los hallazgos aparecen aquí al guardar. Las alertas y avisos crean casos automáticamente.</p> : res.hallazgos.length === 0 ? (
            <p className="msg-ok"><Icon n="check" />Todo dentro de lo esperado. El dato queda como referencia.</p>
          ) : (
            <>
              <ul className="feed">{res.hallazgos.map((h, i) => <li key={i}><span className="dot" style={{ background: h.nivel === "alerta" ? "var(--crit)" : h.nivel === "atencion" ? "var(--warn)" : "var(--ok)" }} /><div><span className={`pill p-${h.nivel}`}>{h.nivel === "alerta" ? "Alerta" : h.nivel === "atencion" ? "Atención" : "Seguimiento"}</span> {h.texto}</div></li>)}</ul>
              {res.casos.length > 0 && <><h3>Casos creados</h3><ul className="feed">{res.casos.map((c) => <li key={c.id}><span className="dot" style={{ background: "var(--water)" }} /><div><Link href={`/casos/${c.id}`} className="code">{codigo(c.numero)}</Link> {TIPOS_PROBLEMA[c.tipo_problema].nombre}</div></li>)}</ul></>}
              <p className="msg-info">{siguientePaso(cuerpo.tipo)}</p>
            </>
          )}
        </div>
        <div className="card">
          <h3>Referencias que usa</h3>
          <p className="small">Oxígeno mínimo de 4 mg/L (criterio que recoge el DANE). pH de 6 a 9, grasas y aceites hasta 20 mg/L, DQO hasta 200 mg/L y aumento de temperatura hasta 5 °C (Resolución 631 de 2015, para vertimientos). Los multiplicadores frente a la referencia del sitio son umbrales del piloto.</p>
        </div>
      </div>
    </div>
  );
}

function Historial() {
  const { cuerpo } = useApp();
  const { mediciones, cargando } = useMediciones(cuerpo?.id, { dias: 365, limite: 300 });
  const otras = mediciones.filter((m) => m.origen !== "sensor");
  if (cargando) return null;
  if (otras.length === 0) return <div className="empty">Todavía no hay mediciones de kits ni de laboratorio.</div>;
  return (
    <div className="card flush">
      <div className="tbl"><table>
        <thead><tr><th>Cuándo</th><th>Punto</th><th>Origen</th><th className="num">pH</th><th className="num">OD</th><th className="num">Cond.</th><th className="num">Amonio</th><th>Hallazgos</th></tr></thead>
        <tbody>{otras.map((m) => (
          <tr key={m.id}>
            <td>{fechaCorta(m.created_at)}</td><td>{m.punto}</td><td>{m.origen === "kit" ? "Kit de campo" : "Laboratorio"}</td>
            <td className="num">{m.ph ?? "—"}</td><td className="num">{m.od ?? "—"}</td><td className="num">{m.cond ?? "—"}</td><td className="num">{m.amonio ?? "—"}</td>
            <td>{m.hallazgos.length === 0 ? <span className="pill p-ok">Sin hallazgos</span> : <div className="stack" style={{ gap: 4 }}>{m.hallazgos.map((h, i) => <span key={i} className="small" style={{ color: "var(--ink-2)" }}><span className={`pill p-${h.nivel}`}>{h.nivel === "alerta" ? "Alerta" : h.nivel === "atencion" ? "Atención" : "Seguimiento"}</span> {h.texto}</span>)}</div>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}

function Guia() {
  const [modo, setModo] = useState<TipoCuerpo>("rio");
  const m = CUERPOS[modo];
  return (
    <div className="grid">
      <div className="card c12">
        <div className="card-h"><h2>El contaminante no se comporta igual en todas partes</h2></div>
        <div className="seg" role="group" aria-label="Tipo de cuerpo de agua">
          {ORDEN_CUERPOS.map((k) => <button key={k} type="button" aria-pressed={modo === k} onClick={() => setModo(k)}>{CUERPOS[k].nombre}</button>)}
        </div>
        <div className="grid">
          <div className="c5 stack" style={{ gap: 12 }}>
            <p>{m.porque}</p>
            <dl style={{ display: "grid", gridTemplateColumns: "max-content minmax(0,1fr)", gap: "6px 14px", margin: 0 }}>{m.diseno.map(([a, b]) => <Fragment key={a}><dt className="small">{a}</dt><dd style={{ margin: 0 }}>{b}</dd></Fragment>)}</dl>
          </div>
          <div className="c7"><GraficoCuerpo tipo={modo} /></div>
        </div>
      </div>
      <div className="card flush c12">
        <div style={{ padding: "16px 16px 4px" }}><h2>Tipos de contaminación que reconoce la plataforma</h2></div>
        <div className="tbl"><table>
          <thead><tr><th>Tipo</th><th>Señal en campo</th><th>Cómo se confirma</th></tr></thead>
          <tbody>{ORDEN_TIPOS.map((t) => <tr key={t}><td><b>{TIPOS_PROBLEMA[t].nombre}</b></td><td>{TIPOS_PROBLEMA[t].senal}</td><td>{TIPOS_PROBLEMA[t].confirma}</td></tr>)}</tbody>
        </table></div>
      </div>
      <div className="card c6">
        <h2>Tres niveles de medición</h2>
        <div className="tbl"><table>
          <thead><tr><th>Nivel</th><th>Qué hace</th><th>Frecuencia</th></tr></thead>
          <tbody>
            <tr><td><b>Sensores</b></td><td>Dan la alarma: pH, conductividad, turbidez, temperatura, oxígeno y nivel</td><td>1 a 5 min en corriente; cada hora en agua quieta</td></tr>
            <tr><td><b>Kits de campo</b></td><td>Confirman en el sitio: amonio, nitratos, fosfatos, coliformes, detergentes</td><td>Mensual y después de cada alarma</td></tr>
            <tr><td><b>Laboratorio</b></td><td>Identifica emergentes, metales, hidrocarburos, grasas y aceites, DQO</td><td>Semestral o ante un hallazgo grave</td></tr>
          </tbody>
        </table></div>
      </div>
      <div className="card c6">
        <h2>Sensores de bajo costo</h2>
        <div className="tbl"><table>
          <thead><tr><th>Sensor</th><th className="num">Precio aprox.</th><th>Revela</th></tr></thead>
          <tbody>
            <tr><td>Temperatura</td><td className="num">USD 7,50</td><td>Vertimientos calientes</td></tr>
            <tr><td>Turbidez</td><td className="num">USD 9,90</td><td>Sedimentos y descargas</td></tr>
            <tr><td>Sólidos disueltos</td><td className="num">USD 11,80</td><td>Aguas negras, sales</td></tr>
            <tr><td>pH</td><td className="num">USD 99</td><td>Químicos ácidos o alcalinos</td></tr>
            <tr><td>Oxígeno disuelto</td><td className="num">USD 169</td><td>Exceso de materia orgánica</td></tr>
          </tbody>
        </table></div>
        <p className="small">Precios reportados por Lal y otros (2024). Requieren calibración con muestras del mismo cuerpo de agua, limpieza mensual y confirmación de laboratorio.</p>
      </div>
    </div>
  );
}
