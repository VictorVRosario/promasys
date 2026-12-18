import type { Metadata } from "next";
import Link from "next/link";
import { BotonEnlace, EncabezadoPagina, Insignia } from "@/components/ui";
import { ESTATUS_DOC, NIVELES, TIPO_CONTROL, colorEstatus, type EstatusDoc } from "@/lib/documental";
import { fecha } from "@/lib/formato";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Maestro de documentos" };

interface FilaDoc {
  id: string;
  codigo: string;
  descripcion: string;
  revision: number;
  estatus: EstatusDoc;
  tipo_control: keyof typeof TIPO_CONTROL;
  fecha_vigencia: string | null;
  archivo_original_path: string | null;
  archivo_pdf_path: string | null;
  proceso: { codigo: string; descripcion: string } | null;
  tipo: { codigo: string; descripcion: string; nivel: number } | null;
}

export default async function PaginaDocumentos({ searchParams }: PageProps<"/gestion-documental/documentos">) {
  const { puedeEditar } = await requerirModulo("gestion_documental");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const proceso = typeof sp.proceso === "string" ? sp.proceso : "";
  const tipo = typeof sp.tipo === "string" ? sp.tipo : "";
  const estatus = typeof sp.estatus === "string" ? sp.estatus : "";
  const control = typeof sp.control === "string" ? sp.control : "";

  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from("documentos")
    .select(
      "id, codigo, descripcion, revision, estatus, tipo_control, fecha_vigencia, archivo_original_path, archivo_pdf_path, proceso:procesos(codigo, descripcion), tipo:doc_tipos(codigo, descripcion, nivel)",
    )
    .order("codigo");
  if (q) {
    const limpio = q.replace(/[,()]/g, " ");
    consulta = consulta.or(`codigo.ilike.%${limpio}%,descripcion.ilike.%${limpio}%`);
  }
  if (proceso) consulta = consulta.eq("proceso_id", proceso);
  if (tipo) consulta = consulta.eq("tipo_id", tipo);
  if (estatus) consulta = consulta.eq("estatus", estatus);
  if (control) consulta = consulta.eq("tipo_control", control);

  const [{ data: docs, error }, { data: procesos }, { data: tipos }] = await Promise.all([
    consulta.overrideTypes<FilaDoc[], { merge: false }>(),
    supabase.from("procesos").select("id, codigo, descripcion").order("codigo"),
    supabase.from("doc_tipos").select("id, codigo, descripcion").order("codigo"),
  ]);

  return (
    <>
      <EncabezadoPagina
        titulo="Maestro de documentos"
        subtitulo="Documentos y registros del SGC. Se registran ya aprobados."
        migas={[{ titulo: "Gestión Documental", href: "/gestion-documental" }]}
        acciones={puedeEditar && <BotonEnlace href="/gestion-documental/documentos/nuevo">+ Nuevo documento</BotonEnlace>}
      />

      <form className="tarjeta mb-4 grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-6">
        <input name="q" defaultValue={q} placeholder="Buscar código o descripción" className="input lg:col-span-2" />
        <select name="proceso" defaultValue={proceso} className="input">
          <option value="">Todos los procesos</option>
          {procesos?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.codigo} · {p.descripcion}
            </option>
          ))}
        </select>
        <select name="tipo" defaultValue={tipo} className="input">
          <option value="">Todos los tipos</option>
          {tipos?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.codigo} · {t.descripcion}
            </option>
          ))}
        </select>
        <select name="estatus" defaultValue={estatus} className="input">
          <option value="">Todos los estatus</option>
          {Object.entries(ESTATUS_DOC).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select name="control" defaultValue={control} className="input">
            <option value="">Doc. y registros</option>
            {Object.entries(TIPO_CONTROL).map(([v, t]) => (
              <option key={v} value={v}>
                {t}s
              </option>
            ))}
          </select>
          <button className="rounded-md bg-slate-700 px-3 text-sm text-white hover:bg-slate-800">Filtrar</button>
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error.message}</p>}

      <div className="tarjeta overflow-x-auto">
        <table className="tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción</th>
              <th className="hidden md:table-cell">Proceso</th>
              <th className="hidden md:table-cell">Tipo</th>
              <th className="text-center">Rev.</th>
              <th>Estatus</th>
              <th className="hidden lg:table-cell">Vigencia</th>
              <th className="hidden sm:table-cell">Archivos</th>
            </tr>
          </thead>
          <tbody>
            {docs?.map((d) => (
              <tr key={d.id} className="hover:bg-marca-50/50">
                <td className="whitespace-nowrap font-medium">
                  <Link href={`/gestion-documental/documentos/${d.id}`} className="text-marca-700 hover:underline">
                    {d.codigo}
                  </Link>
                </td>
                <td>
                  <Link href={`/gestion-documental/documentos/${d.id}`} className="hover:underline">
                    {d.descripcion}
                  </Link>
                  {d.tipo_control === "registro" && <span className="ml-2 text-xs text-slate-400">(registro)</span>}
                </td>
                <td className="hidden md:table-cell">{d.proceso?.codigo}</td>
                <td className="hidden md:table-cell" title={d.tipo ? NIVELES[d.tipo.nivel] : ""}>
                  {d.tipo?.descripcion}
                </td>
                <td className="text-center">{d.revision}</td>
                <td>
                  <Insignia color={colorEstatus(d.estatus)}>{ESTATUS_DOC[d.estatus]}</Insignia>
                </td>
                <td className="hidden whitespace-nowrap lg:table-cell">{fecha(d.fecha_vigencia)}</td>
                <td className="hidden space-x-1 sm:table-cell">
                  {d.archivo_original_path && <Insignia>Original</Insignia>}
                  {d.archivo_pdf_path && <Insignia color="rojo">PDF</Insignia>}
                </td>
              </tr>
            ))}
            {docs?.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-400">
                  No hay documentos con esos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">{docs?.length ?? 0} documento(s)</p>
    </>
  );
}
