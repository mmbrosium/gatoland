/* GatoLand — service worker: guarda o jogo pra abrir offline.
   SEMPRE suba a VERSAO quando mudar qualquer arquivo (junto com APP_VERSION em js/dados.js),
   senão o celular continua com a versão antiga em cache. */
const VERSAO = 'gatoland-0.3.0';
const ARQUIVOS = [
  './', 'index.html', 'css/styles.css', 'manifest.webmanifest',
  'js/cenario.js', 'js/dados.js', 'js/estado.js', 'js/efeitos.js', 'js/game.js', 'js/batalha.js',
  'icons/icon-192.png', 'icons/icon-512.png',
  'img/gato-bagre.webp',  'img/gato-banho.webp',  'img/gato-ble.webp',  'img/gato-bolado.webp',  'img/gato-doido.webp',  'img/gato-gritante.webp',  'img/gato-ibuprofeno.webp',  'img/gato-inteligente.webp',  'img/gato-lele.webp',  'img/gato-olhudo.webp',  'img/gato-romantico.webp',  'img/gato-serio.webp',  'img/gato-soneca.webp',  'img/gato-sorriso.webp',  'img/gato-timido.webp',  'img/gato-zoio.webp',
];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
// arquivos do jogo: rede primeiro (pega atualização), cache se estiver offline.
// fontes do Google: cache primeiro.
self.addEventListener('fetch', e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.hostname.includes('fonts.g')){
    e.respondWith(caches.open(VERSAO).then(async c=>{
      const hit=await c.match(req); if(hit) return hit;
      const r=await fetch(req); if(r.ok||r.type==='opaque') c.put(req,r.clone()); return r;
    }));
    return;
  }
  if(url.origin!==location.origin) return;
  e.respondWith(fetch(req).then(r=>{
    if(r.ok){ const cp=r.clone(); caches.open(VERSAO).then(c=>c.put(req,cp)); }
    return r;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
