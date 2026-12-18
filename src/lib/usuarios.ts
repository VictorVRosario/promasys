/** Dominio interno para convertir un nombre de usuario en el "correo" que exige Supabase Auth. */
export const DOMINIO_LOGIN = "promasys.local";

export function emailDeLogin(usuario: string): string {
  const u = usuario.trim().toLowerCase();
  return u.includes("@") ? u : `${u}@${DOMINIO_LOGIN}`;
}
