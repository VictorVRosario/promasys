"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Aviso, Boton } from "@/components/ui";
import type { Catalogo } from "@/lib/documental";
import { mensajeError } from "@/lib/errores";
import { fecha } from "@/lib/formato";
import { crearClienteNavegador } from "@/lib/supabase/client";

export interface Distribucion {
  id: string;
  puesto_id: string;
  tipo_copia: "fisica" | "digital";
  copias: number;
  fecha_entrega: string | null;
  puesto: { descripcion: string } | null;
}

interface Props {
  documentoId: string;
  filas: Distribucion[];
  puestos: Catalogo[];
  puedeEditar: boolean;
}

/** Pestaña "Distribución": a qué puestos se entrega el documento y en qué forma. */
export function DistribucionDocumento({ documentoId, filas, puestos, puedeEditar }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState({ puesto_id: "", tipo_copia: "digital", copias: 1, fecha_entrega: "" });
  const usados = new Set(filas.map((f) => f.puesto_id));
  const disponibles = puestos.filter((p) => !usados.has(p.id));

  async function agregar() {
    if (!nuevo.puesto_id) return setError("Selecciona un puesto.");
    setError(null);
    const supabase = crearClienteNavegador();
    const { error } = await supabase.from("documento_distribucion").insert({
      documento_id: documentoId,
      puesto_id: nuevo.puesto_id,
      tipo_copia: nuevo.tipo_copia,
      copias: Number(nuevo.copias) || 1,
      fecha_entrega: nuevo.fecha_entrega || null,
    });
    if (error) return setError(mensajeError(error));
    setNuevo({ ...nuevo, puesto_id: "" });
    router.refresh();
  }

  async function quitar(id: string) {
    const supabase = crearClienteNavegador();
    const { error } = await supabase.from("documento_distribucion").delete().eq("id", id);
    if (error) setError(mensajeError(error));
    else router.refresh();
  }

  return (
    <div className="space-y-3">
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="overflow-x-auto">
        <table className="tabla">
          <thead>
            <tr>
              <th>Puesto</th>
              <th className="w-32">Copia</th>
              <th className="w-24 text-center">Copias</th>
              <th className="w-36">Fecha entrega</th>
              {puedeEditar && <th className="w-24" />}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.id}>
                <td>{f.puesto?.descripcion}</td>
                <td>{f.tipo_copia === "fisica" ? "Física" : "Digital"}</td>
                <td className="text-center">{f.copias}</td>
                <td>{fecha(f.fecha_entrega)}</td>
                {puedeEditar && (
                  <td className="text-right">
                    <Boton variante="fantasma" className="text-red-600" onClick={() => quitar(f.id)}>
                      Quitar
                    </Boton>
                  </td>
                )}
              </tr>
            ))}
            {puedeEditar && (
              <tr className="bg-slate-50">
                <td>
                  <select className="input" value={nuevo.puesto_id} onChange={(e) => setNuevo({ ...nuevo, puesto_id: e.target.value })}>
                    <option value="">{disponibles.length ? "Agregar puesto…" : "No hay más puestos (créalos en Gestión Humana)"}</option>
                    {disponibles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.descripcion}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <select className="input" value={nuevo.tipo_copia} onChange={(e) => setNuevo({ ...nuevo, tipo_copia: e.target.value })}>
                    <option value="digital">Digital</option>
                    <option value="fisica">Física</option>
                  </select>
                </td>
                <td>
                  <input className="input text-center" type="number" min={1} value={nuevo.copias} onChange={(e) => setNuevo({ ...nuevo, copias: Number(e.target.value) })} />
                </td>
                <td>
                  <input className="input" type="date" value={nuevo.fecha_entrega} onChange={(e) => setNuevo({ ...nuevo, fecha_entrega: e.target.value })} />
                </td>
                <td className="text-right">
                  <Boton onClick={agregar}>Agregar</Boton>
                </td>
              </tr>
            )}
            {!puedeEditar && filas.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-400">
                  Sin distribución registrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
