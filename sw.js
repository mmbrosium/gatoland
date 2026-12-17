/* GatoLand — service worker: guarda o jogo pra abrir offline.
   SEMPRE suba a VERSAO quando mudar qualquer arquivo (junto com APP_VERSION em js/dados.js e os ?v= do index.html),
   senão o celular continua com a versão antiga em cache. */
const VERSAO = 'gatoland-0.6.4';
const ARQUIVOS = [
  './', 'index.html', 'css/styles.css', 'manifest.webmanifest',
  'js/cenario.js', 'js/dados.js', 'js/cartas.js', 'js/estado.js', 'js/efeitos.js', 'js/game.js', 'js/batalha.js',
  'icons/icon-192.png', 'icons/icon-512.png',
  'img/cartas/arranhao.png', 'img/cartas/bola.png', 'img/cartas/bote.png', 'img/cartas/caixa.png', 'img/cartas/capacete.png', 'img/cartas/coleira.png', 'img/cartas/duplo.png', 'img/cartas/energia.png', 'img/cartas/erva.png', 'img/cartas/garras.png', 'img/cartas/guia.png', 'img/cartas/habilidade.png', 'img/cartas/lambida.png', 'img/cartas/miado.png', 'img/cartas/moldura_comum.jpg', 'img/cartas/moldura_epico.jpg', 'img/cartas/moldura_lendario.jpg', 'img/cartas/moldura_raro.jpg', 'img/cartas/novelo.png', 'img/cartas/patinha.png', 'img/cartas/peitoral.png', 'img/cartas/pena.png', 'img/cartas/racao.png', 'img/cartas/ronrom.png', 'img/cartas/rugido.png', 'img/cartas/sache.png', 'img/cartas/sininho.png', 'img/cartas/trocar.png', 'img/cartas/verso.jpg',
  'img/cartas/investida.png', 'img/cartas/erguido.png', 'img/cartas/sangue.png', 'img/cartas/berserk.png', 'img/cartas/grito.png', 'img/cartas/vampira.png', 'img/cartas/faisca.png', 'img/cartas/maldicao.png', 'img/cartas/gelo.png', 'img/cartas/arcana.png', 'img/cartas/estrelas.png', 'img/cartas/cristal.png', 'img/cartas/flecha.png', 'img/cartas/mira.png', 'img/cartas/leve.png', 'img/cartas/saraivada.png', 'img/cartas/tripla.png', 'img/cartas/aljava.png', 'img/cartas/tempestade.png', 'img/cartas/emboscada.png', 'img/cartas/folego.png', 'img/cartas/banquete.png', 'img/cartas/bencao.png', 'img/cartas/noveVidas.png', 'img/cartas/pocao_vida.png', 'img/cartas/pocao_forca.png', 'img/cartas/pocao_energia.png', 'img/cartas/pocao_pedra.png',
  'img/gato-achatado.webp',
  'img/gato-amassado.webp',
  'img/gato-apaixonado.webp',
  'img/gato-arregalado.webp',
  'img/gato-assustado.webp',
  'img/gato-bagre.webp',
  'img/gato-banana.webp',
  'img/gato-banho.webp',
  'img/gato-bebe.webp',
  'img/gato-ble.webp',
  'img/gato-bolado.webp',
  'img/gato-caixinha.webp',
  'img/gato-carente.webp',
  'img/gato-chocado.webp',
  'img/gato-chorao.webp',
  'img/gato-curioso.webp',
  'img/gato-dancarino.webp',
  'img/gato-desconfiado.webp',
  'img/gato-desdem.webp',
  'img/gato-doido.webp',
  'img/gato-educado.webp',
  'img/gato-elegante.webp',
  'img/gato-espiao.webp',
  'img/gato-executivo.webp',
  'img/gato-falante.webp',
  'img/gato-fantasma.webp',
  'img/gato-filhote.webp',
  'img/gato-filosofo.webp',
  'img/gato-fofoqueiro.webp',
  'img/gato-fofura.webp',
  'img/gato-gritante.webp',
  'img/gato-ibuprofeno.webp',
  'img/gato-inteligente.webp',
  'img/gato-joia.webp',
  'img/gato-lambao.webp',
  'img/gato-lele.webp',
  'img/gato-metido.webp',
  'img/gato-olhudo.webp',
  'img/gato-panico.webp',
  'img/gato-patrao.webp',
  'img/gato-pensativo.webp',
  'img/gato-pidao.webp',
  'img/gato-pompom.webp',
  'img/gato-pop.webp',
  'img/gato-potinho.webp',
  'img/gato-preguica.webp',
  'img/gato-romantico.webp',
  'img/gato-satisfeito.webp',
  'img/gato-semreacao.webp',
  'img/gato-serio.webp',
  'img/gato-siames.webp',
  'img/gato-simpatico.webp',
  'img/gato-soldado.webp',
  'img/gato-soneca.webp',
  'img/gato-sorriso.webp',
  'img/gato-surpresa.webp',
  'img/gato-suspeito.webp',
  'img/gato-timido.webp',
  'img/gato-vampiro.webp',
  'img/gato-zoio.webp',
];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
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
  // cache:'no-cache' = sempre confere com o servidor (o GitHub Pages manda guardar 10 min e isso misturava versões)
  e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{
    if(r.ok){ const cp=r.clone(); caches.open(VERSAO).then(c=>c.put(req,cp)); }
    return r;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
