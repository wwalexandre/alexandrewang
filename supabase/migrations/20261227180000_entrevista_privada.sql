-- Modo Entrevista de /reunioes: cartões de resposta, preparos, treinos e avaliações do dono do site. Nada aqui é público.
-- Fica fora de central_docs porque a Central e o Inglês leem aquela tabela inteira ao abrir.
-- id: 'base' (cartões), 'treino' (histórico do treino), 'prep_<uuid>' (preparo, com o que foi tirado dos arquivos) e 'av_<id da reunião>' (avaliação)
create table public.entrevista (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^(base|treino|prep_[0-9a-f-]{36}|av_[a-z0-9-]{1,60})$'),
  dados jsonb not null check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) < 1000000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.entrevista enable row level security;
revoke all on public.entrevista from public, anon, authenticated;
grant select, insert, update, delete on public.entrevista to authenticated;
create policy "entrevista só o dono admin" on public.entrevista
  for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));
