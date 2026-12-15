-- Tabela da lista online de clientes do app Rota de visitas.
-- Cada pessoa logada só vê e altera os próprios clientes.
create table if not exists public.rota_clientes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.rota_clientes enable row level security;

drop policy if exists "rota_clientes_proprios" on public.rota_clientes;
create policy "rota_clientes_proprios" on public.rota_clientes
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.rota_clientes from anon;
grant select, insert, update, delete on public.rota_clientes to authenticated;
