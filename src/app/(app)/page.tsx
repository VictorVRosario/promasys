import Link from "next/link";
import { Aviso, EncabezadoPagina } from "@/components/ui";
import { MODULOS } from "@/lib/modulos";
import { requerirSesion } from "@/lib/sesion";

export default async function Inicio({ searchParams }: PageProps<"/">) {
  const { perfil, accesos } = await requerirSesion();
  const { sin_acceso } = await searchParams;
  const visibles = MODULOS.filter((m) => accesos[m.clave]);

  return (
    <>
      <EncabezadoPagina titulo={`Hola, ${perfil.nombre.split(" ")[0]}`} subtitulo="Gestión de sistemas integrados · ISO 9001:2015 · AISC 207" />
      {sin_acceso && (
        <div className="mb-4">
          <Aviso tipo="advertencia">No tienes acceso a esa sección. Si lo necesitas, pídelo al administrador.</Aviso>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibles.map((m) => (
          <Link key={m.clave} href={m.href} className="tarjeta block p-5 transition hover:border-marca-500 hover:shadow">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">{m.nombre}</h2>
              {accesos[m.clave] === "lectura" && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">solo lectura</span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">{m.descripcion}</p>
            <p className="mt-3 text-xs text-marca-700">
              {m.opciones.filter((o) => o.disponible).length} de {m.opciones.length} opciones disponibles
            </p>
          </Link>
        ))}
        {visibles.length === 0 && (
          <Aviso>Todavía no tienes módulos asignados. El administrador puede dártelos en Usuarios y permisos.</Aviso>
        )}
      </div>
    </>
  );
}
