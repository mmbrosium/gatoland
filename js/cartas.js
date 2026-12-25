/* =========================================================================
   GATOLAND — batalha de CARTAS: catálogo de cartas + motor de regras + IA
   Sem tela aqui: a interface (batalha.js) chama as ações e "toca" os eventos.

   Regras (resumo; detalhes no GATOLAND_NOTES.md):
   - Time: 3 gatos em campo + 2 reservas. Baralho: 15 cartas (até 3 cópias de cada).
   - Turno: 3 ⚡, compra até 5 cartas. Cada gato em campo age 1 vez por turno.
   - 🐾 Patinha (1 ⚡): ataque básico, sempre disponível (não é carta).
   - Cartas de ataque gastam a ação do gato que ataca; suporte/equipamento não.
   - Trocar um gato com a reserva custa 1 ⚡. Gato nocauteado: a reserva entra sozinha.
   - Velocidade: quem é mais rápido que o atacante tem chance de esquivar (3% por ponto, até 25%).
   - Vence quem nocautear todos os gatos do outro lado (reservas incluídas).
   ========================================================================= */

const MAO_MAX=5, ENERGIA_TURNO=3, BARALHO_TAM=15, COPIAS_MAX=3, LIMITE_RODADAS=30;
const RECARGA_ATIVA={ buque:2, dose:3, berro:3, hipnose:4, tatica:3 };
const ATIVAS={ gritante:'berro', romantico:'buque', ibuprofeno:'dose', olhudo:'hipnose', inteligente:'tatica' };
const NOME_ATIVA={ berro:'Berro', buque:'Buquê', dose:'Dose', hipnose:'Hipnose', tatica:'Tática' };
const DESC_ATIVA={ berro:'Ataca e atordoa o alvo.', buque:'Cura 6 de vida do aliado mais ferido.', dose:'Cura 8 e tira os efeitos ruins de um aliado.',
  hipnose:'Ataca e hipnotiza: o alvo bate num aliado na próxima vez.', tatica:'Copia a última habilidade usada na luta.' };

/* ---------------------------------------------------------------- cartas
   tipo: ataque (gasta a ação de um gato) | suporte | equip (fica no gato a luta toda)
   alvo: inimigo | aliado | nenhum.   ator: precisa de um gato que ainda não agiu.
   arte: quando a arte em pixel (32x32) chegar, é só pôr `arte:'img/cartas/<id>.png'`. */
const CARTAS={
  racao:   {nome:'Pote de Ração',    custo:0, rar:'comum',    tipo:'suporte', alvo:'nenhum',  icone:'🥣', desc:'+2 ⚡ neste turno.'},
  arranhao:{nome:'Arranhão',         custo:1, rar:'comum',    tipo:'ataque',  alvo:'inimigo', ator:true, mult:1.4, icone:'🐾', desc:'Ataque com 140% de dano.'},
  lambida: {nome:'Lambida',          custo:1, rar:'comum',    tipo:'suporte', alvo:'aliado',  icone:'👅', desc:'Cura 30% da vida de um aliado.'},
  caixa:   {nome:'Caixa de Papelão', custo:1, rar:'comum',    tipo:'suporte', alvo:'aliado',  icone:'📦', desc:'Aliado ganha escudo de 25% da vida máxima.'},
  capacete:{nome:'Capacetinho',      custo:1, rar:'comum',    tipo:'equip',   alvo:'aliado',  icone:'⛑️', desc:'Equipa: +3 defesa e não fica atordoado.'},
  coleira: {nome:'Coleira',          custo:1, rar:'comum',    tipo:'equip',   alvo:'aliado',  icone:'📿', desc:'Equipa: +2 ataque.'},
  sininho: {nome:'Sininho',          custo:1, rar:'comum',    tipo:'suporte', alvo:'nenhum',  icone:'🔔', desc:'Compra 2 cartas.'},
  bote:    {nome:'Bote',             custo:2, rar:'raro',     tipo:'ataque',  alvo:'inimigo', ator:true, mult:2, icone:'💥', desc:'Pulo certeiro: 200% de dano.'},
  miado:   {nome:'Miado Estridente', custo:1, rar:'raro',     tipo:'ataque',  alvo:'inimigo', ator:true, mult:.6, icone:'📢', desc:'60% de dano e atordoa o alvo.'},
  novelo:  {nome:'Novelo',           custo:1, rar:'raro',     tipo:'suporte', alvo:'inimigo', icone:'🧶', desc:'Distrai um inimigo: o próximo ataque dele erra.'},
  peitoral:{nome:'Peitoral',         custo:2, rar:'raro',     tipo:'equip',   alvo:'aliado',  icone:'🦺', desc:'Equipa: +3 ataque e +2 defesa.'},
  guia:    {nome:'Guia',             custo:1, rar:'raro',     tipo:'equip',   alvo:'aliado',  icone:'🪢', desc:'Equipa: +3 velocidade e +1 ataque.'},
  sache:   {nome:'Sachê',            custo:1, rar:'raro',     tipo:'suporte', alvo:'aliado',  icone:'🍬', desc:'Um gato que já agiu pode agir de novo.'},
  pena:    {nome:'Varinha de Pena',  custo:1, rar:'raro',     tipo:'suporte', alvo:'inimigo', icone:'🪶', desc:'Inimigo distraído: -3 defesa por 2 rodadas.'},
  bola:    {nome:'Bola de Pelo',     custo:2, rar:'epico',    tipo:'ataque',  alvo:'nenhum',  ator:true, mult:.75, icone:'🧹', desc:'Acerta todos os inimigos com 75% de dano.'},
  duplo:   {nome:'Arranhão Duplo',   custo:2, rar:'epico',    tipo:'ataque',  alvo:'inimigo', ator:true, mult:1, icone:'✌️', desc:'Dois golpes de 100%.'},
  erva:    {nome:'Erva-de-gato',     custo:2, rar:'epico',    tipo:'suporte', alvo:'nenhum',  icone:'🌿', desc:'Todo o seu time: +3 ataque por 2 rodadas.'},
  garras:  {nome:'Garras Afiadas',   custo:1, rar:'epico',    tipo:'suporte', alvo:'aliado',  icone:'🔪', desc:'O próximo ataque desse gato é crítico (x2).'},
  ronrom:  {nome:'Ronronar Sagrado', custo:2, rar:'lendario', tipo:'suporte', alvo:'nenhum',  icone:'🎶', desc:'Cura 35% de todo o time e tira os efeitos ruins.'},
  rugido:  {nome:'Rugido do Leão',   custo:3, rar:'lendario', tipo:'ataque',  alvo:'inimigo', ator:true, mult:2.6, icone:'🦁', desc:'260% de dano e atordoa o alvo.'},

  /* EXILADAS: fortes, mas usou uma vez, sai da luta.
     exilio:'unico'      → volta na próxima luta (vem de fases, baú e loja)
     exilio:'permanente' → queima: some da coleção depois de usada (só na loja) */
  tempestade:{nome:'Tempestade de Pelos', custo:2, rar:'epico',    tipo:'ataque',  alvo:'nenhum',  ator:true, mult:1.2, exilio:'unico', icone:'🌪️', desc:'Acerta todos os inimigos com 120% de dano.'},
  emboscada: {nome:'Emboscada Noturna',   custo:2, rar:'epico',    tipo:'ataque',  alvo:'inimigo', ator:true, mult:3, exilio:'unico', icone:'🌑', desc:'300% de dano num inimigo.'},
  folego:    {nome:'Segundo Fôlego',      custo:1, rar:'raro',     tipo:'suporte', alvo:'aliado',  exilio:'unico', icone:'💨', desc:'Cura 60% de um aliado e tira os efeitos ruins.'},
  banquete:  {nome:'Banquete',            custo:0, rar:'raro',     tipo:'suporte', alvo:'nenhum',  exilio:'unico', icone:'🍗', desc:'+3 ⚡ e compra 2 cartas.'},
  bencao:    {nome:'Bênção da Lua Cheia', custo:2, rar:'lendario', tipo:'suporte', alvo:'nenhum',  exilio:'permanente', icone:'🌕', desc:'Cura todo o time, tira os efeitos ruins e dá escudo de 20%.'},
  noveVidas: {nome:'Fúria das Nove Vidas',custo:3, rar:'lendario', tipo:'ataque',  alvo:'nenhum',  exilio:'permanente', icone:'☄️', desc:'12 de dano direto em cada inimigo e atordoa todos.'},
};
/* ---------------------------------------------------------------- CLASSES do avatar (o dono que joga as cartas)
   Cada classe tem cartas próprias (campo `classe`) e um recurso com jeito próprio. Cartas sem classe = neutras (100% pra todos).
   Eficácia fora da classe: arqueiro é o meio-termo (50%), guerreiro x mago são opostos (25%). */
const CLASSES={
  guerreiro:{nome:'Guerreiro', icone:'⚔️', recurso:'Energia', rIco:'⚡', cor:'#e0703a',
    desc:'Bate forte e aguenta muito. 3 de energia por turno, e a Patinha dos seus gatos dá +20% de dano.'},
  mago:     {nome:'Mago',      icone:'🔮', recurso:'Mana',    rIco:'💎', cor:'#8a6cff',
    desc:'Cartas caras e poderosas. A mana começa em 2 e cresce 1 por rodada, até 6.'},
  arqueiro: {nome:'Arqueiro',  icone:'🏹', recurso:'Foco',    rIco:'🎯', cor:'#4fbf6a',
    desc:'Muitas ações rápidas. 3 de foco por turno, e o que sobrar (até 2) passa pro próximo turno.'},
};
function eficacia(classeJogador,id){
  const c=CARTAS[id]; if(!c||!c.classe) return 1;
  if(!classeJogador) return .5;
  if(c.classe===classeJogador) return 1;
  if(c.classe==='arqueiro'||classeJogador==='arqueiro') return .5;
  return .25;
}
/* cartas de classe: o efeito vem de `fx` (resolvido de forma genérica, já com a eficácia) */
Object.assign(CARTAS,{
  // ⚔️ Guerreiro
  investida:{nome:'Investida',        classe:'guerreiro', custo:1, rar:'comum',    tipo:'ataque',  alvo:'inimigo', ator:true, icone:'🐗', desc:'Ataque com 180% de dano.', fx:{dano:1.8}},
  erguido:  {nome:'Escudo Erguido',   classe:'guerreiro', custo:1, rar:'comum',    tipo:'suporte', alvo:'aliado',  icone:'🛡️', desc:'Aliado ganha escudo de 40% da vida máxima.', fx:{escudo:.4}},
  sangue:   {nome:'Golpe Sangrento',  classe:'guerreiro', custo:1, rar:'raro',     tipo:'ataque',  alvo:'inimigo', ator:true, icone:'🩸', desc:'250% de dano, mas o gato perde 15% da própria vida.', fx:{dano:2.5, autoDano:.15}},
  berserk:  {nome:'Fúria Berserker',  classe:'guerreiro', custo:2, rar:'raro',     tipo:'ataque',  alvo:'inimigo', ator:true, icone:'😾', desc:'Quanto menos vida o gato tem, mais forte: de 100% até 300%.', fx:{berserk:true}},
  grito:    {nome:'Grito de Guerra',  classe:'guerreiro', custo:2, rar:'epico',    tipo:'suporte', alvo:'nenhum',  icone:'📯', desc:'Todo o time: +4 ataque por 2 rodadas.', fx:{buffTime:{furia:4,r:2}}},
  vampira:  {nome:'Garra Vampira',    classe:'guerreiro', custo:2, rar:'epico',    tipo:'equip',   alvo:'aliado',  icone:'🧛', desc:'Equipa: cura 30% do dano que o gato causa.'},
  // 🔮 Mago
  faisca:   {nome:'Faísca Arcana',    classe:'mago', custo:1, rar:'comum',    tipo:'suporte', alvo:'inimigo', icone:'✨', desc:'6 de dano direto (ignora defesa). Não gasta a vez de ninguém.', fx:{fixo:6}},
  maldicao: {nome:'Maldição',         classe:'mago', custo:1, rar:'comum',    tipo:'suporte', alvo:'inimigo', icone:'🕯️', desc:'Inimigo: -3 ataque e -3 defesa por 2 rodadas.', fx:{debuff:{fraco:3,medo:3,r:2}}},
  gelo:     {nome:'Raio Congelante',  classe:'mago', custo:2, rar:'raro',     tipo:'suporte', alvo:'inimigo', icone:'❄️', desc:'5 de dano direto, deixa lento e atordoa.', fx:{fixo:5, lento:3, atordoa:true}},
  arcana:   {nome:'Bênção Arcana',    classe:'mago', custo:2, rar:'raro',     tipo:'suporte', alvo:'aliado',  icone:'💫', desc:'Cura 40% e dá escudo de 15% num aliado.', fx:{cura:.4, escudo:.15}},
  estrelas: {nome:'Chuva de Estrelas',classe:'mago', custo:3, rar:'epico',    tipo:'suporte', alvo:'nenhum',  icone:'🌠', desc:'6 de dano direto em todos os inimigos.', fx:{fixoTodos:6}},
  cristal:  {nome:'Cristal de Mana',  classe:'mago', custo:2, rar:'epico',    tipo:'equip',   alvo:'aliado',  icone:'🔷', desc:'Equipa: +1 de recurso por turno enquanto esse gato estiver em campo.'},
  // 🏹 Arqueiro
  flecha:   {nome:'Flecha Rápida',    classe:'arqueiro', custo:0, rar:'comum', tipo:'ataque',  alvo:'inimigo', ator:true, naoGasta:true, icone:'➶', desc:'60% de dano. O gato ainda pode agir depois.', fx:{dano:.6}},
  mira:     {nome:'Mira Certeira',    classe:'arqueiro', custo:1, rar:'comum', tipo:'suporte', alvo:'aliado',  icone:'🎯', desc:'O próximo ataque desse gato é crítico (x2).', fx:{garras:true}},
  leve:     {nome:'Passo Leve',       classe:'arqueiro', custo:1, rar:'raro',  tipo:'suporte', alvo:'aliado',  icone:'🍃', desc:'Aliado: 50% de chance de esquivar do próximo golpe (2 rodadas).', fx:{esquiva:50}},
  saraivada:{nome:'Chuva de Flechas', classe:'arqueiro', custo:2, rar:'raro',  tipo:'ataque',  alvo:'nenhum',  ator:true, naoGasta:true, icone:'🏹', desc:'50% de dano em todos os inimigos. O gato ainda pode agir.', fx:{todos:.5}},
  tripla:   {nome:'Flecha Tripla',    classe:'arqueiro', custo:2, rar:'epico', tipo:'ataque',  alvo:'nenhum',  ator:true, icone:'🔱', desc:'Três golpes de 70% em inimigos ao acaso.', fx:{multi:{n:3,mult:.7}}},
  aljava:   {nome:'Aljava',           classe:'arqueiro', custo:1, rar:'raro',  tipo:'equip',   alvo:'aliado',  icone:'🎒', desc:'Equipa: +2 ataque e +2 velocidade.'},
});
/* cartas que cada classe ganha ao ser escolhida */
const KIT_CLASSE={ guerreiro:['investida','investida','erguido','sangue'], mago:['faisca','faisca','maldicao','arcana'], arqueiro:['flecha','flecha','mira','leve'] };

/* ---------------------------------------------------------------- ESTILOS (etiquetas pro Gato Estelar montar baralhos)
   util = carta de apoio que serve pra qualquer estilo (energia, compra) */
const ESTILOS={
  dano:    {nome:'Dano',         icone:'⚔️', desc:'Bater forte e derrubar rápido. Ataques caros, críticos e buffs de ataque.'},
  tanque:  {nome:'Tanque',       icone:'🛡️', desc:'Aguentar a luta longa: escudos, defesa e cura.'},
  esquiva: {nome:'Esquiva',      icone:'💨', desc:'Velocidade e desvios: o inimigo erra e você contra-ataca.'},
  suporte: {nome:'Suporte',      icone:'💚', desc:'Manter o time de pé: curas, limpeza e buffs no time todo.'},
  controle:{nome:'Controle',     icone:'🌀', desc:'Atrapalhar o inimigo: atordoar, enfraquecer, distrair.'},
  equip:   {nome:'Equipamentos', icone:'🎒', desc:'Montar os gatos aos poucos com acessórios que duram a luta toda.'},
};
const TAGS={
  racao:['util'], sininho:['util'], banquete:['util'], cristal:['util','equip'], sache:['dano','util'],
  arranhao:['dano'], bote:['dano'], duplo:['dano'], bola:['dano'], garras:['dano'], investida:['dano'], sangue:['dano'], berserk:['dano'],
  estrelas:['dano'], mira:['dano'], saraivada:['dano'], tripla:['dano'], tempestade:['dano'], emboscada:['dano'],
  lambida:['suporte'], ronrom:['suporte','tanque'], erva:['dano','suporte'], grito:['dano','suporte'], arcana:['suporte','tanque'],
  folego:['suporte'], bencao:['suporte','tanque'],
  caixa:['tanque','suporte'], erguido:['tanque'], capacete:['tanque','equip'], peitoral:['dano','tanque','equip'], vampira:['tanque','equip','dano'],
  coleira:['dano','equip'], guia:['esquiva','equip'], aljava:['esquiva','equip','dano'], leve:['esquiva','tanque'], flecha:['dano','esquiva'],
  novelo:['controle','esquiva'], pena:['controle'], miado:['controle','dano'], rugido:['dano','controle'], maldicao:['controle'],
  gelo:['controle'], faisca:['dano','controle'], noveVidas:['dano','controle'],
};
Object.keys(CARTAS).forEach(id=>{ CARTAS[id].tags=TAGS[id]||['util']; });

/* ---------------------------------------------------------------- FERREIRO: melhora a carta em até 2 níveis (+25% por nível no efeito)
   vale pra todas as cópias. Equipamentos e cartas sem número não melhoram. */
const MELHORIA_MAX=2;
const SEM_MELHORIA=['capacete','coleira','peitoral','guia','vampira','cristal','aljava','sache','novelo','garras','mira'];
const melhoravel=id=>CARTAS[id]&&!SEM_MELHORIA.includes(id);
const PRECO_MELHORIA={comum:[6,14], raro:[10,24], epico:[18,40], lendario:[30,60]};
/* ---------------------------------------------------------------- POÇÕES (boticário): consumíveis, 1 por turno na luta */
const POCOES={
  vida:   {nome:'Poção de Vida',    icone:'❤️‍🩹', preco:5, alvo:'aliado', desc:'Cura 50% da vida de um gato seu.'},
  forca:  {nome:'Poção de Força',   icone:'💪', preco:8, alvo:'nenhum', desc:'Todo o time: +3 ataque por 2 rodadas.'},
  energia:{nome:'Poção de Energia', icone:'⚡', preco:6, alvo:'nenhum', desc:'+2 de recurso neste turno.'},
  pedra:  {nome:'Poção de Pedra',   icone:'🪨', preco:7, alvo:'aliado', desc:'Escudo de 35% da vida num gato seu.'},
  /* só a Bruxa dá (de graça): jogadas nos inimigos */
  sapo:   {nome:'Poção de Sapo',    icone:'🐸', bruxa:true, alvo:'nenhum', desc:'Todos os inimigos: −3 ataque por 2 rodadas.'},
  veneno: {nome:'Poção Venenosa',   icone:'☠️', bruxa:true, alvo:'nenhum', desc:'Envenena todos os inimigos por 3 rodadas.'},
  lerdeza:{nome:'Poção de Lerdeza', icone:'🐌', bruxa:true, alvo:'nenhum', desc:'Todos os inimigos: −4 velocidade por 2 rodadas.'},
};
// arte só das que já têm desenho; as da Bruxa usam o emoji até chegar a arte
['vida','forca','energia','pedra'].forEach(id=>{ POCOES[id].arte=`img/cartas/pocao_${id}.png`; });
const pocaoIco=p=>p.arte?`<img src="${p.arte}" alt="${p.icone}" />`:`<span aria-hidden="true">${p.icone}</span>`;

const ehExilada=id=>!!(CARTAS[id]&&CARTAS[id].exilio);
const EXILADAS_MAX=5;
const PRECO_PERMANENTE=45;
const PRECO_CARTA={ comum:4, raro:9, epico:18, lendario:35 };
const BARALHO_INICIAL=['racao','racao','arranhao','arranhao','arranhao','lambida','lambida','caixa','caixa','capacete','coleira','coleira','sininho','bote','bote'];
/* baralhos do adversário por dificuldade (campo `ia` da fase) */
const BARALHO_IA=[
  ['arranhao','arranhao','arranhao','arranhao','lambida','lambida','caixa','caixa','coleira','coleira','racao','racao','sininho','bote','bote'],
  ['arranhao','arranhao','arranhao','lambida','lambida','caixa','coleira','peitoral','racao','racao','bote','bote','miado','novelo','capacete'],
  ['arranhao','arranhao','lambida','caixa','peitoral','coleira','racao','racao','bote','bote','miado','bola','duplo','erva','garras'],
];
/* baralho de cada fase da campanha: classe do adversário + cartas (id:qtd). Cresce de 12 a 20 cartas. */
const BARALHO_FASE=[
  {classe:null,        cartas:{arranhao:4,lambida:2,caixa:2,racao:2,bote:2}},
  {classe:null,        cartas:{arranhao:4,lambida:2,caixa:2,racao:2,bote:2,coleira:1}},
  {classe:'guerreiro', cartas:{arranhao:3,investida:2,erguido:1,lambida:2,caixa:1,racao:2,bote:2,coleira:1}},
  {classe:'arqueiro',  cartas:{arranhao:3,flecha:2,mira:1,leve:1,lambida:2,caixa:1,racao:2,bote:2,guia:1}},
  {classe:'guerreiro', cartas:{arranhao:4,investida:2,erguido:1,grito:1,lambida:2,racao:2,bote:2,peitoral:1,tempestade:1}},
  {classe:'mago',      cartas:{arranhao:3,faisca:2,maldicao:2,arcana:1,lambida:1,caixa:1,racao:2,bote:2,miado:1,novelo:1}},
  {classe:'arqueiro',  cartas:{arranhao:3,flecha:2,saraivada:1,mira:1,leve:1,lambida:2,caixa:1,racao:2,bote:2,duplo:1,novelo:1}},
  {classe:'guerreiro', cartas:{arranhao:3,investida:1,sangue:1,berserk:1,erguido:1,grito:1,lambida:2,caixa:1,racao:2,bote:2,duplo:1,bola:1,emboscada:1}},
  {classe:'mago',      cartas:{arranhao:2,faisca:2,maldicao:1,gelo:1,arcana:1,estrelas:1,cristal:1,lambida:2,racao:2,bote:2,duplo:1,erva:1,folego:1}},
  {classe:'mago',      cartas:{arranhao:2,faisca:2,gelo:2,maldicao:1,arcana:1,estrelas:1,cristal:1,lambida:2,racao:2,bote:2,duplo:1,garras:1,rugido:1,miado:1,bencao:1}},
  /* Ato II: 20 cartas */
  {classe:'arqueiro',  cartas:{arranhao:2,flecha:3,saraivada:1,tripla:1,mira:1,leve:1,aljava:1,lambida:2,caixa:1,racao:2,bote:2,duplo:1,novelo:1,guia:1}},
  {classe:'mago',      cartas:{arranhao:2,faisca:2,maldicao:2,gelo:1,arcana:1,estrelas:1,cristal:1,lambida:2,racao:2,bote:2,duplo:1,pena:1,miado:1,folego:1}},
  {classe:'guerreiro', cartas:{arranhao:2,investida:2,sangue:1,berserk:1,erguido:1,grito:1,vampira:1,lambida:2,caixa:1,racao:2,bote:2,duplo:1,rugido:1,emboscada:1,tempestade:1}},
  {classe:'arqueiro',  cartas:{arranhao:2,flecha:3,saraivada:1,tripla:1,mira:1,leve:1,aljava:1,lambida:2,caixa:1,racao:2,bote:2,duplo:1,sache:1,erva:1}},
  {classe:'guerreiro', cartas:{arranhao:2,investida:2,sangue:1,berserk:1,erguido:1,grito:1,vampira:1,lambida:2,caixa:1,racao:2,bote:2,duplo:1,rugido:1,bola:1,bencao:1}},
];
/* regras especiais de chefes (e de alguns adversários): mudam a luta inteira */
const REGRAS={
  pelagem:{nome:'Pelagem de inverno', icone:'🧥', desc:'Todo o time dele começa com escudo de 20% da vida.'},
  bando:  {nome:'Bando unido',        icone:'🐾', desc:'Gato dele que entra da reserva vem com +3 de ataque.'},
  furia:  {nome:'Fúria de chefe',     icone:'💢', desc:'Quando um gato dele cai abaixo da metade da vida, ganha +4 de ataque por 3 rodadas.'},
  lua:    {nome:'Lua cheia',          icone:'🌕', desc:'Ele segura 6 cartas na mão em vez de 5.'},
  ronrom: {nome:'Ronrom eterno',      icone:'💤', desc:'No fim de cada rodada, os gatos dele curam 6% da vida.'},
  espinhos:{nome:'Pelos de espinho',  icone:'🌵', desc:'Quem bate nos gatos dele leva de volta 20% do dano.'},
  veloz:  {nome:'Patas ligeiras',     icone:'💨', desc:'Os gatos dele têm +3 de velocidade.'},
};
function baralhoDaFase(i){
  const d=BARALHO_FASE[i]; if(!d) return {classe:null, cartas:[...BARALHO_IA[(CAMPANHA[i]||{}).ia||0]]};
  const a=[]; for(const [id,q] of Object.entries(d.cartas)) for(let k=0;k<q;k++) a.push(id);
  return {classe:d.classe, cartas:a};
}
function cartasIniciais(){ const o={}; BARALHO_INICIAL.forEach(id=>o[id]=(o[id]||0)+1); return o; }
function cartaAleatoria(){ // pesos por raridade (baú das missões)
  const peso={comum:55,raro:30,epico:12,lendario:3}, ids=Object.keys(CARTAS).filter(id=>CARTAS[id].exilio!=='permanente');
  let t=Math.random()*ids.reduce((a,id)=>a+peso[CARTAS[id].rar],0);
  for(const id of ids){ t-=peso[CARTAS[id].rar]; if(t<=0) return id; }
  return ids[0];
}

/* ícone provisório em pixel: o emoji desenhado em 16x16 e ampliado sem suavizar */
const _artes={};
const ARTE_PRONTA=['racao','arranhao','lambida','caixa','capacete','coleira','sininho','bote','miado','novelo','peitoral','guia','sache','pena','bola','duplo','erva','garras','ronrom','rugido',
  'investida','erguido','sangue','berserk','grito','vampira','faisca','maldicao','gelo','arcana','estrelas','cristal','flecha','mira','leve','saraivada','tripla','aljava',
  'tempestade','emboscada','folego','banquete','bencao','noveVidas'];
ARTE_PRONTA.forEach(id=>{ if(CARTAS[id]) CARTAS[id].arte=`img/cartas/${id}.png`; });
/* ícones de interface em pixel; o texto do lado continua igual */
const ICO=n=>`<img class="ico" src="img/cartas/${n}.png" alt="" />`;
function arteCarta(id){
  const c=CARTAS[id]; if(c.arte) return c.arte;
  if(_artes[id]) return _artes[id];
  try{
    const cv=document.createElement('canvas'); cv.width=cv.height=16; const g=cv.getContext('2d');
    g.font='13px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText(c.icone,8,9);
    _artes[id]=cv.toDataURL();
  }catch(e){ _artes[id]=''; }
  return _artes[id];
}

/* ---------------------------------------------------------------- motor */
const Motor=(()=>{
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const embaralhar=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  function unidade(cat,nivel,lado,forca=1){
    const a0=attrsNoNivel(cat,nivel), a={};
    for(const k in a0) a[k]=Math.max(1,Math.round(a0[k]*forca));
    const e=cat.efeito||{};
    const u={ cat, e, nivel, lado, max:a.vida, hp:a.vida, atk:a.atk, def:a.def, vel:a.vel, cd:0, usos:0, curaCd:0,
      primeiroGolpe:true, ef:{}, eq:{}, atordoado:false, hipnose:false, distraido:false, garras:false,
      escudo:e.escudo||0, renasceu:false, agiu:false };
    if(cat.id==='doido'){ u.atk+=4; u.def=Math.max(0,u.def-2); }
    return u;
  }
  const vivo=u=>u&&u.hp>0;

  /* cria a luta. timeX = [{cat,nivel}] (3 em campo + reservas), baralhoX = ids de cartas */
  function criar({timeJ, timeI, baralhoJ, baralhoI, forcaI=1, energiaI=ENERGIA_TURNO, classeJ=null, melhoriasJ=null, classeI=null, regraI=null}){
    const mk=(t,l,f)=>t.map(g=>{ const u=unidade(g.cat,g.nivel,l,f); if(g.hp!=null) u.hp=Math.max(1,Math.round(u.max*g.hp)); return u; });
    const tj=mk(timeJ,'j',1), ti=mk(timeI,'i',forcaI);
    for(const u of ti){
      if(regraI==='pelagem') u.escudo+=Math.round(u.max*.2);
      if(regraI==='espinhos') u.e={...u.e, espinhos:Math.max(u.e.espinhos||0,.2)};
      if(regraI==='veloz') u.vel+=3;
    }
    const B={ campo:{j:tj.slice(0,3), i:ti.slice(0,3)}, reserva:{j:tj.slice(3), i:ti.slice(3)}, todos:{j:tj, i:ti},
      pilha:{j:embaralhar([...baralhoJ]), i:embaralhar([...baralhoI])}, mao:{j:[],i:[]}, desc:{j:[],i:[]}, mesa:{j:[],i:[]}, exilio:{j:[],i:[]}, queimadas:{j:[],i:[]},
      energia:{j:0,i:0}, energiaTurno:{j:ENERGIA_TURNO,i:energiaI}, lado:'j', rodada:1, ev:[], fim:null, ultimaAtiva:null, classe:{j:classeJ,i:classeI}, melhor:{j:melhoriasJ||{},i:{}}, pocaoUsada:false,
      regra:{j:null,i:regraI}, maoMax:{j:MAO_MAX,i:regraI==='lua'?MAO_MAX+1:MAO_MAX} };
    log(B,'A batalha começou!',{tipo:'inicio'});
    for(const l of ['j','i']) for(const u of B.campo[l]){
      if(u.e.medo){ for(const x of vivos(B,outro(l))) x.ef.medo={...u.e.medo}; log(B,`${nome(u)} assusta o time adversário (-${u.e.medo.v} de defesa)!`,{ator:ref(B,u),tipo:'efeito'}); }
      if(u.e.furia){ for(const x of vivos(B,l)) x.ef.furia={...u.e.furia}; log(B,`${nome(u)} anima o time (+${u.e.furia.v} de ataque)!`,{ator:ref(B,u),tipo:'efeito'}); }
    }
    comprar(B,'i',B.maoMax.i); // a mão do adversário fica virada na mesa durante o seu turno
    iniciarTurno(B,'j');
    return B;
  }

  /* ---- utilidades ---- */
  const outro=l=>l==='j'?'i':'j';
  const vivos=(B,l)=>B.campo[l].filter(vivo);
  const nome=u=>`<b class="${u.lado==='j'?'lado-j':'lado-i'}">${u.cat.nome}</b>`;
  const ref=(B,u)=>({lado:u.lado, idx:B.campo[u.lado].indexOf(u)});
  function foto(B){
    const f=u=>u?{id:u.cat.id,hp:u.hp,max:u.max,escudo:u.escudo,agiu:u.agiu,eq:Object.keys(u.eq),
      st:[u.atordoado&&'💫',u.hipnose&&'🌀',u.distraido&&'🧶',u.ef.veneno&&'🤢',u.ef.furia&&'🔥',u.ef.fraco&&'🥀',(u.ef.medo||u.ef.pena||u.ef.charme)&&'😨',u.ef.lento&&'🐌',u.garras&&'🔪'].filter(Boolean)}:null;
    return {j:B.campo.j.map(f), i:B.campo.i.map(f), rj:B.reserva.j.filter(vivo).length, ri:B.reserva.i.filter(vivo).length,
      en:{...B.energia}, mao:B.mao.j.length, pilha:B.pilha.j.length,
      cartas:{j:{pilha:B.pilha.j.length,desc:B.desc.j.length,mao:B.mao.j.length,exilio:B.exilio.j.length}, i:{pilha:B.pilha.i.length,desc:B.desc.i.length,mao:B.mao.i.length,exilio:B.exilio.i.length}}};
  }
  function log(B,txt,extra={}){ B.ev.push({txt,...extra,est:foto(B)}); }

  const atkDe=u=>u.atk+(u.eq.aljava?Math.round(2*u.eq.aljava):0)+(u.eq.coleira?2:0)+(u.eq.peitoral?3:0)+(u.eq.guia?1:0)+(u.ef.furia?u.ef.furia.v:0)-(u.ef.fraco?u.ef.fraco.v:0)+(u.cat.id==='bolado'&&u.hp<u.max/2?3:0);
  const defDe=(B,u)=>u.def+(u.eq.capacete?3:0)+(u.eq.peitoral?2:0)+(u.cat.id==='serio'&&B.rodada<=2?4:0)
                    -(u.ef.charme?u.ef.charme.v:0)-(u.ef.medo?u.ef.medo.v:0)-(u.ef.pena?u.ef.pena.v:0);
  const velDe=u=>u.vel+(u.eq.aljava?Math.round(2*u.eq.aljava):0)+(u.eq.guia?3:0)-(u.ef.lento?u.ef.lento.v:0);
  const imune=u=>!!u.e.imune||!!u.eq.capacete;

  /* alvos válidos: quem tem "provoca" atrai os ataques de um alvo só */
  function alvosValidos(B,lado){ const l=vivos(B,outro(lado)); const p=l.filter(x=>x.e.provoca); return p.length?p:l; }

  function ferir(B,u,dano){
    if(u.escudo>0){ const abs=Math.min(u.escudo,dano); u.escudo-=abs; dano-=abs; }
    u.hp=Math.max(0,u.hp-dano);
    if(u.hp<=0 && u.e.renasce && !u.renasceu){ u.renasceu=true; u.ef={}; u.pendRenasce=true; }
    return dano;
  }
  function renascer(B,u){
    if(!u.pendRenasce) return; u.pendRenasce=false;
    u.hp=Math.max(1,Math.round(u.max*u.e.renasce));
    log(B,`${nome(u)} se levanta de novo! <b>+${u.hp}</b>`,{alvo:ref(B,u),tipo:'cura',valor:u.hp});
  }
  function curar(B,at,alvo,v,limpar){
    const antes=alvo.hp; alvo.hp=Math.min(alvo.max,alvo.hp+v);
    if(limpar){ alvo.ef={}; alvo.atordoado=false; alvo.hipnose=false; alvo.distraido=false; }
    log(B,`${at?nome(at)+' cura ':''}${nome(alvo)}${at?'':' recupera'}: <b>+${alvo.hp-antes}</b>${limpar?' e fica sem efeitos ruins':''}`,{ator:at&&ref(B,at),alvo:ref(B,alvo),tipo:'cura',valor:alvo.hp-antes});
  }

  /* um golpe (com todas as habilidades passivas dos gatos) */
  function golpe(B,at,alvo,{mult=1,segundo=false,rotulo=''}={}){
    if(!vivo(at)||!vivo(alvo)) return;
    if(at.distraido){ at.distraido=false; log(B,`${nome(at)} se distrai com o novelo e erra!`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'erro'}); return; }
    if(at.cat.id!=='zoio'){
      if(alvo.cat.id==='timido' && Math.random()<.30){ log(B,`${nome(alvo)} se esconde e esquiva!`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'erro'}); return; }
      if(alvo.cat.id==='ble' && Math.random()<.20){ log(B,`Blé! ${nome(at)} erra o ataque.`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'erro'}); return; }
      if(alvo.ef.esquiva && Math.random()*100<alvo.ef.esquiva.v){ delete alvo.ef.esquiva; log(B,`${nome(alvo)} dá um passo leve e esquiva!`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'erro'}); return; }
      if(alvo.e.esquiva && Math.random()<alvo.e.esquiva){ log(B,`${nome(alvo)} esquiva!`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'erro'}); return; }
      const dv=velDe(alvo)-velDe(at);
      if(dv>0 && Math.random()<Math.min(.25,dv*.03)){ log(B,`${nome(alvo)} é mais rápido e desvia!`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'erro'}); return; }
    }
    let def=defDe(B,alvo), extra='';
    if(at.cat.id==='bagre' && at.primeiroGolpe){ def=0; extra=' (escorregou, ignorou a defesa)'; }
    if(at.e.emboscada && at.primeiroGolpe){ mult*=2; extra=' (de surpresa!)'; }
    at.primeiroGolpe=false;
    if(at.e.executa && alvo.hp/alvo.max<at.e.executa){ mult*=2; extra=' (golpe final!)'; }
    if(at.garras){ at.garras=false; mult*=2; extra=' (garras afiadas!)'; }
    else if(at.e.critico && Math.random()<at.e.critico){ mult*=2; extra=' (crítico!)'; }
    const varia=at.cat.id==='lele'?rnd(.4,2):rnd(.85,1.15);
    if(at.cat.id==='lele' && varia>1.6) extra=' (surto crítico!)';
    let dano=Math.max(1,Math.round(Math.max(1,atkDe(at))*18/(10+Math.max(0,def))*varia*mult));
    if(alvo.e.blindado) dano=Math.max(1,dano-alvo.e.blindado);
    const tinhaEscudo=alvo.escudo>0, entrou=ferir(B,alvo,dano);
    if(tinhaEscudo && entrou<dano) extra+=` (escudo segurou ${dano-entrou})`;
    if(at.cat.id==='banho') alvo.ef.lento={v:3,r:2};
    if(at.cat.id==='sorriso') alvo.ef.charme={v:2,r:2};
    if(at.e.veneno && vivo(alvo)) alvo.ef.veneno={...at.e.veneno};
    if(at.e.enfraquece && vivo(alvo)) alvo.ef.fraco={...at.e.enfraquece};
    log(B,`${rotulo}${nome(at)} ataca ${nome(alvo)}: <b>-${entrou}</b>${extra}${alvo.hp<=0?' — nocaute!':''}`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'golpe',valor:entrou});
    renascer(B,alvo);
    const roubo=(at.e.roubo||0)+(at.eq.vampira?.3*at.eq.vampira:0);
    if(roubo && entrou>0 && vivo(at)){ const a=at.hp; at.hp=Math.min(at.max,at.hp+Math.max(1,Math.round(entrou*roubo)));
      if(at.hp>a) log(B,`${nome(at)} recupera <b>+${at.hp-a}</b>`,{alvo:ref(B,at),tipo:'cura',valor:at.hp-a}); }
    if(alvo.e.espinhos && entrou>0 && vivo(at) && vivo(alvo)){ const d=ferir(B,at,Math.max(1,Math.round(entrou*alvo.e.espinhos)));
      log(B,`${nome(alvo)} devolve <b>-${d}</b> em ${nome(at)}`,{ator:ref(B,alvo),alvo:ref(B,at),tipo:'golpe',valor:d}); renascer(B,at); }
    if(at.e.atordoa && vivo(alvo) && !imune(alvo) && Math.random()<at.e.atordoa){ alvo.atordoado=true; log(B,`${nome(alvo)} fica atordoado!`,{alvo:ref(B,alvo),tipo:'efeito'}); }
    if(at.e.duplo && !segundo && vivo(at) && Math.random()<at.e.duplo){
      const l=alvosValidos(B,at.lado); const t=l[Math.floor(Math.random()*l.length)];
      if(t){ log(B,`${nome(at)} ataca de novo!`,{ator:ref(B,at),tipo:'efeito'}); golpe(B,at,t,{segundo:true}); }
    }
  }
  function atordoar(B,at,t,txt){ if(vivo(t)&&!imune(t)){ t.atordoado=true; log(B,txt||`${nome(t)} fica atordoado!`,{ator:at&&ref(B,at),alvo:ref(B,t),tipo:'efeito'}); } }

  /* depois de cada ação: nocauteados saem, reserva entra, checa o fim */
  function arrumar(B){
    for(const l of ['j','i']){
      B.campo[l].forEach((u,i)=>{
        if(u && !vivo(u) && !u.saiu){
          u.saiu=true;
          const k=B.reserva[l].findIndex(vivo);
          if(k>=0){ const r=B.reserva[l].splice(k,1)[0]; B.campo[l][i]=r; r.agiu=l===B.lado; // quem entra no meio do turno só age no próximo
            log(B,`${nome(r)} entra na luta no lugar de ${nome(u)}!`,{alvo:{lado:l,idx:i},tipo:'entra'});
            if(B.regra&&B.regra[l]==='bando'){ r.ef.furia={v:3,r:99}; log(B,`🐾 O bando anima ${nome(r)}: <b>+3 ataque</b>!`,{alvo:{lado:l,idx:i},tipo:'efeito'}); } }
        }
      });
    }
    for(const l of ['j','i']) if(B.regra&&B.regra[l]==='furia') for(const u of vivos(B,l)) if(!u.enfureceu && u.hp/u.max<.5){
      u.enfureceu=true; u.ef.furia={v:4,r:3}; log(B,`💢 ${nome(u)} se enfurece: <b>+4 ataque</b>!`,{alvo:ref(B,u),tipo:'efeito'}); }
    if(!B.fim){
      const semJ=!vivos(B,'j').length, semI=!vivos(B,'i').length;
      if(semI||semJ){ B.fim={venceu:semI&&!semJ}; log(B,B.fim.venceu?'🏆 Vitória!':'💀 Derrota…',{tipo:'fim'}); }
    }
  }

  /* ---- turnos ---- */
  /* compra n cartas. Regra do baralho: o cemitério só volta (embaralhado) quando o monte chega a ZERO.
     Sobrou menos que n no monte? Vem só o que sobrou — é aí que mora o perigo. */
  function comprar(B,l,n){
    if(!B.pilha[l].length && B.desc[l].length){
      B.pilha[l]=embaralhar(B.desc[l]); B.desc[l]=[];
      if(l==='j') log(B,'🔄 Seu monte acabou: o cemitério foi embaralhado de volta.',{tipo:'efeito',lado:l});
    }
    let c=0;
    const cap=(B.maoMax&&B.maoMax[l])||MAO_MAX;
    for(let k=0;k<n && B.mao[l].length<cap && B.pilha[l].length;k++){ B.mao[l].push(B.pilha[l].pop()); c++; }
    return c;
  }
  function iniciarTurno(B,l){
    if(B.fim) return;
    const sobra=B.energia[l];
    B.lado=l; if(l==='j') B.pocaoUsada=false;
    const cl=B.classe&&B.classe[l];
    if(cl==='mago') B.energiaTurno[l]=Math.min(6,1+B.rodada);
    else if(cl==='arqueiro') B.energiaTurno[l]=ENERGIA_TURNO+Math.min(2,Math.max(0,sobra));
    const cristais=vivos(B,l).reduce((a,u)=>a+(u.eq.cristal&&u.eq.cristal>=.5?1:0),0);
    B.energia[l]=B.energiaTurno[l]+cristais;
    comprar(B,l,(B.maoMax&&B.maoMax[l])||MAO_MAX);
    log(B,l==='j'?`— Seu turno (rodada ${B.rodada}) —`:'— Turno do adversário —',{tipo:'turno',lado:l});
    for(const u of vivos(B,l)){
      u.agiu=false;
      if(u.cd>0) u.cd--;
      if(u.curaCd>0) u.curaCd--;
      // passivas de cura automáticas
      if(u.cat.id==='soneca' && u.hp<u.max*.4 && u.usos<3){ u.usos++; const a=u.hp; u.hp=Math.min(u.max,u.hp+5); log(B,`${nome(u)} tira um cochilo: <b>+${u.hp-a}</b>`,{alvo:ref(B,u),tipo:'cura',valor:u.hp-a}); }
      if(u.e.cura && !u.curaCd){
        const c=u.e.cura, al=vivos(B,l);
        if(c.time && al.some(a=>a.hp/a.max<.7)){ for(const a of al) if(a.hp<a.max) curar(B,u,a,c.v); u.curaCd=c.rec; }
        else if(!c.time){ const a=al.sort((x,y)=>x.hp/x.max-y.hp/y.max)[0]; if(a&&a.hp/a.max<.7){ curar(B,u,a,c.v); u.curaCd=c.rec; } }
      }
    }
    // atordoados e hipnotizados perdem a vez
    for(const u of vivos(B,l)){
      if(u.atordoado){ u.atordoado=false; u.agiu=true; log(B,`${nome(u)} está atordoado e perde a vez.`,{ator:ref(B,u),tipo:'efeito'}); }
      else if(u.hipnose){
        u.hipnose=false; u.agiu=true;
        const outros=vivos(B,l).filter(x=>x!==u);
        if(outros.length){ log(B,`${nome(u)} está hipnotizado e ataca o próprio time!`,{ator:ref(B,u),tipo:'efeito'}); golpe(B,u,outros[Math.floor(Math.random()*outros.length)]); arrumar(B); }
        else log(B,`${nome(u)} está hipnotizado e fica parado.`,{ator:ref(B,u),tipo:'efeito'});
      }
    }
  }
  function fimDeRodada(B){
    for(const l of ['j','i']) for(const u of vivos(B,l)){
      if(u.ef.veneno){ const d=ferir(B,u,u.ef.veneno.v); log(B,`${nome(u)} sente o veneno: <b>-${d}</b>${u.hp<=0?' — nocaute!':''}`,{alvo:ref(B,u),tipo:'golpe',valor:d}); renascer(B,u); }
      if(vivo(u) && B.regra&&B.regra[l]==='ronrom' && u.hp<u.max){ const a=u.hp; u.hp=Math.min(u.max,u.hp+Math.max(1,Math.round(u.max*.06))); log(B,`💤 ${nome(u)} ronrona: <b>+${u.hp-a}</b>`,{alvo:ref(B,u),tipo:'cura',valor:u.hp-a}); }
      if(vivo(u) && u.e.regen && u.hp<u.max){ const a=u.hp; u.hp=Math.min(u.max,u.hp+u.e.regen); log(B,`${nome(u)} ronrona: <b>+${u.hp-a}</b>`,{alvo:ref(B,u),tipo:'cura',valor:u.hp-a}); }
    }
    for(const l of ['j','i']) for(const u of B.todos[l]) for(const k of Object.keys(u.ef)) if(--u.ef[k].r<=0) delete u.ef[k];
    arrumar(B);
    B.rodada++;
    if(!B.fim && B.rodada>LIMITE_RODADAS){
      const pct=l=>B.todos[l].reduce((a,u)=>a+Math.max(0,u.hp)/u.max,0);
      B.fim={venceu:pct('j')>=pct('i'), tempo:true};
      log(B,`Tempo esgotado! Vence quem tem mais vida: ${B.fim.venceu?'seu time':'o adversário'}.`,{tipo:'efeito'});
      log(B,B.fim.venceu?'🏆 Vitória!':'💀 Derrota…',{tipo:'fim'});
    }
  }
  function encerrarTurno(B){
    if(B.fim) return;
    const l=B.lado;
    B.desc[l].push(...B.mao[l]); B.mao[l]=[];
    if(l==='j'){ iniciarTurno(B,'i'); jogarIA(B,'i'); if(!B.fim){ B.desc.i.push(...B.mao.i); B.mao.i=[]; comprar(B,'i',B.maoMax.i); fimDeRodada(B); iniciarTurno(B,'j'); } }
  }

  /* ---- ações (retornam string de erro ou null) ---- */
  const podeAgir=(B,u)=>vivo(u) && u.lado===B.lado && !u.agiu;
  function patinha(B,at,alvo){
    if(B.fim) return 'A luta acabou.';
    if(!podeAgir(B,at)) return 'Esse gato já agiu neste turno.';
    if(!alvosValidos(B,at.lado).includes(alvo)) return 'Tem um gato provocando: ataque ele!';
    at.agiu=true;   // a patinha é grátis: só gasta a vez do gato
    golpe(B,at,alvo,{rotulo:'🐾 ', mult:B.classe&&B.classe[at.lado]==='guerreiro'?1.2:1}); arrumar(B); return null;
  }
  function ativaDe(B,u){ const a=ATIVAS[u.cat.id]; if(!a) return null; return a==='tatica' ? (B.ultimaAtiva&&B.ultimaAtiva!=='tatica'?B.ultimaAtiva:null) : a; }
  function habilidade(B,at,alvo){
    if(B.fim) return 'A luta acabou.';
    const tipo=ativaDe(B,at); if(!tipo) return ATIVAS[at.cat.id]==='tatica'?'Ninguém usou habilidade ainda pra copiar.':'Esse gato não tem habilidade ativa.';
    if(!podeAgir(B,at)) return 'Esse gato já agiu neste turno.';
    if(at.cd>0) return `Recarregando (${at.cd} turno${at.cd>1?'s':''}).`;
    if(B.energia[at.lado]<1) return 'Sem energia.';
    const precisaAlvo = tipo==='berro'||tipo==='hipnose';
    if(precisaAlvo && !alvosValidos(B,at.lado).includes(alvo)) return 'Escolha um inimigo válido.';
    const pre = ATIVAS[at.cat.id]==='tatica' ? '🧠 Tática! ' : '';
    if(tipo==='buque'||tipo==='dose'){
      const al=vivos(B,at.lado), a = tipo==='dose' ? (al.find(x=>Object.keys(x.ef).length||x.atordoado||x.hipnose)||al.sort((x,y)=>x.hp/x.max-y.hp/y.max)[0]) : al.sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];
      B.energia[at.lado]-=1; at.agiu=true; at.cd=RECARGA_ATIVA[ATIVAS[at.cat.id]];
      log(B,`${pre}${nome(at)} usa <b>${NOME_ATIVA[tipo]}</b>!`,{ator:ref(B,at),tipo:'efeito'});
      curar(B,at,a,tipo==='dose'?8:6,tipo==='dose');
    }else{
      B.energia[at.lado]-=1; at.agiu=true; at.cd=RECARGA_ATIVA[ATIVAS[at.cat.id]];
      golpe(B,at,alvo,{rotulo:`${pre}✨ ${NOME_ATIVA[tipo]}: `});
      if(tipo==='berro') atordoar(B,at,alvo,`${nome(at)} solta um BERRO! ${nome(alvo)} fica atordoado.`);
      if(tipo==='hipnose' && vivo(alvo) && !imune(alvo)){ alvo.hipnose=true; log(B,`${nome(at)} hipnotiza ${nome(alvo)}!`,{ator:ref(B,at),alvo:ref(B,alvo),tipo:'efeito'}); }
    }
    B.ultimaAtiva=tipo; arrumar(B); return null;
  }
  function trocar(B,at,r){
    if(B.fim) return 'A luta acabou.';
    const l=at.lado; if(l!==B.lado||!vivo(at)) return 'Não dá pra trocar agora.';
    if(!vivo(r)||!B.reserva[l].includes(r)) return 'Reserva indisponível.';
    if(B.energia[l]<1) return 'Sem energia.';
    B.energia[l]-=1;
    const i=B.campo[l].indexOf(at), j=B.reserva[l].indexOf(r);
    B.campo[l][i]=r; B.reserva[l][j]=at; r.agiu=true;
    log(B,`🔄 ${nome(r)} entra no lugar de ${nome(at)}.`,{alvo:{lado:l,idx:i},tipo:'entra'});
    return null;
  }
  function jogarCarta(B,iMao,at,alvo){
    if(B.fim) return 'A luta acabou.';
    const l=B.lado, id=B.mao[l][iMao], c=CARTAS[id]; if(!c) return 'Carta inválida.';
    if(B.energia[l]<c.custo) return 'Energia insuficiente.';
    if(c.ator && !c.naoGasta && !podeAgir(B,at)) return 'Escolha um gato que ainda não agiu.';
    if(c.ator && c.naoGasta && !(vivo(at)&&at.lado===l)) return 'Escolha um gato seu.';
    if(c.alvo==='inimigo' && (!vivo(alvo)||alvo.lado===l)) return 'Escolha um inimigo.';
    if(c.alvo==='inimigo' && c.tipo==='ataque' && !alvosValidos(B,l).includes(alvo)) return 'Tem um gato provocando: ataque ele!';
    if(c.alvo==='aliado' && (!vivo(alvo)||alvo.lado!==l)) return 'Escolha um gato do seu time.';
    if(id==='sache' && !alvo.agiu) return 'Esse gato ainda pode agir.';
    if(c.tipo==='equip' && alvo.eq[id]) return 'Ele já está usando isso.';
    B.energia[l]-=c.custo; B.mao[l].splice(iMao,1);
    if(c.tipo==='equip') B.mesa[l].push(id);        // equipamento fica na mesa, fora do ciclo
    else if(c.exilio){ B.exilio[l].push(id); if(c.exilio==='permanente') B.queimadas[l].push(id); } // exilada: sai da luta
    else B.desc[l].push(id);
    if(c.ator && !c.naoGasta) at.agiu=true;
    const k=eficacia(B.classe&&B.classe[l],id);
    const lv=(B.melhor&&B.melhor[l][id])||0, u=1+.25*lv; // ferreiro
    const quem=c.ator?nome(at):(l==='j'?'Você':'O adversário');
    log(B,`🃏 ${quem} usa <b>${c.nome}</b>${c.alvo!=='nenhum'&&!c.ator?' em '+nome(alvo):''}${k<1?` <small>(${Math.round(k*100)}%: fora da classe)</small>`:''}.`,{tipo:'carta',carta:id,lado:l,ator:c.ator?ref(B,at):null});
    if(c.fx){ efeitoFx(B,c,at,alvo,k*u); arrumar(B); return null; }
    if(c.classe && c.tipo==='equip'){ alvo.eq[id]=k; log(B,`${nome(alvo)} equipa ${c.icone} ${c.nome}${k<1?` (${Math.round(k*100)}%)`:''}.`,{alvo:ref(B,alvo),tipo:'efeito'}); arrumar(B); return null; }
    switch(id){
      case 'racao': B.energia[l]+=2+lv; break;
      case 'sininho': comprar(B,l,2+(lv>=2?1:0)); break;
      case 'arranhao': case 'bote': golpe(B,at,alvo,{mult:c.mult*u}); break;
      case 'miado': golpe(B,at,alvo,{mult:c.mult*u}); atordoar(B,at,alvo); break;
      case 'rugido': golpe(B,at,alvo,{mult:c.mult*u}); atordoar(B,at,alvo); break;
      case 'duplo': golpe(B,at,alvo,{mult:c.mult*u}); if(vivo(alvo)) golpe(B,at,alvo,{mult:c.mult*u,segundo:true}); break;
      case 'bola': for(const t of vivos(B,outro(l))) golpe(B,at,t,{mult:c.mult*u,segundo:true}); break;
      case 'lambida': curar(B,null,alvo,Math.max(1,Math.round(alvo.max*.3*u))); break;
      case 'ronrom': for(const a of vivos(B,l)) curar(B,null,a,Math.max(1,Math.round(a.max*.35*u)),true); break;
      case 'caixa': alvo.escudo+=Math.round(alvo.max*.25*u); log(B,`${nome(alvo)} se esconde na caixa: escudo de <b>${alvo.escudo}</b>.`,{alvo:ref(B,alvo),tipo:'efeito'}); break;
      case 'capacete': case 'coleira': case 'peitoral': case 'guia': alvo.eq[id]=true; log(B,`${nome(alvo)} equipa ${c.icone} ${c.nome}.`,{alvo:ref(B,alvo),tipo:'efeito'}); break;
      case 'sache': alvo.agiu=false; log(B,`${nome(alvo)} come o sachê e pode agir de novo!`,{alvo:ref(B,alvo),tipo:'efeito'}); break;
      case 'novelo': alvo.distraido=true; log(B,`${nome(alvo)} fica de olho no novelo…`,{alvo:ref(B,alvo),tipo:'efeito'}); break;
      case 'pena': alvo.ef.pena={v:3+lv,r:2}; log(B,`${nome(alvo)} se distrai com a pena (-${3+lv} defesa).`,{alvo:ref(B,alvo),tipo:'efeito'}); break;
      case 'erva': for(const a of vivos(B,l)) a.ef.furia={v:3+lv,r:2}; log(B,`O time cheira a erva-de-gato: <b>+${3+lv} ataque</b>!`,{tipo:'efeito'}); break;
      case 'tempestade': for(const t of vivos(B,outro(l))) golpe(B,at,t,{mult:c.mult*u,segundo:true}); break;
      case 'emboscada': golpe(B,at,alvo,{mult:c.mult*u}); break;
      case 'folego': curar(B,null,alvo,Math.max(1,Math.round(alvo.max*.6*u)),true); break;
      case 'banquete': B.energia[l]+=3+lv; comprar(B,l,2); break;
      case 'bencao': for(const a of vivos(B,l)){ curar(B,null,a,a.max,true); a.escudo+=Math.round(a.max*.2); } log(B,'🌕 A lua cheia protege o time: <b>escudo</b> em todos!',{tipo:'efeito'}); break;
      case 'noveVidas': for(const t of vivos(B,outro(l))){ const d=ferir(B,t,12+4*lv); log(B,`☄️ ${nome(t)} leva <b>-${d}</b>${t.hp<=0?' — nocaute!':''}`,{alvo:ref(B,t),tipo:'golpe',valor:d}); renascer(B,t); atordoar(B,null,t); } break;
      case 'garras': alvo.garras=true; log(B,`${nome(alvo)} afia as garras.`,{alvo:ref(B,alvo),tipo:'efeito'}); break;
    }
    arrumar(B); return null;
  }

  /* poção (boticário): 1 por turno, só do jogador */
  function pocao(B,tipo,alvo){
    if(B.fim||B.lado!=='j') return 'Agora não dá.';
    if(B.pocaoUsada) return 'Só uma poção por turno.';
    const P=POCOES[tipo]; if(!P) return 'Poção inválida.';
    if(P.alvo==='aliado' && !(vivo(alvo)&&alvo.lado==='j')) return 'Escolha um gato seu.';
    if(tipo==='vida' && alvo.hp>=alvo.max) return 'Esse gato já está com a vida cheia.';
    B.pocaoUsada=true;
    log(B,`🧪 Você bebe… quer dizer, dá ${P.icone} <b>${P.nome}</b>${alvo?' pra '+nome(alvo):''}.`,{tipo:'carta',lado:'j'});
    if(tipo==='vida') curar(B,null,alvo,Math.max(1,Math.round(alvo.max*.5)));
    if(tipo==='pedra'){ alvo.escudo+=Math.round(alvo.max*.35); log(B,`${nome(alvo)} fica duro como pedra: escudo <b>${alvo.escudo}</b>.`,{alvo:ref(B,alvo),tipo:'efeito'}); }
    if(tipo==='forca'){ for(const a of vivos(B,'j')) a.ef.furia={v:3,r:2}; log(B,'O time fica forte: <b>+3 ataque</b>!',{tipo:'efeito'}); }
    if(tipo==='energia') B.energia.j+=2;
    if(tipo==='sapo'){ for(const a of vivos(B,'i')) a.ef.fraco={v:3,r:2}; log(B,'🐸 Os inimigos viram meio sapos: <b>−3 ataque</b>!',{tipo:'efeito'}); }
    if(tipo==='veneno'){ for(const a of vivos(B,'i')) a.ef.veneno={v:Math.max(2,Math.round(a.max*.07)),r:3}; log(B,'☠️ Uma nuvem verde envenena os inimigos!',{tipo:'efeito'}); }
    if(tipo==='lerdeza'){ for(const a of vivos(B,'i')) a.ef.lento={v:4,r:2}; log(B,'🐌 Os inimigos ficam lerdos: <b>−4 velocidade</b>!',{tipo:'efeito'}); }
    arrumar(B); return null;
  }

  /* efeito genérico das cartas de classe; k = eficácia (1, .5 ou .25) */
  function efeitoFx(B,c,at,alvo,k){
    const fx=c.fx, l=B.lado, n=v=>Math.max(1,Math.round(v*k));
    if(fx.dano) golpe(B,at,alvo,{mult:fx.dano*k});
    if(fx.berserk) golpe(B,at,alvo,{mult:(1+2*(1-Math.max(0,at.hp)/at.max))*k, rotulo:'😾 '});
    if(fx.autoDano && vivo(at)){ const d=ferir(B,at,Math.max(1,Math.round(at.max*fx.autoDano))); log(B,`${nome(at)} se machuca no golpe: <b>-${d}</b>`,{alvo:ref(B,at),tipo:'golpe',valor:d}); renascer(B,at); }
    if(fx.todos) for(const t of vivos(B,outro(l))) golpe(B,at,t,{mult:fx.todos*k,segundo:true});
    if(fx.multi) for(let i=0;i<fx.multi.n;i++){ const vs=alvosValidos(B,l); if(!vs.length||!vivo(at)) break; golpe(B,at,vs[Math.floor(Math.random()*vs.length)],{mult:fx.multi.mult*k,segundo:true}); }
    const direto=(t,v)=>{ const d=ferir(B,t,n(v)); log(B,`${c.icone} ${nome(t)} leva <b>-${d}</b>${t.hp<=0?' — nocaute!':''}`,{alvo:ref(B,t),tipo:'golpe',valor:d}); renascer(B,t); };
    if(fx.fixo && vivo(alvo)) direto(alvo,fx.fixo);
    if(fx.fixoTodos) for(const t of vivos(B,outro(l))) direto(t,fx.fixoTodos);
    if(fx.lento && vivo(alvo)) alvo.ef.lento={v:n(fx.lento),r:2};
    if(fx.atordoa && k>=.5 && vivo(alvo)) atordoar(B,null,alvo);
    if(fx.debuff && vivo(alvo)){ const d=fx.debuff; if(d.fraco) alvo.ef.fraco={v:n(d.fraco),r:d.r}; if(d.medo) alvo.ef.medo={v:n(d.medo),r:d.r};
      log(B,`${nome(alvo)} fica amaldiçoado (-${n(d.fraco)} ataque, -${n(d.medo)} defesa).`,{alvo:ref(B,alvo),tipo:'efeito'}); }
    if(fx.cura && vivo(alvo)) curar(B,null,alvo,n(alvo.max*fx.cura));
    if(fx.escudo && vivo(alvo)){ alvo.escudo+=n(alvo.max*fx.escudo); log(B,`${nome(alvo)} ganha escudo: <b>${alvo.escudo}</b>.`,{alvo:ref(B,alvo),tipo:'efeito'}); }
    if(fx.buffTime){ for(const a of vivos(B,l)) a.ef.furia={v:n(fx.buffTime.furia),r:fx.buffTime.r}; log(B,`O time se inflama: <b>+${n(fx.buffTime.furia)} ataque</b>!`,{tipo:'efeito'}); }
    if(fx.garras && vivo(alvo)){ if(k>=.5){ alvo.garras=true; log(B,`${nome(alvo)} mira com cuidado.`,{alvo:ref(B,alvo),tipo:'efeito'}); } else log(B,'A mira falhou (fora da classe).',{tipo:'erro'}); }
    if(fx.esquiva && vivo(alvo)){ alvo.ef.esquiva={v:n(fx.esquiva),r:2}; log(B,`${nome(alvo)} fica leve: <b>${n(fx.esquiva)}%</b> de esquiva.`,{alvo:ref(B,alvo),tipo:'efeito'}); }
  }

  /* ---------------------------------------------------------------- IA
     Joga um turno inteiro pelo lado `l` (o adversário; também serve pra simular o jogador). */
  function jogarIA(B,l){
    const inim=()=>alvosValidos(B,l);
    const ferido=lim=>vivos(B,l).filter(a=>a.hp/a.max<lim).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];
    const prontos=()=>vivos(B,l).filter(u=>!u.agiu).sort((a,b)=>velDe(b)-velDe(a));
    const escolherAlvo=(at,mult=1)=>{ const ts=inim(); if(!ts.length) return null;
      // prefere quem dá pra nocautear; senão o mais fraco (com um pouco de sorte no meio)
      const est=t=>Math.max(1,Math.round(atkDe(at)*18/(10+Math.max(0,defDe(B,t)))*mult));
      const mata=ts.filter(t=>t.hp+t.escudo<=est(t)).sort((a,b)=>b.max-a.max);
      if(mata.length) return mata[0];
      return Math.random()<.7 ? ts.slice().sort((a,b)=>(a.hp+a.escudo)-(b.hp+b.escudo))[0] : ts[Math.floor(Math.random()*ts.length)]; };
    const temCarta=id=>B.mao[l].indexOf(id);
    /* cartas de classe e exiladas: decide pelo efeito (fx) em vez do nome */
    const especial=()=>{
      const prt=prontos(), cl=B.classe&&B.classe[l];
      const forteAt=()=>vivos(B,l).slice().sort((x,y)=>atkDe(y)-atkDe(x))[0];
      const ids=[...new Set(B.mao[l])].filter(id=>{ const c=CARTAS[id]; return (c.fx||c.exilio||(c.classe&&c.tipo==='equip')) && c.custo<=B.energia[l] && eficacia(cl,id)>=.5; })
        .sort((a,b)=>CARTAS[b].custo-CARTAS[a].custo);
      for(const id of ids){
        const c=CARTAS[id], fx=c.fx||{}; let at=null, alvo=null;
        if(c.ator){ at=c.naoGasta?(prt[0]||forteAt()):prt[0]; if(!at) continue;
          if(fx.berserk && at.hp/at.max>.6) continue;
          if(fx.autoDano && at.hp/at.max<.35) continue; }
        if(c.tipo==='equip'){
          if(B.energia[l]-c.custo<Math.min(1,prt.length)) continue;
          alvo=vivos(B,l).filter(x=>!x.eq[id]).sort((x,y)=>atkDe(y)-atkDe(x))[0];
        } else if(c.alvo==='aliado'){
          if(fx.cura||id==='folego') alvo=ferido(id==='folego'?.4:.5);
          else if(fx.escudo){ const f=ferido(.65); alvo=f&&!f.escudo?f:null; }
          else if(fx.garras){ if(B.energia[l]-c.custo<1) continue; alvo=prt.find(u=>!u.garras)||null; }
          else if(fx.esquiva){ const f=ferido(.7); alvo=f&&!f.ef.esquiva?f:null; }
        } else if(c.alvo==='inimigo'){
          const ts=inim(); if(!ts.length) continue;
          if(fx.debuff) alvo=ts.filter(t=>!t.ef.fraco).sort((a,b)=>atkDe(b)-atkDe(a))[0];
          else if(fx.atordoa) alvo=ts.filter(t=>!t.atordoado&&!imune(t)).sort((a,b)=>atkDe(b)-atkDe(a))[0];
          else if(fx.fixo) alvo=ts.slice().sort((a,b)=>(a.hp+a.escudo)-(b.hp+b.escudo))[0];
          else alvo=escolherAlvo(at||prt[0]||forteAt(), fx.dano||c.mult||1);
        } else { // sem alvo
          const n=inim().length;
          if(fx.buffTime && prt.length<2) continue;
          if((fx.todos||fx.fixoTodos||id==='tempestade') && n<2) continue;
          if(id==='bencao' && vivos(B,l).filter(a=>a.hp/a.max<.6).length<2) continue;
          if(!n && id!=='banquete' && id!=='bencao') continue;
        }
        if(c.alvo!=='nenhum' && !alvo) continue;
        if(jogarCarta(B,B.mao[l].indexOf(id),at,alvo)===null) return true;
      }
      return false;
    };
    let guarda=40;
    while(!B.fim && guarda--){
      const en=B.energia[l], mao=B.mao[l], prt=prontos();
      const tenta=(id,at,alvo)=>{ const i=temCarta(id); return i>=0 && CARTAS[id].custo<=B.energia[l] && jogarCarta(B,i,at,alvo)===null; };
      if(tenta('racao')) continue;
      if(tenta('sininho')) continue;
      const f=ferido(.45); if(f && (tenta('lambida',null,f))) continue;
      if(vivos(B,l).filter(a=>a.hp/a.max<.6).length>=2 && tenta('ronrom')) continue;
      const f2=ferido(.6); if(f2 && !f2.escudo && tenta('caixa',null,f2)) continue;
      // equipa o melhor atacante sem aquele item (se sobrar energia pra atacar)
      let equipou=false;
      for(const id of ['peitoral','coleira','guia','capacete']){
        const i=temCarta(id); if(i<0) continue;
        if(B.energia[l]-CARTAS[id].custo < Math.min(1,prt.length)) continue;
        const a=vivos(B,l).filter(x=>!x.eq[id]).sort((x,y)=>atkDe(y)-atkDe(x))[0];
        if(a && jogarCarta(B,i,null,a)===null){ equipou=true; break; }
      }
      if(equipou) continue;
      if(especial()) continue;
      if(prt.length>=2 && en>=3 && tenta('erva')) continue;
      const jaAgiu=vivos(B,l).find(u=>u.agiu&&!u.atordoado);
      if(jaAgiu && prt.length===0 && en>=2 && tenta('sache',null,jaAgiu)) continue;
      if(!prt.length) break;
      const at=prt[0];
      if(prt.length && en>=2 && temCarta('garras')>=0 && !at.garras && tenta('garras',null,at)) continue;
      const forte=inim().sort((a,b)=>atkDe(b)-atkDe(a))[0];
      if(forte && en>=2 && !forte.distraido && Math.random()<.6 && tenta('novelo',null,forte)) continue;
      // habilidade ativa pronta?
      const tipo=ativaDe(B,at);
      if(tipo && at.cd===0 && en>=1){
        if(tipo==='buque'||tipo==='dose'){ if(ferido(.6) && habilidade(B,at,null)===null) continue; }
        else { const t=escolherAlvo(at); if(t && habilidade(B,at,t)===null) continue; }
      }
      // melhor ataque que cabe na energia
      const ts=inim();
      if(ts.length>=2 && tenta('bola',at)) continue;
      const t=escolherAlvo(at,1.6);
      if(t && tenta('rugido',at,t)) continue;
      if(t && en>=2 && tenta('bote',at,t)) continue;
      if(t && en>=2 && tenta('duplo',at,t)) continue;
      if(t && !imune(t) && !t.atordoado && tenta('miado',at,t)) continue;
      if(t && tenta('arranhao',at,t)) continue;
      if(t && patinha(B,at,escolherAlvo(at))===null) continue;
      if(B.energia[l]>=1 && t){ const tt=t; if(tenta('pena',null,tt)) continue; }
      break;
    }
  }

  /* luta inteira IA x IA (pra testar equilíbrio) */
  function simular(cfg){
    const B=criar(cfg);
    let g=200;
    while(!B.fim && g--){ jogarIA(B,'j'); encerrarTurno(B); }
    return B;
  }

  return { criar, eficacia, pocao, patinha, habilidade, trocar, jogarCarta, encerrarTurno, jogarIA, simular,
    alvosValidos, ativaDe, podeAgir, vivo, atkDe, defDe, velDe, foto };
})();
