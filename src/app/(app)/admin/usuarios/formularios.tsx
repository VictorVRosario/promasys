"use client";

import { useActionState, useState } from "react";
import { Aviso, Boton, Campo, Insignia } from "@/components/ui";
import { MODULOS, ROLES, type ModuloClave, type Rol } from "@/lib/modulos";
import { actualizarUsuario, crearUsuario, restablecerContrasena, type EstadoAccion } from "./actions";

export interface UsuarioFila {
  id: string;
  username: string;
  nombre: string;
  cargo: string | null;
  email: string | null;
  rol: Rol;
  activo: boolean;
  permisos: Partial<Record<ModuloClave, "lectura" | "edicion">>;
}

function Permisos({ rol, permisos = {} }: { rol: Rol; permisos?: UsuarioFila["permisos"] }) {
  if (rol !== "encargado") {
    return <p className="text-xs text-slate-500">Este rol tiene acceso de edición a todos los módulos.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="text-sm">
        <tbody>
          {MODULOS.map((m) => (
            <tr key={m.clave}>
              <td className="py-1 pr-4">{m.nombre}</td>
              <td className="py-1">
                <select name={`perm_${m.clave}`} defaultValue={permisos[m.clave] ?? ""} className="input py-1">
                  <option value="">Sin acceso</option>
                  <option value="lectura">Lectura</option>
                  <option value="edicion">Edición</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SelectRol({ valor, onChange }: { valor: Rol; onChange: (r: Rol) => void }) {
  return (
    <select name="rol" className="input" value={valor} onChange={(e) => onChange(e.target.value as Rol)}>
      {Object.entries(ROLES).map(([v, t]) => (
        <option key={v} value={v}>
          {t}
        </option>
      ))}
    </select>
  );
}

function Mensaje({ estado }: { estado: EstadoAccion }) {
  if (estado.error) return <Aviso tipo="error">{estado.error}</Aviso>;
  if (estado.ok) return <Aviso tipo="exito">{estado.ok}</Aviso>;
  return null;
}

export function NuevoUsuario() {
  const [abierto, setAbierto] = useState(false);
  const [rol, setRol] = useState<Rol>("encargado");
  const [estado, accion, pendiente] = useActionState(crearUsuario, {});
  if (!abierto) return <Boton onClick={() => setAbierto(true)}>+ Nuevo usuario</Boton>;
  return (
    <form action={accion} className="tarjeta space-y-4 p-4">
      <h2 className="font-semibold">Nuevo usuario</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Campo etiqueta="Usuario (para entrar) *" ayuda="Ej. vrosario. Minúsculas, sin espacios.">
          <input name="username" className="input" required autoCapitalize="none" />
        </Campo>
        <Campo etiqueta="Nombre completo *">
          <input name="nombre" className="input" required />
        </Campo>
        <Campo etiqueta="Cargo">
          <input name="cargo" className="input" />
        </Campo>
        <Campo etiqueta="Correo de la empresa (opcional)">
          <input name="email" type="email" className="input" />
        </Campo>
        <Campo etiqueta="Contraseña inicial *" ayuda="Mínimo 8 caracteres.">
          <input name="contrasena" type="text" className="input" required minLength={8} autoComplete="new-password" />
        </Campo>
        <Campo etiqueta="Rol *">
          <SelectRol valor={rol} onChange={setRol} />
        </Campo>
      </div>
      <div>
        <div className="etiqueta">Permisos por módulo</div>
        <Permisos rol={rol} />
      </div>
      <Mensaje estado={estado} />
      <div className="flex gap-2">
        <Boton type="submit" disabled={pendiente}>
          {pendiente ? "Creando…" : "Crear usuario"}
        </Boton>
        <Boton variante="fantasma" onClick={() => setAbierto(false)}>
          Cerrar
        </Boton>
      </div>
    </form>
  );
}

export function FilaUsuario({ u, esYo }: { u: UsuarioFila; esYo: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const [rol, setRol] = useState<Rol>(u.rol);
  const [estado, accion, pendiente] = useActionState(actualizarUsuario, {});
  const [estadoPw, accionPw, pendientePw] = useActionState(restablecerContrasena, {});

  const resumen =
    u.rol === "encargado"
      ? MODULOS.filter((m) => u.permisos[m.clave])
          .map((m) => `${m.nombre} (${u.permisos[m.clave] === "edicion" ? "edición" : "lectura"})`)
          .join(", ") || "Sin módulos"
      : "Todos los módulos";

  return (
    <div className="tarjeta">
      <button type="button" onClick={() => setAbierto(!abierto)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-3 text-left">
        <span className="font-medium">{u.nombre}</span>
        <span className="text-sm text-slate-500">@{u.username}</span>
        <Insignia color={u.rol === "admin" ? "rojo" : u.rol === "coordinador_sgc" ? "azul" : "slate"}>{ROLES[u.rol]}</Insignia>
        {!u.activo && <Insignia color="ambar">Desactivado</Insignia>}
        {esYo && <Insignia color="verde">Tú</Insignia>}
        <span className="w-full text-xs text-slate-500 sm:ml-auto sm:w-auto">{resumen}</span>
      </button>
      {abierto && (
        <div className="space-y-4 border-t border-slate-200 p-4">
          <form action={accion} className="space-y-4">
            <input type="hidden" name="id" value={u.id} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Campo etiqueta="Nombre completo">
                <input name="nombre" className="input" defaultValue={u.nombre} required />
              </Campo>
              <Campo etiqueta="Cargo">
                <input name="cargo" className="input" defaultValue={u.cargo ?? ""} />
              </Campo>
              <Campo etiqueta="Correo de la empresa">
                <input name="email" type="email" className="input" defaultValue={u.email ?? ""} />
              </Campo>
              <Campo etiqueta="Rol">
                <SelectRol valor={rol} onChange={setRol} />
              </Campo>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="activo" defaultChecked={u.activo} /> Usuario activo (puede iniciar sesión)
            </label>
            <div>
              <div className="etiqueta">Permisos por módulo</div>
              <Permisos rol={rol} permisos={u.permisos} />
            </div>
            <Mensaje estado={estado} />
            <Boton type="submit" disabled={pendiente}>
              {pendiente ? "Guardando…" : "Guardar"}
            </Boton>
          </form>
          <form action={accionPw} className="flex flex-wrap items-end gap-2 border-t border-slate-100 pt-4">
            <input type="hidden" name="id" value={u.id} />
            <Campo etiqueta="Nueva contraseña" className="w-full sm:w-64">
              <input name="contrasena" type="text" className="input" minLength={8} required autoComplete="new-password" />
            </Campo>
            <Boton type="submit" variante="secundario" disabled={pendientePw}>
              Cambiar contraseña
            </Boton>
            <div className="w-full">
              <Mensaje estado={estadoPw} />
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
