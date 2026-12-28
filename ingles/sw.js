// Guarda as telas para abrir sem internet. Só arquivos públicos: os dados ficam na cópia do aparelho.
// Arquivo novo na página? Acrescente aqui. O tests/semrede.mjs confere.
importScripts('/assets/js/sw-base.js');
self.guardaTelas('ingles-2', [
  '/ingles/',
  '/ingles/icone-192.png',
  '/ingles/icone-180.png',
  '/ingles/manifest.webmanifest',
  '/assets/css/ingles.css',
  '/assets/css/ingles-nuvem.css',
  '/assets/css/semrede.css',
  '/assets/js/vendor/supabase-js.umd.js',
  '/assets/js/semrede.js',
  '/assets/js/ingles-dia.js',
  '/assets/js/ingles.js',
  '/assets/js/ingles-nuvem.js'
]);
