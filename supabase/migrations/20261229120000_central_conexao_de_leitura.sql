-- Conexão só de leitura para outra IA (MCP): ela vê as tarefas de hoje e quais já foram feitas, para cobrar durante o dia.
-- A chave é criada pelo dono na Central e aparece uma vez. Aqui fica só o resumo (sha256). Não grava, não marca, não apaga.
create table public.central_chaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  hash text not null unique check (hash ~ '^[0-9a-f]{64}$'),
  criada_em timestamptz not null default now(),
  usada_em timestamptz
);
create index central_chaves_dono on public.central_chaves (user_id);
alter table public.central_chaves enable row level security;
revoke all on public.central_chaves from public, anon, authenticated;
grant select, delete on public.central_chaves to authenticated;
grant insert (nome, hash) on public.central_chaves to authenticated;
create policy "central_chaves só o dono admin" on public.central_chaves for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));
comment on table public.central_chaves is 'Resumo da chave de cada IA que lê as tarefas do dia. A chave em si nunca é guardada.';

-- Mesmas regras de assets/js/central-tarefas.js para o dia de hoje (horário de São Paulo).
create function public.mcp_central(p_chave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  k public.central_chaves; v_c jsonb; v_hoje text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD');
  v_folga text; v_t jsonb; v_fora int; v_atras int;
  -- Saúde, dinheiro e processo seletivo não saem daqui
  c_privado constant text := '(sa[uú]de|m[eé]dic|exame (de|m[eé]dico)|laudo|psic[oó]|terapia|dentista|rem[eé]dio|emagrec|finan[cç]as|financeir|dinheiro|sal[aá]rio|pagar|boleto|fatura|cart[aã]o de cr|imposto|investi(r|mento)|R\$|£|processo seletivo|carta proposta|admissional)';
begin
  if p_chave is null or p_chave !~ '^[A-Za-z0-9_-]{43}$' then return jsonb_build_object('erro', 'chave'); end if;
  update public.central_chaves c set usada_em = now() where c.hash = encode(sha256(convert_to(p_chave, 'UTF8')), 'hex') returning * into k;
  if k.id is null then return jsonb_build_object('erro', 'chave'); end if;
  select d.dados into v_c from public.central_docs d where d.user_id = k.user_id and d.id = 'conteudo';
  if v_c is null then return jsonb_build_object('erro', 'chave'); end if;

  -- Férias ou viagem marcada: não é dia de cobrar
  with livres as (
    select 'f_' || (l.v ->> 0) id, jsonb_build_object('de', l.v ->> 0, 'ate', l.v ->> 1, 'n', l.v ->> 2, 'tipo', l.v ->> 3) v from jsonb_array_elements(coalesce(v_c -> 'livres', '[]'::jsonb)) l(v)
  ), todos as (
    select l.id, l.v from livres l where not exists (select 1 from public.central_docs d where d.user_id = k.user_id and d.id = l.id)
    union all select d.id, d.dados from public.central_docs d where d.user_id = k.user_id and d.id like 'f\_%'
  )
  select left(coalesce(t.v ->> 'n', 'Folga'), 60) into v_folga from todos t
    where not coalesce(t.v -> 'del' = 'true'::jsonb, false) and t.v ->> 'tipo' in ('ferias', 'viagem', 'feriado') and v_hoje between t.v ->> 'de' and t.v ->> 'ate' limit 1;

  with m as (select d.id, d.dados from public.central_docs d where d.user_id = k.user_id),
  plano as (
    select (x.v ->> 'd') || '_' || (t.i - 1) id, x.v ->> 'd' d0, t.v ->> 0 orig, coalesce(t.v ->> 1, '') cat, coalesce((x.v ->> 'f')::text, '') livre, t.i::numeric ord
    from jsonb_array_elements(coalesce(v_c -> 'dias', '[]'::jsonb)) x(v), jsonb_array_elements(x.v -> 't') with ordinality t(v, i)
  ),
  todas as (
    select p.id, case when coalesce(e.dados ->> 'd', '') ~ '^\d{4}-\d\d-\d\d$' then e.dados ->> 'd' else p.d0 end d,
      coalesce(case when f.dados -> 'ok' = 'true'::jsonb then nullif(f.dados ->> 't', '') end, nullif(e.dados ->> 't', ''), p.orig) t, p.cat,
      p.ord + case when coalesce(e.dados ->> 'd', p.d0) <> p.d0 then 50 else 0 end ord
    from plano p left join m e on e.id = 'ed_' || p.id left join m f on f.id = p.id
    where not coalesce(e.dados ->> 'del' in ('true', '1'), false)
    union all
    select 'x_' || substr(n.id, 4), n.dados ->> 'd', n.dados ->> 't', '', 100 from m n
    where n.id ~ '^tn_[0-9]+$' and coalesce(n.dados ->> 't', '') <> '' and not coalesce(n.dados ->> 'del' in ('true', '1'), false)
  ),
  marcadas as (
    select t.*, coalesce(f.dados -> 'ok' = 'true'::jsonb, false) feita, coalesce(f.dados ->> 'skip' in ('true', '1'), false) pulada,
      (t.cat = 'processo' or t.t ~* c_privado) privada
    from todas t left join m f on f.id = t.id
  )
  select
    coalesce(jsonb_agg(jsonb_build_object('tarefa', left(a.t, 200), 'feita', a.feita, 'pulada', a.pulada) order by a.ord) filter (where a.d = v_hoje and not a.privada), '[]'::jsonb),
    count(*) filter (where a.d = v_hoje and a.privada),
    count(*) filter (where a.d < v_hoje and a.d >= to_char((v_hoje::date - 14), 'YYYY-MM-DD') and not a.feita and not a.pulada)
  into v_t, v_fora, v_atras from marcadas a;

  return jsonb_build_object('dia', v_hoje, 'folga', v_folga, 'tarefas', v_t, 'privadas_de_hoje_nao_mostradas', v_fora, 'atrasadas_nos_ultimos_14_dias', v_atras);
end $$;
revoke all on function public.mcp_central(text) from public;
grant execute on function public.mcp_central(text) to anon, authenticated;
