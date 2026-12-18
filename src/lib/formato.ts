const ZONA = "America/Santo_Domingo";

/** Fecha (YYYY-MM-DD de Postgres) a dd/mm/aaaa sin desfase de zona horaria. */
export function fecha(valor: string | null | undefined): string {
  if (!valor) return "";
  const [a, m, d] = valor.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

/** Fecha y hora (timestamptz) en hora de República Dominicana. */
export function fechaHora(valor: string | null | undefined): string {
  if (!valor) return "";
  return new Intl.DateTimeFormat("es-DO", {
    timeZone: ZONA,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(valor));
}

export function hoyLargo(): string {
  return new Intl.DateTimeFormat("es-DO", { timeZone: ZONA, dateStyle: "long" }).format(new Date());
}
