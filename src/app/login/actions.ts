"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { emailDeLogin } from "@/lib/usuarios";

export interface EstadoLogin {
  error?: string;
}

export async function iniciarSesion(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const usuario = String(formData.get("usuario") ?? "");
  const contrasena = String(formData.get("contrasena") ?? "");
  if (!usuario || !contrasena) return { error: "Escribe tu usuario y contraseña." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: emailDeLogin(usuario),
    password: contrasena,
  });
  if (error) return { error: "Usuario o contraseña incorrectos, o el usuario está desactivado." };
  redirect("/");
}

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
