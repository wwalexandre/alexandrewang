-- Entrada das rotinas na Central, por uma automação de fora (GitHub Actions do cofre privado). Assim qualquer IA atualiza a página.
-- Vale o mesmo código da entrada de lugares (central_entradas). Quem envia só consegue: propor concurso, criar atividade que ainda não existe,
-- deixar a ideia de um dia sem ideia e responder pedido da fila. Nunca toca em marca de feito, decisão, meta ou agenda.
-- Devolve só os pedidos abertos da fila e a decisão de cada concurso, para a IA saber o que falta.
create function public.central_receber(p_codigo text, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_dono uuid; v_c jsonb; v_l jsonb; v_antes jsonb; v_nov jsonb := '[]'::jsonb; x jsonb; y jsonb; v_velho jsonb; v_id text; v_erro text; v_st text; v_n int;
  v_ok int := 0; v_nao jsonb := '[]'::jsonb; k text; v_agora timestamp := now() at time zone 'America/Sao_Paulo'; v_hoje text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD');
  c_dia constant text := '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$';
begin
  if p_codigo is null or p_codigo !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;
  update public.central_entradas e set usado_em = now(), vezes = e.vezes + 1
    where e.tipo = 'londres' and e.resumo = encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex') returning e.user_id into v_dono;
  if v_dono is null then return null; end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or pg_column_size(p_dados) > 100000 then return jsonb_build_object('erro', 'mande um objeto de até 100 mil letras'); end if;
  foreach k in array array['concursos', 'atividades', 'ideias', 'fila'] loop
    if p_dados ? k and (jsonb_typeof(p_dados -> k) <> 'array' or jsonb_array_length(p_dados -> k) > 60) then return jsonb_build_object('erro', k || ': mande uma lista de até 60'); end if;
  end loop;

  select d.dados into v_c from public.central_docs d where d.user_id = v_dono and d.id = 'conteudo' for update;
  if v_c is null then return jsonb_build_object('erro', 'a Central ainda não tem conteúdo'); end if;
  v_l := coalesce(v_c -> 'concursos', '[]'::jsonb); v_antes := v_l;
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'concursos', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'id', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or v_id !~ '^[a-z0-9-]{2,30}$' then v_erro := 'id: use 2 a 30 letras minúsculas, números ou hífen';
    elsif coalesce(x ->> 'em', '') !~ c_dia or not pg_input_is_valid(x ->> 'em', 'date') or x ->> 'em' > v_hoje then v_erro := 'em: o dia em que você conferiu na página oficial, AAAA-MM-DD, nunca no futuro';
    elsif char_length(coalesce(x ->> 'n', '')) not between 4 and 90 then v_erro := 'n: nome, de 4 a 90 letras';
    elsif char_length(coalesce(x ->> 'sal', '')) not between 4 and 120 then v_erro := 'sal: salário, de 4 a 120 letras';
    elsif char_length(coalesce(x ->> 'cargo', '')) not between 5 and 300 then v_erro := 'cargo: de 5 a 300 letras';
    elsif char_length(coalesce(x ->> 'onde', '')) not between 2 and 120 then v_erro := 'onde: de 2 a 120 letras';
    elsif char_length(coalesce(x ->> 'taxa', '')) > 120 then v_erro := 'taxa: até 120 letras';
    elsif char_length(coalesce(x ->> 'pro', '')) not between 5 and 400 or char_length(coalesce(x ->> 'contra', '')) not between 5 and 400 then v_erro := 'pro e contra: de 5 a 400 letras cada';
    elsif char_length(coalesce(x ->> 'op', '')) not between 5 and 300 then v_erro := 'op: sua opinião, de 5 a 300 letras';
    elsif coalesce(x ->> 'link', '') !~ '^https?://[^\s<>"]+$' or char_length(x ->> 'link') > 300 then v_erro := 'link: página oficial, começando com http';
    else
      foreach k in array array['abre', 'fecha', 'pagar', 'prova'] loop
        if coalesce(x ->> k, '') <> '' and (x ->> k !~ c_dia or not pg_input_is_valid(x ->> k, 'date')) then v_erro := k || ': AAAA-MM-DD, ou deixe fora se ainda não saiu'; end if;
      end loop;
      if v_erro is null and coalesce(x ->> 'abre', '') <> '' and coalesce(x ->> 'fecha', '') <> '' and x ->> 'abre' > x ->> 'fecha' then v_erro := 'abre está depois de fecha'; end if;
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'concurso, ' || v_erro); continue; end if;
    select e.value into v_velho from jsonb_array_elements(v_l) e where e.value ->> 'id' = v_id;
    v_ok := v_ok + 1;
    -- Informação mais velha do que a que já está na página não entra por cima
    if v_velho is not null and coalesce(v_velho ->> 'em', '') > x ->> 'em' then continue; end if;
    if x -> 'tirar' = 'true'::jsonb then
      if v_velho is not null then select coalesce(jsonb_agg(e.value order by e.ordinality), '[]'::jsonb) into v_l from jsonb_array_elements(v_l) with ordinality e where e.value ->> 'id' <> v_id; end if;
      continue;
    end if;
    y := jsonb_strip_nulls(jsonb_build_object('id', v_id, 'em', x ->> 'em', 'n', x ->> 'n', 'sal', x ->> 'sal', 'cargo', x ->> 'cargo', 'onde', x ->> 'onde', 'taxa', nullif(x ->> 'taxa', ''), 'pro', x ->> 'pro', 'contra', x ->> 'contra', 'op', x ->> 'op', 'link', x ->> 'link',
      'abre', nullif(x ->> 'abre', ''), 'fecha', nullif(x ->> 'fecha', ''), 'pagar', nullif(x ->> 'pagar', ''), 'prova', nullif(x ->> 'prova', '')));
    if v_velho = y then continue; end if;
    if v_velho is not null then select jsonb_agg(case when e.value ->> 'id' = v_id then y else e.value end order by e.ordinality) into v_l from jsonb_array_elements(v_l) with ordinality e;
    elsif jsonb_array_length(v_l) >= 30 then v_ok := v_ok - 1; v_nao := v_nao || jsonb_build_object('id', v_id, 'motivo', 'concurso, já são 30: tire algum antes'); continue;
    else v_l := v_l || jsonb_build_array(y);
    end if;
    v_nov := v_nov || jsonb_build_object('em', to_char(v_agora, 'YYYY-MM-DD"T"HH24:MI'), 's', 'radar', 'ir', 'cal', 't', case when v_velho is null then 'Concurso novo: ' else 'Concurso atualizado: ' end || (x ->> 'n') || '.', 'x', left(x ->> 'op', 200));
  end loop;
  if v_l is distinct from v_antes then update public.central_docs d set dados = jsonb_set(d.dados, '{concursos}', v_l), atualizado_em = now() where d.user_id = v_dono and d.id = 'conteudo'; end if;

  -- Atividade: só cria. Se ele mudou, moveu ou tirou, fica como ele deixou.
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'atividades', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'id', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or v_id !~ '^20[0-9]{10}$' then v_erro := 'id: 12 números, o dia de hoje e uma sequência, como 202612280001';
    elsif char_length(coalesce(x ->> 't', '')) not between 5 and 160 then v_erro := 't: de 5 a 160 letras';
    elsif coalesce(x ->> 'd', '') !~ c_dia or not pg_input_is_valid(x ->> 'd', 'date') then v_erro := 'd: AAAA-MM-DD';
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'atividade, ' || v_erro); continue; end if;
    v_ok := v_ok + 1;
    if x ->> 'd' < v_hoje then continue; end if;
    insert into public.central_docs (user_id, id, dados) values (v_dono, 'tn_' || v_id, jsonb_build_object('t', x ->> 't', 'd', x ->> 'd', 'g', '', 'at', v_hoje)) on conflict (user_id, id) do nothing;
    get diagnostics v_n = row_count;
    if v_n > 0 then v_nov := v_nov || jsonb_build_object('em', to_char(v_agora, 'YYYY-MM-DD"T"HH24:MI'), 's', 'plano', 'ir', 'cal', 't', 'Atividade nova em ' || to_char((x ->> 'd')::date, 'DD/MM') || ': ' || (x ->> 't')); end if;
  end loop;

  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'ideias', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'dia', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or v_id !~ c_dia or not pg_input_is_valid(v_id, 'date') then v_erro := 'dia: AAAA-MM-DD';
    elsif char_length(coalesce(x ->> 't', '')) not between 5 and 60 or char_length(coalesce(x ->> 'x', '')) not between 10 and 500 then v_erro := 't: de 5 a 60 letras; x: de 10 a 500';
    elsif char_length(coalesce(x ->> 'b', '')) > 30 or coalesce(x ->> 'ir', '') not in ('', 'hoje', 'mural', 'treinar', 'projetos', 'painel') then v_erro := 'b: até 30 letras; ir: hoje, mural, treinar, projetos ou painel';
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'ideia, ' || v_erro); continue; end if;
    v_ok := v_ok + 1;
    if v_id < v_hoje or v_id > to_char(v_agora + interval '7 days', 'YYYY-MM-DD') then continue; end if;
    insert into public.central_docs (user_id, id, dados) values (v_dono, 'in_' || v_id, jsonb_strip_nulls(jsonb_build_object('t', x ->> 't', 'x', x ->> 'x', 'b', nullif(x ->> 'b', ''), 'ir', nullif(x ->> 'ir', '')))) on conflict (user_id, id) do nothing;
  end loop;

  -- Fila: só anda para a frente (novo para proposta ou feito; aprovado para feito). O texto dele nunca muda.
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'fila', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'id', ''); v_st := coalesce(x ->> 'st', '');
    if jsonb_typeof(x) <> 'object' or v_id !~ '^fila_[0-9]{10,17}$' or v_st not in ('ver', 'feito') or char_length(coalesce(x ->> 'res', '')) not between 5 and 600 then
      v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'fila, id do pedido, st ver ou feito, e res de 5 a 600 letras'); continue;
    end if;
    v_ok := v_ok + 1;
    update public.central_docs d set dados = d.dados || jsonb_build_object('st', v_st, 'res', x ->> 'res', 'em', v_hoje), atualizado_em = now()
      where d.user_id = v_dono and d.id = v_id and not coalesce(d.dados -> 'del' = 'true'::jsonb, false) and ((d.dados ->> 'st' in ('novo', 'vendo')) or (d.dados ->> 'st' = 'ok' and v_st = 'feito'));
    get diagnostics v_n = row_count;
    if v_n > 0 then v_nov := v_nov || jsonb_build_object('em', to_char(v_agora, 'YYYY-MM-DD"T"HH24:MI'), 's', 'fila', 'ir', 'projetos', 't', case v_st when 'feito' then 'Um pedido seu ficou pronto.' else 'Um pedido seu tem uma proposta esperando você.' end, 'x', left(x ->> 'res', 200)); end if;
  end loop;

  -- A notinha "Atualizações": o que chegou agora vai para o começo, no máximo 60, e a data do radar anda
  update public.central_docs d set atualizado_em = now(), dados = jsonb_set(jsonb_set(d.dados, '{l}', (select coalesce(jsonb_agg(q.v order by q.o), '[]'::jsonb) from (select e.value v, e.ordinality o from jsonb_array_elements(v_nov || coalesce(d.dados -> 'l', '[]'::jsonb)) with ordinality e order by e.ordinality limit 60) q)),
      '{f}', (select coalesce(jsonb_agg(case when e.value ->> 'k' = 'radar' and v_id_radar.dia > coalesce(e.value ->> 'em', '') then e.value || jsonb_build_object('em', v_id_radar.dia) else e.value end order by e.ordinality), '[]'::jsonb) from jsonb_array_elements(coalesce(d.dados -> 'f', '[]'::jsonb)) with ordinality e))
    from (select case when coalesce(p_dados ->> 'radar_lido_em', '') ~ c_dia and p_dados ->> 'radar_lido_em' <= v_hoje then p_dados ->> 'radar_lido_em' else '' end dia) v_id_radar
    where d.user_id = v_dono and d.id = 'novidades' and (v_nov <> '[]'::jsonb or exists (select 1 from jsonb_array_elements(coalesce(d.dados -> 'f', '[]'::jsonb)) e where e.value ->> 'k' = 'radar' and v_id_radar.dia > coalesce(e.value ->> 'em', '')));

  return jsonb_build_object('aceitos', v_ok, 'recusados', v_nao, 'mudou', jsonb_array_length(v_nov),
    'fila', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', d.id, 'pedido', d.dados -> 't', 'link', d.dados -> 'u', 'site', d.dados -> 'site', 'st', d.dados -> 'st', 'res', d.dados -> 'res', 'at', d.dados -> 'at')) order by d.id), '[]'::jsonb)
      from public.central_docs d where d.user_id = v_dono and d.id like 'fila\_%' and coalesce(d.dados ->> 'st', '') in ('novo', 'vendo', 'ver', 'ok') and not coalesce(d.dados -> 'del' = 'true'::jsonb, false)),
    'concursos', (select coalesce(jsonb_agg(e.value || jsonb_build_object('decisao', coalesce((select nullif(d.dados ->> 'v', '') from public.central_docs d where d.user_id = v_dono and d.id = 'cc_' || (e.value ->> 'id')), 'sem resposta')) order by e.ordinality), '[]'::jsonb) from jsonb_array_elements(v_l) with ordinality e));
end $$;
revoke all on function public.central_receber(text, jsonb) from public;
grant execute on function public.central_receber(text, jsonb) to anon, authenticated;
