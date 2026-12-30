-- Passagem do PDF para o navegador do celular, quando o app instalado não sabe salvar arquivo.
-- Privado: só o dono grava, lê e apaga. O link vence em 10 minutos e a página apaga o arquivo depois.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reunioes-pdf', 'reunioes-pdf', false, 20971520, array['application/pdf']);

create policy "reunioes-pdf ler só o dono admin" on storage.objects for select to authenticated
  using (bucket_id = 'reunioes-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
create policy "reunioes-pdf gravar só o dono admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'reunioes-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
create policy "reunioes-pdf apagar só o dono admin" on storage.objects for delete to authenticated
  using (bucket_id = 'reunioes-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));
