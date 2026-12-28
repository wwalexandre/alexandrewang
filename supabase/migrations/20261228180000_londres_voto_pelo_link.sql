-- Voto de cada um em Londres. Quem recebe um link com a parte "votar" marca o que quer ver, sem login.
-- É a única coisa que um link consegue gravar: um voto por lugar, só em lugar que já está naquele link, só "quero" ou "nao".
alter table public.central_links
  add column votos jsonb not null default '{}'::jsonb check (jsonb_typeof(votos) = 'object' and pg_column_size(votos) < 20000),
  add column votos_em timestamptz;
comment on column public.central_links.votos is 'Votos de quem abriu o link: {id do lugar: quero ou nao}. Só votar_link grava aqui; o dono lê.';

create function public.votar_link(p_chave text, p_lugar text, p_voto text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_chave is null or p_chave !~ '^[A-Za-z0-9_-]{32,64}$' or p_lugar is null or p_lugar !~ '^[a-z0-9-]{1,80}$'
     or p_voto is null or p_voto not in ('quero', 'nao', '') then return false; end if;
  update public.central_links l
     set votos = case when p_voto = '' then l.votos - p_lugar else l.votos || jsonb_build_object(p_lugar, p_voto) end, votos_em = now()
   where l.chave = p_chave and l.tipo = 'londres' and l.ativo and (l.vence_em is null or l.vence_em > now())
     and 'votar' = any (l.partes) and l.dados #> '{D,lug}' @> jsonb_build_array(jsonb_build_object('id', p_lugar));
  return found;
end $$;
revoke all on function public.votar_link(text, text, text) from public;
grant execute on function public.votar_link(text, text, text) to anon, authenticated;

-- A pessoa volta e encontra os próprios votos
create or replace function public.abrir_link(p_chave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.central_links%rowtype;
begin
  if p_chave is null or p_chave !~ '^[A-Za-z0-9_-]{32,64}$' then return null; end if;
  update public.central_links l set aberturas = l.aberturas + 1, aberto_em = now()
    where l.chave = p_chave and l.ativo and (l.vence_em is null or l.vence_em > now()) returning * into r;
  if not found then return null; end if;
  return jsonb_build_object('tipo', r.tipo, 'partes', to_jsonb(r.partes), 'dados', r.dados, 'em', r.atualizado_em)
    || case when 'votar' = any (r.partes) then jsonb_build_object('votos', r.votos) else '{}'::jsonb end;
end $$;
