"use client";

import { useCallback, useEffect, useState } from "react";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { MapaElegir } from "@/components/MapaDinamico";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import { CUERPOS, ORDEN_CUERPOS, ORDEN_TIPOS, TIPOS_PROBLEMA } from "@/lib/catalogo";
import type { Perfil, Responsable, Rol, TipoCuerpo, TipoProblema } from "@/lib/types";

export default function Cuerpos() {
  const [ver, setVer] = useState<TipoCuerpo>("rio");
  const g = CUERPOS[ver];
  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><span className="tag">Administrar</span></div>
          <h1>Cuerpos de agua</h1>
          <p className="lede">La misma plataforma sirve para quebradas, ríos, lagos, humedales, acuíferos y costas. Al agregar uno se configuran sus tramos o puntos y qué entidad responde por cada tipo de problema.</p>
        </div>
      </div>
      <div className="card">
        <h2>Guía por tipo de cuerpo de agua</h2>
        <div className="seg" role="group" aria-label="Tipo">
          {ORDEN_CUERPOS.map((k) => <button key={k} type="button" aria-pressed={ver === k} onClick={() => setVer(k)}>{CUERPOS[k].nombre}</button>)}
        </div>
        <p>{g.unidad}</p>
        <div className="tbl"><table>
          <thead><tr><th>Problema típico</th><th>Se entrega a</th><th>Cómo se corrige</th></tr></thead>
          <tbody>{g.responsables.map((r) => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
        </table></div>
      </div>
      {supabaseConfigurado && <Gate><Admin /></Gate>}
    </>
  );
}

function Admin() {
  const { cuerpos, cuerpo, setCuerpoId, tramos, entidades, recargarCatalogo, esAdmin } = useApp();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [resp, setResp] = useState<Responsable[]>([]);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [nuevo, setNuevo] = useState({ nombre: "", tipo: "rio" as TipoCuerpo, ubicacion: "", zoom: 15 });
  const [pto, setPto] = useState<[number, number] | null>(null);
  const [tramoNuevo, setTramoNuevo] = useState("");
  const [entNueva, setEntNueva] = useState({ nombre: "", descripcion: "" });

  const cargarResp = useCallback(async () => {
    if (!cuerpo) return;
    const { data } = await supabase().from("responsables").select("*").eq("cuerpo_id", cuerpo.id);
    setResp((data as Responsable[]) ?? []);
  }, [cuerpo]);
  useEffect(() => { cargarResp(); }, [cargarResp]);
  useEffect(() => {
    if (!esAdmin) return;
    supabase().from("perfiles").select("*").order("created_at").then(({ data }) => setPerfiles((data as Perfil[]) ?? []));
  }, [esAdmin]);

  const r = (ok: boolean, t: string) => setMsg({ ok, t });

  async function crearCuerpo(e: React.FormEvent) {
    e.preventDefault();
    if (!pto) { r(false, "Toca el mapa para ubicar el cuerpo de agua."); return; }
    const { data, error } = await supabase().from("cuerpos_agua").insert({ ...nuevo, lat: pto[0], lng: pto[1] }).select().single();
    if (error) return r(false, error.message);
    await recargarCatalogo(); setCuerpoId((data as { id: string }).id);
    setNuevo({ nombre: "", tipo: "rio", ubicacion: "", zoom: 15 }); setPto(null);
    r(true, "Cuerpo de agua creado. Ahora agrega sus tramos y responsables.");
  }
  async function agregarTramo() {
    if (!cuerpo || !tramoNuevo.trim()) return;
    const { error } = await supabase().from("tramos").insert({ cuerpo_id: cuerpo.id, nombre: tramoNuevo.trim(), orden: tramos.length + 1 });
    if (error) return r(false, error.message);
    setTramoNuevo(""); await recargarCatalogo(); r(true, "Tramo agregado.");
  }
  async function borrarTramo(id: string) {
    const { error } = await supabase().from("tramos").delete().eq("id", id);
    if (error) return r(false, error.message);
    await recargarCatalogo(); r(true, "Tramo eliminado.");
  }
  async function agregarEntidad() {
    if (!entNueva.nombre.trim()) return;
    const { error } = await supabase().from("entidades").insert({ nombre: entNueva.nombre.trim(), descripcion: entNueva.descripcion.trim() || null });
    if (error) return r(false, error.message);
    setEntNueva({ nombre: "", descripcion: "" }); await recargarCatalogo(); r(true, "Entidad agregada.");
  }
  async function guardarResp(t: TipoProblema, entidad_id: string, plazo_dias: number) {
    if (!cuerpo) return;
    if (!entidad_id) {
      const { error } = await supabase().from("responsables").delete().eq("cuerpo_id", cuerpo.id).eq("tipo_problema", t);
      if (error) return r(false, error.message);
    } else {
      const { error } = await supabase().from("responsables").upsert({ cuerpo_id: cuerpo.id, tipo_problema: t, entidad_id, plazo_dias }, { onConflict: "cuerpo_id,tipo_problema" });
      if (error) return r(false, error.message);
    }
    await cargarResp(); r(true, `Responsable de ${TIPOS_PROBLEMA[t].nombre.toLowerCase()} guardado.`);
  }
  async function cambiarRol(id: string, rol: Rol) {
    const { error } = await supabase().from("perfiles").update({ rol }).eq("id", id);
    if (error) return r(false, error.message);
    setPerfiles(perfiles.map((p) => (p.id === id ? { ...p, rol } : p))); r(true, "Rol actualizado.");
  }

  return (
    <div className="stack">
      {!esAdmin && <p className="msg-info">Solo un administrador puede cambiar esta configuración. Para volverte administrador, corre la última línea de <code>supabase/schema.sql</code> con tu correo.</p>}
      {msg && <p className={msg.ok ? "msg-ok" : "msg-err"} aria-live="polite">{msg.t}</p>}
      <div className="grid">
        <div className="card c6">
          <h2>Cuerpos de agua registrados</h2>
          <div className="tbl"><table>
            <thead><tr><th>Nombre</th><th>Tipo</th><th>Ubicación</th><th></th></tr></thead>
            <tbody>{cuerpos.map((c) => (
              <tr key={c.id}><td>{c.nombre}</td><td>{CUERPOS[c.tipo].nombre}</td><td>{c.ubicacion ?? ""}</td>
                <td>{cuerpo?.id === c.id ? <span className="pill p-verificado">Activo</span> : <button className="btn small" type="button" onClick={() => setCuerpoId(c.id)}>Usar</button>}</td></tr>
            ))}</tbody>
          </table></div>
        </div>
        {esAdmin && (
          <div className="card c6">
            <h2>Agregar un cuerpo de agua</h2>
            <form className="form" onSubmit={crearCuerpo}>
              <label htmlFor="n-nombre">Nombre<input id="n-nombre" type="text" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} required /></label>
              <label htmlFor="n-tipo">Tipo
                <select id="n-tipo" value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value as TipoCuerpo })}>{ORDEN_CUERPOS.map((k) => <option key={k} value={k}>{CUERPOS[k].nombre}</option>)}</select>
              </label>
              <label className="full" htmlFor="n-ubic">Ubicación<input id="n-ubic" type="text" value={nuevo.ubicacion} onChange={(e) => setNuevo({ ...nuevo, ubicacion: e.target.value })} placeholder="Municipio, localidad, vereda" /></label>
              <div className="full field">Centro del mapa (toca el mapa)
                <MapaElegir centro={cuerpo ? [cuerpo.lat, cuerpo.lng] : [4.6, -74.08]} zoom={12} punto={pto} onPick={(lat, lng) => setPto([lat, lng])} />
              </div>
              <div className="full row"><button className="btn primary" type="submit">Crear</button></div>
            </form>
          </div>
        )}
      </div>

      {cuerpo && (
        <div className="grid">
          <div className="card c6">
            <h2>{CUERPOS[cuerpo.tipo].nombre === "Quebrada o río" ? "Tramos" : "Puntos o sectores"} de {cuerpo.nombre}</h2>
            <ul className="feed">{tramos.map((t) => <li key={t.id} className="row" style={{ justifyContent: "space-between" }}><span>{t.nombre}</span>{esAdmin && <button className="btn small" type="button" onClick={() => borrarTramo(t.id)}>Quitar</button>}</li>)}</ul>
            {esAdmin && (
              <div className="row">
                <input aria-label="Nombre del tramo nuevo" type="text" value={tramoNuevo} onChange={(e) => setTramoNuevo(e.target.value)} placeholder="Nuevo tramo o sector" style={{ flex: 1, minWidth: 180 }} />
                <button className="btn small" type="button" onClick={agregarTramo}>Agregar</button>
              </div>
            )}
          </div>
          <div className="card c6">
            <h2>Entidades</h2>
            <ul className="feed">{entidades.map((e) => <li key={e.id}><b>{e.nombre}</b>{e.descripcion ? ` · ${e.descripcion}` : ""}</li>)}</ul>
            {esAdmin && (
              <div className="form">
                <label htmlFor="e-n">Nombre<input id="e-n" type="text" value={entNueva.nombre} onChange={(e) => setEntNueva({ ...entNueva, nombre: e.target.value })} /></label>
                <label htmlFor="e-d">Qué atiende<input id="e-d" type="text" value={entNueva.descripcion} onChange={(e) => setEntNueva({ ...entNueva, descripcion: e.target.value })} /></label>
                <div className="full row"><button className="btn small" type="button" onClick={agregarEntidad}>Agregar entidad</button></div>
              </div>
            )}
          </div>
        </div>
      )}

      {cuerpo && (
        <div className="card">
          <h2>Quién responde por cada problema en {cuerpo.nombre}</h2>
          <div className="tbl"><table>
            <thead><tr><th>Tipo de problema</th><th>Entidad responsable</th><th className="num">Plazo (días)</th></tr></thead>
            <tbody>{ORDEN_TIPOS.map((t) => <FilaResp key={`${cuerpo.id}-${t}`} t={t} actual={resp.find((x) => x.tipo_problema === t)} editable={esAdmin} entidades={entidades} onSave={guardarResp} />)}</tbody>
          </table></div>
        </div>
      )}

      {esAdmin && cuerpo && <MoverCentro key={cuerpo.id} onListo={async (t) => { await recargarCatalogo(); r(true, t); }} onError={(t) => r(false, t)} />}

      {esAdmin && (
        <div className="card">
          <h2>Usuarios y roles</h2>
          <p className="small">Ciudadano: reporta. Gestor: cambia el estado de los casos (entidades, docentes, coordinadores). Administrador: configura todo.</p>
          <div className="tbl"><table>
            <thead><tr><th>Nombre</th><th>Rol</th></tr></thead>
            <tbody>{perfiles.map((p) => (
              <tr key={p.id}><td>{p.nombre ?? p.id}</td><td>
                <select aria-label={`Rol de ${p.nombre ?? "usuario"}`} value={p.rol} onChange={(e) => cambiarRol(p.id, e.target.value as Rol)}>
                  <option value="ciudadano">Ciudadano</option><option value="gestor">Gestor</option><option value="admin">Administrador</option>
                </select>
              </td></tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </div>
  );
}

function MoverCentro({ onListo, onError }: { onListo: (t: string) => void; onError: (t: string) => void }) {
  const { cuerpo } = useApp();
  const [pto, setPto] = useState<[number, number] | null>(null);
  const [zoom, setZoom] = useState(cuerpo?.zoom ?? 15);
  if (!cuerpo) return null;
  async function guardar() {
    if (!cuerpo) return;
    const { error } = await supabase().from("cuerpos_agua").update({ lat: pto?.[0] ?? cuerpo.lat, lng: pto?.[1] ?? cuerpo.lng, zoom }).eq("id", cuerpo.id);
    if (error) onError(error.message); else { setPto(null); onListo(`El mapa de ${cuerpo.nombre} quedó centrado en el nuevo punto.`); }
  }
  return (
    <div className="card">
      <div className="card-h"><h2>Centro del mapa de {cuerpo.nombre}</h2><span className="small">Actual: {cuerpo.lat.toFixed(5)}, {cuerpo.lng.toFixed(5)} · zoom {cuerpo.zoom}</span></div>
      <p className="small">Si el mapa no abre sobre el cuerpo de agua, toca el punto correcto y guarda. El zoom define qué tan cerca se ve al abrir.</p>
      <MapaElegir centro={[cuerpo.lat, cuerpo.lng]} zoom={cuerpo.zoom} punto={pto} onPick={(lat, lng) => setPto([lat, lng])} clase="map" />
      <div className="row">
        <label className="row" htmlFor="m-zoom" style={{ gap: 8 }}>Zoom
          <input id="m-zoom" type="range" min={11} max={18} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: 160 }} /><span className="code">{zoom}</span>
        </label>
        <button className="btn primary" type="button" onClick={guardar} disabled={!pto && zoom === cuerpo.zoom}>Guardar centro</button>
        {pto && <span className="small">Nuevo: {pto[0].toFixed(5)}, {pto[1].toFixed(5)}</span>}
      </div>
    </div>
  );
}

function FilaResp({ t, actual, editable, entidades, onSave }: {
  t: TipoProblema; actual: Responsable | undefined; editable: boolean;
  entidades: { id: string; nombre: string }[]; onSave: (t: TipoProblema, e: string, p: number) => void;
}) {
  const [ent, setEnt] = useState(actual?.entidad_id ?? "");
  const [plazo, setPlazo] = useState(actual?.plazo_dias ?? 30);
  useEffect(() => { setEnt(actual?.entidad_id ?? ""); setPlazo(actual?.plazo_dias ?? 30); }, [actual]);
  if (!editable) {
    return <tr><td>{TIPOS_PROBLEMA[t].nombre}</td><td>{entidades.find((e) => e.id === actual?.entidad_id)?.nombre ?? "Sin asignar"}</td><td className="num">{actual?.plazo_dias ?? "—"}</td></tr>;
  }
  return (
    <tr>
      <td>{TIPOS_PROBLEMA[t].nombre}</td>
      <td>
        <select aria-label={`Entidad para ${TIPOS_PROBLEMA[t].nombre}`} value={ent} onChange={(e) => { setEnt(e.target.value); onSave(t, e.target.value, plazo); }}>
          <option value="">Sin asignar</option>
          {entidades.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
      </td>
      <td className="num">
        <input aria-label={`Plazo para ${TIPOS_PROBLEMA[t].nombre}`} type="number" min={1} max={365} value={plazo} style={{ maxWidth: 100 }}
          onChange={(e) => setPlazo(Number(e.target.value))} onBlur={() => ent && onSave(t, ent, plazo)} />
      </td>
    </tr>
  );
}
