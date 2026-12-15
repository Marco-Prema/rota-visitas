-- Tabela da lista online de clientes do app Rota de visitas, num esquema próprio ("rota").
-- Cada pessoa logada só vê e altera os próprios clientes.
-- Depois de rodar, em Project Settings > Data API, adicione "rota" em Exposed schemas (sem adicionar "public").
create schema if not exists rota;

create table if not exists rota.rota_clientes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table rota.rota_clientes enable row level security;

drop policy if exists "rota_clientes_proprios" on rota.rota_clientes;
create policy "rota_clientes_proprios" on rota.rota_clientes
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant usage on schema rota to authenticated;
revoke all on rota.rota_clientes from anon;
grant select, insert, update, delete on rota.rota_clientes to authenticated;
notify pgrst, 'reload schema';
