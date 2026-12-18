-- =============================================================================
-- PROMASYS · Migración 0300 · Módulo Gestión Documental
-- Maestro de documentos, tipos, requisitos de normas, historial de cambios,
-- matriz de distribución y archivos (original y PDF) en Storage.
-- Los documentos se registran ya aprobados: no hay flujo de aprobación.
-- =============================================================================

create type public.doc_estatus as enum ('en_proceso', 'vigente', 'obsoleto');
create type public.doc_tipo_control as enum ('documento', 'registro');
create type public.doc_tipo_archivo as enum ('fisico', 'digital', 'fisico_digital');
create type public.norma as enum ('iso_9001', 'aisc_207');

-- ---------------------------------------------------------------------------
-- Requisitos de normas (cláusulas ISO 9001:2015 y AISC 207)
-- ---------------------------------------------------------------------------
create table public.requisitos_norma (
  id           uuid primary key default gen_random_uuid(),
  norma        public.norma not null,
  clausula     text not null,
  descripcion  text not null,
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) on delete set null,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id) on delete set null,
  unique (norma, clausula)
);

-- ---------------------------------------------------------------------------
-- Tipos de documento (FO Formato, PR Procedimiento, ...)
-- nivel: 1 Manuales y políticas, 2 Procedimientos, 3 Instructivos, 4 Registros
-- ---------------------------------------------------------------------------
create table public.doc_tipos (
  id           uuid primary key default gen_random_uuid(),
  codigo       text not null unique,
  descripcion  text not null,
  nivel        smallint not null check (nivel between 1 and 4),
  activo       boolean not null default true,
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) on delete set null,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Maestro de documentos
-- ---------------------------------------------------------------------------
create table public.documentos (
  id                    uuid primary key default gen_random_uuid(),
  codigo                text not null unique,
  descripcion           text not null,
  proceso_id            uuid references public.procesos (id) on delete restrict,
  tipo_id               uuid references public.doc_tipos (id) on delete restrict,
  estatus               public.doc_estatus not null default 'vigente',
  requisito_iso_id      uuid references public.requisitos_norma (id) on delete set null,
  requisito_aisc_id     uuid references public.requisitos_norma (id) on delete set null,
  revision              integer not null default 0 check (revision >= 0),
  fecha_vigencia        date,
  fecha_aprobacion      date,
  fecha_revision        date,
  elaborado_por_id      uuid references public.puestos (id) on delete set null,
  verificado_por_id     uuid references public.puestos (id) on delete set null,
  aprobado_por_id       uuid references public.puestos (id) on delete set null,
  -- Control de documentos y registros
  tipo_control          public.doc_tipo_control not null default 'documento',
  aplica_aisc           boolean not null default false,
  area_archivo_id       uuid references public.puestos (id) on delete set null,
  tipo_archivo          public.doc_tipo_archivo,
  destino               text check (destino in ('permanente', 'archivo_inactivo', 'destruccion')),
  retencion             text,
  notas                 text,
  -- Archivos en Storage (bucket "documentos")
  archivo_original_path   text,
  archivo_original_nombre text,
  archivo_pdf_path        text,
  archivo_pdf_nombre      text,
  created_at            timestamptz not null default now(),
  created_by            uuid references public.profiles (id) on delete set null,
  updated_at            timestamptz not null default now(),
  updated_by            uuid references public.profiles (id) on delete set null
);

create index documentos_proceso_idx on public.documentos (proceso_id);
create index documentos_tipo_idx on public.documentos (tipo_id);
create index documentos_estatus_idx on public.documentos (estatus);

comment on column public.documentos.aplica_aisc is 'El documento forma parte del sistema AISC (equivale a "AISC Sí/No" del FileMaker).';
comment on column public.documentos.area_archivo_id is 'Puesto/área responsable de archivar el documento o registro.';

-- ---------------------------------------------------------------------------
-- Historial de cambios del documento (pestaña "Cambio Documentos")
-- ---------------------------------------------------------------------------
create table public.documento_cambios (
  id             uuid primary key default gen_random_uuid(),
  documento_id   uuid not null references public.documentos (id) on delete cascade,
  revision       integer not null check (revision >= 0),
  fecha          date not null default current_date,
  descripcion    text not null,
  motivo         text,
  solicitado_por text,
  created_at     timestamptz not null default now(),
  created_by     uuid references public.profiles (id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles (id) on delete set null
);

create index documento_cambios_doc_idx on public.documento_cambios (documento_id, revision desc);

-- ---------------------------------------------------------------------------
-- Distribución (matriz de distribución: a qué puestos se entrega cada documento)
-- ---------------------------------------------------------------------------
create table public.documento_distribucion (
  id             uuid primary key default gen_random_uuid(),
  documento_id   uuid not null references public.documentos (id) on delete cascade,
  puesto_id      uuid not null references public.puestos (id) on delete cascade,
  tipo_copia     text not null default 'digital' check (tipo_copia in ('fisica', 'digital')),
  copias         integer not null default 1 check (copias > 0),
  fecha_entrega  date,
  created_at     timestamptz not null default now(),
  created_by     uuid references public.profiles (id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles (id) on delete set null,
  unique (documento_id, puesto_id)
);

create index documento_distribucion_puesto_idx on public.documento_distribucion (puesto_id);

-- ---------------------------------------------------------------------------
-- Triggers de auditoría y bitácora
-- ---------------------------------------------------------------------------
create trigger requisitos_norma_auditoria before insert or update on public.requisitos_norma
  for each row execute function public.fijar_auditoria();
create trigger requisitos_norma_bitacora after insert or update or delete on public.requisitos_norma
  for each row execute function public.registrar_bitacora('gestion_documental');

create trigger doc_tipos_auditoria before insert or update on public.doc_tipos
  for each row execute function public.fijar_auditoria();
create trigger doc_tipos_bitacora after insert or update or delete on public.doc_tipos
  for each row execute function public.registrar_bitacora('gestion_documental');

create trigger documentos_auditoria before insert or update on public.documentos
  for each row execute function public.fijar_auditoria();
create trigger documentos_bitacora after insert or update or delete on public.documentos
  for each row execute function public.registrar_bitacora('gestion_documental');

create trigger documento_cambios_auditoria before insert or update on public.documento_cambios
  for each row execute function public.fijar_auditoria();
create trigger documento_cambios_bitacora after insert or update or delete on public.documento_cambios
  for each row execute function public.registrar_bitacora('gestion_documental', 'documento_id');

create trigger documento_distribucion_auditoria before insert or update on public.documento_distribucion
  for each row execute function public.fijar_auditoria();
create trigger documento_distribucion_bitacora after insert or update or delete on public.documento_distribucion
  for each row execute function public.registrar_bitacora('gestion_documental', 'documento_id');

-- ---------------------------------------------------------------------------
-- RLS: ver = acceso de lectura al módulo; escribir = acceso de edición.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['documentos', 'documento_cambios', 'documento_distribucion'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s: ver" on public.%I for select to authenticated using (public.puede_ver(''gestion_documental''))', t, t);
    execute format('create policy "%s: crear" on public.%I for insert to authenticated with check (public.puede_editar(''gestion_documental''))', t, t);
    execute format('create policy "%s: modificar" on public.%I for update to authenticated using (public.puede_editar(''gestion_documental'')) with check (public.puede_editar(''gestion_documental''))', t, t);
    execute format('create policy "%s: eliminar" on public.%I for delete to authenticated using (public.puede_editar(''gestion_documental''))', t, t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;

  -- Catálogos: todos los usuarios activos los leen (otros módulos los citan).
  foreach t in array array['doc_tipos', 'requisitos_norma'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s: leer" on public.%I for select to authenticated using (public.usuario_activo())', t, t);
    execute format('create policy "%s: crear" on public.%I for insert to authenticated with check (public.puede_editar(''gestion_documental''))', t, t);
    execute format('create policy "%s: modificar" on public.%I for update to authenticated using (public.puede_editar(''gestion_documental'')) with check (public.puede_editar(''gestion_documental''))', t, t);
    execute format('create policy "%s: eliminar" on public.%I for delete to authenticated using (public.puede_editar(''gestion_documental''))', t, t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage: bucket privado "documentos". Ruta: <documento_id>/<original|pdf>/<archivo>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 52428800)
on conflict (id) do nothing;

create policy "documentos: ver archivos" on storage.objects
  for select to authenticated
  using (bucket_id = 'documentos' and public.puede_ver('gestion_documental'));
create policy "documentos: subir archivos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documentos' and public.puede_editar('gestion_documental'));
create policy "documentos: reemplazar archivos" on storage.objects
  for update to authenticated
  using (bucket_id = 'documentos' and public.puede_editar('gestion_documental'))
  with check (bucket_id = 'documentos' and public.puede_editar('gestion_documental'));
create policy "documentos: borrar archivos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documentos' and public.puede_editar('gestion_documental'));

-- ---------------------------------------------------------------------------
-- Datos iniciales de catálogo (se pueden editar desde la app)
-- ---------------------------------------------------------------------------
insert into public.doc_tipos (codigo, descripcion, nivel) values
  ('MA', 'Manual', 1),
  ('PO', 'Política', 1),
  ('FP', 'Ficha de proceso', 2),
  ('PR', 'Procedimiento', 2),
  ('DP', 'Descripción de puesto', 3),
  ('IT', 'Instructivo', 3),
  ('LM', 'Lista maestra', 4),
  ('FO', 'Formato', 4)
on conflict (codigo) do nothing;

insert into public.requisitos_norma (norma, clausula, descripcion) values
  ('iso_9001', '4.1', 'Comprensión de la organización y de su contexto'),
  ('iso_9001', '4.2', 'Comprensión de las necesidades y expectativas de las partes interesadas'),
  ('iso_9001', '4.3', 'Determinación del alcance del sistema de gestión de la calidad'),
  ('iso_9001', '4.4', 'Sistema de gestión de la calidad y sus procesos'),
  ('iso_9001', '5.1', 'Liderazgo y compromiso'),
  ('iso_9001', '5.2', 'Política de la calidad'),
  ('iso_9001', '5.3', 'Roles, responsabilidades y autoridades en la organización'),
  ('iso_9001', '6.1', 'Acciones para abordar riesgos y oportunidades'),
  ('iso_9001', '6.2', 'Objetivos de la calidad y planificación para lograrlos'),
  ('iso_9001', '6.3', 'Planificación de los cambios'),
  ('iso_9001', '7.1.1', 'Recursos: generalidades'),
  ('iso_9001', '7.1.2', 'Personas'),
  ('iso_9001', '7.1.3', 'Infraestructura'),
  ('iso_9001', '7.1.4', 'Ambiente para la operación de los procesos'),
  ('iso_9001', '7.1.5', 'Recursos de seguimiento y medición'),
  ('iso_9001', '7.1.6', 'Conocimientos de la organización'),
  ('iso_9001', '7.2', 'Competencia'),
  ('iso_9001', '7.3', 'Toma de conciencia'),
  ('iso_9001', '7.4', 'Comunicación'),
  ('iso_9001', '7.5', 'Información documentada'),
  ('iso_9001', '8.1', 'Planificación y control operacional'),
  ('iso_9001', '8.2', 'Requisitos para los productos y servicios'),
  ('iso_9001', '8.3', 'Diseño y desarrollo de los productos y servicios'),
  ('iso_9001', '8.4', 'Control de los procesos, productos y servicios suministrados externamente'),
  ('iso_9001', '8.5.1', 'Control de la producción y de la provisión del servicio'),
  ('iso_9001', '8.5.2', 'Identificación y trazabilidad'),
  ('iso_9001', '8.5.3', 'Propiedad perteneciente a los clientes o proveedores externos'),
  ('iso_9001', '8.5.4', 'Preservación'),
  ('iso_9001', '8.5.5', 'Actividades posteriores a la entrega'),
  ('iso_9001', '8.5.6', 'Control de los cambios'),
  ('iso_9001', '8.6', 'Liberación de los productos y servicios'),
  ('iso_9001', '8.7', 'Control de las salidas no conformes'),
  ('iso_9001', '9.1.1', 'Seguimiento, medición, análisis y evaluación: generalidades'),
  ('iso_9001', '9.1.2', 'Satisfacción del cliente'),
  ('iso_9001', '9.1.3', 'Análisis y evaluación'),
  ('iso_9001', '9.2', 'Auditoría interna'),
  ('iso_9001', '9.3', 'Revisión por la dirección'),
  ('iso_9001', '10.1', 'Mejora: generalidades'),
  ('iso_9001', '10.2', 'No conformidad y acción correctiva'),
  ('iso_9001', '10.3', 'Mejora continua')
on conflict (norma, clausula) do nothing;
