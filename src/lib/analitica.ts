import type { Caso, Entidad, EventoCaso, Medicion, Tramo, TipoProblema } from "./types";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export interface PuntoMes { clave: string; etiqueta: string; nuevos: number; resueltos: number }

/** Casos nuevos y resueltos (primer cierre) por mes, últimos n meses. */
export function serieMensual(casos: Caso[], eventos: EventoCaso[], n = 8): PuntoMes[] {
  const hoy = new Date();
  const meses: PuntoMes[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    meses.push({ clave: `${d.getFullYear()}-${d.getMonth()}`, etiqueta: MESES[d.getMonth()], nuevos: 0, resueltos: 0 });
  }
  const idx = (iso: string) => { const d = new Date(iso); return meses.findIndex((m) => m.clave === `${d.getFullYear()}-${d.getMonth()}`); };
  casos.forEach((c) => { const i = idx(c.created_at); if (i >= 0) meses[i].nuevos++; });
  primerCierre(eventos).forEach((iso) => { const i = idx(iso); if (i >= 0) meses[i].resueltos++; });
  return meses;
}

/** Fecha del primer evento "cerrado" de cada caso. */
function primerCierre(eventos: EventoCaso[]): Map<string, string> {
  const m = new Map<string, string>();
  eventos.forEach((e) => {
    if (e.estado !== "cerrado") return;
    const prev = m.get(e.caso_id);
    if (!prev || e.created_at < prev) m.set(e.caso_id, e.created_at);
  });
  return m;
}

export interface DesempenoEntidad { entidad: Entidad; asignados: number; abiertos: number; tarde: number; diasCierre: number | null }

export function desempenoEntidades(casos: Caso[], eventos: EventoCaso[], entidades: Entidad[], fueraDePlazo: (c: Caso) => boolean): DesempenoEntidad[] {
  const cierre = primerCierre(eventos);
  return entidades.map((entidad) => {
    const mios = casos.filter((c) => c.entidad_id === entidad.id);
    const dias = mios.map((c) => { const f = cierre.get(c.id); return f ? (new Date(f).getTime() - new Date(c.created_at).getTime()) / 86400000 : null; })
      .filter((x): x is number => x !== null);
    return {
      entidad,
      asignados: mios.length,
      abiertos: mios.filter((c) => c.estado !== "verificado" && c.estado !== "cerrado").length,
      tarde: mios.filter(fueraDePlazo).length,
      diasCierre: dias.length ? dias.reduce((a, b) => a + b, 0) / dias.length : null,
    };
  }).filter((d) => d.asignados > 0).sort((a, b) => b.asignados - a.asignados);
}

export interface EstadoTramo { tramo: Tramo; abiertos: number; graves: number; verificados: number }

export function porTramo(casos: Caso[], tramos: Tramo[]): EstadoTramo[] {
  return tramos.slice().sort((a, b) => a.orden - b.orden).map((tramo) => {
    const mios = casos.filter((c) => c.tramo_id === tramo.id);
    const abiertos = mios.filter((c) => c.estado !== "verificado");
    return { tramo, abiertos: abiertos.length, graves: abiertos.filter((c) => c.prioridad >= 12).length, verificados: mios.length - abiertos.length };
  });
}

export function porTipo(casos: Caso[]): { tipo: TipoProblema; abiertos: number; enCurso: number }[] {
  const m = new Map<TipoProblema, { abiertos: number; enCurso: number }>();
  casos.forEach((c) => {
    if (c.estado === "verificado") return;
    const x = m.get(c.tipo_problema) ?? { abiertos: 0, enCurso: 0 };
    if (c.estado === "reportado" || c.estado === "entregado") x.abiertos++; else x.enCurso++;
    m.set(c.tipo_problema, x);
  });
  return [...m.entries()].map(([tipo, v]) => ({ tipo, ...v })).sort((a, b) => b.abiertos + b.enCurso - (a.abiertos + a.enCurso));
}

/** Casos nuevos este mes frente al mes anterior. */
export function variacionMensual(casos: Caso[]): { esteMes: number; anterior: number } {
  const hoy = new Date();
  const k = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  const actual = k(hoy);
  let esteMes = 0, anterior = 0;
  casos.forEach((c) => { const x = k(new Date(c.created_at)); if (x === actual) esteMes++; else if (x === actual - 1) anterior++; });
  return { esteMes, anterior };
}

export interface Estacion { punto: string; ultima: Medicion; serie: Medicion[]; alertas24h: number }

/** Agrupa mediciones de sensores por estación, de la más antigua a la más reciente. */
export function estaciones(meds: Medicion[]): Estacion[] {
  const g = new Map<string, Medicion[]>();
  meds.filter((m) => m.origen === "sensor").forEach((m) => { const a = g.get(m.punto) ?? []; a.push(m); g.set(m.punto, a); });
  const hace24 = Date.now() - 86400000;
  return [...g.entries()].map(([punto, arr]) => {
    const serie = arr.slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
    return {
      punto, serie, ultima: serie[serie.length - 1],
      alertas24h: serie.filter((m) => new Date(m.created_at).getTime() > hace24 && m.hallazgos.some((h) => h.nivel === "alerta")).length,
    };
  }).sort((a, b) => a.punto.localeCompare(b.punto));
}
