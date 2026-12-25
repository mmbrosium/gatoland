/* =========================================================================
   GATOLAND — aba Batalha: Campanha · Time · Cartas · Loja, e a arena de cartas
   As regras ficam no Motor (cartas.js). Aqui só tela: escolher, mirar e animar.
   ========================================================================= */

const Batalha = (()=>{
  let subAba='campanha';
  const $b=sel=>document.querySelector(sel);

  /* ------------------------------------------------------------ time */
  function meusGatos(){
    return CATS.filter(c=>state.colecao[c.id]).sort((a,b)=>
      ORDEM_RARIDADE.indexOf(b.raridade)-ORDEM_RARIDADE.indexOf(a.raridade) || nivelDoGato(b.id)-nivelDoGato(a.id));
  }
  function poder(c){ const a=attrsNoNivel(c,nivelDoGato(c.id)); return a.atk*2+a.def*1.5+a.vel+a.vida*.6; }
  function autoDeck(){ state.deck=meusGatos().sort((a,b)=>poder(b)-poder(a)).slice(0,CONFIG.tamanhoDeck).map(c=>c.id); salvar(); }
  function deckValido(){
    state.deck=state.deck.filter(id=>state.colecao[id]).slice(0,CONFIG.tamanhoDeck);
    if(!state.deck.length && Object.keys(state.colecao).length) autoDeck();
    return state.deck;
  }
  const nivelMedio=()=>{ const d=deckValido(); return Math.max(1,Math.round(d.reduce((a,id)=>a+nivelDoGato(id),0)/Math.max(1,d.length))); };

  /* ------------------------------------------------------------ baralho */
  const naBaralho=id=>state.baralho.filter(x=>x===id).length;
  const naExilio=id=>state.exiladas.filter(x=>x===id).length;
  const maxExil=id=>Math.min(CARTAS[id].exilio==='permanente'?EXILADAS_MAX:COPIAS_MAX, state.cartas[id]||0);
  const usa=(c,u)=>c&&c.naoGasta ? Motor.vivo(u) : Motor.podeAgir(B,u);
  /* carta nova: entra sozinha onde couber (baralho se faltar carta; exiladas se tiver vaga) */
  function encaixar(id){
    if(ehExilada(id)){ if(state.exiladas.length<EXILADAS_MAX && naExilio(id)<maxExil(id)) state.exiladas.push(id); }
    else if(state.baralho.length<BARALHO_TAM && naBaralho(id)<Math.min(COPIAS_MAX,state.cartas[id]||0)) state.baralho.push(id);
  }
  /* limpa o que não dá mais (carta queimada, save antigo) */
  function arrumarBaralhos(){
    state.exiladas=(state.exiladas||[]).filter(ehExilada);
    const vistas={}; state.exiladas=state.exiladas.filter(id=>(vistas[id]=(vistas[id]||0)+1)<=maxExil(id)).slice(0,EXILADAS_MAX);
    state.baralho=state.baralho.filter(id=>CARTAS[id]&&!ehExilada(id));
  }
  function autoBaralho(){
    // as melhores cartas que você tem (até 3 de cada), com pelo menos uma ração e uma cura
    const cl=state.avatar.classe, val=id=>eficacia(cl,id)*(1+ORDEM_RARIDADE.indexOf(CARTAS[id].rar));
    const ordem=Object.keys(CARTAS).filter(id=>state.cartas[id]&&!ehExilada(id)&&eficacia(cl,id)>=.5).sort((a,b)=>val(b)-val(a));
    const b=[];
    ['racao','lambida'].forEach(id=>{ if(state.cartas[id]) b.push(id); });
    for(const id of ordem) while(b.length<BARALHO_TAM && b.filter(x=>x===id).length<Math.min(COPIAS_MAX,state.cartas[id]||0)) b.push(id);
    state.baralho=b.slice(0,BARALHO_TAM); salvar();
  }
  function cartaHTML(id,{qtd,custoOk=true,attrs='',efic}={}){
    const c=CARTAS[id];
    if(efic==null) efic=c.classe&&state.avatar.classe ? eficacia(state.avatar.classe,id) : 1;
    const lv=state.melhorias[id]||0;
    return `<div ${attrs} class="carta-jogo c-${c.rar} t-${c.tipo} ${custoOk?'':'cara'}" data-carta="${id}" aria-label="${c.nome}, custa ${c.custo}">
      <span class="cj-custo">${c.custo}</span>
      <span class="cj-janela">${c.arte?`<img class="cj-arte" src="${c.arte}" alt="" loading="lazy" />`:`<span class="cj-emoji">${c.icone}</span>`}${c.tipo==='equip'?'<span class="cj-tipo">equip.</span>':''}</span>
      <b class="cj-nome${c.nome.length+(lv?2:0)>13?' longo':''}">${c.nome}${lv?`<span class="cj-mais">${'+'.repeat(lv)}</span>`:''}</b>
      <small class="cj-desc">${c.desc}${lv?` <b class="cj-forte">(+${lv*25}%)</b>`:''}</small>
      ${qtd!=null?`<span class="cj-qtd">x${qtd}</span>`:''}
      ${c.classe?`<span class="cj-classe" style="--cc:${CLASSES[c.classe].cor}" title="Carta de ${CLASSES[c.classe].nome}">${CLASSES[c.classe].icone}</span>`:''}
      ${efic<1?`<span class="cj-efic" title="Fora da sua classe: funciona com ${Math.round(efic*100)}%">${Math.round(efic*100)}%</span>`:''}
      ${c.exilio?`<span class="cj-exilio ${c.exilio}">${c.exilio==='permanente'?'🔥 queima':'🌀 exilada'}</span>`:''}
    </div>`;
  }

  /* ------------------------------------------------------------ tela da aba */
  function render(){
    const el=$b('#batalha-conteudo'); if(!el) return;
    if(!meusGatos().length){
      el.innerHTML=`<div class="bloco"><p class="vazio">Você ainda não tem gatos.<br>Gire a roleta pra montar seu time!</p>${tutorialCard()}</div>`;
      ligarTutorial(el);
      return;
    }
    deckValido(); arrumarBaralhos();
    const nB=state.baralho.length;
    if(subAba==='loja') subAba='campanha';
    const abas=[['campanha','🗺️ Mapa'],['voce',`👤 Você${state.avatar.classe?'':' ⚠️'}`],['time','🐱 Time'],['cartas',`🃏 Cartas${nB!==BARALHO_TAM?' ⚠️':''}`]];
    el.innerHTML=`<nav class="sub-abas" role="tablist">${abas.map(([id,t])=>`<button class="sub-aba ${subAba===id?'ativa':''}" data-sub="${id}" role="tab" aria-selected="${subAba===id}">${t}</button>`).join('')}</nav>
      <div id="sub-conteudo"></div>`;
    el.querySelectorAll('[data-sub]').forEach(b=>b.addEventListener('click',()=>{ subAba=b.dataset.sub; Som.clique(); render(); }));
    ({campanha:renderMapa, voce:renderVoce, time:renderTime, cartas:renderCartas, loja:renderLoja})[subAba]($b('#sub-conteudo'));
  }

  function renderTime(box){
    const meus=meusGatos();
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>Seu time</h3><button class="btn-mini" id="btn-auto">Auto</button></div>
        <div class="slots" id="time-campo"></div>
        <div class="reservas-tit">Reservas <small>entram quando alguém cai (ou troque por 1 ⚡)</small></div>
        <div class="slots slots-res" id="time-res"></div>
        <p class="dica" id="time-dica"></p>
        <div class="minis">${meus.map(c=>`<button class="mini" data-por="${c.id}" aria-label="${c.nome}, nível ${nivelDoGato(c.id)}">
          ${molduraHTML(c,false,true)}<small>Nv${nivelDoGato(c.id)}</small></button>`).join('')}</div>
      </div>`;
    const slot=i=>{ const c=state.deck[i]&&gatoPorId(state.deck[i]);
      return c ? `<button class="slot" data-tirar="${c.id}" aria-label="Tirar ${c.nome} do time">${molduraHTML(c,false,true)}<span>${c.nome}<small>Nv${nivelDoGato(c.id)}</small></span></button>`
               : `<div class="slot vazio-slot"><div class="moldura"></div><span>vazio</span></div>`; };
    // tocar num gato só redesenha os 5 lugares e marca a grade (antes redesenhava a aba inteira)
    const atualizar=()=>{
      box.querySelector('#time-campo').innerHTML=[0,1,2].map(slot).join('');
      box.querySelector('#time-res').innerHTML=[3,4].map(slot).join('');
      box.querySelector('#time-dica').textContent=`Toque num gato abaixo pra pôr ou tirar do time (${state.deck.length}/${CONFIG.tamanhoDeck}). Os 3 primeiros começam em campo.`;
      box.querySelectorAll('[data-por]').forEach(b=>{ const no=state.deck.includes(b.dataset.por); b.classList.toggle('no-deck',no); b.setAttribute('aria-pressed',no); });
    };
    const mexeu=()=>{ salvar(); Som.clique(); atualizar(); };
    box.querySelector('#btn-auto').addEventListener('click',()=>{ autoDeck(); mexeu(); });
    box.addEventListener('click',e=>{
      const t=e.target.closest('[data-tirar]');
      if(t){ state.deck=state.deck.filter(id=>id!==t.dataset.tirar); mexeu(); return; }
      const b=e.target.closest('[data-por]'); if(!b) return;
      const id=b.dataset.por;
      if(state.deck.includes(id)) state.deck=state.deck.filter(x=>x!==id);
      else if(state.deck.length<CONFIG.tamanhoDeck) state.deck.push(id);
      else { toast('Time cheio! Tire um gato antes.'); return; }
      mexeu();
    });
    atualizar();
  }
  function renderCartas(box){
    const ids=Object.keys(CARTAS).filter(id=>state.cartas[id]&&!ehExilada(id));
    const exs=Object.keys(CARTAS).filter(id=>state.cartas[id]&&ehExilada(id));
    const n=state.baralho.length, ne=state.exiladas.length;
    box.innerHTML=`${slotsHTML()}<div class="bloco bloco-estelar"><button class="estelar-abre" id="estelar-abre"><span class="estelar-ico">🌟</span><span><b>Gato Estelar</b><small>Quer ajuda pra montar um baralho?</small></span></button><div id="estelar-area"></div></div><div class="bloco">
        <div class="bloco-cab"><h3>Baralho <span class="${n===BARALHO_TAM?'ok':'falta'}">${n}/${BARALHO_TAM}</span></h3><button class="btn-mini" id="btn-auto-b">Auto</button></div>
        <p class="dica">${n===BARALHO_TAM?'Pronto pra lutar! Use − e + pra trocar cartas (até 3 iguais).':n<BARALHO_TAM?`Faltam ${BARALHO_TAM-n} cartas pra completar.`:`Tire ${n-BARALHO_TAM} cartas.`}</p>
        <div class="lista-cartas">${ids.map(id=>{ const q=naBaralho(id), max=Math.min(COPIAS_MAX,state.cartas[id]);
          return `<div class="linha-carta">${cartaHTML(id,{qtd:state.cartas[id]})}
            <div class="lc-ctrl"><button class="btn-mini" data-menos="${id}" ${q?'':'disabled'} aria-label="Tirar ${CARTAS[id].nome}">−</button>
            <b>${q}</b><button class="btn-mini" data-mais="${id}" ${q<max&&n<BARALHO_TAM?'':'disabled'} aria-label="Pôr ${CARTAS[id].nome}">+</button></div></div>`; }).join('')}</div>
        <p class="dica">Ganhe cartas vencendo fases, no baú das missões e na loja. A 🐾 Patinha não é carta e é grátis: todo gato pode usar uma vez por turno.</p>
      </div>
      <div class="bloco bloco-exil">
        <div class="bloco-cab"><h3>🌀 Exiladas <span class="${ne?'ok':''}">${ne}/${EXILADAS_MAX}</span></h3></div>
        <p class="dica">Cartas fortes que vão além das ${BARALHO_TAM}: embaralham junto, mas <b>usou uma vez, saem da luta</b>. Se não usar no turno, vão pro cemitério como qualquer carta.
          <br>🌀 <b>exilada</b>: volta na próxima luta. 🔥 <b>queima</b>: some da sua coleção depois de usada (só na loja).</p>
        ${exs.length?`<div class="lista-cartas">${exs.map(id=>{ const q=naExilio(id), max=maxExil(id);
          return `<div class="linha-carta">${cartaHTML(id,{qtd:state.cartas[id]})}
            <div class="lc-ctrl"><button class="btn-mini" data-emenos="${id}" ${q?'':'disabled'} aria-label="Tirar ${CARTAS[id].nome}">−</button>
            <b>${q}</b><button class="btn-mini" data-emais="${id}" ${q<max&&ne<EXILADAS_MAX?'':'disabled'} aria-label="Pôr ${CARTAS[id].nome}">+</button></div></div>`; }).join('')}</div>`
          :'<p class="vazio">Você ainda não tem exiladas. Elas caem das fases e do baú, e as que queimam ficam na loja.</p>'}
      </div>`;
    box.querySelectorAll('[data-emenos]').forEach(b=>b.addEventListener('click',()=>{ const i=state.exiladas.lastIndexOf(b.dataset.emenos); if(i>=0) state.exiladas.splice(i,1); salvar(); Som.clique(); render(); }));
    box.querySelectorAll('[data-emais]').forEach(b=>b.addEventListener('click',()=>{ state.exiladas.push(b.dataset.emais); salvar(); Som.carta(); render(); }));
    ligarSlots(box);
    box.querySelector('#estelar-abre').addEventListener('click',()=>{ const a=box.querySelector('#estelar-area'); if(a.innerHTML){ a.innerHTML=''; return; } Som.clique(); abrirEstelar(box); });
    box.querySelector('#btn-auto-b').addEventListener('click',()=>{ autoBaralho(); Som.clique(); render(); });
    box.querySelectorAll('[data-menos]').forEach(b=>b.addEventListener('click',()=>{ const i=state.baralho.lastIndexOf(b.dataset.menos); if(i>=0) state.baralho.splice(i,1); salvar(); Som.clique(); render(); }));
    box.querySelectorAll('[data-mais]').forEach(b=>b.addEventListener('click',()=>{ state.baralho.push(b.dataset.mais); salvar(); Som.carta(); render(); }));
  }

  const precoDe=id=>CARTAS[id].exilio==='permanente'?PRECO_PERMANENTE:PRECO_CARTA[CARTAS[id].rar];
  function itemLoja(id){ const pr=precoDe(id);
    return `<div class="linha-carta">${cartaHTML(id,{qtd:state.cartas[id]||0})}
      <button class="btn-mini btn-comprar" data-comprar="${id}" ${state.racao<pr?'disabled':''}>${pr} 🍖</button></div>`; }
  /* ------------------------------------------------------------ avatar (você, o dono dos gatos) */
  /* retrato do avatar (camadas em js/avatar.js); sem avatar (tutorial) fica o busto genérico */
  function rostoHTML(usar){ return `<img class="av-img" ${usar?'data-av-meu':''} src="${usar?Avatar.url(state.avatar.visual,state.avatar.classe):'img/ui/voce.png'}" alt="" />`; }
  // arte de alguma peça terminou de carregar: redesenha os retratos já na tela
  window.addEventListener('avatar-arte',()=>document.querySelectorAll('img[data-av-meu]').forEach(i=>i.src=Avatar.url(state.avatar.visual,state.avatar.classe)));
  function criadorHTML(){
    const v=Avatar.normal(state.avatar.visual), O=Avatar.OPCOES, R=Avatar.ROTULO;
    const seta=k=>{ const l=O[k], i=l.findIndex(o=>o[0]===v[k]);
      return `<div class="avc-linha"><span class="avc-rot">${R[k]}</span><button class="avc-seta" data-av="${k}" data-d="-1" aria-label="${R[k]} anterior">◀</button><b class="avc-val">${l[i][1]}</b><button class="avc-seta" data-av="${k}" data-d="1" aria-label="${R[k]} próximo">▶</button></div>`; };
    const cores=(k,i)=>`<div class="avc-linha"><span class="avc-rot">${R[k]}</span><div class="avc-cores">${O[k].map(o=>`<button class="avc-cor ${v[k]===o[0]?'ativo':''}" data-av="${k}" data-v="${o[0]}" style="--c:${i?o[2][0]:o[2]}" title="${o[1]}" aria-label="${o[1]}"></button>`).join('')}</div></div>`;
    return `<div class="avc">
      <div class="avc-gen">${O.genero.map(o=>`<button class="btn-mini ${v.genero===o[0]?'ativo':''}" data-av="genero" data-v="${o[0]}">${o[1]}</button>`).join('')}<button class="btn-mini" id="av-sorte" title="Sortear um visual">Sortear</button></div>
      ${cores('pele',1)}${seta('cabelo')}${cores('corCabelo',0)}${seta('olhos')}${seta('expressao')}${seta('boca')}${seta('acessorio')}
    </div>`;
  }
  function renderVoce(box){
    const a=state.avatar, cl=a.classe&&CLASSES[a.classe];
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>Você</h3><small>o dono dos gatos</small></div>
        <div class="av-topo"><div class="av-rosto av-grande" style="--cc:${cl?cl.cor:'#777'}">${rostoHTML(true)}<span>${cl?cl.icone:'?'}</span></div>
          <div class="av-info"><input id="av-nome" class="av-nome" maxlength="16" placeholder="Seu nome" value="${(a.nome||'').replace(/"/g,'&quot;')}" aria-label="Seu nome" />
          <small>${cl?`${cl.nome} · recurso: ${cl.rIco} ${cl.recurso}`:'Escolha uma classe abaixo'}</small></div></div>
        <div id="av-criador">${criadorHTML()}</div>
      </div>
      <div class="bloco">
        <div class="bloco-cab"><h3>Classe</h3></div>
        <p class="dica">Você joga as cartas; os gatos lutam. Cartas da sua classe valem 100%. Fora dela: o Arqueiro fica no meio (50%) e Guerreiro e Mago são opostos (25%). Cartas sem classe valem 100% pra todos. Dá pra trocar quando quiser.</p>
        <div class="av-classes">${Object.entries(CLASSES).map(([id,c])=>`<button class="av-classe ${a.classe===id?'ativa':''}" data-classe="${id}" style="--cc:${c.cor}">
          <span class="av-c-ico">${c.icone}</span><b>${c.nome}</b><small>${c.desc}</small>
          <span class="av-c-tab">${Object.keys(CLASSES).map(o=>`${CLASSES[o].icone} ${Math.round(eficacia(id,KIT_CLASSE[o][0])*100)}%`).join(' · ')}</span>
          ${a.kits&&a.kits[id]?'':`<span class="av-c-kit">🎁 ganha ${KIT_CLASSE[id].length} cartas</span>`}</button>`).join('')}</div>
      </div>`;
    box.querySelector('#av-nome').addEventListener('change',e=>{ a.nome=e.target.value.trim().slice(0,16); salvar(); });
    const atualizarAv=()=>{ box.querySelector('.av-rosto img').src=Avatar.url(a.visual,a.classe); box.querySelector('#av-criador').innerHTML=criadorHTML(); };
    box.querySelector('#av-criador').addEventListener('click',e=>{
      const b=e.target.closest('[data-av],#av-sorte'); if(!b) return;
      if(b.id==='av-sorte'){ a.visual=Avatar.aleatorio(); }
      else{ const v=Avatar.normal(a.visual), k=b.dataset.av;
        if(b.dataset.v) v[k]=b.dataset.v;
        else{ const l=Avatar.OPCOES[k], i=l.findIndex(o=>o[0]===v[k]); v[k]=l[(i+ +b.dataset.d+l.length)%l.length][0]; }
        a.visual=v; }
      salvar(); Som.clique(); atualizarAv(); });
    box.querySelectorAll('[data-classe]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.classe; if(a.classe===id) return;
      a.classe=id; a.kits=a.kits||{};
      if(!a.kits[id]){ a.kits[id]=true; KIT_CLASSE[id].forEach(k=>{ state.cartas[k]=(state.cartas[k]||0)+1; });
        toast(`${CLASSES[id].icone} Você virou <b>${CLASSES[id].nome}</b>! Ganhou ${KIT_CLASSE[id].length} cartas da classe (estão na aba Cartas).`); Som.ganho('epico'); }
      else toast(`${CLASSES[id].icone} Agora você é <b>${CLASSES[id].nome}</b>.`);
      salvar(); render(); }));
  }

  /* ------------------------------------------------------------ baralhos salvos (3 espaços) */
  function slotsHTML(){
    const sl=state.slots;
    return `<div class="slots-b" role="tablist" aria-label="Baralhos salvos">${sl.lista.map((x,i)=>`<button class="slot-b ${i===sl.ativo?'ativo':''}" data-slot="${i}" role="tab" aria-selected="${i===sl.ativo}">${x&&x.nome||'Baralho '+(i+1)}</button>`).join('')}
      <button class="btn-mini" id="slot-nome" title="Renomear este baralho" aria-label="Renomear baralho">✏️</button></div>`;
  }
  function trocarSlot(i){
    const sl=state.slots, atual=sl.lista[sl.ativo]||{nome:'Baralho '+(sl.ativo+1)};
    atual.baralho=[...state.baralho]; atual.exiladas=[...state.exiladas]; sl.lista[sl.ativo]=atual;
    sl.ativo=i; const novo=sl.lista[i];
    state.baralho=novo&&novo.baralho?[...novo.baralho]:[]; state.exiladas=novo&&novo.exiladas?[...novo.exiladas]:[];
    if(!novo) sl.lista[i]={nome:'Baralho '+(i+1),baralho:[],exiladas:[]};
    arrumarBaralhos(); salvar(); Som.carta(); render();
  }
  function ligarSlots(box){
    box.querySelectorAll('[data-slot]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.slot; if(i!==state.slots.ativo) trocarSlot(i); }));
    box.querySelector('#slot-nome').addEventListener('click',()=>{ const sl=state.slots, x=sl.lista[sl.ativo]||(sl.lista[sl.ativo]={baralho:[],exiladas:[]});
      const n=prompt('Nome deste baralho:',x.nome||''); if(n&&n.trim()){ x.nome=n.trim().slice(0,14); salvar(); render(); } });
  }

  /* ------------------------------------------------------------ 🌟 Gato Estelar: monta baralho por estilo */
  function montarEstilo(estilo){
    const cl=state.avatar.classe;
    const nota=id=>{ const c=CARTAS[id], t=c.tags; return eficacia(cl,id)*(t.includes(estilo)?3:t.includes('util')?1.4:.5)*(1+ORDEM_RARIDADE.indexOf(c.rar)*.35); };
    const tenho=id=>state.cartas[id]||0;
    const normais=Object.keys(CARTAS).filter(id=>tenho(id)&&!ehExilada(id)&&eficacia(cl,id)>=.5).sort((a,b)=>nota(b)-nota(a));
    const b=[]; const qtd=id=>b.filter(x=>x===id).length;
    for(let i=0;i<Math.min(2,tenho('racao'));i++) b.push('racao'); // energia extra sempre ajuda
    for(const id of normais) while(b.length<BARALHO_TAM && qtd(id)<Math.min(COPIAS_MAX,tenho(id)) && nota(id)>=1) b.push(id);
    for(const id of normais) while(b.length<BARALHO_TAM && qtd(id)<Math.min(COPIAS_MAX,tenho(id))) b.push(id); // completa com o que tiver
    const ex=Object.keys(CARTAS).filter(id=>tenho(id)&&ehExilada(id)&&eficacia(cl,id)>=.5).sort((a,b)=>nota(b)-nota(a));
    const e=[]; for(const id of ex) if(e.length<EXILADAS_MAX && CARTAS[id].exilio!=='permanente') e.push(id); // não gasta as que queimam sozinho
    return {baralho:b, exiladas:e, foco:b.filter(id=>CARTAS[id].tags.includes(estilo)).length};
  }
  function abrirEstelar(box){
    const area=box.querySelector('#estelar-area');
    area.innerHTML=`<p class="estelar-fala">Miau! ✨ Que tipo de baralho você procura?${state.avatar.classe?` Vou priorizar cartas de ${CLASSES[state.avatar.classe].icone} ${CLASSES[state.avatar.classe].nome}.`:''}</p>
      <div class="estelar-estilos">${Object.entries(ESTILOS).map(([id,e])=>`<button class="estelar-est" data-estilo="${id}"><span>${e.icone}</span><b>${e.nome}</b><small>${e.desc}</small></button>`).join('')}</div>`;
    area.querySelectorAll('[data-estilo]').forEach(bt=>bt.addEventListener('click',()=>{
      const est=bt.dataset.estilo, r=montarEstilo(est), E=ESTILOS[est];
      Som.carta();
      const cont={}; r.baralho.forEach(id=>cont[id]=(cont[id]||0)+1);
      area.innerHTML=`<p class="estelar-fala">${E.icone} <b>${E.nome}</b>: ${E.desc} Montei ${r.baralho.length}/${BARALHO_TAM} cartas, ${r.foco} delas focadas nisso${r.exiladas.length?`, e ${r.exiladas.length} exilada${r.exiladas.length>1?'s':''}`:''}.
        ${r.baralho.length<BARALHO_TAM?' Faltou carta: compre mais na loja!':''}</p>
        <div class="estelar-lista">${Object.entries(cont).map(([id,q])=>`<span class="estelar-chip ${CARTAS[id].tags.includes(est)?'foco':''}">${CARTAS[id].icone} ${CARTAS[id].nome} ×${q}</span>`).join('')}
          ${r.exiladas.map(id=>`<span class="estelar-chip exil">🌀 ${CARTAS[id].nome}</span>`).join('')}</div>
        <div class="estelar-bt"><button class="btn-mini" id="estelar-voltar">↩ Outro estilo</button><button class="btn-mini btn-lutar" id="estelar-usar" ${r.baralho.length<BARALHO_TAM?'disabled':''}>Usar neste baralho</button></div>`;
      area.querySelector('#estelar-voltar').addEventListener('click',()=>abrirEstelar(box));
      area.querySelector('#estelar-usar').addEventListener('click',()=>{ state.baralho=r.baralho; state.exiladas=r.exiladas;
        const sl=state.slots, x=sl.lista[sl.ativo]||(sl.lista[sl.ativo]={baralho:[],exiladas:[]}); if(!x.nome||/^Baralho \d$/.test(x.nome)) x.nome=E.nome;
        salvar(); toast(`🌟 Baralho <b>${E.nome}</b> pronto!`); render(); });
    }));
  }

  function renderLoja(box){
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>🃏 Loja de cartas</h3>${saldoHTML()}</div>
        <p class="dica">Troque ração por cartas. Ração vem dos gatos repetidos, das missões e das fases.</p>
        <button class="bau-loja" id="btn-bau" ${state.racao<6?'disabled':''}>🧰 Baú surpresa <small>uma carta aleatória</small><b>6 🍖</b></button>
        <div class="lista-cartas">${Object.keys(CARTAS).filter(id=>CARTAS[id].exilio!=='permanente').map(itemLoja).join('')}</div>
        <h4 class="loja-sub">🔥 Exiladas que queimam</h4>
        <p class="dica">Muito fortes, mas somem da sua coleção depois de usadas. Só existem aqui.</p>
        <div class="lista-cartas">${Object.keys(CARTAS).filter(id=>CARTAS[id].exilio==='permanente').map(itemLoja).join('')}</div>
      </div>`;
    const comprar=(id,preco)=>{ state.racao-=preco; state.cartas[id]=(state.cartas[id]||0)+1;
      encaixar(id); // completa o baralho (ou as exiladas) se faltar
      salvar(); Som.moeda(); renderHUD(); render(); };
    box.querySelector('#btn-bau').addEventListener('click',()=>{ if(state.racao<6) return; const id=cartaAleatoria(); comprar(id,6);
      toast(`🧰 Saiu <b>${CARTAS[id].icone} ${CARTAS[id].nome}</b>!`, CARTAS[id].rar==='lendario'||CARTAS[id].rar==='epico'?'conquista':''); Som.ganho(CARTAS[id].rar); });
    box.querySelectorAll('[data-comprar]').forEach(b=>b.addEventListener('click',()=>{ const id=b.dataset.comprar, pr=precoDe(id);
      if(state.racao<pr) return; comprar(id,pr); toast(`Comprou <b>${CARTAS[id].icone} ${CARTAS[id].nome}</b>`); }));
  }

  /* ------------------------------------------------------------ 🗺️ MAPA: fases + cidades
     Cada mapa (ato) começa numa VILA CENTRAL com tudo e tem uma VILA PEQUENA no meio com o básico.
     antes = índice da fase antes da qual a cidade aparece (abre quando você já venceu `antes` fases).
     A vida dos gatos NÃO volta sozinha entre as fases da campanha: Hotel, Fada e comida curam. */
  const CIDADES=[
    {nome:'Bigodópolis',         icone:'🏘️', tipo:'central', antes:0,  predios:['hotel','mercado','fada','bruxa','ferreiro','loja'], fala:'A capital dos bigodes. Tudo o que um time precisa antes de partir.'},
    {nome:'Porto das Sardinhas', icone:'⚓', tipo:'vila',    antes:5,  predios:['hotel','mercado','fada'], fala:'Vilinha de pescadores: cama, comida e uma fada que mora no farol.'},
    {nome:'Cidadela da Lua',     icone:'🏰', tipo:'central', antes:10, predios:['hotel','mercado','fada','bruxa','ferreiro','loja'], fala:'A cidade alta, depois do castelo. Começo do Ato II.'},
    {nome:'Mercado Estelar',     icone:'🌌', tipo:'vila',    antes:13, predios:['hotel','mercado','fada'], fala:'Barracas sob as estrelas, no caminho do trono.'},
  ];
  const PREDIOS={
    hotel:   {nome:'Hotel',       icone:'🏨', desc:'Recupera a vida do time'},
    mercado: {nome:'Mercadinho',  icone:'🛒', desc:'Comida, recursos e poções'},
    fada:    {nome:'Fada',        icone:'🧚', desc:'Ouro, cura OU bênção: escolha uma'},
    bruxa:   {nome:'Bruxa',       icone:'🧙', desc:'Uma poção de graça'},
    ferreiro:{nome:'Ferreiro',    icone:'⚒️', desc:'Melhora suas cartas'},
    loja:    {nome:'Loja de cartas', icone:'🃏', desc:'Cartas e baú surpresa (ração)'},
  };
  const atoDe=i=>i<10?1:2;
  const rotuloFase=i=>i<10?`1-${i+1}`:`2-${i-9}`;
  const rotuloCidade=c=>c.antes<10?`1-${c.antes}`:`2-${c.antes-10}`;
  const atoCidade=c=>c.antes<10?1:2;
  /* vida da campanha (fração 0..1; 0 = desmaiado) */
  const hpDe=id=>{ const h=state.campanha.hp[id]; return h==null?1:h; };
  const setHp=(id,h)=>{ h=Math.max(0,Math.min(1,Math.round(h*1000)/1000)); if(h>=1) delete state.campanha.hp[id]; else state.campanha.hp[id]=h; };
  const curarTodos=(f,acordar=true)=>{ for(const id of Object.keys(state.campanha.hp)){ const h=hpDe(id); if(h<=0&&!acordar) continue; setHp(id,h+f); } };
  const feridos=()=>Object.keys(state.campanha.hp).filter(id=>state.colecao[id]);
  const desmaiados=()=>feridos().filter(id=>hpDe(id)<=0);
  /* moedas: 1ª vitória dá mais; repetir dá pouco (dá pra "farmar" devagar se apertar) */
  const moedasDaFase=(i,nova)=>nova?6+2*i:2+Math.floor(i/4);
  const BENCAO={lutas:3, atk:.2};
  const saldoHTML=()=>`<span class="saldo">🪙 ${state.moedas} · 🍖 ${state.racao}</span>`;
  function timeVidaHTML(){
    const d=deckValido(); if(!d.length) return '';
    return `<div class="time-vida" aria-label="Vida do seu time">${d.map(id=>{ const c=gatoPorId(id), h=hpDe(id);
      return `<span class="${h<=0?'caido':''}" title="${c.nome}: ${h<=0?'desmaiado':Math.round(h*100)+'%'}">${molduraHTML(c,false,true)}<i style="--h:${h*100}%"></i></span>`; }).join('')}
      ${state.campanha.bencao>0?`<em class="bencao" title="Bênção da fada">✨ +${BENCAO.atk*100}% ataque · ${state.campanha.bencao} luta${state.campanha.bencao>1?'s':''}</em>`:''}</div>`;
  }
  let mapaSel=null; // null | {cidade:i, predio}
  let faseAberta=null;
  function renderMapa(box){
    if(mapaSel) return renderCidade(box);
    const feitas=state.campanha.fase, abertas=Math.max(feitas,state.campanha.premiada||0);
    const nos=[];
    const cid=i=>CIDADES.forEach((c,ci)=>{ if(c.antes===i) nos.push({cidade:ci}); });
    CAMPANHA.forEach((f,i)=>{ if(i===10) nos.push({ato:'Ato II'}); cid(i); nos.push({fase:i}); }); cid(CAMPANHA.length);
    const lado=k=>['centro','dir','centro','esq'][k%4];
    box.innerHTML=`<div class="bloco mapa-bloco">
        <div class="bloco-cab"><h3>Mapa</h3><small>${Math.min(feitas,CAMPANHA.length)}/${CAMPANHA.length} fases · 🪙 ${state.moedas}</small></div>
        ${tutorialCard()}
        ${timeVidaHTML()}${desmaiados().some(id=>state.deck.includes(id))?`<p class="aviso-b">😵 Gato desmaiado não luta. Cure no 🏨 Hotel de uma cidade.</p>`:''}
        ${state.baralho.length===BARALHO_TAM?'':`<p class="aviso-b">⚠️ Seu baralho tem ${state.baralho.length}/${BARALHO_TAM} cartas. <button class="btn-mini" id="ir-cartas">Arrumar</button></p>`}
        ${torreHTML()}
        <ol class="mapa">${nos.map((n,k)=>{
          if(n.ato) return `<li class="no-ato"><span>✦ ${n.ato} ✦</span></li>`;
          if(n.cidade!=null){ const c=CIDADES[n.cidade], aberta=abertas>=c.antes;
            return `<li class="no no-cidade ${c.tipo} ${lado(k)} ${aberta?'':'trav'}"><button class="no-bt" data-cidade="${n.cidade}" ${aberta?'':'disabled'}><span class="no-ico">${aberta?c.icone:'🔒'}</span><b>${rotuloCidade(c)} · ${c.nome}</b><small>${c.tipo==='central'?'Vila central · ':''}${c.predios.map(p=>PREDIOS[p].icone).join(' ')}</small></button></li>`; }
          const i=n.fase, f=CAMPANHA[i], venc=i<feitas, prox=i===feitas, trav=i>feitas;
          return `<li class="no no-fase ${lado(k)} ${venc?'venc':''} ${prox?'prox':''} ${trav?'trav':''}">
            <button class="no-bt" data-no-fase="${i}" ${trav?'disabled':''}><span class="no-ico">${trav?'🔒':venc?'✔️':f.chefe?'👑':'⚔️'}</span><b>${rotuloFase(i)} · ${f.nome}</b><small>nível ${f.nivel}${prox?' · próxima!':''}</small>${venc?`<span class="no-estrelas">${estrelasHTML(state.campanha.estrelas[i]||0)}</span>`:''}</button>
            ${faseAberta===i&&!trav?`<div class="no-det">${faseDet(f,i)}</div>`:''}</li>`; }).join('')}</ol>
        ${feitas>0?`<div class="mapa-reset"><button class="btn-mini" id="mapa-reset">↺ Recomeçar campanha</button><small>Joga tudo de novo pra buscar as ⭐. Seus gatos e cartas ficam; prêmio de 1ª vez já recebido não vem de novo.</small></div>`:''}
      </div>`;
    ligarTutorial(box); ligarTorre(box);
    const rs=box.querySelector('#mapa-reset'); if(rs) rs.addEventListener('click',recomecarCampanha);
    const ir=box.querySelector('#ir-cartas'); if(ir) ir.addEventListener('click',()=>{ subAba='cartas'; render(); });
    box.querySelectorAll('[data-cidade]').forEach(b=>b.addEventListener('click',()=>{ mapaSel={cidade:+b.dataset.cidade, predio:null}; Som.clique(); render(); }));
    box.querySelectorAll('[data-no-fase]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.noFase; faseAberta=faseAberta===i?null:i; Som.clique(); render(); }));
    ligarLutar(box);
    const p=box.querySelector('.no.prox'); if(p && faseAberta==null) setTimeout(()=>p.scrollIntoView({block:'center',behavior:'smooth'}),60);
  }
  const estrelasHTML=n=>[0,1,2].map(k=>`<span class="est ${k<n?'on':''}">★</span>`).join('');
  const MAX_RODADAS_ESTRELA=6;
  function estrelasDaLuta(){ return 1 + (B.todos.j.every(u=>u.hp>0)?1:0) + (B.rodada<=MAX_RODADAS_ESTRELA?1:0); }
  function recomecarCampanha(){
    if(!confirm('Recomeçar a campanha do zero? As fases e as estrelas voltam a zerar, o time volta de vida cheia e a Fada e a Bruxa atendem de novo. Gatos, moedas, cartas, ração e conquistas ficam.')) return;
    state.campanha.premiada=Math.max(state.campanha.premiada||0,state.campanha.fase);
    state.campanha.fase=0; state.campanha.estrelas={}; state.campanha.hp={}; state.campanha.usos={}; state.campanha.bencao=0; faseAberta=null; mapaSel=null;
    salvar(); Som.clique(); toast('Campanha zerada. Bora buscar as 3 estrelas! ⭐'); render();
  }
  function faseDet(f,i){
    const venc=i<state.campanha.fase, nm=nivelMedio();
    const nova=!(venc || i<(state.campanha.premiada||0));
    const premio = premioTexto({...(nova?f.premio:PREMIO_REPETIR), moedas:moedasDaFase(i,nova)});
    const inim=[...f.inimigos,...(f.reservas||[])];
    const R=f.regra&&REGRAS[f.regra];
    const est=`<small class="fase-est">${estrelasHTML(state.campanha.estrelas[i]||0)} <span>vencer · ninguém do seu time cair · até ${MAX_RODADAS_ESTRELA} rodadas (no nível original ou maior)</span></small>`;
    return `${est}<small>${f.reservas?`+${f.reservas.length} reserva${f.reservas.length>1?'s':''} · `:''}prêmio: ${premio}</small>
      ${R?`<small class="fase-regra">${f.chefe?'👑 ':''}${R.icone} <b>${R.nome}</b>: ${R.desc}</small>`:''}
      <div class="fase-inim">${inim.map(id=>molduraHTML(gatoPorId(id),false,true)).join('')}</div>
      ${venc ? `<div class="fase-nivel"><button class="btn-mini" data-fase="${i}" data-nv="${f.nivel}">Nv ${f.nivel} <small>original</small></button><button class="btn-mini" data-fase="${i}" data-nv="${nm}">Nv ${nm} <small>seu time</small></button></div>`
             : `<button class="btn-mini btn-lutar" data-fase="${i}" data-nv="${f.nivel}">Lutar!</button>`}`;
  }
  function ligarLutar(box){
    box.querySelectorAll('[data-fase]').forEach(b=>b.addEventListener('click',()=>{
      if(!state.avatar.classe){ toast('Escolha sua classe antes de lutar.','erro'); subAba='voce'; render(); return; }
      if(state.baralho.length!==BARALHO_TAM){ toast(`Monte um baralho de ${BARALHO_TAM} cartas primeiro.`,'erro'); subAba='cartas'; render(); return; }
      lutar(+b.dataset.fase,+b.dataset.nv); }));
  }
  function renderCidade(box){
    const ci=mapaSel.cidade, c=CIDADES[ci], pr=mapaSel.predio;
    box.innerHTML=`<div class="bloco cidade">
        <div class="bloco-cab"><h3>${c.icone} ${c.nome}</h3>${saldoHTML()}</div>
        <p class="dica cidade-dica">${rotuloCidade(c)} · ${c.tipo==='central'?'<b>Vila central</b>':'Vila pequena'} — ${c.fala}</p>
        ${timeVidaHTML()}
        <div class="cidade-bt"><button class="btn-mini" id="cid-voltar">↩ Mapa</button>
          ${c.predios.map(p=>{ const usado=(p==='fada'||p==='bruxa')&&state.campanha.usos[ci+':'+p];
            return `<button class="predio ${pr===p?'ativo':''} ${usado?'usado':''}" data-predio="${p}"><span>${PREDIOS[p].icone}</span><b>${PREDIOS[p].nome}</b><small>${usado?'Já te atendeu nesta cidade':PREDIOS[p].desc}</small></button>`; }).join('')}</div>
      </div><div id="predio-conteudo"></div>`;
    box.querySelector('#cid-voltar').addEventListener('click',()=>{ mapaSel=null; Som.clique(); render(); });
    box.querySelectorAll('[data-predio]').forEach(b=>b.addEventListener('click',()=>{ mapaSel.predio=b.dataset.predio; Som.clique(); render();
      const el=document.getElementById('predio-conteudo'); if(el) el.scrollIntoView({block:'start',behavior:'smooth'}); }));
    const alvo=box.querySelector('#predio-conteudo');
    const R={loja:renderLoja, ferreiro:renderFerreiro, hotel:renderHotel, mercado:renderMercado, fada:renderFada, bruxa:renderBruxa}[pr];
    if(R) R(alvo,c,ci); else alvo.innerHTML='';
  }
  const pagar=(v)=>{ if(state.moedas<v){ toast('Moedas insuficientes.','erro'); return false; } state.moedas-=v; return true; };
  const depoisDeComprar=(msg,som='moeda')=>{ salvar(); Som[som]?Som[som]():Som.moeda(); if(msg) toast(msg); renderHUD(); render(); };

  /* 🏨 Hotel: paga e o time descansa. Sem moeda e com gato desmaiado, o sofá é de graça. */
  function renderHotel(box,c){
    const a=atoCidade(c), quarto=2+4*a, suite=6+6*a, fer=feridos(), des=desmaiados();
    const sofa = des.length && state.moedas<quarto;
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>🏨 Hotel</h3>${saldoHTML()}</div>
        <p class="dica">Na campanha a vida não volta sozinha entre as fases. Descansar aqui cura <b>todos os seus gatos</b> machucados${fer.length?` (${fer.length} agora${des.length?`, ${des.length} desmaiado${des.length>1?'s':''}`:''})`:''}.</p>
        ${fer.length?`<div class="pocoes">
          <div class="pocao"><span class="pocao-ico">🛏️</span><div><b>Quarto simples</b><small>+50% de vida pra todos. Acorda os desmaiados.</small></div><button class="btn-mini btn-comprar" data-hotel="quarto" ${state.moedas<quarto?'disabled':''}>${quarto} 🪙</button></div>
          <div class="pocao"><span class="pocao-ico">👑</span><div><b>Suíte do gato rei</b><small>Vida cheia pra todos.</small></div><button class="btn-mini btn-comprar" data-hotel="suite" ${state.moedas<suite?'disabled':''}>${suite} 🪙</button></div>
          ${sofa?`<div class="pocao"><span class="pocao-ico">🛋️</span><div><b>Sofá da recepção</b><small>Sem moedas? O dono deixa dormir no sofá: os desmaiados acordam com 25%.</small></div><button class="btn-mini btn-comprar" data-hotel="sofa">Grátis</button></div>`:''}
        </div>`:'<p class="vazio">Seu time está inteirinho. Volte quando precisar. 😺</p>'}
      </div>`;
    box.querySelectorAll('[data-hotel]').forEach(b=>b.addEventListener('click',()=>{ const t=b.dataset.hotel;
      if(t==='quarto'){ if(!pagar(quarto)) return; curarTodos(.5); depoisDeComprar('🛏️ O time dormiu: <b>+50% de vida</b>.','cura'); }
      if(t==='suite'){ if(!pagar(suite)) return; curarTodos(1); depoisDeComprar('👑 Noite de rei: <b>vida cheia</b>!','cura'); }
      if(t==='sofa'){ for(const id of desmaiados()) setHp(id,.25); depoisDeComprar('🛋️ Cochilo no sofá: os desmaiados acordaram com 25%.','cura'); } }));
  }

  /* 🛒 Mercadinho: comida (cura fora da luta), recursos e poções. Vila pequena só tem o básico. */
  const MERCADO=[
    {id:'sardinha', icone:'🐟', nome:'Sardinha',     preco:3, desc:'Cura 40% do gato mais machucado do time.', basico:true},
    {id:'banquete', icone:'🍗', nome:'Banquete',     preco:8, desc:'Cura 30% de todos os seus gatos.', basico:true},
    {id:'pocao:vida', basico:true}, {id:'pocao:pedra'}, {id:'pocao:forca'}, {id:'pocao:energia'},
    {id:'energia',  icone:'⚡', nome:'Pilha de energia', preco:6, desc:'+3 de energia pra girar a roleta.'},
    {id:'racao',    icone:'🍖', nome:'Saco de ração',    preco:5, desc:'+8 de ração (cartas e energia).'},
  ];
  function itemMercado(m){
    if(m.id.startsWith('pocao:')){ const k=m.id.slice(6), p=POCOES[k]; return {...m, icone:p.icone, ico:pocaoIco(p), nome:p.nome, preco:p.preco, desc:p.desc+` <i>Você tem: ${state.pocoes[k]||0}</i>`}; }
    return {...m, ico:m.icone};
  }
  function renderMercado(box,c){
    const itens=MERCADO.filter(m=>c.tipo==='central'||m.basico).map(itemMercado);
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>🛒 Mercadinho</h3>${saldoHTML()}</div>
        <p class="dica">${c.tipo==='central'?'Comida cura o time fora da luta; poções vão com você pra luta (botão 🧪).':'Vendinha de vila: só o básico. O resto, na vila central.'}</p>
        <div class="pocoes">${itens.map(m=>`<div class="pocao"><span class="pocao-ico">${m.ico}</span><div><b>${m.nome}</b><small>${m.desc}</small></div>
          <button class="btn-mini btn-comprar" data-merc="${m.id}" ${state.moedas<m.preco?'disabled':''}>${m.preco} 🪙</button></div>`).join('')}</div>
      </div>`;
    box.querySelectorAll('[data-merc]').forEach(b=>b.addEventListener('click',()=>{ const m=itens.find(x=>x.id===b.dataset.merc);
      if(m.id==='sardinha'){ const pior=state.deck.filter(id=>hpDe(id)<1).sort((x,y)=>hpDe(x)-hpDe(y))[0]||feridos().sort((x,y)=>hpDe(x)-hpDe(y))[0];
        if(!pior){ toast('Ninguém machucado pra comer a sardinha.','erro'); return; }
        if(!pagar(m.preco)) return; setHp(pior,hpDe(pior)+.4); return depoisDeComprar(`🐟 <b>${gatoPorId(pior).nome}</b> comeu a sardinha: +40% de vida.`,'cura'); }
      if(m.id==='banquete'){ if(!feridos().length){ toast('O time está de barriga cheia (e vida cheia).','erro'); return; }
        if(!pagar(m.preco)) return; curarTodos(.3); return depoisDeComprar('🍗 Banquete! Todo mundo <b>+30% de vida</b>.','cura'); }
      if(!pagar(m.preco)) return;
      if(m.id==='energia'){ state.energia+=3; return depoisDeComprar('⚡ +3 de energia.'); }
      if(m.id==='racao'){ state.racao+=8; return depoisDeComprar('🍖 +8 de ração.'); }
      const k=m.id.slice(6); state.pocoes[k]=(state.pocoes[k]||0)+1; depoisDeComprar(`Comprou ${m.icone} <b>${m.nome}</b>`); }));
  }

  /* 🧚 Fada: uma vez por cidade, e só UMA coisa: ouro OU cura OU bênção. */
  function renderFada(box,c,ci){
    const chave=ci+':fada', ja=state.campanha.usos[chave], ouro=5+15*atoCidade(c);
    const OPS={ouro:{ico:'🪙',nome:'Ouro',txt:`<b>${ouro} moedas</b>`}, cura:{ico:'❤️',nome:'Cura',txt:'<b>Vida cheia</b> pra todos os seus gatos'}, bencao:{ico:'✨',nome:'Bênção',txt:`<b>+${BENCAO.atk*100}% de ataque</b> nas próximas ${BENCAO.lutas} lutas da campanha`}};
    box.innerHTML=`<div class="bloco fada">
        <div class="bloco-cab"><h3>🧚 Fada</h3>${saldoHTML()}</div>
        ${ja?`<p class="estelar-fala">“Já te ajudei aqui, gatinho. Escolheste ${OPS[ja].ico} ${OPS[ja].nome.toLowerCase()}. Nos vemos na próxima cidade!” ✨</p>`
          :`<p class="estelar-fala">“Posso te dar <b>uma</b> coisa. Só uma! Escolha com cuidado…”</p>
            <div class="fada-ops">${Object.entries(OPS).map(([k,o])=>`<button class="predio" data-fada="${k}"><span>${o.ico}</span><b>${o.nome}</b><small>${o.txt}</small></button>`).join('')}</div>`}
      </div>`;
    box.querySelectorAll('[data-fada]').forEach(b=>b.addEventListener('click',()=>{ const k=b.dataset.fada;
      if(k==='cura'&&!feridos().length&&!confirm('Seu time já está com vida cheia. Quer mesmo gastar a Fada com cura?')) return;
      state.campanha.usos[chave]=k;
      if(k==='ouro') state.moedas+=ouro;
      if(k==='cura') curarTodos(1);
      if(k==='bencao') state.campanha.bencao=BENCAO.lutas;
      confete('epico'); depoisDeComprar({ouro:`🪙 A fada deixou <b>${ouro} moedas</b>!`,cura:'❤️ Pó de fada: <b>vida cheia</b> pra todos!',bencao:'✨ Abençoado! Mais ataque nas próximas lutas.'}[k],'cura'); }));
  }

  /* 🧙 Bruxa: uma vez por cidade central, escolha 1 de 3 poções, de graça (pra você ou contra o inimigo). */
  function renderBruxa(box,c,ci){
    const chave=ci+':bruxa', ja=state.campanha.usos[chave];
    // as 3 ofertas ficam fixas por cidade (sorteadas uma vez, guardadas no save)
    const ofk=chave+':ofertas';
    if(!ja && !state.campanha.usos[ofk]){ const pool=Object.keys(POCOES); const of=[];
      const daBruxa=pool.filter(k=>POCOES[k].bruxa); of.push(daBruxa[Math.floor(Math.random()*daBruxa.length)]);
      while(of.length<3){ const k=pool[Math.floor(Math.random()*pool.length)]; if(!of.includes(k)) of.push(k); }
      state.campanha.usos[ofk]=of.sort(()=>Math.random()-.5); salvar(); }
    const of=state.campanha.usos[ofk]||[];
    box.innerHTML=`<div class="bloco bruxa">
        <div class="bloco-cab"><h3>🧙 Bruxa</h3>${saldoHTML()}</div>
        ${ja?`<p class="estelar-fala">“Hehehe… já levaste a ${POCOES[ja].icone} <b>${POCOES[ja].nome}</b>. Uma por cidade, que caldeirão não enche sozinho.”</p>`
          :`<p class="estelar-fala">“Hehehe! Pega <b>uma</b>, é de graça. Umas ajudam você, outras atrapalham o inimigo…”</p>
            <div class="pocoes">${of.map(k=>{ const p=POCOES[k]; return `<div class="pocao"><span class="pocao-ico">${pocaoIco(p)}</span><div><b>${p.nome}</b><small>${p.desc}${p.bruxa?' <i>(contra o inimigo)</i>':''}</small></div><button class="btn-mini btn-lutar" data-bruxa="${k}">Pegar</button></div>`; }).join('')}</div>`}
      </div>`;
    box.querySelectorAll('[data-bruxa]').forEach(b=>b.addEventListener('click',()=>{ const k=b.dataset.bruxa;
      state.campanha.usos[chave]=k; delete state.campanha.usos[ofk]; state.pocoes[k]=(state.pocoes[k]||0)+1;
      depoisDeComprar(`🧙 Ganhou ${POCOES[k].icone} <b>${POCOES[k].nome}</b>! Use na luta (🧪).`,'cura'); }));
  }

  function renderFerreiro(box){
    const ids=Object.keys(CARTAS).filter(id=>state.cartas[id]&&melhoravel(id));
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>⚒️ Ferreiro</h3>${saldoHTML()}</div>
        <p class="dica">Cada melhoria deixa o efeito da carta <b>25% mais forte</b> (até +2), em todas as cópias. Equipamentos não melhoram.</p>
        ${ids.length?`<div class="lista-cartas">${ids.map(id=>{ const lv=state.melhorias[id]||0, pr=lv<MELHORIA_MAX?PRECO_MELHORIA[CARTAS[id].rar][lv]:null;
          return `<div class="linha-carta">${cartaHTML(id,{qtd:state.cartas[id]})}
            ${pr!=null?`<button class="btn-mini btn-comprar" data-melhorar="${id}" ${state.moedas<pr?'disabled':''}>${'+'.repeat(lv+1)} · ${pr} 🪙</button>`:'<span class="max-ok">Máximo ✔️</span>'}</div>`; }).join('')}</div>`
          :'<p class="vazio">Você não tem cartas que dê pra melhorar.</p>'}
      </div>`;
    box.querySelectorAll('[data-melhorar]').forEach(b=>b.addEventListener('click',()=>{ const id=b.dataset.melhorar, lv=state.melhorias[id]||0, pr=PRECO_MELHORIA[CARTAS[id].rar][lv];
      if(state.moedas<pr||lv>=MELHORIA_MAX) return; state.moedas-=pr; state.melhorias[id]=lv+1; salvar(); Som.ganho('epico'); vibrar(30);
      toast(`⚒️ <b>${CARTAS[id].nome}${'+'.repeat(lv+1)}</b> saiu da forja!`); renderHUD(); render(); }));
  }

  /* ---------------------------------------------------------- tutorial (entrada) */
  const PREMIO_TUTORIAL={racao:10};
  function tutorialCard(){
    return `<button class="tut-card" id="btn-tutorial"><span class="tut-card-ico">📘</span><span><b>Tutorial: aprenda a lutar</b><small>Uma luta guiada, com gatos emprestados.${state.tutorialFeito?'':` Primeira vitória: ${premioTexto(PREMIO_TUTORIAL)}`}</small></span></button>`;
  }
  function ligarTutorial(box){ const b=box.querySelector('#btn-tutorial'); if(b) b.addEventListener('click',lutarTutorial); }

  /* ================================================================ arena de cartas */
  let B=null, ctxLuta=null, travado=false, sel={}, visto=0;
  const arena=document.getElementById('arena');
  const corpo=()=>document.getElementById('arena-corpo');

  function lutar(iFase,nivel){
    const deck=deckValido(); if(!deck.length) return;
    Som.destravar();
    const f=CAMPANHA[iFase];
    // vida da campanha: entra com o que sobrou; desmaiado fica de fora
    const prontos=deck.filter(id=>hpDe(id)>0);
    if(!prontos.length){ toast('😵 Todo o time está desmaiado. Cure no 🏨 Hotel de uma cidade.','erro'); return false; }
    const timeJ=prontos.map(id=>({cat:gatoPorId(id), nivel:nivelDoGato(id), hp:hpDe(id)}));
    const timeI=[...f.inimigos,...(f.reservas||[])].map(id=>({cat:gatoPorId(id), nivel}));
    arrumarBaralhos();
    const bi=baralhoDaFase(iFase);
    B=Motor.criar({timeJ, timeI, baralhoJ:[...state.baralho,...state.exiladas], baralhoI:bi.cartas, classeI:bi.classe, regraI:f.regra||null, forcaI:f.forca||1, energiaI:f.energia||ENERGIA_TURNO, classeJ:state.avatar.classe, melhoriasJ:{...state.melhorias}});
    const bencao=state.campanha.bencao>0;
    if(bencao) for(const u of B.todos.j) u.atk=Math.round(u.atk*(1+BENCAO.atk));
    ctxLuta={iFase,nivel,f,bencao,fora:deck.length-prontos.length}; sel={}; visto=0; travado=false;
    montarArena();
    abrirTela();
    tocar(true);
  }

  /* luta guiada: 3 gatos comuns emprestados contra 2 fracos, com uma mão montada pra ensinar */
  const MAO_TUTORIAL=['racao','arranhao','capacete','lambida','miado'];
  function lutarTutorial(){
    Som.destravar();
    const comuns=CATS.filter(c=>c.raridade==='comum');
    const timeJ=comuns.slice(0,3).map(cat=>({cat,nivel:3}));
    const timeI=comuns.slice(3,5).map(cat=>({cat,nivel:1}));
    B=Motor.criar({timeJ, timeI, baralhoJ:[...MAO_TUTORIAL,...BARALHO_INICIAL.slice(0,BARALHO_TAM-MAO_TUTORIAL.length)], baralhoI:BARALHO_IA[0], forcaI:.5});
    B.pilha.j.push(...B.mao.j); B.mao.j=[];
    for(const id of MAO_TUTORIAL){ const k=B.pilha.j.indexOf(id); if(k>=0) B.pilha.j.splice(k,1); B.mao.j.push(id); }
    ctxLuta={iFase:-1, nivel:1, f:{nome:'📘 Tutorial'}, tutorial:{passo:0}}; sel={}; visto=0; travado=false;
    montarArena();
    abrirTela();
    tocar(true);
  }

  /* o "treinador": um balão por passo. ok = espera o botão Entendi; feito = espera o jogador fazer */
  const golpeiJa=()=>B.ev.some(e=>e.tipo==='golpe'&&e.ator&&e.ator.lado==='j');
  const usou=id=>!B.mao.j.includes(id) || B.rodada>1;
  const PASSOS_TUTOR=[
    {pos:'meio', txt:'Bem-vindo à arena! Em cima ficam os inimigos, embaixo os seus gatos. Derrube todos os gatos do outro lado pra vencer.', ok:true},
    {pos:'cima', txt:'Toque num gato seu. Os que brilham ainda podem agir neste turno.', foco:'.cb-placa-j', feito:()=>!!sel.ator||golpeiJa()||B.rodada>1},
    {pos:'baixo', txt:'Agora toque num inimigo: é a <b>Patinha</b>, o ataque básico. É grátis: só gasta a vez do gato.', foco:'.cb-placa-i', feito:()=>golpeiJa()||B.rodada>1},
    {pos:'cima', txt:'Essa barra é sua <b>energia</b> ⚡. Você ganha 3 por turno: cartas, habilidades e trocas gastam. A Patinha é de graça!', foco:'.cb-energia', ok:true},
    {pos:'cima', txt:'Agora as cartas! Toque no <b>Pote de Ração</b>: custa 0 e dá +2 ⚡.', foco:'.cb-mao', feito:()=>usou('racao')},
    {pos:'cima', txt:'Toque em <b>Arranhão</b>, depois no gato seu que vai atacar e no inimigo. É mais forte que a Patinha e conta como a ação do gato.', foco:'.cb-mao', feito:()=>usou('arranhao')},
    {pos:'cima', txt:'<b>Capacetinho</b> é um equipamento: fica no gato até o fim da luta. Toque nele e depois num gato seu.', foco:'.cb-mao', feito:()=>usou('capacete')},
    {pos:'cima', txt:'Cada gato age uma vez por turno. Quando acabar, toque em <b>Encerrar turno</b>: o adversário joga e você compra cartas novas.', foco:'#cb-fim-turno', feito:()=>B.rodada>1},
    {pos:'meio', txt:'Agora é com você! <b>Lambida</b> cura um aliado e <b>Miado</b> atordoa um inimigo. Tocando num gato seu aparecem também a habilidade e a troca com a reserva.', ok:true},
  ];
  function tutor(){
    const t=ctxLuta&&ctxLuta.tutorial, campo=corpo().querySelector('.cb-campo'); if(!campo) return;
    corpo().querySelectorAll('.tut-foco').forEach(e=>e.classList.remove('tut-foco'));
    let bal=campo.querySelector('.cb-tutor');
    if(!t || t.passo<0 || B.fim){ if(bal) bal.remove(); return; }
    while(t.passo<PASSOS_TUTOR.length && PASSOS_TUTOR[t.passo].feito && PASSOS_TUTOR[t.passo].feito()) t.passo++;
    const p=PASSOS_TUTOR[t.passo];
    if(!p){ t.passo=-1; if(bal) bal.remove(); return; }
    if(!bal){ bal=document.createElement('div'); bal.className='cb-tutor'; bal.setAttribute('role','status'); campo.appendChild(bal); }
    if(bal.dataset.p!==String(t.passo)){
      bal.dataset.p=t.passo; bal.dataset.pos=p.pos||'meio';
      bal.innerHTML=`<p>${p.txt}</p><div class="cb-tutor-bt"><small>${t.passo+1}/${PASSOS_TUTOR.length}</small><button class="tut-pular">Pular tutorial</button>${p.ok?'<button class="tut-ok">Entendi</button>':''}</div>`;
      bal.querySelector('.tut-pular').addEventListener('click',()=>{ t.passo=-1; tutor(); });
      const ok=bal.querySelector('.tut-ok'); if(ok) ok.addEventListener('click',()=>{ Som.clique(); t.passo++; tutor(); });
    }
    bal.classList.toggle('apagado', !p.ok && (sel.carta!=null || travado)); // escolhendo alvo: o balão sai da frente
    if(p.foco && !travado){ const f=corpo().querySelector(p.foco); if(f) f.classList.add('tut-foco'); }
  }

  const slotHTML=(lado,i)=>`<div class="cb-slot" data-l="${lado}${i}" tabindex="0" role="button"></div>`;
  function montarArena(){
    corpo().innerHTML=`<div class="cb">
      <div class="cb-topo">
        <div class="cb-titulo"><span class="cb-fase">${ctxLuta.f.nome}${ctxLuta.f.chefe?' 👑':''}${ctxLuta.f.regra?` <button class="cb-regra" id="cb-regra" title="${REGRAS[ctxLuta.f.regra].nome}">${REGRAS[ctxLuta.f.regra].icone}</button>`:''}${MODO_DEV?' <small class="cb-dev">🧪 dev</small>':''}</span><small>${ctxLuta.tutorial?'':`<span class="cb-nv">Nv ${ctxLuta.nivel}</span> · `}<span class="cb-rodada"></span></small></div>
        <div class="cb-botoes-topo">
          <button class="cb-sair" id="cb-pocao" aria-label="Poções" title="Poções">🧪</button>
          <button class="cb-sair cb-estelar" id="cb-dica" aria-label="Dica do Gato Estelar" title="Dica do Gato Estelar">🌟</button>
          <button class="cb-sair" id="cb-cfg" aria-label="Configurações rápidas" title="Som, gráfico e velocidade">⚙️</button>
          <button class="cb-sair" id="cb-desistir" aria-label="Sair da batalha" title="Sair (conta como derrota)">⬅</button>
        </div>
      </div>
      <div class="cb-campo">
        <div class="cb-placa cb-placa-i">
          <div class="cb-mao-i" aria-hidden="true"></div>
          <div class="cb-lado cb-i">${[0,1,2].map(i=>slotHTML('i',i)).join('')}</div>
          <div class="cb-res" id="cb-res-i"></div>
          <button class="cb-cartas-i" id="cb-cartas-i" aria-label="Cartas do adversário" title="Cartas do adversário"></button>
        </div>
        <div class="cb-log" aria-live="polite" role="button" tabindex="0" title="Toque pra ver tudo o que aconteceu"></div>
        <div class="cb-placa cb-placa-j">
          <div class="cb-lado cb-j">${[0,1,2].map(i=>slotHTML('j',i)).join('')}</div>
          <div class="cb-res" id="cb-res-j"></div>
        </div>
      </div>
      <div class="cb-instr"></div>
      <div class="cb-acoes"></div>
      <div class="cb-mao"></div>
      <div class="cb-painel">
        <button class="cb-avatar" id="cb-avatar" aria-label="Você" title="Você"></button>
        <div class="cb-energia" aria-label="Energia"><span class="cb-en-ico"></span><div class="cb-en-barra"><div class="cb-en-preench"></div><b class="cb-en-num"></b></div></div>
        <span class="cb-pilha" title="Cartas no monte"></span>
        <button class="cb-fim-turno" id="cb-fim-turno">Encerrar<br>turno</button>
      </div>
      <div class="arena-fim oculto"></div>
      <div class="cb-folha oculto" role="dialog" aria-modal="true"></div>
    </div>`;
    corpo().querySelector('.cb').addEventListener('click',e=>{ const b=e.target.closest('[data-ficha]'); if(!b) return; e.stopPropagation(); abrirFicha(b.dataset.ficha[0],+b.dataset.ficha[1]); },true);
    corpo().querySelectorAll('.cb-slot').forEach(el=>{
      const ir=()=>tocarSlot(el.dataset.l[0],+el.dataset.l[1]);
      el.addEventListener('click',ir); el.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); ir(); } });
    });
    $b('#cb-fim-turno').addEventListener('click',encerrar);
    $b('#cb-desistir').addEventListener('click',desistir);
    $b('#cb-cfg').addEventListener('click',()=>abrirConfig(true));
    $b('#cb-dica').hidden = state.opcoes.dicas===false;
    $b('#cb-dica').addEventListener('click',darDica);
    $b('#cb-pocao').hidden = !!ctxLuta.tutorial;
    $b('#cb-pocao').addEventListener('click',abrirPocoes);
    $b('#cb-cartas-i').addEventListener('click',abrirCartasInimigo);
    const rg=$b('#cb-regra'); if(rg) rg.addEventListener('click',()=>{ const R=REGRAS[ctxLuta.f.regra]; abrirFolha(`${R.icone} ${R.nome}`,`<p>${R.desc}</p><p class="dica">Regra especial deste adversário. Vale a luta toda.</p>`); });
    if(ctxLuta.f.fala) mostrarFala(ctxLuta.f);
    $b('#cb-avatar').addEventListener('click',()=>{ const cl=B.classe.j&&CLASSES[B.classe.j];
      abrirFolha(`👤 ${state.avatar.nome||'Você'}`, cl?`<p><b>${cl.icone} ${cl.nome}</b></p><p>${cl.desc}</p><p class="dica">Cartas fora da sua classe mostram a % com que funcionam.</p>`:'<p>Luta do tutorial: sem classe.</p>'); });
    const lg=$b('.cb-log'); lg.addEventListener('click',abrirHistorico);
    lg.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); abrirHistorico(); } });
  }

  /* ---- desenha o campo a partir de uma "foto" do motor ---- */
  function pintarCampo(est){
    for(const lado of ['j','i']) est[lado].forEach((u,i)=>{
      const el=corpo().querySelector(`[data-l="${lado}${i}"]`); if(!el) return;
      if(!u){ el.innerHTML=''; delete el.dataset.id; return; }
      if(el.dataset.id!==u.id){ // gato novo no slot: monta de novo (senão só atualiza, pra figurinha animada não reiniciar)
        const c=gatoPorId(u.id);
        el.dataset.id=u.id;
        el.innerHTML=`<button class="cb-info" data-ficha="${lado}${i}" aria-label="Ver ficha de ${c.nome}" title="Ver ficha">i</button>${molduraHTML(c,false)}<span class="cb-nome">${c.nome}</span>
          <div class="barra vida"><div class="barra-preench"></div></div><span class="cb-hp"></span><span class="cb-st"></span><span class="cb-eq"></span><span class="cb-escudo"></span>`;
      }
      el.querySelector('.barra-preench').style.width=Math.max(0,u.hp/u.max*100)+'%';
      el.querySelector('.cb-hp').textContent=`${u.hp}/${u.max}`;
      el.querySelector('.cb-st').textContent=u.st.join('');
      el.querySelector('.cb-eq').textContent=u.eq.map(id=>CARTAS[id].icone).join('');
      const esc=el.querySelector('.cb-escudo'); esc.textContent=u.escudo>0?'🛡️'+u.escudo:''; esc.hidden=!(u.escudo>0);
      el.classList.toggle('caido',u.hp<=0);
      el.classList.toggle('agiu',lado==='j' && u.agiu && u.hp>0);
    });
    if(est.cartas){ const ci=est.cartas.i;
      const cl=classeVistaI();
      $b('#cb-cartas-i').innerHTML=`${cl?`<span class="cb-cl-i" title="${cl.nome}">${cl.icone}</span>`:''}<img class="cb-verso mini" src="img/cartas/verso.jpg" alt="" /><b>${ci.mao}</b>`;
      const mi=$b('.cb-mao-i');
      if(mi.children.length!==ci.mao){ const antes=mi.children.length;
        mi.innerHTML=Array.from({length:ci.mao},(_,k)=>`<img class="cb-verso-i${k>=antes?' chega':''}" style="--k:${k-(ci.mao-1)/2};--d:${Math.max(0,k-antes)*70}ms" src="img/cartas/verso.jpg" alt="" />`).join(''); } }
    $b('#cb-res-j').textContent=est.rj?`🐱 reserva ×${est.rj}`:'';
    $b('#cb-res-i').textContent=est.ri?`🐱 reserva ×${est.ri}`:'';
    const enMax=Math.max(B.energiaTurno.j, est.en.j);
    if(!$b('.cb-en-ico').innerHTML){
      const cl=B.classe.j&&CLASSES[B.classe.j];
      $b('.cb-en-ico').innerHTML=!cl||B.classe.j==='guerreiro'?ICO('energia'):`<span class="cb-en-emo">${cl.rIco}</span>`;
      const av=$b('#cb-avatar'); av.style.setProperty('--cc',cl?cl.cor:'#777');
      av.innerHTML=`${rostoHTML(!ctxLuta.tutorial)}<span>${cl?cl.icone:'📘'}</span>`;
    }
    $b('.cb-en-preench').style.width=(est.en.j/enMax*100)+'%';
    $b('.cb-en-num').textContent=`${est.en.j}/${enMax}`;
    $b('.cb-pilha').innerHTML=`<img class="cb-verso" src="img/cartas/verso.jpg" alt="" /><b>${B.pilha.j.length}</b><span class="cb-cem" title="Cemitério: volta embaralhado quando o monte zerar">🪦${B.desc.j.length}</span>${B.exilio.j.length?`<span class="cb-cem" title="Exiladas usadas nesta luta">🌀${B.exilio.j.length}</span>`:''}`;
    $b('.cb-rodada').textContent=`Rodada ${Math.min(B.rodada,LIMITE_RODADAS)}/${LIMITE_RODADAS}`;
  }
  const flutuar=(el,txt,cls)=>{ const s=document.createElement('span'); s.className='flutua '+cls; s.textContent=txt; el.appendChild(s); setTimeout(()=>s.remove(),900); };
  /* investida: o atacante avança até o alvo e volta */
  function investida(elA,elT){
    const a=elA.getBoundingClientRect(), t=elT.getBoundingClientRect();
    const dx=(t.left+t.width/2)-(a.left+a.width/2), dy=(t.top+t.height/2)-(a.top+a.height/2);
    const d=Math.hypot(dx,dy)||1, k=Math.max(0,(d-a.height*.55)/d);   // para encostado no alvo
    const v=fatorVel(), dur=Math.max(160,460*v);
    elA.classList.add('investe');
    const an=elA.animate([
      {transform:'none'},
      {transform:`translate(${-dx*.06}px,${-dy*.06}px) scale(.95)`,offset:.22},
      {transform:`translate(${dx*k}px,${dy*k}px) scale(1.1) rotate(${dx>0?6:-6}deg)`,offset:.48},
      {transform:`translate(${dx*k*.85}px,${dy*k*.85}px) scale(1.05)`,offset:.6},
      {transform:'none'}],{duration:dur,easing:'cubic-bezier(.3,.7,.4,1)'});
    an.onfinish=an.oncancel=()=>elA.classList.remove('investe');
  }
  /* três riscos de garra por cima do alvo */
  function garra(el){
    const g=document.createElement('span'); g.className='cb-garra'; g.innerHTML='<i></i><i></i><i></i>';
    el.appendChild(g); setTimeout(()=>g.remove(),520);
    const m=el.querySelector('.moldura'); if(m) m.animate([{filter:'brightness(2.2) saturate(.3)'},{filter:'none'}],{duration:260});
  }
  function brilhoCura(el){
    const c=document.createElement('span'); c.className='cb-cura';
    c.innerHTML='<i></i><i></i><i></i><i></i><i></i>'; el.appendChild(c); setTimeout(()=>c.remove(),900);
  }
  const slotEl=r=>r&&r.idx>=0&&corpo().querySelector(`[data-l="${r.lado}${r.idx}"]`);

  /* ---- toca os eventos novos do motor, um por um ---- */
  function tocar(rapido){
    travado=true; atualizarControles();
    const logEl=corpo().querySelector('.cb-log');
    const passo=()=>{
      if(!logEl.isConnected) return; // a arena foi refeita (jogar de novo)
      if(visto>=B.ev.length){ travado=false; pintarCampo(Motor.foto(B)); atualizarControles(); if(B.fim) terminar(); return; }
      const p=B.ev[visto++];
      pintarCampo(p.est);
      const li=document.createElement('p'); li.innerHTML=p.txt; li.className='cb-l-'+(p.tipo||'');
      logEl.prepend(li); while(logEl.children.length>3) logEl.lastChild.remove();
      const elA=slotEl(p.ator), elT=slotEl(p.alvo);
      const ataque = (p.tipo==='golpe'||p.tipo==='erro') && elA && elT && elA!==elT;
      if(elA && !ataque){ elA.classList.remove('age'); void elA.offsetWidth; elA.classList.add('age'); }
      if(p.tipo==='erro'&&elT){ const desvio=()=>{ if(!elT.isConnected) return; elT.animate([{transform:'none'},{transform:'translateX(22px) rotate(8deg)',offset:.4},{transform:'none'}],{duration:Math.max(160,380*fatorVel())}); flutuar(elT,'errou!','erro'); };
        if(ataque) setTimeout(desvio,120*fatorVel()); else desvio(); }
      if(p.tipo==='golpe'&&elT){
        const impacto=()=>{ if(!elT.isConnected) return; elT.classList.remove('leva'); void elT.offsetWidth; elT.classList.add('leva'); garra(elT); flutuar(elT,'-'+p.valor,'dano'); Som.golpe(); vibrar(12); };
        if(ataque){ investida(elA,elT); setTimeout(impacto,210*fatorVel()); } else impacto();
      }
      if(p.tipo==='cura'&&elT){ brilhoCura(elT); flutuar(elT,'+'+p.valor,'cura'); Som.cura(); }
      if(p.tipo==='carta'){ Som.carta(); if(p.lado==='i'&&p.carta) revelar(p.carta); }
      if(p.tipo==='entra'&&elT){ elT.classList.remove('entra'); void elT.offsetWidth; elT.classList.add('entra'); }
      const doAdversario = p.lado==='i' || (p.ator&&p.ator.lado==='i') || (!rapido && p.tipo!=='turno');
      const ms = p.tipo==='turno' ? 700 : p.tipo==='inicio' ? 250 : doAdversario ? 760 : ataque ? 560 : 320;
      setTimeout(passo, ms*fatorVel());
    };
    passo();
  }

  /* fala de abertura do líder adversário (some sozinha ou com um toque) */
  function mostrarFala(f){
    const cb=corpo().querySelector('.cb'); if(!cb) return;
    const R=f.regra&&REGRAS[f.regra];
    const d=document.createElement('div'); d.className='cb-fala'+(f.chefe?' chefe':''); d.setAttribute('role','status');
    d.innerHTML=`<b>${f.chefe?'👑 ':''}${f.lider||'Adversário'}</b><p>“${f.fala}”</p>${R?`<small>${R.icone} <b>${R.nome}</b>: ${R.desc}</small>`:''}`;
    cb.appendChild(d);
    const tirar=()=>{ d.classList.add('sai'); setTimeout(()=>d.remove(),300); };
    d.addEventListener('click',tirar); setTimeout(tirar,(R?5200:3600));
  }
  /* carta do adversário: sai da mão dele virada e aparece por um instante */
  function revelar(id){
    const cb=corpo().querySelector('.cb'); if(!cb) return;
    cb.querySelectorAll('.cb-revela').forEach(e=>e.remove());
    const r=document.createElement('div'); r.className='cb-revela';
    r.style.setProperty('--dur',Math.round(1100*fatorVel())+'ms');
    r.innerHTML=`<div class="cb-revela-in">${cartaHTML(id,{efic:eficacia(B.classe.i,id)})}</div>`;
    cb.appendChild(r); setTimeout(()=>r.remove(),1200*fatorVel()+100);
  }
  /* o que o adversário já mostrou: só as cartas que você VIU ele jogar */
  const jogadasVistasI=()=>B.ev.slice(0,visto).filter(e=>e.tipo==='carta'&&e.lado==='i'&&e.carta).map(e=>e.carta);
  const classeVistaI=()=>{ const c=B.classe.i; return c && jogadasVistasI().some(id=>CARTAS[id].classe===c) ? CLASSES[c] : null; };
  function abrirCartasInimigo(){
    if(!B) return;
    const cl=classeVistaI(), usadas=jogadasVistasI(), cont={};
    usadas.forEach(id=>cont[id]=(cont[id]||0)+1);
    abrirFolha('🃏 Cartas do adversário',`
      <p>✋ Ele tem <b>${B.mao.i.length}</b> carta${B.mao.i.length===1?'':'s'} na mão, virada${B.mao.i.length===1?'':'s'} pra baixo.</p>
      <p>${cl?`Classe descoberta: <b>${cl.icone} ${cl.nome}</b>. ${cl.desc}`:'Classe: <b>❓</b> ainda não deu pra saber. Ela aparece quando ele jogar uma carta de classe.'}</p>
      <h4>Você já viu ele jogar</h4>
      ${usadas.length?`<div class="estelar-lista">${Object.entries(cont).map(([id,q])=>`<span class="estelar-chip">${CARTAS[id].icone} ${CARTAS[id].nome} ×${q}</span>`).join('')}</div>`:'<p class="vazio">Nada ainda.</p>'}
      <p class="dica">O baralho dele é segredo: o tamanho, o que tem no monte e o que ainda vem. Você só descobre vendo ele jogar.</p>`);
  }

  const fatorVel=()=>({rapida:.5, turbo:.22}[state.opcoes.velocidade]||1);

  /* ---- folha por cima da luta: histórico completo e ficha do gato ---- */
  function abrirFolha(titulo,html){
    const f=$b('.cb-folha'); if(!f) return;
    f.innerHTML=`<div class="cb-folha-painel"><div class="cb-folha-cab"><h3>${titulo}</h3><button class="cb-folha-x" aria-label="Fechar">✕</button></div><div class="cb-folha-corpo">${html}</div></div>`;
    f.classList.remove('oculto');
    const fechar=()=>{ f.classList.add('oculto'); f.innerHTML=''; };
    f.querySelector('.cb-folha-x').addEventListener('click',fechar);
    f.addEventListener('click',e=>{ if(e.target===f) fechar(); },{once:true});
    f.querySelector('.cb-folha-x').focus();
    Som.clique();
  }
  function abrirHistorico(){
    if(!B) return;
    const linhas=B.ev.slice(0,visto).filter(e=>e.txt).map(e=>e.tipo==='turno'
      ? `<li class="h-turno">${e.txt}</li>` : `<li class="cb-l-${e.tipo||''}">${e.txt}</li>`).reverse().join('');
    abrirFolha('📜 O que aconteceu',`<ul class="cb-historico">${linhas}</ul>`);
  }
  const NOME_EF={veneno:'🤢 Envenenado',furia:'🔥 Fúria (+{v} ataque)',fraco:'🥀 Enfraquecido (−{v} ataque)',medo:'😨 Com medo (−{v} defesa)',
    pena:'🪶 Distraído pela pena (−{v} defesa)',charme:'😍 Encantado (−{v} defesa)',lento:'🐌 Lento (−{v} velocidade)'};
  function abrirFicha(lado,i){
    const u=B&&B.campo[lado][i]; if(!u) return;
    const c=u.cat, atk=Motor.atkDe(u), def=Motor.defDe(B,u), vel=Motor.velDe(u);
    const dif=(v,b)=>v===b?'':` <small class="${v>b?'sobe':'desce'}">(${v>b?'+':''}${v-b})</small>`;
    const at=ATIVAS[c.id];
    const efs=[u.atordoado&&'💫 Atordoado: perde a próxima ação', u.hipnose&&'🌀 Hipnotizado', u.distraido&&'🧶 Distraído com o novelo', u.garras&&'🔪 Garras afiadas',
      ...Object.entries(u.ef).map(([k,e])=>NOME_EF[k]?NOME_EF[k].replace('{v}',e.v)+(e.r?` · ${e.r} rodada${e.r>1?'s':''}`:''):null)].filter(Boolean);
    const eqs=Object.keys(u.eq).map(id=>{ const k=CARTAS[id]; return `<li>${k.arte?`<img class="ico" src="${k.arte}" alt="" />`:k.icone} <b>${k.nome}</b> <small>${k.desc}</small></li>`; }).join('');
    abrirFolha(`${lado==='i'?'Inimigo':'Seu gato'}`,`
      <div class="ficha-cab">${molduraHTML(c,false)}<div><b class="ficha-nome">${c.nome}</b><small class="t-${c.raridade}">${RARIDADES[c.raridade].nome} · Nv ${u.nivel}</small>
        <div class="barra vida"><div class="barra-preench" style="width:${Math.max(0,u.hp/u.max*100)}%"></div></div><small>❤️ ${Math.max(0,u.hp)}/${u.max}${u.escudo>0?` · 🛡️ escudo ${u.escudo}`:''}</small></div></div>
      <div class="ficha-attrs"><span>⚔️ Ataque <b>${atk}</b>${dif(atk,u.atk)}</span><span>🛡️ Defesa <b>${def}</b>${dif(def,u.def)}</span><span>💨 Velocidade <b>${vel}</b>${dif(vel,u.vel)}</span><span>${u.agiu?'✔️ Já agiu':'⏳ Pode agir'}</span></div>
      ${c.hab?`<div class="ficha-sec"><h4>Passiva</h4><p>${c.hab}</p></div>`:''}
      ${at?`<div class="ficha-sec"><h4>Habilidade: ${NOME_ATIVA[at]}</h4><p>${DESC_ATIVA[at]}${u.cd>0?` <small>(recarga: ${u.cd} turno${u.cd>1?'s':''})</small>`:''}</p></div>`:''}
      <div class="ficha-sec"><h4>Equipamentos</h4>${eqs?`<ul class="ficha-eq">${eqs}</ul>`:'<p class="vazio-p">Nenhum.</p>'}</div>
      <div class="ficha-sec"><h4>Efeitos</h4>${efs.length?`<ul class="ficha-ef">${efs.map(e=>`<li>${e}</li>`).join('')}</ul>`:'<p class="vazio-p">Nenhum.</p>'}</div>`);
  }

  /* ---- 🌟 Gato Estelar na luta: simula as jogadas possíveis numa cópia da luta e sugere o melhor combo ---- */
  function valor(X){
    const p=(u)=>Math.max(0,u.hp)/u.max; let v=0;
    for(const u of X.todos.j){ v+=p(u)+(u.hp>0?.25:0)+Math.min(.6,u.escudo/u.max*.5)+Object.keys(u.eq).length*.22+(u.ef.furia?.15:0)+(u.garras?.15:0)+(u.ef.esquiva?.12:0); }
    for(const u of X.todos.i){ v-=1.3*p(u); if(u.hp<=0) v+=.6; else { if(u.atordoado) v+=.35; if(u.distraido) v+=.25; v+=(['fraco','medo','pena','charme','lento','veneno'].filter(k=>u.ef[k]).length)*.12; } }
    if(X.fim) v+=X.fim.venceu?100:-100;
    return v + X.energia.j*.13 + X.mao.j.length*.05;
  }
  function jogadas(X){
    const out=[], al=X.campo.j.filter(Motor.vivo), en=X.campo.i.filter(Motor.vivo);
    for(const u of al) if(Motor.podeAgir(X,u)){
      for(const t of en) out.push({f:Y=>Motor.patinha(Y,acha(Y,u),acha(Y,t)), txt:`${u.cat.nome}: 🐾 Patinha em ${t.cat.nome}`, foco:[rf(X,u),rf(X,t)]});
      if(Motor.ativaDe(X,u)&&!u.cd) for(const t of en) out.push({f:Y=>Motor.habilidade(Y,acha(Y,u),acha(Y,t)), txt:`${u.cat.nome}: habilidade ${NOME_ATIVA[Motor.ativaDe(X,u)]} em ${t.cat.nome}`, foco:[rf(X,u),rf(X,t)]});
    }
    const vistos=new Set();
    X.mao.j.forEach((id,i)=>{ if(vistos.has(id)) return; vistos.add(id); const c=CARTAS[id]; if(c.custo>X.energia.j) return;
      const ators=c.ator?al.filter(u=>c.naoGasta||Motor.podeAgir(X,u)):[null];
      const alvos=c.alvo==='inimigo'?en:c.alvo==='aliado'?al:[null];
      for(const a of ators) for(const t of alvos) out.push({f:Y=>Motor.jogarCarta(Y,Y.mao.j.indexOf(id),a&&acha(Y,a),t&&acha(Y,t)), carta:id,
        txt:`${c.icone} ${c.nome}${a?` com ${a.cat.nome}`:''}${t?` ${c.alvo==='inimigo'?'em':'no'} ${t.cat.nome}`:''}`, foco:[rf(X,a),rf(X,t)]}); });
    return out;
  }
  const rf=(X,u)=>u&&{l:u.lado,k:X.todos[u.lado].indexOf(u)};
  const acha=(Y,u)=>{ for(const l of ['j','i']){ const k=B.todos[l].indexOf(u); if(k>=0) return Y.todos[l][k]; } return null; };
  function melhorCombo(){
    const rnd=Math.random; Math.random=()=>.5; // simulação sem sorte: esquivas não acontecem, dano no meio da faixa
    const passos=[]; let X=structuredClone({...B,ev:[]}), base=valor(X);
    try{
      for(let n=0;n<8 && !X.fim;n++){
        let melhor=null;
        for(const j of jogadas(X)){
          const Y=structuredClone(X); const B0=B; B=X; // acha() procura no B atual
          let err; try{ err=j.f(Y); }catch(e){ err='x'; } B=B0;
          if(err) continue;
          const g=valor(Y)-base; if(!melhor||g>melhor.g) melhor={...j,g,Y};
        }
        if(!melhor||melhor.g<=.02) break;
        passos.push(melhor); X=melhor.Y; base=valor(X);
      }
    } finally { Math.random=rnd; }
    // cartas que dão energia vêm primeiro (liberam o resto do combo)
    return [...passos.filter(p=>['racao','banquete'].includes(p.carta)),...passos.filter(p=>!['racao','banquete'].includes(p.carta))];
  }
  function abrirPocoes(){
    if(!B||B.fim) return;
    const tem=Object.entries(POCOES).filter(([id])=>state.pocoes[id]>0);
    const pode=B.lado==='j'&&!travado&&!B.pocaoUsada;
    abrirFolha('🧪 Poções', tem.length ? `${pode?'':`<p class="dica">${B.pocaoUsada?'Você já usou uma poção neste turno.':'Espere a sua vez.'}</p>`}
      <div class="pocoes">${tem.map(([id,p])=>`<div class="pocao"><span class="pocao-ico">${pocaoIco(p)}</span><div><b>${p.nome} ×${state.pocoes[id]}</b><small>${p.desc}</small></div>
        <button class="btn-mini btn-lutar" data-usar="${id}" ${pode?'':'disabled'}>Usar</button></div>`).join('')}</div>
      <div class="pocao-alvos"></div>` : '<p class="vazio">Sem poções. Compre no 🛒 Mercadinho ou ganhe da 🧙 Bruxa nas cidades do mapa.</p>');
    const f=$b('.cb-folha');
    f.querySelectorAll('[data-usar]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.usar, P=POCOES[id];
      const usar=alvo=>{ const err=Motor.pocao(B,id,alvo); if(err){ toast(err,'erro'); return; }
        state.pocoes[id]--; salvar(); f.classList.add('oculto'); f.innerHTML=''; Som.cura(); sel={}; tocar(true); };
      if(P.alvo!=='aliado') return usar(null);
      const box=f.querySelector('.pocao-alvos');
      box.innerHTML=`<p class="dica">Em qual gato?</p><div class="pocao-gatos">${B.campo.j.map((u,i)=>Motor.vivo(u)?`<button class="cb-troca" data-pa="${i}">${molduraHTML(u.cat,false)}<small>${u.cat.nome}<br>${u.hp}/${u.max}</small></button>`:'').join('')}</div>`;
      box.querySelectorAll('[data-pa]').forEach(x=>x.addEventListener('click',()=>usar(B.campo.j[+x.dataset.pa])));
    }));
  }
  function darDica(){
    if(!B||B.fim||B.lado!=='j'||travado) return;
    const passos=melhorCombo();
    corpo().querySelectorAll('.tut-foco').forEach(e=>e.classList.remove('tut-foco'));
    if(!passos.length){ abrirFolha('🌟 Gato Estelar','<p class="estelar-fala">Miau… não vejo jogada boa agora. Pode <b>encerrar o turno</b>!</p>'); return; }
    const p0=passos[0];
    if(p0.carta){ const i=B.mao.j.indexOf(p0.carta); const el=corpo().querySelector(`.cb-mao [data-i="${i}"]`); if(el) el.classList.add('tut-foco'); }
    for(const r of p0.foco) if(r){ const k=B.campo[r.l].indexOf(B.todos[r.l][r.k]); const el=k>=0&&corpo().querySelector(`[data-l="${r.l}${k}"]`); if(el) el.classList.add('tut-foco'); }
    abrirFolha('🌟 Gato Estelar',`<p class="estelar-fala">Miau! ✨ Eu faria assim:</p>
      <ol class="estelar-passos">${passos.map(p=>`<li>${p.txt}</li>`).join('')}</ol>
      <p class="dica">Destaquei a primeira jogada. É só uma sugestão: a sorte (esquivas, críticos) pode mudar tudo!</p>`);
  }

  /* ---- seleção: o que o jogador está fazendo agora ---- */
  function instrucao(){
    if(B.fim) return '';
    if(travado) return B.lado==='i'?'Vez do adversário…':'';
    if(sel.carta!=null){
      const c=CARTAS[B.mao.j[sel.carta]];
      if(c.ator && !sel.ator) return `Qual gato usa <b>${c.nome}</b>?`;
      if(c.alvo==='inimigo') return `Escolha o inimigo: <b>${c.nome}</b>.`;
      if(c.alvo==='aliado') return `Em qual gato seu? <b>${c.nome}</b>`;
    }
    if(sel.trocar) return 'Escolha quem entra.';
    if(sel.ator) return sel.acao==='hab' ? 'Escolha o alvo da habilidade.' : 'Toque num inimigo: 🐾 Patinha (grátis).';
    if(!B.campo.j.some(u=>Motor.podeAgir(B,u))) return 'Todos agiram. Encerre o turno.';
    return 'Toque num gato seu pra atacar, ou numa carta.';
  }
  function atualizarControles(){
    if(!B || !corpo().querySelector('.cb')) return;
    const minhaVez=!travado && B.lado==='j' && !B.fim;
    $b('.cb-instr').innerHTML=instrucao();
    $b('#cb-fim-turno').disabled=!minhaVez;
    $b('#cb-fim-turno').classList.toggle('pulsa', minhaVez && !B.campo.j.some(u=>Motor.podeAgir(B,u)) && !B.mao.j.some(id=>CARTAS[id].custo<=B.energia.j));
    // destaque de alvos válidos
    corpo().querySelectorAll('.cb-slot').forEach(el=>el.classList.remove('valido','sel'));
    if(minhaVez){
      const validos=[];
      const c=sel.carta!=null?CARTAS[B.mao.j[sel.carta]]:null;
      if(c && c.ator && !sel.ator) B.campo.j.forEach((u,i)=>{ if(usa(c,u)) validos.push('j'+i); });
      else if(c && c.alvo==='aliado') B.campo.j.forEach((u,i)=>{ if(Motor.vivo(u)) validos.push('j'+i); });
      else if((c && c.alvo==='inimigo') || (sel.ator && !c && !sel.trocar)){
        const vs=(c&&c.tipo!=='ataque') ? B.campo.i.filter(Motor.vivo) : Motor.alvosValidos(B,'j');
        B.campo.i.forEach((u,i)=>{ if(vs.includes(u)) validos.push('i'+i); });
      }
      else if(!c && !sel.ator) B.campo.j.forEach((u,i)=>{ if(Motor.podeAgir(B,u)) validos.push('j'+i); });
      validos.forEach(k=>{ const el=corpo().querySelector(`[data-l="${k}"]`); if(el) el.classList.add('valido'); });
      if(sel.ator){ const el=corpo().querySelector(`[data-l="j${B.campo.j.indexOf(sel.ator)}"]`); if(el) el.classList.add('sel'); }
    }
    // barra de ações do gato escolhido
    const acoes=$b('.cb-acoes');
    if(minhaVez && sel.ator && sel.carta==null){
      const u=sel.ator, tipo=Motor.ativaDe(B,u), at=ATIVAS[u.cat.id];
      const res=B.reserva.j.filter(Motor.vivo);
      acoes.innerHTML=`<button class="cb-acao ${sel.acao!=='hab'&&!sel.trocar?'ativa':''}" data-acao="patinha">${ICO('patinha')} Patinha <small>grátis</small></button>`+
        (at?`<button class="cb-acao ${sel.acao==='hab'?'ativa':''}" data-acao="hab" ${(!tipo||u.cd>0)?'disabled':''} title="${tipo?DESC_ATIVA[tipo]:'Ninguém usou habilidade ainda'}">${ICO('habilidade')} ${tipo?NOME_ATIVA[tipo]:'Tática'} <small>${u.cd>0?u.cd+'⏳':'1⚡'}</small></button>`:'')+
        (res.length?`<button class="cb-acao ${sel.trocar?'ativa':''}" data-acao="trocar">${ICO('trocar')} Trocar <small>1⚡</small></button>`:'')+
        `<button class="cb-acao cancelar" data-acao="cancelar" aria-label="Cancelar">✕</button>`+
        (sel.trocar?`<div class="cb-trocas">${res.map(r=>`<button class="cb-troca" data-res="${B.reserva.j.indexOf(r)}">${molduraHTML(r.cat,false)}<small>${r.cat.nome}<br>${r.hp}/${r.max}</small></button>`).join('')}</div>`:'');
      acoes.querySelectorAll('[data-acao]').forEach(b=>b.addEventListener('click',()=>acaoBarra(b.dataset.acao)));
      acoes.querySelectorAll('[data-res]').forEach(b=>b.addEventListener('click',()=>executar(()=>Motor.trocar(B,sel.ator,B.reserva.j[+b.dataset.res]))));
    } else acoes.innerHTML='';
    // mão
    const mao=$b('.cb-mao');
    mao.innerHTML=B.mao.j.map((id,i)=>cartaHTML(id,{efic:Motor.eficacia(B.classe.j,id),custoOk:CARTAS[id].custo<=B.energia.j,attrs:`data-i="${i}" tabindex="0" role="button"`}).replace('class="carta-jogo ',`class="carta-jogo ${sel.carta===i?'escolhida ':''}`)).join('')
      || `<p class="cb-mao-vazia">${B.lado==='j'&&!B.fim?'Sem cartas na mão.':''}</p>`;
    mao.classList.toggle('travada',!minhaVez);
    leque(mao);
    animarCompra(mao);
    mao.querySelectorAll('[data-i]').forEach(el=>{ const ir=()=>tocarCarta(+el.dataset.i);
      el.addEventListener('click',ir); el.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); ir(); } }); });
    tutor();
  }
  /* mão em leque: cartas se sobrepõem pra caber, com leve giro, como numa mão de verdade */
  function leque(mao){
    const cs=[...mao.querySelectorAll('.carta-jogo')], n=cs.length; if(!n) return;
    const W=mao.clientWidth-28, cw=cs[0].offsetWidth||110; // offsetWidth ignora o giro
    const passo=n>1?Math.min(cw+8,(W-cw)/(n-1)):0;
    cs.forEach((el,i)=>{
      const meio=i-(n-1)/2;
      el.style.marginLeft=i?`${passo-cw}px`:'0';
      el.style.setProperty('--giro',`${meio*(passo<cw?2.5:1.2)}deg`);
      el.style.setProperty('--desce',`${meio*meio*2}px`);
      el.style.zIndex=el.classList.contains('escolhida')?20:i+1;
    });
  }
  addEventListener('resize',()=>{ const m=$b('.cb-mao'); if(m&&aberto) leque(m); });
  /* compra: cartas que não estavam na mão antes chegam voando do monte */
  let maoAntes=null, maoDe=null, compraDepois=0;
  function animarCompra(mao){
    if(maoDe!==B){ maoDe=B; maoAntes=null; }
    const atual=B.mao.j.slice(), resto=maoAntes?maoAntes.slice():[]; maoAntes=atual;
    if(!resto.length && !atual.length) return;
    const pilha=$b('.cb-pilha'), pr=pilha&&pilha.getBoundingClientRect();
    let n=0; const base=Math.max(0,compraDepois-Date.now());
    atual.forEach((id,i)=>{
      const k=resto.indexOf(id); if(k>=0){ resto.splice(k,1); return; }
      const el=mao.querySelector(`[data-i="${i}"]`); if(!el||!pr) return;
      const r=el.getBoundingClientRect();
      el.style.setProperty('--dx',`${pr.left+pr.width/2-(r.left+r.width/2)}px`);
      el.style.setProperty('--dy',`${pr.top+pr.height/2-(r.top+r.height/2)}px`);
      el.style.setProperty('--d',`${base+n++*80}ms`);
      el.classList.add('chega');
      el.addEventListener('animationend',()=>el.classList.remove('chega'),{once:true});
    });
  }
  /* descarte: o que sobrou na mão voa pro cemitério ao encerrar o turno */
  function animarDescarte(){
    const pilha=$b('.cb-pilha'); if(!pilha) return;
    const pr=pilha.getBoundingClientRect(), cs=$b('.cb-mao').querySelectorAll('.carta-jogo');
    if(cs.length) compraDepois=Date.now()+380+cs.length*40;
    maoAntes=[]; // a mão inteira vai pro cemitério: tudo que vier depois é compra nova
    corpo().querySelectorAll('.cb-fala').forEach(f=>f.remove());
    cs.forEach((el,i)=>{
      const r=el.getBoundingClientRect(), c=el.cloneNode(true);
      c.classList.add('cb-voa'); c.classList.remove('escolhida');
      Object.assign(c.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',margin:0,transitionDelay:i*40+'ms'});
      document.body.appendChild(c);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        c.style.transform=`translate(${pr.left+pr.width/2-(r.left+r.width/2)}px,${pr.top+pr.height/2-(r.top+r.height/2)}px) scale(.2) rotate(${(i%2?1:-1)*25}deg)`;
        c.style.opacity='0';
      }));
      setTimeout(()=>c.remove(),600+i*40);
    });
  }

  function acaoBarra(a){
    if(a==='cancelar') sel={};
    else if(a==='patinha'){ sel.acao='patinha'; sel.trocar=false; }
    else if(a==='trocar') sel.trocar=!sel.trocar;
    else if(a==='hab'){
      const tipo=Motor.ativaDe(B,sel.ator);
      if(tipo==='buque'||tipo==='dose'){ executar(()=>Motor.habilidade(B,sel.ator,null)); return; }
      sel.acao='hab'; sel.trocar=false;
    }
    Som.clique(); atualizarControles();
  }
  function executar(fn){ const err=fn(); if(err){ toast(err,'erro'); return false; } sel={}; tocar(true); return true; }

  function tocarCarta(i){
    if(travado||B.lado!=='j'||B.fim) return;
    if(sel.carta===i){ sel={}; atualizarControles(); return; }
    const c=CARTAS[B.mao.j[i]];
    if(c.custo>B.energia.j){ toast(`Precisa de ${c.custo} ⚡.`,'erro'); return; }
    Som.clique();
    const ator=sel.ator && usa(c,sel.ator) ? sel.ator : null;
    sel={carta:i, ator:c.ator?ator:null};
    if(c.ator && !sel.ator){ // um gato só pode agir? ele faz
      const p=B.campo.j.filter(u=>usa(c,u));
      if(!p.length){ sel={}; toast('Todos os seus gatos já agiram.','erro'); atualizarControles(); return; }
      if(p.length===1) sel.ator=p[0];
    }
    if(c.alvo==='nenhum' && (!c.ator || sel.ator)){ executar(()=>Motor.jogarCarta(B,i,sel.ator,null)); return; }
    atualizarControles();
  }
  function tocarSlot(lado,i){
    if(travado||B.lado!=='j'||B.fim) return;
    const u=B.campo[lado][i]; if(!Motor.vivo(u)) return;
    const c=sel.carta!=null?CARTAS[B.mao.j[sel.carta]]:null;
    if(lado==='j'){
      if(c && c.ator && !sel.ator){ if(!usa(c,u)) return toast('Esse gato já agiu.','erro');
        sel.ator=u; if(c.alvo==='nenhum') executar(()=>Motor.jogarCarta(B,sel.carta,u,null)); else { Som.clique(); atualizarControles(); } return; }
      if(c && c.alvo==='aliado'){ executar(()=>Motor.jogarCarta(B,sel.carta,null,u)); return; }
      if(c) sel={};
      if(sel.ator===u){ sel={}; atualizarControles(); return; }
      if(!Motor.podeAgir(B,u)){ toast(`${u.cat.nome} já agiu neste turno.`); return; }
      sel={ator:u, acao:'patinha'}; Som.clique(); atualizarControles(); return;
    }
    // tocou num inimigo
    if(c && c.alvo==='inimigo'){ if(c.ator && !sel.ator) return toast('Escolha antes qual gato ataca.','erro');
      executar(()=>Motor.jogarCarta(B,sel.carta,sel.ator,u)); return; }
    if(sel.ator){ executar(()=>sel.acao==='hab' ? Motor.habilidade(B,sel.ator,u) : Motor.patinha(B,sel.ator,u)); return; }
    // atalho: só um gato pode agir → tocar no inimigo já dá a patinha
    const p=B.campo.j.filter(x=>Motor.podeAgir(B,x));
    if(p.length===1){ executar(()=>Motor.patinha(B,p[0],u)); return; }
    toast('Primeiro toque num gato seu.');
  }
  function encerrar(){
    if(travado||B.lado!=='j'||B.fim) return;
    const podem=B.campo.j.filter(u=>Motor.podeAgir(B,u)).length;
    if(podem && !ctxLuta.tutorial && state.opcoes.confirmarFim!==false && !confirm(`Ainda ${podem>1?'há gatos que podem':'há um gato que pode'} atacar de graça (Patinha). Encerrar o turno mesmo assim?`)) return;
    sel={}; Som.clique(); animarDescarte(); Motor.encerrarTurno(B); tocar(false);
  }
  /* ---- tela própria: esconde o app; o botão voltar do celular = sair da luta ---- */
  let aberto=false, voltarFoco=null;
  function abrirTela(){
    if(aberto) return;
    aberto=true; voltarFoco=document.activeElement;
    document.body.classList.add('em-luta');
    arena.classList.remove('oculto'); arena.setAttribute('aria-hidden','false');
    window.scrollTo(0,0);
    try{ history.pushState({gatoLuta:1},''); }catch(e){}
  }
  function fecharTela(viaVoltar){
    if(!aberto) return;
    aberto=false;
    document.body.classList.remove('em-luta');
    arena.classList.add('oculto'); arena.setAttribute('aria-hidden','true');
    if(!viaVoltar && history.state && history.state.gatoLuta) history.back();
    if(voltarFoco&&voltarFoco.focus) voltarFoco.focus();
  }
  function sairPedindo(){ // sair no meio = derrota; retorna false se o jogador desistiu de sair
    if(B && !B.fim){ if(travado || !confirm('Sair agora conta como derrota. Sair mesmo?')) return false; B.fim={venceu:false,desistiu:true}; terminar(); }
    return true;
  }
  addEventListener('popstate',()=>{
    if(!aberto) return;
    if(!sairPedindo()){ try{ history.pushState({gatoLuta:1},''); }catch(e){} return; }
    fecharTela(true);
  });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && aberto && B && B.fim) fecharTela(); });

  function desistir(){
    if(B.fim){ fecharTela(); return; }
    if(travado) return;
    if(!confirm('Desistir desta luta? Conta como derrota.')) return;
    B.fim={venceu:false, desistiu:true}; B.ev.push({txt:'Você desistiu.',tipo:'fim',est:Motor.foto(B)}); tocar(true);
  }

  function terminar(){
    if(ctxLuta.encerrada) return; ctxLuta.encerrada=true;
    const {iFase,f,nivel}=ctxLuta, venceu=B.fim.venceu;
    if(ctxLuta.tutorial){ terminarTutorial(venceu); return; }
    if(ctxLuta.torre){ terminarTorre(venceu); return; }
    state.stats.batalhas++;
    let premio=null, primeira=false, estrelas=0;
    if(venceu){
      state.stats.vitorias++;
      primeira = iFase===state.campanha.fase;
      const premioNovo = primeira && iFase>=(state.campanha.premiada||0);
      premio = premioNovo ? {...f.premio} : {...PREMIO_REPETIR};
      premio.moedas=moedasDaFase(iFase,premioNovo);
      if(primeira) state.campanha.fase++;
      state.campanha.premiada=Math.max(state.campanha.premiada||0,state.campanha.fase);
      if(nivel>=f.nivel){ estrelas=estrelasDaLuta(); state.campanha.estrelas[iFase]=Math.max(state.campanha.estrelas[iFase]||0,estrelas); }
      darPremio(premio);
      if(premio.carta) encaixar(premio.carta);
    }
    const queimadas=queimar();
    // guarda a vida que sobrou (desmaiado = 0) e gasta uma luta da bênção
    for(const u of B.todos.j) setHp(u.cat.id, Math.max(0,u.hp)/u.max);
    if(ctxLuta.bencao) state.campanha.bencao=Math.max(0,state.campanha.bencao-1);
    const caidos=B.todos.j.filter(u=>u.hp<=0).map(u=>u.cat.nome);
    registrarFeitos(venceu,f);
    const ops = venceu ? ofertaCartas(Math.min(1,iFase/14), !!(f.chefe&&primeira)) : null;
    salvar();
    evento('batalha'); if(venceu) evento('vitoria');
    venceu ? (Som.vitoria(), vibrar([40,40,80]), primeira&&confete(f.chefe?'lendario':'epico')) : (Som.derrota(), vibrar(120));
    const box=corpo().querySelector('.arena-fim');
    box.className='arena-fim '+(venceu?'ganhou':'perdeu');
    box.innerHTML = (venceu
      ? `<h3>Vitória!</h3>${estrelas?`<p class="fim-estrelas">${estrelasHTML(estrelas)}</p>`:''}<p>${primeira?'Fase concluída! ':''}Prêmio: <b>${premioTexto(premio)}</b></p>${premio.carta?`<div class="fim-carta">${cartaHTML(premio.carta)}</div>`:''}${primeira&&iFase+1<CAMPANHA.length?`<p>Próxima fase liberada: <b>${CAMPANHA[iFase+1].nome}</b></p>`:''}${primeira&&iFase+1===CAMPANHA.length?'<p>Você zerou a campanha! 👑</p>':''}`
      : `<h3>Derrota…</h3><p>${B.fim.desistiu?'Fica pra próxima!':'Dica: equipe acessórios cedo, guarde a Lambida pra quem está quase caindo e use o Miado no inimigo mais forte.'}</p>`)
      + (queimadas.length?`<p class="fim-queima">🔥 Queimou: ${queimadas.map(id=>CARTAS[id].nome).join(', ')}</p>`:'')
      + (caidos.length?`<p class="fim-queima">😵 Desmaiou: ${caidos.join(', ')}. Cure no 🏨 Hotel.</p>`:'')
      + (ops?escolhaHTML(ops):'')
      + `<div class="fim-botoes ${ops?'oculto':''}"><button class="btn-mini" id="cb-denovo">🔁 Jogar de novo</button><button class="btn-mini" id="cb-sair" data-foco>Voltar</button></div>`;
    if(ops) ligarEscolha(box);
    $b('#cb-sair').addEventListener('click',()=>fecharTela());
    $b('#cb-denovo').addEventListener('click',()=>{
      if(state.baralho.length!==BARALHO_TAM){ fecharTela(); subAba='cartas'; render(); return; }
      if(lutar(iFase, nivel)===false) fecharTela();
    });
    $b('#cb-sair').focus();
    renderHUD(); render();
  }

  /* exiladas permanentes usadas somem da coleção */
  function queimar(){
    const q=B.queimadas.j;
    for(const id of q){ state.cartas[id]=Math.max(0,(state.cartas[id]||0)-1); if(!state.cartas[id]) delete state.cartas[id]; }
    if(q.length) arrumarBaralhos(); // só sai das exiladas se não sobrou cópia
    return q;
  }
  /* proezas da luta (viram conquistas) */
  function registrarFeitos(venceu,f){
    if(!venceu) return;
    const F=state.stats.feitos||(state.stats.feitos={}), C=state.stats.classesVenc||(state.stats.classesVenc={});
    if(f&&f.chefe) F.chefe=true;
    if(B.todos.j.every(u=>u.hp>0)) F.semPerdas=true;
    if(B.rodada<=3) F.relampago=true;
    const cl=B.classe.j;
    if(cl){ C[cl]=true; if(B.ev.filter(e=>e.tipo==='carta'&&e.lado==='j'&&e.carta&&CARTAS[e.carta].classe===cl).length>=5) F.classe5=true; }
  }

  /* ---- recompensa: escolha 1 de 3 cartas (t: 0 = começo, 1 = fim do jogo) ---- */
  function ofertaCartas(t,permanentes){
    const cl=state.avatar.classe;
    const peso={comum:55-35*t, raro:30, epico:12+16*t, lendario:3+10*t};
    const ok=id=>{ const c=CARTAS[id]; return (permanentes||c.exilio!=='permanente') && (!c.classe||c.classe===cl); };
    const ids=Object.keys(CARTAS).filter(ok);
    const sortear=pool=>{ let r=Math.random()*pool.reduce((a,id)=>a+peso[CARTAS[id].rar],0); for(const id of pool){ r-=peso[CARTAS[id].rar]; if(r<=0) return id; } return pool[pool.length-1]; };
    const out=[];
    const daClasse=ids.filter(id=>cl&&CARTAS[id].classe===cl); if(daClasse.length) out.push(sortear(daClasse));
    while(out.length<3){ const pool=ids.filter(x=>!out.includes(x)); if(!pool.length) break; out.push(sortear(pool)); }
    return out.sort(()=>Math.random()-.5);
  }
  const PULAR_RACAO=3;
  function escolhaHTML(ops){
    return `<div class="fim-escolha"><p><b>Escolha uma carta</b> pra levar:</p>
      <div class="fim-opcoes">${ops.map(id=>`<button class="fim-op" data-pega="${id}" aria-label="${CARTAS[id].nome}">${cartaHTML(id,{qtd:state.cartas[id]||0,efic:eficacia(state.avatar.classe,id)})}</button>`).join('')}</div>
      <button class="btn-link fim-pular" data-pega="">Pular (+${PULAR_RACAO} 🍖)</button></div>`;
  }
  function ligarEscolha(box,depois){
    box.querySelectorAll('[data-pega]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.pega, esc=box.querySelector('.fim-escolha');
      if(id){ state.cartas[id]=(state.cartas[id]||0)+1; encaixar(id); Som.ganho(CARTAS[id].rar);
        esc.innerHTML=`<p>Levou <b>${CARTAS[id].icone} ${CARTAS[id].nome}</b>! ${state.baralho.includes(id)||state.exiladas.includes(id)?'Já entrou no seu baralho.':'Está na aba Cartas.'}</p>`; }
      else { state.racao+=PULAR_RACAO; Som.moeda(); esc.innerHTML=`<p>Pulou: +${PULAR_RACAO} 🍖</p>`; }
      salvar(); renderHUD();
      const bt=box.querySelector('.fim-botoes'); if(bt) bt.classList.remove('oculto');
      if(depois) depois();
      const f=box.querySelector('[data-foco]'); if(f) f.focus();
    }));
  }

  /* ================================================================ Torre da Lua
     7 andares seguidos com o mesmo time. A vida não volta sozinha entre as lutas;
     depois de cada vitória tem uma fogueira: descansar, afiar uma carta ou vasculhar. */
  const TORRE_ANDARES=7;
  const torreAberta=()=>Math.max(state.campanha.fase,state.campanha.premiada||0)>=3;
  function gerarTorre(){
    const pool=r=>CATS.filter(c=>c.raridade===r&&!c.evento).map(c=>c.id);
    const usados=new Set(), pega=r=>{ const p=pool(r).filter(id=>!usados.has(id)); const id=p[Math.floor(Math.random()*p.length)]; usados.add(id); return id; };
    const RAR=[['comum','raro','comum'],['raro','comum','raro'],['raro','raro','epico'],['epico','raro','raro'],['epico','epico','raro'],['epico','epico','lendario'],['lendario','epico','lendario']];
    const DECK=[1,3,4,6,8,11,14], FORCA=[.8,.85,.88,.9,.92,.95,.95];
    const regras=Object.keys(REGRAS);
    return RAR.map((rs,a)=>{ usados.clear();
      return { inimigos:rs.map(pega), reservas:a>=5?[pega('raro'),pega('epico')]:a>=3?[pega('raro')]:[], deck:DECK[a], forca:FORCA[a],
        regra:(a===3||a===6)?regras[Math.floor(Math.random()*regras.length)]:null }; });
  }
  function torreHTML(){
    if(!torreAberta()) return `<div class="torre-card trav"><span class="torre-ico">🔒</span><div><b>Torre da Lua</b><small>Abre depois da fase 3.</small></div></div>`;
    const T=state.torre;
    if(!T.ativa) return `<div class="torre-card"><span class="torre-ico">🗼</span><div><b>Torre da Lua</b><small>${TORRE_ANDARES} lutas seguidas com o mesmo time. A vida não volta entre os andares, mas tem fogueira no caminho. Recorde: ${T.recorde||0}/${TORRE_ANDARES}${T.vitorias?` · topo ×${T.vitorias}`:''}</small></div><button class="btn-mini btn-lutar" id="torre-subir">Subir</button></div>`;
    const A=T.andares[T.andar], R=A.regra&&REGRAS[A.regra];
    return `<div class="torre-card ativa"><span class="torre-ico">🗼</span><div><b>Torre da Lua · andar ${T.andar+1}/${TORRE_ANDARES}${T.andar===TORRE_ANDARES-1?' 👑':''}</b>
      <div class="torre-time">${T.time.map(id=>{ const c=gatoPorId(id), h=T.hp[id]??1; return `<span class="${h<=0?'caido':''}" title="${c.nome}">${molduraHTML(c,false,true)}<i style="--h:${Math.max(0,h)*100}%"></i></span>`; }).join('')}</div>
      <div class="fase-inim">${[...A.inimigos,...A.reservas].map(id=>molduraHTML(gatoPorId(id),false,true)).join('')}</div>
      ${R?`<small class="fase-regra">${R.icone} <b>${R.nome}</b>: ${R.desc}</small>`:''}
      ${Object.keys(T.melhor).length?`<small>⚒️ Afiadas: ${Object.entries(T.melhor).map(([id,v])=>`${CARTAS[id].nome} +${v}`).join(', ')}</small>`:''}</div>
      <div class="torre-bts"><button class="btn-mini btn-lutar" id="torre-lutar">Lutar</button><button class="btn-link" id="torre-sair">Abandonar</button></div></div>`;
  }
  function ligarTorre(box){
    const sub=box.querySelector('#torre-subir');
    if(sub) sub.addEventListener('click',()=>{
      if(!state.avatar.classe){ toast('Escolha sua classe antes de lutar.','erro'); subAba='voce'; render(); return; }
      if(state.baralho.length!==BARALHO_TAM){ toast(`Monte um baralho de ${BARALHO_TAM} cartas primeiro.`,'erro'); subAba='cartas'; render(); return; }
      const deck=deckValido(); if(!deck.length) return;
      Object.assign(state.torre,{ativa:true, andar:0, time:[...deck], hp:{}, melhor:{}, andares:gerarTorre()}); salvar(); lutarTorre(); });
    const lu=box.querySelector('#torre-lutar'); if(lu) lu.addEventListener('click',lutarTorre);
    const sa=box.querySelector('#torre-sair'); if(sa) sa.addEventListener('click',()=>{ if(!confirm('Abandonar a subida? O progresso da torre se perde.')) return; state.torre.ativa=false; salvar(); render(); });
  }
  function lutarTorre(){
    const T=state.torre; if(!T.ativa) return;
    Som.destravar();
    const a=T.andar, A=T.andares[a], nv=Math.max(1,nivelMedio());
    const timeJ=T.time.map(id=>{ const h=T.hp[id]??1; return {cat:gatoPorId(id), nivel:nivelDoGato(id), hp:h<=0?.1:h}; });
    const timeI=[...A.inimigos,...A.reservas].map(id=>({cat:gatoPorId(id), nivel:nv}));
    arrumarBaralhos();
    const bi=baralhoDaFase(A.deck), mel={...state.melhorias};
    for(const [id,v] of Object.entries(T.melhor)) mel[id]=Math.min(MELHORIA_MAX+1,(mel[id]||0)+v);
    const chefe=a===TORRE_ANDARES-1;
    B=Motor.criar({timeJ, timeI, baralhoJ:[...state.baralho,...state.exiladas], baralhoI:bi.cartas, classeI:bi.classe, regraI:A.regra, forcaI:A.forca, energiaI:ENERGIA_TURNO, classeJ:state.avatar.classe, melhoriasJ:mel});
    const lider=gatoPorId(A.inimigos[0]);
    ctxLuta={torre:true, nivel:nv, f:{nome:`Torre · andar ${a+1}`, chefe, regra:A.regra, lider:lider.nome, fala:chefe?'Ninguém chega ao topo da torre. Ninguém.':a===0?'Subindo a torre? Começa por mim.':null}};
    sel={}; visto=0; travado=false;
    montarArena(); abrirTela(); tocar(true);
  }
  function terminarTorre(venceu){
    const T=state.torre, a=T.andar;
    state.stats.batalhas++; if(venceu) state.stats.vitorias++;
    const queimadas=queimar();
    for(const u of B.todos.j) T.hp[u.cat.id]=Math.max(0,u.hp)/u.max;
    registrarFeitos(venceu,ctxLuta.f);
    let html='', ops=null;
    if(venceu){
      const premio={racao:3+2*a}; darPremio(premio);
      T.andar++; T.recorde=Math.max(T.recorde||0,T.andar);
      if(T.andar>=TORRE_ANDARES){
        T.ativa=false; T.vitorias=(T.vitorias||0)+1; const grande={energia:12,racao:20}; darPremio(grande);
        ops=ofertaCartas(1,true);
        html=`<h3>Topo da Torre! 🗼</h3><p>Prêmio: <b>${premioTexto(premio)}</b> + <b>${premioTexto(grande)}</b></p>${escolhaHTML(ops)}`;
      } else {
        html=`<h3>Andar ${a+1} vencido!</h3><p>Prêmio: <b>${premioTexto(premio)}</b></p>
          <div class="fogueira"><p>🔥 <b>Fogueira</b>: escolha uma coisa antes de subir.</p>
            <button class="fog-op" data-fog="descansar"><b>🛌 Descansar</b><small>Todo o time cura 40% da vida (nocauteados voltam com 40%).</small></button>
            <button class="fog-op" data-fog="afiar"><b>⚒️ Afiar</b><small>Uma carta do baralho fica +1 nível até o fim da subida.</small></button>
            <button class="fog-op" data-fog="vasculhar"><b>🍖 Vasculhar</b><small>Acha +8 de ração.</small></button>
            <div class="fog-afiar oculto"></div></div>`;
      }
    } else {
      T.ativa=false; T.recorde=Math.max(T.recorde||0,T.andar);
      html=`<h3>Fim da subida</h3><p>Você chegou ao andar <b>${a+1}</b> de ${TORRE_ANDARES}. Recorde: ${T.recorde}.</p>`;
    }
    salvar();
    evento('batalha'); if(venceu) evento('vitoria');
    venceu ? (Som.vitoria(), vibrar([40,40,80]), !T.ativa&&confete('lendario')) : (Som.derrota(), vibrar(120));
    const box=corpo().querySelector('.arena-fim');
    box.className='arena-fim '+(venceu?'ganhou':'perdeu');
    const fog=venceu&&T.ativa;
    box.innerHTML=html + (queimadas.length?`<p class="fim-queima">🔥 Queimou: ${queimadas.map(id=>CARTAS[id].nome).join(', ')}</p>`:'')
      + `<div class="fim-botoes ${fog||ops?'oculto':''}">${T.ativa?'<button class="btn-mini btn-lutar" id="cb-proximo">⬆️ Próximo andar</button>':''}<button class="btn-mini" id="cb-sair" data-foco>Voltar ao mapa</button></div>`;
    if(ops) ligarEscolha(box);
    const fim=()=>{ box.querySelector('.fim-botoes').classList.remove('oculto'); salvar(); const f=box.querySelector('#cb-proximo')||box.querySelector('#cb-sair'); f.focus(); };
    box.querySelectorAll('[data-fog]').forEach(b=>b.addEventListener('click',()=>{
      const op=b.dataset.fog, fg=box.querySelector('.fogueira');
      if(op==='descansar'){ for(const id of T.time){ const h=T.hp[id]??1; T.hp[id]=Math.min(1,Math.max(0,h)+.4); } Som.cura(); fg.innerHTML='<p>🛌 O time descansou: +40% de vida.</p>'; fim(); }
      if(op==='vasculhar'){ state.racao+=8; Som.moeda(); renderHUD(); fg.innerHTML='<p>🍖 Achou +8 de ração.</p>'; fim(); }
      if(op==='afiar'){
        const ids=[...new Set([...state.baralho,...state.exiladas])].filter(id=>melhoravel(id)&&((state.melhorias[id]||0)+(T.melhor[id]||0))<MELHORIA_MAX+1);
        const af=fg.querySelector('.fog-afiar'); af.classList.remove('oculto');
        af.innerHTML=ids.length?`<div class="fog-cartas">${ids.map(id=>`<button class="fim-op" data-afia="${id}">${cartaHTML(id)}</button>`).join('')}</div>`:'<p>Nenhuma carta pra afiar.</p>';
        af.querySelectorAll('[data-afia]').forEach(c=>c.addEventListener('click',()=>{ const id=c.dataset.afia; T.melhor[id]=(T.melhor[id]||0)+1; Som.ganho('epico'); fg.innerHTML=`<p>⚒️ <b>${CARTAS[id].nome}</b> ficou mais forte até o fim da subida.</p>`; fim(); }));
      }
    }));
    $b('#cb-sair').addEventListener('click',()=>fecharTela());
    const pr=$b('#cb-proximo'); if(pr) pr.addEventListener('click',lutarTorre);
    renderHUD(); render();
  }

  function terminarTutorial(venceu){
    const primeira = venceu && !state.tutorialFeito;
    if(primeira){ state.tutorialFeito=true; darPremio(PREMIO_TUTORIAL); salvar(); }
    venceu ? (Som.vitoria(), vibrar([40,40,80]), primeira&&confete('epico')) : (Som.derrota(), vibrar(120));
    const box=corpo().querySelector('.arena-fim');
    box.className='arena-fim '+(venceu?'ganhou':'perdeu');
    box.innerHTML=(venceu
      ? `<h3>Tutorial completo!</h3><p>${primeira?`Prêmio: <b>${premioTexto(PREMIO_TUTORIAL)}</b>`:'Mandou bem!'}</p><p>Agora monte seu time na aba 🐱 Time e encare a campanha.</p>`
      : `<h3>Quase!</h3><p>${B.fim.desistiu?'Volte quando quiser.':'Dica: ataque sempre o mesmo inimigo pra derrubar rápido, e cure quem está com pouca vida.'}</p>`)
      + `<div class="fim-botoes"><button class="btn-mini" id="cb-denovo">🔁 Refazer tutorial</button><button class="btn-mini" id="cb-sair" data-foco>Voltar</button></div>`;
    $b('#cb-sair').addEventListener('click',()=>fecharTela());
    $b('#cb-denovo').addEventListener('click',lutarTutorial);
    $b('#cb-sair').focus();
    renderHUD(); render();
  }

  return { render, tutorial:lutarTutorial, autoDeck, autoBaralho, get luta(){ return B; } };
})();
