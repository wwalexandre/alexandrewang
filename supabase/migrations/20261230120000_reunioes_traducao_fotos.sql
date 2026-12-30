-- Tradução guardada de cada gravação e imagens das notas. Tudo privado, com as mesmas regras de reunioes e do áudio.
-- traducao: { código do trecho original: "português" } ou, se houver data ou número a conferir, ["português", 1]
alter table public.reunioes
  add column traducao jsonb not null default '{}' check (jsonb_typeof(traducao) = 'object' and pg_column_size(traducao) < 3000000);
grant insert (traducao), update (traducao) on public.reunioes to authenticated;

-- Imagens das notas: balde fechado, só JPEG já reduzido pela página. O limite soma com os 850 MB do áudio dentro do 1 GB grátis.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reunioes-fotos', 'reunioes-fotos', false, 3145728, array['image/jpeg']);

create function public.reunioes_fotos_cabe() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 100000000 from storage.objects o where o.bucket_id = 'reunioes-fotos';
$$;
revoke all on function public.reunioes_fotos_cabe() from public, anon;
grant execute on function public.reunioes_fotos_cabe() to authenticated;

create policy "reunioes-fotos ler só o dono admin" on storage.objects for select to authenticated
  using (bucket_id = 'reunioes-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
create policy "reunioes-fotos gravar só o dono admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'reunioes-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()) and (select public.reunioes_fotos_cabe()));
create policy "reunioes-fotos apagar só o dono admin" on storage.objects for delete to authenticated
  using (bucket_id = 'reunioes-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
