-- Datos de ejemplo SOLO para desarrollo local (se cargan con `npx supabase db reset`).
-- No se usan en producción. Los usuarios se crean con `npm run crear-admin` y desde la app.

insert into public.procesos (codigo, descripcion, responsable) values
  ('SG', 'Sistema de Gestión Calidad y Procesos', 'Coordinador SGC'),
  ('AC', 'Aseguramiento de Calidad - Control', 'Encargado de Calidad'),
  ('DD', 'Diseño y Desarrollo - Ingeniería', 'Gerente de Ingeniería'),
  ('LA', 'Logística de Abastecimiento', 'Encargado Costos y Proyectos'),
  ('GH', 'Gestión Humana', 'Encargado Gestión Humana')
on conflict (codigo) do nothing;

insert into public.puestos (codigo, descripcion) values
  ('ST-DP-GH-01', 'Gerente General'),
  (null, 'Coordinador SGC'),
  (null, 'Gerente de Planta'),
  (null, 'Gerente de Ingeniería'),
  (null, 'Encargado de Calidad'),
  (null, 'Encargado Gestión Humana'),
  (null, 'Encargado Costos y Proyectos')
on conflict do nothing;

insert into public.requisitos_norma (norma, clausula, descripcion) values
  ('aisc_207', 'EJEMPLO', 'Reemplazar por las secciones reales de AISC 207 que use Steeltec')
on conflict do nothing;
