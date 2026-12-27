-- Reuniões (/reunioes): transcrições e resumos privados do dono do site, e a porta de leitura para IAs (MCP).
-- Nada aqui é público. O áudio não passa por este banco: fica no aparelho até virar texto.

-- Texto sem acento e em minúsculas, para a busca achar "reuniao" e "reunião"
create function public.texto_simples(p text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select translate(lower(coalesce(p, '')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn');
$$;

create table public.reunioes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null default 'Reunião' check (char_length(titulo) between 1 and 200),
  tipo text not null default 'pessoal' check (tipo in ('pessoal', 'reservada')),
  estado text not null default 'gravando' check (estado in ('gravando', 'pronta')),
  inicio timestamptz not null default now(),
  duracao_s integer not null default 0 check (duracao_s between 0 and 86400),
  notas text not null default '' check (char_length(notas) <= 20000),
  -- cada fala: { n: bloco, p: pessoa no bloco, t: segundo, d: duração, x: texto }
  falas jsonb not null default '[]' check (jsonb_typeof(falas) = 'array' and pg_column_size(falas) < 3000000),
  -- "bloco-pessoa" para nome
  nomes jsonb not null default '{}' check (jsonb_typeof(nomes) = 'object' and pg_column_size(nomes) < 20000),
  resumo jsonb check (resumo is null or (jsonb_typeof(resumo) = 'object' and pg_column_size(resumo) < 100000)),
  texto text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index reunioes_dono_data on public.reunioes (user_id, inicio desc);
alter table public.reunioes enable row level security;
revoke all on public.reunioes from public, anon, authenticated;
grant select, delete on public.reunioes to authenticated;
grant insert (id, user_id, titulo, tipo, estado, inicio, duracao_s, notas, falas, nomes, resumo) on public.reunioes to authenticated;
-- O tipo não muda depois: uma reunião reservada nunca vira pessoal para ser mandada a outro serviço
grant update (titulo, estado, duracao_s, notas, falas, nomes, resumo) on public.reunioes to authenticated;
create policy "reunioes só o dono admin" on public.reunioes
  for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));

create function public.reunioes_prepara() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.texto := public.texto_simples(new.titulo || ' ' || new.notas || ' ' || coalesce(new.resumo::text, '') || ' '
    || coalesce((select string_agg(f ->> 'x', ' ') from jsonb_array_elements(new.falas) f), ''));
  return new;
end $$;
revoke all on function public.reunioes_prepara() from public, anon, authenticated;
create trigger reunioes_prepara before insert or update on public.reunioes
  for each row execute function public.reunioes_prepara();

-- Chaves das IAs. O banco guarda só o hash: a chave aparece uma vez na tela e nunca mais.
create table public.reuniao_chaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  hash text not null unique check (hash ~ '^[0-9a-f]{64}$'),
  reservadas boolean not null default false,
  criada_em timestamptz not null default now(),
  usada_em timestamptz
);
create index reuniao_chaves_dono on public.reuniao_chaves (user_id);
alter table public.reuniao_chaves enable row level security;
revoke all on public.reuniao_chaves from public, anon, authenticated;
grant select, delete on public.reuniao_chaves to authenticated;
grant insert (nome, hash, reservadas) on public.reuniao_chaves to authenticated;
create policy "reuniao_chaves só o dono admin" on public.reuniao_chaves
  for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));

-- Leitura pelo MCP (api/mcp.js). Aberta ao público de propósito, como app_progresso: sem a chave de 43
-- caracteres (256 bits) não devolve nada. Só lê. Reunião reservada só sai se a chave foi criada com essa permissão.
create function public.mcp_reunioes(p_chave text, p_acao text, p_args jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  k public.reuniao_chaves; a jsonb := coalesce(p_args, '{}'); lim int; q text; r public.reunioes; o jsonb; de timestamptz; ate timestamptz; pula int;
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

  if p_acao = 'listar' then
    select coalesce(jsonb_agg(x.j), '[]') into o from (
      select jsonb_build_object('id', m.id, 'titulo', m.titulo, 'quando', to_char(m.inicio at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
        'minutos', round(m.duracao_s / 60.0), 'tipo', m.tipo, 'resumo', m.resumo ->> 'resumo', 'acoes', coalesce(m.resumo -> 'acoes', '[]')) j
      from public.reunioes m
      where m.user_id = k.user_id and (k.reservadas or m.tipo = 'pessoal') and (de is null or m.inicio >= de) and (ate is null or m.inicio < ate)
      order by m.inicio desc limit lim) x;
    return jsonb_build_object('reunioes', o);

  elsif p_acao = 'ler' then
    if coalesce(a ->> 'id', '') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return '{"erro":"id"}'; end if;
    select * into r from public.reunioes m where m.id = (a ->> 'id')::uuid and m.user_id = k.user_id and (k.reservadas or m.tipo = 'pessoal');
    if not found then return '{"erro":"id"}'; end if;
    pula := case when a ->> 'a_partir_da_fala' ~ '^\d{1,6}$' then (a ->> 'a_partir_da_fala')::int else 0 end;
    select coalesce(jsonb_agg(to_char(make_interval(secs => coalesce((f.v ->> 't')::numeric, 0)::double precision), 'HH24:MI:SS') || ' '
      || coalesce(nullif(r.nomes ->> ((f.v ->> 'n') || '-' || (f.v ->> 'p')), ''), 'Pessoa ' || (f.v ->> 'n') || '-' || (f.v ->> 'p')) || ': ' || (f.v ->> 'x') order by f.i), '[]')
      into o from jsonb_array_elements(r.falas) with ordinality f(v, i) where f.i > pula and f.i <= pula + 400;
    return jsonb_build_object('id', r.id, 'titulo', r.titulo, 'quando', to_char(r.inicio at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI'),
      'minutos', round(r.duracao_s / 60.0), 'tipo', r.tipo, 'estado', r.estado, 'resumo', r.resumo, 'notas', r.notas, 'transcricao', o,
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
      where m.user_id = k.user_id and (k.reservadas or m.tipo = 'pessoal') and (de is null or m.inicio >= de) and (ate is null or m.inicio < ate)
        and not exists (select 1 from regexp_split_to_table(q, '\s+') w where strpos(m.texto, w) = 0)
      order by m.inicio desc limit least(lim, 20)) x;
    return jsonb_build_object('reunioes', o);
  end if;
  return '{"erro":"acao"}';
end $$;
revoke all on function public.mcp_reunioes(text, text, jsonb) from public;
grant execute on function public.mcp_reunioes(text, text, jsonb) to anon, authenticated;
revoke all on function public.texto_simples(text) from public, anon;
grant execute on function public.texto_simples(text) to authenticated;
