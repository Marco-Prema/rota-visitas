-- Your Body: tabela do sistema de estoque e vendas (produtos, pedidos, movimentos de estoque).
-- Fica no mesmo esquema "rota" que a lista de clientes, que já está exposto na Data API.
-- Não precisa expor o esquema public. Pode rodar mais de uma vez sem problema.
-- Cada pessoa logada só vê e altera os próprios registros.

create schema if not exists rota;

create table if not exists rota.dados (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  col text not null check (col in ('produtos','pedidos','movs')),
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, col, id)
);

create index if not exists dados_user_updated on rota.dados (user_id, updated_at);

-- A data de alteração é sempre a do servidor, para os aparelhos saberem o que mudou.
create or replace function rota.dados_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists dados_touch on rota.dados;
create trigger dados_touch before insert or update on rota.dados
  for each row execute function rota.dados_touch();

alter table rota.dados enable row level security;

drop policy if exists "dados_proprios" on rota.dados;
create policy "dados_proprios" on rota.dados
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant usage on schema rota to authenticated;
revoke all on rota.dados from anon;
grant select, insert, update, delete on rota.dados to authenticated;
revoke execute on function rota.dados_touch() from public, anon, authenticated;

notify pgrst, 'reload schema';
