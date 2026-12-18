/** Traduce errores comunes de Postgres/Supabase a mensajes en español para el usuario. */
export function mensajeError(error: { code?: string; message: string } | null | undefined): string {
  if (!error) return "";
  switch (error.code) {
    case "23505":
      return "Ya existe un registro con ese código o valor único.";
    case "23503":
      return "No se puede completar: el registro está relacionado con otros datos (por ejemplo, documentos que lo usan).";
    case "23502":
      return "Falta un campo obligatorio.";
    case "23514":
      return "Algún valor no es válido.";
    case "42501":
      return "No tienes permiso de edición en este módulo.";
  }
  if (/row-level security/i.test(error.message)) return "No tienes permiso de edición en este módulo.";
  return error.message;
}
