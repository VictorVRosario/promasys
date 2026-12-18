"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Aviso, Boton } from "@/components/ui";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { mensajeError } from "@/lib/errores";

export interface ColumnaCatalogo {
  campo: string;
  titulo: string;
  tipo?: "texto" | "numero" | "seleccion" | "si_no";
  opciones?: { valor: string; texto: string }[];
  requerido?: boolean;
  /** Clases de ancho para la columna, p. ej. "w-24" */
  ancho?: string;
}

type Fila = { id: string } & Record<string, unknown>;

interface Props {
  tabla: string;
  columnas: ColumnaCatalogo[];
  filas: Fila[];
  puedeEditar: boolean;
  valoresNuevos?: Record<string, unknown>;
  textoVacio?: string;
}

/**
 * Tabla editable genérica para catálogos simples (tipos, requisitos, procesos, puestos...).
 * Escribe directo en Supabase con la sesión del usuario: RLS decide si puede.
 */
export function EditorCatalogo({ tabla, columnas, filas, puedeEditar, valoresNuevos = {}, textoVacio }: Props) {
  const router = useRouter();
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [filtro, setFiltro] = useState("");

  const visibles = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    if (!f) return filas;
    return filas.filter((fila) => columnas.some((c) => String(fila[c.campo] ?? "").toLowerCase().includes(f)));
  }, [filas, filtro, columnas]);

  function empezar(fila?: Fila) {
    setError(null);
    if (fila) {
      setEditando(fila.id);
      setBorrador({ ...fila });
    } else {
      setEditando("nuevo");
      setBorrador({ ...valoresNuevos });
    }
  }

  async function guardar() {
    for (const c of columnas) {
      if (c.requerido && (borrador[c.campo] === undefined || borrador[c.campo] === "")) {
        setError(`El campo "${c.titulo}" es obligatorio.`);
        return;
      }
    }
    setGuardando(true);
    setError(null);
    const datos: Record<string, unknown> = {};
    for (const c of columnas) {
      let v = borrador[c.campo];
      if (v === "") v = null;
      if (c.tipo === "numero" && v !== null && v !== undefined) v = Number(v);
      datos[c.campo] = v;
    }
    const supabase = crearClienteNavegador();
    const { data, error } =
      editando === "nuevo"
        ? await supabase.from(tabla).insert({ ...valoresNuevos, ...datos }).select("id")
        : await supabase.from(tabla).update(datos).eq("id", editando!).select("id");
    setGuardando(false);
    if (error || !data?.length) {
      setError(error ? mensajeError(error) : "No se guardó: no tienes permiso de edición.");
      return;
    }
    setEditando(null);
    router.refresh();
  }

  async function eliminar(fila: Fila) {
    if (!confirm("¿Eliminar este registro? Esta acción no se puede deshacer.")) return;
    const supabase = crearClienteNavegador();
    const { error } = await supabase.from(tabla).delete().eq("id", fila.id);
    if (error) setError(mensajeError(error));
    else router.refresh();
  }

  function celdaEditable(c: ColumnaCatalogo) {
    const valor = borrador[c.campo];
    const cambiar = (v: unknown) => setBorrador((b) => ({ ...b, [c.campo]: v }));
    if (c.tipo === "si_no") {
      return <input type="checkbox" checked={Boolean(valor)} onChange={(e) => cambiar(e.target.checked)} />;
    }
    if (c.tipo === "seleccion") {
      return (
        <select className="input" value={String(valor ?? "")} onChange={(e) => cambiar(e.target.value)}>
          <option value="">—</option>
          {c.opciones?.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
      );
    }
    return (
      <input
        className="input"
        type={c.tipo === "numero" ? "number" : "text"}
        value={String(valor ?? "")}
        onChange={(e) => cambiar(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && guardar()}
      />
    );
  }

  function celdaLectura(c: ColumnaCatalogo, fila: Fila) {
    const v = fila[c.campo];
    if (c.tipo === "si_no") return v ? "Sí" : "No";
    if (c.tipo === "seleccion") return c.opciones?.find((o) => o.valor === String(v))?.texto ?? "";
    return String(v ?? "");
  }

  const filaEdicion = (key: string) => (
    <tr key={key} className="bg-marca-50/50">
      {columnas.map((c) => (
        <td key={c.campo} className={c.ancho}>
          {celdaEditable(c)}
        </td>
      ))}
      <td className="whitespace-nowrap text-right">
        <Boton onClick={guardar} disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar"}
        </Boton>{" "}
        <Boton variante="fantasma" onClick={() => setEditando(null)}>
          Cancelar
        </Boton>
      </td>
    </tr>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          className="input max-w-xs"
          placeholder="Buscar…"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        />
        {puedeEditar && editando === null && <Boton onClick={() => empezar()}>+ Nuevo</Boton>}
      </div>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="tarjeta overflow-x-auto">
        <table className="tabla">
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c.campo} className={c.ancho}>
                  {c.titulo}
                </th>
              ))}
              {puedeEditar && <th className="w-40" />}
            </tr>
          </thead>
          <tbody>
            {editando === "nuevo" && filaEdicion("nuevo")}
            {visibles.map((fila) =>
              editando === fila.id ? (
                filaEdicion(fila.id)
              ) : (
                <tr key={fila.id} className="hover:bg-slate-50">
                  {columnas.map((c) => (
                    <td key={c.campo}>{celdaLectura(c, fila)}</td>
                  ))}
                  {puedeEditar && (
                    <td className="whitespace-nowrap text-right">
                      <Boton variante="fantasma" onClick={() => empezar(fila)} disabled={editando !== null}>
                        Editar
                      </Boton>
                      <Boton variante="fantasma" className="text-red-600" onClick={() => eliminar(fila)} disabled={editando !== null}>
                        Eliminar
                      </Boton>
                    </td>
                  )}
                </tr>
              ),
            )}
            {visibles.length === 0 && editando !== "nuevo" && (
              <tr>
                <td colSpan={columnas.length + 1} className="py-6 text-center text-slate-400">
                  {textoVacio ?? "No hay registros."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">{filas.length} registro(s)</p>
    </div>
  );
}
