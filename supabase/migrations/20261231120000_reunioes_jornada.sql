-- As outras IAs leem também a avaliação de cada conversa e a jornada: o que melhorar, o que estudar e o próximo passo.
-- Só leitura, com a mesma chave e só as linhas do dono dela.
do $m$
declare f text := pg_get_functiondef('public.mcp_reunioes(text,text,jsonb)'::regprocedure); n text;
begin
  n := replace(f, $a$'notas', r.notas, 'imagens'$a$, $b$'notas', r.notas, 'avaliacao', (select e.dados -> 'r' from public.entrevista e where e.user_id = k.user_id and e.id = 'av_' || r.id), 'imagens'$b$);
  if n = f then raise exception 'ler mudou'; end if; f := n;
  n := replace(f, $a$  elsif p_acao = 'buscar' then$a$, $b$  elsif p_acao = 'jornada' then
    select coalesce(jsonb_agg(x.j), '[]') into o from (
      select jsonb_build_object('conversa', e.dados ->> 'nome', 'quando', left(e.dados ->> 'em', 10), 'id', case when e.id ~ '^av_[0-9a-f]{8}-' then substr(e.id, 4) end, 'nota', e.dados -> 'r' -> 'nota',
        'melhorar', e.dados -> 'r' -> 'treinar', 'estudar', e.dados -> 'r' -> 'estudar', 'proximo_passo', e.dados -> 'r' -> 'plano', 'funcionou', e.dados -> 'r' -> 'bom', 'comparado_com_antes', e.dados -> 'r' -> 'antes') j
      from public.entrevista e where e.user_id = k.user_id and e.id like 'av\_%' and e.dados ? 'r' order by e.dados ->> 'em' desc limit lim) x;
    return jsonb_build_object('conversas', o, 'conselhos_anteriores', (select coalesce(e.dados -> 'melhorar', '[]') from public.entrevista e where e.user_id = k.user_id and e.id = 'base'));

  elsif p_acao = 'buscar' then$b$);
  if n = f then raise exception 'buscar mudou'; end if; execute n;
end $m$;
