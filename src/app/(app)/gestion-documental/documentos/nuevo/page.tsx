import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormularioDocumento } from "@/components/documental/formulario-documento";
import { EncabezadoPagina } from "@/components/ui";
import { cargarCatalogosDocumentales } from "@/lib/documental-servidor";
import { requerirModulo } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nuevo documento" };

export default async function NuevoDocumento() {
  const { puedeEditar } = await requerirModulo("gestion_documental");
  if (!puedeEditar) redirect("/gestion-documental/documentos");
  const catalogos = await cargarCatalogosDocumentales();
  return (
    <>
      <EncabezadoPagina
        titulo="Nuevo documento"
        subtitulo="Registra un documento ya aprobado. Después de crearlo podrás subir el original y el PDF."
        migas={[
          { titulo: "Gestión Documental", href: "/gestion-documental" },
          { titulo: "Maestro de documentos", href: "/gestion-documental/documentos" },
        ]}
      />
      <FormularioDocumento documento={null} catalogos={catalogos} puedeEditar />
    </>
  );
}
