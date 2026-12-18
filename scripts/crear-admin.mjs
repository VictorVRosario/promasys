// Crea (o restablece) el primer usuario administrador de PROMASYS.
// Uso:  npm run crear-admin -- <usuario> "<Nombre completo>" <contraseña>
// Lee NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY de .env.local
import { createClient } from "@supabase/supabase-js";

const [usuario, nombre, contrasena] = process.argv.slice(2);
if (!usuario || !nombre || !contrasena) {
  console.error('Uso: npm run crear-admin -- <usuario> "<Nombre completo>" <contraseña>');
  process.exit(1);
}
if (contrasena.length < 8) {
  console.error("La contraseña debe tener al menos 8 caracteres.");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const username = usuario.trim().toLowerCase();
const email = `${username}@promasys.local`;

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password: contrasena,
  email_confirm: true,
  user_metadata: { username, nombre, rol: "admin" },
});

if (error) {
  if (!/already|exists|registered/i.test(error.message)) {
    console.error("Error:", error.message);
    process.exit(1);
  }
  // Ya existe: le cambia la contraseña y lo asegura como admin activo.
  const { data: perfil } = await supabase.from("profiles").select("id").eq("username", username).single();
  if (!perfil) {
    console.error("El usuario existe en Auth pero no tiene perfil.");
    process.exit(1);
  }
  await supabase.auth.admin.updateUserById(perfil.id, { password: contrasena, ban_duration: "none" });
  await supabase.from("profiles").update({ rol: "admin", activo: true }).eq("id", perfil.id);
  console.log(`El usuario "${username}" ya existía: contraseña restablecida y rol admin asegurado.`);
} else {
  console.log(`Administrador "${username}" creado (id ${data.user.id}). Ya puedes entrar en la app.`);
}
