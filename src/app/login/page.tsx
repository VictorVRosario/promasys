import type { Metadata } from "next";
import { FormularioLogin } from "./formulario";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function PaginaLogin({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const aviso = error === "inactivo" ? "Tu usuario está desactivado o no tiene perfil. Habla con el administrador." : undefined;
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-marca-600 to-marca-900 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="text-2xl font-bold tracking-tight text-marca-700">PROMASYS</div>
          <div className="text-xs text-slate-500">Processes Management System · Steeltec</div>
        </div>
        <FormularioLogin avisoInicial={aviso} />
        <p className="mt-6 text-center text-xs text-slate-400">
          ¿No tienes usuario? Pídelo al administrador del sistema.
        </p>
      </div>
    </main>
  );
}
