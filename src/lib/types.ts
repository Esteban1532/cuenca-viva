export type TipoCuerpo = "rio" | "lago" | "humedal" | "subterranea" | "costa";

export type TipoProblema =
  | "aguas_negras" | "escombros" | "residuos" | "hidrocarburos" | "quimicos" | "metales"
  | "emergentes" | "termica" | "sedimentos" | "nutrientes" | "microbiologica" | "organica";

export type Estado = "reportado" | "entregado" | "en_ejecucion" | "cerrado" | "verificado";

export type Rol = "ciudadano" | "gestor" | "admin";

export interface Perfil {
  id: string;
  nombre: string | null;
  rol: Rol;
  institucion: string | null;
}

export interface CuerpoAgua {
  id: string;
  nombre: string;
  tipo: TipoCuerpo;
  ubicacion: string | null;
  lat: number;
  lng: number;
  zoom: number;
}

export interface Tramo {
  id: string;
  cuerpo_id: string;
  nombre: string;
  orden: number;
}

export interface Entidad {
  id: string;
  nombre: string;
  descripcion: string | null;
  contacto: string | null;
}

export interface Responsable {
  id: string;
  cuerpo_id: string;
  tipo_problema: TipoProblema;
  entidad_id: string;
  plazo_dias: number;
}

export interface Caso {
  id: string;
  numero: number;
  cuerpo_id: string;
  tramo_id: string | null;
  tipo_problema: TipoProblema;
  descripcion: string;
  lat: number | null;
  lng: number | null;
  distancia: number;
  recurrencia: number;
  lluvia: boolean;
  estado: Estado;
  entidad_id: string | null;
  plazo_dias: number;
  prioridad: number;
  foto_url: string | null;
  origen: "reporte" | "medicion" | "whatsapp";
  creado_por: string | null;
  estado_desde: string;
  created_at: string;
  demo?: boolean;
}

export interface EventoCaso {
  id: string;
  caso_id: string;
  estado: Estado;
  nota: string | null;
  created_at: string;
}

export interface Hallazgo {
  nivel: "alerta" | "atencion" | "seguimiento";
  texto: string;
  tipo: TipoProblema;
}

export interface Medicion {
  id: string;
  cuerpo_id: string;
  punto: string;
  lat: number | null;
  lng: number | null;
  origen: "sensor" | "kit" | "laboratorio";
  ph: number | null;
  od: number | null;
  cond: number | null;
  cond_ref: number | null;
  turb: number | null;
  turb_ref: number | null;
  amonio: number | null;
  dtemp: number | null;
  lluvia: boolean;
  observaciones: string[];
  analisis: string | null;
  resultado: string | null;
  hallazgos: Hallazgo[];
  created_at: string;
  demo?: boolean;
}
