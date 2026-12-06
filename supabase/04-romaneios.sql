-- =====================================================================
-- Enigma Serviços | Apontamento de Produção — ROMANEIOS
-- Numeração sequencial única para todos os usuários (gerada pelo banco).
-- Rode inteiro no Supabase: SQL Editor → New query → colar → Run.
-- Pode ser rodado de novo sem perder dados.
-- =====================================================================

create table if not exists public.romaneios (
  numero         bigserial primary key,
  criado         timestamptz not null default now(),
  por            uuid default auth.uid(),
  emitente       text not null default '',
  cliente        text not null default '',
  projeto        text not null default '',
  destino        text not null default '',
  transportadora text not null default '',
  placa          text not null default '',
  motorista      text not null default '',
  nf             text not null default '',
  obs            text not null default '',
  itens          jsonb not null default '[]'::jsonb,   -- [{id,codigo,descricao,programacao,qtd,peso}]
  qtd_total      integer not null default 0,
  peso_total     numeric not null default 0
);

grant select, insert on public.romaneios to authenticated;
grant usage, select on sequence public.romaneios_numero_seq to authenticated;

alter table public.romaneios enable row level security;
drop policy if exists "ler romaneios" on public.romaneios;
create policy "ler romaneios" on public.romaneios for select to authenticated using (true);
drop policy if exists "apontador emite romaneios" on public.romaneios;
create policy "apontador emite romaneios" on public.romaneios for insert to authenticated with check (public.e_apontador());

-- Para continuar a numeração de um talão anterior (ex.: o próximo deve ser o 458),
-- tire o "--" da linha abaixo, ajuste o número e rode só ela:
-- select setval('public.romaneios_numero_seq', 457, true);
