-- FERANIX DARK VIDEOS - Fundação do banco de dados
-- Execute este arquivo inteiro no SQL Editor do Supabase.

create extension if not exists "pgcrypto";

-- Tipos
do $$ begin
  create type public.character_status as enum ('ativo', 'inativo', 'arquivado');
  exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.project_status as enum (
    'ideia',
    'pesquisa',
    'roteiro',
    'planejamento_de_cenas',
    'imagens',
    'animacao',
    'narracao',
    'edicao',
    'revisao',
    'publicacao',
    'arquivado'
  );
  exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.scene_status as enum (
    'pendente',
    'roteirizada',
    'prompt_pronto',
    'gerando',
    'gerada',
    'revisao',
    'aprovada'
  );
  exception when duplicate_object then null;
end $$;

-- Atualiza updated_at automaticamente
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Perfil vinculado ao usuário autenticado
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cria perfil automaticamente após cadastro
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Personagens
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  nickname text,
  description text,
  status public.character_status not null default 'ativo',
  category text,

  physical_appearance text,
  apparent_age text,
  hair text,
  face text,
  eyes text,
  body text,
  clothes text,
  accessories text,
  tattoos text,
  distinctive_features text,
  visual_style text,

  personality text,
  voice_tone text,
  speaking_style text,
  vocabulary text,
  behavior text,
  language text,
  target_audience text,

  consistency_rules text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.character_versions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid not null references public.characters(id) on delete cascade,
  version integer not null,
  data jsonb not null,
  notes text,
  created_at timestamptz not null default now(),
  unique(character_id, version)
);

-- Canais e nichos
create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  niche text,
  target_audience text,
  language text,
  video_format text,
  desired_duration text,
  communication_style text,
  publishing_platforms jsonb not null default '[]'::jsonb,
  visual_identity text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Projetos
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  channel_id uuid references public.channels(id) on delete set null,
  character_id uuid references public.characters(id) on delete set null,
  name text not null,
  niche text,
  objective text,
  platform text,
  format text,
  desired_duration text,
  status public.project_status not null default 'ideia',
  approved_script_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Roteiros
create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text,
  content text,
  version integer not null default 1,
  approved boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects
  add constraint projects_approved_script
  foreign key (approved_script_id)
  references public.scripts(id)
  on delete set null;

-- Cenas / storyboard
create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  script_id uuid references public.scripts(id) on delete set null,
  scene_number integer not null,
  script_excerpt text,
  narration text,
  visual_description text,
  image_prompt text,
  animation_prompt text,
  selected_tool text,
  generation_url text,
  output_asset_id uuid,
  status public.scene_status not null default 'pendente',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, scene_number)
);

-- Arquivos e ativos
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  character_id uuid references public.characters(id) on delete set null,
  name text not null,
  category text not null,
  storage_bucket text not null default 'feranix-assets',
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

alter table public.scenes
  add constraint scenes_output_asset
  foreign key (output_asset_id)
  references public.assets(id)
  on delete set null;

-- Histórico de atividades
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Triggers de updated_at
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.handle_updated_at();

drop trigger if exists characters_updated_at on public.characters;
create trigger characters_updated_at before update on public.characters
for each row execute function public.handle_updated_at();

drop trigger if exists channels_updated_at on public.channels;
create trigger channels_updated_at before update on public.channels
for each row execute function public.handle_updated_at();

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
for each row execute function public.handle_updated_at();

drop trigger if exists scripts_updated_at on public.scripts;
create trigger scripts_updated_at before update on public.scripts
for each row execute function public.handle_updated_at();

drop trigger if exists scenes_updated_at on public.scenes;
create trigger scenes_updated_at before update on public.scenes
for each row execute function public.handle_updated_at();

-- Índices
create index if not exists characters_owner_idx on public.characters(owner_id);
create index if not exists channels_owner_idx on public.channels(owner_id);
create index if not exists projects_owner_idx on public.projects(owner_id);
create index if not exists projects_status_idx on public.projects(status);
create index if not exists scripts_project_idx on public.scripts(project_id);
create index if not exists scenes_project_sort_idx on public.scenes(project_id, sort_order);
create index if not exists assets_owner_idx on public.assets(owner_id);
create index if not exists activities_owner_created_idx on public.activities(owner_id, created_at desc);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.character_versions enable row level security;
alter table public.channels enable row level security;
alter table public.projects enable row level security;
alter table public.scripts enable row level security;
alter table public.scenes enable row level security;
alter table public.assets enable row level security;
alter table public.activities enable row level security;

-- Perfil
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (id = auth.uid());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Políticas por owner_id
drop policy if exists "Characters isolated by owner" on public.characters;
create policy "Characters isolated by owner"
  on public.characters for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Character versions isolated by owner" on public.character_versions;
create policy "Character versions isolated by owner"
  on public.character_versions for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Channels isolated by owner" on public.channels;
create policy "Channels isolated by owner"
  on public.channels for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Projects isolated by owner" on public.projects;
create policy "Projects isolated by owner"
  on public.projects for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Scripts isolated by owner" on public.scripts;
create policy "Scripts isolated by owner"
  on public.scripts for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Scenes isolated by owner" on public.scenes;
create policy "Scenes isolated by owner"
  on public.scenes for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Assets isolated by owner" on public.assets;
create policy "Assets isolated by owner"
  on public.assets for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Activities isolated by owner" on public.activities;
create policy "Activities isolated by owner"
  on public.activities for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Storage privado com arquivos separados por usuário
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'feranix-assets',
  'feranix-assets',
  false,
  52428800,
  null
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit;

drop policy if exists "Users access own assets" on storage.objects;
create policy "Users access own assets"
  on storage.objects for all
  using (
    bucket_id = 'feranix-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'feranix-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
