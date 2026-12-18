import type { Metadata } from "next";
import { EditorCatalogo } from "@/components/catalogo/editor-catalogo";
import { EncabezadoPagina } from "@/components/ui";
import { NIVELES } from "@/lib/documental";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tipos de documento" };

export default async function PaginaTipos() {
  const { puedeEditar } = await requerirModulo("gestion_documental");
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("doc_tipos").select("id, codigo, descripcion, nivel, activo").order("nivel").order("codigo");
  return (
    <>
      <EncabezadoPagina
        titulo="Tipos de documento"
        subtitulo="El código del tipo forma parte del código del documento (ej. ST-FO-AC-001)."
        migas={[{ titulo: "Gestión Documental", href: "/gestion-documental" }]}
      />
      <EditorCatalogo
        tabla="doc_tipos"
        puedeEditar={puedeEditar}
        filas={data ?? []}
        valoresNuevos={{ activo: true, nivel: 4 }}
        columnas={[
          { campo: "codigo", titulo: "Código", requerido: true, ancho: "w-28" },
          { campo: "descripcion", titulo: "Descripción", requerido: true },
          {
            campo: "nivel",
            titulo: "Nivel",
            tipo: "seleccion",
            requerido: true,
            opciones: Object.entries(NIVELES).map(([valor, texto]) => ({ valor, texto })),
          },
          { campo: "activo", titulo: "Activo", tipo: "si_no", ancho: "w-20" },
        ]}
      />
    </>
  );
}
