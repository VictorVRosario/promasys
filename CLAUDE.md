# CLAUDE.md · Guía para desarrollar PROMASYS

ERP del SGC de Steeltec (ISO 9001:2015 + AISC 207). Dueño: Victor (Coordinador SGC). **Todo en español**: interfaz, nombres de archivos, funciones, tablas y columnas, comentarios y mensajes de commit/PR.

@AGENTS.md

## Stack

- Next.js 16 (App Router, `src/`), React 19, TypeScript estricto, Tailwind CSS 4 (tema en `src/app/globals.css`).
- En Next 16 el middleware se llama **proxy** (`src/proxy.ts`). `params` y `searchParams` son Promises. Los tipos `PageProps<"/ruta">` se generan con `npm run typegen` (o al correr dev/build).
- Supabase: Postgres + Auth + Storage. Cliente `@supabase/ssr`.
  - `lib/supabase/server.ts` → Server Components / Server Actions (sesión del usuario, respeta RLS).
  - `lib/supabase/client.ts` → componentes `"use client"` (respeta RLS).
  - `lib/supabase/admin.ts` → service_role, **salta RLS**. Solo para la API de Auth (crear usuarios, contraseñas, bloquear) y siempre después de `requerirAdmin()`.

## Seguridad (no negociable)

- RLS activado en **todas** las tablas. Las políticas usan `public.puede_ver(modulo)` y `public.puede_editar(modulo)`; catálogos compartidos se leen con `public.usuario_activo()`; administración con `public.es_admin()`.
- Roles: `admin`, `coordinador_sgc` (acceso total), `encargado` (permisos por módulo en `module_permissions`: `lectura`/`edicion`).
- En páginas: `requerirModulo("clave")` devuelve `{ sesion, puedeEditar }`; ocultar botones de edición si `!puedeEditar`. La UI es comodidad: la protección real es RLS.
- No hay registro público (`enable_signup=false`). Login = `usuario@promasys.local` (`lib/usuarios.ts`).
- Nunca exponer `SUPABASE_SERVICE_ROLE_KEY` al navegador (sin prefijo `NEXT_PUBLIC_`).

## Base de datos

- **Toda** modificación de esquema va en una migración nueva: `npm run db:nueva-migracion -- descripcion`. Nunca editar una migración ya aplicada en producción; crear otra.
- Cada tabla de negocio lleva `created_at, created_by, updated_at, updated_by` (FK a `profiles`) y dos triggers:
  ```sql
  create trigger <t>_auditoria before insert or update on public.<t>
    for each row execute function public.fijar_auditoria();
  create trigger <t>_bitacora after insert or update or delete on public.<t>
    for each row execute function public.registrar_bitacora('<modulo>'[, '<columna_padre>']);
  ```
  Para tablas hijas, pasar la columna del padre para que el cambio salga en la bitácora del registro padre.
- `revoke all ... from anon` y `grant ... to authenticated` explícitos en cada tabla nueva.
- Para embeber `profiles` con dos FKs usar el nombre de la FK: `creado:profiles!<tabla>_created_by_fkey(nombre)`.
- Probar migraciones con `npm run db:reset` (borra la base local).

## Agregar un módulo nuevo

1. Migración con tablas + RLS + triggers (el valor del enum `modulo` ya existe para los 5 módulos de v1; para uno nuevo: `alter type public.modulo add value '...'`).
2. Registrar el módulo/opciones en `src/lib/modulos.ts` (marca `disponible: true`).
3. Páginas en `src/app/(app)/<ruta>/`. Para catálogos simples reutilizar `components/catalogo/editor-catalogo.tsx`.
4. Agregar etiquetas de columnas/tablas en `components/bitacora/lista-bitacora.tsx`.
5. Reportes imprimibles: `components/reportes/` (`EncabezadoReporte`, `BotonImprimir`, clases `no-imprimir` / `solo-imprimir`).

## Convenciones

- Fechas: columnas `date` para fechas de negocio; mostrar con `fecha()` (dd/mm/aaaa) y `fechaHora()` (hora de Santo Domingo) de `lib/formato.ts`.
- Errores de Supabase al usuario con `mensajeError()` (`lib/errores.ts`). Un `update` bloqueado por RLS no da error: devuelve 0 filas, por eso se usa `.select("id")` y se revisa.
- Responsive primero: tablas con `overflow-x-auto` y columnas secundarias ocultas en móvil (`hidden md:table-cell`).
- Antes de abrir un PR: `npm run lint` y `npm run build` sin errores. PRs pequeños, un módulo a la vez.

## Decisiones tomadas

- Los documentos se suben ya aprobados: no hay flujo de aprobación en la app, solo registro.
- Archivos en el bucket privado `documentos`, ruta `<documento_id>/<original|pdf>/<archivo>`; se abren con URLs firmadas de 2 minutos.
- `procesos` y `puestos` son catálogos mínimos compartidos; sus módulos (Procesos y Riesgos, Gestión Humana) los ampliarán.
- Producción solo en intranet (Supabase self-hosted + contenedor Docker de la app, ver README).
