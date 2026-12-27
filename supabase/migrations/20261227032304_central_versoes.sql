-- Versão anterior de cada documento da Central e de cada treino, para poder voltar atrás.
create table public.central_versoes (
  n bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  origem text not null,
  id text not null,
  dados jsonb not null,
  era_de timestamptz,
  salvo_em timestamptz not null default now()
);
create index central_versoes_doc on public.central_versoes (user_id, origem, id, n desc);
alter table public.central_versoes enable row level security;
revoke all on public.central_versoes from anon, authenticated;
grant select on public.central_versoes to authenticated;
create policy "central_versoes só o dono admin lê" on public.central_versoes for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()));
comment on table public.central_versoes is 'Versão anterior de cada documento da Central: no máximo uma por hora e 60 por documento. Fora: codigo, agenda e agenda_copia.';

create function public.central_guarda_versao() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_id text; v_dados jsonb; v_era timestamptz; v_origem text := tg_table_name;
begin
  if tg_table_name = 'central_docs' then
    if old.id in ('codigo', 'agenda', 'agenda_copia') then return null; end if;
    if tg_op = 'UPDATE' and new.dados is not distinct from old.dados then return null; end if;
    v_id := old.id; v_dados := old.dados; v_era := old.atualizado_em;
  else
    if tg_op = 'UPDATE' and new.estado is not distinct from old.estado then return null; end if;
    v_id := old.app; v_dados := old.estado; v_era := null;
  end if;
  if v_dados is null then return null; end if;
  if tg_op = 'UPDATE' and exists (select 1 from public.central_versoes v where v.user_id = old.user_id and v.origem = v_origem and v.id = v_id and v.salvo_em > now() - interval '1 hour') then return null; end if;
  insert into public.central_versoes (user_id, origem, id, dados, era_de) values (old.user_id, v_origem, v_id, v_dados, v_era);
  delete from public.central_versoes d where d.user_id = old.user_id and d.origem = v_origem and d.id = v_id
    and d.n <= (select v.n from public.central_versoes v where v.user_id = old.user_id and v.origem = v_origem and v.id = v_id order by v.n desc offset 60 limit 1);
  return null;
exception when others then
  raise warning 'central_versoes: %', sqlerrm; -- guardar a cópia nunca pode impedir o salvamento
  return null;
end $$;
revoke all on function public.central_guarda_versao() from public, anon, authenticated;
create trigger central_docs_versao after update or delete on public.central_docs for each row execute function public.central_guarda_versao();
create trigger central_apps_versao after update or delete on public.central_apps for each row execute function public.central_guarda_versao();
