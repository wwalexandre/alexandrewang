-- Cubo mágico e Desafios Talentos também gravam pela função app_progresso (mesmas regras da migração anterior).
alter table public.central_apps drop constraint central_apps_app_check;
alter table public.central_apps add constraint central_apps_app_check check (app in ('joule', 'raciocinio', 'cubo', 'desafios'));

create or replace function public.app_progresso(p_codigo text, p_app text, p_rev integer default null, p_estado jsonb default null, p_resumo jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  atual public.central_apps%rowtype;
begin
  if p_codigo is null or p_codigo !~ '^[0-9a-f]{48}$' or p_app is null or p_app not in ('joule', 'raciocinio', 'cubo', 'desafios') then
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
