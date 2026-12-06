-- =====================================================================
-- Enigma Serviços | Apontamento de Produção — estrutura do banco
-- Rode inteiro no Supabase: SQL Editor → New query → colar → Run.
-- Pode ser rodado de novo sem perder dados.
-- =====================================================================

-- Perfis de acesso: 'apontador' (registra etapas) ou 'leitor' (só visualiza)
create table if not exists public.perfis (
  id     uuid primary key references auth.users(id) on delete cascade,
  nome   text not null default '',
  papel  text not null default 'leitor' check (papel in ('apontador','leitor')),
  criado timestamptz not null default now()
);

-- Peças programadas e o apontamento das 9 etapas (em etapas: {corte:{prev,real,obs,por,em}, ...})
create table if not exists public.pecas (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null,
  cliente     text not null default '',
  projeto     text not null default '',
  programacao text not null default '',
  tipo        text not null default 'Estrutura',
  descricao   text not null default '',
  peso        numeric not null default 0,
  qtd         integer not null default 1,
  etapas      jsonb not null default '{}'::jsonb,
  desenho     jsonb,
  exemplo     boolean not null default false,
  criado      bigint default (extract(epoch from now()) * 1000)::bigint,
  atualizado  timestamptz not null default now()
);
create unique index if not exists pecas_projeto_codigo on public.pecas (projeto, codigo);

-- Relatórios gerenciais gravados pelo agente Claude
create table if not exists public.relatorios (
  id     bigserial primary key,
  criado timestamptz not null default now(),
  escopo text not null default 'Geral',
  texto  text not null,
  autor  text not null default 'Engenheiro de Planejamento (Claude)'
);

-- Carimbo de última alteração
create or replace function public.tocar_atualizado() returns trigger language plpgsql as $$
begin new.atualizado = now(); return new; end $$;
drop trigger if exists pecas_atualizado on public.pecas;
create trigger pecas_atualizado before update on public.pecas
  for each row execute function public.tocar_atualizado();

-- Quem é apontador
create or replace function public.e_apontador() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'apontador')
$$;

-- Todo usuário novo ganha um perfil de leitor automaticamente
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();
insert into public.perfis (id, nome)
  select id, split_part(email, '@', 1) from auth.users on conflict (id) do nothing;

-- Acesso da API às tabelas (a segurança vem das regras RLS abaixo)
grant usage on schema public to anon, authenticated;
grant select on public.perfis, public.pecas, public.relatorios to authenticated;
grant insert, update, delete on public.pecas to authenticated;
grant insert on public.relatorios to authenticated;
grant usage, select on sequence public.relatorios_id_seq to authenticated;

-- ---------------- Regras de acesso (RLS) ----------------
alter table public.perfis     enable row level security;
alter table public.pecas      enable row level security;
alter table public.relatorios enable row level security;

drop policy if exists "ler perfis" on public.perfis;
create policy "ler perfis" on public.perfis for select to authenticated using (true);

-- LEITURA: só usuários logados.
-- Para liberar a visualização a qualquer pessoa com o link, troque "to authenticated" por
-- "to anon, authenticated" nas duas políticas abaixo e use EXIGIR_LOGIN: false no config.js.
drop policy if exists "ler pecas" on public.pecas;
create policy "ler pecas" on public.pecas for select to authenticated using (true);
drop policy if exists "ler relatorios" on public.relatorios;
create policy "ler relatorios" on public.relatorios for select to authenticated using (true);

-- GRAVAÇÃO: só o apontador
drop policy if exists "apontador insere pecas" on public.pecas;
create policy "apontador insere pecas" on public.pecas for insert to authenticated with check (public.e_apontador());
drop policy if exists "apontador altera pecas" on public.pecas;
create policy "apontador altera pecas" on public.pecas for update to authenticated using (public.e_apontador()) with check (public.e_apontador());
drop policy if exists "apontador apaga pecas" on public.pecas;
create policy "apontador apaga pecas" on public.pecas for delete to authenticated using (public.e_apontador());
drop policy if exists "apontador grava relatorios" on public.relatorios;
create policy "apontador grava relatorios" on public.relatorios for insert to authenticated with check (public.e_apontador());

-- ---------------- Tempo real ----------------
do $$ begin
  begin alter publication supabase_realtime add table public.pecas;      exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.relatorios; exception when duplicate_object then null; end;
end $$;

-- ---------------- Desenhos (arquivos privados) ----------------
insert into storage.buckets (id, name, public, file_size_limit)
  values ('desenhos', 'desenhos', false, 52428800) on conflict (id) do nothing;
drop policy if exists "ler desenhos" on storage.objects;
create policy "ler desenhos" on storage.objects for select to authenticated using (bucket_id = 'desenhos');
drop policy if exists "apontador envia desenhos" on storage.objects;
create policy "apontador envia desenhos" on storage.objects for insert to authenticated with check (bucket_id = 'desenhos' and public.e_apontador());
drop policy if exists "apontador apaga desenhos" on storage.objects;
create policy "apontador apaga desenhos" on storage.objects for delete to authenticated using (bucket_id = 'desenhos' and public.e_apontador());
