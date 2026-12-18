"use client";

import { Boton } from "@/components/ui";

export function BotonImprimir({ texto = "Imprimir / Guardar PDF" }: { texto?: string }) {
  return <Boton onClick={() => window.print()}>{texto}</Boton>;
}
