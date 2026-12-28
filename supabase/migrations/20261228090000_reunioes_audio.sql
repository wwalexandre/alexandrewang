-- Áudio de /reunioes: balde fechado, que só o dono administrador lê, grava e apaga. A página apaga o que passa de 30 dias.
-- O plano grátis tem 1 GB para tudo: o limite aqui é 850 MB, para este balde nunca parar o resto do projeto.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reunioes-audio', 'reunioes-audio', false, 12582912, array['audio/webm', 'audio/m4a', 'audio/mp4', 'audio/ogg', 'audio/wav']);

create function public.reunioes_audio_cabe() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 850000000 from storage.objects o where o.bucket_id = 'reunioes-audio';
$$;
revoke all on function public.reunioes_audio_cabe() from public, anon;
grant execute on function public.reunioes_audio_cabe() to authenticated;

create policy "reunioes-audio ler só o dono admin" on storage.objects for select to authenticated
  using (bucket_id = 'reunioes-audio' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
create policy "reunioes-audio gravar só o dono admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'reunioes-audio' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()) and (select public.reunioes_audio_cabe()));
create policy "reunioes-audio apagar só o dono admin" on storage.objects for delete to authenticated
  using (bucket_id = 'reunioes-audio' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
