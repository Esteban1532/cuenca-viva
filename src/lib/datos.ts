"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, supabaseConfigurado } from "./supabase";
import type { Caso, EventoCaso, Medicion } from "./types";

export function useCasos(cuerpoId: string | null | undefined) {
  const [casos, setCasos] = useState<Caso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recargar = useCallback(async () => {
    if (!supabaseConfigurado || !cuerpoId) { setCargando(false); return; }
    setCargando(true);
    const { data, error: e } = await supabase().from("casos").select("*").eq("cuerpo_id", cuerpoId).order("created_at", { ascending: false });
    if (e) setError(e.message); else { setCasos((data as Caso[]) ?? []); setError(null); }
    setCargando(false);
  }, [cuerpoId]);
  useEffect(() => { recargar(); }, [recargar]);
  return { casos, cargando, error, recargar };
}

export interface EventoConCaso extends EventoCaso { casos: { numero: number; tipo_problema: Caso["tipo_problema"]; cuerpo_id: string } | null }

/** Todos los eventos de los casos de un cuerpo de agua (para tendencias y tiempos de respuesta). */
export function useEventos(cuerpoId: string | null | undefined) {
  const [eventos, setEventos] = useState<EventoConCaso[]>([]);
  useEffect(() => {
    if (!supabaseConfigurado || !cuerpoId) return;
    supabase().from("eventos_caso")
      .select("*, casos!inner(numero, tipo_problema, cuerpo_id)")
      .eq("casos.cuerpo_id", cuerpoId)
      .order("created_at", { ascending: false }).limit(1000)
      .then(({ data }) => setEventos((data as unknown as EventoConCaso[]) ?? []));
  }, [cuerpoId]);
  return eventos;
}

export function useMediciones(cuerpoId: string | null | undefined, opciones: { origen?: Medicion["origen"]; dias?: number; limite?: number } = {}) {
  const { origen, dias, limite = 1000 } = opciones;
  const [mediciones, setMediciones] = useState<Medicion[]>([]);
  const [cargando, setCargando] = useState(true);
  const recargar = useCallback(async () => {
    if (!supabaseConfigurado || !cuerpoId) { setCargando(false); return; }
    let q = supabase().from("mediciones").select("*").eq("cuerpo_id", cuerpoId);
    if (origen) q = q.eq("origen", origen);
    if (dias) q = q.gte("created_at", new Date(Date.now() - dias * 86400000).toISOString());
    const { data } = await q.order("created_at", { ascending: false }).limit(limite);
    setMediciones((data as Medicion[]) ?? []);
    setCargando(false);
  }, [cuerpoId, origen, dias, limite]);
  useEffect(() => { recargar(); }, [recargar]);
  return { mediciones, cargando, recargar };
}

export function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function haceCuanto(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "hace un momento";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  if (d === 1) return "ayer";
  if (d < 31) return `hace ${d} días`;
  const m = Math.round(d / 30);
  return m === 1 ? "hace un mes" : `hace ${m} meses`;
}
