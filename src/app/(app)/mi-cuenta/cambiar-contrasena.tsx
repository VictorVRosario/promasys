"use client";

import { useState } from "react";
import { Aviso, Boton, Campo } from "@/components/ui";
import { crearClienteNavegador } from "@/lib/supabase/client";

export function CambiarContrasena() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [msg, setMsg] = useState<{ tipo: "error" | "exito"; texto: string } | null>(null);
  const [pendiente, setPendiente] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (a.length < 8) return setMsg({ tipo: "error", texto: "Mínimo 8 caracteres." });
    if (a !== b) return setMsg({ tipo: "error", texto: "Las contraseñas no coinciden." });
    setPendiente(true);
    const { error } = await crearClienteNavegador().auth.updateUser({ password: a });
    setPendiente(false);
    if (error) return setMsg({ tipo: "error", texto: error.message });
    setA("");
    setB("");
    setMsg({ tipo: "exito", texto: "Contraseña actualizada." });
  }

  return (
    <form onSubmit={guardar} className="tarjeta space-y-3 p-4">
      <h2 className="font-semibold">Cambiar contraseña</h2>
      <Campo etiqueta="Nueva contraseña">
        <input type="password" className="input" value={a} onChange={(e) => setA(e.target.value)} autoComplete="new-password" />
      </Campo>
      <Campo etiqueta="Repite la contraseña">
        <input type="password" className="input" value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" />
      </Campo>
      {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
      <Boton type="submit" disabled={pendiente}>
        Guardar
      </Boton>
    </form>
  );
}
