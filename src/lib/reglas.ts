import type { Hallazgo, TipoCuerpo } from "./types";
import { fmt } from "./catalogo";

export interface DatosMedicion {
  cuerpo: TipoCuerpo;
  lluvia: boolean;
  ph: number | null;
  od: number | null;
  cond: number | null;
  condRef: number | null;
  turb: number | null;
  turbRef: number | null;
  amonio: number | null;
  dtemp: number | null;
  observaciones: string[];
  analisis: string;
  resultado: string;
}

export const OBSERVACIONES: { k: string; nombre: string }[] = [
  { k: "olor_aguas_negras", nombre: "Olor a aguas negras" },
  { k: "espuma", nombre: "Espuma" },
  { k: "pelicula_aceitosa", nombre: "Película aceitosa" },
  { k: "olor_solvente", nombre: "Olor a solvente o combustible" },
  { k: "color_anormal", nombre: "Color anormal" },
  { k: "algas", nombre: "Algas o agua verde" },
  { k: "peces_muertos", nombre: "Peces muertos" },
  { k: "basura", nombre: "Basura o escombros" },
];

export const ANALISIS: { k: string; nombre: string }[] = [
  { k: "", nombre: "Ninguno" },
  { k: "gya", nombre: "Grasas y aceites (mg/L)" },
  { k: "dqo", nombre: "DQO (mg/L)" },
  { k: "coli", nombre: "Coliformes termotolerantes" },
  { k: "hg", nombre: "Mercurio" },
  { k: "metal", nombre: "Otros metales pesados" },
  { k: "hc", nombre: "Hidrocarburos" },
  { k: "plag", nombre: "Plaguicidas" },
  { k: "caf", nombre: "Cafeína" },
  { k: "carb", nombre: "Carbamazepina" },
  { k: "bpa", nombre: "Bisfenol A" },
  { k: "ftal", nombre: "Ftalatos" },
  { k: "micro", nombre: "Microplásticos" },
];

/**
 * Evalúa una medición con referencias oficiales y umbrales del piloto.
 * Referencias: OD mínimo 4 mg/L (criterio para flora y fauna que recoge el DANE);
 * pH 6–9, grasas y aceites 20 mg/L, DQO 200 mg/L y +5 °C (Resolución 631 de 2015, vertimientos).
 * Los multiplicadores frente a la referencia del sitio son umbrales del piloto, no normas.
 */
export function evaluar(d: DatosMedicion): Hallazgo[] {
  const F: Hallazgo[] = [];
  const quieta = d.cuerpo === "lago" || d.cuerpo === "humedal";
  if (d.od !== null && d.od < 4) F.push({ nivel: "alerta", tipo: "organica", texto: `Oxígeno disuelto de ${fmt(d.od)} mg/L, por debajo del mínimo de 4 mg/L para la vida acuática${quieta ? "; revisar si el fondo está sin oxígeno" : ""}` });
  if (d.ph !== null && (d.ph < 6 || d.ph > 9)) F.push({ nivel: "alerta", tipo: "quimicos", texto: `pH de ${fmt(d.ph)}, fuera del rango de 6 a 9: posible químico` });
  if (d.cond !== null && d.condRef && d.cond > 2 * d.condRef && !d.lluvia) F.push({ nivel: "alerta", tipo: "aguas_negras", texto: `Conductividad ${fmt(d.cond / d.condRef)} veces la referencia sin lluvia: posible vertimiento` });
  if (d.turb !== null && d.turbRef && d.turb > 3 * d.turbRef && !d.lluvia) F.push({ nivel: "atencion", tipo: "sedimentos", texto: `Turbidez ${fmt(d.turb / d.turbRef)} veces la referencia sin lluvia: sedimentos, escombros o descarga` });
  if (d.amonio !== null && d.amonio > 1) F.push({ nivel: "alerta", tipo: "aguas_negras", texto: `Amonio de ${fmt(d.amonio)} mg/L: indicio de aguas negras` });
  if (d.dtemp !== null && d.dtemp > 5) F.push({ nivel: "alerta", tipo: "termica", texto: `Agua ${fmt(d.dtemp)} °C más caliente que la referencia (el máximo para vertimientos es 5 °C)` });

  const obs: Record<string, Hallazgo> = {
    olor_aguas_negras: { nivel: "atencion", tipo: "aguas_negras", texto: "Olor a aguas negras" },
    espuma: { nivel: "atencion", tipo: "aguas_negras", texto: "Espuma: posibles detergentes o aguas negras" },
    pelicula_aceitosa: { nivel: "alerta", tipo: "hidrocarburos", texto: "Película aceitosa: hidrocarburos, grasas o aceites" },
    olor_solvente: { nivel: "alerta", tipo: "quimicos", texto: "Olor a solvente o combustible: posible vertimiento químico" },
    color_anormal: { nivel: "atencion", tipo: "quimicos", texto: "Color anormal: posible vertimiento industrial" },
    algas: { nivel: "atencion", tipo: "nutrientes", texto: `Algas o agua verde: posible eutrofización${d.cuerpo === "lago" ? "; revisar cianobacterias" : ""}` },
    peces_muertos: { nivel: "alerta", tipo: "quimicos", texto: "Peces muertos: evento grave, tomar muestra de inmediato" },
    basura: { nivel: "atencion", tipo: "residuos", texto: "Basura o escombros en el cuerpo de agua" },
  };
  d.observaciones.forEach((o) => { if (obs[o]) F.push(obs[o]); });

  const v = d.resultado.trim();
  const n = parseFloat(v.replace(",", "."));
  const det = v.length > 0 && !/^no/i.test(v);
  const lab: Record<string, () => Hallazgo | null> = {
    gya: () => (!isNaN(n) && n > 20 ? { nivel: "alerta", tipo: "hidrocarburos", texto: `Grasas y aceites de ${fmt(n)} mg/L, por encima de 20 mg/L` } : null),
    dqo: () => (!isNaN(n) && n > 200 ? { nivel: "alerta", tipo: "organica", texto: `DQO de ${fmt(n)} mg/L, por encima de 200 mg/L` } : null),
    coli: () => (det ? { nivel: "alerta", tipo: "microbiologica", texto: "Coliformes termotolerantes: contaminación fecal" } : null),
    hg: () => (det ? { nivel: "alerta", tipo: "metales", texto: "Mercurio detectado: riesgo para la salud; avisar también a la Secretaría de Salud" } : null),
    metal: () => (det ? { nivel: "alerta", tipo: "metales", texto: "Metales pesados detectados: revisar sedimento y fuentes industriales o mineras" } : null),
    hc: () => (det ? { nivel: "alerta", tipo: "hidrocarburos", texto: "Hidrocarburos detectados" } : null),
    plag: () => (det ? { nivel: "alerta", tipo: "quimicos", texto: "Plaguicidas detectados: revisar cultivos de la cuenca" } : null),
    caf: () => (det ? { nivel: "atencion", tipo: "aguas_negras", texto: "Cafeína detectada: confirma aporte de aguas negras humanas" } : null),
    carb: () => (det ? { nivel: "seguimiento", tipo: "emergentes", texto: "Carbamazepina (fármaco) detectada: repetir muestreo" } : null),
    bpa: () => (det ? { nivel: "seguimiento", tipo: "emergentes", texto: "Bisfenol A detectado: repetir muestreo" } : null),
    ftal: () => (det ? { nivel: "seguimiento", tipo: "emergentes", texto: "Ftalatos detectados: repetir muestreo" } : null),
    micro: () => (det ? { nivel: "seguimiento", tipo: "emergentes", texto: "Microplásticos detectados: repetir muestreo" } : null),
  };
  if (d.analisis && lab[d.analisis]) { const h = lab[d.analisis](); if (h) F.push(h); }
  return F;
}

export function siguientePaso(cuerpo: TipoCuerpo): string {
  switch (cuerpo) {
    case "rio": return "En corriente, activar el muestreador automático de la estación de abajo para guardar una botella del pulso.";
    case "lago":
    case "humedal": return "En agua quieta, programar un perfil a varias profundidades y una muestra de sedimento en el mismo punto.";
    case "subterranea": return "En agua subterránea, muestrear los pozos vecinos para saber hacia dónde se mueve la contaminación.";
    case "costa": return "En costa, repetir la medición a la misma hora de marea para poder comparar.";
  }
}
