import { hoyLargo } from "@/lib/formato";

/** Encabezado que solo aparece al imprimir (logo de texto, título y fecha). */
export function EncabezadoReporte({ titulo, codigo }: { titulo: string; codigo?: string }) {
  return (
    <div className="solo-imprimir mb-4 border-b-2 border-slate-800 pb-2">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-2xl font-bold tracking-wide">STEELTEC</div>
          <div className="text-xs">Sistema de Gestión de Calidad · ISO 9001:2015 · AISC 207</div>
        </div>
        <div className="text-right text-xs">
          {codigo && <div className="font-semibold">{codigo}</div>}
          <div>Impreso: {hoyLargo()}</div>
        </div>
      </div>
      <h1 className="mt-2 text-center text-lg font-bold uppercase">{titulo}</h1>
    </div>
  );
}
