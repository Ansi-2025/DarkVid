-- FERANIX DARK VIDEOS - módulos pessoais de produção
-- Execute no Supabase SQL Editor depois de foundation.sql.
-- Não remove tabelas existentes nem apaga dados.

create table if not exists public.tools (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  official_url text,
  description text,
  plan_notes text,
  commercial_use text not null default 'não confirmado',
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  description text,
  storage_bucket text not null default 'feranix-assets',
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  processing_status text not null default 'uploaded'
    check (processing_status in ('uploaded', 'indexed', 'failed', 'not_indexed')),
  created_at timestamptz not null default now()
);

create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null,
  content text not null,
  compatible_tool text,
  character_id uuid references public.characters(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  favorite boolean not null default false,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  channel_id uuid references public.channels(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  platform text not null,
  url text,
  published_at date,
  views bigint not null default 0,
  likes bigint not null default 0,
  comments bigint not null default 0,
  retention_rate numeric(5,2),
  subscribers_gained integer not null default 0,
  revenue numeric(12,2),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tools_owner_idx on public.tools(owner_id);
create index if not exists knowledge_documents_owner_idx on public.knowledge_documents(owner_id);
create index if not exists prompts_owner_idx on public.prompts(owner_id);
create index if not exists publications_owner_idx on public.publications(owner_id);
create index if not exists publications_channel_idx on public.publications(channel_id);

alter table public.tools enable row level security;
alter table public.knowledge_documents enable row level security;
alter table public.prompts enable row level security;
alter table public.publications enable row level security;

drop policy if exists "Tools isolated by owner" on public.tools;
create policy "Tools isolated by owner" on public.tools
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "Knowledge documents isolated by owner" on public.knowledge_documents;
create policy "Knowledge documents isolated by owner" on public.knowledge_documents
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "Prompts isolated by owner" on public.prompts;
create policy "Prompts isolated by owner" on public.prompts
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "Publications isolated by owner" on public.publications;
create policy "Publications isolated by owner" on public.publications
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop trigger if exists tools_updated_at on public.tools;
create trigger tools_updated_at before update on public.tools
for each row execute function public.handle_updated_at();

drop trigger if exists prompts_updated_at on public.prompts;
create trigger prompts_updated_at before update on public.prompts
for each row execute function public.handle_updated_at();

drop trigger if exists publications_updated_at on public.publications;
create trigger publications_updated_at before update on public.publications
for each row execute function public.handle_updated_at();
