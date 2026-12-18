"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Aviso, Boton } from "@/components/ui";
import { mensajeError } from "@/lib/errores";
import { crearClienteNavegador } from "@/lib/supabase/client";

type Clase = "original" | "pdf";

interface Props {
  documentoId: string;
  codigo: string;
  original: { path: string | null; nombre: string | null };
  pdf: { path: string | null; nombre: string | null };
  puedeEditar: boolean;
}

const BUCKET = "documentos";

function nombreSeguro(nombre: string) {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_");
}

/** Prefijo único para no pisar archivos anteriores en Storage. */
function rutaUnica(nombre: string) {
  return `${new Date().toISOString().replace(/[-:.TZ]/g, "")}-${nombreSeguro(nombre)}`;
}

/** Pestaña "Documentos": archivo original (Word, Excel…) y versión PDF, guardados en Supabase Storage. */
export function ArchivosDocumento({ documentoId, codigo, original, pdf, puedeEditar }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState<Clase | null>(null);
  const entradas = { original: useRef<HTMLInputElement>(null), pdf: useRef<HTMLInputElement>(null) };

  async function abrir(path: string, descargar: boolean, nombre?: string | null) {
    setError(null);
    // Abrir la ventana antes del await para que el navegador no la bloquee como popup.
    const ventana = descargar ? null : window.open("", "_blank");
    if (ventana) ventana.opener = null;
    const supabase = crearClienteNavegador();
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 120, descargar ? { download: nombre ?? true } : undefined);
    if (error) {
      ventana?.close();
      return setError(mensajeError(error));
    }
    if (ventana) ventana.location.href = data.signedUrl;
    else window.location.assign(data.signedUrl); // descarga: el navegador guarda el archivo sin salir de la página
  }

  async function subir(clase: Clase, archivo: File) {
    if (clase === "pdf" && !archivo.name.toLowerCase().endsWith(".pdf")) {
      setError("El archivo PDF debe tener extensión .pdf");
      return;
    }
    setError(null);
    setSubiendo(clase);
    const supabase = crearClienteNavegador();
    const ruta = `${documentoId}/${clase}/${rutaUnica(archivo.name)}`;
    const anterior = clase === "original" ? original.path : pdf.path;

    const { error: errSubida } = await supabase.storage.from(BUCKET).upload(ruta, archivo, {
      contentType: archivo.type || undefined,
      upsert: false,
    });
    if (errSubida) {
      setSubiendo(null);
      return setError(mensajeError(errSubida));
    }
    const cambios =
      clase === "original"
        ? { archivo_original_path: ruta, archivo_original_nombre: archivo.name }
        : { archivo_pdf_path: ruta, archivo_pdf_nombre: archivo.name };
    const { error: errDoc } = await supabase.from("documentos").update(cambios).eq("id", documentoId);
    if (errDoc) {
      await supabase.storage.from(BUCKET).remove([ruta]);
      setSubiendo(null);
      return setError(mensajeError(errDoc));
    }
    if (anterior) await supabase.storage.from(BUCKET).remove([anterior]);
    setSubiendo(null);
    router.refresh();
  }

  async function quitar(clase: Clase) {
    const actual = clase === "original" ? original.path : pdf.path;
    if (!actual || !confirm("¿Quitar este archivo?")) return;
    const supabase = crearClienteNavegador();
    const cambios =
      clase === "original"
        ? { archivo_original_path: null, archivo_original_nombre: null }
        : { archivo_pdf_path: null, archivo_pdf_nombre: null };
    const { error } = await supabase.from("documentos").update(cambios).eq("id", documentoId);
    if (error) return setError(mensajeError(error));
    await supabase.storage.from(BUCKET).remove([actual]);
    router.refresh();
  }

  const caja = (clase: Clase, titulo: string, info: { path: string | null; nombre: string | null }) => (
    <div className="flex w-full flex-col rounded-lg border border-slate-200 sm:w-64">
      <div className="rounded-t-lg bg-slate-500 px-3 py-2 text-center text-sm font-medium text-white">{titulo}</div>
      <div className="flex min-h-28 flex-1 flex-col items-center justify-center gap-1 p-3 text-center">
        {info.path ? (
          <>
            <span className={`rounded px-2 py-1 text-xs font-bold text-white ${clase === "pdf" ? "bg-red-600" : "bg-marca-600"}`}>
              {(info.nombre?.split(".").pop() ?? "").toUpperCase() || "ARCHIVO"}
            </span>
            <span className="break-all text-xs text-slate-600">{info.nombre}</span>
          </>
        ) : (
          <span className="text-xs text-slate-400">Sin archivo</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1 border-t border-slate-200 p-2">
        {info.path && (
          <>
            {clase === "pdf" && (
              <Boton className="flex-1" onClick={() => abrir(info.path!, false)}>
                Abrir PDF
              </Boton>
            )}
            <Boton variante={clase === "pdf" ? "secundario" : "primario"} className="flex-1" onClick={() => abrir(info.path!, true, info.nombre)}>
              Descargar
            </Boton>
          </>
        )}
        {puedeEditar && (
          <>
            <input
              ref={entradas[clase]}
              type="file"
              className="hidden"
              accept={clase === "pdf" ? "application/pdf,.pdf" : undefined}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) subir(clase, f);
              }}
            />
            <Boton variante="secundario" className="flex-1" disabled={subiendo !== null} onClick={() => entradas[clase].current?.click()}>
              {subiendo === clase ? "Subiendo…" : info.path ? "Reemplazar" : "Subir"}
            </Boton>
            {info.path && (
              <Boton variante="fantasma" className="text-red-600" onClick={() => quitar(clase)}>
                Quitar
              </Boton>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="flex flex-col gap-4 sm:flex-row">
        {caja("original", "Documento original", original)}
        {caja("pdf", "Documento PDF", pdf)}
      </div>
      <p className="text-xs text-slate-400">
        Archivos de {codigo}. Al reemplazar un archivo se borra el anterior; registra la revisión en la pestaña Cambios.
        Tamaño máximo 50 MB.
      </p>
    </div>
  );
}
