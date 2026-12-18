"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoLogin } from "./actions";
import { Aviso, Boton } from "@/components/ui";

export function FormularioLogin({ avisoInicial }: { avisoInicial?: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoLogin, FormData>(iniciarSesion, {});
  return (
    <form action={accion} className="space-y-4">
      {(estado.error || avisoInicial) && <Aviso tipo="error">{estado.error ?? avisoInicial}</Aviso>}
      <label className="block">
        <span className="etiqueta">Usuario</span>
        <input name="usuario" className="input" autoComplete="username" autoCapitalize="none" required autoFocus />
      </label>
      <label className="block">
        <span className="etiqueta">Contraseña</span>
        <input name="contrasena" type="password" className="input" autoComplete="current-password" required />
      </label>
      <Boton type="submit" className="w-full py-2" disabled={pendiente}>
        {pendiente ? "Entrando…" : "Entrar"}
      </Boton>
    </form>
  );
}
