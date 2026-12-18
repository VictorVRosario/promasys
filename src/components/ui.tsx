import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variante = "primario" | "secundario" | "peligro" | "fantasma";

const VARIANTES: Record<Variante, string> = {
  primario: "bg-marca-600 text-white hover:bg-marca-700 disabled:bg-marca-600/50",
  secundario: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50",
  peligro: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/50",
  fantasma: "text-slate-600 hover:bg-slate-100 disabled:opacity-50",
};

export function clasesBoton(variante: Variante = "primario", extra = "") {
  return `inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${VARIANTES[variante]} ${extra}`;
}

export function Boton({
  variante = "primario",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variante?: Variante }) {
  return <button type={type} className={clasesBoton(variante, className)} {...props} />;
}

export function BotonEnlace({
  variante = "primario",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link className={clasesBoton(variante, className)} {...props} />;
}

export function Campo({
  etiqueta,
  children,
  className = "",
  ayuda,
}: {
  etiqueta: string;
  children: ReactNode;
  className?: string;
  ayuda?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="etiqueta">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
    </label>
  );
}

export function EncabezadoPagina({
  titulo,
  subtitulo,
  acciones,
  migas,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  acciones?: ReactNode;
  migas?: { titulo: string; href: string }[];
}) {
  return (
    <div className="mb-5">
      {migas && migas.length > 0 && (
        <nav className="no-imprimir mb-1 text-xs text-slate-500">
          {migas.map((m, i) => (
            <span key={m.href}>
              {i > 0 && " / "}
              <Link href={m.href} className="hover:text-marca-700 hover:underline">
                {m.titulo}
              </Link>
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{titulo}</h1>
          {subtitulo && <div className="mt-0.5 text-sm text-slate-500">{subtitulo}</div>}
        </div>
        {acciones && <div className="no-imprimir flex flex-wrap gap-2">{acciones}</div>}
      </div>
    </div>
  );
}

export function Aviso({
  tipo = "info",
  children,
}: {
  tipo?: "info" | "error" | "exito" | "advertencia";
  children: ReactNode;
}) {
  const estilos = {
    info: "border-marca-100 bg-marca-50 text-marca-900",
    error: "border-red-200 bg-red-50 text-red-800",
    exito: "border-emerald-200 bg-emerald-50 text-emerald-800",
    advertencia: "border-amber-200 bg-amber-50 text-amber-900",
  }[tipo];
  return <div className={`rounded-md border px-3 py-2 text-sm ${estilos}`}>{children}</div>;
}

export function Insignia({ children, color = "slate" }: { children: ReactNode; color?: "slate" | "verde" | "ambar" | "rojo" | "azul" }) {
  const c = {
    slate: "bg-slate-100 text-slate-700",
    verde: "bg-emerald-100 text-emerald-800",
    ambar: "bg-amber-100 text-amber-800",
    rojo: "bg-red-100 text-red-800",
    azul: "bg-marca-100 text-marca-900",
  }[color];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${c}`}>{children}</span>;
}

/** Pie "Creado el … por … | Modificado el … por …" como en el FileMaker. */
export function PieAuditoria({
  creado,
  creadoPor,
  modificado,
  modificadoPor,
}: {
  creado?: string;
  creadoPor?: string | null;
  modificado?: string;
  modificadoPor?: string | null;
}) {
  return (
    <div className="mt-6 flex flex-col gap-1 border-t border-slate-200 pt-3 text-xs text-slate-500 sm:flex-row sm:justify-between">
      <span>
        Creado el: {creado ?? "—"} | Por: {creadoPor ?? "—"}
      </span>
      <span>
        Modificado el: {modificado ?? "—"} | Por: {modificadoPor ?? "—"}
      </span>
    </div>
  );
}
