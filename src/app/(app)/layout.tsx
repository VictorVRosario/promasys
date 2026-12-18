import { Estructura } from "@/components/layout/barra-lateral";
import { MODULOS, ROLES } from "@/lib/modulos";
import { requerirSesion } from "@/lib/sesion";
import { cerrarSesion } from "@/app/login/actions";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const { perfil, accesos } = await requerirSesion();
  const modulos = MODULOS.filter((m) => accesos[m.clave]).map((m) => ({ ...m, acceso: accesos[m.clave]! }));
  return (
    <Estructura
      modulos={modulos}
      esAdmin={perfil.rol === "admin"}
      nombre={perfil.nombre}
      rol={ROLES[perfil.rol]}
      cerrarSesion={cerrarSesion}
    >
      {children}
    </Estructura>
  );
}
