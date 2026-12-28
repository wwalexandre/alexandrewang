-- Londres aberta a qualquer IA: eventos, correção de preço e horário e ideias de melhoria.
-- Vale o mesmo código da entrada de lugares (central_entradas). Quem envia só consegue propor: a escolha do dono fica em
-- outros documentos (lo_evd, lo_idd), que esta função lê para responder e nunca escreve. Também não toca no roteiro nem em marca de feito.
create function public.londres_novidades(p_codigo text, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_dono uuid; v_hoje text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'); v_doc jsonb; v_l jsonb; v_det jsonb; v_velho jsonb; v_lug jsonb; v_dec jsonb; v_idd jsonb; v_bus jsonb;
  x jsonb; y jsonb; k text; n int; v_id text; v_erro text; v_por text; v_ok int := 0; v_mudou int := 0; v_nao jsonb := '[]'::jsonb;
  c_dia constant text := '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'; c_id constant text := '^[a-z0-9-]{3,40}$'; c_por constant text := '^[a-z0-9-]{2,20}$'; c_link constant text := '^https://[^\s<>"]+$';
begin
  if p_codigo is null or p_codigo !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;
  update public.central_entradas e set usado_em = now(), vezes = e.vezes + 1
    where e.tipo = 'londres' and e.resumo = encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex') returning e.user_id into v_dono;
  if v_dono is null then return null; end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or pg_column_size(p_dados) > 150000 then return jsonb_build_object('erro', 'mande um objeto de até 150 mil letras'); end if;
  foreach k in array array['eventos', 'correcoes', 'ideias', 'buscas'] loop
    if p_dados ? k and (jsonb_typeof(p_dados -> k) <> 'array' or jsonb_array_length(p_dados -> k) > 150) then return jsonb_build_object('erro', k || ': mande uma lista de até 150'); end if;
  end loop;
  insert into public.central_docs (user_id, id, dados) values (v_dono, 'lo_evn', '{"l":[]}'), (v_dono, 'lo_ide', '{"l":[]}'), (v_dono, 'lo_bus', '{"f":{}}'), (v_dono, 'lo_det', '{"l":{}}') on conflict (user_id, id) do nothing;

  -- Eventos: acrescenta ou corrige pelo id. Informação mais velha não passa por cima da mais nova.
  select d.dados into v_doc from public.central_docs d where d.user_id = v_dono and d.id = 'lo_evn' for update;
  v_l := coalesce(v_doc -> 'l', '[]'::jsonb);
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'eventos', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'id', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or v_id !~ c_id then v_erro := 'id: use 3 a 40 letras minúsculas, números ou hífen';
    elsif coalesce(x ->> 'por', '') !~ c_por then v_erro := 'por: quem procurou, de 2 a 20 letras minúsculas';
    elsif coalesce(x ->> 'em', '') !~ c_dia or not pg_input_is_valid(x ->> 'em', 'date') or x ->> 'em' > v_hoje then v_erro := 'em: o dia em que você conferiu na fonte, AAAA-MM-DD, nunca no futuro';
    elsif char_length(coalesce(x ->> 'nome', '')) not between 3 and 90 then v_erro := 'nome: de 3 a 90 letras';
    elsif coalesce(x ->> 'tipo', '') not in ('arte', 'musica', 'teatro', 'esporte', 'mercado', 'festa', 'cidade', 'tecnologia') then v_erro := 'tipo: arte, musica, teatro, esporte, mercado, festa, cidade ou tecnologia';
    elsif coalesce(x ->> 'de', '') !~ c_dia or not pg_input_is_valid(x ->> 'de', 'date') then v_erro := 'de: primeiro dia, AAAA-MM-DD';
    elsif coalesce(x ->> 'ate', x ->> 'de') !~ c_dia or not pg_input_is_valid(coalesce(x ->> 'ate', x ->> 'de'), 'date') or coalesce(x ->> 'ate', x ->> 'de') < x ->> 'de' then v_erro := 'ate: último dia, AAAA-MM-DD, igual ou depois de "de"';
    elsif coalesce(x ->> 'dia', '') <> '' and (x ->> 'dia' !~ c_dia or not pg_input_is_valid(x ->> 'dia', 'date') or x ->> 'dia' < x ->> 'de' or x ->> 'dia' > coalesce(x ->> 'ate', x ->> 'de')) then v_erro := 'dia: sugestão entre "de" e "ate", ou deixe fora';
    elsif char_length(coalesce(x ->> 'hora', '')) > 30 or char_length(coalesce(x ->> 'onde', '')) not between 2 and 90 then v_erro := 'hora: até 30 letras; onde: de 2 a 90';
    elsif char_length(coalesce(x ->> 'texto', '')) not between 10 and 280 then v_erro := 'texto: de 10 a 280 letras';
    elsif char_length(coalesce(x ->> 'preco', '')) not between 2 and 90 then v_erro := 'preco: texto de 2 a 90 letras. Sem certeza, escreva "A confirmar"';
    elsif char_length(coalesce(x ->> 'aviso', '')) > 180 then v_erro := 'aviso: até 180 letras';
    elsif coalesce(x ->> 'fonte', '') !~ c_link or char_length(x ->> 'fonte') > 300 then v_erro := 'fonte: página oficial, começando com https';
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'evento, ' || v_erro); continue; end if;
    v_ok := v_ok + 1;
    select e.value into v_velho from jsonb_array_elements(v_l) e where e.value ->> 'id' = v_id;
    if v_velho is not null and v_velho ->> 'em' > x ->> 'em' then continue; end if;
    y := jsonb_strip_nulls(jsonb_build_object('id', v_id, 'por', x ->> 'por', 'em', x ->> 'em', 'nome', x ->> 'nome', 'tipo', x ->> 'tipo', 'de', x ->> 'de', 'ate', coalesce(x ->> 'ate', x ->> 'de'), 'dia', nullif(x ->> 'dia', ''), 'hora', nullif(x ->> 'hora', ''),
      'onde', x ->> 'onde', 'texto', x ->> 'texto', 'preco', x ->> 'preco', 'aviso', nullif(x ->> 'aviso', ''), 'fonte', x ->> 'fonte', 'tirar', case when x -> 'tirar' = 'true'::jsonb then true end, 'desde', coalesce(v_velho ->> 'desde', v_hoje)));
    if v_velho = y then continue; end if;
    if v_velho is not null then select jsonb_agg(case when e.value ->> 'id' = v_id then y else e.value end order by e.ordinality) into v_l from jsonb_array_elements(v_l) with ordinality e;
    elsif jsonb_array_length(v_l) >= 150 then v_ok := v_ok - 1; v_nao := v_nao || jsonb_build_object('id', v_id, 'motivo', 'evento, já são 150'); continue;
    else v_l := v_l || jsonb_build_array(y); end if;
    v_mudou := v_mudou + 1;
  end loop;
  if v_l is distinct from v_doc -> 'l' then update public.central_docs d set dados = jsonb_build_object('l', v_l, 'at', v_hoje), atualizado_em = now() where d.user_id = v_dono and d.id = 'lo_evn'; end if;

  -- Correções de um lugar que já está na página: endereço, horário, tempo, preço, site, dicas e como chegar.
  select (select coalesce(jsonb_object_agg(e.value ->> 'id', e.value ->> 'n'), '{}'::jsonb) from public.central_docs d, jsonb_array_elements(d.dados -> 'lug') e where d.user_id = v_dono and d.id = 'londres')
      || (select coalesce(jsonb_object_agg('n-' || (e.value ->> 'id'), e.value ->> 'nome'), '{}'::jsonb) from public.central_docs d, jsonb_array_elements(d.dados -> 'l') e where d.user_id = v_dono and d.id = 'lo_novos') into v_lug;
  select d.dados into v_doc from public.central_docs d where d.user_id = v_dono and d.id = 'lo_det' for update;
  v_det := coalesce(v_doc -> 'l', '{}'::jsonb);
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'correcoes', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'id', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or not v_lug ? v_id then v_erro := 'id: não achei este lugar. Use um id da lista "lugares" de situacao.json';
    elsif coalesce(x ->> 'por', '') !~ c_por then v_erro := 'por: quem conferiu, de 2 a 20 letras minúsculas';
    elsif coalesce(x ->> 'em', '') !~ c_dia or not pg_input_is_valid(x ->> 'em', 'date') or x ->> 'em' > v_hoje then v_erro := 'em: o dia em que você conferiu, AAAA-MM-DD, nunca no futuro';
    elsif char_length(coalesce(x ->> 'endereco', '')) > 120 or char_length(coalesce(x ->> 'horario', '')) > 140 or char_length(coalesce(x ->> 'tempo', '')) > 60 or char_length(coalesce(x ->> 'preco', '')) > 160 or char_length(coalesce(x ->> 'chegar', '')) > 240 then v_erro := 'texto longo demais: endereco 120, horario 140, tempo 60, preco 160, chegar 240';
    elsif coalesce(x ->> 'libras', '0') !~ '^[0-9]{1,3}(\.[0-9]{1,2})?$' then v_erro := 'libras: número por pessoa';
    elsif coalesce(x ->> 'site', '') <> '' and (x ->> 'site' !~ c_link or char_length(x ->> 'site') > 300) then v_erro := 'site: começando com https';
    elsif x ? 'dicas' and (jsonb_typeof(x -> 'dicas') <> 'array' or jsonb_array_length(x -> 'dicas') > 5 or exists (select 1 from jsonb_array_elements(x -> 'dicas') e where jsonb_typeof(e.value) <> 'string' or char_length(e.value #>> '{}') not between 5 and 200)) then v_erro := 'dicas: até 5 frases de 5 a 200 letras';
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'correção, ' || v_erro); continue; end if;
    v_ok := v_ok + 1; v_velho := coalesce(v_det -> v_id, '{}'::jsonb);
    if coalesce(v_velho ->> 'm', v_doc ->> 'at', '') > x ->> 'em' then continue; end if;
    y := v_velho || jsonb_strip_nulls(jsonb_build_object('e', nullif(x ->> 'endereco', ''), 'h', nullif(x ->> 'horario', ''), 't', nullif(x ->> 'tempo', ''), 'q', nullif(x ->> 'preco', ''), 'c', nullif(x ->> 'chegar', ''), 's', nullif(x ->> 'site', ''), 'k', case when x ? 'dicas' then x -> 'dicas' end, 'p', (x ->> 'libras')::numeric, 'm', x ->> 'em'));
    if y = v_velho then continue; end if;
    v_det := v_det || jsonb_build_object(v_id, y); v_mudou := v_mudou + 1;
  end loop;
  if v_det is distinct from v_doc -> 'l' then update public.central_docs d set dados = jsonb_set(d.dados, '{l}', v_det), atualizado_em = now() where d.user_id = v_dono and d.id = 'lo_det'; end if;

  -- Ideias de melhoria: ideia, depois prévia (com link para ver antes) e feito. Só anda para a frente.
  select d.dados into v_doc from public.central_docs d where d.user_id = v_dono and d.id = 'lo_ide' for update;
  v_l := coalesce(v_doc -> 'l', '[]'::jsonb);
  select coalesce(d.dados -> 'f', '{}'::jsonb) into v_idd from public.central_docs d where d.user_id = v_dono and d.id = 'lo_idd'; v_idd := coalesce(v_idd, '{}'::jsonb);
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'ideias', '[]'::jsonb)) loop
    v_id := coalesce(x ->> 'id', ''); v_erro := null;
    if jsonb_typeof(x) <> 'object' or v_id !~ c_id then v_erro := 'id: use 3 a 40 letras minúsculas, números ou hífen';
    elsif coalesce(x ->> 'por', '') !~ c_por then v_erro := 'por: quem propõe, de 2 a 20 letras minúsculas';
    elsif coalesce(x ->> 'tipo', '') not in ('recurso', 'layout', 'conteudo', 'processo') then v_erro := 'tipo: recurso, layout, conteudo ou processo';
    elsif char_length(coalesce(x ->> 't', '')) not between 5 and 70 or char_length(coalesce(x ->> 'x', '')) not between 20 and 500 then v_erro := 't: de 5 a 70 letras; x: o que muda e por que ajuda, de 20 a 500';
    elsif coalesce(x ->> 'st', 'ideia') not in ('ideia', 'previa', 'feito') then v_erro := 'st: ideia, previa ou feito';
    elsif x ->> 'st' = 'previa' and (coalesce(x ->> 'link', '') !~ '^https://[a-z0-9.-]+\.vercel\.app(/[^\s<>"]*)?$' or char_length(x ->> 'link') > 300) then v_erro := 'link: a prévia precisa de um endereço vercel.app';
    end if;
    if v_erro is null then
      select e.value into v_velho from jsonb_array_elements(v_l) e where e.value ->> 'id' = v_id;
      if v_velho is null and coalesce(x ->> 'st', 'ideia') <> 'ideia' then v_erro := 'st: toda ideia começa em "ideia"';
      elsif x ->> 'st' = 'previa' and v_velho ->> 'st' = 'ideia' and coalesce(v_idd -> v_id ->> 'v', '') || coalesce(v_idd -> v_id ->> 'st', '') <> 'simideia' then v_erro := 'st: ele ainda não disse sim a esta ideia';
      elsif x ->> 'st' = 'feito' and v_velho ->> 'st' <> 'feito' and coalesce(v_idd -> v_id ->> 'v', '') || coalesce(v_idd -> v_id ->> 'st', '') <> 'simprevia' then v_erro := 'st: ele ainda não aprovou a prévia';
      elsif v_velho is null and (select count(*) from jsonb_array_elements(v_l) e where e.value ->> 'st' = 'ideia' and not v_idd ? (e.value ->> 'id')) >= 8 then v_erro := 'já há 8 ideias esperando resposta. Espere ele decidir';
      elsif v_velho is null and jsonb_array_length(v_l) >= 100 then v_erro := 'já são 100 ideias'; end if;
    end if;
    if v_erro is not null then v_nao := v_nao || jsonb_build_object('id', left(v_id, 40), 'motivo', 'ideia, ' || v_erro); continue; end if;
    v_ok := v_ok + 1;
    n := array_position(array['ideia', 'previa', 'feito'], coalesce(x ->> 'st', 'ideia'));
    if v_velho is not null and n < array_position(array['ideia', 'previa', 'feito'], v_velho ->> 'st') then continue; end if;
    y := jsonb_strip_nulls(jsonb_build_object('id', v_id, 'por', x ->> 'por', 'tipo', x ->> 'tipo', 't', x ->> 't', 'x', x ->> 'x', 'st', coalesce(x ->> 'st', 'ideia'), 'link', case when x ->> 'st' = 'previa' then x ->> 'link' end, 'desde', coalesce(v_velho ->> 'desde', v_hoje)));
    if v_velho = y then continue; end if;
    if v_velho is not null then select jsonb_agg(case when e.value ->> 'id' = v_id then y else e.value end order by e.ordinality) into v_l from jsonb_array_elements(v_l) with ordinality e;
    else v_l := v_l || jsonb_build_array(y); end if;
    v_mudou := v_mudou + 1;
  end loop;
  if v_l is distinct from v_doc -> 'l' then update public.central_docs d set dados = jsonb_build_object('l', v_l, 'at', v_hoje), atualizado_em = now() where d.user_id = v_dono and d.id = 'lo_ide'; end if;

  -- Quem procurou e quando: é o que deixa a página avisar que a busca parou
  select coalesce(d.dados -> 'f', '{}'::jsonb) into v_bus from public.central_docs d where d.user_id = v_dono and d.id = 'lo_bus' for update; v_doc := v_bus;
  for x in select value from jsonb_array_elements(coalesce(p_dados -> 'buscas', '[]'::jsonb)) loop
    if jsonb_typeof(x) = 'object' and coalesce(x ->> 'por', '') ~ c_por and coalesce(x ->> 'em', '') ~ c_dia and pg_input_is_valid(x ->> 'em', 'date') and x ->> 'em' <= v_hoje and x ->> 'em' > coalesce(v_bus ->> (x ->> 'por'), '') and (v_bus ? (x ->> 'por') or (select count(*) from jsonb_object_keys(v_bus)) < 20) then
      v_bus := v_bus || jsonb_build_object(x ->> 'por', x ->> 'em'); end if;
  end loop;
  if v_bus is distinct from v_doc then update public.central_docs d set dados = jsonb_set(d.dados, '{f}', v_bus), atualizado_em = now() where d.user_id = v_dono and d.id = 'lo_bus'; end if;

  select coalesce(d.dados -> 'f', '{}'::jsonb) into v_dec from public.central_docs d where d.user_id = v_dono and d.id = 'lo_evd'; v_dec := coalesce(v_dec, '{}'::jsonb);
  return jsonb_build_object('aceitos', v_ok, 'mudou', v_mudou, 'recusados', v_nao, 'lugares', v_lug,
    'eventos', (select coalesce(jsonb_agg(jsonb_build_object('id', e.value -> 'id', 'nome', e.value -> 'nome', 'em', e.value -> 'em', 'decisao', coalesce(v_dec -> (e.value ->> 'id') ->> 'v', 'sem resposta')) order by e.ordinality), '[]'::jsonb) from public.central_docs d, jsonb_array_elements(d.dados -> 'l') with ordinality e where d.user_id = v_dono and d.id = 'lo_evn' and not e.value ? 'tirar'),
    'ideias', (select coalesce(jsonb_agg(jsonb_build_object('id', e.value -> 'id', 't', e.value -> 't', 'st', e.value -> 'st', 'decisao', case when v_idd -> (e.value ->> 'id') ->> 'st' = e.value ->> 'st' then v_idd -> (e.value ->> 'id') ->> 'v' else 'sem resposta' end) order by e.ordinality), '[]'::jsonb) from jsonb_array_elements(v_l) with ordinality e));
end $$;
revoke all on function public.londres_novidades(text, jsonb) from public;
grant execute on function public.londres_novidades(text, jsonb) to anon, authenticated;
