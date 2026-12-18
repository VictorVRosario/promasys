import type { Metadata } from "next";
import Link from "next/link";
import { BotonImprimir } from "@/components/reportes/boton-imprimir";
import { EncabezadoReporte } from "@/components/reportes/encabezado-reporte";
import { EncabezadoPagina } from "@/components/ui";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Matriz de distribución" };

interface Fila {
  id: string;
  codigo: string;
  descripcion: string;
  revision: number;
  distribucion: { puesto_id: string; tipo_copia: "fisica" | "digital"; copias: number }[];
}

export default async function MatrizDistribucion() {
  await requerirModulo("gestion_documental");
  const supabase = await crearClienteServidor();
  const [{ data: docs }, { data: puestos }] = await Promise.all([
    supabase
      .from("documentos")
      .select("id, codigo, descripcion, revision, distribucion:documento_distribucion(puesto_id, tipo_copia, copias)")
      .neq("estatus", "obsoleto")
      .order("codigo")
      .overrideTypes<Fila[], { merge: false }>(),
    supabase.from("puestos").select("id, descripcion").order("descripcion"),
  ]);
  const filas = (docs ?? []).filter((d) => d.distribucion.length > 0);
  const usados = new Set(filas.flatMap((d) => d.distribucion.map((x) => x.puesto_id)));
  const columnas = (puestos ?? []).filter((p) => usados.has(p.id));

  return (
    <>
      <div className="no-imprimir">
        <EncabezadoPagina
          titulo="Matriz de distribución"
          subtitulo="D = copia digital, F = copia física (número de copias si es más de una). Solo documentos no obsoletos con distribución."
          migas={[{ titulo: "Gestión Documental", href: "/gestion-documental" }]}
          acciones={<BotonImprimir />}
        />
      </div>
      <EncabezadoReporte titulo="Matriz de distribución de documentos" />
      <div className="tarjeta overflow-x-auto">
        <table className="tabla text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-56 bg-slate-50">Documento</th>
              <th className="text-center">Rev.</th>
              {columnas.map((p) => (
                <th key={p.id} className="h-40 w-8 p-1 align-bottom">
                  <span className="inline-block whitespace-nowrap [writing-mode:vertical-rl] rotate-180 normal-case">{p.descripcion}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((d) => {
              const porPuesto = new Map(d.distribucion.map((x) => [x.puesto_id, x]));
              return (
                <tr key={d.id}>
                  <td className="sticky left-0 bg-white">
                    <Link href={`/gestion-documental/documentos/${d.id}`} className="font-medium hover:underline">
                      {d.codigo}
                    </Link>
                    <div className="text-slate-500">{d.descripcion}</div>
                  </td>
                  <td className="text-center">{d.revision}</td>
                  {columnas.map((p) => {
                    const x = porPuesto.get(p.id);
                    return (
                      <td key={p.id} className={`border-l border-slate-100 text-center font-semibold ${x ? "bg-marca-50 text-marca-700" : ""}`}>
                        {x ? `${x.tipo_copia === "fisica" ? "F" : "D"}${x.copias > 1 ? x.copias : ""}` : ""}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {filas.length === 0 && (
              <tr>
                <td colSpan={2 + columnas.length} className="py-8 text-center text-slate-400">
                  Todavía no hay distribución registrada. Agrégala en la pestaña Distribución de cada documento.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
