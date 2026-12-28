// Guarda as telas para abrir sem internet. Só arquivos públicos: os dados ficam na cópia do aparelho.
// Arquivo novo na página? Acrescente aqui. O tests/semrede.mjs confere.
importScripts('/assets/js/sw-base.js');
self.guardaTelas('treinos-2', [
  '/treinos/',
  '/treinos/icone-192.png',
  '/treinos/icone-180.png',
  '/treinos/manifest.webmanifest',
  '/assets/css/leaflet.css',
  '/assets/css/londres.css',
  '/assets/css/links.css',
  '/assets/css/treinos.css',
  '/assets/css/semrede.css',
  '/assets/js/vendor/supabase-js.umd.js',
  '/assets/js/semrede.js',
  '/assets/js/links.js',
  '/assets/js/treinos.js',
  '/assets/js/vendor/leaflet.js',
  '/assets/fonts/barlow-400.woff2',
  '/assets/fonts/barlow-600.woff2',
  '/assets/fonts/barlow-700.woff2',
  '/assets/fonts/barlow-condensed-700.woff2'
]);
