-- Progresso dos sites de treino dentro da Minha Central.
-- A tabela só é lida pelo dono admin. Os treinos não têm login: gravam pela função app_progresso,
-- com um código aleatório criado na Central, que não dá acesso a mais nada. Trocar o código corta o acesso.
create table public.central_apps (
  user_id uuid not null references auth.users(id) on delete cascade,
  app text not null check (app in ('joule', 'raciocinio')),
  rev integer not null default 1,
  estado jsonb not null check (jsonb_typeof(estado) = 'object' and octet_length(estado::text) < 600000),
  resumo jsonb not null default '{}'::jsonb check (jsonb_typeof(resumo) = 'object' and octet_length(resumo::text) < 60000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, app)
);
alter table public.central_apps enable row level security;
revoke all on public.central_apps from public, anon, authenticated;
grant select on public.central_apps to authenticated;
create policy "central_apps só o dono admin lê" on public.central_apps
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()));

create function public.app_progresso(p_codigo text, p_app text, p_rev integer default null, p_estado jsonb default null, p_resumo jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  atual public.central_apps%rowtype;
begin
  if p_codigo is null or p_codigo !~ '^[0-9a-f]{48}$' or p_app is null or p_app not in ('joule', 'raciocinio') then
    return jsonb_build_object('erro', 'codigo');
  end if;
  select d.user_id into dono from public.central_docs d where d.id = 'codigo' and d.dados ->> 'c' = p_codigo;
  if dono is null then return jsonb_build_object('erro', 'codigo'); end if;
  perform pg_advisory_xact_lock(hashtext(dono::text || p_app));
  select * into atual from public.central_apps a where a.user_id = dono and a.app = p_app;
  if p_estado is null then
    return jsonb_build_object('rev', coalesce(atual.rev, 0), 'estado', atual.estado);
  end if;
  -- Outro aparelho gravou antes: devolve o que está lá para o treino juntar os dois e tentar de novo
  if coalesce(atual.rev, 0) <> coalesce(p_rev, 0) then
    return jsonb_build_object('conflito', true, 'rev', coalesce(atual.rev, 0), 'estado', atual.estado);
  end if;
  insert into public.central_apps (user_id, app, rev, estado, resumo)
    values (dono, p_app, 1, p_estado, coalesce(p_resumo, '{}'::jsonb))
    on conflict (user_id, app) do update
    set rev = public.central_apps.rev + 1, estado = excluded.estado, resumo = excluded.resumo, atualizado_em = now()
    returning rev into atual.rev;
  return jsonb_build_object('rev', atual.rev);
end $$;
revoke execute on function public.app_progresso(text, text, integer, jsonb, jsonb) from public;
grant execute on function public.app_progresso(text, text, integer, jsonb, jsonb) to anon, authenticated;
