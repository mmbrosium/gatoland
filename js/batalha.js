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
    const abas=[['campanha','🗺️ Mapa'],['voce',`${state.avatar.rosto||'👤'} Você${state.avatar.classe?'':' ⚠️'}`],['time','🐱 Time'],['cartas',`🃏 Cartas${nB!==BARALHO_TAM?' ⚠️':''}`]];
    el.innerHTML=`<nav class="sub-abas" role="tablist">${abas.map(([id,t])=>`<button class="sub-aba ${subAba===id?'ativa':''}" data-sub="${id}" role="tab" aria-selected="${subAba===id}">${t}</button>`).join('')}</nav>
      <div id="sub-conteudo"></div>`;
    el.querySelectorAll('[data-sub]').forEach(b=>b.addEventListener('click',()=>{ subAba=b.dataset.sub; Som.clique(); render(); }));
    ({campanha:renderMapa, voce:renderVoce, time:renderTime, cartas:renderCartas, loja:renderLoja})[subAba]($b('#sub-conteudo'));
  }

  function renderTime(box){
    const deck=state.deck, meus=meusGatos();
    const slot=i=>{ const c=deck[i]&&gatoPorId(deck[i]);
      return c ? `<button class="slot" data-tirar="${c.id}" aria-label="Tirar ${c.nome} do time">${molduraHTML(c,false)}<span>${c.nome}<small>Nv${nivelDoGato(c.id)}</small></span></button>`
               : `<div class="slot vazio-slot"><div class="moldura"></div><span>vazio</span></div>`; };
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>Seu time</h3><button class="btn-mini" id="btn-auto">Auto</button></div>
        <div class="slots">${[0,1,2].map(slot).join('')}</div>
        <div class="reservas-tit">Reservas <small>entram quando alguém cai (ou troque por 1 ⚡)</small></div>
        <div class="slots slots-res">${[3,4].map(slot).join('')}</div>
        <p class="dica">Toque num gato abaixo pra pôr ou tirar do time (${deck.length}/${CONFIG.tamanhoDeck}). Os 3 primeiros começam em campo.</p>
        <div class="minis">${meus.map(c=>`<button class="mini ${deck.includes(c.id)?'no-deck':''}" data-por="${c.id}" aria-pressed="${deck.includes(c.id)}" aria-label="${c.nome}, nível ${nivelDoGato(c.id)}">
          ${molduraHTML(c,false)}<small>Nv${nivelDoGato(c.id)}</small></button>`).join('')}</div>
      </div>`;
    box.querySelector('#btn-auto').addEventListener('click',()=>{ autoDeck(); Som.clique(); render(); });
    box.querySelectorAll('[data-tirar]').forEach(b=>b.addEventListener('click',()=>{ state.deck=state.deck.filter(id=>id!==b.dataset.tirar); salvar(); Som.clique(); render(); }));
    box.querySelectorAll('[data-por]').forEach(b=>b.addEventListener('click',()=>{
      const id=b.dataset.por;
      if(state.deck.includes(id)) state.deck=state.deck.filter(x=>x!==id);
      else if(state.deck.length<CONFIG.tamanhoDeck) state.deck.push(id);
      else { toast('Time cheio! Tire um gato antes.'); return; }
      salvar(); Som.clique(); render(); }));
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
        <p class="dica">Ganhe cartas vencendo fases, no baú das missões e na loja. A 🐾 Patinha (1 ⚡) não é carta: todo gato sempre pode usar.</p>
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
  const ROSTOS=['🧑','👩','👨','🧒','👧','🧔','👵','🧙','🥷','🧝','🧛','🤠'];
  function renderVoce(box){
    const a=state.avatar, cl=a.classe&&CLASSES[a.classe];
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>Você</h3><small>o dono dos gatos</small></div>
        <div class="av-topo"><div class="av-rosto" style="--cc:${cl?cl.cor:'#777'}">${a.rosto}<span>${cl?cl.icone:'?'}</span></div>
          <div class="av-info"><input id="av-nome" class="av-nome" maxlength="16" placeholder="Seu nome" value="${(a.nome||'').replace(/"/g,'&quot;')}" aria-label="Seu nome" />
          <small>${cl?`${cl.nome} · recurso: ${cl.rIco} ${cl.recurso}`:'Escolha uma classe abaixo'}</small></div></div>
        <p class="dica">Rosto (provisório, a arte de verdade vem depois):</p>
        <div class="av-rostos">${ROSTOS.map(r=>`<button class="av-r ${r===a.rosto?'ativo':''}" data-rosto="${r}">${r}</button>`).join('')}</div>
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
    box.querySelectorAll('[data-rosto]').forEach(b=>b.addEventListener('click',()=>{ a.rosto=b.dataset.rosto; salvar(); Som.clique(); render(); }));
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
        <div class="bloco-cab"><h3>Lojinha</h3><span class="saldo">🍖 ${state.racao}</span></div>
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

  /* ------------------------------------------------------------ 🗺️ MAPA: fases + cidades (loja, ferreiro, boticário) */
  const CIDADES=[
    {nome:'Vila do Começo',   icone:'🏡', depois:-1, predios:['loja']},
    {nome:'Vila do Bigode',   icone:'🏘️', depois:2,  predios:['loja','ferreiro']},
    {nome:'Porto das Sardinhas',icone:'⚓', depois:5, predios:['loja','ferreiro','boticario']},
    {nome:'Cidadela da Lua',  icone:'🏰', depois:8,  predios:['loja','ferreiro','boticario']},
  ];
  const PREDIOS={ loja:{nome:'Loja',icone:'🛒',desc:'Cartas e baú surpresa'}, ferreiro:{nome:'Ferreiro',icone:'⚒️',desc:'Melhora suas cartas'}, boticario:{nome:'Boticário',icone:'⚗️',desc:'Poções pra levar na luta'} };
  let mapaSel=null; // null | {cidade:i, predio}
  let faseAberta=null;
  function renderMapa(box){
    if(mapaSel) return renderCidade(box);
    const feitas=state.campanha.fase;
    const nos=[];
    CIDADES.forEach((c,ci)=>{ if(c.depois===-1) nos.push({cidade:ci}); });
    CAMPANHA.forEach((f,i)=>{ nos.push({fase:i}); CIDADES.forEach((c,ci)=>{ if(c.depois===i) nos.push({cidade:ci}); }); });
    const lado=k=>['centro','dir','centro','esq'][k%4];
    box.innerHTML=`<div class="bloco mapa-bloco">
        <div class="bloco-cab"><h3>Mapa</h3><small>${Math.min(feitas,CAMPANHA.length)}/${CAMPANHA.length} fases</small></div>
        ${tutorialCard()}
        ${state.baralho.length===BARALHO_TAM?'':`<p class="aviso-b">⚠️ Seu baralho tem ${state.baralho.length}/${BARALHO_TAM} cartas. <button class="btn-mini" id="ir-cartas">Arrumar</button></p>`}
        <ol class="mapa">${nos.map((n,k)=>{
          if(n.cidade!=null){ const c=CIDADES[n.cidade], aberta=feitas>c.depois;
            return `<li class="no no-cidade ${lado(k)} ${aberta?'':'trav'}"><button class="no-bt" data-cidade="${n.cidade}" ${aberta?'':'disabled'}><span class="no-ico">${aberta?c.icone:'🔒'}</span><b>${c.nome}</b><small>${c.predios.map(p=>PREDIOS[p].icone).join(' ')}</small></button></li>`; }
          const i=n.fase, f=CAMPANHA[i], venc=i<feitas, prox=i===feitas, trav=i>feitas;
          return `<li class="no no-fase ${lado(k)} ${venc?'venc':''} ${prox?'prox':''} ${trav?'trav':''}">
            <button class="no-bt" data-no-fase="${i}" ${trav?'disabled':''}><span class="no-ico">${trav?'🔒':venc?'✔️':f.chefe?'👑':'⚔️'}</span><b>${i+1}. ${f.nome}</b><small>nível ${f.nivel}${prox?' · próxima!':''}</small></button>
            ${faseAberta===i&&!trav?`<div class="no-det">${faseDet(f,i)}</div>`:''}</li>`; }).join('')}</ol>
      </div>`;
    ligarTutorial(box);
    const ir=box.querySelector('#ir-cartas'); if(ir) ir.addEventListener('click',()=>{ subAba='cartas'; render(); });
    box.querySelectorAll('[data-cidade]').forEach(b=>b.addEventListener('click',()=>{ mapaSel={cidade:+b.dataset.cidade, predio:null}; Som.clique(); render(); }));
    box.querySelectorAll('[data-no-fase]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.noFase; faseAberta=faseAberta===i?null:i; Som.clique(); render(); }));
    ligarLutar(box);
    const p=box.querySelector('.no.prox'); if(p && faseAberta==null) setTimeout(()=>p.scrollIntoView({block:'center',behavior:'smooth'}),60);
  }
  function faseDet(f,i){
    const venc=i<state.campanha.fase, nm=nivelMedio();
    const premio = venc ? premioTexto(PREMIO_REPETIR) : premioTexto(f.premio);
    const inim=[...f.inimigos,...(f.reservas||[])];
    const bi=baralhoDaFase(i), cl=bi.classe&&CLASSES[bi.classe];
    return `<small>${f.reservas?`+${f.reservas.length} reserva${f.reservas.length>1?'s':''} · `:''}prêmio: ${premio}</small>
      <small class="fase-bar">🃏 Baralho de ${bi.cartas.length} cartas · ${cl?`${cl.icone} ${cl.nome}`:'sem classe'}</small>
      <div class="fase-inim">${inim.map(id=>molduraHTML(gatoPorId(id),false)).join('')}</div>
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
    const c=CIDADES[mapaSel.cidade], pr=mapaSel.predio;
    box.innerHTML=`<div class="bloco cidade">
        <div class="bloco-cab"><h3>${c.icone} ${c.nome}</h3><span class="saldo">🍖 ${state.racao}</span></div>
        <div class="cidade-bt"><button class="btn-mini" id="cid-voltar">↩ Mapa</button>
          ${c.predios.map(p=>`<button class="predio ${pr===p?'ativo':''}" data-predio="${p}"><span>${PREDIOS[p].icone}</span><b>${PREDIOS[p].nome}</b><small>${PREDIOS[p].desc}</small></button>`).join('')}</div>
      </div><div id="predio-conteudo"></div>`;
    box.querySelector('#cid-voltar').addEventListener('click',()=>{ mapaSel=null; Som.clique(); render(); });
    box.querySelectorAll('[data-predio]').forEach(b=>b.addEventListener('click',()=>{ mapaSel.predio=b.dataset.predio; Som.clique(); render(); }));
    const alvo=box.querySelector('#predio-conteudo');
    if(pr==='loja') renderLoja(alvo);
    else if(pr==='ferreiro') renderFerreiro(alvo);
    else if(pr==='boticario') renderBoticario(alvo);
    else alvo.innerHTML=`<p class="dica cidade-dica">Escolha um lugar pra visitar.</p>`;
  }
  function renderFerreiro(box){
    const ids=Object.keys(CARTAS).filter(id=>state.cartas[id]&&melhoravel(id));
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>⚒️ Ferreiro</h3><span class="saldo">🍖 ${state.racao}</span></div>
        <p class="dica">Cada melhoria deixa o efeito da carta <b>25% mais forte</b> (até +2), em todas as cópias. Equipamentos não melhoram.</p>
        ${ids.length?`<div class="lista-cartas">${ids.map(id=>{ const lv=state.melhorias[id]||0, pr=lv<MELHORIA_MAX?PRECO_MELHORIA[CARTAS[id].rar][lv]:null;
          return `<div class="linha-carta">${cartaHTML(id,{qtd:state.cartas[id]})}
            ${pr!=null?`<button class="btn-mini btn-comprar" data-melhorar="${id}" ${state.racao<pr?'disabled':''}>${'+'.repeat(lv+1)} · ${pr} 🍖</button>`:'<span class="max-ok">Máximo ✔️</span>'}</div>`; }).join('')}</div>`
          :'<p class="vazio">Você não tem cartas que dê pra melhorar.</p>'}
      </div>`;
    box.querySelectorAll('[data-melhorar]').forEach(b=>b.addEventListener('click',()=>{ const id=b.dataset.melhorar, lv=state.melhorias[id]||0, pr=PRECO_MELHORIA[CARTAS[id].rar][lv];
      if(state.racao<pr||lv>=MELHORIA_MAX) return; state.racao-=pr; state.melhorias[id]=lv+1; salvar(); Som.ganho('epico'); vibrar(30);
      toast(`⚒️ <b>${CARTAS[id].nome}${'+'.repeat(lv+1)}</b> saiu da forja!`); renderHUD(); render(); }));
  }
  function renderBoticario(box){
    box.innerHTML=`<div class="bloco">
        <div class="bloco-cab"><h3>⚗️ Boticário</h3><span class="saldo">🍖 ${state.racao}</span></div>
        <p class="dica">Poções vão com você pra luta (botão 🧪). Uma por turno; usou, acabou.</p>
        <div class="pocoes">${Object.entries(POCOES).map(([id,p])=>`<div class="pocao"><span class="pocao-ico"><img src="${p.arte}" alt="${p.icone}" /></span><div><b>${p.nome}</b><small>${p.desc}</small><small class="pocao-tem">Você tem: ${state.pocoes[id]||0}</small></div>
          <button class="btn-mini btn-comprar" data-pocao="${id}" ${state.racao<p.preco?'disabled':''}>${p.preco} 🍖</button></div>`).join('')}</div>
      </div>`;
    box.querySelectorAll('[data-pocao]').forEach(b=>b.addEventListener('click',()=>{ const id=b.dataset.pocao, p=POCOES[id]; if(state.racao<p.preco) return;
      state.racao-=p.preco; state.pocoes[id]=(state.pocoes[id]||0)+1; salvar(); Som.moeda(); toast(`Comprou ${p.icone} <b>${p.nome}</b>`); renderHUD(); render(); }));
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
    const timeJ=deck.map(id=>({cat:gatoPorId(id), nivel:nivelDoGato(id)}));
    const timeI=[...f.inimigos,...(f.reservas||[])].map(id=>({cat:gatoPorId(id), nivel}));
    arrumarBaralhos();
    const bi=baralhoDaFase(iFase);
    B=Motor.criar({timeJ, timeI, baralhoJ:[...state.baralho,...state.exiladas], baralhoI:bi.cartas, classeI:bi.classe, forcaI:f.forca||1, energiaI:f.energia||ENERGIA_TURNO, classeJ:state.avatar.classe, melhoriasJ:{...state.melhorias}});
    ctxLuta={iFase,nivel,f}; sel={}; visto=0; travado=false;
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
    {pos:'baixo', txt:'Agora toque num inimigo: é a <b>Patinha</b>, o ataque básico. Custa 1 ⚡.', foco:'.cb-placa-i', feito:()=>golpeiJa()||B.rodada>1},
    {pos:'cima', txt:'Essa barra é sua <b>energia</b> ⚡. Você ganha 3 por turno, e cada ação ou carta gasta um pouco.', foco:'.cb-energia', ok:true},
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
        <div class="cb-titulo"><span class="cb-fase">${ctxLuta.f.nome}${ctxLuta.f.chefe?' 👑':''}${MODO_DEV?' <small class="cb-dev">🧪 dev</small>':''}</span><small>${ctxLuta.tutorial?'':`<span class="cb-nv">Nv ${ctxLuta.nivel}</span> · `}<span class="cb-rodada"></span></small></div>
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
    $b('#cb-avatar').addEventListener('click',()=>{ const cl=B.classe.j&&CLASSES[B.classe.j];
      abrirFolha(`${state.avatar.rosto} ${state.avatar.nome||'Você'}`, cl?`<p><b>${cl.icone} ${cl.nome}</b></p><p>${cl.desc}</p><p class="dica">Cartas fora da sua classe mostram a % com que funcionam.</p>`:'<p>Luta do tutorial: sem classe.</p>'); });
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
      const cl=B.classe.i&&CLASSES[B.classe.i];
      $b('#cb-cartas-i').innerHTML=`${cl?`<span class="cb-cl-i" title="${cl.nome}">${cl.icone}</span>`:''}<img class="cb-verso mini" src="img/cartas/verso.jpg" alt="" /><b>${ci.pilha}</b><span class="cb-cem">🪦${ci.desc}</span>${ci.exilio?`<span class="cb-cem">🌀${ci.exilio}</span>`:''}`;
      const mi=$b('.cb-mao-i');
      if(mi.children.length!==ci.mao){ mi.innerHTML=Array.from({length:ci.mao},(_,k)=>`<img class="cb-verso-i" style="--k:${k-(ci.mao-1)/2}" src="img/cartas/verso.jpg" alt="" />`).join(''); } }
    $b('#cb-res-j').textContent=est.rj?`🐱 reserva ×${est.rj}`:'';
    $b('#cb-res-i').textContent=est.ri?`🐱 reserva ×${est.ri}`:'';
    const enMax=Math.max(B.energiaTurno.j, est.en.j);
    if(!$b('.cb-en-ico').innerHTML){
      const cl=B.classe.j&&CLASSES[B.classe.j];
      $b('.cb-en-ico').innerHTML=!cl||B.classe.j==='guerreiro'?ICO('energia'):`<span class="cb-en-emo">${cl.rIco}</span>`;
      const av=$b('#cb-avatar'); av.style.setProperty('--cc',cl?cl.cor:'#777');
      av.innerHTML=`${ctxLuta.tutorial?'🧑':state.avatar.rosto}<span>${cl?cl.icone:'📘'}</span>`;
    }
    $b('.cb-en-preench').style.width=(est.en.j/enMax*100)+'%';
    $b('.cb-en-num').textContent=`${est.en.j}/${enMax}`;
    $b('.cb-pilha').innerHTML=`<img class="cb-verso" src="img/cartas/verso.jpg" alt="" /><b>${B.pilha.j.length}</b><span class="cb-cem" title="Cemitério: volta embaralhado quando o monte zerar">🪦${B.desc.j.length}</span>${B.exilio.j.length?`<span class="cb-cem" title="Exiladas usadas nesta luta">🌀${B.exilio.j.length}</span>`:''}`;
    $b('.cb-rodada').textContent=`Rodada ${Math.min(B.rodada,LIMITE_RODADAS)}/${LIMITE_RODADAS}`;
  }
  const flutuar=(el,txt,cls)=>{ const s=document.createElement('span'); s.className='flutua '+cls; s.textContent=txt; el.appendChild(s); setTimeout(()=>s.remove(),900); };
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
      if(elA){ elA.classList.remove('age'); void elA.offsetWidth; elA.classList.add('age'); }
      if(p.tipo==='golpe'&&elT){ elT.classList.remove('leva'); void elT.offsetWidth; elT.classList.add('leva'); flutuar(elT,'-'+p.valor,'dano'); Som.golpe(); vibrar(12); }
      if(p.tipo==='cura'&&elT){ flutuar(elT,'+'+p.valor,'cura'); Som.cura(); }
      if(p.tipo==='erro'&&elT) flutuar(elT,'errou!','erro');
      if(p.tipo==='carta'){ Som.carta(); if(p.lado==='i'&&p.carta) revelar(p.carta); }
      if(p.tipo==='entra'&&elT){ elT.classList.remove('entra'); void elT.offsetWidth; elT.classList.add('entra'); }
      const doAdversario = p.lado==='i' || (p.ator&&p.ator.lado==='i') || (!rapido && p.tipo!=='turno');
      const ms = p.tipo==='turno' ? 700 : p.tipo==='inicio' ? 250 : doAdversario ? 700 : 320;
      setTimeout(passo, ms*fatorVel());
    };
    passo();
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
  function abrirCartasInimigo(){
    if(!B) return;
    const cl=B.classe.i&&CLASSES[B.classe.i];
    const usadas=[...B.desc.i,...B.mesa.i,...B.exilio.i], cont={};
    usadas.forEach(id=>cont[id]=(cont[id]||0)+1);
    const total=B.pilha.i.length+B.mao.i.length+usadas.length;
    abrirFolha('🃏 Cartas do adversário',`
      <p>${cl?`Classe: <b>${cl.icone} ${cl.nome}</b>. ${cl.desc}`:'Esse adversário não tem classe: cartas de classe funcionam pela metade pra ele.'}</p>
      <p>Baralho de <b>${total}</b> cartas: ✋ ${B.mao.i.length} na mão · 📚 ${B.pilha.i.length} no monte · 🪦 ${B.desc.i.length} no cemitério${B.mesa.i.length?` · ${B.mesa.i.length} equipada${B.mesa.i.length>1?'s':''}`:''}${B.exilio.i.length?` · 🌀 ${B.exilio.i.length} exilada${B.exilio.i.length>1?'s':''}`:''}.</p>
      <h4>Já jogou nesta luta</h4>
      ${usadas.length?`<div class="estelar-lista">${Object.entries(cont).map(([id,q])=>`<span class="estelar-chip">${CARTAS[id].icone} ${CARTAS[id].nome} ×${q}</span>`).join('')}</div>`:'<p class="vazio">Nada ainda.</p>'}
      <p class="dica">A mão dele fica virada pra baixo, como a sua fica pra ele. Quando ele joga uma carta, ela aparece por um instante.</p>`);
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
      <div class="pocoes">${tem.map(([id,p])=>`<div class="pocao"><span class="pocao-ico"><img src="${p.arte}" alt="${p.icone}" /></span><div><b>${p.nome} ×${state.pocoes[id]}</b><small>${p.desc}</small></div>
        <button class="btn-mini btn-lutar" data-usar="${id}" ${pode?'':'disabled'}>Usar</button></div>`).join('')}</div>
      <div class="pocao-alvos"></div>` : '<p class="vazio">Sem poções. Compre no ⚗️ Boticário das cidades do mapa.</p>');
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
    if(sel.ator) return sel.acao==='hab' ? 'Escolha o alvo da habilidade.' : 'Toque num inimigo: 🐾 Patinha (1 ⚡).';
    if(!B.campo.j.some(u=>Motor.podeAgir(B,u))) return 'Todos agiram. Encerre o turno.';
    return 'Toque num gato seu pra atacar, ou numa carta.';
  }
  function atualizarControles(){
    if(!B || !corpo().querySelector('.cb')) return;
    const minhaVez=!travado && B.lado==='j' && !B.fim;
    $b('.cb-instr').innerHTML=instrucao();
    $b('#cb-fim-turno').disabled=!minhaVez;
    $b('#cb-fim-turno').classList.toggle('pulsa', minhaVez && (B.energia.j<1 || !B.campo.j.some(u=>Motor.podeAgir(B,u))));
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
      acoes.innerHTML=`<button class="cb-acao ${sel.acao!=='hab'&&!sel.trocar?'ativa':''}" data-acao="patinha">${ICO('patinha')} Patinha <small>1⚡</small></button>`+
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
    if(podem && B.energia.j>=1 && !ctxLuta.tutorial && state.opcoes.confirmarFim!==false && !confirm(`Ainda ${podem>1?'há gatos que podem':'há um gato que pode'} agir e sobrou ${B.energia.j} ⚡. Encerrar o turno mesmo assim?`)) return;
    sel={}; Som.clique(); Motor.encerrarTurno(B); tocar(false);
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
    state.stats.batalhas++;
    let premio=null, primeira=false;
    if(venceu){
      state.stats.vitorias++;
      primeira = iFase===state.campanha.fase;
      premio = primeira ? {...f.premio} : {...PREMIO_REPETIR};
      if(!primeira && Math.random()<.15) premio.carta=cartaAleatoria(); // de vez em quando cai uma carta
      if(primeira) state.campanha.fase++;
      darPremio(premio);
      if(premio.carta) encaixar(premio.carta);
    }
    const queimadas=B.queimadas.j;
    for(const id of queimadas){ // exilada permanente usada: some da coleção
      state.cartas[id]=Math.max(0,(state.cartas[id]||0)-1); if(!state.cartas[id]) delete state.cartas[id];
    }
    if(queimadas.length) arrumarBaralhos(); // só sai das exiladas se não sobrou cópia
    salvar();
    evento('batalha'); if(venceu) evento('vitoria');
    venceu ? (Som.vitoria(), vibrar([40,40,80]), primeira&&confete(f.chefe?'lendario':'epico')) : (Som.derrota(), vibrar(120));
    const box=corpo().querySelector('.arena-fim');
    box.className='arena-fim '+(venceu?'ganhou':'perdeu');
    box.innerHTML = (venceu
      ? `<h3>Vitória!</h3><p>${primeira?'Fase concluída! ':''}Prêmio: <b>${premioTexto(premio)}</b></p>${premio.carta?`<div class="fim-carta">${cartaHTML(premio.carta)}</div>`:''}${primeira&&iFase+1<CAMPANHA.length?`<p>Próxima fase liberada: <b>${CAMPANHA[iFase+1].nome}</b></p>`:''}${primeira&&iFase+1===CAMPANHA.length?'<p>Você zerou a campanha! 👑</p>':''}`
      : `<h3>Derrota…</h3><p>${B.fim.desistiu?'Fica pra próxima!':'Dica: equipe acessórios cedo, guarde a Lambida pra quem está quase caindo e use o Miado no inimigo mais forte.'}</p>`)
      + (queimadas.length?`<p class="fim-queima">🔥 Queimou: ${queimadas.map(id=>CARTAS[id].nome).join(', ')}</p>`:'')
      + `<div class="fim-botoes"><button class="btn-mini" id="cb-denovo">🔁 Jogar de novo</button><button class="btn-mini" id="cb-sair" data-foco>Voltar</button></div>`;
    $b('#cb-sair').addEventListener('click',()=>fecharTela());
    $b('#cb-denovo').addEventListener('click',()=>{
      if(state.baralho.length!==BARALHO_TAM){ fecharTela(); subAba='cartas'; render(); return; }
      lutar(iFase, nivel);
    });
    $b('#cb-sair').focus();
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
