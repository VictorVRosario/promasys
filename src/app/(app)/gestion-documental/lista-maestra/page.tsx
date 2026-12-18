import type { Metadata } from "next";
import Link from "next/link";
import { BotonImprimir } from "@/components/reportes/boton-imprimir";
import { EncabezadoReporte } from "@/components/reportes/encabezado-reporte";
import { EncabezadoPagina } from "@/components/ui";
import { DESTINO, ESTATUS_DOC, NIVELES, TIPO_ARCHIVO, type EstatusDoc } from "@/lib/documental";
import { fecha } from "@/lib/formato";
import { requerirModulo } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lista maestra" };

type Vista = "documentos" | "registros" | "tipos";

const TITULOS: Record<Vista, string> = {
  documentos: "Lista maestra de documentos por proceso",
  registros: "Lista maestra de registros por proceso",
  tipos: "Lista maestra por tipo de documento",
};

interface Fila {
  id: string;
  codigo: string;
  descripcion: string;
  revision: number;
  estatus: EstatusDoc;
  fecha_aprobacion: string | null;
  fecha_vigencia: string | null;
  tipo_archivo: keyof typeof TIPO_ARCHIVO | null;
  destino: keyof typeof DESTINO | null;
  retencion: string | null;
  aplica_aisc: boolean;
  proceso: { codigo: string; descripcion: string } | null;
  tipo: { codigo: string; descripcion: string; nivel: number } | null;
  area: { descripcion: string } | null;
  req_iso: { clausula: string } | null;
  req_aisc: { clausula: string } | null;
}

export default async function ListaMaestra({ searchParams }: PageProps<"/gestion-documental/lista-maestra">) {
  await requerirModulo("gestion_documental");
  const sp = await searchParams;
  const vista: Vista = sp.vista === "registros" || sp.vista === "tipos" ? sp.vista : "documentos";
  const conObsoletos = sp.obsoletos === "1";

  const supabase = await crearClienteServidor();
  let q = supabase
    .from("documentos")
    .select(
      "id, codigo, descripcion, revision, estatus, fecha_aprobacion, fecha_vigencia, tipo_archivo, destino, retencion, aplica_aisc, " +
        "proceso:procesos(codigo, descripcion), tipo:doc_tipos(codigo, descripcion, nivel), " +
        "area:puestos!documentos_area_archivo_id_fkey(descripcion), " +
        "req_iso:requisitos_norma!documentos_requisito_iso_id_fkey(clausula), req_aisc:requisitos_norma!documentos_requisito_aisc_id_fkey(clausula)",
    )
    .order("codigo");
  if (vista === "documentos") q = q.eq("tipo_control", "documento");
  if (vista === "registros") q = q.eq("tipo_control", "registro");
  if (!conObsoletos) q = q.neq("estatus", "obsoleto");
  const { data, error } = await q.overrideTypes<Fila[], { merge: false }>();
  const filas = data ?? [];

  // Agrupar por proceso o por tipo
  const grupos = new Map<string, { titulo: string; orden: string; filas: Fila[] }>();
  for (const f of filas) {
    const [clave, titulo, orden] =
      vista === "tipos"
        ? [f.tipo?.codigo ?? "—", f.tipo ? `${f.tipo.codigo} · ${f.tipo.descripcion} (${NIVELES[f.tipo.nivel]})` : "Sin tipo", `${f.tipo?.nivel ?? 9}${f.tipo?.codigo ?? "zz"}`]
        : [f.proceso?.codigo ?? "—", f.proceso ? `${f.proceso.codigo} · ${f.proceso.descripcion}` : "Sin proceso", f.proceso?.codigo ?? "zzz"];
    if (!grupos.has(clave)) grupos.set(clave, { titulo, orden, filas: [] });
    grupos.get(clave)!.filas.push(f);
  }
  const ordenados = [...grupos.values()].sort((a, b) => a.orden.localeCompare(b.orden));
  const enlace = (v: Vista, obs = conObsoletos) => `/gestion-documental/lista-maestra?vista=${v}${obs ? "&obsoletos=1" : ""}`;

  return (
    <>
      <div className="no-imprimir">
        <EncabezadoPagina
          titulo={TITULOS[vista]}
          subtitulo={`${filas.length} ${vista === "registros" ? "registros" : "documentos"}${conObsoletos ? " (incluye obsoletos)" : " vigentes y en proceso"}`}
          migas={[{ titulo: "Gestión Documental", href: "/gestion-documental" }]}
          acciones={<BotonImprimir />}
        />
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {(Object.keys(TITULOS) as Vista[]).map((v) => (
            <Link
              key={v}
              href={enlace(v)}
              className={`rounded-full px-3 py-1 ${v === vista ? "bg-marca-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}
            >
              {v === "documentos" ? "Documentos x proceso" : v === "registros" ? "Registros x proceso" : "Por tipo"}
            </Link>
          ))}
          <Link href={enlace(vista, !conObsoletos)} className="rounded-full px-3 py-1 text-marca-700 hover:underline">
            {conObsoletos ? "Ocultar obsoletos" : "Incluir obsoletos"}
          </Link>
        </div>
      </div>

      <EncabezadoReporte titulo={TITULOS[vista]} />
      {error && <p className="text-sm text-red-600">{error.message}</p>}

      <div className="tarjeta overflow-x-auto">
        <table className="tabla text-xs sm:text-sm">
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción</th>
              {vista === "tipos" ? <th>Proceso</th> : <th>Tipo</th>}
              <th className="text-center">Rev.</th>
              {vista === "registros" ? (
                <>
                  <th>Responsable archivo</th>
                  <th>Archivo</th>
                  <th>Retención</th>
                  <th>Destino</th>
                </>
              ) : (
                <>
                  <th>Aprobación</th>
                  <th>Vigencia</th>
                  <th>ISO 9001</th>
                  <th>AISC</th>
                </>
              )}
              <th>Estatus</th>
            </tr>
          </thead>
          {ordenados.map((g) => (
            <tbody key={g.titulo}>
              <tr>
                <td colSpan={9} className="bg-slate-100 font-semibold text-slate-700">
                  {g.titulo} <span className="font-normal text-slate-400">({g.filas.length})</span>
                </td>
              </tr>
              {g.filas.map((f) => (
                <tr key={f.id}>
                  <td className="whitespace-nowrap font-medium">
                    <Link href={`/gestion-documental/documentos/${f.id}`} className="hover:underline">
                      {f.codigo}
                    </Link>
                  </td>
                  <td>{f.descripcion}</td>
                  <td>{vista === "tipos" ? f.proceso?.codigo : f.tipo?.descripcion}</td>
                  <td className="text-center">{f.revision}</td>
                  {vista === "registros" ? (
                    <>
                      <td>{f.area?.descripcion}</td>
                      <td>{f.tipo_archivo ? TIPO_ARCHIVO[f.tipo_archivo] : ""}</td>
                      <td>{f.retencion}</td>
                      <td>{f.destino ? DESTINO[f.destino] : ""}</td>
                    </>
                  ) : (
                    <>
                      <td className="whitespace-nowrap">{fecha(f.fecha_aprobacion)}</td>
                      <td className="whitespace-nowrap">{fecha(f.fecha_vigencia)}</td>
                      <td>{f.req_iso?.clausula}</td>
                      <td>{f.req_aisc?.clausula ?? (f.aplica_aisc ? "Sí" : "")}</td>
                    </>
                  )}
                  <td>{ESTATUS_DOC[f.estatus]}</td>
                </tr>
              ))}
            </tbody>
          ))}
          {ordenados.length === 0 && (
            <tbody>
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400">
                  No hay documentos para esta lista.
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </>
  );
}
