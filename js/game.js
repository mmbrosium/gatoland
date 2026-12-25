/* =========================================================================
   GATOLAND — interface: roleta, GatoPédia, diário, missões, conquistas
   Ordem dos scripts: dados.js → estado.js → efeitos.js → game.js → batalha.js
   ========================================================================= */

const $ = s => document.querySelector(s);

/* =========================================================== sorteio */
function sortearRaridade(minimo){
  const ids=ORDEM_RARIDADE.slice(minimo?ORDEM_RARIDADE.indexOf(minimo):0);
  const total=ids.reduce((a,id)=>a+RARIDADES[id].peso,0);
  let roll=Math.random()*total;
  for(const id of ids){ roll-=RARIDADES[id].peso; if(roll<=0) return id; }
  return ids[0];
}
function sortearGato(minimo){
  const rar=sortearRaridade(minimo);
  const pool=CATS.filter(c=>c.raridade===rar && gatoDisponivel(c));
  const lista=pool.length ? pool : CATS.filter(gatoDisponivel);
  return lista[Math.floor(Math.random()*lista.length)];
}
function gatoVisual(){ const l=CATS.filter(gatoDisponivel); return l[Math.floor(Math.random()*l.length)]; }
function epicoOuMais(rar){ return rar==='epico'||rar==='lendario'; }

function registrarGanho(gato){
  state.stats.giros++;
  state.pity = epicoOuMais(gato.raridade) ? 0 : state.pity+1;
  let r;
  if(!state.colecao[gato.id]){
    state.colecao[gato.id]={copias:1,novo:true};
    r={gato,duplicata:false,racaoGanha:0};
  }else{
    state.colecao[gato.id].copias+=1;
    const racaoGanha=RARIDADES[gato.raridade].racao;
    state.racao+=racaoGanha; state.stats.duplicatas++;
    r={gato,duplicata:true,racaoGanha};
  }
  salvar();
  evento('giro');
  if(r.duplicata) evento('duplicata');
  if(gato.raridade!=='comum') evento('raroMais');
  return r;
}

/* =========================================================== UI base */
const trilho=$('#trilho'), janela=document.querySelector('.roleta-janela');
const btnGirar=$('#btn-girar'), btnTrocar=$('#btn-trocar');
const aviso=$('#aviso'), resultado=$('#resultado');
let girando=false;

/* leve: sem a cópia borrada do fundo (a foto já cobre o círculo). Usar em grades com muitos gatos:
   o blur em dezenas de imagens (e nas animadas, a cada quadro) derrubava o fps no celular. */
function molduraHTML(cat, bloqueado, leve){
  const cls = bloqueado ? '' : 'r-'+cat.raridade;
  const alt = bloqueado ? 'Gato não descoberto' : cat.nome;
  // miniaturas de gato animado usam o pôster parado (img/mini/): dezenas de animações juntas pesam no celular
  // gato não descoberto: nem baixa a foto (é só um vulto escuro com "?"; com centenas de gatos isso pesava muito)
  if(bloqueado) return `<div class="moldura vulto${leve?' leve':''}" role="img" aria-label="${alt}"></div>`;
  const src = leve && cat.anim ? cat.img.replace('img/','img/mini/') : cat.img;
  return `<div class="moldura ${cls}${leve?' leve':''}">`+
           (leve?'':`<img class="moldura-bg" src="${src}" alt="" aria-hidden="true" loading="lazy" decoding="async" />`)+
           `<img class="moldura-fg" src="${src}" alt="${escapar(alt)}" loading="lazy" decoding="async" />`+
         `</div>`;
}
function statsInline(a){
  return `<span title="Ataque">⚔️${a.atk}</span><span title="Defesa">🛡️${a.def}</span>`+
         `<span title="Velocidade">💨${a.vel}</span><span title="Vida">❤️${a.vida}</span>`;
}

/* ---- abas ---- */
function irParaAba(nome){
  document.querySelectorAll('.aba').forEach(b=>{ const on=b.dataset.aba===nome; b.classList.toggle('ativa',on); b.setAttribute('aria-selected',on); });
  document.querySelectorAll('.painel').forEach(p=>p.classList.toggle('ativo', p.id==='aba-'+nome));
  window.scrollTo({top:0,behavior:'smooth'});
  if(nome==='batalha' && typeof Batalha!=='undefined') Batalha.render();
}
document.querySelectorAll('.aba').forEach(btn=>btn.addEventListener('click',()=>{ Som.clique(); irParaAba(btn.dataset.aba); }));

/* ---- modais: abrir/fechar com foco preso dentro (acessibilidade) ---- */
const pilhaModais=[];
function abrirModal(el){
  el.classList.remove('oculto'); el.setAttribute('aria-hidden','false');
  el.style.zIndex=pilhaModais.length?String(60+pilhaModais.length*2):''; // modal aberto por cima de outro fica na frente
  pilhaModais.push({el, voltar:document.activeElement});
  const alvo=el.querySelector('[data-foco]')||el.querySelector('button,[href],[tabindex="0"]');
  if(alvo) setTimeout(()=>alvo.focus(),30);
}
function fecharModal(el){
  if(el.classList.contains('oculto')) return;
  el.classList.add('oculto'); el.setAttribute('aria-hidden','true');
  const i=pilhaModais.findIndex(m=>m.el===el);
  if(i>=0){ const m=pilhaModais.splice(i,1)[0]; if(m.voltar&&m.voltar.focus) m.voltar.focus(); }
}
document.addEventListener('keydown',e=>{
  const topo=pilhaModais[pilhaModais.length-1];
  if(e.key==='Escape' && topo){
    // no meio de uma luta, Esc não fecha a arena (usa o Desistir)
    if(topo.el.id==='arena' && typeof Batalha!=='undefined' && Batalha.luta && !Batalha.luta.fim) return;
    fecharModal(topo.el); return; }
  if(e.key==='Tab' && topo){
    const f=[...topo.el.querySelectorAll('button:not([disabled]),[href],input,[tabindex="0"]')].filter(x=>x.offsetParent!==null);
    if(!f.length) return;
    const ini=f[0], fim=f[f.length-1];
    if(e.shiftKey && document.activeElement===ini){ e.preventDefault(); fim.focus(); }
    else if(!e.shiftKey && document.activeElement===fim){ e.preventDefault(); ini.focus(); }
  }
});
document.querySelectorAll('[data-fechar-modal]').forEach(el=>el.addEventListener('click',()=>fecharModal(el.closest('.gaveta,.figura'))));
/* torna um elemento "clicável" também pelo teclado */
function clicavel(el, fn, rotulo){
  el.tabIndex=0; el.setAttribute('role','button'); if(rotulo) el.setAttribute('aria-label',rotulo);
  el.addEventListener('click',fn);
  el.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } });
}

/* =========================================================== render */
function render(){ renderHUD(); renderColecao(); renderMissoes(); }
function renderHUD(){
  regenerarEnergia();
  $('#energia-valor').textContent=state.energia;
  $('#energia-max').textContent=CONFIG.energiaMax;
  $('#energia-barra').style.width=Math.min(100,state.energia/CONFIG.energiaMax*100)+'%';
  $('#racao-valor').textContent=state.racao;
  $('#total-gatos').textContent=CATS.filter(c=>!c.evento||state.colecao[c.id]||gatoDisponivel(c)).length;
  $('#coletados').textContent=Object.keys(state.colecao).length;

  const t=$('#energia-timer');
  if(state.energia>=CONFIG.energiaMax){ t.textContent= state.energia>CONFIG.energiaMax ? 'acima do teto' : 'cheia'; }
  else{ const ms=msProximaEnergia(); t.textContent=`+1 em ${Math.floor(ms/60000)}:${String(Math.floor(ms%60000/1000)).padStart(2,'0')}`; }

  const especial=state.giroEspecial>0;
  btnGirar.classList.toggle('especial',especial);
  btnGirar.disabled=girando||(!especial&&state.energia<CONFIG.custoGiro);
  if(!girando) btnGirar.textContent= especial ? `GIRO ESPECIAL ✨ (${state.giroEspecial})`
                                      : state.energia<CONFIG.custoGiro ? 'SEM ENERGIA' : `GIRAR (−${CONFIG.custoGiro} ⚡)`;
  btnTrocar.disabled=girando||state.racao<CONFIG.racaoPorEnergia||state.energia>=CONFIG.energiaMax;
  btnTrocar.title=`Troca ${CONFIG.racaoPorEnergia} ração por 1 ⚡`;

  const faltam=CONFIG.pityEpico-state.pity;
  $('#pity').innerHTML= faltam<=1 ? '✨ <b>Próximo giro: Épico ou melhor garantido!</b>'
                                   : `Épico ou melhor garantido em até <b>${faltam}</b> giros`;
  const novos=Object.values(state.colecao).filter(c=>c.novo).length;
  const sel=$('#selo-novos'); sel.textContent=novos; sel.hidden=!novos;
  const prontas=state.missoes.lista.filter(m=>m.prog>=missaoDef(m.id).meta&&!m.resgatada).length;
  const sm=$('#selo-missoes'); sm.textContent=prontas; sm.hidden=!prontas;
}

/* =========================================================== GatoPédia */
const filtroPedia={ver:'todos', rar:'', ordem:'', busca:''};
const semAcento=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function cartaPediaHTML(c){
  const t=state.colecao[c.id];
  if(!t) return `${molduraHTML(c,true)}
          <div class="carta-topo"><span class="carta-nome">???</span></div>
          <div class="carta-rar b-${c.raridade}">${RARIDADES[c.raridade].nome}</div>
          <p class="carta-desc">Gire pra descobrir este gato.</p>`;
  const nv=nivelDoGato(c.id);
  return `${t.novo?'<span class="selo-novo">NOVO!</span>':''}
          ${molduraHTML(c,false,true)}
          <div class="carta-topo"><span class="carta-nome">${c.nome}</span><span class="selo-copias">${t.copias}x · Nv${nv}</span></div>
          <div class="carta-rar b-${c.raridade}">${RARIDADES[c.raridade].nome}</div>
          <div class="carta-stats">${statsInline(attrsNoNivel(c,nv))}</div>
          <p class="carta-desc">${c.desc}</p>`;
}
function passaFiltro(c){
  const t=state.colecao[c.id], f=filtroPedia;
  if(f.rar && c.raridade!==f.rar) return false;
  if(f.ver==='meus' && !t) return false;
  if(f.ver==='novos' && !(t&&t.novo)) return false;
  if(f.ver==='faltando' && t) return false;
  // busca pelo nome só acha gato já descoberto (não estraga a surpresa)
  if(f.busca && !(t && semAcento(c.nome).includes(f.busca))) return false;
  return true;
}
function renderFiltros(){
  const novos=Object.values(state.colecao).filter(c=>c.novo).length;
  $('#f-novos').textContent=novos||'';
  $('#f-vertodos').hidden=!novos;
  document.querySelectorAll('#filtros [data-ver]').forEach(b=>b.classList.toggle('ativo',b.dataset.ver===filtroPedia.ver));
  document.querySelectorAll('#filtros [data-rar]').forEach(b=>b.classList.toggle('ativo',b.dataset.rar===filtroPedia.rar));
  $('#f-ordem').value=filtroPedia.ordem;
}
function renderColecao(){
  const wrap=$('#colecao'); wrap.innerHTML='';
  $('#titulo-jogador').textContent = state.titulo ? '« '+state.titulo+' »' : '';
  renderFiltros();
  let grupos;
  if(filtroPedia.ordem){
    // ordenado: uma grade só, do maior pro menor (os não descobertos vão pro fim)
    const val=c=>{ const t=state.colecao[c.id]; if(!t) return -1; const nv=nivelDoGato(c.id);
      return filtroPedia.ordem==='nivel' ? nv*1000+t.copias : attrsNoNivel(c,nv)[filtroPedia.ordem]; };
    const lista=CATS.filter(c=>gatoDisponivel(c)||state.colecao[c.id]).filter(passaFiltro).sort((x,y)=>val(y)-val(x));
    const rot=$('#f-ordem').selectedOptions[0].textContent;
    grupos=[{id:'ordem', nome:'Ordenado por '+rot.replace(/^\S+\s/,''), gatos:lista}];
  }else{
    grupos=ORDEM_RARIDADE.map(rar=>({id:rar, nome:RARIDADES[rar].nome, gatos:CATS.filter(c=>c.raridade===rar&&!c.evento)}));
    for(const [ev,e] of Object.entries(EVENTOS)){
      const gs=CATS.filter(c=>c.evento===ev && (state.colecao[c.id]||eventoAtivo(ev)));
      if(gs.length) grupos.push({id:'evento', nome:'Evento: '+e.nome+(eventoAtivo(ev)?' (até '+e.fim.split('-').reverse().join('/')+')':''), gatos:gs});
    }
    grupos.forEach(g=>{ g.total=g.gatos.length; g.tem=g.gatos.filter(c=>state.colecao[c.id]).length; g.gatos=g.gatos.filter(passaFiltro); });
  }
  let mostrados=0;
  for(const g of grupos){
    if(!g.gatos.length) continue;
    mostrados+=g.gatos.length;
    const grupo=document.createElement('div');
    const cont = g.total!=null ? `${g.tem}/${g.total}` : `${g.gatos.length}`;
    grupo.innerHTML=`<div class="pedia-grupo-titulo t-${g.id}">${escapar(g.nome)} <span class="cont">· ${cont}</span></div>`;
    const grid=document.createElement('div'); grid.className='pedia-grid';
    for(const c of g.gatos){
      const t=state.colecao[c.id];
      const carta=document.createElement('article');
      carta.className=`carta ${t?'r-'+c.raridade:'bloqueado'}`;
      carta.innerHTML=cartaPediaHTML(c);
      clicavel(carta,()=>abrirGaveta(c.id), t?c.nome:'Gato não descoberto, '+RARIDADES[c.raridade].nome);
      grid.appendChild(carta);
    }
    grupo.appendChild(grid); wrap.appendChild(grupo);
  }
  if(!mostrados){
    const msg={novos:'Nenhum gato novo por enquanto. Gire a roleta! 🎰', faltando:'Você já tem todos desse jeito! 🎉', meus:'Nenhum gato aqui ainda.'}[filtroPedia.ver]||'Nenhum gato com esse filtro.';
    wrap.innerHTML=`<p class="pedia-vazio">${msg}</p>`;
  }
  renderConquistas();
}
document.querySelectorAll('#filtros [data-ver]').forEach(b=>b.addEventListener('click',()=>{ Som.clique(); filtroPedia.ver=b.dataset.ver; renderColecao(); }));
document.querySelectorAll('#filtros [data-rar]').forEach(b=>b.addEventListener('click',()=>{ Som.clique(); filtroPedia.rar=b.dataset.rar; renderColecao(); }));
$('#f-ordem').addEventListener('change',e=>{ filtroPedia.ordem=e.target.value; renderColecao(); });
let buscaTimer=0;
$('#f-busca').addEventListener('input',e=>{ clearTimeout(buscaTimer); buscaTimer=setTimeout(()=>{ filtroPedia.busca=semAcento(e.target.value.trim()).replace(/^gato/,''); renderColecao(); },180); });
$('#f-vertodos').addEventListener('click',()=>{
  Object.values(state.colecao).forEach(t=>t.novo=false); salvar();
  if(filtroPedia.ver==='novos') filtroPedia.ver='todos';
  Som.clique(); renderColecao(); renderHUD();
});

/* ---- gaveta da carta ---- */
const gaveta=$('#gaveta');
function abrirGaveta(id){
  const c=gatoPorId(id); const t=state.colecao[id];
  const corpo=$('#gaveta-conteudo');
  if(t){
    const nv=nivelDoGato(id), a=attrsNoNivel(c,nv);
    const prox=CONFIG.copiasPorNivel-((t.copias-1)%CONFIG.copiasPorNivel);
    corpo.innerHTML=`
      <div class="gaveta-cab">
        ${molduraHTML(c,false)}
        <div><h3>${c.nome}</h3><div class="tag t-${c.raridade}">${RARIDADES[c.raridade].nome} · Nível ${nv} · ${t.copias}x${c.anim?" · ✨ animada":""}</div>
        <small class="gaveta-prox">Mais ${prox} cópia${prox>1?'s':''} pro nível ${nv+1}</small></div>
      </div>
      <div class="gaveta-stats">
        <div class="gstat">⚔️ Ataque <b>${a.atk}</b></div>
        <div class="gstat">🛡️ Defesa <b>${a.def}</b></div>
        <div class="gstat">💨 Velocidade <b>${a.vel}</b></div>
        <div class="gstat">❤️ Vida <b>${a.vida}</b></div>
      </div>
      <p class="gaveta-desc">${c.desc}</p>
      <div class="gaveta-hab"><b>Habilidade —</b> ${c.hab}</div>
      <div class="gaveta-acoes">
        <button class="gaveta-verfig" data-verfig>🔍 Ver figurinha</button>
        <button class="gaveta-verfig" data-share>📤 Compartilhar carta</button>
      </div>`;
    if(t.novo){ t.novo=false; salvar(); renderColecao(); renderHUD(); }
  }else{
    corpo.innerHTML=`
      <div class="gaveta-cab">
        ${molduraHTML(c,true)}
        <div><h3>???</h3><div class="tag t-${c.raridade}">${RARIDADES[c.raridade].nome}</div></div>
      </div>
      <p class="gaveta-trava">🔒 Gato ainda não descoberto.<br>Gire a roleta pra encontrá-lo!</p>`;
  }
  abrirModal(gaveta);
  if(t){
    corpo.querySelector('.moldura').addEventListener('click',()=>abrirFigura(c));
    corpo.querySelector('[data-verfig]').addEventListener('click',()=>abrirFigura(c));
    corpo.querySelector('[data-share]').addEventListener('click',()=>compartilharCarta(c));
  }
}

/* ---- lightbox da figurinha ---- */
const figura=$('#figura');
function abrirFigura(c){
  $('#figura-img').src=c.img; $('#figura-img').alt=c.nome;
  $('#figura-nome').textContent=c.nome;
  const save=$('#figura-save'); save.href=c.img; save.setAttribute('download', c.nome+'.'+c.img.split('.').pop());
  $('#figura-share').onclick=()=>compartilharCarta(c);
  abrirModal(figura);
}

/* ---- carta compartilhável: desenha a carta num canvas e usa o compartilhar do celular ---- */
const COR_RAR={comum:'#d7dde6',raro:'#6cb6ff',epico:'#c488ff',lendario:'#ffc44d'};
async function cartaCanvas(c){
  const W=600,H=800, cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  const x=cv.getContext('2d');
  try{ await document.fonts.load('700 48px Cinzel'); await document.fonts.load('700 24px Nunito'); }catch(e){}
  const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#26384a'); g.addColorStop(1,'#0e1f2d');
  x.fillStyle=g; x.fillRect(0,0,W,H);
  x.strokeStyle='#b98f4c'; x.lineWidth=10; x.strokeRect(15,15,W-30,H-30);
  x.strokeStyle='rgba(232,200,132,.4)'; x.lineWidth=2; x.strokeRect(32,32,W-64,H-64);
  const img=await new Promise((ok,erro)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=erro; i.src=c.img; });
  const cx=W/2, cy=300, r=200, cor=COR_RAR[c.raridade];
  x.save(); x.shadowColor=cor; x.shadowBlur=c.raridade==='comum'?10:40;
  x.beginPath(); x.arc(cx,cy,r+10,0,Math.PI*2); x.fillStyle=cor; x.fill(); x.restore();
  x.save(); x.beginPath(); x.arc(cx,cy,r,0,Math.PI*2); x.clip();
  const s=Math.max(2*r/img.width,2*r/img.height);
  x.drawImage(img,cx-img.width*s/2,cy-img.height*s/2,img.width*s,img.height*s); x.restore();
  x.textAlign='center'; x.fillStyle='#e8c884'; x.font='700 52px Cinzel, serif';
  x.fillText(c.nome,cx,580);
  x.fillStyle=cor; x.font='700 30px Cinzel, serif';
  const nv=nivelDoGato(c.id);
  x.fillText(RARIDADES[c.raridade].nome.toUpperCase()+(nv?'  ·  NÍVEL '+nv:''),cx,630);
  x.fillStyle='#b2c0cf'; x.font='600 26px Nunito, sans-serif';
  x.fillText(c.desc.length>44?c.desc.slice(0,42)+'…':c.desc,cx,684);
  x.fillStyle='rgba(232,200,132,.7)'; x.font='700 24px Cinzel, serif';
  x.fillText('GatoLand',cx,748);
  return cv;
}
async function compartilharCarta(c){
  try{
    const cv=await cartaCanvas(c);
    const blob=await new Promise(ok=>cv.toBlob(ok,'image/png'));
    const arq=new File([blob],c.nome+'.png',{type:'image/png'});
    const texto=`Olha o ${c.nome} que eu tirei na GatoLand! 🐱 ${location.href.split('#')[0]}`;
    if(navigator.canShare && navigator.canShare({files:[arq]})){
      await navigator.share({files:[arq], text:texto, title:'GatoLand'});
    }else{
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=arq.name; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),4000);
      toast('Carta salva! Agora é só mandar pros amigos 📤');
    }
  }catch(e){ if(e&&e.name!=='AbortError') toast('Não deu pra compartilhar agora.','erro'); }
}

/* =========================================================== roleta */
const CELULAS_ESTEIRA=55, INDICE_VENCEDOR=48;
function montarEsteira(vencedor){
  trilho.innerHTML='';
  for(let i=0;i<CELULAS_ESTEIRA;i++){
    const g=(i===INDICE_VENCEDOR)?vencedor:gatoVisual();
    const cel=document.createElement('div');
    cel.className='celula'; cel.innerHTML=molduraHTML(g,false);
    trilho.appendChild(cel);
  }
}
function girar(){
  if(girando) return;
  Som.destravar();
  regenerarEnergia();
  const especial=state.giroEspecial>0;
  if(!especial && state.energia<CONFIG.custoGiro){ renderHUD(); return; }
  girando=true; aviso.textContent=''; resultado.classList.add('oculto');
  if(especial) state.giroEspecial--;
  else{ if(state.energia>=CONFIG.energiaMax) state.ultimaRegen=Date.now(); state.energia-=CONFIG.custoGiro; }
  salvar(); renderHUD();

  // pity: o 15º giro sem Épico+ é garantido; giro especial também
  const garantido = especial || state.pity>=CONFIG.pityEpico-1;
  const vencedor=sortearGato(garantido?'epico':null);
  montarEsteira(vencedor);
  trilho.style.transition='none'; trilho.style.transform='translateX(0)'; void trilho.offsetWidth;

  const cel=trilho.children[INDICE_VENCEDOR];
  const passo=cel.offsetWidth+12;
  const alvo=cel.offsetLeft+cel.offsetWidth/2-janela.offsetWidth/2;
  const jitter=(Math.random()-0.5)*cel.offsetWidth*0.55;
  requestAnimationFrame(()=>{
    trilho.style.transition='transform 5s cubic-bezier(.11,.78,.16,1)';
    trilho.style.transform=`translateX(${-(alvo+jitter)}px)`;
  });

  // tique a cada gato que passa pelo marcador
  let ultimaCel=0, feito=false;
  (function tiques(){
    if(feito) return;
    const m=getComputedStyle(trilho).transform;
    const x= m&&m!=='none' ? -parseFloat(m.split(',')[4]) : 0;
    const idx=Math.floor((x+janela.offsetWidth/2)/passo);
    if(idx!==ultimaCel){ ultimaCel=idx; Som.tick(); }
    requestAnimationFrame(tiques);
  })();

  // conclui por evento OU por tempo (se a aba trocar, o transitionend é cancelado)
  const concluir=()=>{ if(feito) return; feito=true; clearTimeout(timer); finalizarGiro(vencedor); };
  trilho.addEventListener('transitionend',concluir,{once:true});
  const timer=setTimeout(concluir,5300);
}
function finalizarGiro(vencedor){
  const r=registrarGanho(vencedor);
  girando=false; mostrarResultado(r); render();
}
function mostrarResultado({gato,duplicata,racaoGanha}){
  const rar=gato.raridade;
  let linha;
  if(!duplicata){
    linha='<strong>Novo gatinho!</strong> entrou pra GatoPédia.';
    if(rar==='lendario') aviso.textContent='✨ LENDÁRIO! Que sorte.';
  }else{
    linha=`Duplicata → <strong>+${racaoGanha} 🍖</strong> · ${state.colecao[gato.id].copias}x, nível ${nivelDoGato(gato.id)}.`;
  }
  resultado.className='resultado r-res-'+rar;
  resultado.innerHTML=`${!duplicata?'<span class="selo-novo">NOVO!</span>':''}${molduraHTML(gato,false)}
    <div class="r-txt"><h3>${gato.nome}</h3>
    <span class="tag t-${rar}">${RARIDADES[rar].nome}</span>
    <p>${linha}</p></div>`;
  clicavel(resultado.querySelector('.moldura'),()=>abrirGaveta(gato.id),'Ver '+gato.nome);
  Som.ganho(rar);
  vibrar(rar==='lendario'?[60,40,60,40,160]:epicoOuMais(rar)?[40,30,80]:30);
  if(epicoOuMais(rar)) confete(rar);
  if(rar==='lendario') flashLendario(gato);
}

/* ---- ações do HUD ---- */
function trocarRacao(){
  if(state.racao<CONFIG.racaoPorEnergia||state.energia>=CONFIG.energiaMax) return;
  state.racao-=CONFIG.racaoPorEnergia;
  state.energia=Math.min(CONFIG.energiaMax,state.energia+1);
  Som.moeda(); salvar(); evento('troca'); renderHUD();
}
btnGirar.addEventListener('click',girar);
btnTrocar.addEventListener('click',trocarRacao);

/* =========================================================== missões diárias */
function missaoDef(id){ return MISSOES.find(m=>m.id===id) || {meta:1,premio:{},texto:'?'}; }
function hashStr(s){ let h=2166136261; for(const ch of s){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function garantirMissoesDoDia(){
  const hoje=hojeStr();
  if(state.missoes.dia===hoje) return;
  // 3 missões sorteadas pelo dia (mesma lista o dia todo), sem repetir o tipo de evento
  let h=hashStr(hoje); const ids=[]; const usados=new Set();
  const pool=MISSOES.slice();
  while(ids.length<3 && pool.length){
    h=Math.imul(h^h>>>13,0x5bd1e995)>>>0;
    const m=pool.splice(h%pool.length,1)[0];
    if(usados.has(m.evento)) continue;
    usados.add(m.evento); ids.push(m.id);
  }
  state.missoes={dia:hoje, lista:ids.map(id=>({id,prog:0,resgatada:false}))};
  salvar();
}
/* todo progresso do jogo passa por aqui */
function evento(tipo, n=1){
  garantirMissoesDoDia();
  let mudou=false;
  for(const m of state.missoes.lista){
    const d=missaoDef(m.id);
    if(d.evento===tipo && m.prog<d.meta){
      m.prog=Math.min(d.meta,m.prog+n); mudou=true;
      if(m.prog>=d.meta) toast(`📜 Missão cumprida: <b>${d.texto}</b>. Pegue o prêmio!`);
    }
  }
  if(mudou){ salvar(); renderMissoes(); }
  checarConquistas();
}
function renderMissoes(){
  garantirMissoesDoDia();
  const box=$('#missoes'); if(!box) return;
  box.innerHTML=state.missoes.lista.map(m=>{
    const d=missaoDef(m.id), pronta=m.prog>=d.meta;
    return `<li class="missao ${m.resgatada?'feita':''}">
      <div class="missao-txt"><span>${d.texto}</span>
        <div class="barra"><div class="barra-preench" style="width:${m.prog/d.meta*100}%"></div></div>
        <small>${m.prog}/${d.meta} · ${premioTexto(d.premio)}</small></div>
      <button class="btn-mini" data-missao="${m.id}" ${pronta&&!m.resgatada?'':'disabled'}>${m.resgatada?'✓':'Pegar'}</button>
    </li>`;
  }).join('');
  box.querySelectorAll('[data-missao]').forEach(b=>b.addEventListener('click',()=>{
    const m=state.missoes.lista.find(x=>x.id===b.dataset.missao), d=missaoDef(m.id);
    if(m.resgatada||m.prog<d.meta) return;
    m.resgatada=true; darPremio(d.premio); Som.moeda(); vibrar(20);
    toast(`Prêmio: <b>${premioTexto(d.premio)}</b>`);
    // as 3 do dia feitas: baú com uma carta surpresa
    if(state.missoes.lista.every(x=>x.resgatada) && !state.missoes.bau){
      state.missoes.bau=true; const c=cartaAleatoria(); darPremio({carta:c});
      setTimeout(()=>{ toast(`🧰 Baú das missões: carta <b>${CARTAS[c].icone} ${CARTAS[c].nome}</b>!`,'conquista'); Som.ganho(CARTAS[c].rar); },600);
    }
    salvar(); render();
  }));
}

/* =========================================================== conquistas */
function checarConquistas(){
  for(const c of CONQUISTAS){
    if(state.conquistas[c.id] || !c.ok(state)) continue;
    state.conquistas[c.id]=true; darPremio(c.premio);
    if(c.titulo) state.titulo=c.titulo;
    salvar();
    toast(`🏆 <b>${c.nome}</b> · ${premioTexto(c.premio)}${c.titulo?` · título “${c.titulo}”`:''}`,'conquista');
    Som.vitoria();
  }
}
function renderConquistas(){
  const box=$('#conquistas'); if(!box) return;
  const feitas=CONQUISTAS.filter(c=>state.conquistas[c.id]).length;
  $('#conquistas-cont').textContent=`${feitas}/${CONQUISTAS.length}`;
  box.innerHTML=CONQUISTAS.map(c=>`<li class="conquista ${state.conquistas[c.id]?'ok':''}">
    <span class="conq-ic">${state.conquistas[c.id]?'🏆':'🔒'}</span>
    <div><b>${c.nome}</b><small>${c.desc} · ${premioTexto(c.premio)}${c.titulo?` · título “${c.titulo}”`:''}</small></div></li>`).join('');
}

/* =========================================================== recompensa diária */
const modalDiario=$('#diario');
function diarioDisponivel(){ return state.diario.ultimoDia!==hojeStr(); }
function diaDoCiclo(){
  // qual dia (1..7) vai ser pego hoje
  const seq = state.diario.ultimoDia===ontemStr() ? state.diario.sequencia+1 : 1;
  return ((seq-1)%DIARIO.length)+1;
}
function abrirDiario(){
  const dia=diaDoCiclo(), pode=diarioDisponivel();
  const atual = pode ? dia : ((state.diario.sequencia-1)%DIARIO.length)+1;
  $('#diario-dias').innerHTML=DIARIO.map((p,i)=>{
    const n=i+1, cls = n<atual||(!pode&&n===atual) ? 'pego' : n===atual ? 'hoje' : '';
    return `<div class="dia ${cls} ${n===7?'dia7':''}"><span>Dia ${n}</span><b>${premioTexto(p).replace(' giro especial','<br>giro especial')}</b></div>`;
  }).join('');
  $('#diario-seq').textContent = pode
    ? (dia>1?`Sequência: ${state.diario.sequencia} dia${state.diario.sequencia>1?'s':''}. Não perca amanhã!`:'Entre todo dia: perdeu um dia, volta pro dia 1.')
    : 'Volte amanhã pra continuar a sequência!';
  const b=$('#btn-diario'); b.disabled=!pode; b.textContent=pode?'Pegar prêmio':'Já pego hoje ✓';
  abrirModal(modalDiario);
}
$('#btn-diario').addEventListener('click',()=>{
  if(!diarioDisponivel()) return;
  const continua=state.diario.ultimoDia===ontemStr();
  const dia=diaDoCiclo();
  state.diario.sequencia = continua ? state.diario.sequencia+1 : 1;
  state.diario.maiorSequencia=Math.max(state.diario.maiorSequencia,state.diario.sequencia);
  state.diario.ultimoDia=hojeStr();
  const p=DIARIO[dia-1]; darPremio(p); salvar();
  Som.ganho(dia===7?'lendario':'raro'); vibrar([30,30,60]); if(dia===7) confete('lendario');
  toast(`🎁 Dia ${dia}: <b>${premioTexto(p)}</b>`);
  checarConquistas(); fecharModal(modalDiario); render(); renderBotaoDiario();
});
function renderBotaoDiario(){ $('#btn-presente').classList.toggle('pulsa',diarioDisponivel()); }
$('#btn-presente').addEventListener('click',()=>{ Som.clique(); abrirDiario(); });

/* =========================================================== instruções (com chances) */
function renderInstru(){
  const total=Object.values(RARIDADES).reduce((a,r)=>a+r.peso,0);
  $('#chances').innerHTML=ORDEM_RARIDADE.map(id=>{
    const r=RARIDADES[id], n=CATS.filter(c=>c.raridade===id&&gatoDisponivel(c)).length;
    return `<tr><td class="t-${id}">${r.nome}</td><td>${(r.peso/total*100).toFixed(0)}%</td><td>${n} gato${n!==1?'s':''}</td><td>+${r.racao} 🍖</td></tr>`;
  }).join('');
  $('#regras-num').innerHTML=
    `Energia: +1 a cada ${CONFIG.regenMs/60000} min, até ${CONFIG.energiaMax}. `+
    `${CONFIG.racaoPorEnergia} 🍖 = 1 ⚡. A cada ${CONFIG.copiasPorNivel} cópias o gato sobe 1 nível (+${CONFIG.bonusPorNivel*100}% nos atributos). `+
    `Nunca passa de ${CONFIG.pityEpico} giros sem Épico ou melhor.`;
}
$('#btn-instru').addEventListener('click',()=>{ renderInstru(); abrirModal($('#instru')); });

/* =========================================================== som, backup, reset */
/* ---- configurações ---- */
function renderConfig(){
  const o=state.opcoes;
  const chave=(id,on,rot)=>{ const b=$(id); b.setAttribute('aria-checked',on); b.setAttribute('aria-label',rot+(on?' ligada':' desligada')); };
  chave('#cfg-musica',o.musica,'Música'); chave('#cfg-som',o.som,'Efeitos sonoros'); chave('#cfg-vibrar',o.vibrar,'Vibração');
  $('#cfg-musica-vol').value=Math.round(o.volMusica*100); $('#cfg-musica-vol').disabled=!o.musica;
  $('#cfg-som-vol').value=Math.round(o.volSom*100);       $('#cfg-som-vol').disabled=!o.som;
  chave('#cfg-anim',o.animacoes,'Animações'); chave('#cfg-confirmar',o.confirmarFim,'Confirmação'); chave('#cfg-dicas',o.dicas!==false,'Dicas');
  const seg=(id,v)=>document.querySelectorAll(`${id} [data-v]`).forEach(b=>{ const on=b.dataset.v===v; b.classList.toggle('ativo',on); b.setAttribute('aria-checked',on); });
  seg('#cfg-tamanho',o.tamanho); seg('#cfg-velocidade',o.velocidade);
  $('#cfg-idioma').innerHTML=IDIOMAS.map(i=>`<option value="${i.id}"${i.breve?' disabled':''}${i.id===o.idioma?' selected':''}>${i.nome}${i.breve?' (em breve)':''}</option>`).join('');
}
function mudouOpcao(){ salvar(); renderConfig(); Audio.aplicarVolumes(); aplicarVisual(); }
/* tamanho da interface e animações valem pro app inteiro (classes no <html>) */
function aplicarVisual(){
  const o=state.opcoes, h=document.documentElement;
  ['pequeno','padrao','grande'].forEach(t=>h.classList.toggle('tam-'+t,o.tamanho===t));
  const antes=h.classList.contains('sem-anim');
  h.classList.toggle('sem-anim',!o.animacoes);
  if(antes!==!o.animacoes) dispatchEvent(new Event('clima-mudou'));
  dispatchEvent(new Event('resize'));
}
/* abre as configurações; dentro da luta é o "menu rápido": só som, gráfico e batalha */
function abrirConfig(emLuta){
  Som.clique(); renderConfig();
  const cfg=$('#config'); cfg.classList.toggle('cfg-luta',!!emLuta);
  if(emLuta){ const d=cfg.querySelector('[data-cat=batalha]'); if(d) d.open=true; }
  abrirModal(cfg);
}
$('#btn-config').addEventListener('click',()=>abrirConfig(false));
// acordeão: abrir uma categoria fecha as outras
const CATS_CFG=[...document.querySelectorAll('.cfg-cat')];
CATS_CFG.forEach(d=>d.addEventListener('toggle',()=>{ if(d.open){ Som.clique(); CATS_CFG.forEach(o=>{ if(o!==d) o.open=false; }); } }));
$('#cfg-comojogar').addEventListener('click',()=>{ renderInstru(); abrirModal($('#instru')); });
$('#cfg-tutorial').addEventListener('click',()=>{ fecharModal($('#config')); Batalha.tutorial(); });
$('#cfg-anim').addEventListener('click',()=>{ state.opcoes.animacoes=!state.opcoes.animacoes; mudouOpcao(); });
$('#cfg-dicas').addEventListener('click',()=>{ state.opcoes.dicas=state.opcoes.dicas===false; mudouOpcao(); const d=document.getElementById('cb-dica'); if(d) d.hidden=state.opcoes.dicas===false; });
$('#cfg-confirmar').addEventListener('click',()=>{ state.opcoes.confirmarFim=!state.opcoes.confirmarFim; mudouOpcao(); });
document.querySelectorAll('#cfg-tamanho [data-v]').forEach(b=>b.addEventListener('click',()=>{ state.opcoes.tamanho=b.dataset.v; Som.clique(); mudouOpcao(); }));
document.querySelectorAll('#cfg-velocidade [data-v]').forEach(b=>b.addEventListener('click',()=>{ state.opcoes.velocidade=b.dataset.v; Som.clique(); mudouOpcao(); }));
$('#cfg-musica').addEventListener('click',()=>{
  state.opcoes.musica=!state.opcoes.musica; mudouOpcao();
  if(state.opcoes.musica) Musica.talvezTocar(); else Musica.parar();
});
$('#cfg-som').addEventListener('click',()=>{ state.opcoes.som=!state.opcoes.som; mudouOpcao(); Som.clique(); });
$('#cfg-vibrar').addEventListener('click',()=>{ state.opcoes.vibrar=!state.opcoes.vibrar; mudouOpcao(); vibrar(40); });
$('#cfg-musica-vol').addEventListener('input',e=>{ state.opcoes.volMusica=e.target.value/100; Audio.aplicarVolumes(); });
$('#cfg-som-vol').addEventListener('input',e=>{ state.opcoes.volSom=e.target.value/100; Audio.aplicarVolumes(); });
$('#cfg-som-vol').addEventListener('change',()=>{ salvar(); Som.clique(); });
$('#cfg-musica-vol').addEventListener('change',()=>salvar());
const mostrarFaixa=()=>{ $('#cfg-faixa').textContent=`♪ ${Musica.faixa||'—'}`; };
addEventListener('musica-faixa',mostrarFaixa);
$('#cfg-prox').addEventListener('click',()=>{ Som.destravar(); Musica.proxima(); mostrarFaixa(); });
$('#cfg-idioma').addEventListener('change',e=>{ state.opcoes.idioma=e.target.value; mudouOpcao(); });
// navegadores só liberam áudio depois de um toque: a música começa no primeiro
document.addEventListener('pointerdown',()=>Som.destravar(),{once:true,capture:true});
document.addEventListener('keydown',()=>Som.destravar(),{once:true,capture:true});
$('#btn-exportar').addEventListener('click',async()=>{
  const cod=exportarCodigo();
  try{ await navigator.clipboard.writeText(cod); toast('Código de backup copiado! Guarde num lugar seguro 💾'); }
  catch(e){ prompt('Copie e guarde este código de backup:',cod); }
});
$('#btn-importar').addEventListener('click',()=>{
  const cod=prompt('Cole aqui o código de backup (o progresso atual neste navegador será substituído):');
  if(!cod) return;
  try{ state=importarCodigo(cod); salvar(); render(); renderBotaoDiario(); renderConfig(); Audio.aplicarVolumes(); toast('Progresso restaurado! ✅'); }
  catch(e){ toast('Código inválido. Confira se copiou inteiro.','erro'); }
});
$('#btn-reset').addEventListener('click',()=>{
  if(!confirm('Apagar todo o progresso neste navegador? Isso não tem volta.')) return;
  const opc=state.opcoes; state=MODO_DEV?estadoDev():estadoNovo(); state.opcoes=opc; salvar(); renderConfig(); fecharModal($('#config')); resultado.classList.add('oculto'); aviso.textContent=''; render(); renderBotaoDiario();
});
$('#versao').textContent='v'+APP_VERSION+(MODO_DEV?' · DEV TEST':'');

/* =========================================================== Dev Test (save separado, tudo liberado) */
$('#btn-dev').textContent = MODO_DEV ? '🚪 Sair do Dev Test' : '🧪 Abrir Dev Test';
$('#btn-dev-reset').hidden = !MODO_DEV;
if(MODO_DEV) $('#dev-nota').textContent='Você está no Dev Test. Nada daqui vai pro seu jogo de verdade. Energia e ração se enchem sozinhas.';
$('#btn-dev').addEventListener('click',()=>{ salvar(); trocarModoDev(!MODO_DEV); });
$('#btn-dev-reset').addEventListener('click',()=>{ if(!confirm('Recomeçar o Dev Test com tudo liberado de novo?')) return; try{ localStorage.removeItem('gatoland:dev'); }catch(e){} location.reload(); });
if(MODO_DEV){
  const selo=$('#selo-dev'); selo.hidden=false; document.body.classList.add('modo-dev');
  selo.addEventListener('click',()=>abrirConfig(false));
  setInterval(()=>{ if(state.energia<CONFIG.energiaMax) state.energia=CONFIG.energiaMax; if(state.racao<9999) state.racao=99999; },1000);
}

/* =========================================================== partículas (neve/folhas/pétalas) */
(function particulas(){
  const cv=document.getElementById('neve'); const ctx=cv.getContext('2d');
  let p=[], W, H;
  const CORES_FOLHA=['#c47a3a','#b85c2a','#8a9a3a','#c99a2e'];
  const CORES_PETALA=['#e9bcd8','#d7a0c8','#f0cfe4'];
  const parado=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clima(){ return (parado||document.documentElement.classList.contains('sem-anim')) ? 'nenhum' : (window.__clima || 'neve'); }
  function dim(){ W=cv.width=innerWidth; H=cv.height=innerHeight; criar(); }
  function criar(){
    const c=clima();
    const qtd = c==='nenhum' ? 0 : Math.round(W*H/ (c==='neve'?22000:30000));
    p=Array.from({length:qtd},()=>novo());
  }
  function novo(){
    const c=clima();
    const cor = c==='folhas'?CORES_FOLHA[Math.floor(Math.random()*CORES_FOLHA.length)]
             : c==='petalas'?CORES_PETALA[Math.floor(Math.random()*CORES_PETALA.length)] : null;
    return { x:Math.random()*W, y:Math.random()*H, r:0.8+Math.random()*2.4, vy:0.22+Math.random()*0.7, vx:(Math.random()-0.5)*0.4,
      fase:Math.random()*Math.PI*2, giro:Math.random()*Math.PI*2, vgiro:(Math.random()-.5)*.06, a:0.2+Math.random()*0.45, cor };
  }
  function loop(){
    ctx.clearRect(0,0,W,H);
    const c=clima();
    for(const f of p){
      f.fase+=0.01; f.giro+=f.vgiro;
      f.y+=f.vy; f.x+=f.vx+Math.sin(f.fase)*(c==='neve'?0.3:0.6);
      if(f.y>H+6){ f.y=-6; f.x=Math.random()*W; }
      if(f.x<-6) f.x=W; if(f.x>W+6) f.x=0;
      // pixel art: cada floco/folha é um quadradinho na mesma grade do cenário
      const P=window.__pixel||2, q=f.r>2?P*2:P, x=Math.round(f.x/P)*P, y=Math.round(f.y/P)*P;
      if(c==='neve'){ ctx.fillStyle=`rgba(226,236,255,${f.a})`; ctx.fillRect(x,y,q,q); }
      else{ ctx.globalAlpha=f.a; ctx.fillStyle=f.cor||'#c47a3a';
        // folha "vira" trocando entre deitada e em pé
        if(Math.sin(f.giro)>0) ctx.fillRect(x,y,q*2,q); else ctx.fillRect(x,y,q,q*2);
        ctx.globalAlpha=1; }
    }
    requestAnimationFrame(loop);
  }
  addEventListener('resize',dim);
  addEventListener('clima-mudou',criar);
  dim(); loop();
})();

/* =========================================================== boot */
aplicarVisual();
montarEsteira(gatoVisual());
garantirMissoesDoDia();
render(); renderBotaoDiario(); checarConquistas();
setInterval(()=>{ if(!girando) renderHUD(); },1000);
// virou o dia com o app aberto (ou voltou pro app): renova missões e presente
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ garantirMissoesDoDia(); render(); renderBotaoDiario(); } });
if(diarioDisponivel()) setTimeout(abrirDiario,700);

/* PWA: instala na tela inicial e funciona offline.
   Versão nova publicada → o service worker novo fica esperando e aparece o aviso
   "Nova atualização disponível". Só troca quando o jogador aceita (salva antes e recarrega),
   assim nunca fica metade velho, metade novo, nem recarrega no meio de uma luta. */
if('serviceWorker' in navigator && location.protocol!=='file:'){
  let reg=null, recarregou=false;
  const avisar=sw=>{
    if(!sw || !navigator.serviceWorker.controller) return; // 1ª visita: nada pra atualizar
    let el=document.getElementById('aviso-update');
    if(!el){ el=document.createElement('div'); el.id='aviso-update'; el.setAttribute('role','alert');
      el.innerHTML='<p><b>Nova atualização disponível!</b> Atualizar agora?</p><div><button class="btn-mini" data-up="depois">Depois</button><button class="btn-mini btn-lutar" data-up="agora">Atualizar agora</button></div>';
      document.body.appendChild(el); }
    el.hidden=false;
    el.onclick=e=>{ const b=e.target.closest('[data-up]'); if(!b) return;
      if(b.dataset.up==='depois'){ el.hidden=true; return; }
      b.disabled=true; b.textContent='Atualizando…'; try{ salvar(); }catch(_){}
      sw.postMessage('atualizar'); setTimeout(()=>location.reload(),2500); };
  };
  const vigiar=r=>{
    reg=r; if(r.waiting) avisar(r.waiting);
    r.addEventListener('updatefound',()=>{ const n=r.installing; if(!n) return;
      n.addEventListener('statechange',()=>{ if(n.state==='installed') avisar(n); }); });
  };
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{ vigiar(r); r.update().catch(()=>{}); }).catch(()=>{}));
  // voltou pro app / a cada 30 min: confere se saiu versão nova
  const conferir=()=>{ if(reg) reg.update().catch(()=>{}); };
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) conferir(); });
  setInterval(conferir,30*60*1000);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(recarregou) return; recarregou=true; location.reload(); });
}

/* =========================================================== Home / modo ocioso
   Parado por ~12 s (fora da luta e sem janela aberta) o menu some devagar e fica só o
   cenário vivo. O botão 🏡 faz o mesmo na hora. Qualquer toque/tecla traz o menu de volta. */
const Ocioso=(()=>{
  const ESPERA=12000; let t=null, tr=null;
  const ativo=()=>document.body.classList.contains('ocioso');
  const pode=()=>!pilhaModais.length && $('#arena').classList.contains('oculto') && !document.hidden;
  function transicao(){ document.body.classList.add('ocioso-tr'); clearTimeout(tr); tr=setTimeout(()=>document.body.classList.remove('ocioso-tr'),1300); }
  function entrar(manual){
    if(ativo()) return;
    if(!manual && !pode()){ agendar(); return; }
    transicao(); document.body.classList.add('ocioso'); document.body.classList.toggle('ocioso-home',!!manual);
  }
  function sair(){ if(!ativo()) return false; transicao(); document.body.classList.remove('ocioso','ocioso-home'); return true; }
  function agendar(){ clearTimeout(t); t=setTimeout(()=>entrar(false),ESPERA); }
  const acordar=()=>{ sair(); agendar(); };
  ['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,acordar,{capture:true,passive:true}));
  // mouse mexendo só acorda o modo automático (no Home é preciso clicar)
  addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'&&!document.body.classList.contains('ocioso-home')) acordar(); else agendar(); },{passive:true});
  document.addEventListener('visibilitychange',agendar);
  $('#btn-home').addEventListener('click',e=>{ e.stopPropagation(); Som.clique(); setTimeout(()=>entrar(true),30); });
  agendar();
  return {entrar,sair};
})();

/* altura do topo fixo → CSS (--topo-h), pros filtros da GatoPédia grudarem logo abaixo dele */
(()=>{ const topo=document.querySelector('.topo'); if(!topo) return;
  const set=()=>document.documentElement.style.setProperty('--topo-h',topo.offsetHeight+'px');
  set(); if(window.ResizeObserver) new ResizeObserver(set).observe(topo); else addEventListener('resize',set);
})();
