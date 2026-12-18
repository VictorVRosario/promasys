import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListaBitacora, type EntradaBitacora } from "@/components/bitacora/lista-bitacora";
import { ArchivosDocumento } from "@/components/documental/archivos-documento";
import { CambiosDocumento, type Cambio } from "@/components/documental/cambios-documento";
import { DistribucionDocumento, type Distribucion } from "@/components/documental/distribucion-documento";
import { FormularioDocumento } from "@/components/documental/formulario-documento";
import { Aviso, EncabezadoPagina, Insignia, PieAuditoria } from "@/components/ui";
import { cargarCatalogosDocumentales } from "@/lib/documental-servidor";
import { ESTATUS_DOC, NIVELES, colorEstatus, type Documento } from "@/lib/documental";
import { fechaHora } from "@/lib/formato";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Documento" };

export default async function PaginaDocumento({ params, searchParams }: PageProps<"/gestion-documental/documentos/[id]">) {
  const { puedeEditar } = await requerirModulo("gestion_documental");
  const { id } = await params;
  const { nuevo } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await crearClienteServidor();
  const [{ data: documento }, catalogos, { data: cambios }, { data: distribucion }, { data: bitacora }] = await Promise.all([
    supabase
      .from("documentos")
      .select(
        "*, creado:profiles!documentos_created_by_fkey(nombre, username), modificado:profiles!documentos_updated_by_fkey(nombre, username)",
      )
      .eq("id", id)
      .maybeSingle<Documento>(),
    cargarCatalogosDocumentales(),
    supabase
      .from("documento_cambios")
      .select("id, revision, fecha, descripcion, motivo, solicitado_por, creado:profiles!documento_cambios_created_by_fkey(nombre)")
      .eq("documento_id", id)
      .order("revision", { ascending: false })
      .order("fecha", { ascending: false })
      .overrideTypes<Cambio[], { merge: false }>(),
    supabase
      .from("documento_distribucion")
      .select("id, puesto_id, tipo_copia, copias, fecha_entrega, puesto:puestos(descripcion)")
      .eq("documento_id", id)
      .overrideTypes<Distribucion[], { merge: false }>(),
    supabase
      .from("bitacora")
      .select("id, tabla, registro_id, accion, cambios, fecha, usuario:profiles(nombre, username)")
      .eq("registro_id", id)
      .order("fecha", { ascending: false })
      .limit(100)
      .overrideTypes<EntradaBitacora[], { merge: false }>(),
  ]);

  if (!documento) notFound();

  // Para la bitácora: traducir ids de catálogos a nombres legibles
  const nombres: Record<string, string> = { ...ESTATUS_DOC };
  catalogos.procesos.forEach((p) => (nombres[p.id] = `${p.codigo} · ${p.descripcion}`));
  catalogos.tipos.forEach((t) => (nombres[t.id] = `${t.codigo} · ${t.descripcion}`));
  catalogos.puestos.forEach((p) => (nombres[p.id] = p.descripcion));
  catalogos.requisitos.forEach((r) => (nombres[r.id] = `${r.clausula} · ${r.descripcion}`));
  const tipo = catalogos.tipos.find((t) => t.id === documento.tipo_id);

  return (
    <>
      <EncabezadoPagina
        titulo={documento.codigo}
        subtitulo={
          <span className="flex flex-wrap items-center gap-2">
            {documento.descripcion}
            <Insignia color={colorEstatus(documento.estatus)}>{ESTATUS_DOC[documento.estatus]}</Insignia>
            <Insignia>Rev. {documento.revision}</Insignia>
            {tipo && <Insignia color="azul">{NIVELES[tipo.nivel]}</Insignia>}
          </span>
        }
        migas={[
          { titulo: "Gestión Documental", href: "/gestion-documental" },
          { titulo: "Maestro de documentos", href: "/gestion-documental/documentos" },
        ]}
      />
      {nuevo && (
        <div className="mb-4">
          <Aviso tipo="exito">Documento creado. Ahora puedes subir el archivo original y el PDF en la pestaña Documentos.</Aviso>
        </div>
      )}
      {!puedeEditar && (
        <div className="mb-4">
          <Aviso tipo="advertencia">Tienes acceso de solo lectura a este módulo.</Aviso>
        </div>
      )}
      <FormularioDocumento
        documento={documento}
        catalogos={catalogos}
        puedeEditar={puedeEditar}
        pestanas={[
          {
            clave: "archivos",
            titulo: "Documentos",
            contenido: (
              <ArchivosDocumento
                documentoId={documento.id}
                codigo={documento.codigo}
                original={{ path: documento.archivo_original_path, nombre: documento.archivo_original_nombre }}
                pdf={{ path: documento.archivo_pdf_path, nombre: documento.archivo_pdf_nombre }}
                puedeEditar={puedeEditar}
              />
            ),
          },
          {
            clave: "cambios",
            titulo: `Cambio documentos (${cambios?.length ?? 0})`,
            contenido: (
              <CambiosDocumento documentoId={documento.id} revisionActual={documento.revision} cambios={cambios ?? []} puedeEditar={puedeEditar} />
            ),
          },
          {
            clave: "distribucion",
            titulo: `Distribución (${distribucion?.length ?? 0})`,
            contenido: (
              <DistribucionDocumento documentoId={documento.id} filas={distribucion ?? []} puestos={catalogos.puestos} puedeEditar={puedeEditar} />
            ),
          },
          {
            clave: "bitacora",
            titulo: "Bitácora",
            contenido: <ListaBitacora entradas={bitacora ?? []} nombres={nombres} />,
          },
        ]}
      />
      <PieAuditoria
        creado={fechaHora(documento.created_at)}
        creadoPor={documento.creado?.username}
        modificado={fechaHora(documento.updated_at)}
        modificadoPor={documento.modificado?.username}
      />
    </>
  );
}
