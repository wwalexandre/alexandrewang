-- Gravações juntadas: de quais vieram e onde cada uma começa. O áudio continua nas originais, sem cópia
-- juntou: [{ id, t (segundo em que entra), n (soma no número da parte), d (duração), o (título) }]
alter table public.reunioes
  add column juntou jsonb check (juntou is null or (jsonb_typeof(juntou) = 'array' and jsonb_array_length(juntou) between 2 and 60 and pg_column_size(juntou) < 30000));
grant insert (juntou) on public.reunioes to authenticated;
