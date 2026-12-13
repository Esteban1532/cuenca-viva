"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { MapaCasos } from "@/components/MapaDinamico";
import { EstadoPill, Pasos, Prioridad, Esqueleto } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { supabase } from "@/lib/supabase";
import { fechaCorta, haceCuanto } from "@/lib/datos";
import { textoPeticion } from "@/lib/peticion";
import { ESTADO_NOMBRE, TIPOS_PROBLEMA, codigo, diasDesde, fueraDePlazo, siguienteEstado } from "@/lib/catalogo";
import type { Caso, EventoCaso } from "@/lib/types";

export default function DetalleCaso() {
  return <Gate><Detalle /></Gate>;
}

function Detalle() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { cuerpos, entidades, tramos, puedeGestionar } = useApp();
  const [caso, setCaso] = useState<Caso | null | undefined>(undefined);
  const [eventos, setEventos] = useState<EventoCaso[]>([]);
  const [nota, setNota] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [carta, setCarta] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!id) return;
    const sb = supabase();
    const [c, ev] = await Promise.all([
      sb.from("casos").select("*").eq("id", id).maybeSingle(),
      sb.from("eventos_caso").select("*").eq("caso_id", id).order("created_at", { ascending: false }),
    ]);
    setCaso((c.data as Caso) ?? null);
    setEventos((ev.data as EventoCaso[]) ?? []);
  }, [id]);
  useEffect(() => { cargar(); }, [cargar]);

  if (caso === undefined) return <div className="stack"><Esqueleto alto={110} /><Esqueleto alto={360} /></div>;
  if (caso === null) return <div className="card"><h2>No encontramos este caso</h2><Link href="/casos">Volver a los casos</Link></div>;

  const cuerpo = cuerpos.find((c) => c.id === caso.cuerpo_id);
  const entidad = entidades.find((e) => e.id === caso.entidad_id);
  const tramo = tramos.find((t) => t.id === caso.tramo_id)?.nombre ?? null;
  const sig = siguienteEstado(caso.estado);
  const tarde = fueraDePlazo(caso);
  const restantes = caso.plazo_dias - diasDesde(caso.estado_desde);

  async function avanzar() {
    if (!caso || !sig) return;
    const sb = supabase();
    const { error } = await sb.from("casos").update({ estado: sig }).eq("id", caso.id);
    if (error) { setMsg({ ok: false, t: `No se pudo actualizar: ${error.message}` }); return; }
    if (nota.trim()) await sb.from("eventos_caso").insert({ caso_id: caso.id, estado: sig, nota: nota.trim() });
    setNota(""); setMsg({ ok: true, t: `El caso pasó a ${ESTADO_NOMBRE[sig].toLowerCase()}.` }); cargar();
  }

  async function copiar() {
    if (!carta) return;
    try { await navigator.clipboard.writeText(carta); setMsg({ ok: true, t: "Texto copiado." }); }
    catch { setMsg({ ok: false, t: "No se pudo copiar automáticamente: selecciona el texto y cópialo con Ctrl+C." }); }
  }

  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><Link href="/casos">Casos</Link><span>/</span><span className="code">{codigo(caso.numero)}</span>{caso.demo && <span className="tagdemo">demostración</span>}</div>
          <h1>{TIPOS_PROBLEMA[caso.tipo_problema].nombre}{tramo ? ` en ${tramo}` : ""}</h1>
          <div className="row"><EstadoPill e={caso.estado} /><Prioridad p={caso.prioridad} />{tarde ? <span className="over">Fuera de plazo hace {Math.abs(restantes)} días</span> : caso.estado !== "verificado" && caso.estado !== "cerrado" && <span className="small">Quedan {restantes} días de plazo</span>}</div>
        </div>
      </div>

      <div className="card"><Pasos actual={caso.estado} /></div>

      <div className="grid">
        <div className="c7 stack">
          <div className="card">
            <p style={{ fontSize: 17 }}>{caso.descripcion}</p>
            {caso.foto_url && <img className="photo" src={caso.foto_url} alt={`Foto del caso ${codigo(caso.numero)}`} />}
            <dl style={{ display: "grid", gridTemplateColumns: "max-content minmax(0,1fr)", gap: "6px 16px", margin: 0 }}>
              <dt className="small">Responsable</dt><dd style={{ margin: 0 }}>{entidad?.nombre ?? "Sin asignar: configúralo en Cuerpos de agua"}</dd>
              <dt className="small">Cuerpo de agua</dt><dd style={{ margin: 0 }}>{cuerpo?.nombre ?? "—"}</dd>
              <dt className="small">Plazo</dt><dd style={{ margin: 0 }}>{caso.plazo_dias} días por etapa</dd>
              <dt className="small">Origen</dt><dd style={{ margin: 0 }}>{caso.origen === "medicion" ? "Medición de calidad del agua" : caso.origen === "whatsapp" ? "Canal de WhatsApp" : "Reporte en campo"}{caso.lluvia ? " · con lluvia" : ""}</dd>
              <dt className="small">Registrado</dt><dd style={{ margin: 0 }}>{fechaCorta(caso.created_at)} ({haceCuanto(caso.created_at)})</dd>
            </dl>
          </div>
          {cuerpo && caso.lat !== null && caso.lng !== null && (
            <MapaCasos cuerpo={{ ...cuerpo, lat: caso.lat, lng: caso.lng, zoom: 17 }} casos={[caso]} seleccion={caso.id} onSelect={() => undefined} ajustar={false} />
          )}
        </div>

        <div className="c5 stack">
          {msg && <p className={msg.ok ? "msg-ok" : "msg-err"} aria-live="polite">{msg.t}</p>}
          {puedeGestionar && sig && (
            <div className="card">
              <h2>Siguiente paso</h2>
              <label className="field" htmlFor="d-nota">Qué se hizo <span className="hint">Quién, cómo y con qué evidencia. Queda en el historial público.</span>
                <textarea id="d-nota" value={nota} onChange={(e) => setNota(e.target.value)} />
              </label>
              <button className="btn primary" type="button" onClick={avanzar}><Icon n="check" size={18} />Pasar a {ESTADO_NOMBRE[sig].toLowerCase()}</button>
            </div>
          )}
          <div className="card">
            <h2>Historial</h2>
            <ol className="timeline">
              {eventos.map((e) => <li key={e.id}><b>{ESTADO_NOMBRE[e.estado]}</b><time>{fechaCorta(e.created_at)}</time>{e.nota && <p className="small" style={{ color: "var(--ink-2)", marginTop: 2 }}>{e.nota}</p>}</li>)}
            </ol>
          </div>
          {(caso.estado === "reportado" || caso.estado === "entregado" || caso.estado === "en_ejecucion") && (
            <div className="card">
              <h2>Derecho de petición</h2>
              <p className="small">{tarde ? "La entidad ya pasó su plazo. Este borrador sirve para exigir respuesta; tiene 15 días hábiles para contestar (Ley 1755 de 2015)." : "Si la entidad no actúa dentro del plazo, genera aquí el borrador para exigir respuesta."}</p>
              <button className="btn" type="button" onClick={() => setCarta(textoPeticion(caso, entidad?.nombre ?? "[Entidad responsable]", cuerpo?.nombre ?? "", tramo))}>Generar borrador</button>
              {carta && <><div className="letter">{carta}</div><button className="btn small" type="button" onClick={copiar}>Copiar texto</button></>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
