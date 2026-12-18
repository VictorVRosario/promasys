import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con la clave service_role. SALTA RLS: úsalo solo en server actions
 * que ya verificaron que el usuario es admin, y solo para la API de Auth
 * (crear usuarios, cambiar contraseñas, bloquear).
 */
export function crearClienteAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
