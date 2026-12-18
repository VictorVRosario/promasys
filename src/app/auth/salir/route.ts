import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/server";

/** Cierra la sesión (p. ej. usuario desactivado) y vuelve al login. */
export async function GET(request: NextRequest) {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  const url = new URL("/login", request.url);
  if (request.nextUrl.searchParams.get("motivo") === "inactivo") url.searchParams.set("error", "inactivo");
  return NextResponse.redirect(url);
}
