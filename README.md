# PROMASYS · Processes Management System

ERP web del Sistema de Gestión de Calidad de **Steeltec** (estructuras metálicas, Rep. Dominicana), conforme a ISO 9001:2015 y AISC 207. Reemplaza el sistema actual en FileMaker.

- **Frontend/servidor:** Next.js 16 + TypeScript + Tailwind CSS 4
- **Base de datos, login y archivos:** Supabase (Postgres + Auth + Storage), con Row Level Security en todas las tablas
- **Producción:** Supabase self-hosted con Docker en el servidor de la empresa, solo intranet

## Estado actual (v0.1)

| Módulo | Estado |
| --- | --- |
| Base: login, roles, permisos por módulo, bitácora de cambios | ✅ |
| Gestión Documental | ✅ Maestro de documentos, tipos, requisitos ISO/AISC, archivos original y PDF, historial de cambios, distribución, listas maestras y matriz de distribución imprimibles |
| Procesos y Riesgos | Solo maestro de procesos básico |
| Gestión Humana | Solo catálogo de puestos básico |
| Acciones y Auditoría | Próximamente |
| Proveedores | Próximamente |

## Roles y permisos

- **Administrador:** todo, y gestiona usuarios y permisos (menú Administración).
- **Coordinador SGC:** ve y edita todos los módulos.
- **Encargado de departamento:** solo los módulos que el admin le asigne, en *lectura* o *edición*.

Los permisos se aplican en la base de datos (RLS), no solo en las pantallas: aunque alguien intente saltarse la app, Postgres rechaza lo que no le corresponde. Cada cambio queda en la **bitácora** (quién, qué campo, valor antes y después, cuándo).

Los usuarios entran con **usuario y contraseña** que crea el admin. Internamente Supabase guarda `usuario@promasys.local`; el correo real de la empresa es opcional y solo informativo.

---

## Correr en local (Windows + VS Code)

### 1. Instalar una sola vez

1. **Git:** https://git-scm.com/download/win
2. **Node.js 22 LTS:** https://nodejs.org (instalador `.msi`)
3. **Docker Desktop:** https://www.docker.com/products/docker-desktop/ — al instalar deja marcada la opción *WSL 2*. Reinicia si lo pide y abre Docker Desktop (debe quedar en verde, *Engine running*).
4. **VS Code:** https://code.visualstudio.com — extensiones recomendadas: *ESLint*, *Tailwind CSS IntelliSense*, *PostgreSQL* (opcional).

### 2. Clonar y preparar

En VS Code: `Ctrl+Shift+P` → **Git: Clone** → `https://github.com/VictorVRosario/promasys`. Luego abre una terminal (`Ctrl+ñ` o *Terminal → New Terminal*) y ejecuta:

```powershell
npm install
npx supabase start
```

`supabase start` descarga las imágenes de Docker la primera vez (unos minutos), crea la base de datos y aplica todas las migraciones de `supabase/migrations` más los datos de ejemplo de `supabase/seed.sql`. Al terminar muestra las URLs y claves.

### 3. Variables de entorno

Copia `.env.example` como `.env.local` y completa con lo que mostró `supabase start` (puedes verlo otra vez con `npx supabase status`):

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<Publishable key (sb_publishable_...) o anon key>
SUPABASE_SERVICE_ROLE_KEY=<Secret key (sb_secret_...) o service_role key>
```

### 4. Crear tu usuario administrador

```powershell
npm run crear-admin -- vrosario "Victor Rosario" UnaClaveSegura123
```

(Si lo ejecutas otra vez con el mismo usuario, le restablece la contraseña.)

### 5. Arrancar la app

```powershell
npm run dev
```

Abre http://localhost:3000 y entra con el usuario que creaste. Para probar desde el teléfono en la misma Wi‑Fi: `npx next dev -H 0.0.0.0` y abre `http://<IP-de-tu-PC>:3000` (para que el teléfono también llegue a Supabase, usa la IP de tu PC en `NEXT_PUBLIC_SUPABASE_URL`).

### Comandos útiles

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | App en modo desarrollo |
| `npm run build` | Compila para producción (también revisa tipos) |
| `npm run lint` | Revisa el código |
| `npx supabase status` | Ver URLs y claves locales |
| `npx supabase stop` | Apagar Supabase local (los datos se conservan) |
| `npm run db:reset` | **Borra** la base local y la recrea desde las migraciones + seed |
| `npm run db:nueva-migracion -- nombre` | Crea un archivo de migración nuevo en `supabase/migrations` |
| `npm run crear-admin -- usuario "Nombre" clave` | Crea o restablece un administrador |

Studio (panel web de Supabase) queda en http://127.0.0.1:54323 para ver tablas y archivos.

---

## Desplegar en el servidor de la empresa (Linux + Docker, solo intranet)

Requisitos del servidor: Linux con Docker y Docker Compose, ~4 GB de RAM libres y acceso desde la red interna. **No abrir puertos a internet**; para el teléfono fuera de la oficina usar la VPN.

### 1. Supabase self-hosted

Sigue la guía oficial: https://supabase.com/docs/guides/self-hosting/docker

```bash
git clone --depth 1 https://github.com/supabase/supabase
mkdir -p /opt/supabase && cp -r supabase/docker/* /opt/supabase && cp supabase/docker/.env.example /opt/supabase/.env
cd /opt/supabase
# Edita .env: cambia POSTGRES_PASSWORD, JWT_SECRET, ANON_KEY, SERVICE_ROLE_KEY, DASHBOARD_PASSWORD (la guía explica cómo generarlas)
# SITE_URL=http://<ip-servidor>:3000   API_EXTERNAL_URL=http://<ip-servidor>:8000
# DISABLE_SIGNUP=true   (los usuarios solo los crea el admin)
docker compose pull && docker compose up -d
```

### 2. Aplicar las migraciones de PROMASYS

Desde tu PC (o el servidor) con el repo clonado:

```bash
npx supabase db push --db-url "postgresql://postgres:<POSTGRES_PASSWORD>@<ip-servidor>:5432/postgres"
```

Esto aplica solo las migraciones que falten. **Nunca** hagas cambios a mano en la base de producción: todo cambio va en una migración del repo. (No se carga `seed.sql`, que es solo para desarrollo.)

### 3. La app

```bash
git clone https://github.com/VictorVRosario/promasys && cd promasys
docker build -t promasys \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=http://<ip-servidor>:8000 \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY> .
docker run -d --name promasys -p 3000:3000 \
  -e SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY> --restart unless-stopped promasys
```

Crea el primer admin con `npm run crear-admin` apuntando `.env.local` al servidor, y entra en `http://<ip-servidor>:3000`.

Para actualizar: `git pull`, `npx supabase db push --db-url ...`, y repetir `docker build` + `docker rm -f promasys` + `docker run`.

### Respaldos

Programa un respaldo diario de la base (`pg_dump`) y de la carpeta de Storage (`/opt/supabase/volumes/storage`), y guárdalo fuera del servidor.

---

## Estructura del proyecto

```
supabase/
  migrations/        Migraciones SQL versionadas (única forma de cambiar la base)
  seed.sql           Datos de ejemplo solo para desarrollo local
  config.jsonc       Configuración de Supabase local
src/
  proxy.ts           Refresca la sesión y manda al login a quien no ha entrado
  app/login/         Pantalla de login
  app/(app)/         Todas las pantallas con sesión (menú lateral)
    gestion-documental/   Módulo Gestión Documental
    admin/                Usuarios, permisos y bitácora
  components/        Componentes reutilizables (ui, catálogo editable, bitácora, reportes)
  lib/               Clientes de Supabase, sesión y permisos, módulos, formatos
scripts/crear-admin.mjs  Crea el primer administrador
```

Más detalle técnico y convenciones en [CLAUDE.md](CLAUDE.md).
