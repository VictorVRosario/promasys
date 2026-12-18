import type { Metadata } from "next";
import { ListaBitacora, TABLAS, type EntradaBitacora } from "@/components/bitacora/lista-bitacora";
import { EncabezadoPagina } from "@/components/ui";
import { requerirAdmin } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Bitácora de cambios" };

export default async function PaginaBitacora({ searchParams }: PageProps<"/admin/bitacora">) {
  await requerirAdmin();
  const { tabla } = await searchParams;
  const supabase = await crearClienteServidor();
  let q = supabase
    .from("bitacora")
    .select("id, tabla, registro_id, accion, cambios, fecha, usuario:profiles(nombre, username)")
    .order("fecha", { ascending: false })
    .limit(200);
  if (typeof tabla === "string" && tabla) q = q.eq("tabla", tabla);
  const { data } = await q.overrideTypes<EntradaBitacora[], { merge: false }>();

  return (
    <>
      <EncabezadoPagina titulo="Bitácora de cambios" subtitulo="Últimos 200 cambios en el sistema: quién, qué y cuándo." />
      <form className="mb-4 flex gap-2">
        <select name="tabla" defaultValue={typeof tabla === "string" ? tabla : ""} className="input max-w-xs">
          <option value="">Todas las tablas</option>
          {Object.entries(TABLAS).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <button className="rounded-md bg-slate-700 px-3 text-sm text-white">Filtrar</button>
      </form>
      <div className="tarjeta p-4">
        <ListaBitacora entradas={data ?? []} />
      </div>
    </>
  );
}
