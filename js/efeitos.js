/* =========================================================================
   GATOLAND — efeitos: som (sintetizado, sem arquivos), vibração, confete, avisos
   ========================================================================= */

const Som = (()=>{
  let ctx=null;
  function ac(){
    if(!state.opcoes.som) return null;
    if(!ctx){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } }
    if(ctx.state==='suspended') ctx.resume();
    return ctx;
  }
  function nota(freq, dur, {tipo='sine', vol=.18, atraso=0, desliza=0}={}){
    const c=ac(); if(!c) return;
    const t=c.currentTime+atraso;
    const o=c.createOscillator(), g=c.createGain();
    o.type=tipo; o.frequency.setValueAtTime(freq,t);
    if(desliza) o.frequency.exponentialRampToValueAtTime(freq*desliza,t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+0.02);
  }
  return {
    destravar(){ ac(); },                         // chamar num toque (iOS exige)
    tick(){ nota(1400,.03,{tipo:'square',vol:.04}); },
    clique(){ nota(660,.05,{tipo:'triangle',vol:.08}); },
    ganho(rar){
      const esc={comum:[523,659],raro:[523,659,784],epico:[523,659,784,1047],lendario:[523,659,784,1047,1319,1568]}[rar]||[523,659];
      esc.forEach((f,i)=>nota(f,.28,{tipo:'triangle',vol:.14,atraso:i*.09}));
      if(rar==='lendario') esc.forEach((f,i)=>nota(f*2,.5,{tipo:'sine',vol:.06,atraso:.5+i*.06}));
    },
    moeda(){ nota(988,.08,{tipo:'square',vol:.06}); nota(1319,.18,{tipo:'square',vol:.06,atraso:.08}); },
    golpe(){ nota(180,.12,{tipo:'sawtooth',vol:.10,desliza:.5}); },
    cura(){ nota(660,.2,{tipo:'sine',vol:.10,desliza:1.5}); },
    vitoria(){ [523,659,784,1047].forEach((f,i)=>nota(f,.3,{tipo:'triangle',vol:.14,atraso:i*.12})); },
    derrota(){ [392,330,262].forEach((f,i)=>nota(f,.35,{tipo:'triangle',vol:.12,atraso:i*.16})); },
  };
})();

function vibrar(p){ if(state.opcoes.vibrar && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} }

/* ---- avisos (toasts) ---- */
function toast(html, tipo=''){
  let box=document.getElementById('toasts');
  if(!box){ box=document.createElement('div'); box.id='toasts'; box.className='toasts'; box.setAttribute('aria-live','polite'); document.body.appendChild(box); }
  const t=document.createElement('div'); t.className='toast '+tipo; t.innerHTML=html;
  box.appendChild(t);
  setTimeout(()=>t.classList.add('sai'),3200);
  setTimeout(()=>t.remove(),3700);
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
