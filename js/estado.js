/* =========================================================================
   GATOLAND — estado salvo (localStorage), migração e backup
   ========================================================================= */

const SCHEMA_VERSION = 3;
const STORAGE_KEY = 'gatoland:v1';   // mantém a chave antiga: a migração cuida do resto

function hojeStr(d=new Date()){
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function ontemStr(){ const d=new Date(); d.setDate(d.getDate()-1); return hojeStr(d); }

function estadoNovo(){
  return {
    schema:SCHEMA_VERSION, energia:CONFIG.energiaInicial, racao:0, ultimaRegen:Date.now(),
    colecao:{},                                   // id -> {copias, novo}
    stats:{ giros:0, duplicatas:0, vitorias:0, batalhas:0 },
    pity:0,                                       // giros seguidos sem Épico+
    giroEspecial:0,                               // fichas de giro com Épico+ garantido
    diario:{ ultimoDia:null, sequencia:0, maiorSequencia:0 },
    missoes:{ dia:null, lista:[] },
    conquistas:{},                                // id -> true
    titulo:null,
    deck:[],                                      // 3 em campo + 2 reservas
    cartas:cartasIniciais(),                      // id -> quantas tem
    baralho:[...BARALHO_INICIAL],                 // 15 ids (até 3 de cada)
    campanha:{ fase:0 },                          // fases vencidas (a próxima é a de índice `fase`)
    opcoes:{ som:true, volSom:.8, musica:true, volMusica:.5, vibrar:true, idioma:'pt' },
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
  if(typeof s.energia!=='number') s.energia=CONFIG.energiaInicial;
  if(typeof s.racao!=='number') s.racao=0;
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

function carregar(){
  try{
    const bruto=localStorage.getItem(STORAGE_KEY);
    if(!bruto) return estadoNovo();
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
  if(p.giroEspecial) state.giroEspecial+=p.giroEspecial;
  if(p.carta) state.cartas[p.carta]=(state.cartas[p.carta]||0)+1;
}
function premioTexto(p){
  const partes=[];
  if(p.energia) partes.push(`+${p.energia} ⚡`);
  if(p.racao) partes.push(`+${p.racao} 🍖`);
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
