-- Medidor de uso em /reunioes: quantos pedidos cada IA grátis recebeu no dia. Só números: nenhum texto de reunião entra aqui.
create table public.reunioes_uso (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dia date not null,
  chave text not null check (chave ~ '^[a-z]:[a-z0-9@/._-]{1,80}$'),
  n integer not null default 0 check (n between 0 and 1000000),
  -- o que o próprio serviço informou por último
  limite integer check (limite between 0 and 100000000),
  resta integer check (resta between 0 and 100000000),
  renova timestamptz,
  acabou_em timestamptz,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, dia, chave)
);
alter table public.reunioes_uso enable row level security;
revoke all on public.reunioes_uso from public, anon, authenticated;
grant select, insert, update, delete on public.reunioes_uso to authenticated;
create policy "reunioes_uso só o dono admin" on public.reunioes_uso for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));

-- Soma de uma vez o que um pedido gastou. Roda com a permissão de quem chama: as regras da tabela valem aqui também
create function public.reunioes_conta(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 30 then raise exception 'formato'; end if;
  insert into public.reunioes_uso as u (user_id, dia, chave, n, limite, resta, renova, acabou_em)
  select (select auth.uid()), x.d, x.c, least(greatest(coalesce(x.n, 0), 0), 1000), x.l, x.r, x.v, case when x.f then now() end
  from jsonb_to_recordset(p) as x(c text, d date, n integer, l integer, r integer, v timestamptz, f boolean)
  where x.d between current_date - 2 and current_date + 2
  order by x.d, x.c
  on conflict (user_id, dia, chave) do update set n = least(u.n + excluded.n, 1000000), limite = coalesce(excluded.limite, u.limite),
    resta = coalesce(excluded.resta, u.resta), renova = coalesce(excluded.renova, u.renova), acabou_em = coalesce(excluded.acabou_em, u.acabou_em), atualizado_em = now();
  delete from public.reunioes_uso where dia < current_date - 60;
end $$;
revoke all on function public.reunioes_conta(jsonb) from public, anon;
grant execute on function public.reunioes_conta(jsonb) to authenticated;
