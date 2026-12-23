-- 23/12/2026: o site ganhou o endereço alexandrewang.com.br (e www). Ele e o antigo
-- alexandrewang.vercel.app são do próprio Alexandre e não podem contar como cópia do site.
-- Mesma função de 24/11/2026, só com os domínios novos na lista. CREATE OR REPLACE mantém as permissões.
create or replace function public.registrar_clone(p_token text, p_dominio text, p_caminho text)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_token   text;
  v_dominio text;
  v_existe  boolean;
  v_novos   int := 0;
begin
  select token into v_token from public.ingestao_config where id = 1;
  if v_token is not null and v_token <> coalesce(p_token, '') then
    raise exception 'token' using errcode = 'P0001';
  end if;

  v_dominio := lower(nullif(left(btrim(coalesce(p_dominio, '')), 160), ''));
  if v_dominio is null or v_dominio !~ '^[a-z0-9.:-]+$' then
    return false;
  end if;

  -- domínios do próprio Alexandre e ambiente local não são cópia
  if v_dominio in ('alexandrewang.com.br', 'www.alexandrewang.com.br', 'alexandrewang.vercel.app')
     or v_dominio like '%.vercel.app'
     or v_dominio in ('localhost', '127.0.0.1', '[::1]')
     or v_dominio like 'localhost:%'
     or v_dominio like '127.0.0.1:%' then
    return false;
  end if;

  v_existe := exists (select 1 from public.clones where dominio = v_dominio);

  if not v_existe then
    if (select count(*) from public.clones) >= 500 then
      return false;
    end if;
    select count(*) into v_novos from public.clones where primeira > now() - interval '1 day';
    if v_novos >= 20 then
      return false;
    end if;
  end if;

  insert into public.clones (dominio, caminho)
  values (v_dominio, nullif(left(btrim(coalesce(p_caminho, '')), 200), ''))
  on conflict (dominio) do update
    set vezes = public.clones.vezes + 1, ultima = now();

  return (not v_existe) and v_novos < 5;
end;
$function$;
