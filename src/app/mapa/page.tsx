"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { MapaCasos } from "@/components/MapaDinamico";
import { EstadoPill, Prioridad } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useCasos, haceCuanto } from "@/lib/datos";
import { ESTADO_COLOR, ORDEN_TIPOS, TIPOS_PROBLEMA, codigo } from "@/lib/catalogo";
import type { TipoProblema } from "@/lib/types";

type Vista = "abiertos" | "todos" | "verificados";

export default function MapaPage() {
  return <Gate><Contenido /></Gate>;
}

function Contenido() {
  const { cuerpo, tramos } = useApp();
  const { casos } = useCasos(cuerpo?.id);
  const [vista, setVista] = useState<Vista>("abiertos");
  const [tipo, setTipo] = useState<TipoProblema | "todos">("todos");
  const [sel, setSel] = useState<string | null>(null);

  const visibles = useMemo(() => casos.filter((c) =>
    (vista === "todos" || (vista === "abiertos" ? c.estado !== "verificado" : c.estado === "verificado")) &&
    (tipo === "todos" || c.tipo_problema === tipo),
  ).sort((a, b) => b.prioridad - a.prioridad), [casos, vista, tipo]);
  const tipos = ORDEN_TIPOS.filter((t) => casos.some((c) => c.tipo_problema === t));
  if (!cuerpo) return null;

  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><span className="tag">Mapa en vivo</span><span>{cuerpo.nombre}</span></div>
          <h1>Dónde está cada punto</h1>
        </div>
        <div className="seg" role="group" aria-label="Qué mostrar">
          {(["abiertos", "todos", "verificados"] as Vista[]).map((v) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}>{v === "abiertos" ? "Abiertos" : v === "todos" ? "Todos" : "Verificados"}</button>
          ))}
        </div>
      </div>
      <div className="chips" role="group" aria-label="Filtrar por tipo">
        <button className="chip" type="button" aria-pressed={tipo === "todos"} onClick={() => setTipo("todos")}>Todos los tipos</button>
        {tipos.map((t) => <button key={t} className="chip" type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}>{TIPOS_PROBLEMA[t].nombre}</button>)}
      </div>
      <div className="grid">
        <div className="c8"><MapaCasos cuerpo={cuerpo} casos={visibles} seleccion={sel} onSelect={setSel} clase="map tall" /></div>
        <div className="card flush c4">
          <div style={{ padding: "14px 14px 8px" }} className="row between"><b>{visibles.length} puntos</b><span className="small">ordenados por prioridad</span></div>
          <div className="maplist">
            {visibles.length === 0 && <div className="empty" style={{ margin: 14 }}>No hay puntos con este filtro.</div>}
            {visibles.map((c) => (
              <div key={c.id} style={{ background: sel === c.id ? "var(--water-soft)" : undefined }}>
                <button type="button" aria-pressed={sel === c.id} onClick={() => setSel(c.id)}>
                  <span className="dot" style={{ background: ESTADO_COLOR[c.estado] }} />
                  <span style={{ minWidth: 0 }}>
                    <span className="row" style={{ gap: 6 }}><span className="code">{codigo(c.numero)}</span><b style={{ fontSize: 14 }}>{TIPOS_PROBLEMA[c.tipo_problema].nombre}</b></span>
                    <span className="small" style={{ display: "block" }}>{tramos.find((t) => t.id === c.tramo_id)?.nombre ?? "Sin tramo"} · {haceCuanto(c.created_at)}</span>
                  </span>
                  <Prioridad p={c.prioridad} />
                </button>
                {sel === c.id && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "0 12px 12px 34px", borderBottom: "1px solid var(--line-2)" }}>
                    <p style={{ fontSize: 14, color: "var(--ink-2)" }}>{c.descripcion}</p>
                    <div className="row"><EstadoPill e={c.estado} /><Link href={`/casos/${c.id}`} className="btn small">Abrir el caso<Icon n="flecha" size={16} /></Link></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
