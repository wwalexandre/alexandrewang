// Guarda as telas para abrir sem internet. Só arquivos públicos: os dados ficam na cópia do aparelho.
// Arquivo novo na página? Acrescente aqui. O tests/semrede.mjs confere.
importScripts('/assets/js/sw-base.js');
self.guardaTelas('londres-10', [
  '/londres/',
  '/londres/icone-192.png',
  '/londres/icone-180.png',
  '/londres/manifest.webmanifest',
  '/assets/css/leaflet.css',
  '/assets/css/londres.css',
  '/assets/css/links.css',
  '/assets/css/semrede.css',
  '/assets/js/vendor/supabase-js.umd.js',
  '/assets/js/semrede.js',
  '/assets/js/central-cenas.js',
  '/assets/js/londres-arte.js',
  '/assets/js/londres-fotos.js',
  '/assets/js/londres-estacoes.js',
  '/assets/js/londres-ficha.js',
  '/assets/js/londres-dinheiro.js',
  '/assets/js/londres-novidades.js',
  '/assets/js/londres-dia.js',
  '/assets/js/londres-voto.js',
  '/assets/js/londres-movimento.js',
  '/assets/js/links.js',
  '/assets/js/londres.js',
  '/assets/js/vendor/leaflet.js',
  '/assets/fonts/barlow-400.woff2',
  '/assets/fonts/barlow-600.woff2',
  '/assets/fonts/barlow-700.woff2',
  '/assets/fonts/barlow-condensed-700.woff2'
], '/assets/img/londres/');
