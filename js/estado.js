/* =========================================================================
   GATOLAND — estado salvo (localStorage), migração e backup
   ========================================================================= */

const SCHEMA_VERSION = 3;
/* Dev Test: um save separado, com tudo liberado, só pra testar. Não encosta no save de verdade. */
const MODO_DEV = (()=>{ try{ return localStorage.getItem('gatoland:modo')==='dev'; }catch(e){ return false; } })();
const STORAGE_KEY = MODO_DEV ? 'gatoland:dev' : 'gatoland:v1';   // 'v1' mantém a chave antiga: a migração cuida do resto
function trocarModoDev(ligar){ try{ ligar?localStorage.setItem('gatoland:modo','dev'):localStorage.removeItem('gatoland:modo'); }catch(e){} location.reload(); }

function hojeStr(d=new Date()){
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function ontemStr(){ const d=new Date(); d.setDate(d.getDate()-1); return hojeStr(d); }

function estadoNovo(){
  return {
    schema:SCHEMA_VERSION, energia:CONFIG.energiaInicial, racao:0, ultimaRegen:Date.now(),
    colecao:{},                                   // id -> {copias, novo}
    stats:{ giros:0, duplicatas:0, vitorias:0, batalhas:0, feitos:{}, classesVenc:{} },
    pity:0,                                       // giros seguidos sem Épico+
    giroEspecial:0,                               // fichas de giro com Épico+ garantido
    diario:{ ultimoDia:null, sequencia:0, maiorSequencia:0 },
    missoes:{ dia:null, lista:[] },
    conquistas:{},                                // id -> true
    titulo:null,
    deck:[],                                      // 3 em campo + 2 reservas
    cartas:cartasIniciais(),                      // id -> quantas tem
    baralho:[...BARALHO_INICIAL],                 // 15 ids (até 3 de cada)
    campanha:{ fase:0, estrelas:{}, premiada:0, hp:{}, usos:{}, bencao:0 },  // hp: vida que sobrou de cada gato (0 = desmaiado; ausente = cheia); usos: fada/bruxa já usadas por cidade; bencao: lutas com a bênção da fada  // fase: vencidas (a próxima é `fase`); estrelas por fase; premiada: até onde o prêmio de 1ª vez já foi pago
    tutorialFeito:false,
    exiladas:[],
    avatar:{ nome:'', visual:null, classe:null, kits:{} },   // o dono dos gatos: classe define as cartas fortes
    slots:{ ativo:0, lista:[null,null,null] },
    melhorias:{},                                 // ferreiro: id da carta -> nível (1 ou 2)
    moedas:20,                                    // 🪙 moedas da cidade (hotel, mercadinho, ferreiro); ração fica pra roleta e cartas
    pocoes:{ vida:0, forca:0, energia:0, pedra:0, sapo:0, veneno:0, lerdeza:0 }, // mercadinho e bruxa
    torre:{ ativa:false, andar:0, time:[], hp:{}, melhor:{}, andares:[], recorde:0, vitorias:0 }, // modo Torre da Lua
    opcoes:{ som:true, volSom:.8, musica:true, volMusica:.5, vibrar:true, idioma:'pt', tamanho:'padrao', animacoes:true, velocidade:'normal', confirmarFim:true, dicas:true },
  };
}

/* completa campos que faltam (save antigo ou importado) sem perder nada */
function migrar(s){
  const base=estadoNovo();
  for(const k of Object.keys(base)){
    if(s[k]===undefined || s[k]===null && base[k]!==null) s[k]=base[k];
    else if(typeof base[k]==='object' && base[k] && !Array.isArray(base[k]) && k!=='colecao' && k!=='conquistas' && k!=='cartas'){
      s[k]=Object.assign({}, base[k], s[k]);
    }
  }
  if(!s.campanha.estrelas||typeof s.campanha.estrelas!=='object') s.campanha.estrelas={};
  s.campanha.premiada=Math.max(s.campanha.premiada||0, s.campanha.fase||0);
  if(typeof s.energia!=='number') s.energia=CONFIG.energiaInicial;
  if(typeof s.racao!=='number') s.racao=0;
  if(typeof s.moedas!=='number') s.moedas=20;
  for(const k of ['hp','usos']) if(!s.campanha[k]||typeof s.campanha[k]!=='object') s.campanha[k]={};
  if(typeof s.ultimaRegen!=='number' || s.ultimaRegen>Date.now()) s.ultimaRegen=Date.now();
  // remove gatos que saíram do catálogo e do deck
  for(const id of Object.keys(s.colecao)) if(!CATS.some(c=>c.id===id)) delete s.colecao[id];
  s.deck=(s.deck||[]).filter(id=>s.colecao[id]).slice(0,CONFIG.tamanhoDeck);
  // cartas: tira as que não existem mais e garante que o baralho só usa o que tem (até 3 de cada)
  for(const id of Object.keys(s.cartas)) if(!CARTAS[id] || !(s.cartas[id]>0)) delete s.cartas[id];
  const usadas={};
  s.baralho=(Array.isArray(s.baralho)?s.baralho:[]).filter(id=>{ usadas[id]=(usadas[id]||0)+1; return CARTAS[id] && usadas[id]<=Math.min(COPIAS_MAX,s.cartas[id]||0); });
  s.schema=SCHEMA_VERSION;
  return s;
}

/* save do Dev Test: todos os gatos no nível 10, todas as cartas, ração à vontade e campanha toda aberta */
function estadoDev(){
  const s=estadoNovo();
  for(const c of CATS) s.colecao[c.id]={copias:1+CONFIG.copiasPorNivel*9, novo:false};
  for(const id of Object.keys(CARTAS)) s.cartas[id]=COPIAS_MAX;
  s.deck=[...CATS].sort((a,b)=>ORDEM_RARIDADE.indexOf(b.raridade)-ORDEM_RARIDADE.indexOf(a.raridade)).slice(0,CONFIG.tamanhoDeck).map(c=>c.id);
  s.racao=99999; s.moedas=9999; s.energia=CONFIG.energiaMax;
  s.campanha.fase=s.campanha.premiada=CAMPANHA.length; s.tutorialFeito=true;
  s.exiladas=['tempestade','emboscada','folego','banquete','bencao'];
  s.pocoes={vida:9,forca:9,energia:9,pedra:9};
  for(const c of CONQUISTAS){ try{ if(c.ok(s)) s.conquistas[c.id]=true; }catch(e){} } // sem enxurrada de avisos ao entrar
  try{ const real=JSON.parse(localStorage.getItem('gatoland:v1')||'null'); if(real&&real.opcoes) s.opcoes=Object.assign(s.opcoes,real.opcoes); }catch(e){}
  return s;
}

function carregar(){
  try{
    const bruto=localStorage.getItem(STORAGE_KEY);
    if(!bruto) return MODO_DEV ? estadoDev() : estadoNovo();
    return migrar(JSON.parse(bruto));
  }catch(e){ return estadoNovo(); }
}
function salvar(){
  // Safari em aba anônima / armazenamento cheio pode lançar erro: o jogo segue, só não persiste
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }catch(e){ console.warn('GatoLand: não deu pra salvar o progresso', e); }
}

/* backup: código de texto pra copiar/colar (até ter conta na nuvem) */
function exportarCodigo(){
  return 'GL1.'+btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}
function importarCodigo(cod){
  cod=(cod||'').trim();
  if(!cod.startsWith('GL1.')) throw new Error('Código inválido');
  const s=JSON.parse(decodeURIComponent(escape(atob(cod.slice(4)))));
  if(typeof s!=='object'||!s.colecao) throw new Error('Código inválido');
  return migrar(s);
}

let state = carregar();

/* ------------------------------------------------------------- energia */
function regenerarEnergia(){
  // acima do teto (prêmios podem passar dele) não regenera, só segura o relógio
  if(state.energia >= CONFIG.energiaMax){ state.ultimaRegen = Date.now(); return; }
  const agora = Date.now();
  const ganhos = Math.floor((agora - state.ultimaRegen) / CONFIG.regenMs);
  if(ganhos > 0){
    state.energia = Math.min(CONFIG.energiaMax, state.energia + ganhos);
    state.ultimaRegen += ganhos * CONFIG.regenMs;
    if(state.energia >= CONFIG.energiaMax) state.ultimaRegen = agora;
    salvar();
  }
}
function msProximaEnergia(){ return state.energia >= CONFIG.energiaMax ? 0 : CONFIG.regenMs - (Date.now() - state.ultimaRegen); }

/* ------------------------------------------------------------- utilidades */
function gatoPorId(id){ return CATS.find(c=>c.id===id); }
function nivelPorCopias(copias){ return 1+Math.floor((copias-1)/CONFIG.copiasPorNivel); }
function nivelDoGato(id){ const c=state.colecao[id]; return c ? nivelPorCopias(c.copias) : 0; }
function attrsNoNivel(cat, nivel){
  const m=1+CONFIG.bonusPorNivel*Math.max(0,nivel-1);
  const a=cat.attrs;
  return { atk:Math.round(a.atk*m), def:Math.round(a.def*m), vel:Math.round(a.vel*m), vida:Math.round(a.vida*m) };
}
function darPremio(p){
  if(!p) return;
  if(p.energia) state.energia+=p.energia;
  if(p.racao) state.racao+=p.racao;
  if(p.moedas) state.moedas=(state.moedas||0)+p.moedas;
  if(p.giroEspecial) state.giroEspecial+=p.giroEspecial;
  if(p.carta) state.cartas[p.carta]=(state.cartas[p.carta]||0)+1;
}
function premioTexto(p){
  const partes=[];
  if(p.energia) partes.push(`+${p.energia} ⚡`);
  if(p.racao) partes.push(`+${p.racao} 🍖`);
  if(p.moedas) partes.push(`+${p.moedas} 🪙`);
  if(p.giroEspecial) partes.push(`${p.giroEspecial} giro especial ✨`);
  if(p.carta && CARTAS[p.carta]) partes.push(`carta ${CARTAS[p.carta].icone} ${CARTAS[p.carta].nome}`);
  return partes.join(' · ');
}
function eventoAtivo(ev, d=new Date()){
  const e=EVENTOS[ev]; if(!e) return false;
  const md=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  return e.inicio<=e.fim ? (md>=e.inicio && md<=e.fim) : (md>=e.inicio || md<=e.fim);
}
function gatoDisponivel(c){ return !c.evento || eventoAtivo(c.evento); }
function escapar(t){ return String(t).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
