"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { EstadoPill, Prioridad } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useCasos, haceCuanto } from "@/lib/datos";
import { supabase } from "@/lib/supabase";
import { ESTADOS, ESTADO_NOMBRE, ORDEN_TIPOS, TIPOS_PROBLEMA, codigo, diasDesde, fueraDePlazo, siguienteEstado } from "@/lib/catalogo";
import type { Caso, Estado, TipoProblema } from "@/lib/types";

export default function Casos() {
  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><span className="tag">Actuar</span></div>
          <h1>Casos</h1>
          <p className="lede">Cada punto contaminante tiene un responsable y un plazo. Un caso solo se da por resuelto cuando un recorrido confirma en campo que el punto quedó limpio.</p>
        </div>
        <Link className="btn primary" href="/reportar"><Icon n="reportar" size={18} />Reportar un punto</Link>
      </div>
      <Gate><Suspense fallback={null}><Gestion /></Suspense></Gate>
    </>
  );
}

function Gestion() {
  const params = useSearchParams();
  const router = useRouter();
  const { cuerpo, tramos, entidades, puedeGestionar, session } = useApp();
  const { casos, recargar, error } = useCasos(cuerpo?.id);
  const [vista, setVista] = useState<"lista" | "tablero">("lista");
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState<TipoProblema | "">("");
  const [estado, setEstado] = useState<Estado | "abiertos" | "">("abiertos");
  const [tramo, setTramo] = useState(params?.get("tramo") ?? "");
  const [entidad, setEntidad] = useState("");
  const [tarde, setTarde] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    return casos.filter((c) =>
      (!t || c.descripcion.toLowerCase().includes(t) || codigo(c.numero).toLowerCase().includes(t)) &&
      (!tipo || c.tipo_problema === tipo) &&
      (estado === "" || (estado === "abiertos" ? c.estado !== "verificado" : c.estado === estado)) &&
      (!tramo || c.tramo_id === tramo) &&
      (!entidad || c.entidad_id === entidad) &&
      (!tarde || fueraDePlazo(c)),
    ).sort((a, b) => b.prioridad - a.prioridad || b.created_at.localeCompare(a.created_at));
  }, [casos, q, tipo, estado, tramo, entidad, tarde]);

  async function avanzar(c: Caso) {
    const sig = siguienteEstado(c.estado);
    if (!sig) return;
    const { error: e } = await supabase().from("casos").update({ estado: sig }).eq("id", c.id);
    setMsg(e ? `No se pudo actualizar: ${e.message}` : `${codigo(c.numero)} pasó a ${ESTADO_NOMBRE[sig].toLowerCase()}.`);
    recargar();
  }

  const limpiar = () => { setQ(""); setTipo(""); setEstado("abiertos"); setTramo(""); setEntidad(""); setTarde(false); };
  const nombreTramo = (id: string | null) => tramos.find((t) => t.id === id)?.nombre ?? "Sin tramo";
  const nombreEnt = (id: string | null) => entidades.find((e) => e.id === id)?.nombre ?? "Sin responsable";

  return (
    <>
      <div className="card" style={{ gap: 12 }}>
        <div className="row between">
          <div className="row" style={{ flex: 1, minWidth: 220 }}>
            <span style={{ position: "relative", flex: 1, maxWidth: 380 }}>
              <input type="search" aria-label="Buscar casos" placeholder="Buscar por código o descripción" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 36 }} />
              <span style={{ position: "absolute", left: 11, top: 12, color: "var(--muted)" }}><Icon n="buscar" size={18} /></span>
            </span>
          </div>
          <div className="seg" role="group" aria-label="Vista">
            <button type="button" aria-pressed={vista === "lista"} onClick={() => setVista("lista")}><span className="row" style={{ gap: 6 }}><Icon n="lista" size={16} />Lista</span></button>
            <button type="button" aria-pressed={vista === "tablero"} onClick={() => setVista("tablero")}><span className="row" style={{ gap: 6 }}><Icon n="tablero" size={16} />Tablero</span></button>
          </div>
        </div>
        <div className="row">
          <select aria-label="Estado" value={estado} onChange={(e) => setEstado(e.target.value as Estado | "abiertos" | "")} style={{ width: "auto" }}>
            <option value="abiertos">Abiertos</option><option value="">Todos los estados</option>
            {ESTADOS.map((s) => <option key={s.k} value={s.k}>{s.nombre}</option>)}
          </select>
          <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoProblema | "")} style={{ width: "auto" }}>
            <option value="">Todos los tipos</option>
            {ORDEN_TIPOS.map((t) => <option key={t} value={t}>{TIPOS_PROBLEMA[t].nombre}</option>)}
          </select>
          <select aria-label="Tramo" value={tramo} onChange={(e) => { setTramo(e.target.value); if (!e.target.value) router.replace("/casos"); }} style={{ width: "auto" }}>
            <option value="">Todos los tramos</option>
            {tramos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
          <select aria-label="Entidad" value={entidad} onChange={(e) => setEntidad(e.target.value)} style={{ width: "auto" }}>
            <option value="">Todas las entidades</option>
            {entidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
          <label className="check" htmlFor="f-tarde" style={{ fontSize: 14 }}><input id="f-tarde" type="checkbox" checked={tarde} onChange={(e) => setTarde(e.target.checked)} />Solo fuera de plazo</label>
          <button className="btn ghost small" type="button" onClick={limpiar}>Limpiar filtros</button>
        </div>
      </div>

      {!puedeGestionar && <p className="msg-info">{session ? "Tu cuenta es de ciudadano: ves todos los casos y puedes reportar. Para cambiar estados, un administrador debe darte el rol de gestor." : "Ingresa con una cuenta de gestor para cambiar el estado de los casos."}</p>}
      {error && <p className="msg-err">{error}</p>}
      {msg && <p className="msg-ok" aria-live="polite">{msg}</p>}

      {vista === "lista" ? (
        <div className="card flush">
          <div style={{ padding: "12px 16px" }} className="small">{filtrados.length} de {casos.length} casos</div>
          {filtrados.length === 0 ? <div className="empty" style={{ margin: 16 }}>No hay casos con estos filtros.</div> : (
            <div className="tbl"><table>
              <thead><tr><th>Caso</th><th>Tipo</th><th>Tramo</th><th>Responsable</th><th>Estado</th><th className="num">Días</th><th className="num">Prioridad</th>{puedeGestionar && <th></th>}</tr></thead>
              <tbody>{filtrados.map((c) => {
                const sig = siguienteEstado(c.estado);
                return (
                  <tr key={c.id} className="clickable" onClick={() => router.push(`/casos/${c.id}`)}>
                    <td><Link href={`/casos/${c.id}`} className="code" onClick={(e) => e.stopPropagation()}>{codigo(c.numero)}</Link><div className="small">{haceCuanto(c.created_at)}</div></td>
                    <td>{TIPOS_PROBLEMA[c.tipo_problema].nombre}</td>
                    <td>{nombreTramo(c.tramo_id)}</td>
                    <td style={{ maxWidth: 220 }}>{nombreEnt(c.entidad_id)}</td>
                    <td><EstadoPill e={c.estado} />{fueraDePlazo(c) && <div className="over">fuera de plazo</div>}</td>
                    <td className="num">{diasDesde(c.estado_desde)}</td>
                    <td className="num"><Prioridad p={c.prioridad} /></td>
                    {puedeGestionar && <td>{sig && <button className="btn small" type="button" onClick={(e) => { e.stopPropagation(); avanzar(c); }}>{ESTADO_NOMBRE[sig]}</button>}</td>}
                  </tr>
                );
              })}</tbody>
            </table></div>
          )}
        </div>
      ) : (
        <div className="kanban">
          {ESTADOS.map((s) => {
            const items = filtrados.filter((c) => c.estado === s.k);
            return (
              <section key={s.k} className="kcol" aria-label={s.nombre}>
                <h3><span><i style={{ background: s.color }} />{s.nombre}</span><span className="small">{items.length}</span></h3>
                {items.length === 0 && <span className="small" style={{ padding: "0 4px" }}>Nada aquí.</span>}
                {items.map((c) => {
                  const sig = siguienteEstado(c.estado);
                  return (
                    <div key={c.id} className="kcard">
                      <div className="row between"><Link href={`/casos/${c.id}`} className="code">{codigo(c.numero)}</Link><Prioridad p={c.prioridad} /></div>
                      <b style={{ fontSize: 14.5 }}>{TIPOS_PROBLEMA[c.tipo_problema].nombre}</b>
                      <span className="meta">{nombreTramo(c.tramo_id)} · {diasDesde(c.estado_desde)} días</span>
                      {fueraDePlazo(c) && <span className="over">Fuera de plazo ({c.plazo_dias} días)</span>}
                      {puedeGestionar && sig && <button className="btn small" type="button" onClick={() => avanzar(c)}>Pasar a {ESTADO_NOMBRE[sig].toLowerCase()}</button>}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
