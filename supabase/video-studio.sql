-- FERANIX VIDEO STUDIO - estrutura de persistência do editor
-- Execute no SQL Editor do Supabase depois de foundation.sql.
-- Este arquivo não remove tabelas nem dados existentes.

create table if not exists public.editor_projects (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  aspect_ratio text not null default '16:9'
    check (aspect_ratio in ('9:16', '16:9', '1:1', '4:5')),
  width integer not null default 1920
    check (width > 0),
  height integer not null default 1080
    check (height > 0),
  fps integer not null default 30
    check (fps > 0),
  duration_seconds numeric(10,3) not null default 30
    check (duration_seconds >= 0),
  timeline_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, owner_id)
);

create table if not exists public.editor_assets (
  id uuid primary key default gen_random_uuid(),
  editor_project_id uuid not null
    references public.editor_projects(id) on delete cascade,
  asset_id uuid not null
    references public.assets(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(editor_project_id, asset_id)
);

create table if not exists public.editor_exports (
  id uuid primary key default gen_random_uuid(),
  editor_project_id uuid not null
    references public.editor_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  format text not null
    check (format in ('mp4', 'webm')),
  codec text not null
    check (codec in ('h264', 'vp8', 'vp9')),
  resolution text not null,
  duration_seconds numeric(10,3)
    check (duration_seconds is null or duration_seconds >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'rendering', 'ready', 'failed', 'cancelled')),
  storage_path text,
  created_at timestamptz not null default now()
);

create index if not exists editor_projects_owner_idx
  on public.editor_projects(owner_id);
create index if not exists editor_projects_project_idx
  on public.editor_projects(project_id);
create index if not exists editor_assets_owner_idx
  on public.editor_assets(owner_id);
create index if not exists editor_assets_editor_project_idx
  on public.editor_assets(editor_project_id);
create index if not exists editor_exports_owner_idx
  on public.editor_exports(owner_id);
create index if not exists editor_exports_editor_project_idx
  on public.editor_exports(editor_project_id);

alter table public.editor_projects enable row level security;
alter table public.editor_assets enable row level security;
alter table public.editor_exports enable row level security;

drop policy if exists "Editor projects isolated by owner" on public.editor_projects;
create policy "Editor projects isolated by owner"
  on public.editor_projects for all
  using (
  owner_id = auth.uid()
  and exists (
    select 1
    from public.projects as project
    where project.id = project_id
      and project.owner_id = auth.uid()
  )
  )
  with check (
  owner_id = auth.uid()
  and exists (
    select 1
    from public.projects as project
    where project.id = project_id
      and project.owner_id = auth.uid()
  )
  );

drop policy if exists "Editor assets isolated by owner" on public.editor_assets;
create policy "Editor assets isolated by owner"
  on public.editor_assets for all
  using (
    owner_id = auth.uid()
    and exists (
      select 1
      from public.editor_projects as editor_project
      where editor_project.id = editor_project_id
        and editor_project.owner_id = auth.uid()
    )
    and exists (
      select 1
      from public.assets as asset
      join public.editor_projects as editor_project
        on editor_project.id = editor_project_id
      where asset.id = asset_id
        and asset.owner_id = auth.uid()
        and asset.project_id = editor_project.project_id
    )
  )
  with check (
    owner_id = auth.uid()
    and exists (
      select 1
      from public.editor_projects as editor_project
      where editor_project.id = editor_project_id
        and editor_project.owner_id = auth.uid()
    )
    and exists (
      select 1
      from public.assets as asset
      join public.editor_projects as editor_project
        on editor_project.id = editor_project_id
      where asset.id = asset_id
        and asset.owner_id = auth.uid()
        and asset.project_id = editor_project.project_id
    )
  );

drop policy if exists "Editor exports isolated by owner" on public.editor_exports;
create policy "Editor exports isolated by owner"
  on public.editor_exports for all
  using (
    owner_id = auth.uid()
    and exists (
      select 1
      from public.editor_projects as editor_project
      where editor_project.id = editor_project_id
        and editor_project.owner_id = auth.uid()
    )
  )
  with check (
    owner_id = auth.uid()
    and exists (
      select 1
      from public.editor_projects as editor_project
      where editor_project.id = editor_project_id
        and editor_project.owner_id = auth.uid()
    )
  );

drop trigger if exists editor_projects_updated_at on public.editor_projects;
create trigger editor_projects_updated_at before update on public.editor_projects
for each row execute function public.handle_updated_at();
