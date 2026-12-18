import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui";
import { MODULOS, ROLES } from "@/lib/modulos";
import { requerirSesion } from "@/lib/sesion";
import { CambiarContrasena } from "./cambiar-contrasena";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function MiCuenta() {
  const { perfil, accesos } = await requerirSesion();
  return (
    <>
      <EncabezadoPagina titulo="Mi cuenta" />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="tarjeta space-y-2 p-4 text-sm">
          <div>
            <span className="etiqueta">Nombre</span>
            {perfil.nombre}
          </div>
          <div>
            <span className="etiqueta">Usuario</span>
            {perfil.username}
          </div>
          <div>
            <span className="etiqueta">Rol</span>
            {ROLES[perfil.rol]}
          </div>
          <div>
            <span className="etiqueta">Módulos</span>
            <ul className="list-inside list-disc">
              {MODULOS.filter((m) => accesos[m.clave]).map((m) => (
                <li key={m.clave}>
                  {m.nombre} ({accesos[m.clave] === "edicion" ? "edición" : "lectura"})
                </li>
              ))}
            </ul>
          </div>
        </section>
        <CambiarContrasena />
      </div>
    </>
  );
}
