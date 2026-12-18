import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { ModuloClave, Rol } from "@/lib/modulos";

export interface Perfil {
  id: string;
  username: string;
  nombre: string;
  cargo: string | null;
  email: string | null;
  rol: Rol;
  activo: boolean;
}

export type Acceso = "lectura" | "edicion";

export interface Sesion {
  perfil: Perfil;
  /** Acceso efectivo por módulo (admin y coordinador tienen edición en todos). */
  accesos: Partial<Record<ModuloClave, Acceso>>;
}

const TODOS: ModuloClave[] = [
  "gestion_documental",
  "procesos_riesgos",
  "gestion_humana",
  "acciones_auditoria",
  "proveedores",
];

/** Lee el usuario actual, su perfil y sus permisos. Se cachea por petición. */
export const obtenerSesion = cache(async (): Promise<Sesion | null> => {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, username, nombre, cargo, email, rol, activo")
    .eq("id", user.id)
    .single<Perfil>();
  if (!perfil || !perfil.activo) return null;

  const accesos: Sesion["accesos"] = {};
  if (perfil.rol === "admin" || perfil.rol === "coordinador_sgc") {
    TODOS.forEach((m) => (accesos[m] = "edicion"));
  } else {
    const { data: permisos } = await supabase
      .from("module_permissions")
      .select("modulo, acceso")
      .eq("user_id", user.id);
    (permisos ?? []).forEach((p: { modulo: ModuloClave; acceso: Acceso }) => {
      accesos[p.modulo] = p.acceso;
    });
  }
  return { perfil, accesos };
});

/** Para páginas: exige sesión activa. */
export async function requerirSesion(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/auth/salir?motivo=inactivo");
  return sesion;
}

/** Para páginas de un módulo: exige al menos lectura. Devuelve si puede editar. */
export async function requerirModulo(modulo: ModuloClave) {
  const sesion = await requerirSesion();
  const acceso = sesion.accesos[modulo];
  if (!acceso) redirect("/?sin_acceso=" + modulo);
  return { sesion, puedeEditar: acceso === "edicion" };
}

export async function requerirAdmin(): Promise<Sesion> {
  const sesion = await requerirSesion();
  if (sesion.perfil.rol !== "admin") redirect("/?sin_acceso=admin");
  return sesion;
}
