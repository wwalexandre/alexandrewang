// Guarda as telas para abrir sem internet. Só arquivos públicos: os dados ficam na cópia do aparelho.
// Arquivo novo na página? Acrescente aqui. O tests/semrede.mjs confere.
importScripts('/assets/js/sw-base.js');
self.guardaTelas('dados-1', [
  '/dados/',
  '/dados/icone-192.png',
  '/dados/icone-180.png',
  '/dados/manifest.webmanifest',
  '/assets/css/central.css',
  '/assets/css/central-cal.css',
  '/assets/css/central-lab.css',
  '/assets/css/dados.css',
  '/assets/css/semrede.css',
  '/assets/js/vendor/supabase-js.umd.js',
  '/assets/js/semrede.js',
  '/assets/js/central-cenas.js',
  '/assets/js/central-sql-res.js',
  '/assets/js/central-sql.js',
  '/assets/js/central-lab-sf.js',
  '/assets/js/central-lab-dbx.js',
  '/assets/js/central-lab-tab.js',
  '/assets/js/central-lab-pbi.js',
  '/assets/js/central-lab-neg.js',
  '/assets/js/central-lab.js',
  '/assets/js/dados-arte.js',
  '/assets/js/dados.js',
  '/assets/fonts/barlow-400.woff2',
  '/assets/fonts/barlow-600.woff2',
  '/assets/fonts/barlow-700.woff2',
  '/assets/fonts/barlow-condensed-700.woff2'
]);
