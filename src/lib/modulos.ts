/**
 * Catálogo de módulos de PROMASYS. Para agregar un módulo nuevo:
 *  1. Agrega el valor al enum `public.modulo` con una migración SQL.
 *  2. Agrégalo aquí con su ruta y opciones de menú.
 *  3. Crea las páginas en src/app/(app)/<ruta>.
 */
export type ModuloClave =
  | "gestion_documental"
  | "procesos_riesgos"
  | "gestion_humana"
  | "acciones_auditoria"
  | "proveedores";

export interface OpcionMenu {
  titulo: string;
  href: string;
  /** Ruta lista para usar; si es false se muestra como "próximamente". */
  disponible: boolean;
  grupo?: "mantenimiento" | "reportes";
}

export interface Modulo {
  clave: ModuloClave;
  nombre: string;
  href: string;
  descripcion: string;
  opciones: OpcionMenu[];
}

export const MODULOS: Modulo[] = [
  {
    clave: "gestion_documental",
    nombre: "Gestión Documental",
    href: "/gestion-documental",
    descripcion: "Maestro de documentos, tipos, listas maestras y matriz de distribución.",
    opciones: [
      { titulo: "Maestro de documentos", href: "/gestion-documental/documentos", disponible: true, grupo: "mantenimiento" },
      { titulo: "Tipos de documento", href: "/gestion-documental/tipos", disponible: true, grupo: "mantenimiento" },
      { titulo: "Requisitos ISO 9001 / AISC", href: "/gestion-documental/requisitos", disponible: true, grupo: "mantenimiento" },
      { titulo: "LM Documentos por proceso", href: "/gestion-documental/lista-maestra?vista=documentos", disponible: true, grupo: "reportes" },
      { titulo: "LM Registros por proceso", href: "/gestion-documental/lista-maestra?vista=registros", disponible: true, grupo: "reportes" },
      { titulo: "LM por tipo de documento", href: "/gestion-documental/lista-maestra?vista=tipos", disponible: true, grupo: "reportes" },
      { titulo: "Matriz de distribución", href: "/gestion-documental/matriz-distribucion", disponible: true, grupo: "reportes" },
    ],
  },
  {
    clave: "procesos_riesgos",
    nombre: "Procesos y Riesgos",
    href: "/procesos-riesgos",
    descripcion: "Procesos, indicadores, riesgos, oportunidades y equipos de medición.",
    opciones: [
      { titulo: "Maestro de procesos (básico)", href: "/procesos-riesgos/procesos", disponible: true, grupo: "mantenimiento" },
      { titulo: "Indicadores", href: "#", disponible: false, grupo: "mantenimiento" },
      { titulo: "Análisis de riesgo", href: "#", disponible: false, grupo: "mantenimiento" },
      { titulo: "Oportunidades", href: "#", disponible: false, grupo: "mantenimiento" },
      { titulo: "Equipos de medición", href: "#", disponible: false, grupo: "mantenimiento" },
    ],
  },
  {
    clave: "gestion_humana",
    nombre: "Gestión Humana",
    href: "/gestion-humana",
    descripcion: "Empleados, puestos, competencias, entrenamientos y evaluación de desempeño.",
    opciones: [
      { titulo: "Puestos (básico)", href: "/gestion-humana/puestos", disponible: true, grupo: "mantenimiento" },
      { titulo: "Empleados", href: "#", disponible: false, grupo: "mantenimiento" },
      { titulo: "Entrenamientos", href: "#", disponible: false, grupo: "mantenimiento" },
      { titulo: "Evaluación de desempeño", href: "#", disponible: false, grupo: "mantenimiento" },
    ],
  },
  {
    clave: "acciones_auditoria",
    nombre: "Acciones y Auditoría",
    href: "/acciones-auditoria",
    descripcion: "Acciones correctivas, quejas, producto no conforme y auditorías.",
    opciones: [
      { titulo: "Acciones correctivas / preventivas", href: "#", disponible: false },
      { titulo: "Quejas de clientes", href: "#", disponible: false },
      { titulo: "Producto no conforme", href: "#", disponible: false },
      { titulo: "Auditorías", href: "#", disponible: false },
    ],
  },
  {
    clave: "proveedores",
    nombre: "Proveedores",
    href: "/proveedores",
    descripcion: "Maestro de proveedores, evaluaciones y clientes.",
    opciones: [
      { titulo: "Proveedores", href: "#", disponible: false },
      { titulo: "Evaluación de proveedores", href: "#", disponible: false },
      { titulo: "Clientes", href: "#", disponible: false },
    ],
  },
];

export function moduloPorClave(clave: ModuloClave): Modulo {
  return MODULOS.find((m) => m.clave === clave)!;
}

export const ROLES = {
  admin: "Administrador",
  coordinador_sgc: "Coordinador SGC",
  encargado: "Encargado de departamento",
} as const;

export type Rol = keyof typeof ROLES;
