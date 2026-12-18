/** Etiquetas y tipos compartidos del módulo Gestión Documental. */

export const NIVELES: Record<number, string> = {
  1: "Nivel 1 - Manuales y políticas",
  2: "Nivel 2 - Procedimientos",
  3: "Nivel 3 - Instructivos",
  4: "Nivel 4 - Registros",
};

export const ESTATUS_DOC = {
  en_proceso: "En proceso",
  vigente: "Vigente",
  obsoleto: "Obsoleto",
} as const;
export type EstatusDoc = keyof typeof ESTATUS_DOC;

export const TIPO_CONTROL = { documento: "Documento", registro: "Registro" } as const;
export const TIPO_ARCHIVO = { fisico: "Físico", digital: "Digital", fisico_digital: "Físico/Digital" } as const;
export const DESTINO = { permanente: "Permanente", archivo_inactivo: "Archivo inactivo", destruccion: "Destrucción" } as const;
export const NORMAS = { iso_9001: "ISO 9001:2015", aisc_207: "AISC 207" } as const;
export const RETENCION_SUGERIDA = ["Continuo", "1 año", "2 años", "3 años", "5 años", "Vida del proyecto"];

export interface Catalogo {
  id: string;
  codigo: string | null;
  descripcion: string;
}
export interface TipoDoc extends Catalogo {
  nivel: number;
}
export interface Requisito {
  id: string;
  norma: keyof typeof NORMAS;
  clausula: string;
  descripcion: string;
}

export interface Documento {
  id: string;
  codigo: string;
  descripcion: string;
  proceso_id: string | null;
  tipo_id: string | null;
  estatus: EstatusDoc;
  requisito_iso_id: string | null;
  requisito_aisc_id: string | null;
  revision: number;
  fecha_vigencia: string | null;
  fecha_aprobacion: string | null;
  fecha_revision: string | null;
  elaborado_por_id: string | null;
  verificado_por_id: string | null;
  aprobado_por_id: string | null;
  tipo_control: keyof typeof TIPO_CONTROL;
  aplica_aisc: boolean;
  area_archivo_id: string | null;
  tipo_archivo: keyof typeof TIPO_ARCHIVO | null;
  destino: keyof typeof DESTINO | null;
  retencion: string | null;
  notas: string | null;
  archivo_original_path: string | null;
  archivo_original_nombre: string | null;
  archivo_pdf_path: string | null;
  archivo_pdf_nombre: string | null;
  created_at: string;
  updated_at: string;
  creado?: { nombre: string; username: string } | null;
  modificado?: { nombre: string; username: string } | null;
}

export function colorEstatus(e: EstatusDoc) {
  return e === "vigente" ? "verde" : e === "en_proceso" ? "ambar" : "rojo";
}
