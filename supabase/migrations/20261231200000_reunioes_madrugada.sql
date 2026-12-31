-- Turno da madrugada: a gravação antiga espera na nuvem e vira texto com a cota grátis que sobrou do dia.
-- O banco chama /api/noite com um passe de uso único, que vale 3 minutos e só abre uma tarefa. Nenhuma chave fica fora do banco.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.reunioes_noite (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  r uuid not null references public.reunioes(id) on delete cascade,
  n integer not null check (n between 1 and 200),
  comeca numeric not null check (comeca >= 0),
  dur numeric not null check (dur > 0 and dur <= 900),
  arq text not null check (arq ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}_[0-9]{1,3}\.ogg$'),
  url text not null check (url like 'https://apezjjrpvlglaawvhqoo.supabase.co/storage/v1/object/sign/reunioes-fila/%' and char_length(url) < 2000),
  estado text not null default 'fila' check (estado in ('fila', 'fazendo', 'ok', 'erro')),
  vezes integer not null default 0,
  resumo_vezes integer not null default 0,
  resumo_em timestamptz,
  resumo_cota timestamptz,
  via text,
  pego_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (r, n)
);
create index reunioes_noite_estado on public.reunioes_noite (estado);
create index reunioes_noite_dono on public.reunioes_noite (user_id);
alter table public.reunioes_noite enable row level security;
revoke all on public.reunioes_noite from public, anon, authenticated;
grant select, delete on public.reunioes_noite to authenticated;
grant insert (r, n, comeca, dur, arq, url) on public.reunioes_noite to authenticated;
grant update (estado, vezes, url) on public.reunioes_noite to authenticated;
create policy "reunioes_noite só o dono admin" on public.reunioes_noite for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin())
    and exists (select 1 from public.reunioes m where m.id = r and m.user_id = (select auth.uid())));

-- Quanto cada madrugada já gastou. Teto por noite: 5 h de áudio (cerca de 55 MB, para não gastar a transferência
-- mensal do banco), 40 resumos e, no Groq, 1 h das 8 h diárias, porque ele é a sua reserva durante o dia
create table public.reunioes_noite_conta (
  dia date primary key,
  audio_s numeric not null default 0,
  groq_s numeric not null default 0,
  resumos integer not null default 0
);
alter table public.reunioes_noite_conta enable row level security;
revoke all on public.reunioes_noite_conta from public, anon, authenticated;
grant select on public.reunioes_noite_conta to authenticated;
create policy "reunioes_noite_conta só o admin lê" on public.reunioes_noite_conta for select to authenticated using ((select public.is_admin()));

-- Passes: só o hash, sem acesso por fora
create table public.reunioes_noite_passe (
  h text primary key,
  vence timestamptz not null,
  usado boolean not null default false,
  item uuid,
  reuniao uuid
);
alter table public.reunioes_noite_passe enable row level security;
revoke all on public.reunioes_noite_passe from public, anon, authenticated;

create function public.reunioes_noite_chama(agora boolean default false) returns boolean
language plpgsql security definer set search_path = '' as $$
declare p text; la time := (now() at time zone 'America/Los_Angeles')::time;
begin
  -- A cota do Google renova à meia-noite da Califórnia. As 3 horas antes disso usam só o que ia se perder
  if not agora and (la < time '21:00' or la >= time '23:50') then return false; end if;
  delete from public.reunioes_noite_passe where vence < now();
  if not exists (select 1 from public.reunioes_noite q join public.reunioes m on m.id = q.r
    where q.estado in ('fila', 'fazendo') or (q.estado = 'ok' and m.estado = 'gravando')) then return false; end if;
  p := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.reunioes_noite_passe (h, vence) values (encode(sha256(convert_to(p, 'UTF8')), 'hex'), now() + interval '3 minutes');
  perform net.http_post(url := 'https://alexandrewang.vercel.app/api/noite', body := jsonb_build_object('passe', p), timeout_milliseconds := 60000);
  return true;
end $$;
revoke all on function public.reunioes_noite_chama(boolean) from public, anon, authenticated;

-- Troca o passe por uma tarefa só: primeiro um resumo que falta, depois a parte da gravação mais nova
create function public.reunioes_noite_pega(passe text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k text := encode(sha256(convert_to(coalesce(passe, ''), 'UTF8')), 'hex'); q public.reunioes_noite; m public.reunioes; c jsonb; g public.reunioes_noite_conta; hoje date := (now() at time zone 'America/Los_Angeles')::date;
begin
  update public.reunioes_noite_passe set usado = true where h = k and not usado and vence > now();
  if not found then return null; end if;
  insert into public.reunioes_noite_conta (dia) values (hoje) on conflict do nothing;
  select * into g from public.reunioes_noite_conta where dia = hoje for update;
  update public.reunioes_noite set estado = 'erro' where estado = 'fazendo' and vezes >= 3 and pego_em < now() - interval '4 minutes';
  -- Resumo sem cota não segura as transcrições: descansa 20 minutos
  select r.* into m from public.reunioes r where g.resumos < 40 and r.estado = 'gravando' and jsonb_array_length(r.falas) > 0
    and exists (select 1 from public.reunioes_noite x where x.r = r.id)
    and not exists (select 1 from public.reunioes_noite x where x.r = r.id and x.estado <> 'ok')
    and not exists (select 1 from public.reunioes_noite x where x.r = r.id and x.resumo_em > now() - interval '4 minutes')
    and not exists (select 1 from public.reunioes_noite x where x.resumo_cota > now() - interval '20 minutes')
    order by r.inicio desc limit 1 for update skip locked;
  if found then
    update public.reunioes_noite set resumo_vezes = resumo_vezes + 1, resumo_em = now() where r = m.id;
    update public.reunioes_noite_passe set reuniao = m.id where h = k; update public.reunioes_noite_conta set resumos = resumos + 1 where dia = hoje;
  else
    select x.* into q from public.reunioes_noite x join public.reunioes r on r.id = x.r
      where g.audio_s + x.dur <= 18000 and (x.estado = 'fila' or x.estado = 'fazendo' and x.pego_em < now() - interval '4 minutes' and x.vezes < 3)
      order by r.inicio desc, x.n limit 1 for update of x skip locked;
    if not found then return '{}'::jsonb; end if;
    update public.reunioes_noite set estado = 'fazendo', vezes = vezes + 1, pego_em = now() where id = q.id;
    update public.reunioes_noite_passe set item = q.id where h = k; update public.reunioes_noite_conta set audio_s = audio_s + q.dur where dia = hoje;
  end if;
  select d.dados into c from public.central_docs d where d.id = 'reunioes_cfg' and d.user_id = coalesce(m.user_id, q.user_id);
  return jsonb_build_object('vocab', coalesce(c -> 'vocab', '[]'), 'aprendidos', coalesce(c -> 'aprendidos', '[]'), 'pares', coalesce(c -> 'pares', '[]'))
    || case when m.id is not null then jsonb_build_object('reuniao', jsonb_build_object('inicio', m.inicio, 'notas', m.notas, 'falas', m.falas, 'nomes', m.nomes, 'imagens', m.imagens, 'titulo', m.titulo))
    else jsonb_build_object('parte', jsonb_build_object('url', q.url, 'dur', q.dur, 'vezes', q.vezes, 'groq', g.groq_s + q.dur <= 3600)) end;
end $$;
revoke all on function public.reunioes_noite_pega(text) from public;
grant execute on function public.reunioes_noite_pega(text) to anon;

-- Guarda o resultado na tarefa que o passe abriu, e em nenhuma outra
create function public.reunioes_noite_guarda(passe text, d jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare k public.reunioes_noite_passe; q public.reunioes_noite; dono uuid; e text := left(d ->> 'erro', 20);
begin
  delete from public.reunioes_noite_passe where h = encode(sha256(convert_to(coalesce(passe, ''), 'UTF8')), 'hex') and usado and vence > now() returning * into k;
  if not found then return false; end if;
  if k.item is not null then
    select * into q from public.reunioes_noite where id = k.item for update; if not found then return false; end if; dono := q.user_id;
    if e is null and jsonb_typeof(d -> 'falas') = 'array' then
      update public.reunioes m set falas = (select coalesce(jsonb_agg(f order by (f ->> 'n')::int, (f ->> 't')::numeric), '[]') from (
          select f from jsonb_array_elements(m.falas) f where (f ->> 'n')::int <> q.n
          union all select f || jsonb_build_object('n', q.n, 't', round((f ->> 't')::numeric + q.comeca, 1)) from jsonb_array_elements(d -> 'falas') f) z(f))
        where m.id = q.r;
      update public.reunioes_noite set estado = 'ok', via = left(d ->> 'via', 10), pego_em = now() where id = q.id;
      if d ->> 'via' = 'rs' then update public.reunioes_noite_conta set groq_s = groq_s + q.dur where dia = (now() at time zone 'America/Los_Angeles')::date; end if;
      update public.reunioes m set estado = 'pronta' where m.id = q.r and jsonb_array_length(m.falas) = 0
        and not exists (select 1 from public.reunioes_noite x where x.r = q.r and x.estado <> 'ok');
    else
      -- Cota que acabou não conta como tentativa
      update public.reunioes_noite set vezes = case when e = 'cota' then greatest(vezes - 1, 0) else vezes end,
        estado = case when e = 'cota' or vezes < 3 then 'fila' else 'erro' end where id = q.id;
    end if;
  elsif k.reuniao is not null then
    select user_id into dono from public.reunioes where id = k.reuniao;
    if e is null and jsonb_typeof(d -> 'resumo') = 'object' then
      update public.reunioes m set resumo = d -> 'resumo', nomes = coalesce(d -> 'nomes', '{}') || m.nomes, titulo = coalesce(nullif(left(d ->> 'titulo', 200), ''), m.titulo), estado = 'pronta' where m.id = k.reuniao;
    elsif e = 'cota' then
      update public.reunioes_noite set resumo_vezes = greatest(resumo_vezes - 1, 0), resumo_cota = now() where r = k.reuniao;
    else -- conversa curta demais, ou 3 falhas: a transcrição fica e o botão Resumir continua na tela
      update public.reunioes set estado = 'pronta' where id = k.reuniao and (e = 'vazia' or (select max(resumo_vezes) from public.reunioes_noite where r = k.reuniao) >= 3);
    end if;
  else return false; end if;
  if jsonb_typeof(d -> 'uso') = 'array' and dono is not null then
    insert into public.reunioes_uso as u (user_id, dia, chave, n, limite, resta, renova, acabou_em)
    select dono, x.d, x.c, least(greatest(coalesce(x.n, 0), 0), 1000), x.l, x.r, x.v, case when x.f then now() end
    from jsonb_to_recordset(d -> 'uso') as x(c text, d date, n integer, l integer, r integer, v timestamptz, f boolean)
    where x.d between current_date - 2 and current_date + 2
    order by x.d, x.c
    on conflict (user_id, dia, chave) do update set n = least(u.n + excluded.n, 1000000), limite = coalesce(excluded.limite, u.limite),
      resta = coalesce(excluded.resta, u.resta), renova = coalesce(excluded.renova, u.renova), acabou_em = coalesce(excluded.acabou_em, u.acabou_em), atualizado_em = now();
  end if;
  return true;
end $$;
revoke all on function public.reunioes_noite_guarda(text, jsonb) from public;
grant execute on function public.reunioes_noite_guarda(text, jsonb) to anon;

-- Áudio que espera: balde próprio, até 300 MB, sem passar do espaço grátis somado aos outros
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reunioes-fila', 'reunioes-fila', false, 12582912, array['audio/ogg']);
create function public.reunioes_fila_cabe() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint) filter (where o.bucket_id = 'reunioes-fila'), 0) < 300000000
     and coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 900000000 from storage.objects o;
$$;
revoke all on function public.reunioes_fila_cabe() from public, anon;
grant execute on function public.reunioes_fila_cabe() to authenticated;
create policy "reunioes-fila ler só o dono admin" on storage.objects for select to authenticated
  using (bucket_id = 'reunioes-fila' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
create policy "reunioes-fila gravar só o dono admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'reunioes-fila' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()) and (select public.reunioes_fila_cabe()));
create policy "reunioes-fila apagar só o dono admin" on storage.objects for delete to authenticated
  using (bucket_id = 'reunioes-fila' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));

-- De 2 em 2 minutos. A função confere a hora da Califórnia, então o horário de verão de lá não atrapalha
select cron.schedule('reunioes-madrugada', '*/2 4-7 * * *', 'select public.reunioes_noite_chama()');
