"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Aviso, Boton, Campo } from "@/components/ui";
import { mensajeError } from "@/lib/errores";
import { fecha } from "@/lib/formato";
import { crearClienteNavegador } from "@/lib/supabase/client";

export interface Cambio {
  id: string;
  revision: number;
  fecha: string;
  descripcion: string;
  motivo: string | null;
  solicitado_por: string | null;
  creado?: { nombre: string } | null;
}

interface Props {
  documentoId: string;
  revisionActual: number;
  cambios: Cambio[];
  puedeEditar: boolean;
}

function hoy() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });
}

/** Pestaña "Cambio Documentos": historial de revisiones del documento. */
export function CambiosDocumento({ documentoId, revisionActual, cambios, puedeEditar }: Props) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [nuevo, setNuevo] = useState({ revision: revisionActual + 1, fecha: hoy(), descripcion: "", motivo: "", solicitado_por: "" });
  const [actualizarDoc, setActualizarDoc] = useState(true);

  async function guardar() {
    if (!nuevo.descripcion.trim()) return setError("Describe el cambio.");
    setGuardando(true);
    setError(null);
    const supabase = crearClienteNavegador();
    const { error } = await supabase.from("documento_cambios").insert({
      documento_id: documentoId,
      revision: Number(nuevo.revision),
      fecha: nuevo.fecha,
      descripcion: nuevo.descripcion.trim(),
      motivo: nuevo.motivo.trim() || null,
      solicitado_por: nuevo.solicitado_por.trim() || null,
    });
    if (!error && actualizarDoc && Number(nuevo.revision) > revisionActual) {
      const r = await supabase
        .from("documentos")
        .update({ revision: Number(nuevo.revision), fecha_revision: nuevo.fecha })
        .eq("id", documentoId);
      if (r.error) setError(mensajeError(r.error));
    }
    setGuardando(false);
    if (error) return setError(mensajeError(error));
    setAbierto(false);
    setNuevo({ revision: Number(nuevo.revision) + 1, fecha: hoy(), descripcion: "", motivo: "", solicitado_por: "" });
    router.refresh();
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este registro de cambio?")) return;
    const supabase = crearClienteNavegador();
    const { error } = await supabase.from("documento_cambios").delete().eq("id", id);
    if (error) setError(mensajeError(error));
    else router.refresh();
  }

  return (
    <div className="space-y-3">
      {error && <Aviso tipo="error">{error}</Aviso>}
      {puedeEditar && !abierto && (
        <Boton variante="secundario" onClick={() => setAbierto(true)}>
          + Registrar cambio / nueva revisión
        </Boton>
      )}
      {abierto && (
        <div className="space-y-3 rounded-lg border border-marca-100 bg-marca-50/50 p-3">
          <div className="grid gap-3 sm:grid-cols-4">
            <Campo etiqueta="Revisión">
              <input className="input" type="number" min={0} value={nuevo.revision} onChange={(e) => setNuevo({ ...nuevo, revision: Number(e.target.value) })} />
            </Campo>
            <Campo etiqueta="Fecha">
              <input className="input" type="date" value={nuevo.fecha} onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })} />
            </Campo>
            <Campo etiqueta="Solicitado por" className="sm:col-span-2">
              <input className="input" value={nuevo.solicitado_por} onChange={(e) => setNuevo({ ...nuevo, solicitado_por: e.target.value })} />
            </Campo>
          </div>
          <Campo etiqueta="Descripción del cambio *">
            <textarea className="input min-h-20" value={nuevo.descripcion} onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} />
          </Campo>
          <Campo etiqueta="Motivo">
            <input className="input" value={nuevo.motivo} onChange={(e) => setNuevo({ ...nuevo, motivo: e.target.value })} />
          </Campo>
          {Number(nuevo.revision) > revisionActual && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={actualizarDoc} onChange={(e) => setActualizarDoc(e.target.checked)} />
              Actualizar el documento a revisión {nuevo.revision} (y su fecha de revisión)
            </label>
          )}
          <div className="flex gap-2">
            <Boton onClick={guardar} disabled={guardando}>
              {guardando ? "Guardando…" : "Guardar cambio"}
            </Boton>
            <Boton variante="fantasma" onClick={() => setAbierto(false)}>
              Cancelar
            </Boton>
          </div>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="tabla">
          <thead>
            <tr>
              <th className="w-16 text-center">Rev.</th>
              <th className="w-28">Fecha</th>
              <th>Descripción del cambio</th>
              <th className="hidden md:table-cell">Motivo</th>
              <th className="hidden md:table-cell">Solicitado por</th>
              <th className="hidden lg:table-cell">Registrado por</th>
              {puedeEditar && <th className="w-20" />}
            </tr>
          </thead>
          <tbody>
            {cambios.map((c) => (
              <tr key={c.id}>
                <td className="text-center font-medium">{c.revision}</td>
                <td className="whitespace-nowrap">{fecha(c.fecha)}</td>
                <td className="whitespace-pre-line">{c.descripcion}</td>
                <td className="hidden md:table-cell">{c.motivo}</td>
                <td className="hidden md:table-cell">{c.solicitado_por}</td>
                <td className="hidden text-xs text-slate-500 lg:table-cell">{c.creado?.nombre}</td>
                {puedeEditar && (
                  <td className="text-right">
                    <Boton variante="fantasma" className="text-red-600" onClick={() => eliminar(c.id)}>
                      Eliminar
                    </Boton>
                  </td>
                )}
              </tr>
            ))}
            {cambios.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400">
                  Sin cambios registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
