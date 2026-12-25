/* =========================================================================
   GATOLAND — efeitos: áudio (efeitos + música medieval sintetizada, sem arquivos),
   vibração, avisos dispensáveis, confete, tela do Lendário
   Volumes em state.opcoes: som/volSom (efeitos) e musica/volMusica (trilha).
   ========================================================================= */

const Audio = (()=>{
  let ctx=null, gSom=null, gMus=null;
  function iniciar(){
    if(ctx) { if(ctx.state==='suspended') ctx.resume(); return ctx; }
    try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; }
    gSom=ctx.createGain(); gSom.connect(ctx.destination);
    gMus=ctx.createGain(); gMus.connect(ctx.destination);
    aplicarVolumes();
    return ctx;
  }
  function aplicarVolumes(){
    if(!ctx) return;
    const o=state.opcoes, t=ctx.currentTime;
    gSom.gain.setTargetAtTime(o.som ? o.volSom : 0, t, .05);
    gMus.gain.setTargetAtTime(o.musica ? o.volMusica*.55 : 0, t, .15);
  }
  return { iniciar, aplicarVolumes, get ctx(){return ctx;}, get som(){return gSom;}, get mus(){return gMus;} };
})();

/* nota sintetizada genérica (envelope rápido) num destino (efeitos ou música) */
function tocarNota(destino, freq, dur, {tipo='sine', vol=.18, t0=null, desliza=0, ataque=.01}={}){
  const c=Audio.ctx; if(!c||!destino) return;
  const t=t0??c.currentTime;
  const o=c.createOscillator(), g=c.createGain();
  o.type=tipo; o.frequency.setValueAtTime(freq,t);
  if(desliza) o.frequency.exponentialRampToValueAtTime(freq*desliza,t+dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+ataque);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g).connect(destino); o.start(t); o.stop(t+dur+0.05);
}

const Som = (()=>{
  const n=(f,d,op={})=>{ if(!state.opcoes.som) return; Audio.iniciar(); const c=Audio.ctx; if(!c) return;
    tocarNota(Audio.som,f,d,{...op,t0:c.currentTime+(op.atraso||0)}); };
  return {
    destravar(){ Audio.iniciar(); Musica.talvezTocar(); },   // chamar num toque (iOS exige)
    tick(){ n(1400,.03,{tipo:'square',vol:.04}); },
    clique(){ n(660,.05,{tipo:'triangle',vol:.08}); },
    ganho(rar){
      const esc={comum:[523,659],raro:[523,659,784],epico:[523,659,784,1047],lendario:[523,659,784,1047,1319,1568]}[rar]||[523,659];
      esc.forEach((f,i)=>n(f,.28,{tipo:'triangle',vol:.14,atraso:i*.09}));
      if(rar==='lendario') esc.forEach((f,i)=>n(f*2,.5,{tipo:'sine',vol:.06,atraso:.5+i*.06}));
    },
    moeda(){ n(988,.08,{tipo:'square',vol:.06}); n(1319,.18,{tipo:'square',vol:.06,atraso:.08}); },
    golpe(){ n(180,.12,{tipo:'sawtooth',vol:.10,desliza:.5}); },
    cura(){ n(660,.2,{tipo:'sine',vol:.10,desliza:1.5}); },
    carta(){ n(880,.06,{tipo:'triangle',vol:.07}); n(1175,.08,{tipo:'triangle',vol:.05,atraso:.05}); },
    vitoria(){ [523,659,784,1047].forEach((f,i)=>n(f,.3,{tipo:'triangle',vol:.14,atraso:i*.12})); },
    derrota(){ [392,330,262].forEach((f,i)=>n(f,.35,{tipo:'triangle',vol:.12,atraso:i*.16})); },
  };
})();

/* ---- Música de fundo: 10 faixas medievais geradas na hora (sem arquivos) ----
   Cada faixa tem tom, modo, andamento, compasso (8 = 4/4, 6 = 6/8 ou valsa), progressão, timbres e
   um roteiro de frases (A A B A...). A melodia sai de um sorteio com semente fixa: a mesma faixa
   toca sempre igual. Quando uma faixa acaba, entra outra (ordem embaralhada, sem repetir a última).
   Sair da janela PAUSA e voltar CONTINUA de onde parou (no PC); no celular, voltar troca de faixa. */
const Musica = (()=>{
  const MODOS={dorico:[0,2,3,5,7,9,10],jonico:[0,2,4,5,7,9,11],eolio:[0,2,3,5,7,8,10],mixo:[0,2,4,5,7,9,10],frigio:[0,1,3,5,7,8,10]};
  // prog: graus do modo (0 = tônica, negativos descem); aberto = acorde de quinta (som de bordão medieval)
  // bat: tambor por colcheia (2 forte, 1 fraco, 0 nada); arp: nota do acorde por colcheia (3 = oitava, null = pausa)
  const FAIXAS=[
    {nome:'Taverna da Lua',      raiz:146.83,modo:'dorico',bpm:76, L:8,prog:[0,-1,0,4,0,2,-1,0],aberto:true, base:'alaude', mel:'flauta', bat:'20001010',bordao:true, plano:'--aaba--bbca'},
    {nome:'Feira da Vila',       raiz:196.00,modo:'jonico',bpm:108,L:6,prog:[0,3,4,0,5,3,4,0],              base:'alaude', mel:'flauta', bat:'201201',            plano:'--aabaccba'},
    {nome:'Noite na Floresta',   raiz:110.00,modo:'eolio', bpm:62, L:8,prog:[0,5,2,6,0,3,4,0],              base:'harpa',  mel:'sino',   bat:'',       bordao:true, plano:'--a-ab-b-a--'},
    {nome:'Marcha do Castelo',   raiz:130.81,modo:'mixo',  bpm:96, L:8,prog:[0,-1,3,0,0,-1,4,0],aberto:true, base:'alaude', mel:'gaita',  bat:'20102012',bordao:true, plano:'--aabaccab'},
    {nome:'Valsa dos Bigodes',   raiz:174.61,modo:'jonico',bpm:84, L:6,prog:[0,4,0,3,0,4,4,0],              base:'harpa',  mel:'violino',bat:'200100',arp:[0,null,1,null,2,null], plano:'--aabbaa'},
    {nome:'Porto das Sardinhas', raiz:164.81,modo:'dorico',bpm:100,L:6,prog:[0,-1,0,4,0,2,-1,0],aberto:true, base:'alaude', mel:'gaita',  bat:'201101',bordao:true,  plano:'--aaba--ccba'},
    {nome:'Neve Silenciosa',     raiz:123.47,modo:'eolio', bpm:56, L:8,prog:[0,5,3,4],                      base:'caixinha',mel:'sino',  bat:'',       bordao:true, plano:'--a-b-a-'},
    {nome:'Ruínas Estelares',    raiz:146.83,modo:'frigio',bpm:68, L:8,prog:[0,1,0,-1,0,1,-2,0],            base:'harpa',  mel:'violino',bat:'20000010',bordao:true, plano:'--a-ab--ba'},
    {nome:'Dança do Novelo',     raiz:220.00,modo:'mixo',  bpm:120,L:6,prog:[0,0,-1,-1,0,0,3,4],            base:'alaude', mel:'flauta', bat:'201201',            plano:'--aabbaacc'},
    {nome:'Canção de Ninar',     raiz:261.63,modo:'jonico',bpm:54, L:6,prog:[0,5,3,4,0,3,4,0],              base:'harpa',  mel:'caixinha',bat:'',arp:[0,2,3,2,1,2], plano:'--aab-a-'},
  ];
  const ARP={8:[0,1,2,1,0,1,2,1],6:[0,1,2,3,2,1]};
  const semi=(modo,g)=>{ const m=MODOS[modo], k=((g%7)+7)%7; return m[k]+12*Math.floor(g/7); };
  function rng(seed){ return ()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

  /* timbres */
  const N=(f,d,op)=>tocarNota(Audio.mus,f,d,op);
  const BASE={
    alaude:(f,t)=>{ N(f,.55,{tipo:'triangle',vol:.10,t0:t,ataque:.004}); N(f*1.003,.4,{tipo:'sine',vol:.04,t0:t,ataque:.004}); },
    harpa:(f,t)=>{ N(f,1.2,{tipo:'sine',vol:.11,t0:t,ataque:.003}); N(f*2,.5,{tipo:'triangle',vol:.02,t0:t,ataque:.003}); },
    caixinha:(f,t)=>{ N(f*2,.7,{tipo:'triangle',vol:.06,t0:t,ataque:.002}); N(f*4,.3,{tipo:'sine',vol:.015,t0:t,ataque:.002}); },
  };
  const MEL={
    flauta:(f,t,T)=>N(f,T*1.8,{tipo:'sine',vol:.07,t0:t,ataque:.06}),
    gaita:(f,t,T)=>{ N(f,T*1.6,{tipo:'square',vol:.022,t0:t,ataque:.03}); N(f,T*1.6,{tipo:'sine',vol:.04,t0:t,ataque:.03}); },
    sino:(f,t)=>{ N(f,1.4,{tipo:'sine',vol:.07,t0:t,ataque:.002}); N(f*2.76,.6,{tipo:'sine',vol:.012,t0:t,ataque:.002}); },
    violino:(f,t,T)=>{ N(f,T*2,{tipo:'sawtooth',vol:.02,t0:t,ataque:.1}); N(f,T*2,{tipo:'sine',vol:.045,t0:t,ataque:.1}); },
    caixinha:(f,t)=>{ N(f,.8,{tipo:'triangle',vol:.06,t0:t,ataque:.002}); N(f*2,.35,{tipo:'sine',vol:.015,t0:t,ataque:.002}); },
  };
  function tambor(t,forte){
    const c=Audio.ctx; const len=.12, buf=c.createBuffer(1,c.sampleRate*len,c.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
    const src=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain();
    src.buffer=buf; f.type='lowpass'; f.frequency.value=forte?420:900; g.gain.value=forte?.35:.12;
    src.connect(f).connect(g).connect(Audio.mus); src.start(t);
    tocarNota(Audio.mus, forte?82:110, .18, {tipo:'sine', vol:forte?.25:.08, t0:t, desliza:.6});
  }

  /* uma faixa pronta pra tocar: frases sorteadas com semente fixa e duração de ~2 min */
  function montar(i){
    const F=FAIXAS[i], r=rng(i*7919+13), passoSeg=60/F.bpm/2, compSeg=passoSeg*F.L;
    const frases={};
    for(const ch of F.plano) if(ch!=='-' && !frases[ch]){
      const f=[]; let g=4+Math.floor(r()*3);
      for(let k=0;k<2*F.L;k++){
        if(r()<.28 && k%(F.L/2)!==0){ f.push(null); continue; }
        g=Math.max(2,Math.min(11,g+[-2,-1,-1,0,1,1,2][Math.floor(r()*7)])); f.push(g);
      }
      f[2*F.L-1]=null; frases[ch]=f;
    }
    const voltas=Math.max(1,Math.round(130/(F.plano.length*2*compSeg)));
    return {i,F,T:passoSeg,frases,roteiro:F.plano.repeat(voltas),total:F.plano.length*2*F.L*voltas};
  }

  let tocando=false, prox=0, passo=0, timer=null, faixa=null, ultima=-1;
  function sortear(){ let k; do k=Math.floor(Math.random()*FAIXAS.length); while(k===ultima && FAIXAS.length>1); return k; }
  function comecar(i){ faixa=montar(i); ultima=i; passo=0; window.dispatchEvent(new Event('musica-faixa')); }

  function agendar(){
    const c=Audio.ctx; if(!c||!faixa) return;
    while(prox < c.currentTime+.5){
      const {F,T}=faixa, t=prox;
      if(passo>=faixa.total){ // fim: acorde final segurado, respiro e a próxima faixa
        const f0=F.raiz/2; N(f0,3,{tipo:'sine',vol:.09,t0:t,ataque:.3}); N(f0*1.5,3,{tipo:'sine',vol:.05,t0:t,ataque:.4});
        BASE[F.base](F.raiz,t); BASE[F.base](F.raiz*Math.pow(2,semi(F.modo,4)/12),t+.08);
        prox+=4.5; comecar(sortear()); continue;
      }
      const L=F.L, comp=Math.floor(passo/L), k=passo%L, grau=F.prog[comp%F.prog.length];
      const acorde=F.aberto?[semi(F.modo,grau),semi(F.modo,grau+4),semi(F.modo,grau+7)]:[semi(F.modo,grau),semi(F.modo,grau+2),semi(F.modo,grau+4)];
      const hz=s=>F.raiz*Math.pow(2,s/12);
      if(F.bordao && passo%(2*L)===0){ N(F.raiz/2,T*2*L,{tipo:'sine',vol:.09,t0:t,ataque:.6}); N(F.raiz/2*1.5,T*2*L,{tipo:'sine',vol:.05,t0:t,ataque:.8}); }
      const a=(F.arp||ARP[L])[k];
      if(a!=null) BASE[F.base](hz(a===3?acorde[0]+12:acorde[a]),t);
      const ch=faixa.roteiro[Math.floor(passo/(2*L))];
      if(ch && ch!=='-'){ let g=faixa.frases[ch][passo%(2*L)];
        if(g!=null){
          let s=semi(F.modo,g);
          if(k===0){ // tempo forte: puxa pra nota do acorde mais perto
            let melhor=s, dist=99; for(const n of acorde) for(const o of [-12,0,12,24]){ const d=Math.abs(n+o-s); if(d<dist){ dist=d; melhor=n+o; } } s=melhor; }
          MEL[F.mel](hz(s)*(F.raiz>200?1:2),t,T);
        } }
      const b=F.bat&&F.bat[k]; if(b==='2') tambor(t,true); else if(b==='1') tambor(t,false);
      prox+=T; passo++;
    }
  }
  function ligar(){
    const c=Audio.iniciar(); if(!c) return;
    tocando=true; prox=c.currentTime+.15;
    // volta suave (sem estalo) de onde parou
    Audio.mus.gain.cancelScheduledValues(c.currentTime); Audio.mus.gain.setValueAtTime(0,c.currentTime); Audio.aplicarVolumes();
    timer=setInterval(agendar,100); agendar();
  }
  function talvezTocar(){
    if(tocando || !state.opcoes.musica) return;
    if(!faixa) comecar(sortear());
    ligar();
  }
  function parar(){ tocando=false; clearInterval(timer); }   // pausa: guarda a faixa e o ponto
  return {
    talvezTocar, parar,
    proxima(){ parar(); comecar(sortear()); talvezTocar(); },
    get tocando(){ return tocando; },
    get faixa(){ return faixa?faixa.F.nome:''; },
    FAIXAS,
  };
})();
// app em segundo plano: pausa. Ao voltar, o PC continua do mesmo ponto; o celular troca de faixa.
const CELULAR=matchMedia('(pointer:coarse)').matches;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){ Musica.parar(); return; }
  if(!state.opcoes.musica || !Audio.ctx) return;
  if(CELULAR) Musica.proxima(); else Musica.talvezTocar();
});

function vibrar(p){ if(state.opcoes.vibrar && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} }

/* ---- avisos: compactos, no máximo 3, somem sozinhos; dá pra arrastar pro lado ou tocar no ✕ ---- */
function toast(html, tipo=''){
  let box=document.getElementById('toasts');
  if(!box){ box=document.createElement('div'); box.id='toasts'; box.className='toasts'; box.setAttribute('aria-live','polite'); document.body.appendChild(box); }
  while(box.children.length>=3) box.firstChild.remove();
  const t=document.createElement('div'); t.className='toast '+tipo;
  t.innerHTML=`<span class="toast-txt">${html}</span><button class="toast-x" aria-label="Fechar aviso">✕</button>`;
  box.appendChild(t);
  let some=setTimeout(()=>sair(),3500);
  function sair(dir=0){
    clearTimeout(some); if(t.classList.contains('sai')) return;
    t.style.transition='transform .25s, opacity .25s';
    t.style.transform=`translateX(${dir*120}%)`; t.classList.add('sai');
    setTimeout(()=>t.remove(),260);
  }
  t.querySelector('.toast-x').addEventListener('click',()=>sair(1));
  // arrastar pro lado (dedo ou mouse)
  let x0=null, dx=0;
  t.addEventListener('pointerdown',e=>{ if(e.target.closest('.toast-x')) return; x0=e.clientX; dx=0; t.setPointerCapture(e.pointerId); clearTimeout(some); t.style.transition='none'; });
  t.addEventListener('pointermove',e=>{ if(x0===null) return; dx=e.clientX-x0; t.style.transform=`translateX(${dx}px)`; t.style.opacity=String(Math.max(.2,1-Math.abs(dx)/220)); });
  const soltar=()=>{ if(x0===null) return; x0=null;
    if(Math.abs(dx)>70) sair(Math.sign(dx));
    else{ t.style.transition='transform .2s, opacity .2s'; t.style.transform=''; t.style.opacity=''; some=setTimeout(()=>sair(),2500); } };
  t.addEventListener('pointerup',soltar); t.addEventListener('pointercancel',soltar);
}

/* ---- confete (canvas por cima de tudo, some sozinho) ---- */
function confete(rar){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cores={epico:['#c488ff','#e6ccff','#9c5fe0','#ffffff'],lendario:['#ffc44d','#ffe6a0','#f0a93a','#ffffff','#e8c884']}[rar]||['#6cb6ff','#ffffff'];
  const cv=document.createElement('canvas'); cv.className='confete';
  document.body.appendChild(cv);
  const ctx=cv.getContext('2d'); const W=cv.width=innerWidth, H=cv.height=innerHeight;
  const n=rar==='lendario'?160:90;
  const ps=Array.from({length:n},()=>({
    x:W/2+(Math.random()-.5)*W*.3, y:H*.42, vx:(Math.random()-.5)*14, vy:-Math.random()*15-4,
    r:3+Math.random()*4, g:Math.random()*6, vg:(Math.random()-.5)*.3, c:cores[Math.floor(Math.random()*cores.length)],
  }));
  let f=0;
  (function loop(){
    ctx.clearRect(0,0,W,H);
    for(const p of ps){ p.vy+=.38; p.vx*=.99; p.x+=p.vx; p.y+=p.vy; p.g+=p.vg;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.g); ctx.fillStyle=p.c; ctx.globalAlpha=Math.max(0,1-f/140);
      ctx.fillRect(-p.r,-p.r*.5,p.r*2,p.r); ctx.restore(); }
    if(++f<140) requestAnimationFrame(loop); else cv.remove();
  })();
}

/* ---- tela cheia do Lendário ---- */
function flashLendario(gato){
  const el=document.createElement('div'); el.className='flash-lenda';
  el.innerHTML=`<div class="flash-raios"></div><div class="flash-txt">LENDÁRIO!</div><div class="flash-nome">${escapar(gato.nome)}</div>`;
  document.body.appendChild(el);
  el.addEventListener('click',()=>el.remove());
  setTimeout(()=>el.classList.add('sai'),2000);
  setTimeout(()=>el.remove(),2600);
}

/* ---- Ícones em pixel no lugar dos emojis ----
   Todo texto que aparece na página passa por aqui: emoji conhecido vira <img class="ic"> com a nossa arte
   (img/ui/*.png, gerados por ferramentas/icones.py, ou a arte da própria carta). Vale pro HTML fixo e pra
   tudo que é desenhado depois (avisos, narração, fichas, listas). <title>, <option> e campos de texto ficam
   como estão. Emoji sem arte some (vira nada) pra não misturar estilos. */
const Icones=(()=>{
  const UI=n=>`img/ui/${n}.png`, CA=n=>`img/cartas/${n}.png`;
  const M={
    '⚡':CA('energia'),'🍖':CA('racao'),'🥣':CA('racao'),'🐾':CA('patinha'),'🧪':CA('pocao_vida'),'❤‍🩹':CA('pocao_vida'),'💪':CA('pocao_forca'),'🪨':CA('pocao_pedra'),
    '⚔':UI('espada'),'🗡':UI('espada'),'🛡':UI('escudo'),'🧥':UI('escudo'),'💨':UI('vento'),'❤':UI('vida'),'💚':CA('lambida'),
    '⭐':UI('estrela'),'🌟':UI('estrela'),'✨':UI('tontura'),'💫':UI('tontura'),'🌀':UI('exilio'),'🔥':UI('furia'),'💢':UI('furia'),
    '⚒':UI('ferreiro'),'🔨':UI('ferreiro'),'👑':UI('coroa'),'🐱':UI('gato'),'😺':UI('gato'),'🎁':UI('presente'),'🧰':UI('bau'),'🔒':UI('cadeado'),
    '🔮':UI('chapeu'),'💎':UI('mana'),'🏹':UI('arco'),'🎯':UI('foco'),'🗺':UI('mapa'),'⚗':UI('boticario'),'📘':UI('livro'),'📖':UI('livro'),
    '📜':UI('historico'),'🏆':UI('trofeu'),'⚙':UI('config'),'🗼':UI('torre'),'🪦':UI('cemiterio'),'🛒':UI('loja'),'🏡':UI('casa'),'🏠':UI('casa'),
    '🏘':UI('aldeia'),'⚓':UI('ancora'),'🏰':UI('castelo'),'🌌':UI('mercado'),'🎰':UI('roleta'),'📚':UI('baralho'),'🃏':UI('cartas'),'👤':UI('voce'),
    '⚠':UI('aviso'),'✅':UI('ok'),'✔':UI('ok'),'🤢':UI('veneno'),'🥀':UI('fraco'),'😨':UI('medo'),'🐌':UI('lento'),'🌕':UI('lua'),'🌙':UI('lua'),
    '🔍':UI('lupa'),'🔎':UI('lupa'),'🛌':UI('lua'),'⏳':UI('ampulheta'),'🌵':UI('espinhos'),'💤':CA('ronrom'),
    '💀':UI('caveira'),'🧠':UI('tatica'),'✋':UI('mao'),'❓':UI('duvida'),'😍':UI('charme'),'🔊':UI('som'),'📳':UI('vibrar'),'🖥':UI('grafico'),
    '🪙':UI('moeda'),'🏨':UI('hotel'),'🧚':UI('fada'),'🧙':UI('bruxa'),'🐟':UI('peixe'),'🍗':UI('banquete'),'🛏':UI('cama'),'🛋':UI('sofa'),'🐸':UI('sapo'),'☠':UI('caveira'),'😵':UI('caveira'),
    '🌐':UI('idioma'),'💾':UI('salvar'),'📥':UI('importar'),'📤':UI('compartilhar'),'🗑':UI('lixeira'),'🚪':UI('porta'),'🎉':UI('estrela'),'👍':UI('ok'),'🧑':UI('voce'),
  };
  // símbolos que viram texto simples (setas etc.) em vez de sumir
  const TXT={'⬅':'←','➡':'→','⬆':'↑','⬇':'↓','▶':'►','◀':'◄','⏭':'»','⏩':'»','↩':'↺','🔁':'↺','🔄':'↺','✏':'✎','↔':'↔','©':'©','™':'™','‼':'!!','🎵':'♪','🎶':'♪','♻':'↺'};
  // emoji de cada carta → a arte dela
  for(const c of Object.values(CARTAS)) if(c.icone && c.arte){ const k=c.icone.replace(/\uFE0F/g,''); if(!M[k]) M[k]=c.arte; }
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const chaves=Object.keys(M).sort((a,b)=>b.length-a.length).map(k=>[...k].map(ch=>esc(ch)+'\\uFE0F?').join(''));
  // qualquer outro emoji (sem arte) é tirado
  const RE=new RegExp(`(${chaves.join('|')})|(\\p{Extended_Pictographic}\\uFE0F?(?:\\u200D\\p{Extended_Pictographic}\\uFE0F?)*)`,'gu');
  const TESTE=/\p{Extended_Pictographic}/u;
  const PULA='title,option,select,textarea,input,script,style,[data-sem-ic]';
  function trocar(no){
    const t=no.nodeValue; if(!TESTE.test(t)) return;
    const p=no.parentNode; if(!p || (p.closest && p.closest(PULA))) return;
    const frag=document.createDocumentFragment(); let ult=0; RE.lastIndex=0; let m;
    while((m=RE.exec(t))){
      if(m.index>ult) frag.appendChild(document.createTextNode(t.slice(ult,m.index)));
      if(m[1]){ const img=document.createElement('img'); img.className='ic'; img.alt=''; img.src=M[m[1].replace(/\uFE0F/g,'')]; img.draggable=false; frag.appendChild(img); }
      else{ const k=m[2].replace(/\uFE0F/g,''); if(TXT[k]) frag.appendChild(document.createTextNode(TXT[k])); }
      ult=RE.lastIndex;
    }
    if(ult<t.length) frag.appendChild(document.createTextNode(t.slice(ult)));
    p.replaceChild(frag,no);
  }
  function varrer(raiz){
    if(raiz.nodeType===3){ trocar(raiz); return; }
    if(raiz.nodeType!==1 || raiz.matches(PULA)) return;
    const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT,{acceptNode:n=>TESTE.test(n.nodeValue)?1:3});
    const lista=[]; while(w.nextNode()) lista.push(w.currentNode);
    lista.forEach(trocar);
  }
  varrer(document.body);
  new MutationObserver(ms=>{ for(const m of ms){ if(m.type==='characterData') trocar(m.target); else m.addedNodes.forEach(varrer); } })
    .observe(document.body,{childList:true,subtree:true,characterData:true});
  return {M, src:e=>M[(e||'').replace(/\uFE0F/g,'')]||''};
})();
