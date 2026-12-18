import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui";
import type { ModuloClave } from "@/lib/modulos";
import { requerirAdmin } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { FilaUsuario, NuevoUsuario, type UsuarioFila } from "./formularios";

export const metadata: Metadata = { title: "Usuarios y permisos" };

export default async function PaginaUsuarios() {
  const sesion = await requerirAdmin();
  const supabase = await crearClienteServidor();
  const [{ data: perfiles }, { data: permisos }] = await Promise.all([
    supabase.from("profiles").select("id, username, nombre, cargo, email, rol, activo").order("activo", { ascending: false }).order("nombre"),
    supabase.from("module_permissions").select("user_id, modulo, acceso"),
  ]);
  const usuarios: UsuarioFila[] = (perfiles ?? []).map((p) => ({
    ...p,
    permisos: Object.fromEntries(
      (permisos ?? []).filter((x) => x.user_id === p.id).map((x) => [x.modulo as ModuloClave, x.acceso]),
    ),
  }));

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios y permisos"
        subtitulo="Admin y Coordinador SGC ven y editan todo. A cada encargado se le asigna lectura o edición por módulo."
      />
      <div className="mb-4">
        <NuevoUsuario />
      </div>
      <div className="space-y-2">
        {usuarios.map((u) => (
          <FilaUsuario key={u.id} u={u} esYo={u.id === sesion.perfil.id} />
        ))}
      </div>
    </>
  );
}
