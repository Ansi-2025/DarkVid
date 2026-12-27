-- FERANIX DARK VIDEOS - evolução do catálogo de ferramentas e base de conhecimento
-- Execute no SQL Editor do Supabase depois de personal-production.sql.
-- Este arquivo não remove tabelas nem dados existentes.

create extension if not exists "pgcrypto";
create extension if not exists "vector";

alter table public.tools
  add column if not exists catalog_key text,
  add column if not exists categories jsonb not null default '[]'::jsonb,
  add column if not exists purpose text,
  add column if not exists capabilities jsonb not null default '[]'::jsonb,
  add column if not exists generation_types jsonb not null default '[]'::jsonb,
  add column if not exists workflow text,
  add column if not exists accepted_formats jsonb not null default '[]'::jsonb,
  add column if not exists resolutions jsonb not null default '[]'::jsonb,
  add column if not exists max_duration text,
  add column if not exists aspect_ratios jsonb not null default '[]'::jsonb,
  add column if not exists quality_options jsonb not null default '[]'::jsonb,
  add column if not exists limitations text,
  add column if not exists recommendations text,
  add column if not exists prompt_guidelines text,
  add column if not exists documentation_status text not null default 'não confirmado',
  add column if not exists source_status text not null default 'não confirmado',
  add column if not exists source_checked_at timestamptz,
  add column if not exists last_verified_at timestamptz;

create unique index if not exists tools_owner_catalog_key_idx
  on public.tools(owner_id, catalog_key)
  where catalog_key is not null;

create table if not exists public.prompt_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  tool_id uuid not null references public.tools(id) on delete cascade,
  name text not null,
  category text not null,
  purpose text,
  structure text not null,
  variables jsonb not null default '[]'::jsonb,
  example text,
  restrictions text,
  source_url text,
  source_status text not null default 'não confirmado',
  source_checked_at timestamptz,
  source_reliability text not null default 'não confirmado',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prompt_templates_owner_idx
  on public.prompt_templates(owner_id);
create index if not exists prompt_templates_tool_idx
  on public.prompt_templates(tool_id);

alter table public.prompt_templates enable row level security;

drop policy if exists "Prompt templates isolated by owner" on public.prompt_templates;
create policy "Prompt templates isolated by owner"
  on public.prompt_templates for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop trigger if exists prompt_templates_updated_at on public.prompt_templates;
create trigger prompt_templates_updated_at before update on public.prompt_templates
for each row execute function public.handle_updated_at();

alter table public.knowledge_documents
  add column if not exists source_url text,
  add column if not exists source_type text not null default 'upload',
  add column if not exists source_status text not null default 'não confirmado',
  add column if not exists source_checked_at timestamptz,
  add column if not exists last_verified_at timestamptz;

alter table public.knowledge_documents
  alter column storage_bucket drop not null,
  alter column storage_path drop not null;

create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  category text not null,
  content text not null,
  tool_name text,
  stage text,
  source_url text,
  embedding vector(1536),
  embedding_status text not null default 'not_generated'
    check (embedding_status in ('not_generated', 'generated', 'failed')),
  search_vector tsvector generated always as (
    to_tsvector('portuguese', coalesce(content, ''))
  ) stored,
  created_at timestamptz not null default now()
);

create index if not exists knowledge_chunks_owner_idx
  on public.knowledge_chunks(owner_id);
create index if not exists knowledge_chunks_document_idx
  on public.knowledge_chunks(document_id);
create index if not exists knowledge_chunks_search_idx
  on public.knowledge_chunks using gin(search_vector);

alter table public.knowledge_chunks enable row level security;

drop policy if exists "Knowledge chunks isolated by owner" on public.knowledge_chunks;
create policy "Knowledge chunks isolated by owner"
  on public.knowledge_chunks for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create or replace function public.search_knowledge_chunks(
  p_query_text text,
  p_tool_name text default null,
  p_category text default null,
  p_stage text default null,
  p_match_count integer default 6
)
returns table (
  id uuid,
  document_id uuid,
  document_name text,
  content text,
  category text,
  tool_name text,
  stage text,
  source_url text,
  rank real
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    chunks.id,
    chunks.document_id,
    documents.name,
    chunks.content,
    chunks.category,
    chunks.tool_name,
    chunks.stage,
    chunks.source_url,
    ts_rank(
      chunks.search_vector,
      websearch_to_tsquery('portuguese', coalesce(p_query_text, ''))
    )::real as rank
  from public.knowledge_chunks as chunks
  join public.knowledge_documents as documents
    on documents.id = chunks.document_id
  where chunks.owner_id = auth.uid()
    and documents.owner_id = auth.uid()
    and (
      p_tool_name is null
      or chunks.tool_name is null
      or chunks.tool_name ilike '%' || p_tool_name || '%'
    )
    and (p_category is null or chunks.category = p_category)
    and (p_stage is null or chunks.stage = p_stage)
    and chunks.search_vector @@ websearch_to_tsquery('portuguese', coalesce(p_query_text, ''))
  order by rank desc
  limit greatest(1, least(coalesce(p_match_count, 6), 20));
$$;

create or replace function public.seed_feranix_tool_catalog()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  inserted_count integer;
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária';
  end if;

  insert into public.tools (
    owner_id,
    catalog_key,
    name,
    category,
    categories,
    purpose,
    capabilities,
    generation_types,
    official_url,
    description,
    plan_notes,
    commercial_use,
    source_url,
    source_status,
    documentation_status
  )
  select
    auth.uid(),
    seed.catalog_key,
    seed.name,
    seed.category,
    seed.categories::jsonb,
    'Não confirmado',
    seed.capabilities::jsonb,
    seed.generation_types::jsonb,
    seed.official_url,
    'Catálogo inicial. A documentação técnica deve ser confirmada na fonte oficial.',
    'Não confirmado',
    'não confirmado',
    seed.official_url,
    'não confirmado',
    'não confirmado'
  from (
    values
      ('kling-ai', 'Kling AI', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://klingai.com'),
      ('hailuo-ai', 'Hailuo AI', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://hailuoai.video'),
      ('pixverse', 'PixVerse', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://pixverse.ai'),
      ('vidu', 'Vidu', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://www.vidu.com'),
      ('runway', 'Runway', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://runwayml.com'),
      ('google-flow-veo', 'Google Flow / Veo', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://labs.google/fx/tools/flow'),
      ('pika', 'Pika', 'Vídeo', '["Vídeo"]', '["Text-to-Video","Image-to-Video","Continuidade visual"]', '["Vídeo"]', 'https://pika.art'),
      ('leonardo-ai', 'Leonardo AI', 'Imagem', '["Imagem"]', '["Geração de imagens","Referências visuais"]', '["Imagem"]', 'https://leonardo.ai'),
      ('ideogram', 'Ideogram', 'Imagem', '["Imagem"]', '["Geração de imagens","Texto em imagens"]', '["Imagem"]', 'https://ideogram.ai'),
      ('microsoft-designer', 'Microsoft Designer', 'Imagem', '["Imagem","Edição"]', '["Geração de imagens","Design","Edição"]', '["Imagem","Edição"]', 'https://designer.microsoft.com'),
      ('canva', 'Canva', 'Imagem', '["Imagem","Edição"]', '["Geração de imagens","Design","Edição","Thumbnails"]', '["Imagem","Edição"]', 'https://www.canva.com'),
      ('chatgpt', 'ChatGPT', 'Roteiros e IA', '["Imagem","Roteiros e IA"]', '["Geração de imagens","Roteiros e IA"]', '["Imagem","Roteiros e IA"]', 'https://chatgpt.com'),
      ('gemini', 'Gemini', 'Roteiros e IA', '["Imagem","Roteiros e IA"]', '["Geração de imagens","Roteiros e IA"]', '["Imagem","Roteiros e IA"]', 'https://gemini.google.com'),
      ('claude', 'Claude', 'Roteiros e IA', '["Roteiros e IA"]', '["Roteiros e IA","Análise de texto"]', '["Roteiros e IA"]', 'https://claude.ai'),
      ('elevenlabs', 'ElevenLabs', 'Voz', '["Voz"]', '["Narração","Clonagem de voz","Controle de interpretação"]', '["Voz"]', 'https://elevenlabs.io'),
      ('capcut', 'CapCut', 'Voz', '["Voz","Edição"]', '["TTS","Narração","Edição","Legendas","Trilha sonora"]', '["Voz","Edição"]', 'https://www.capcut.com'),
      ('ttsmaker', 'TTSMaker', 'Voz', '["Voz"]', '["Narração","Conversão texto para fala"]', '["Voz"]', 'https://ttsmaker.com'),
      ('edge-read-aloud', 'Microsoft Edge Read Aloud', 'Voz', '["Voz"]', '["Narração","Leitura em voz alta"]', '["Voz"]', 'https://www.microsoft.com/edge'),
      ('davinci-resolve', 'DaVinci Resolve', 'Edição', '["Edição"]', '["Edição","Correção de cor","Áudio","Exportação"]', '["Edição"]', 'https://www.blackmagicdesign.com/products/davinciresolve'),
      ('clipchamp', 'Clipchamp', 'Edição', '["Edição"]', '["Edição","Legendas","Exportação"]', '["Edição"]', 'https://clipchamp.com')
  ) as seed (
    catalog_key,
    name,
    category,
    categories,
    capabilities,
    generation_types,
    official_url
  )
  where not exists (
    select 1
    from public.tools as existing
    where existing.owner_id = auth.uid()
      and lower(existing.name) = lower(seed.name)
  )
  on conflict (owner_id, catalog_key) where catalog_key is not null do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;
