-- Peladinha — schema Supabase
-- Rode este script inteiro no SQL Editor do seu projeto Supabase.

create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────
-- Tabelas
-- ─────────────────────────────────────────────

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists peladas (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Peladinha',
  match_date text,          -- texto livre vindo da lista, ex: "Quinta-feira"
  match_date_iso date,      -- data real do jogo (para ordenar/filtrar)
  match_time text,          -- ex: "19:00"
  location text,
  num_teams int not null default 2 check (num_teams between 2 and 6),
  status text not null default 'aberta' check (status in ('aberta','sorteada','encerrada')),
  created_at timestamptz not null default now()
);

create table if not exists pelada_players (
  id uuid primary key default gen_random_uuid(),
  pelada_id uuid not null references peladas(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  role text not null check (role in ('goleiro','jogador','reserva')),
  team int, -- null até o sorteio
  created_at timestamptz not null default now(),
  unique (pelada_id, player_id)
);

create table if not exists pelada_stats (
  id uuid primary key default gen_random_uuid(),
  pelada_id uuid not null references peladas(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  stars int check (stars between 1 and 5),
  goals int not null default 0,
  updated_at timestamptz not null default now(),
  unique (pelada_id, player_id)
);

create table if not exists pelada_awards (
  id uuid primary key default gen_random_uuid(),
  pelada_id uuid not null references peladas(id) on delete cascade,
  category text not null check (category in ('melhor_jogador','melhor_defensor','melhor_goleiro')),
  player_id uuid not null references players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (pelada_id, category)
);

-- ─────────────────────────────────────────────
-- View de ranking (média de estrelas, gols e prêmios acumulados)
-- ─────────────────────────────────────────────

create or replace view player_ranking as
select
  p.id as player_id,
  p.name,
  count(distinct ps.pelada_id) filter (where ps.stars is not null) as peladas_avaliadas,
  round(avg(ps.stars)::numeric, 2) as media_estrelas,
  coalesce(sum(ps.goals), 0) as total_gols,
  count(*) filter (where a.category = 'melhor_jogador') as premios_melhor_jogador,
  count(*) filter (where a.category = 'melhor_defensor') as premios_melhor_defensor,
  count(*) filter (where a.category = 'melhor_goleiro') as premios_melhor_goleiro
from players p
left join pelada_stats ps on ps.player_id = p.id
left join pelada_awards a on a.player_id = p.id
group by p.id, p.name;

-- ─────────────────────────────────────────────
-- Row Level Security
-- Sem login: liberado para a chave anon (uso entre amigos / grupo fechado).
-- Se for publicar a URL para muita gente, considere adicionar autenticação.
-- ─────────────────────────────────────────────

alter table players enable row level security;
alter table peladas enable row level security;
alter table pelada_players enable row level security;
alter table pelada_stats enable row level security;
alter table pelada_awards enable row level security;

create policy "anon full access players" on players
  for all using (true) with check (true);

create policy "anon full access peladas" on peladas
  for all using (true) with check (true);

create policy "anon full access pelada_players" on pelada_players
  for all using (true) with check (true);

create policy "anon full access pelada_stats" on pelada_stats
  for all using (true) with check (true);

create policy "anon full access pelada_awards" on pelada_awards
  for all using (true) with check (true);

-- ─────────────────────────────────────────────
-- Migração: se você já rodou uma versão anterior deste script
-- (sem a coluna match_date_iso), rode só a linha abaixo:
-- ─────────────────────────────────────────────
-- alter table peladas add column if not exists match_date_iso date;

