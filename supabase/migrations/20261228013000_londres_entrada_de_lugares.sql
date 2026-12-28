-- Entrada de lugares novos em Londres, por uma automação de fora (GitHub Actions do cofre privado).
-- Quem envia usa um código que só o dono cria na página. Aqui fica só o resumo (sha256) do código.
-- O código só serve para propor lugar: não lê nada do banco e não toca no roteiro nem nas marcas de concluído.
create table public.central_entradas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo = 'londres'),
  resumo text not null unique check (resumo ~ '^[0-9a-f]{64}$'),
  criado_em timestamptz not null default now(),
  usado_em timestamptz,
  vezes integer not null default 0,
  primary key (user_id, tipo)
);
alter table public.central_entradas enable row level security;
revoke all on public.central_entradas from anon, authenticated;
grant select, delete on public.central_entradas to authenticated;
grant insert (user_id, tipo, resumo) on public.central_entradas to authenticated;
create policy "central_entradas só o dono admin" on public.central_entradas for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));
comment on table public.central_entradas is 'Resumo do código que deixa uma automação propor lugares em Londres. O código em si nunca é guardado.';

create function public.londres_receber(p_codigo text, p_lugares jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_dono uuid; v_atual jsonb; v_lista jsonb; x jsonb; y jsonb; v_id text; v_erro text; v_ok int := 0; v_nao jsonb := '[]'::jsonb;
begin
  if p_codigo is null or p_codigo !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;
  update public.central_entradas e set usado_em = now(), vezes = e.vezes + 1
    where e.tipo = 'londres' and e.resumo = encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex') returning e.user_id into v_dono;
  if v_dono is null then return null; end if;
  if jsonb_typeof(p_lugares) is distinct from 'array' or jsonb_array_length(p_lugares) > 200 or pg_column_size(p_lugares) > 150000 then
    return jsonb_build_object('erro', 'mande uma lista de até 200 lugares');
  end if;
  insert into public.central_docs (user_id, id, dados) values (v_dono, 'lo_novos', '{"l":[]}'::jsonb) on conflict (user_id, id) do nothing;
  select d.dados into v_atual from public.central_docs d where d.user_id = v_dono and d.id = 'lo_novos' for update;
  v_lista := coalesce(v_atual -> 'l', '[]'::jsonb);
  for x in select value from jsonb_array_elements(p_lugares) loop
    v_id := coalesce(x ->> 'id', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or v_id !~ '^[a-z0-9-]{3,40}$' then v_erro := 'id: use 3 a 40 letras minúsculas, números ou hífen';
    elsif char_length(coalesce(x ->> 'nome', '')) not between 2 and 80 then v_erro := 'nome: de 2 a 80 letras';
    elsif coalesce(x ->> 'regiao', '') not in ('west', 'kens', 'bloo', 'city', 'sout', 'mayf', 'soho', 'fora', 'edim') then v_erro := 'regiao desconhecida';
    elsif char_length(coalesce(x ->> 'texto', '')) not between 5 and 240 then v_erro := 'texto: de 5 a 240 letras';
    elsif char_length(coalesce(x ->> 'aviso', '')) > 160 then v_erro := 'aviso: até 160 letras';
    elsif coalesce(x ->> 'fonte', '') !~ '^https://[^\s<>"]+$' or char_length(x ->> 'fonte') not between 12 and 300 then v_erro := 'fonte: link https do post';
    elsif coalesce(x ->> 'preco', '0') !~ '^[0-9]{1,3}(\.[0-9]{1,2})?$' then v_erro := 'preco: número em libras';
    elsif coalesce(x ->> 'lat', '51') !~ '^(49|5[0-9]|60)(\.[0-9]{1,8})?$' or coalesce(x ->> 'lon', '0') !~ '^-?[0-8](\.[0-9]{1,8})?$' or ((x ->> 'lat') is null) <> ((x ->> 'lon') is null) then v_erro := 'lat e lon: fora do Reino Unido ou incompletas';
    elsif coalesce(x ->> 'dia', '') !~ '^(20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01]))?$' then v_erro := 'dia: AAAA-MM-DD ou vazio';
    elsif coalesce(x ->> 'hora', '') not in ('', 'manha', 'tarde', 'noite') then v_erro := 'hora: manha, tarde, noite ou vazio';
    elsif coalesce(x ->> 'foto', '') !~ '^(https://(upload|thumb)\.wikimedia\.org/[^\s<>"]+)?$' or char_length(coalesce(x ->> 'foto', '')) > 500 then v_erro := 'foto: só upload.wikimedia.org ou thumb.wikimedia.org';
    elsif coalesce(x ->> 'foto', '') <> '' and (coalesce(x ->> 'foto_pagina', '') !~ '^https://commons\.wikimedia\.org/[^\s<>"]+$' or char_length(x ->> 'foto_pagina') > 500 or char_length(coalesce(x ->> 'foto_autor', '')) not between 1 and 80 or char_length(coalesce(x ->> 'foto_licenca', '')) not between 2 and 40) then v_erro := 'foto: faltou página, autor ou licença';
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', v_erro); continue; end if;
    y := jsonb_strip_nulls(jsonb_build_object('id', v_id, 'nome', x ->> 'nome', 'regiao', x ->> 'regiao', 'texto', x ->> 'texto', 'aviso', nullif(x ->> 'aviso', ''), 'fonte', x ->> 'fonte',
      'preco', coalesce(x ->> 'preco', '0')::numeric, 'reservar', coalesce(x -> 'reservar', 'false'::jsonb) = 'true'::jsonb, 'lat', (x ->> 'lat')::numeric, 'lon', (x ->> 'lon')::numeric,
      'dia', nullif(x ->> 'dia', ''), 'hora', nullif(x ->> 'hora', ''), 'tirar', case when x -> 'tirar' = 'true'::jsonb then true end));
    if coalesce(x ->> 'foto', '') <> '' then y := y || jsonb_build_object('foto', x ->> 'foto', 'foto_pagina', x ->> 'foto_pagina', 'foto_autor', x ->> 'foto_autor', 'foto_licenca', x ->> 'foto_licenca'); end if;
    y := y || jsonb_build_object('em', coalesce((select e.value ->> 'em' from jsonb_array_elements(v_lista) e where e.value ->> 'id' = v_id), to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD')));
    if exists (select 1 from jsonb_array_elements(v_lista) e where e.value ->> 'id' = v_id) then
      select jsonb_agg(case when e.value ->> 'id' = v_id then y else e.value end order by e.ordinality) into v_lista from jsonb_array_elements(v_lista) with ordinality e;
    elsif jsonb_array_length(v_lista) >= 200 then v_nao := v_nao || jsonb_build_object('id', v_id, 'motivo', 'já são 200 lugares novos'); continue;
    else v_lista := v_lista || jsonb_build_array(y);
    end if;
    v_ok := v_ok + 1;
  end loop;
  if v_lista is distinct from v_atual -> 'l' then
    update public.central_docs d set dados = jsonb_build_object('l', v_lista, 'at', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD')), atualizado_em = now() where d.user_id = v_dono and d.id = 'lo_novos';
  end if;
  return jsonb_build_object('aceitos', v_ok, 'recusados', v_nao, 'total', jsonb_array_length(v_lista));
end $$;
revoke all on function public.londres_receber(text, jsonb) from public;
grant execute on function public.londres_receber(text, jsonb) to anon, authenticated;
