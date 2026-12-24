-- Tempo de uso da Minha Central e dos sites de treino, medido só para o dono.
-- Uma linha por dia, app e aparelho. A Central grava logada; os treinos, que não têm login, gravam pela
-- função app_uso com o mesmo código aleatório do progresso. Ninguém além do dono admin lê.
create table public.central_uso (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  app text not null check (app in ('central', 'joule', 'raciocinio', 'cubo', 'desafios')),
  ap text not null check (ap ~ '^[a-z0-9]{8}$'),
  dados jsonb not null check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) < 12000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, dia, app, ap)
);
alter table public.central_uso enable row level security;
revoke all on public.central_uso from public, anon, authenticated;
grant select, insert, update, delete on public.central_uso to authenticated;
create policy "central_uso só o dono admin" on public.central_uso
  for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));

create function public.app_uso(p_codigo text, p_app text, p_dia date, p_ap text, p_dados jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
begin
  if p_codigo is null or p_codigo !~ '^[0-9a-f]{48}$' or p_app is null or p_app not in ('joule', 'raciocinio', 'cubo', 'desafios') then
    return jsonb_build_object('erro', 'codigo');
  end if;
  select d.user_id into dono from public.central_docs d where d.id = 'codigo' and d.dados ->> 'c' = p_codigo;
  if dono is null then return jsonb_build_object('erro', 'codigo'); end if;
  if p_dia is null or p_dia < current_date - 62 or p_dia > current_date + 1 or p_ap is null or p_ap !~ '^[a-z0-9]{8}$'
    or p_dados is null or jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) >= 12000 then
    return jsonb_build_object('erro', 'dados');
  end if;
  insert into public.central_uso (user_id, dia, app, ap, dados) values (dono, p_dia, p_app, p_ap, p_dados)
    on conflict (user_id, dia, app, ap) do update set dados = excluded.dados, atualizado_em = now();
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.app_uso(text, text, date, text, jsonb) from public;
grant execute on function public.app_uso(text, text, date, text, jsonb) to anon, authenticated;
