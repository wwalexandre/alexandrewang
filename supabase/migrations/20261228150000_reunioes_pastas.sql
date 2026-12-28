-- Pastas de /reunioes: cada gravação tem um assunto. A IA escolhe; se o dono mudar, a escolha dele fica.
-- Os nomes das pastas não ficam aqui: vêm dos assuntos da Central e das pastas criadas pelo dono, em central_docs.
alter table public.reunioes
  add column assunto text check (assunto ~ '^[a-z0-9-]{1,40}$'),
  add column assunto_meu boolean not null default false;
grant insert (assunto, assunto_meu), update (assunto, assunto_meu) on public.reunioes to authenticated;

-- Nome da pasta para a porta de leitura das IAs. Só a mcp_reunioes chama.
create function public.reuniao_pasta(p_dono uuid, p_id text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select x ->> 'n' from public.central_docs d, jsonb_array_elements(case when jsonb_typeof(d.dados -> 'pastas') = 'array' then d.dados -> 'pastas' else '[]' end) x
      where d.user_id = p_dono and d.id = 'reunioes_cfg' and x ->> 'id' = p_id limit 1),
    (select x ->> 'n' from public.central_docs d, jsonb_array_elements(case when jsonb_typeof(d.dados -> 'assuntos') = 'array' then d.dados -> 'assuntos' else '[]' end) x
      where d.user_id = p_dono and d.id = 'conteudo' and x ->> 'id' = p_id limit 1),
    p_id);
$$;
revoke all on function public.reuniao_pasta(uuid, text) from public, anon, authenticated;

-- A mesma porta de antes, agora com a pasta em listar e ler
create or replace function public.mcp_reunioes(p_chave text, p_acao text, p_args jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  k public.reuniao_chaves; a jsonb := coalesce(p_args, '{}'); lim int; q text; r public.reunioes; o jsonb; de timestamptz; ate timestamptz; pula int; pst text;
begin
  if p_chave is null or p_chave !~ '^[A-Za-z0-9_-]{43}$' then return '{"erro":"chave"}'; end if;
  select * into k from public.reuniao_chaves c where c.hash = encode(sha256(convert_to(p_chave, 'UTF8')), 'hex');
  if not found then return '{"erro":"chave"}'; end if;
  if k.usada_em is null or k.usada_em < now() - interval '1 minute' then
    update public.reuniao_chaves c set usada_em = now() where c.id = k.id;
  end if;
  if p_acao = 'oi' then return '{"ok":true}'; end if;
  lim := least(greatest(case when a ->> 'limite' ~ '^\d{1,3}$' then (a ->> 'limite')::int else 20 end, 1), 50);
  begin
    de := (nullif(a ->> 'de', '')::date)::timestamp at time zone 'America/Sao_Paulo';
    ate := (nullif(a ->> 'ate', '')::date + 1)::timestamp at time zone 'America/Sao_Paulo';
  exception when others then return '{"erro":"data"}'; end;

  pst := btrim(public.texto_simples(left(coalesce(a ->> 'pasta', ''), 60)));

  if p_acao = 'listar' then
    select coalesce(jsonb_agg(x.j), '[]') into o from (
      select jsonb_build_object('id', m.id, 'titulo', m.titulo, 'quando', to_char(m.inicio at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
        'pasta', public.reuniao_pasta(m.user_id, m.assunto), 'minutos', round(m.duracao_s / 60.0), 'resumo', m.resumo ->> 'resumo', 'acoes', coalesce(m.resumo -> 'acoes', '[]')) j
      from public.reunioes m
      where m.user_id = k.user_id and (de is null or m.inicio >= de) and (ate is null or m.inicio < ate)
        and (pst = '' or m.assunto = pst or public.texto_simples(public.reuniao_pasta(m.user_id, m.assunto)) = pst)
      order by m.inicio desc limit lim) x;
    return jsonb_build_object('reunioes', o);

  elsif p_acao = 'ler' then
    if coalesce(a ->> 'id', '') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return '{"erro":"id"}'; end if;
    select * into r from public.reunioes m where m.id = (a ->> 'id')::uuid and m.user_id = k.user_id;
    if not found then return '{"erro":"id"}'; end if;
    pula := case when a ->> 'a_partir_da_fala' ~ '^\d{1,6}$' then (a ->> 'a_partir_da_fala')::int else 0 end;
    select coalesce(jsonb_agg(to_char(make_interval(secs => coalesce((f.v ->> 't')::numeric, 0)::double precision), 'HH24:MI:SS') || ' '
      || coalesce(nullif(r.nomes ->> ((f.v ->> 'n') || '-' || (f.v ->> 'p')), ''), 'Pessoa ' || (f.v ->> 'n') || '-' || (f.v ->> 'p')) || ': ' || (f.v ->> 'x') order by f.i), '[]')
      into o from jsonb_array_elements(r.falas) with ordinality f(v, i) where f.i > pula and f.i <= pula + 400;
    return jsonb_build_object('id', r.id, 'titulo', r.titulo, 'quando', to_char(r.inicio at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
      'minutos', round(r.duracao_s / 60.0), 'estado', r.estado, 'pasta', public.reuniao_pasta(r.user_id, r.assunto), 'resumo', r.resumo, 'notas', r.notas, 'transcricao', o,
      'proxima_fala', case when jsonb_array_length(r.falas) > pula + 400 then pula + 400 end);

  elsif p_acao = 'buscar' then
    q := btrim(public.texto_simples(left(a ->> 'texto', 120)));
    if char_length(q) < 2 then return '{"erro":"texto"}'; end if;
    select coalesce(jsonb_agg(x.j), '[]') into o from (
      select jsonb_build_object('id', m.id, 'titulo', m.titulo, 'quando', to_char(m.inicio at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
        'trechos', (select coalesce(jsonb_agg(y.t), '[]') from (
          select coalesce(nullif(m.nomes ->> ((f ->> 'n') || '-' || (f ->> 'p')), ''), 'Pessoa ' || (f ->> 'n') || '-' || (f ->> 'p')) || ': ' || left(f ->> 'x', 400) t
          from jsonb_array_elements(m.falas) f
          where exists (select 1 from regexp_split_to_table(q, '\s+') w where char_length(w) > 2 and strpos(public.texto_simples(f ->> 'x'), w) > 0) limit 6) y)) j
      from public.reunioes m
      where m.user_id = k.user_id and (de is null or m.inicio >= de) and (ate is null or m.inicio < ate)
        and not exists (select 1 from regexp_split_to_table(q, '\s+') w where strpos(m.texto, w) = 0)
      order by m.inicio desc limit least(lim, 20)) x;
    return jsonb_build_object('reunioes', o);
  end if;
  return '{"erro":"acao"}';
end $$;
revoke all on function public.mcp_reunioes(text, text, jsonb) from public;
grant execute on function public.mcp_reunioes(text, text, jsonb) to anon, authenticated;

-- Notas de estudo do dono, para a ajuda ao vivo consultar. Linha 'saber' da mesma tabela privada
alter table public.entrevista drop constraint entrevista_id_check;
alter table public.entrevista add constraint entrevista_id_check check (id ~ '^(base|saber|treino|prep_[0-9a-f-]{36}|av_[a-z0-9-]{1,60})$');
