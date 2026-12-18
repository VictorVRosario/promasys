"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Modulo } from "@/lib/modulos";

interface Props {
  modulos: (Modulo & { acceso: "lectura" | "edicion" })[];
  esAdmin: boolean;
  nombre: string;
  rol: string;
  cerrarSesion: () => Promise<void>;
  children: React.ReactNode;
}

export function Estructura({ modulos, esAdmin, nombre, rol, cerrarSesion, children }: Props) {
  const [abierto, setAbierto] = useState(false);
  const ruta = usePathname();
  const activo = (href: string) => (href === "/" ? ruta === "/" : ruta === href || ruta.startsWith(href + "/"));

  const enlace = (href: string, texto: string, extra?: React.ReactNode) => (
    <Link
      key={href}
      href={href}
      onClick={() => setAbierto(false)}
      className={`flex items-center justify-between rounded-md px-3 py-2 text-sm ${
        activo(href) ? "bg-white/15 font-semibold text-white" : "text-marca-50 hover:bg-white/10"
      }`}
    >
      <span>{texto}</span>
      {extra}
    </Link>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Barra superior en móvil */}
      <header className="no-imprimir sticky top-0 z-30 flex items-center justify-between bg-marca-700 px-4 py-3 text-white lg:hidden">
        <button
          type="button"
          aria-label="Abrir menú"
          onClick={() => setAbierto(true)}
          className="rounded p-1 hover:bg-white/10"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>
        <span className="font-bold tracking-tight">PROMASYS</span>
        <span className="w-8" />
      </header>

      {abierto && (
        <div className="no-imprimir fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setAbierto(false)} />
      )}

      <aside
        className={`no-imprimir fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-marca-700 text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          abierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-white/10 px-5 py-4">
          <Link href="/" onClick={() => setAbierto(false)} className="block">
            <div className="text-lg font-bold tracking-tight">PROMASYS</div>
            <div className="text-[11px] text-marca-100">Sistema de Gestión de Calidad · Steeltec</div>
          </Link>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {enlace("/", "Inicio")}
          <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-marca-100/70">
            Módulos
          </div>
          {modulos.map((m) =>
            enlace(
              m.href,
              m.nombre,
              m.acceso === "lectura" ? (
                <span className="rounded bg-white/15 px-1.5 text-[10px] uppercase">lectura</span>
              ) : undefined,
            ),
          )}
          {modulos.length === 0 && (
            <p className="px-3 text-xs text-marca-100">No tienes módulos asignados todavía.</p>
          )}
          {esAdmin && (
            <>
              <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-marca-100/70">
                Administración
              </div>
              {enlace("/admin/usuarios", "Usuarios y permisos")}
              {enlace("/admin/bitacora", "Bitácora de cambios")}
            </>
          )}
        </nav>
        <div className="border-t border-white/10 p-3 text-sm">
          <Link
            href="/mi-cuenta"
            onClick={() => setAbierto(false)}
            className="block rounded-md px-3 py-2 hover:bg-white/10"
          >
            <div className="truncate font-medium">{nombre}</div>
            <div className="text-xs text-marca-100">{rol}</div>
          </Link>
          <form action={cerrarSesion}>
            <button type="submit" className="w-full rounded-md px-3 py-2 text-left text-marca-50 hover:bg-white/10">
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
