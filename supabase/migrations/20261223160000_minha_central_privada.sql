-- Minha Central (/central): documentos privados do dono do site. Nada aqui é público.
create table public.central_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  dados jsonb not null check (pg_column_size(dados) < 200000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.central_docs enable row level security;
revoke all on public.central_docs from public, anon, authenticated;
grant select, insert, update on public.central_docs to authenticated;
create policy "central_docs só o dono admin" on public.central_docs
  for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));
