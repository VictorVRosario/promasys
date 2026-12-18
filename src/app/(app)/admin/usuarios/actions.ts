"use server";

import { revalidatePath } from "next/cache";
import { MODULOS, ROLES, type Rol } from "@/lib/modulos";
import { requerirAdmin } from "@/lib/sesion";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";
import { emailDeLogin } from "@/lib/usuarios";

export interface EstadoAccion {
  error?: string;
  ok?: string;
}

function leerPermisos(formData: FormData) {
  return MODULOS.flatMap((m) => {
    const v = String(formData.get(`perm_${m.clave}`) ?? "");
    return v === "lectura" || v === "edicion" ? [{ modulo: m.clave, acceso: v }] : [];
  });
}

function leerRol(formData: FormData): Rol | null {
  const rol = String(formData.get("rol") ?? "");
  return rol in ROLES ? (rol as Rol) : null;
}

async function guardarPermisos(userId: string, rol: Rol, permisos: ReturnType<typeof leerPermisos>) {
  // Con la sesión del admin, para que la bitácora registre quién hizo el cambio.
  const supabase = await crearClienteServidor();
  const { error: e1 } = await supabase.from("module_permissions").delete().eq("user_id", userId);
  if (e1) return e1.message;
  if (rol === "encargado" && permisos.length) {
    const { error: e2 } = await supabase
      .from("module_permissions")
      .insert(permisos.map((p) => ({ user_id: userId, ...p })));
    if (e2) return e2.message;
  }
  return null;
}

export async function crearUsuario(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  await requerirAdmin();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const cargo = String(formData.get("cargo") ?? "").trim() || null;
  const emailEmpresa = String(formData.get("email") ?? "").trim() || null;
  const contrasena = String(formData.get("contrasena") ?? "");
  const rol = leerRol(formData);

  if (!/^[a-z0-9._-]{3,40}$/.test(username))
    return { error: "El usuario debe tener de 3 a 40 caracteres: letras minúsculas, números, punto, guion o guion bajo." };
  if (!nombre) return { error: "Escribe el nombre completo." };
  if (!rol) return { error: "Selecciona un rol." };
  if (contrasena.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };

  const admin = crearClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: emailDeLogin(username),
    password: contrasena,
    email_confirm: true,
    user_metadata: { username, nombre, rol, cargo, email_empresa: emailEmpresa },
  });
  if (error) {
    return {
      error: /already|exists|registered/i.test(error.message) ? "Ese nombre de usuario ya existe." : error.message,
    };
  }
  const errPerm = await guardarPermisos(data.user.id, rol, leerPermisos(formData));
  revalidatePath("/admin/usuarios");
  if (errPerm) return { error: `Usuario creado, pero falló al guardar permisos: ${errPerm}` };
  return { ok: `Usuario "${username}" creado. Ya puede entrar con su contraseña.` };
}

export async function actualizarUsuario(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const sesion = await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  const nombre = String(formData.get("nombre") ?? "").trim();
  const cargo = String(formData.get("cargo") ?? "").trim() || null;
  const email = String(formData.get("email") ?? "").trim() || null;
  const activo = formData.get("activo") === "on";
  const rol = leerRol(formData);
  if (!id || !nombre || !rol) return { error: "Faltan datos." };
  if (id === sesion.perfil.id && (!activo || rol !== "admin"))
    return { error: "No puedes quitarte el rol de administrador ni desactivarte a ti mismo." };

  const supabase = await crearClienteServidor();
  const { data: antes } = await supabase.from("profiles").select("activo").eq("id", id).single();
  const { error } = await supabase.from("profiles").update({ nombre, cargo, email, rol, activo }).eq("id", id);
  if (error) return { error: error.message };

  const errPerm = await guardarPermisos(id, rol, leerPermisos(formData));
  if (errPerm) return { error: errPerm };

  if (antes && antes.activo !== activo) {
    // Bloquea o desbloquea el login en Auth además de marcar el perfil.
    const admin = crearClienteAdmin();
    const { error: errBan } = await admin.auth.admin.updateUserById(id, { ban_duration: activo ? "none" : "876000h" });
    if (errBan) return { error: `Perfil actualizado, pero no se pudo ${activo ? "desbloquear" : "bloquear"} el login: ${errBan.message}` };
  }
  revalidatePath("/admin/usuarios");
  return { ok: "Cambios guardados." };
}

export async function restablecerContrasena(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  const contrasena = String(formData.get("contrasena") ?? "");
  if (contrasena.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  const admin = crearClienteAdmin();
  const { error } = await admin.auth.admin.updateUserById(id, { password: contrasena });
  if (error) return { error: error.message };
  return { ok: "Contraseña cambiada. Comunícasela al usuario." };
}
