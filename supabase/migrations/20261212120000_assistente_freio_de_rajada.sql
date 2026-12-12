-- Freio de rajada do assistente, agora no banco.
--
-- O freio na memória da função (api/chat.js) não segura pedidos simultâneos, porque a
-- Vercel espalha os pedidos entre várias instâncias. Aqui ele vale para todas: no máximo
-- 5 perguntas por rede a cada 10 segundos, além dos limites diários de antes (20 por rede
-- e 200 no total). A trava por rede (pg_advisory_xact_lock) faz pedidos simultâneos da
-- mesma rede esperarem a vez, para a contagem não ser furada por chegarem juntos.

create or replace function public.registrar_pergunta(p_token text, p_ip text)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_token text;
  v_rede  char(32);
begin
  select token into v_token from public.ingestao_config where id = 1;
  if v_token is not null and v_token <> coalesce(p_token, '') then
    raise exception 'token' using errcode = 'P0001';
  end if;

  v_rede := public.rede_do_ip(p_ip);

  if v_rede is not null and exists (select 1 from public.bloqueios b where b.rede_id = v_rede) then
    return false;
  end if;

  -- uma rede por vez: pedidos simultâneos da mesma rede esperam aqui até o fim da transação
  perform pg_advisory_xact_lock(hashtext('pergunta:' || coalesce(v_rede, 'sem-rede')));

  -- rajada: 5 perguntas em 10 segundos por rede
  if v_rede is not null and (select count(*) from public.perguntas_chat
        where rede_id = v_rede and criado_em > now() - interval '10 seconds') >= 5 then
    return false;
  end if;

  if v_rede is not null and (select count(*) from public.perguntas_chat
        where rede_id = v_rede and criado_em > now() - interval '1 day') >= 20 then
    return false;
  end if;
  if (select count(*) from public.perguntas_chat where criado_em > now() - interval '1 day') >= 200 then
    return false;
  end if;

  insert into public.perguntas_chat (rede_id) values (v_rede);
  delete from public.perguntas_chat where criado_em < now() - interval '3 days';
  return true;
end;
$function$;
