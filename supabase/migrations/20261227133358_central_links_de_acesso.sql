-- Links para mostrar uma parte da Central ou de um site privado a uma pessoa, sem dar login.
-- O dono escolhe o que entra; só essa cópia fica aqui. Quem tem o link lê, e o dono desliga quando quiser.
create table public.central_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null unique check (chave ~ '^[A-Za-z0-9_-]{32,64}$'),
  tipo text not null check (tipo in ('londres', 'central', 'treinos')),
  nome text not null check (char_length(nome) between 1 and 60),
  partes text[] not null default '{}',
  dados jsonb not null default '{}'::jsonb check (pg_column_size(dados) < 2000000),
  ativo boolean not null default true,
  vence_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  aberturas integer not null default 0,
  aberto_em timestamptz
);
create index central_links_dono on public.central_links (user_id, tipo);
alter table public.central_links enable row level security;
revoke all on public.central_links from anon, authenticated;
grant select, delete on public.central_links to authenticated;
grant insert (id, user_id, chave, tipo, nome, partes, dados, ativo, vence_em, atualizado_em) on public.central_links to authenticated;
grant update (nome, partes, dados, ativo, vence_em, atualizado_em) on public.central_links to authenticated;
create policy "central_links só o dono admin" on public.central_links for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));
comment on table public.central_links is 'Cópia do que o dono escolheu mostrar por link. A chave só sai para o dono; a leitura de fora passa por abrir_link.';

create function public.abrir_link(p_chave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.central_links%rowtype;
begin
  if p_chave is null or p_chave !~ '^[A-Za-z0-9_-]{32,64}$' then return null; end if;
  update public.central_links l set aberturas = l.aberturas + 1, aberto_em = now()
    where l.chave = p_chave and l.ativo and (l.vence_em is null or l.vence_em > now()) returning * into r;
  if not found then return null; end if;
  return jsonb_build_object('tipo', r.tipo, 'partes', to_jsonb(r.partes), 'dados', r.dados, 'em', r.atualizado_em);
end $$;
revoke all on function public.abrir_link(text) from public;
grant execute on function public.abrir_link(text) to anon, authenticated;
