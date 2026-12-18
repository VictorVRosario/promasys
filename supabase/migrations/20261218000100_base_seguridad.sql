-- =============================================================================
-- PROMASYS · Migración 0100 · Base de seguridad
-- Perfiles de usuario, roles, permisos por módulo, funciones de autorización,
-- campos de auditoría (creado/modificado por y cuándo) y bitácora de cambios.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.rol_usuario as enum ('admin', 'coordinador_sgc', 'encargado');

create type public.modulo as enum (
  'gestion_documental',
  'procesos_riesgos',
  'gestion_humana',
  'acciones_auditoria',
  'proveedores'
);

create type public.nivel_acceso as enum ('lectura', 'edicion');

-- ---------------------------------------------------------------------------
-- Perfiles (1 a 1 con auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique check (username ~ '^[a-z0-9._-]{3,40}$'),
  nombre      text not null,
  cargo       text,
  email       text,
  rol         public.rol_usuario not null default 'encargado',
  activo      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'Usuarios de PROMASYS. El login real vive en auth.users; aquí van nombre, rol y estado.';
comment on column public.profiles.email is 'Correo real de la empresa (opcional). El login usa username@promasys.local si no hay correo.';

-- ---------------------------------------------------------------------------
-- Permisos por módulo (solo aplican al rol "encargado")
-- ---------------------------------------------------------------------------
create table public.module_permissions (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  modulo      public.modulo not null,
  acceso      public.nivel_acceso not null default 'lectura',
  created_at  timestamptz not null default now(),
  primary key (user_id, modulo)
);

comment on table public.module_permissions is 'Acceso de cada encargado a cada módulo. Admin y Coordinador SGC tienen acceso total sin filas aquí.';

-- ---------------------------------------------------------------------------
-- Funciones de autorización (usadas por las políticas RLS)
-- security definer para poder leer profiles/module_permissions sin recursión.
-- ---------------------------------------------------------------------------
create or replace function public.rol_actual()
returns public.rol_usuario
language sql stable security definer set search_path = ''
as $$
  select p.rol from public.profiles p where p.id = auth.uid() and p.activo
$$;

create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.rol_actual() = 'admin', false)
$$;

create or replace function public.puede_ver(p_modulo public.modulo)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case public.rol_actual()
    when 'admin' then true
    when 'coordinador_sgc' then true
    when 'encargado' then exists (
      select 1 from public.module_permissions mp
      where mp.user_id = auth.uid() and mp.modulo = p_modulo
    )
    else false
  end
$$;

create or replace function public.puede_editar(p_modulo public.modulo)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case public.rol_actual()
    when 'admin' then true
    when 'coordinador_sgc' then true
    when 'encargado' then exists (
      select 1 from public.module_permissions mp
      where mp.user_id = auth.uid() and mp.modulo = p_modulo and mp.acceso = 'edicion'
    )
    else false
  end
$$;

-- Usuario activo cualquiera (para catálogos compartidos de solo lectura).
create or replace function public.usuario_activo()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.rol_actual() is not null
$$;

-- ---------------------------------------------------------------------------
-- Alta automática del perfil cuando el admin crea un usuario en Auth.
-- Los datos llegan en user_metadata: username, nombre, rol, cargo, email_empresa.
-- ---------------------------------------------------------------------------
create or replace function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, username, nombre, cargo, email, rol)
  values (
    new.id,
    lower(coalesce(v_meta ->> 'username', split_part(new.email, '@', 1))),
    coalesce(v_meta ->> 'nombre', split_part(new.email, '@', 1)),
    v_meta ->> 'cargo',
    v_meta ->> 'email_empresa',
    coalesce((v_meta ->> 'rol')::public.rol_usuario, 'encargado')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- ---------------------------------------------------------------------------
-- Campos de auditoría: created_at/by y updated_at/by en cada tabla de negocio.
-- ---------------------------------------------------------------------------
create or replace function public.fijar_auditoria()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := coalesce(auth.uid(), new.created_by);
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;

-- profiles solo lleva updated_at
create or replace function public.fijar_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.fijar_updated_at();

-- ---------------------------------------------------------------------------
-- Bitácora de cambios: quién cambió qué, cuándo, con valores antes/después.
-- ---------------------------------------------------------------------------
create table public.bitacora (
  id           bigint generated always as identity primary key,
  tabla        text not null,
  registro_id  uuid,
  modulo       public.modulo,           -- null = administración (solo admin)
  accion       text not null check (accion in ('INSERT', 'UPDATE', 'DELETE')),
  cambios      jsonb,                   -- UPDATE: {campo: {antes, despues}}; INSERT/DELETE: fila completa
  usuario_id   uuid references public.profiles (id) on delete set null,
  fecha        timestamptz not null default now()
);

create index bitacora_registro_idx on public.bitacora (tabla, registro_id, fecha desc);
create index bitacora_fecha_idx on public.bitacora (fecha desc);

comment on table public.bitacora is 'Historial automático de cambios. Lo llena el trigger registrar_bitacora(); nadie escribe aquí directamente.';

-- Uso: create trigger ... execute function public.registrar_bitacora('gestion_documental');
--      Para tablas hijas pasar también la columna padre: registrar_bitacora('gestion_documental', 'documento_id')
--      así el cambio aparece en la bitácora del registro padre.
create or replace function public.registrar_bitacora()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_modulo     public.modulo := nullif(tg_argv[0], '')::public.modulo;
  v_col_padre  text := tg_argv[1];
  v_old        jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new        jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_fila       jsonb := coalesce(v_new, v_old);
  v_id         uuid;
  v_tabla      text := tg_table_name;
  v_cambios    jsonb;
  v_ignorar    text[] := array['created_at', 'created_by', 'updated_at', 'updated_by'];
begin
  if v_col_padre is not null then
    v_id := (v_fila ->> v_col_padre)::uuid;
  else
    v_id := (v_fila ->> 'id')::uuid;
  end if;

  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, jsonb_build_object('antes', v_old -> k, 'despues', v_new -> k))
      into v_cambios
      from jsonb_object_keys(v_new) as k
     where k <> all (v_ignorar)
       and (v_old -> k) is distinct from (v_new -> k);
    if v_cambios is null then
      return null; -- nada relevante cambió
    end if;
  else
    v_cambios := (select jsonb_object_agg(key, value) from jsonb_each(v_fila) where key <> all (v_ignorar));
  end if;

  insert into public.bitacora (tabla, registro_id, modulo, accion, cambios, usuario_id)
  values (v_tabla, v_id, v_modulo, tg_op, v_cambios, auth.uid());

  return null;
end;
$$;

create trigger profiles_bitacora
  after insert or update or delete on public.profiles
  for each row execute function public.registrar_bitacora('');

create trigger module_permissions_bitacora
  after insert or update or delete on public.module_permissions
  for each row execute function public.registrar_bitacora('', 'user_id');

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.module_permissions enable row level security;
alter table public.bitacora enable row level security;

-- Cualquier usuario activo ve la lista de usuarios (para mostrar "creado por").
create policy "profiles: ver usuarios activos" on public.profiles
  for select to authenticated using (public.usuario_activo() or id = auth.uid());
create policy "profiles: admin modifica" on public.profiles
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "profiles: admin elimina" on public.profiles
  for delete to authenticated using (public.es_admin());
-- (el insert lo hace el trigger de auth.users)

create policy "permisos: ver propios o admin" on public.module_permissions
  for select to authenticated using (user_id = auth.uid() or public.es_admin());
create policy "permisos: admin inserta" on public.module_permissions
  for insert to authenticated with check (public.es_admin());
create policy "permisos: admin modifica" on public.module_permissions
  for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "permisos: admin elimina" on public.module_permissions
  for delete to authenticated using (public.es_admin());

create policy "bitacora: ver según módulo" on public.bitacora
  for select to authenticated using (
    case when modulo is null then public.es_admin() else public.puede_ver(modulo) end
  );

-- ---------------------------------------------------------------------------
-- Privilegios: la app solo usa el rol "authenticated". "anon" no ve nada.
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.module_permissions, public.bitacora from anon;
grant select, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.module_permissions to authenticated;
grant select on public.bitacora to authenticated;

grant execute on function public.rol_actual(), public.es_admin(), public.usuario_activo(),
  public.puede_ver(public.modulo), public.puede_editar(public.modulo) to authenticated;
