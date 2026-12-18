import type { Metadata } from "next";
import { EditorCatalogo } from "@/components/catalogo/editor-catalogo";
import { Aviso, EncabezadoPagina } from "@/components/ui";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Procesos" };

export default async function PaginaProcesos() {
  const { puedeEditar } = await requerirModulo("procesos_riesgos");
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("procesos").select("id, codigo, descripcion, responsable, estatus").order("codigo");
  return (
    <>
      <EncabezadoPagina
        titulo="Maestro de procesos (básico)"
        migas={[{ titulo: "Procesos y Riesgos", href: "/procesos-riesgos" }]}
      />
      <div className="mb-4">
        <Aviso>
          Versión mínima para clasificar documentos. La ficha completa (objetivo, alcance, indicadores, riesgos) llega con el
          módulo de Procesos y Riesgos.
        </Aviso>
      </div>
      <EditorCatalogo
        tabla="procesos"
        puedeEditar={puedeEditar}
        filas={data ?? []}
        valoresNuevos={{ estatus: "activo" }}
        columnas={[
          { campo: "codigo", titulo: "Código", requerido: true, ancho: "w-24" },
          { campo: "descripcion", titulo: "Descripción", requerido: true },
          { campo: "responsable", titulo: "Responsable" },
          {
            campo: "estatus",
            titulo: "Estatus",
            tipo: "seleccion",
            ancho: "w-32",
            opciones: [
              { valor: "activo", texto: "Activo" },
              { valor: "inactivo", texto: "Inactivo" },
            ],
          },
        ]}
      />
    </>
  );
}
