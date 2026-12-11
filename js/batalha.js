/* =========================================================================
   GATOLAND — batalha 3x3 por turnos (automática) + deck + campanha
   O motor simula a luta inteira primeiro (lista de passos) e depois a tela
   "toca" os passos com animação. Habilidades: ver o comentário do motor logo abaixo.
   ========================================================================= */

const Batalha = (()=>{

  /* ------------------------------------------------------------ motor
     Dois tipos de habilidade:
     1) Especiais dos 16 gatos originais, ligadas pelo id (bolado, timido, ... ibuprofeno).
     2) Efeitos combináveis, ligados pelo campo `efeito` do gato em dados.js (gatos novos):
        esquiva:0.2         chance de esquivar            critico:0.25        chance de dano x2
        atordoa:0.2         chance de atordoar no golpe   duplo:0.3           chance de bater 2x
        veneno:{v,r}        dano v por r rodadas          roubo:0.3           cura % do dano causado
        espinhos:0.25       devolve % do dano recebido    blindado:2          recebe v a menos por golpe
        escudo:6            absorve v de dano no começo   provoca:true        inimigos miram nele
        emboscada:true      1º golpe com dano x2          executa:0.3         dano x2 se alvo < 30% vida
        enfraquece:{v,r}    golpe tira v de ataque        regen:2             cura v no fim de cada rodada
        imune:true          não é atordoado/hipnotizado   renasce:0.4         volta 1x com 40% da vida
        medo:{v,r}          início: inimigos -v defesa    furia:{v,r}         início: aliados +v ataque
        cura:{v,rec,time}   cura o mais ferido (ou o time todo) a cada `rec` turnos, se alguém < 70%
  */
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const ATIVAS={ gritante:'berro', romantico:'buque', ibuprofeno:'dose', olhudo:'hipnose' };

  function criarUnidade(cat, nivel, lado, idx, forca=1){
    const a0=attrsNoNivel(cat,nivel), a={};
    for(const k in a0) a[k]=Math.max(1,Math.round(a0[k]*forca));
    const e=cat.efeito||{};
    const u={ cat, e, nivel, lado, idx, max:a.vida, hp:a.vida, atk:a.atk, def:a.def, vel:a.vel,
      cd:0, usos:0, primeiroGolpe:true, ef:{}, atordoado:false, hipnose:false,
      escudo:e.escudo||0, renasceu:false };
    if(cat.id==='doido'){ u.atk+=4; u.def=Math.max(0,u.def-2); }
    return u;
  }
  const vivo=u=>u.hp>0;
  const velEf=u=>u.vel-(u.ef.lento?u.ef.lento.v:0);

  // forcaI: multiplicador dos atributos do inimigo (ajuste fino da campanha)
  function simular(timeJ, timeI, forcaI=1){
    const J=timeJ.map((g,i)=>criarUnidade(g.cat,g.nivel,'j',i));
    const I=timeI.map((g,i)=>criarUnidade(g.cat,g.nivel,'i',i,forcaI));
    const todos=[...J,...I];
    const passos=[];
    let ultimaAtiva=null;
    const foto=()=>({j:J.map(u=>u.hp), i:I.map(u=>u.hp)});
    const nomeU=u=>`<b class="${u.lado==='j'?'lado-j':'lado-i'}">${u.cat.nome}</b>`;
    const log=(txt,extra={})=>passos.push({txt,...extra,hp:foto()});
    const ref=u=>({lado:u.lado,idx:u.idx});
    const aliados=u=>(u.lado==='j'?J:I).filter(vivo);
    const inimigos=u=>(u.lado==='j'?I:J).filter(vivo);
    const acabou=()=>!J.some(vivo)||!I.some(vivo);
    const imune=u=>!!u.e.imune;

    /* tira vida respeitando escudo e "renasce". Retorna o dano que entrou. */
    function ferir(u, dano){
      if(u.escudo>0){ const abs=Math.min(u.escudo,dano); u.escudo-=abs; dano-=abs; }
      u.hp=Math.max(0,u.hp-dano);
      if(u.hp<=0 && u.e.renasce && !u.renasceu){
        u.renasceu=true; u.ef={}; u.pendRenasce=true;   // volta depois do log do golpe
      }
      return dano;
    }
    function renascer(u){
      if(!u.pendRenasce) return;
      u.pendRenasce=false; u.hp=Math.max(1,Math.round(u.max*u.e.renasce));
      log(`${nomeU(u)} se levanta de novo! <b>+${u.hp}</b>`,{alvo:ref(u),tipo:'cura',valor:u.hp});
    }

    function golpe(at, alvo, rodada, {mult=1, segundo=false}={}){
      // esquivas (o GatoZóio sempre acerta)
      if(at.cat.id!=='zoio'){
        if(alvo.cat.id==='timido' && Math.random()<.30){ log(`${nomeU(alvo)} se esconde e esquiva!`,{ator:ref(at),alvo:ref(alvo),tipo:'erro'}); return; }
        if(alvo.cat.id==='ble' && Math.random()<.20){ log(`Blé! ${nomeU(at)} erra o ataque.`,{ator:ref(at),alvo:ref(alvo),tipo:'erro'}); return; }
        if(alvo.e.esquiva && Math.random()<alvo.e.esquiva){ log(`${nomeU(alvo)} esquiva!`,{ator:ref(at),alvo:ref(alvo),tipo:'erro'}); return; }
      }
      let atk=at.atk + (at.cat.id==='bolado' && at.hp<at.max/2 ? 3 : 0)
              + (at.ef.furia?at.ef.furia.v:0) - (at.ef.fraco?at.ef.fraco.v:0);
      let def=alvo.def + (alvo.cat.id==='serio' && rodada<=2 ? 4 : 0)
              - (alvo.ef.charme?alvo.ef.charme.v:0) - (alvo.ef.medo?alvo.ef.medo.v:0);
      let extra='';
      if(at.cat.id==='bagre' && at.primeiroGolpe){ def=0; extra=' (escorregou, ignorou a defesa)'; }
      if(at.e.emboscada && at.primeiroGolpe){ mult*=2; extra=' (de surpresa!)'; }
      at.primeiroGolpe=false;
      if(at.e.executa && alvo.hp/alvo.max<at.e.executa){ mult*=2; extra=' (golpe final!)'; }
      if(at.e.critico && Math.random()<at.e.critico){ mult*=2; extra=' (crítico!)'; }
      const varia = at.cat.id==='lele' ? rnd(.4,2) : rnd(.85,1.15);
      if(at.cat.id==='lele' && varia>1.6) extra=' (surto crítico!)';
      let dano=Math.max(1,Math.round(Math.max(1,atk)*18/(10+Math.max(0,def))*varia*mult));
      if(alvo.e.blindado) dano=Math.max(1,dano-alvo.e.blindado);
      const tinhaEscudo=alvo.escudo>0;
      const entrou=ferir(alvo,dano);
      if(tinhaEscudo && entrou<dano) extra+=` (escudo segurou ${dano-entrou})`;
      if(at.cat.id==='banho') alvo.ef.lento={v:3,r:2};
      if(at.cat.id==='sorriso') alvo.ef.charme={v:2,r:2};
      if(at.e.veneno && vivo(alvo)) alvo.ef.veneno={...at.e.veneno};
      if(at.e.enfraquece && vivo(alvo)) alvo.ef.fraco={...at.e.enfraquece};
      log(`${nomeU(at)} ataca ${nomeU(alvo)}: <b>-${entrou}</b>${extra}${alvo.hp<=0?' — nocaute!':''}`,{ator:ref(at),alvo:ref(alvo),tipo:'golpe',valor:entrou});
      renascer(alvo);
      if(at.e.roubo && entrou>0 && vivo(at)){ const c=Math.max(1,Math.round(entrou*at.e.roubo)); const a=at.hp; at.hp=Math.min(at.max,at.hp+c);
        if(at.hp>a) log(`${nomeU(at)} recupera <b>+${at.hp-a}</b>`,{alvo:ref(at),tipo:'cura',valor:at.hp-a}); }
      if(alvo.e.espinhos && entrou>0 && vivo(at)){ const d=ferir(at,Math.max(1,Math.round(entrou*alvo.e.espinhos)));
        log(`${nomeU(alvo)} devolve <b>-${d}</b> em ${nomeU(at)}`,{ator:ref(alvo),alvo:ref(at),tipo:'golpe',valor:d}); renascer(at); }
      if(at.e.atordoa && vivo(alvo) && !imune(alvo) && Math.random()<at.e.atordoa){
        alvo.atordoado=true; log(`${nomeU(alvo)} fica atordoado!`,{alvo:ref(alvo),tipo:'efeito'}); }
      if(at.e.duplo && !segundo && vivo(at) && Math.random()<at.e.duplo){
        const t=alvoInimigo(at); if(t){ log(`${nomeU(at)} ataca de novo!`,{ator:ref(at),tipo:'efeito'}); golpe(at,t,rodada,{segundo:true}); }
      }
    }
    function curar(at, alvo, v, limpar){
      const antes=alvo.hp; alvo.hp=Math.min(alvo.max,alvo.hp+v);
      if(limpar){ alvo.ef={}; alvo.atordoado=false; alvo.hipnose=false; }
      log(`${nomeU(at)} cura ${nomeU(alvo)}: <b>+${alvo.hp-antes}</b>${limpar?' e tira os efeitos':''}`,{ator:ref(at),alvo:ref(alvo),tipo:'cura',valor:alvo.hp-antes});
    }
    const maisFerido=u=>aliados(u).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
    // alvo: quem tem "provoca" atrai os golpes
    const alvoInimigo=u=>{ const l=inimigos(u); const p=l.filter(x=>x.e.provoca); const pool=p.length?p:l; return pool[Math.floor(Math.random()*pool.length)]; };

    // ativas (usadas também pela cópia do GatoInteligente). Retorna true se gastou o turno.
    function usarAtiva(u, tipo, rodada){
      if(tipo==='buque'){ const a=maisFerido(u); if(!a||a.hp/a.max>=.6) return false; curar(u,a,6); return true; }
      if(tipo==='dose'){ const a=aliados(u).find(x=>Object.keys(x.ef).length)||maisFerido(u);
        if(!a||(a.hp/a.max>=.6&&!Object.keys(a.ef).length)) return false; curar(u,a,8,true); return true; }
      if(tipo==='berro'){ const t=alvoInimigo(u); if(!t) return false; golpe(u,t,rodada);
        if(vivo(t)&&!imune(t)){ t.atordoado=true; log(`${nomeU(u)} solta um BERRO! ${nomeU(t)} fica atordoado.`,{ator:ref(u),alvo:ref(t),tipo:'efeito'}); } return true; }
      if(tipo==='hipnose'){ const t=alvoInimigo(u); if(!t) return false; golpe(u,t,rodada);
        if(vivo(t)&&!imune(t)){ t.hipnose=true; log(`${nomeU(u)} hipnotiza ${nomeU(t)}!`,{ator:ref(u),alvo:ref(t),tipo:'efeito'}); } return true; }
      return false;
    }
    const RECARGA={ buque:2, dose:3, berro:3, hipnose:4 };

    log('A batalha começou!',{tipo:'inicio'});
    // efeitos de início de luta
    for(const u of todos){
      if(u.e.medo){ for(const x of inimigos(u)) x.ef.medo={...u.e.medo};
        log(`${nomeU(u)} assusta o time adversário (-${u.e.medo.v} de defesa)!`,{ator:ref(u),tipo:'efeito'}); }
      if(u.e.furia){ for(const x of aliados(u)) x.ef.furia={...u.e.furia};
        log(`${nomeU(u)} anima o time (+${u.e.furia.v} de ataque)!`,{ator:ref(u),tipo:'efeito'}); }
    }
    let rodada=0;
    while(!acabou() && rodada<CONFIG.limiteRodadas){
      rodada++;
      const ordem=todos.filter(vivo).sort((a,b)=>velEf(b)-velEf(a)||Math.random()-.5);
      for(const u of ordem){
        if(!vivo(u)||acabou()) continue;
        if(u.cd>0) u.cd--;
        if(u.atordoado){ u.atordoado=false; log(`${nomeU(u)} está atordoado e perde a vez.`,{ator:ref(u),tipo:'efeito'}); continue; }
        if(u.hipnose){
          u.hipnose=false;
          const outros=aliados(u).filter(x=>x!==u);
          if(outros.length){ const t=outros[Math.floor(Math.random()*outros.length)];
            log(`${nomeU(u)} está hipnotizado e ataca o próprio time!`,{ator:ref(u),tipo:'efeito'}); golpe(u,t,rodada); }
          else log(`${nomeU(u)} está hipnotizado e fica parado.`,{ator:ref(u),tipo:'efeito'});
          continue;
        }
        const id=u.cat.id;
        if(id==='soneca' && u.hp<u.max*.4 && u.usos<3){ u.usos++; curar(u,u,5); passos[passos.length-1].txt=`${nomeU(u)} tira um cochilo: <b>+${passos[passos.length-1].valor}</b>`; continue; }
        if(ATIVAS[id] && u.cd===0 && usarAtiva(u,ATIVAS[id],rodada)){ u.cd=RECARGA[ATIVAS[id]]; ultimaAtiva=ATIVAS[id]; continue; }
        if(id==='inteligente' && u.cd===0 && ultimaAtiva){
          const n=passos.length;
          if(usarAtiva(u,ultimaAtiva,rodada)){ passos[n].txt='🧠 Tática! '+passos[n].txt; u.cd=3; continue; }
        }
        if(u.e.cura && u.cd===0){
          const c=u.e.cura;
          if(c.time && aliados(u).some(a=>a.hp/a.max<.7)){ for(const a of aliados(u)) if(a.hp<a.max) curar(u,a,c.v); u.cd=c.rec; continue; }
          if(!c.time){ const a=maisFerido(u); if(a && a.hp/a.max<.7){ curar(u,a,c.v); u.cd=c.rec; continue; } }
        }
        const t=alvoInimigo(u); if(t) golpe(u,t,rodada);
      }
      // fim da rodada: veneno, regeneração, duração dos efeitos
      for(const u of todos){
        if(!vivo(u)) continue;
        if(u.ef.veneno){ const d=ferir(u,u.ef.veneno.v); log(`${nomeU(u)} sente o veneno: <b>-${d}</b>${u.hp<=0?' — nocaute!':''}`,{alvo:ref(u),tipo:'golpe',valor:d}); renascer(u); }
        if(vivo(u) && u.e.regen && u.hp<u.max){ const a=u.hp; u.hp=Math.min(u.max,u.hp+u.e.regen); log(`${nomeU(u)} ronrona: <b>+${u.hp-a}</b>`,{alvo:ref(u),tipo:'cura',valor:u.hp-a}); }
      }
      for(const u of todos){ for(const k of Object.keys(u.ef)){ if(--u.ef[k].r<=0) delete u.ef[k]; } }
    }
    let venceu;
    if(!I.some(vivo)) venceu=true;
    else if(!J.some(vivo)) venceu=false;
    else{
      const pct=l=>l.reduce((a,u)=>a+u.hp/u.max,0);
      venceu=pct(J)>=pct(I);
      log(`Tempo esgotado! Vence quem tem mais vida: ${venceu?'seu time':'o adversário'}.`,{tipo:'efeito'});
    }
    log(venceu?'🏆 Vitória!':'💀 Derrota…',{tipo:'fim'});
    return { passos, venceu, J, I };
  }

  /* ------------------------------------------------------------ deck */
  function meusGatos(){
    return CATS.filter(c=>state.colecao[c.id]).sort((a,b)=>
      ORDEM_RARIDADE.indexOf(b.raridade)-ORDEM_RARIDADE.indexOf(a.raridade) || nivelDoGato(b.id)-nivelDoGato(a.id));
  }
  function poder(c){ const a=attrsNoNivel(c,nivelDoGato(c.id)); return a.atk*2+a.def*1.5+a.vel+a.vida*.6; }
  function autoDeck(){
    state.deck=meusGatos().sort((a,b)=>poder(b)-poder(a)).slice(0,CONFIG.tamanhoDeck).map(c=>c.id);
    salvar();
  }
  function deckValido(){
    state.deck=state.deck.filter(id=>state.colecao[id]);
    if(!state.deck.length && Object.keys(state.colecao).length) autoDeck();
    return state.deck;
  }

  /* ------------------------------------------------------------ tela da aba */
  function render(){
    const el=document.getElementById('batalha-conteudo'); if(!el) return;
    const meus=meusGatos();
    if(!meus.length){
      el.innerHTML=`<div class="bloco"><p class="vazio">Você ainda não tem gatos.<br>Gire a roleta pra montar seu time!</p></div>`;
      return;
    }
    const deck=deckValido();
    const slots=[...Array(CONFIG.tamanhoDeck)].map((_,i)=>{
      const c=deck[i]&&gatoPorId(deck[i]);
      return c ? `<button class="slot" data-tirar="${c.id}" aria-label="Tirar ${c.nome} do time">${molduraHTML(c,false)}<span>${c.nome}<small>Nv${nivelDoGato(c.id)}</small></span></button>`
               : `<div class="slot vazio-slot"><div class="moldura"></div><span>vazio</span></div>`;
    }).join('');
    const lista=meus.map(c=>`<button class="mini ${deck.includes(c.id)?'no-deck':''}" data-por="${c.id}" aria-pressed="${deck.includes(c.id)}" aria-label="${c.nome}, nível ${nivelDoGato(c.id)}">
        ${molduraHTML(c,false)}<small>Nv${nivelDoGato(c.id)}</small></button>`).join('');
    const fases=CAMPANHA.map((f,i)=>{
      const venc=i<state.campanha.fase, prox=i===state.campanha.fase, trav=i>state.campanha.fase;
      const premio = venc ? premioTexto(PREMIO_REPETIR) : premioTexto(f.premio);
      return `<li class="fase ${venc?'vencida':''} ${prox?'proxima':''} ${trav?'travada':''}">
        <div class="fase-cab"><b>${i+1}. ${f.nome}${f.chefe?' 👑':''}</b><small>inimigos nível ${f.nivel} · ${premio}</small></div>
        <div class="fase-inim">${f.inimigos.map(id=>molduraHTML(gatoPorId(id),trav)).join('')}</div>
        <button class="btn-mini btn-lutar" data-fase="${i}" ${trav?'disabled':''}>${trav?'🔒':venc?'Repetir':'Lutar!'}</button>
      </li>`;
    }).join('');
    el.innerHTML=`
      <div class="bloco">
        <div class="bloco-cab"><h3>Seu time</h3><button class="btn-mini" id="btn-auto">Auto</button></div>
        <div class="slots">${slots}</div>
        <p class="dica">Toque num gato abaixo pra pôr ou tirar do time (até ${CONFIG.tamanhoDeck}).</p>
        <div class="minis">${lista}</div>
      </div>
      <div class="bloco">
        <div class="bloco-cab"><h3>Campanha</h3><small>${Math.min(state.campanha.fase,CAMPANHA.length)}/${CAMPANHA.length}</small></div>
        <ul class="fases">${fases}</ul>
      </div>`;
    el.querySelector('#btn-auto').addEventListener('click',()=>{ autoDeck(); Som.clique(); render(); });
    el.querySelectorAll('[data-tirar]').forEach(b=>b.addEventListener('click',()=>{
      state.deck=state.deck.filter(id=>id!==b.dataset.tirar); salvar(); Som.clique(); render(); }));
    el.querySelectorAll('[data-por]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.por;
      if(state.deck.includes(id)) state.deck=state.deck.filter(x=>x!==id);
      else if(state.deck.length<CONFIG.tamanhoDeck) state.deck.push(id);
      else { toast('Time cheio! Tire um gato antes.'); return; }
      salvar(); Som.clique(); render(); }));
    el.querySelectorAll('[data-fase]').forEach(b=>b.addEventListener('click',()=>lutar(+b.dataset.fase)));
  }

  /* ------------------------------------------------------------ arena (tocar a luta) */
  let tocando=null;
  function lutar(iFase){
    const deck=deckValido(); if(!deck.length) return;
    Som.destravar();
    const f=CAMPANHA[iFase];
    const timeJ=deck.map(id=>({cat:gatoPorId(id), nivel:nivelDoGato(id)}));
    const timeI=f.inimigos.map(id=>({cat:gatoPorId(id), nivel:f.nivel}));
    const res=simular(timeJ,timeI,f.forca||1);

    const arena=document.getElementById('arena');
    const linha=(time,lado,us)=>time.map((g,i)=>`<div class="lutador" data-l="${lado}${i}">
        ${molduraHTML(g.cat,false)}<span class="l-nome">${g.cat.nome}<small> Nv${g.nivel}</small></span>
        <div class="barra vida"><div class="barra-preench"></div></div><span class="l-hp">${us[i].max}/${us[i].max}</span></div>`).join('');
    document.getElementById('arena-corpo').innerHTML=`
      <div class="arena-titulo">${f.nome}${f.chefe?' 👑':''}</div>
      <div class="time time-i">${linha(timeI,'i',res.I)}</div>
      <div class="arena-vs">VS</div>
      <div class="time time-j">${linha(timeJ,'j',res.J)}</div>
      <ol class="arena-log" aria-live="polite"></ol>
      <div class="arena-fim oculto"></div>
      <div class="arena-acoes"><button class="btn-mini" id="arena-vel">Velocidade: 1x</button><button class="btn-mini" id="arena-pular">Pular ⏭</button></div>`;
    abrirModal(arena);

    const maxes={j:res.J.map(u=>u.max), i:res.I.map(u=>u.max)};
    const logEl=arena.querySelector('.arena-log');
    let k=0, vel=1, fim=false;
    const atualizarHP=hp=>{
      for(const lado of ['j','i']) hp[lado].forEach((v,i)=>{
        const el=arena.querySelector(`[data-l="${lado}${i}"]`);
        el.querySelector('.barra-preench').style.width=(v/maxes[lado][i]*100)+'%';
        el.querySelector('.l-hp').textContent=`${v}/${maxes[lado][i]}`;
        el.classList.toggle('caido',v<=0);
      });
    };
    const flutuar=(el,txt,cls)=>{ const s=document.createElement('span'); s.className='flutua '+cls; s.textContent=txt; el.appendChild(s); setTimeout(()=>s.remove(),900); };
    function passo(){
      if(fim) return;
      const p=res.passos[k++];
      if(!p){ terminar(); return; }
      const li=document.createElement('li'); li.innerHTML=p.txt; logEl.prepend(li);
      while(logEl.children.length>5) logEl.lastChild.remove();
      atualizarHP(p.hp);
      const elA=p.ator&&arena.querySelector(`[data-l="${p.ator.lado}${p.ator.idx}"]`);
      const elT=p.alvo&&arena.querySelector(`[data-l="${p.alvo.lado}${p.alvo.idx}"]`);
      if(elA){ elA.classList.remove('age'); void elA.offsetWidth; elA.classList.add('age'); }
      if(p.tipo==='golpe'&&elT){ elT.classList.remove('leva'); void elT.offsetWidth; elT.classList.add('leva'); flutuar(elT,'-'+p.valor,'dano'); Som.golpe(); vibrar(15); }
      if(p.tipo==='cura'&&elT){ flutuar(elT,'+'+p.valor,'cura'); Som.cura(); }
      if(p.tipo==='erro'&&elT){ flutuar(elT,'errou!','erro'); }
      tocando=setTimeout(passo, p.tipo==='inicio'?600:Math.round(850/vel));
    }
    function terminar(){
      if(fim) return; fim=true; clearTimeout(tocando);
      const ultimo=res.passos[res.passos.length-1]; atualizarHP(ultimo.hp);
      // prêmios
      state.stats.batalhas++;
      let premio=null, primeira=false;
      if(res.venceu){
        state.stats.vitorias++;
        primeira = iFase===state.campanha.fase;
        premio = primeira ? f.premio : PREMIO_REPETIR;
        if(primeira) state.campanha.fase++;
        darPremio(premio);
      }
      salvar();
      evento('batalha'); if(res.venceu) evento('vitoria');
      res.venceu ? (Som.vitoria(), vibrar([40,40,80]), primeira&&confete(f.chefe?'lendario':'epico')) : (Som.derrota(), vibrar(120));
      const box=arena.querySelector('.arena-fim');
      box.className='arena-fim '+(res.venceu?'ganhou':'perdeu');
      box.innerHTML = res.venceu
        ? `<h3>Vitória!</h3><p>${primeira?'Fase concluída! ':''}Prêmio: <b>${premioTexto(premio)}</b></p>${primeira&&iFase+1<CAMPANHA.length?`<p>Próxima fase liberada: <b>${CAMPANHA[iFase+1].nome}</b></p>`:''}${primeira&&iFase+1===CAMPANHA.length?'<p>Você zerou a campanha! 👑</p>':''}`
        : `<h3>Derrota…</h3><p>Dica: gatos repetidos sobem de nível e ficam mais fortes. Troque o time ou tente de novo!</p>`;
      box.innerHTML+=`<button class="btn-mini" id="arena-sair" data-foco>Voltar</button>`;
      box.querySelector('#arena-sair').addEventListener('click',()=>fecharModal(arena));
      box.querySelector('#arena-sair').focus();
      arena.querySelector('.arena-acoes').classList.add('oculto');
      renderHUD(); render();
    }
    arena.querySelector('#arena-vel').addEventListener('click',e=>{ vel=vel===1?2:vel===2?4:1; e.target.textContent=`Velocidade: ${vel}x`; });
    arena.querySelector('#arena-pular').addEventListener('click',()=>{
      // mostra o log inteiro de uma vez e encerra
      clearTimeout(tocando);
      logEl.innerHTML=res.passos.slice(-5).reverse().map(p=>`<li>${p.txt}</li>`).join('');
      terminar();
    });
    tocando=setTimeout(passo,400);
  }
  // fechar a arena no meio da luta conta a luta como encerrada (sem prêmio perdido: pula pro fim)
  document.getElementById('arena').querySelectorAll('[data-fechar-arena]').forEach(el=>el.addEventListener('click',()=>{
    const pular=document.getElementById('arena-pular'); if(pular&&!pular.closest('.oculto')) pular.click();
    fecharModal(document.getElementById('arena'));
  }));

  return { render, simular, autoDeck };
})();
