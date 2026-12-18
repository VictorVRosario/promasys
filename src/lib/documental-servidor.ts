import "server-only";
import type { Catalogos } from "@/components/documental/formulario-documento";
import { crearClienteServidor } from "@/lib/supabase/server";

/** Carga los catálogos que usa la ficha de documento (procesos, tipos, requisitos, puestos). */
export async function cargarCatalogosDocumentales(): Promise<Catalogos> {
  const supabase = await crearClienteServidor();
  const [procesos, tipos, requisitos, puestos] = await Promise.all([
    supabase.from("procesos").select("id, codigo, descripcion, responsable").order("codigo"),
    supabase.from("doc_tipos").select("id, codigo, descripcion, nivel").order("codigo"),
    supabase.from("requisitos_norma").select("id, norma, clausula, descripcion"),
    supabase.from("puestos").select("id, codigo, descripcion").eq("activo", true).order("descripcion"),
  ]);
  return {
    procesos: procesos.data ?? [],
    tipos: tipos.data ?? [],
    requisitos: (requisitos.data ?? []).sort((a, b) => a.clausula.localeCompare(b.clausula, undefined, { numeric: true })),
    puestos: puestos.data ?? [],
  };
}
