"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { MapaCasos } from "@/components/MapaDinamico";
import { BarrasMensuales, Mini, PerfilRio } from "@/components/Graficos";
import { Barras, EstadoPill, Stat } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useCasos, useEventos, useMediciones, haceCuanto } from "@/lib/datos";
import { desempenoEntidades, estaciones, porTipo, porTramo, serieMensual, variacionMensual } from "@/lib/analitica";
import { CUERPOS, ESTADO_COLOR, ESTADO_NOMBRE, TIPOS_PROBLEMA, codigo, fmt, fueraDePlazo } from "@/lib/catalogo";

export default function Inicio() {
  return <Gate><Panel /></Gate>;
}

function Panel() {
  const router = useRouter();
  const { cuerpo, tramos, entidades } = useApp();
  const { casos, cargando } = useCasos(cuerpo?.id);
  const eventos = useEventos(cuerpo?.id);
  const { mediciones } = useMediciones(cuerpo?.id, { origen: "sensor", dias: 3, limite: 400 });
  const [sel, setSel] = useState<string | null>(null);

  const d = useMemo(() => {
    const abiertos = casos.filter((c) => c.estado !== "verificado");
    const negras = casos.filter((c) => c.tipo_problema === "aguas_negras");
    return {
      abiertos,
      verificados: casos.length - abiertos.length,
      negrasAbiertas: negras.filter((c) => c.estado !== "cerrado" && c.estado !== "verificado").length,
      negrasCorregidas: negras.filter((c) => c.estado === "cerrado" || c.estado === "verificado").length,
      tarde: casos.filter(fueraDePlazo),
      var: variacionMensual(casos),
      mensual: serieMensual(casos, eventos),
      tipos: porTipo(casos),
      tramos: porTramo(casos, tramos),
      entidades: desempenoEntidades(casos, eventos, entidades, fueraDePlazo),
      estaciones: estaciones(mediciones),
      demo: casos.some((c) => c.demo),
    };
  }, [casos, eventos, tramos, entidades, mediciones]);

  if (!cuerpo) return null;
  const casoSel = casos.find((c) => c.id === sel);
  const tasa = casos.length ? Math.round((d.verificados / casos.length) * 100) : 0;
  const delta = d.var.esteMes - d.var.anterior;

  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><span className="tag">{CUERPOS[cuerpo.tipo].nombre}</span>{cuerpo.ubicacion && <span>{cuerpo.ubicacion}</span>}</div>
          <h1>{cuerpo.nombre}</h1>
          <p className="lede">{d.abiertos.length === 0 && !cargando
            ? "No hay puntos contaminantes abiertos. Cada nuevo reporte aparecerá aquí con su responsable."
            : `${d.abiertos.length} puntos contaminantes siguen abiertos y ${d.tarde.length} pasaron su plazo de respuesta. ${tasa} % de todo lo reportado ya se verificó limpio en campo.`}</p>
        </div>
        <div className="row">
          {d.demo && <span className="tagdemo" title="Incluye datos de demostración">incluye datos de demostración</span>}
          <Link className="btn" href="/mapa"><Icon n="mapa" size={18} />Ver mapa</Link>
          <Link className="btn primary" href="/reportar"><Icon n="reportar" size={18} />Reportar un punto</Link>
        </div>
      </div>

      <div className="grid">
        <div className="card flush c8" style={{ minHeight: 420 }}>
          <MapaCasos cuerpo={cuerpo} casos={casos} seleccion={sel} onSelect={setSel} clase="map hero" />
        </div>
        <div className="c4 stack">
          <div className="stats">
            <Stat valor={d.abiertos.length} etiqueta="casos abiertos" color="var(--crit)"
              detalle={delta === 0 ? "igual que el mes pasado" : `${Math.abs(delta)} ${delta > 0 ? "más" : "menos"} que el mes pasado`} tendencia={delta > 0 ? "up" : delta < 0 ? "down" : undefined} />
            <Stat valor={d.verificados} etiqueta="verificados limpios" color="var(--ok)" detalle={`${tasa} % del total`} />
            <Stat valor={d.negrasCorregidas} etiqueta="descargas de aguas negras corregidas" color="var(--water)" detalle={`${d.negrasAbiertas} siguen activas`} />
            <Stat valor={d.tarde.length} etiqueta="fuera de plazo" color="var(--warn)" detalle={d.tarde.length ? "listos para derecho de petición" : "todas las entidades al día"} />
          </div>
          <div className="card" style={{ flex: 1 }}>
            {casoSel ? (
              <>
                <div className="card-h"><span className="code">{codigo(casoSel.numero)}</span><EstadoPill e={casoSel.estado} /></div>
                <h3>{TIPOS_PROBLEMA[casoSel.tipo_problema].nombre}</h3>
                <p className="small" style={{ color: "var(--ink-2)" }}>{casoSel.descripcion}</p>
                <Link className="btn small" href={`/casos/${casoSel.id}`}>Abrir el caso<Icon n="flecha" size={16} /></Link>
              </>
            ) : (
              <>
                <h3>Toca un punto del mapa</h3>
                <p className="small">Rojo: entregado y esperando a la entidad. Ámbar: en ejecución o cerrado sin verificar. Verde: verificado limpio en campo.</p>
              </>
            )}
          </div>
        </div>

        <div className="card c12">
          <div className="card-h"><h2>Recorrido de la quebrada</h2><span className="small">Casos abiertos por tramo, del nacimiento a la desembocadura</span></div>
          <PerfilRio tramos={d.tramos} alSeleccionar={(id) => router.push(`/casos?tramo=${id}`)} />
        </div>

        <div className="card c7">
          <div className="card-h"><h2>Reportes y soluciones por mes</h2>
            <div className="legend"><span><i className="sw" style={{ background: "var(--s0)" }} />Nuevos</span><span><i className="sw" style={{ background: "var(--s1)" }} />Resueltos por la entidad</span></div>
          </div>
          <BarrasMensuales datos={d.mensual} />
        </div>

        <div className="card c5">
          <div className="card-h"><h2>Qué contamina hoy</h2><Link href="/casos">Ver casos</Link></div>
          {d.tipos.length === 0 ? <div className="empty">Sin casos abiertos.</div> : (
            <Barras filas={d.tipos.slice(0, 7).map((t) => ({ nombre: TIPOS_PROBLEMA[t.tipo].nombre, partes: [{ v: t.abiertos, color: "var(--crit)" }, { v: t.enCurso, color: "var(--warn)" }] }))} />
          )}
          <div className="legend"><span><i style={{ background: "var(--crit)" }} />Esperando a la entidad</span><span><i style={{ background: "var(--warn)" }} />En ejecución o por verificar</span></div>
        </div>

        <div className="card c7">
          <div className="card-h"><h2>Respuesta de las entidades</h2><span className="small">Días promedio desde el reporte hasta el cierre</span></div>
          {d.entidades.length === 0 ? <div className="empty">Todavía no hay casos asignados.</div> : (
            <div className="tbl"><table>
              <thead><tr><th>Entidad</th><th className="num">Casos</th><th className="num">Abiertos</th><th className="num">Fuera de plazo</th><th className="num">Días al cierre</th></tr></thead>
              <tbody>{d.entidades.map((e) => (
                <tr key={e.entidad.id}>
                  <td>{e.entidad.nombre}</td>
                  <td className="num">{e.asignados}</td>
                  <td className="num">{e.abiertos}</td>
                  <td className="num" style={{ color: e.tarde ? "var(--crit)" : undefined, fontWeight: e.tarde ? 700 : undefined }}>{e.tarde}</td>
                  <td className="num">{e.diasCierre === null ? "—" : fmt(e.diasCierre, 0)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>

        <div className="card c5">
          <div className="card-h"><h2>Actividad reciente</h2></div>
          {eventos.length === 0 ? <div className="empty">Todavía no hay actividad.</div> : (
            <ul className="feed">
              {eventos.slice(0, 7).map((e) => (
                <li key={e.id}>
                  <span className="dot" style={{ background: ESTADO_COLOR[e.estado] }} />
                  <div>
                    {e.casos ? <Link href={`/casos/${e.caso_id}`} className="code">{codigo(e.casos.numero)}</Link> : "Caso"}{" "}
                    {e.casos ? TIPOS_PROBLEMA[e.casos.tipo_problema].nombre.toLowerCase() : ""} pasó a <b>{ESTADO_NOMBRE[e.estado].toLowerCase()}</b>
                    <time>{haceCuanto(e.created_at)}{e.nota ? ` · ${e.nota}` : ""}</time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {d.estaciones.length > 0 && (
          <div className="card c12">
            <div className="card-h"><h2>Estaciones de monitoreo</h2><Link href="/calidad">Ver series completas</Link></div>
            <div className="grid">
              {d.estaciones.map((s) => {
                const u = s.ultima;
                const alerta = u.hallazgos.some((h) => h.nivel === "alerta");
                return (
                  <div key={s.punto} className="station c6">
                    <div className="row between"><b>{s.punto}</b><span className="row small"><span className={`live${alerta ? "" : " ok"}`} />{alerta ? "Alerta" : "Normal"} · {haceCuanto(u.created_at)}</span></div>
                    <div className="vals">
                      <div><b>{u.cond !== null ? fmt(u.cond, 0) : "—"}</b><span>conductividad µS/cm</span></div>
                      <div><b>{u.turb !== null ? fmt(u.turb, 0) : "—"}</b><span>turbidez NTU</span></div>
                      <div><b>{u.od !== null ? fmt(u.od) : "—"}</b><span>oxígeno mg/L</span></div>
                    </div>
                    <Mini valores={s.serie.slice(-48).map((m) => m.cond ?? 0)} color={alerta ? "var(--crit)" : "var(--water)"} />
                    <span className="small">Conductividad, últimas 48 horas · {s.alertas24h} alertas en 24 h</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
