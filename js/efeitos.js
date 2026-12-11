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

/* ---- Música de fundo: trilha medieval gerada na hora ----
   Ré dórico, ~76 bpm. Bordão (ré + lá), alaúde dedilhando os acordes, flauta com frases que
   se repetem (A A B A) e um tamborzinho. Agendamento com folga (lookahead) pra não engasgar. */
const Musica = (()=>{
  const BPM=76, TEMPO=60/BPM/2;                 // colcheia
  const D=146.83;                               // ré3
  const ESCALA=[0,2,3,5,7,9,10,12,14,15,17,19]; // ré dórico em semitons
  const hz=s=>D*Math.pow(2,s/12);
  // progressão (graus da escala como acorde de 3 notas), 1 acorde por compasso de 8 colcheias
  const PROG=[[0,7,12],[-2,5,10],[0,7,12],[7,12,19], [0,7,12],[3,10,15],[-2,5,10],[0,7,12]];
  let tocando=false, prox=0, passo=0, timer=null, frases=null;
  function gerarFrase(){ // 16 colcheias de melodia (null = pausa)
    const f=[]; let g=4+Math.floor(Math.random()*3);
    for(let i=0;i<16;i++){
      if(Math.random()<.28 && i%4!==0){ f.push(null); continue; }
      g=Math.max(2,Math.min(11,g+[-2,-1,-1,0,1,1,2][Math.floor(Math.random()*7)]));
      f.push(g);
    }
    f[15]=null; f[14]=f[14]??4; return f;
  }
  function tambor(t,forte){
    const c=Audio.ctx; const len=.12, buf=c.createBuffer(1,c.sampleRate*len,c.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
    const src=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain();
    src.buffer=buf; f.type='lowpass'; f.frequency.value=forte?420:900; g.gain.value=forte?.35:.12;
    src.connect(f).connect(g).connect(Audio.mus); src.start(t);
    tocarNota(Audio.mus, forte?82:110, .18, {tipo:'sine', vol:forte?.25:.08, t0:t, desliza:.6});
  }
  function agendar(){
    const c=Audio.ctx; if(!c) return;
    while(prox < c.currentTime+.4){
      const t=prox, compasso=Math.floor(passo/8)%PROG.length, i=passo%8, acorde=PROG[compasso];
      if(passo%64===0){ const a=gerarFrase(), b=gerarFrase(); frases=[a,a,b,a]; }
      // bordão a cada 2 compassos
      if(passo%16===0){ tocarNota(Audio.mus,D/2,TEMPO*16,{tipo:'sine',vol:.09,t0:t,ataque:.6});
                        tocarNota(Audio.mus,D/2*1.5,TEMPO*16,{tipo:'sine',vol:.05,t0:t,ataque:.8}); }
      // alaúde: arpejo do acorde (pluck = triângulo + decaimento curto, levemente desafinado)
      const nota=acorde[[0,1,2,1,0,1,2,1][i]];
      tocarNota(Audio.mus,hz(nota),.55,{tipo:'triangle',vol:.10,t0:t,ataque:.004});
      tocarNota(Audio.mus,hz(nota)*1.003,.4,{tipo:'sine',vol:.04,t0:t,ataque:.004});
      // flauta (quadrado suave com ataque lento) só na 2ª metade do ciclo
      const fr=frases && frases[Math.floor(passo/16)%4];
      if(fr && Math.floor(passo/32)%2===1){ const g=fr[passo%16];
        if(g!=null) tocarNota(Audio.mus,hz(ESCALA[g])*2,TEMPO*1.8,{tipo:'sine',vol:.07,t0:t,ataque:.06}); }
      // tambor: forte no 1, fraco no 4 e 6
      if(i===0) tambor(t,true); else if(i===4||i===6) tambor(t,false);
      prox+=TEMPO; passo++;
    }
  }
  return {
    talvezTocar(){
      if(tocando || !state.opcoes.musica) return;
      const c=Audio.iniciar(); if(!c) return;
      tocando=true; prox=c.currentTime+.1; passo=0;
      timer=setInterval(agendar,100); agendar();
    },
    parar(){ tocando=false; clearInterval(timer); },
    get tocando(){ return tocando; },
  };
})();
// pausa a música com o app em segundo plano
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) Musica.parar(); else if(state.opcoes.musica && Audio.ctx) Musica.talvezTocar();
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
