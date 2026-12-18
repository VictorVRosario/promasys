import { fecha, fechaHora } from "@/lib/formato";

export interface EntradaBitacora {
  id: number;
  tabla: string;
  registro_id: string | null;
  accion: "INSERT" | "UPDATE" | "DELETE";
  cambios: Record<string, unknown> | null;
  fecha: string;
  usuario: { nombre: string; username: string } | null;
}

/** Nombres legibles de columnas y tablas para mostrar en la bitácora. */
const ETIQUETAS: Record<string, string> = {
  codigo: "Código",
  descripcion: "Descripción",
  proceso_id: "Proceso",
  tipo_id: "Tipo",
  estatus: "Estatus",
  requisito_iso_id: "Requisito ISO",
  requisito_aisc_id: "Requisito AISC",
  revision: "Revisión",
  fecha_vigencia: "Fecha vigencia",
  fecha_aprobacion: "Fecha aprobación",
  fecha_revision: "Fecha revisión",
  elaborado_por_id: "Elaborado por",
  verificado_por_id: "Verificado por",
  aprobado_por_id: "Aprobado por",
  tipo_control: "Tipo de control",
  aplica_aisc: "Aplica AISC",
  area_archivo_id: "Área archivo",
  tipo_archivo: "Tipo archivo",
  destino: "Destino",
  retencion: "Retención",
  notas: "Notas",
  archivo_original_nombre: "Archivo original",
  archivo_pdf_nombre: "Archivo PDF",
  puesto_id: "Puesto",
  tipo_copia: "Tipo de copia",
  copias: "Copias",
  fecha_entrega: "Fecha entrega",
  fecha: "Fecha",
  motivo: "Motivo",
  solicitado_por: "Solicitado por",
  nombre: "Nombre",
  username: "Usuario",
  rol: "Rol",
  activo: "Activo",
  cargo: "Cargo",
  email: "Correo",
  modulo: "Módulo",
  acceso: "Acceso",
  nivel: "Nivel",
  norma: "Norma",
  clausula: "Cláusula",
  responsable: "Responsable",
};

export const TABLAS: Record<string, string> = {
  documentos: "Documento",
  documento_cambios: "Cambio de documento",
  documento_distribucion: "Distribución",
  doc_tipos: "Tipo de documento",
  requisitos_norma: "Requisito de norma",
  procesos: "Proceso",
  puestos: "Puesto",
  profiles: "Usuario",
  module_permissions: "Permiso de módulo",
};

const OCULTAS = new Set(["id", "documento_id", "user_id", "archivo_original_path", "archivo_pdf_path"]);
const ACCION = { INSERT: "Creó", UPDATE: "Modificó", DELETE: "Eliminó" };

function valor(v: unknown, nombres: Record<string, string>): string {
  if (v === null || v === undefined || v === "") return "(vacío)";
  if (typeof v === "boolean") return v ? "Sí" : "No";
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return fecha(s);
  return nombres[s] ?? s;
}

/**
 * Muestra la bitácora de un registro. `nombres` traduce ids (uuid) a texto legible,
 * por ejemplo el id de un puesto a su descripción.
 */
export function ListaBitacora({
  entradas,
  nombres = {},
  mostrarTabla = true,
}: {
  entradas: EntradaBitacora[];
  nombres?: Record<string, string>;
  mostrarTabla?: boolean;
}) {
  if (entradas.length === 0) return <p className="py-4 text-center text-sm text-slate-400">Sin cambios registrados.</p>;
  return (
    <ol className="space-y-3">
      {entradas.map((e) => {
        const campos = Object.entries(e.cambios ?? {}).filter(([k]) => !OCULTAS.has(k));
        return (
          <li key={e.id} className="rounded-md border border-slate-200 p-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
              <span>
                <strong className="text-slate-700">{e.usuario?.nombre ?? "Sistema"}</strong> · {ACCION[e.accion]}{" "}
                {mostrarTabla && (TABLAS[e.tabla] ?? e.tabla).toLowerCase()}
              </span>
              <span>{fechaHora(e.fecha)}</span>
            </div>
            {e.accion === "UPDATE" ? (
              <ul className="mt-1.5 space-y-0.5">
                {campos.map(([k, v]) => {
                  const c = v as { antes: unknown; despues: unknown };
                  return (
                    <li key={k} className="break-words">
                      <span className="font-medium">{ETIQUETAS[k] ?? k}:</span>{" "}
                      <span className="text-red-700 line-through decoration-red-300">{valor(c.antes, nombres)}</span> →{" "}
                      <span className="text-emerald-700">{valor(c.despues, nombres)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 break-words text-xs text-slate-600">
                {campos
                  .filter(([, v]) => v !== null && v !== "" && v !== false)
                  .slice(0, 8)
                  .map(([k, v]) => `${ETIQUETAS[k] ?? k}: ${valor(v, nombres)}`)
                  .join(" · ")}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
