-- Blocos da página inicial que o painel /admin pode esconder e mostrar.
-- Primeiro bloco: "Para recrutadores, em 10 segundos" (pedido do Alexandre em 15/12/2026).
alter table public.itens_site drop constraint if exists itens_site_tipo_check;
alter table public.itens_site add constraint itens_site_tipo_check
  check (tipo in ('trajetoria', 'projeto', 'publicacao', 'bloco'));

insert into public.itens_site (slug, tipo, titulo, ordem, oculto)
values ('recrutadores', 'bloco', 'Para recrutadores, em 10 segundos (topo)', 0, false)
on conflict (slug) do nothing;
