"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import { Curvas } from "@/components/Icon";

export default function Ingresar() {
  const router = useRouter();
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sinConfirmar, setSinConfirmar] = useState(false);

  async function reenviar() {
    const { error } = await supabase().auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin } });
    setMsg(error ? { ok: false, t: `No se pudo reenviar: ${error.message}` } : { ok: true, t: "Te enviamos de nuevo el correo de confirmación. Revisa también la carpeta de spam." });
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseConfigurado) { setMsg({ ok: false, t: "Falta configurar Supabase en .env.local." }); return; }
    setEnviando(true); setMsg(null);
    const sb = supabase();
    if (modo === "entrar") {
      const { error } = await sb.auth.signInWithPassword({ email, password: clave });
      if (!error) router.push("/");
      else if (/not confirmed/i.test(error.message)) { setSinConfirmar(true); setMsg({ ok: false, t: "Tu correo todavía no está confirmado. Abre el correo de Supabase y toca el enlace, o pide que te lo reenvíe." }); }
      else if (/invalid login credentials/i.test(error.message)) setMsg({ ok: false, t: "El correo o la contraseña no coinciden. Si todavía no has creado la cuenta, usa “Crear cuenta”." });
      else setMsg({ ok: false, t: `No se pudo ingresar: ${error.message}` });
    } else {
      const { data, error } = await sb.auth.signUp({ email, password: clave, options: { data: { nombre } } });
      if (error) setMsg({ ok: false, t: `No se pudo crear la cuenta: ${error.message}` });
      else if (!data.session) setMsg({ ok: true, t: "Cuenta creada. Revisa tu correo para confirmarla y luego ingresa." });
      else router.push("/");
    }
    setEnviando(false);
  }

  return (
    <>
      <div className="grid" style={{ alignItems: "stretch" }}>
      <div className="card c6" style={{ background: "var(--side)", color: "var(--side-ink)", borderColor: "var(--side)", position: "relative", overflow: "hidden", minHeight: 320 }}>
        <div style={{ position: "absolute", inset: 0, opacity: .5, pointerEvents: "none" }}><Curvas /></div>
        <div className="stack" style={{ position: "relative", gap: 14 }}>
          <span className="tag" style={{ alignSelf: "flex-start" }}>Cuenta</span>
          <h1 style={{ color: "inherit" }}>{modo === "entrar" ? "Bienvenido de vuelta" : "Únete a la red de vigilancia"}</h1>
          <p style={{ color: "var(--side-muted)", maxWidth: "46ch" }}>Cualquier persona puede ver el tablero. Para reportar puntos o cargar mediciones necesitas una cuenta; las entidades y los coordinadores reciben el rol de gestor.</p>
        </div>
      </div>
      <div className="card c6">
        <h2>{modo === "entrar" ? "Ingresar" : "Crear cuenta"}</h2>
        <div className="seg" role="group" aria-label="Modo">
          <button type="button" aria-pressed={modo === "entrar"} onClick={() => { setModo("entrar"); setMsg(null); }}>Ya tengo cuenta</button>
          <button type="button" aria-pressed={modo === "crear"} onClick={() => { setModo("crear"); setMsg(null); setSinConfirmar(false); }}>Crear cuenta</button>
        </div>
        <form className="form" onSubmit={enviar}>
          {modo === "crear" && (
            <label className="full" htmlFor="i-nombre">Nombre
              <input id="i-nombre" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="name" />
            </label>
          )}
          <label className="full" htmlFor="i-email">Correo
            <input id="i-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          <label className="full" htmlFor="i-clave">Contraseña
            <input id="i-clave" type="password" value={clave} onChange={(e) => setClave(e.target.value)} required minLength={6} autoComplete={modo === "entrar" ? "current-password" : "new-password"} />
          </label>
          <div className="full row"><button className="btn primary" type="submit" disabled={enviando}>{modo === "entrar" ? "Ingresar" : "Crear cuenta"}</button></div>
        </form>
        {msg && <p className={msg.ok ? "msg-ok" : "msg-err"} aria-live="polite">{msg.t}</p>}
        {sinConfirmar && modo === "entrar" && <button className="btn small" type="button" onClick={reenviar} disabled={!email}>Reenviar correo de confirmación</button>}
      </div>
      </div>
    </>
  );
}
