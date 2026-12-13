"use client";

import { useEffect, useRef, useState } from "react";

type Nodo = { bot: string; opts: [string, string][] };
const FLUJO: Record<string, Nodo> = {
  start: { bot: "Hola, soy el canal de Cuenca Viva. ¿En qué te ayudo?", opts: [["Tengo escombros de una obra", "cant"], ["Vi un problema en el agua", "rep"]] },
  cant: { bot: "¿Más o menos cuántos bultos tienes?", opts: [["Menos de 10 bultos", "poco"], ["Más de 10 bultos", "mucho"]] },
  poco: { bot: "Puedes llevarlos al día de acopio comunitario del mes. ¿Te guardo un cupo y te recuerdo el día antes?", opts: [["Sí, guárdame un cupo", "ok1"], ["Prefiero que los recojan", "mucho"]] },
  mucho: { bot: "Para esa cantidad, llama a la Línea 110 y pide la recolección de escombros. El operador visita, te dice el costo y puedes pagarlo en la factura de aseo. ¿Te dejo el paso a paso?", opts: [["Sí, por favor", "ok2"]] },
  ok1: { bot: "Listo, quedó registrado. Gracias por no dejarlos en la ronda.", opts: [["Empezar de nuevo", "start"]] },
  ok2: { bot: "1. Llama a la Línea 110. 2. Pide recolección de escombros y da tu dirección. 3. Espera la visita y acepta el costo. Te escribo en 3 días para saber si ya los recogieron.", opts: [["Empezar de nuevo", "start"]] },
  rep: { bot: "Gracias. Envía una foto y comparte tu ubicación; el caso se entrega a la entidad responsable y te aviso cuando lo cierren.", opts: [["Enviar foto y ubicación", "rep2"]] },
  rep2: { bot: "Caso creado y entregado a la entidad responsable. Puedes seguirlo en el tablero público.", opts: [["Empezar de nuevo", "start"]] },
};

export function Chatbot() {
  const [msgs, setMsgs] = useState<{ yo: boolean; t: string }[]>([{ yo: false, t: FLUJO.start.bot }]);
  const [nodo, setNodo] = useState("start");
  const fin = useRef<HTMLDivElement>(null);
  useEffect(() => { fin.current?.scrollIntoView({ block: "nearest" }); }, [msgs]);
  function ir(dest: string, etiqueta: string) {
    if (dest === "start") { setMsgs([{ yo: false, t: FLUJO.start.bot }]); setNodo("start"); return; }
    setMsgs((m) => [...m, { yo: true, t: etiqueta }, { yo: false, t: FLUJO[dest].bot }]);
    setNodo(dest);
  }
  return (
    <div className="card">
      <div className="card-h"><h2>Canal de WhatsApp</h2><span className="small">vista previa</span></div>
      <p className="small">Para vecinos que no usan la app. La conexión real usa la API de WhatsApp Business.</p>
      <div className="chat" aria-live="polite" style={{ maxHeight: 360, overflowY: "auto" }}>
        {msgs.map((m, i) => <div key={i} className={`bubble fade-in ${m.yo ? "me" : "bot"}`}>{m.t}</div>)}
        <div ref={fin} />
      </div>
      <div className="row">
        {FLUJO[nodo].opts.map(([t, d]) => <button key={t} className="btn small" type="button" onClick={() => ir(d, t)}>{t}</button>)}
      </div>
    </div>
  );
}
