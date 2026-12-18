-- =============================================================================
-- PROMASYS · Migración 0200 · Catálogos compartidos entre módulos
-- procesos: dueño = módulo Procesos y Riesgos (se ampliará en ese módulo).
-- puestos:  dueño = módulo Gestión Humana (se ampliará en ese módulo).
-- Cualquier usuario activo puede leerlos porque otros módulos los referencian.
-- =============================================================================

create table public.procesos (
  id           uuid primary key default gen_random_uuid(),
  codigo       text not null unique,
  descripcion  text not null,
  responsable  text,
  estatus      text not null default 'activo' check (estatus in ('activo', 'inactivo')),
  notas        text,
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) on delete set null,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id) on delete set null
);

comment on table public.procesos is 'Maestro de procesos (versión mínima). Lo completa el módulo Procesos y Riesgos.';

create table public.puestos (
  id           uuid primary key default gen_random_uuid(),
  codigo       text unique,
  descripcion  text not null unique,
  activo       boolean not null default true,
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) on delete set null,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id) on delete set null
);

comment on table public.puestos is 'Puestos / posiciones (versión mínima). Lo completa el módulo Gestión Humana.';

create trigger procesos_auditoria before insert or update on public.procesos
  for each row execute function public.fijar_auditoria();
create trigger procesos_bitacora after insert or update or delete on public.procesos
  for each row execute function public.registrar_bitacora('procesos_riesgos');

create trigger puestos_auditoria before insert or update on public.puestos
  for each row execute function public.fijar_auditoria();
create trigger puestos_bitacora after insert or update or delete on public.puestos
  for each row execute function public.registrar_bitacora('gestion_humana');

alter table public.procesos enable row level security;
alter table public.puestos enable row level security;

create policy "procesos: leer" on public.procesos
  for select to authenticated using (public.usuario_activo());
create policy "procesos: crear" on public.procesos
  for insert to authenticated with check (public.puede_editar('procesos_riesgos'));
create policy "procesos: modificar" on public.procesos
  for update to authenticated using (public.puede_editar('procesos_riesgos')) with check (public.puede_editar('procesos_riesgos'));
create policy "procesos: eliminar" on public.procesos
  for delete to authenticated using (public.puede_editar('procesos_riesgos'));

create policy "puestos: leer" on public.puestos
  for select to authenticated using (public.usuario_activo());
create policy "puestos: crear" on public.puestos
  for insert to authenticated with check (public.puede_editar('gestion_humana'));
create policy "puestos: modificar" on public.puestos
  for update to authenticated using (public.puede_editar('gestion_humana')) with check (public.puede_editar('gestion_humana'));
create policy "puestos: eliminar" on public.puestos
  for delete to authenticated using (public.puede_editar('gestion_humana'));

revoke all on public.procesos, public.puestos from anon;
grant select, insert, update, delete on public.procesos, public.puestos to authenticated;
