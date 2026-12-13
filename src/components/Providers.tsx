"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import type { CuerpoAgua, Entidad, Perfil, Tramo } from "@/lib/types";

interface Ctx {
  listo: boolean;
  errorCatalogo: string | null;
  session: Session | null;
  perfil: Perfil | null;
  cuerpos: CuerpoAgua[];
  cuerpo: CuerpoAgua | null;
  setCuerpoId: (id: string) => void;
  tramos: Tramo[];
  entidades: Entidad[];
  recargarCatalogo: () => Promise<void>;
  puedeGestionar: boolean;
  esAdmin: boolean;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp debe usarse dentro de Providers");
  return c;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [listo, setListo] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cuerpos, setCuerpos] = useState<CuerpoAgua[]>([]);
  const [cuerpoId, setCuerpoIdState] = useState<string | null>(null);
  const [tramos, setTramos] = useState<Tramo[]>([]);
  const [entidades, setEntidades] = useState<Entidad[]>([]);
  const [errorCatalogo, setErrorCatalogo] = useState<string | null>(null);

  const recargarCatalogo = useCallback(async () => {
    if (!supabaseConfigurado) return;
    const sb = supabase();
    const [c, t, e] = await Promise.all([
      sb.from("cuerpos_agua").select("*").order("created_at"),
      sb.from("tramos").select("*").order("orden"),
      sb.from("entidades").select("*").order("nombre"),
    ]);
    const fallo = c.error ?? t.error ?? e.error;
    setErrorCatalogo(fallo ? `${fallo.message}${fallo.code ? ` (código ${fallo.code})` : ""}` : null);
    setCuerpos((c.data as CuerpoAgua[]) ?? []);
    setTramos((t.data as Tramo[]) ?? []);
    setEntidades((e.data as Entidad[]) ?? []);
  }, []);

  useEffect(() => {
    if (!supabaseConfigurado) { setListo(true); return; }
    const sb = supabase();
    let activo = true;
    try { const g = localStorage.getItem("cv-cuerpo"); if (g) setCuerpoIdState(g); } catch { /* sin almacenamiento */ }
    sb.auth.getSession().then(({ data }) => { if (activo) setSession(data.session); });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    recargarCatalogo().finally(() => { if (activo) setListo(true); });
    return () => { activo = false; sub.subscription.unsubscribe(); };
  }, [recargarCatalogo]);

  useEffect(() => {
    if (!supabaseConfigurado || !session) { setPerfil(null); return; }
    supabase().from("perfiles").select("*").eq("id", session.user.id).maybeSingle()
      .then(({ data }) => setPerfil((data as Perfil) ?? null));
  }, [session]);

  const setCuerpoId = useCallback((id: string) => {
    setCuerpoIdState(id);
    try { localStorage.setItem("cv-cuerpo", id); } catch { /* sin almacenamiento */ }
  }, []);

  const cuerpo = useMemo(() => cuerpos.find((c) => c.id === cuerpoId) ?? cuerpos[0] ?? null, [cuerpos, cuerpoId]);
  const rol = perfil?.rol ?? "ciudadano";

  const value: Ctx = {
    listo, errorCatalogo, session, perfil, cuerpos, cuerpo, setCuerpoId,
    tramos: tramos.filter((t) => t.cuerpo_id === cuerpo?.id),
    entidades, recargarCatalogo,
    puedeGestionar: rol === "gestor" || rol === "admin",
    esAdmin: rol === "admin",
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
