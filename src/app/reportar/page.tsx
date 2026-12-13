"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gate } from "@/components/Gate";
import { useApp } from "@/components/Providers";
import { MapaElegir } from "@/components/MapaDinamico";
import { Chatbot } from "@/components/Chatbot";
import { Icon } from "@/components/Icon";
import { Pasos } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { ORDEN_TIPOS, TIPOS_PROBLEMA, codigo } from "@/lib/catalogo";
import type { Caso, TipoProblema } from "@/lib/types";

const COMUNES: TipoProblema[] = ["aguas_negras", "escombros", "residuos", "hidrocarburos", "sedimentos", "quimicos"];

export default function Reportar() {
  return (
    <>
      <div className="pagehead">
        <div className="t">
          <div className="crumb"><span className="tag">Actuar</span></div>
          <h1>Reportar un punto contaminante</h1>
          <p className="lede">Tres pasos. Al guardar, el caso le llega solo a la entidad responsable y queda en el tablero público hasta que se verifique limpio.</p>
        </div>
      </div>
      <div className="grid">
        <div className="c8"><Gate sesion><Asistente /></Gate></div>
        <div className="c4 stack"><Chatbot /></div>
      </div>
    </>
  );
}

function Asistente() {
  const { cuerpo, tramos, entidades, session } = useApp();
  const [paso, setPaso] = useState(1);
  const [tipo, setTipo] = useState<TipoProblema | null>(null);
  const [verTodos, setVerTodos] = useState(false);
  const [tramo, setTramo] = useState("");
  const [dist, setDist] = useState(2);
  const [rec, setRec] = useState(1);
  const [lluvia, setLluvia] = useState(false);
  const [desc, setDesc] = useState("");
  const [punto, setPunto] = useState<[number, number] | null>(null);
  const [foto, setFoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [creado, setCreado] = useState<Caso | null>(null);

  useEffect(() => {
    if (!foto) { setPreview(null); return; }
    const u = URL.createObjectURL(foto); setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [foto]);

  if (!cuerpo || !session) return null;

  function gps() {
    if (!navigator.geolocation) { setError("Este dispositivo no permite obtener la ubicación. Marca el punto en el mapa."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setPunto([p.coords.latitude, p.coords.longitude]); setError(null); },
      () => setError("No se pudo obtener la ubicación. Marca el punto en el mapa."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function enviar() {
    if (!cuerpo || !session || !tipo) return;
    setEnviando(true); setError(null);
    const sb = supabase();
    let foto_url: string | null = null;
    if (foto) {
      const ext = (foto.name.split(".").pop() || "jpg").toLowerCase();
      const ruta = `${session.user.id}/${Date.now()}.${ext}`;
      const up = await sb.storage.from("fotos").upload(ruta, foto, { contentType: foto.type });
      if (up.error) { setError(`No se pudo subir la foto: ${up.error.message}`); setEnviando(false); return; }
      foto_url = sb.storage.from("fotos").getPublicUrl(ruta).data.publicUrl;
    }
    const { data, error: e } = await sb.from("casos").insert({
      cuerpo_id: cuerpo.id, tramo_id: tramo || null, tipo_problema: tipo, descripcion: desc.trim(),
      lat: punto?.[0] ?? null, lng: punto?.[1] ?? null, distancia: dist, recurrencia: rec, lluvia, foto_url, origen: "reporte",
    }).select().single();
    setEnviando(false);
    if (e) { setError(`No se pudo guardar: ${e.message}`); return; }
    setCreado(data as Caso);
  }

  function reiniciar() {
    setPaso(1); setTipo(null); setTramo(""); setDist(2); setRec(1); setLluvia(false); setDesc(""); setPunto(null); setFoto(null); setCreado(null); setError(null);
  }

  if (creado) {
    const ent = entidades.find((x) => x.id === creado.entidad_id)?.nombre;
    return (
      <div className="card fade-in">
        <div className="msg-ok"><Icon n="check" />Caso {codigo(creado.numero)} registrado</div>
        <h2>{ent ? `Ya le llegó a ${ent}` : "Guardado, pero falta asignar responsable"}</h2>
        <p className="lede">{ent
          ? `Tiene ${creado.plazo_dias} días para actuar. Si no responde, desde el caso puedes generar un derecho de petición.`
          : "Un administrador debe configurar en Cuerpos de agua qué entidad atiende este tipo de problema."}</p>
        <Pasos actual={creado.estado} />
        <div className="row"><Link className="btn primary" href={`/casos/${creado.id}`}>Seguir el caso</Link><button className="btn" type="button" onClick={reiniciar}>Reportar otro punto</button></div>
      </div>
    );
  }

  const listaTipos = verTodos ? ORDEN_TIPOS : COMUNES;
  const puedeSeguir = paso === 1 ? !!tipo : paso === 2 ? !!punto : desc.trim().length >= 10;

  return (
    <div className="card">
      <div className="wizard" aria-label={`Paso ${paso} de 3`}>
        {["Qué viste", "Dónde", "Detalles"].map((t, i) => <div key={t} className={`w${paso === i + 1 ? " on" : paso > i + 1 ? " done" : ""}`}><i />{i + 1}. {t}</div>)}
      </div>

      {paso === 1 && (
        <div className="stack fade-in">
          <h2>¿Qué tipo de contaminación viste?</h2>
          <div className="optiongrid">
            {listaTipos.map((t) => (
              <button key={t} type="button" className="option" aria-pressed={tipo === t} onClick={() => setTipo(t)}>
                <b>{TIPOS_PROBLEMA[t].nombre}</b><span>{TIPOS_PROBLEMA[t].senal}</span>
              </button>
            ))}
          </div>
          {!verTodos && <button className="btn ghost small" type="button" onClick={() => setVerTodos(true)} style={{ alignSelf: "flex-start" }}>Ver los {ORDEN_TIPOS.length} tipos</button>}
        </div>
      )}

      {paso === 2 && (
        <div className="stack fade-in">
          <div className="row between"><h2>¿Dónde está?</h2><button className="btn small" type="button" onClick={gps}><Icon n="ubicacion" size={16} />Usar mi ubicación</button></div>
          <MapaElegir centro={[cuerpo.lat, cuerpo.lng]} zoom={cuerpo.zoom} punto={punto} onPick={(lat, lng) => setPunto([lat, lng])} clase="map" />
          <p className="small">{punto ? `Punto marcado: ${punto[0].toFixed(5)}, ${punto[1].toFixed(5)}. Toca otra parte del mapa para moverlo.` : "Toca el mapa justo donde está el problema."}</p>
          <div className="form">
            <label htmlFor="r-tramo">Tramo o sector
              <select id="r-tramo" value={tramo} onChange={(e) => setTramo(e.target.value)}>
                <option value="">No sé / sin tramo</option>
                {tramos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </label>
            <label htmlFor="r-dist">Qué tan cerca del agua
              <select id="r-dist" value={dist} onChange={(e) => setDist(Number(e.target.value))}>
                <option value={3}>Dentro del agua</option><option value={2}>En la orilla</option><option value={1}>A más de 5 metros</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {paso === 3 && tipo && (
        <div className="stack fade-in">
          <h2>Cuéntale a la entidad qué viste</h2>
          <div className="form">
            <label className="full" htmlFor="r-desc">Descripción
              <textarea id="r-desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={tipo === "aguas_negras" ? "Ejemplo: tubo de 4 pulgadas que descarga agua gris con mal olor, aunque no llueve." : "Qué hay, qué tamaño tiene, desde cuándo lo ves."} />
              <span className="hint">Se confirma con: {TIPOS_PROBLEMA[tipo].confirma}.</span>
            </label>
            <label htmlFor="r-rec">¿Ya se había visto aquí?
              <select id="r-rec" value={rec} onChange={(e) => setRec(Number(e.target.value))}>
                <option value={1}>Es la primera vez</option><option value={2}>Una vez antes</option><option value={3}>Varias veces</option>
              </select>
            </label>
            <label className="check" htmlFor="r-lluvia" style={{ alignSelf: "end" }}>
              <input id="r-lluvia" type="checkbox" checked={lluvia} onChange={(e) => setLluvia(e.target.checked)} /> Estaba lloviendo
            </label>
            <label className="full" htmlFor="r-foto"><span className="row" style={{ gap: 6 }}><Icon n="camara" size={18} />Foto (recomendada)</span>
              <input id="r-foto" type="file" accept="image/*" capture="environment" onChange={(e) => setFoto(e.target.files?.[0] ?? null)} />
            </label>
            {preview && <img className="photo full" src={preview} alt="Vista previa de la foto" />}
          </div>
        </div>
      )}

      {error && <p className="msg-err">{error}</p>}
      <div className="row between">
        <button className="btn ghost" type="button" disabled={paso === 1} onClick={() => setPaso(paso - 1)}>Atrás</button>
        {paso < 3
          ? <button className="btn primary" type="button" disabled={!puedeSeguir} onClick={() => setPaso(paso + 1)}>Siguiente<Icon n="flecha" size={18} /></button>
          : <button className="btn primary" type="button" disabled={!puedeSeguir || enviando} onClick={enviar}>{enviando ? "Guardando…" : "Enviar reporte"}</button>}
      </div>
    </div>
  );
}
