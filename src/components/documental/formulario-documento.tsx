"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Aviso, Boton, Campo } from "@/components/ui";
import {
  DESTINO,
  ESTATUS_DOC,
  NIVELES,
  RETENCION_SUGERIDA,
  TIPO_ARCHIVO,
  type Catalogo,
  type Documento,
  type Requisito,
  type TipoDoc,
} from "@/lib/documental";
import { mensajeError } from "@/lib/errores";
import { crearClienteNavegador } from "@/lib/supabase/client";

export interface Catalogos {
  procesos: (Catalogo & { responsable: string | null })[];
  tipos: TipoDoc[];
  requisitos: Requisito[];
  puestos: Catalogo[];
}

type Borrador = Omit<
  Documento,
  "id" | "created_at" | "updated_at" | "creado" | "modificado" | "archivo_original_path" | "archivo_original_nombre" | "archivo_pdf_path" | "archivo_pdf_nombre"
>;

const VACIO: Borrador = {
  codigo: "",
  descripcion: "",
  proceso_id: null,
  tipo_id: null,
  estatus: "vigente",
  requisito_iso_id: null,
  requisito_aisc_id: null,
  revision: 0,
  fecha_vigencia: null,
  fecha_aprobacion: null,
  fecha_revision: null,
  elaborado_por_id: null,
  verificado_por_id: null,
  aprobado_por_id: null,
  tipo_control: "documento",
  aplica_aisc: false,
  area_archivo_id: null,
  tipo_archivo: null,
  destino: null,
  retencion: null,
  notas: null,
};

interface Pestana {
  clave: string;
  titulo: string;
  contenido: ReactNode;
}

interface Props {
  documento: Documento | null;
  catalogos: Catalogos;
  puedeEditar: boolean;
  /** Pestañas inferiores (archivos, cambios, distribución, bitácora). Solo para documentos ya guardados. */
  pestanas?: Pestana[];
}

/** Ficha "Mantenimiento de Documentos": datos generales + control de documentos y registros. */
export function FormularioDocumento({ documento, catalogos, puedeEditar, pestanas = [] }: Props) {
  const router = useRouter();
  const inicial: Borrador = documento
    ? (Object.fromEntries(Object.keys(VACIO).map((k) => [k, documento[k as keyof Documento]])) as Borrador)
    : VACIO;
  const [d, setD] = useState<Borrador>(inicial);
  // Si el documento cambió en el servidor (p. ej. tras guardar o registrar una revisión),
  // recargar el borrador sin perder la pestaña abierta.
  const [version, setVersion] = useState(documento?.updated_at);
  if (documento && documento.updated_at !== version) {
    setVersion(documento.updated_at);
    setD(inicial);
  }
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [pestana, setPestana] = useState(pestanas[0]?.clave ?? "notas");
  const sucio = JSON.stringify(d) !== JSON.stringify(inicial);

  const cambiar = <K extends keyof Borrador>(campo: K, valor: Borrador[K]) => {
    setOk(null);
    setD((x) => ({ ...x, [campo]: valor }));
  };
  const texto = (campo: keyof Borrador) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    cambiar(campo, (e.target.value === "" ? null : e.target.value) as never);

  const proceso = catalogos.procesos.find((p) => p.id === d.proceso_id);
  const tipo = catalogos.tipos.find((t) => t.id === d.tipo_id);
  const reqIso = catalogos.requisitos.filter((r) => r.norma === "iso_9001");
  const reqAisc = catalogos.requisitos.filter((r) => r.norma === "aisc_207");
  const dis = !puedeEditar;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!d.codigo?.trim() || !d.descripcion?.trim()) {
      setError("Código y descripción son obligatorios.");
      return;
    }
    setGuardando(true);
    setError(null);
    const datos = { ...d, codigo: d.codigo.trim().toUpperCase(), descripcion: d.descripcion.trim(), revision: Number(d.revision) || 0 };
    const supabase = crearClienteNavegador();
    if (documento) {
      const { data, error } = await supabase.from("documentos").update(datos).eq("id", documento.id).select("id");
      setGuardando(false);
      if (error || !data?.length) return setError(error ? mensajeError(error) : "No tienes permiso de edición.");
      setOk("Cambios guardados.");
      router.refresh();
    } else {
      const { data, error } = await supabase.from("documentos").insert(datos).select("id").single();
      setGuardando(false);
      if (error) return setError(mensajeError(error));
      router.push(`/gestion-documental/documentos/${data.id}?nuevo=1`);
    }
  }

  async function eliminar() {
    if (!documento) return;
    if (!confirm(`¿Eliminar el documento ${documento.codigo}? Se borran también sus archivos, cambios y distribución.`)) return;
    const supabase = crearClienteNavegador();
    const rutas = [documento.archivo_original_path, documento.archivo_pdf_path].filter(Boolean) as string[];
    const { error } = await supabase.from("documentos").delete().eq("id", documento.id);
    if (error) return setError(mensajeError(error));
    if (rutas.length) await supabase.storage.from("documentos").remove(rutas);
    router.push("/gestion-documental/documentos");
    router.refresh();
  }

  const selectPuesto = (campo: "elaborado_por_id" | "verificado_por_id" | "aprobado_por_id" | "area_archivo_id") => (
    <select className="input" value={d[campo] ?? ""} onChange={texto(campo)} disabled={dis}>
      <option value="">—</option>
      {catalogos.puestos.map((p) => (
        <option key={p.id} value={p.id}>
          {p.descripcion}
        </option>
      ))}
    </select>
  );

  const todasPestanas: Pestana[] = [
    ...pestanas,
    {
      clave: "notas",
      titulo: "Notas generales",
      contenido: (
        <textarea
          className="input min-h-40"
          value={d.notas ?? ""}
          onChange={texto("notas")}
          disabled={dis}
          placeholder="Notas generales del documento (se guardan con el botón Guardar)"
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
    <form onSubmit={guardar} className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-3">
        {/* Datos generales */}
        <section className="tarjeta space-y-3 p-4 xl:col-span-2">
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Código *">
              <input className="input font-medium uppercase" value={d.codigo} onChange={texto("codigo")} disabled={dis} placeholder="ST-FO-AC-001" />
            </Campo>
            <Campo etiqueta="Descripción del documento *" className="sm:col-span-2">
              <input className="input" value={d.descripcion} onChange={texto("descripcion")} disabled={dis} />
            </Campo>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Proceso">
              <select className="input" value={d.proceso_id ?? ""} onChange={texto("proceso_id")} disabled={dis}>
                <option value="">—</option>
                {catalogos.procesos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo} · {p.descripcion}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Responsable del proceso">
              <input className="input" value={proceso?.responsable ?? ""} disabled readOnly />
            </Campo>
            <Campo etiqueta="Estatus">
              <select className="input" value={d.estatus} onChange={texto("estatus")} disabled={dis}>
                {Object.entries(ESTATUS_DOC).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Tipo">
              <select className="input" value={d.tipo_id ?? ""} onChange={texto("tipo_id")} disabled={dis}>
                <option value="">—</option>
                {catalogos.tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.codigo} · {t.descripcion}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Nivel">
              <input className="input" value={tipo ? NIVELES[tipo.nivel] : ""} disabled readOnly />
            </Campo>
            <Campo etiqueta="Revisión">
              <input className="input" type="number" min={0} value={d.revision} onChange={(e) => cambiar("revision", Number(e.target.value))} disabled={dis} />
            </Campo>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Requisito ISO 9001:2015">
              <select className="input" value={d.requisito_iso_id ?? ""} onChange={texto("requisito_iso_id")} disabled={dis}>
                <option value="">—</option>
                {reqIso.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.clausula} · {r.descripcion}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Requisito AISC 207">
              <select className="input" value={d.requisito_aisc_id ?? ""} onChange={texto("requisito_aisc_id")} disabled={dis}>
                <option value="">{reqAisc.length ? "—" : "— (agrega cláusulas AISC en Requisitos)"}</option>
                {reqAisc.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.clausula} · {r.descripcion}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Fecha de aprobación">
              <input className="input" type="date" value={d.fecha_aprobacion ?? ""} onChange={texto("fecha_aprobacion")} disabled={dis} />
            </Campo>
            <Campo etiqueta="Fecha de vigencia">
              <input className="input" type="date" value={d.fecha_vigencia ?? ""} onChange={texto("fecha_vigencia")} disabled={dis} />
            </Campo>
            <Campo etiqueta="Fecha de revisión">
              <input className="input" type="date" value={d.fecha_revision ?? ""} onChange={texto("fecha_revision")} disabled={dis} />
            </Campo>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Elaborado por">{selectPuesto("elaborado_por_id")}</Campo>
            <Campo etiqueta="Verificado por">{selectPuesto("verificado_por_id")}</Campo>
            <Campo etiqueta="Aprobado por">{selectPuesto("aprobado_por_id")}</Campo>
          </div>
        </section>

        {/* Control documentos & registros */}
        <section className="tarjeta space-y-3 p-4">
          <h2 className="text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
            Control documentos &amp; registros
          </h2>
          <fieldset>
            <legend className="etiqueta">Tipo de control</legend>
            <div className="flex gap-4 text-sm">
              {(["documento", "registro"] as const).map((v) => (
                <label key={v} className="flex items-center gap-1.5">
                  <input type="radio" name="tipo_control" checked={d.tipo_control === v} onChange={() => cambiar("tipo_control", v)} disabled={dis} />
                  {v === "documento" ? "Documento" : "Registro"}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={d.aplica_aisc} onChange={(e) => cambiar("aplica_aisc", e.target.checked)} disabled={dis} />
            Aplica a AISC
          </label>
          <Campo etiqueta="Área de archivo">{selectPuesto("area_archivo_id")}</Campo>
          <Campo etiqueta="Tipo de archivo">
            <select className="input" value={d.tipo_archivo ?? ""} onChange={texto("tipo_archivo")} disabled={dis}>
              <option value="">—</option>
              {Object.entries(TIPO_ARCHIVO).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Destino final">
            <select className="input" value={d.destino ?? ""} onChange={texto("destino")} disabled={dis}>
              <option value="">—</option>
              {Object.entries(DESTINO).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Retención">
            <input className="input" list="retenciones" value={d.retencion ?? ""} onChange={texto("retencion")} disabled={dis} placeholder="Continuo, 3 años…" />
            <datalist id="retenciones">
              {RETENCION_SUGERIDA.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </Campo>
        </section>
      </div>

      {error && <Aviso tipo="error">{error}</Aviso>}
      {ok && !sucio && <Aviso tipo="exito">{ok}</Aviso>}

      {puedeEditar && (
        <div className="no-imprimir sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
          <Boton type="submit" disabled={guardando || (!sucio && !!documento)}>
            {guardando ? "Guardando…" : documento ? "Guardar cambios" : "Crear documento"}
          </Boton>
          {sucio && documento && (
            <Boton variante="secundario" onClick={() => setD(inicial)}>
              Descartar
            </Boton>
          )}
          {sucio && <span className="text-xs text-amber-700">Hay cambios sin guardar</span>}
          {documento && (
            <Boton variante="fantasma" className="ml-auto text-red-600" onClick={eliminar}>
              Eliminar documento
            </Boton>
          )}
        </div>
      )}
    </form>

      {/* Pestañas inferiores como en el FileMaker (fuera del form: cada una guarda por su cuenta, salvo Notas) */}
      <section className="tarjeta">
        <div className="flex overflow-x-auto border-b border-slate-200">
          {todasPestanas.map((p) => (
            <button
              key={p.clave}
              type="button"
              onClick={() => setPestana(p.clave)}
              className={`whitespace-nowrap px-4 py-2.5 text-sm font-medium ${
                pestana === p.clave ? "border-b-2 border-marca-600 text-marca-700" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {p.titulo}
            </button>
          ))}
        </div>
        <div className="p-4">{todasPestanas.find((p) => p.clave === pestana)?.contenido}</div>
      </section>
    </div>
  );
}
