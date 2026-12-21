-- Card do IFOMME na aba Conteúdo do painel (esconder e mostrar). Aplicar junto com a publicação.
insert into public.itens_site (slug, tipo, titulo, ordem, oculto)
values ('ifomme', 'projeto', 'IFOMME (finalista do Hack Brasil 2026)', 1, false)
on conflict (slug) do nothing;
