import type { Metadata } from "next";
import { EditorCatalogo } from "@/components/catalogo/editor-catalogo";
import { EncabezadoPagina } from "@/components/ui";
import { NORMAS } from "@/lib/documental";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Requisitos de normas" };

export default async function PaginaRequisitos() {
  const { puedeEditar } = await requerirModulo("gestion_documental");
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("requisitos_norma").select("id, norma, clausula, descripcion").order("norma").order("clausula");
  // Orden natural de cláusulas (7.1.5 antes que 7.10)
  const filas = (data ?? []).sort(
    (a, b) => a.norma.localeCompare(b.norma) || a.clausula.localeCompare(b.clausula, undefined, { numeric: true }),
  );
  return (
    <>
      <EncabezadoPagina
        titulo="Requisitos ISO 9001 / AISC"
        subtitulo="Cláusulas que se pueden asociar a cada documento. Las de ISO 9001:2015 vienen cargadas; agrega las de AISC 207 que uses."
        migas={[{ titulo: "Gestión Documental", href: "/gestion-documental" }]}
      />
      <EditorCatalogo
        tabla="requisitos_norma"
        puedeEditar={puedeEditar}
        filas={filas}
        valoresNuevos={{ norma: "aisc_207" }}
        columnas={[
          {
            campo: "norma",
            titulo: "Norma",
            tipo: "seleccion",
            requerido: true,
            ancho: "w-40",
            opciones: Object.entries(NORMAS).map(([valor, texto]) => ({ valor, texto })),
          },
          { campo: "clausula", titulo: "Cláusula", requerido: true, ancho: "w-28" },
          { campo: "descripcion", titulo: "Descripción", requerido: true },
        ]}
      />
    </>
  );
}
