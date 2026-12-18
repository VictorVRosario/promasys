import type { Metadata } from "next";
import { EditorCatalogo } from "@/components/catalogo/editor-catalogo";
import { Aviso, EncabezadoPagina } from "@/components/ui";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Puestos" };

export default async function PaginaPuestos() {
  const { puedeEditar } = await requerirModulo("gestion_humana");
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("puestos").select("id, codigo, descripcion, activo").order("descripcion");
  return (
    <>
      <EncabezadoPagina titulo="Puestos (básico)" migas={[{ titulo: "Gestión Humana", href: "/gestion-humana" }]} />
      <div className="mb-4">
        <Aviso>
          Se usan en Gestión Documental (elaborado, verificado, aprobado, área de archivo y distribución). La ficha completa
          del puesto (competencias, descripción, documentos) llega con el módulo de Gestión Humana.
        </Aviso>
      </div>
      <EditorCatalogo
        tabla="puestos"
        puedeEditar={puedeEditar}
        filas={data ?? []}
        valoresNuevos={{ activo: true }}
        columnas={[
          { campo: "codigo", titulo: "Código", ancho: "w-36" },
          { campo: "descripcion", titulo: "Puesto", requerido: true },
          { campo: "activo", titulo: "Activo", tipo: "si_no", ancho: "w-20" },
        ]}
      />
    </>
  );
}
