import Link from "next/link";
import { EncabezadoPagina, Insignia } from "@/components/ui";
import { moduloPorClave, type ModuloClave, type OpcionMenu } from "@/lib/modulos";
import { requerirModulo } from "@/lib/sesion";

function Opcion({ o }: { o: OpcionMenu }) {
  if (!o.disponible) {
    return (
      <div className="flex items-center justify-between rounded-md border border-dashed border-slate-200 px-3 py-2.5 text-sm text-slate-400">
        {o.titulo}
        <Insignia>Próximamente</Insignia>
      </div>
    );
  }
  return (
    <Link
      href={o.href}
      className="block rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:border-marca-500 hover:text-marca-700"
    >
      {o.titulo}
    </Link>
  );
}

/** Página de entrada de un módulo, al estilo del menú por pestañas del FileMaker. */
export async function MenuModulo({ clave }: { clave: ModuloClave }) {
  const { puedeEditar } = await requerirModulo(clave);
  const modulo = moduloPorClave(clave);
  const mant = modulo.opciones.filter((o) => o.grupo !== "reportes");
  const rep = modulo.opciones.filter((o) => o.grupo === "reportes");
  return (
    <>
      <EncabezadoPagina
        titulo={modulo.nombre}
        subtitulo={modulo.descripcion}
        acciones={!puedeEditar ? <Insignia color="ambar">Solo lectura</Insignia> : undefined}
      />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="tarjeta p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Mantenimiento</h2>
          <div className="space-y-2">{mant.map((o) => <Opcion key={o.titulo} o={o} />)}</div>
        </section>
        {rep.length > 0 && (
          <section className="tarjeta p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Listas y reportes</h2>
            <div className="space-y-2">{rep.map((o) => <Opcion key={o.titulo} o={o} />)}</div>
          </section>
        )}
      </div>
    </>
  );
}
