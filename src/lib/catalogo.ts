import type { Estado, TipoCuerpo, TipoProblema } from "./types";

export const TIPOS_PROBLEMA: Record<TipoProblema, { nombre: string; senal: string; confirma: string; forma: "gota" | "cuadro" | "triangulo" | "rombo" }> = {
  aguas_negras: { nombre: "Aguas negras", senal: "Mal olor, espuma gris, tubo que descarga sin lluvia", confirma: "Amonio y coliformes; cafeína en laboratorio", forma: "gota" },
  organica: { nombre: "Materia orgánica", senal: "Poco oxígeno, agua oscura", confirma: "Oxígeno disuelto, DBO y DQO", forma: "gota" },
  microbiologica: { nombre: "Contaminación fecal", senal: "Ninguna visible", confirma: "Coliformes y E. coli", forma: "gota" },
  escombros: { nombre: "Escombros", senal: "Ladrillo, concreto o tejas en la ronda", confirma: "Inventario en campo", forma: "cuadro" },
  residuos: { nombre: "Basura y otros desechos", senal: "Bolsas, plásticos, voluminosos", confirma: "Inventario en campo", forma: "triangulo" },
  sedimentos: { nombre: "Sedimentos", senal: "Agua turbia o café", confirma: "Turbidez y sólidos suspendidos", forma: "cuadro" },
  nutrientes: { nombre: "Nutrientes y algas", senal: "Agua verde, algas, buchón", confirma: "Nitrógeno, fósforo y clorofila", forma: "triangulo" },
  hidrocarburos: { nombre: "Aceites y combustibles", senal: "Película brillante o irisada, olor a combustible", confirma: "Grasas y aceites, hidrocarburos", forma: "rombo" },
  quimicos: { nombre: "Químicos y plaguicidas", senal: "Color anormal, pH fuera de rango, peces muertos", confirma: "Análisis químico", forma: "rombo" },
  metales: { nombre: "Metales pesados", senal: "Casi nunca visible", confirma: "Mercurio, plomo, arsénico, cromo", forma: "rombo" },
  emergentes: { nombre: "Contaminantes emergentes", senal: "Ninguna visible", confirma: "Muestreador pasivo y cromatografía", forma: "rombo" },
  termica: { nombre: "Contaminación térmica", senal: "Vapor, agua tibia", confirma: "Temperatura arriba y abajo", forma: "rombo" },
};

export const ORDEN_TIPOS = Object.keys(TIPOS_PROBLEMA) as TipoProblema[];

export const ESTADOS: { k: Estado; nombre: string; color: string }[] = [
  { k: "reportado", nombre: "Reportado", color: "var(--crit)" },
  { k: "entregado", nombre: "Entregado", color: "var(--crit)" },
  { k: "en_ejecucion", nombre: "En ejecución", color: "var(--warn)" },
  { k: "cerrado", nombre: "Cerrado", color: "var(--warn)" },
  { k: "verificado", nombre: "Verificado", color: "var(--moss)" },
];
export const ESTADO_NOMBRE: Record<Estado, string> = Object.fromEntries(ESTADOS.map((e) => [e.k, e.nombre])) as Record<Estado, string>;
export const ESTADO_COLOR: Record<Estado, string> = Object.fromEntries(ESTADOS.map((e) => [e.k, e.color])) as Record<Estado, string>;
export function siguienteEstado(e: Estado): Estado | null {
  const i = ESTADOS.findIndex((x) => x.k === e);
  return i >= 0 && i < ESTADOS.length - 1 ? ESTADOS[i + 1].k : null;
}

export const CUERPOS: Record<TipoCuerpo, {
  nombre: string; porque: string; diseno: [string, string][]; unidad: string;
  responsables: [string, string, string][];
}> = {
  rio: {
    nombre: "Quebrada o río",
    porque: "El agua corre, así que un vertimiento pasa como un pulso: la corriente lo diluye y se lo lleva, y en pocas horas el punto parece limpio. Una muestra semanal casi nunca lo encuentra.",
    diseno: [["Cómo se mide", "Sensores cada 1 a 5 minutos, con una estación arriba y otra abajo del tramo"], ["Además", "Medir caudal para calcular la carga; muestreador automático que se activa con la alarma"], ["Para emergentes", "Muestreadores pasivos que acumulan durante semanas"]],
    unidad: "Tramos de 300 a 700 metros, cada uno adoptado por un colegio o una junta.",
    responsables: [["Aguas negras", "Empresa de acueducto", "Cierre de conexiones erradas"], ["Escombros y basura", "Operador de aseo y alcaldía local", "Jornadas, acopio, rejilla y comparendos"], ["Vertimientos industriales", "Autoridad ambiental", "Control y sanción del vertimiento"]],
  },
  lago: {
    nombre: "Lago o embalse",
    porque: "El agua está quieta: el contaminante se queda, se acumula y se reparte por capas. El fondo puede quedarse sin oxígeno mientras la superficie se ve bien.",
    diseno: [["Cómo se mide", "Perfiles a varias profundidades sobre el punto más hondo y cerca de las entradas"], ["Además", "Boya con sensores a dos profundidades, disco Secchi y clorofila"], ["Desde el aire", "Imágenes Sentinel-2 para algas en lagos grandes"]],
    unidad: "Puntos fijos: el más hondo, cada entrada de agua y la salida.",
    responsables: [["Nutrientes y algas", "Autoridad ambiental", "Control de fuentes de nutrientes en la cuenca"], ["Aguas negras", "Empresa de acueducto o municipio", "Conexión y tratamiento"], ["Piscicultura en jaulas", "Autoridad ambiental", "Control de cargas y densidad"]],
  },
  humedal: {
    nombre: "Humedal",
    porque: "Agua quieta y poco profunda: lo que llega se asienta en el sedimento y se acumula por años, y el borde sufre rellenos con escombros.",
    diseno: [["Cómo se mide", "Polígonos alrededor del espejo de agua; muestras de agua y de sedimento"], ["Además", "Fotos periódicas del borde para detectar rellenos"], ["Para emergentes", "Análisis de sedimento"]],
    unidad: "Polígonos alrededor del espejo de agua.",
    responsables: [["Rellenos con escombros", "Autoridad ambiental y alcaldía local", "Retiro del relleno y sanción"], ["Aguas negras", "Empresa de acueducto", "Cierre de conexiones erradas"], ["Invasión del borde", "Entidad que administra el humedal", "Recuperación del borde"]],
  },
  subterranea: {
    nombre: "Agua subterránea",
    porque: "Se mueve muy lento y no se ve. Una fuente puede tardar años en aparecer en los pozos y décadas en irse.",
    diseno: [["Cómo se mide", "Pozos de monitoreo a distintas distancias de la fuente sospechosa"], ["Además", "Nivel y conductividad en el pozo; nitratos, hidrocarburos y bacterias en laboratorio"], ["Fuentes típicas", "Pozos sépticos, lixiviados, combustibles, cementerios, agroquímicos"]],
    unidad: "Pozos identificados con su código en el inventario de la autoridad ambiental.",
    responsables: [["Pozos sépticos", "Municipio y autoridad ambiental", "Conexión al alcantarillado o mantenimiento"], ["Combustibles", "Autoridad ambiental", "Control de tanques y remediación"], ["Lixiviados", "Autoridad ambiental", "Control del relleno o basurero"]],
  },
  costa: {
    nombre: "Costa o estuario",
    porque: "El agua se mezcla con el mar y cambia con las mareas: una descarga se nota más con la marea baja y se diluye con la alta.",
    diseno: [["Cómo se mide", "Muestreo a la misma hora de marea, cerca de la descarga y mar adentro"], ["Además", "Coliformes, hidrocarburos, nutrientes, metales y plaguicidas, como la REDCAM"], ["Tecnología", "Sondas resistentes a la sal y la corrosión"]],
    unidad: "Estaciones costeras fijas, como las de la REDCAM.",
    responsables: [["Aguas residuales", "Municipio y autoridad ambiental", "Cobertura de alcantarillado y tratamiento"], ["Hidrocarburos", "Autoridad ambiental", "Control de la actividad portuaria"], ["Basura en playas", "Municipio", "Limpieza y control"]],
  },
};

export const ORDEN_CUERPOS = Object.keys(CUERPOS) as TipoCuerpo[];

export function diasDesde(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
}

export function fueraDePlazo(c: { estado: Estado; estado_desde: string; plazo_dias: number }): boolean {
  return (c.estado === "reportado" || c.estado === "entregado" || c.estado === "en_ejecucion") && diasDesde(c.estado_desde) > c.plazo_dias;
}

export function codigo(numero: number): string {
  return "CV-" + String(numero).padStart(4, "0");
}

export function fmt(v: number, dec = 1): string {
  return v.toLocaleString("es-CO", { maximumFractionDigits: dec });
}
