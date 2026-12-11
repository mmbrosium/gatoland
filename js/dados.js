/* =========================================================================
   GATOLAND — dados e números do jogo (tudo calibrável aqui)
   Adicionar gato novo = 1 entrada em CATS + a imagem em img/ (ver GATOLAND_NOTES.md).
   ========================================================================= */

const APP_VERSION = '0.3.0';

const CONFIG = {
  energiaMax: 10, energiaInicial: 10, custoGiro: 1,
  regenMs: 3 * 60 * 1000,      // +1 ⚡ a cada 3 min (só regenera até o teto)
  racaoPorEnergia: 3,          // 3 🍖 = 1 ⚡
  copiasPorNivel: 3,           // cada 3 cópias = +1 nível
  pityEpico: 15,               // no máx. 15 giros sem Épico+; o 15º é garantido
  bonusPorNivel: 0.10,         // +10% nos atributos de batalha por nível acima do 1
  tamanhoDeck: 3,
  limiteRodadas: 30,           // batalha que passa disso é decidida pela % de vida
};

const RARIDADES = {
  comum:    { nome:'Comum',    peso:60, racao:1 },
  raro:     { nome:'Raro',     peso:25, racao:1 },
  epico:    { nome:'Épico',    peso:12, racao:2 },
  lendario: { nome:'Lendário', peso:3,  racao:5 },
};
const ORDEM_RARIDADE = ['comum','raro','epico','lendario'];

/* Eventos sazonais: gato com `evento:'natal'` só sai na roleta dentro da janela (MM-DD).
   Fora dela some da roleta; na GatoPédia aparece só pra quem já tem. */
const EVENTOS = {
  natal: { nome:'Natal', inicio:'12-01', fim:'12-31' },
};

// attrs = batalha | desc = texto da carta | hab = habilidade (o efeito está em js/batalha.js, mesmo id)
const CATS = [
  // --- Comuns ---
  { id:'bolado',  nome:'GatoBolado',  raridade:'comum', img:'img/gato-bolado.webp',
    attrs:{atk:5,def:7,vel:4,vida:20}, desc:'Mau humor crônico. Bufa antes de bater.',
    hab:'Bufada: +3 de ataque enquanto estiver com menos da metade da vida.' },
  { id:'timido',  nome:'GatoTímido',  raridade:'comum', img:'img/gato-timido.webp',
    attrs:{atk:3,def:9,vel:5,vida:21}, desc:'Se esconde atrás das próprias patas.',
    hab:'Esconde-se: 30% de chance de esquivar dos golpes recebidos.' },
  { id:'banho',   nome:'GatoBanho',   raridade:'comum', img:'img/gato-banho.webp',
    attrs:{atk:6,def:6,vel:5,vida:20}, desc:'Pingando e indignado com o mundo.',
    hab:'Encharcada: o golpe reduz a velocidade do inimigo em 3 por 2 rodadas.' },
  { id:'soneca',  nome:'GatoSoneca',  raridade:'comum', img:'img/gato-soneca.webp',
    attrs:{atk:4,def:7,vel:2,vida:26}, desc:'Dorme no meio da briga, acorda inteiro.',
    hab:'Cochilo: com menos de 40% de vida, não ataca no turno e recupera 5 de vida (3x por luta).' },
  { id:'bagre',   nome:'GatoBagre',   raridade:'comum', img:'img/gato-bagre.webp',
    attrs:{atk:7,def:5,vel:4,vida:19}, desc:'Cara de bagre, totalmente escorregadio.',
    hab:'Escorrega: o primeiro golpe da luta ignora a defesa do inimigo.' },
  { id:'serio',   nome:'GatoSério',   raridade:'comum', img:'img/gato-serio.webp',
    attrs:{atk:6,def:8,vel:3,vida:22}, desc:'Não acha graça em nada. Em nada.',
    hab:'Cara séria: +4 de defesa nas 2 primeiras rodadas.' },
  // --- Raros ---
  { id:'ble',     nome:'GatoBlé',     raridade:'raro', img:'img/gato-ble.webp',
    attrs:{atk:7,def:6,vel:8,vida:22}, desc:'Língua de fora, zoeira no talo.',
    hab:'Blé!: 20% de chance do inimigo errar o ataque contra ele.' },
  { id:'lele',    nome:'GatoLelé',    raridade:'raro', img:'img/gato-lele.webp',
    attrs:{atk:8,def:4,vel:9,vida:20}, desc:'Da cabeça lelé, imprevisível.',
    hab:'Surto: o dano varia muito, de 40% até crítico de 200%.' },
  { id:'zoio',    nome:'GatoZóio',    raridade:'raro', img:'img/gato-zoio.webp',
    attrs:{atk:6,def:7,vel:8,vida:23}, desc:'Enxerga tudo, prevê o golpe.',
    hab:'Visão: sempre acerta, ignora esquivas.' },
  { id:'sorriso', nome:'GatoSorriso', raridade:'raro', img:'img/gato-sorriso.webp',
    attrs:{atk:7,def:7,vel:7,vida:24}, desc:'Sorriso que desarma qualquer um.',
    hab:'Charme: o golpe tira 2 de defesa do inimigo por 2 rodadas.' },
  { id:'doido',   nome:'GatoDoido',   raridade:'raro', img:'img/gato-doido.webp',
    attrs:{atk:11,def:3,vel:9,vida:18}, desc:'Fora de si. Bate forte, se cuida pouco.',
    hab:'Fúria: +4 de ataque e -2 de defesa a luta toda.' },
  // --- Épicos ---
  { id:'gritante',    nome:'GatoGritante',    raridade:'epico', img:'img/gato-gritante.webp',
    attrs:{atk:10,def:5,vel:7,vida:24}, desc:'O grito ecoa pela arena inteira.',
    hab:'Berro: atordoa o inimigo, que perde o próximo turno (recarga 3).' },
  { id:'romantico',   nome:'GatoRomântico',   raridade:'epico', img:'img/gato-romantico.webp',
    attrs:{atk:8,def:8,vel:7,vida:26}, desc:'Chega com buquê e intenções sérias.',
    hab:'Buquê: cura 6 de vida do aliado mais ferido (recarga 2).' },
  { id:'inteligente', nome:'GatoInteligente', raridade:'epico', img:'img/gato-inteligente.webp',
    attrs:{atk:9,def:8,vel:8,vida:25}, desc:'De óculos e com o plano já pronto.',
    hab:'Tática: copia a última habilidade ativa usada na luta (recarga 3).' },
  // --- Lendários ---
  { id:'olhudo',     nome:'GatoOlhudo',     raridade:'lendario', img:'img/gato-olhudo.webp',
    attrs:{atk:9,def:9,vel:9,vida:30}, desc:'Olhos gigantes que hipnotizam a arena.',
    hab:'Hipnose: o inimigo ataca o próprio time no próximo turno (recarga 4).' },
  { id:'ibuprofeno', nome:'GatoIbuprofeno', raridade:'lendario', img:'img/gato-ibuprofeno.webp',
    attrs:{atk:7,def:10,vel:6,vida:34}, desc:'O doutor da turma, tira a dor geral.',
    hab:'Dose: cura 8 de vida e remove efeitos negativos de um aliado (recarga 3).' },
];

/* Recompensa diária: ciclo de 7 dias. Perdeu um dia, volta pro dia 1. */
const DIARIO = [
  { energia:3 },
  { racao:3 },
  { energia:5 },
  { racao:5 },
  { energia:8 },
  { racao:8 },
  { giroEspecial:1 },   // dia 7: giro grátis com Épico ou Lendário garantido
];

/* Missões diárias: 3 sorteadas por dia (iguais pra o dia todo). */
const MISSOES = [
  { id:'girar5',    texto:'Gire a roleta 5 vezes',          evento:'giro',      meta:5,  premio:{racao:3} },
  { id:'girar10',   texto:'Gire a roleta 10 vezes',         evento:'giro',      meta:10, premio:{racao:5} },
  { id:'dup2',      texto:'Consiga 2 duplicatas',           evento:'duplicata', meta:2,  premio:{energia:2} },
  { id:'raro1',     texto:'Tire um gato Raro ou melhor',    evento:'raroMais',  meta:1,  premio:{energia:2} },
  { id:'trocar1',   texto:'Troque ração por energia',       evento:'troca',     meta:1,  premio:{racao:2} },
  { id:'lutar2',    texto:'Jogue 2 batalhas',               evento:'batalha',   meta:2,  premio:{racao:3} },
  { id:'vencer1',   texto:'Vença 1 batalha',                evento:'vitoria',   meta:1,  premio:{energia:3} },
];

/* Conquistas: liberam sozinhas e dão o prêmio na hora (com aviso). */
const CONQUISTAS = [
  { id:'giro1',     nome:'Primeiro giro',        desc:'Gire a roleta pela primeira vez.',  premio:{racao:2},
    ok:s=>s.stats.giros>=1 },
  { id:'giro50',    nome:'Viciado em roleta',    desc:'Gire 50 vezes.',                     premio:{energia:5},
    ok:s=>s.stats.giros>=50 },
  { id:'giro200',   nome:'Mão de ouro',          desc:'Gire 200 vezes.',                    premio:{energia:10}, titulo:'Mão de Ouro',
    ok:s=>s.stats.giros>=200 },
  { id:'lenda1',    nome:'Toque de lenda',       desc:'Consiga um gato Lendário.',          premio:{racao:5},
    ok:s=>CATS.some(c=>c.raridade==='lendario'&&s.colecao[c.id]) },
  { id:'tier_comum',    nome:'Turma comum',      desc:'Complete todos os Comuns.',           premio:{racao:3},
    ok:s=>tierCompleto(s,'comum') },
  { id:'tier_raro',     nome:'Raridade rara',    desc:'Complete todos os Raros.',            premio:{racao:5},
    ok:s=>tierCompleto(s,'raro') },
  { id:'tier_epico',    nome:'Épico de verdade', desc:'Complete todos os Épicos.',           premio:{energia:8},
    ok:s=>tierCompleto(s,'epico') },
  { id:'tier_lendario', nome:'Lendário',         desc:'Complete todos os Lendários.',        premio:{energia:10},
    ok:s=>tierCompleto(s,'lendario') },
  { id:'pedia',     nome:'GatoPédia completa',   desc:'Descubra todos os gatos.',           premio:{energia:15}, titulo:'Mestre dos Gatos',
    ok:s=>CATS.filter(c=>!c.evento).every(c=>s.colecao[c.id]) },
  { id:'nivel5',    nome:'Gato parrudo',         desc:'Leve um gato ao nível 5.',           premio:{racao:8},
    ok:s=>Object.values(s.colecao).some(c=>1+Math.floor((c.copias-1)/CONFIG.copiasPorNivel)>=5) },
  { id:'vitoria1',  nome:'Primeira vitória',     desc:'Vença uma batalha.',                 premio:{racao:3},
    ok:s=>s.stats.vitorias>=1 },
  { id:'campanha',  nome:'Rei da GatoLand',      desc:'Vença a última fase da campanha.',   premio:{energia:15}, titulo:'Rei da GatoLand',
    ok:s=>s.campanha.fase>=CAMPANHA.length },
  { id:'sequencia7',nome:'Freguês fiel',         desc:'Entre 7 dias seguidos.',             premio:{racao:8}, titulo:'Freguês Fiel',
    ok:s=>s.diario.maiorSequencia>=7 },
];
function tierCompleto(s,rar){ return CATS.filter(c=>c.raridade===rar&&!c.evento).every(c=>s.colecao[c.id]); }

/* Campanha: uma fase por bioma do cenário. inimigos = ids; nivel = nível dos inimigos;
   forca = multiplicador fino dos atributos do inimigo (1 = normal). Curva testada com
   milhares de lutas simuladas (ver GATOLAND_NOTES.md > Equilíbrio). */
const CAMPANHA = [
  { nome:'Planície Gelada', inimigos:['soneca','timido','serio'],          nivel:1, forca:0.8, premio:{racao:3, energia:2} },
  { nome:'Praia Nevada',    inimigos:['banho','bagre','bolado'],           nivel:1, forca:0.9, premio:{racao:3, energia:2} },
  { nome:'Cerejal',         inimigos:['sorriso','timido','banho'],         nivel:1, forca:0.95, premio:{racao:4, energia:3} },
  { nome:'Floresta Densa',  inimigos:['lele','bagre','bolado'],            nivel:1, premio:{racao:4, energia:3} },
  { nome:'Savana',          inimigos:['doido','ble','serio'],              nivel:2, forca:0.85, premio:{racao:5, energia:3}, chefe:true },
  { nome:'Vale',            inimigos:['zoio','sorriso','soneca'],          nivel:2, premio:{racao:5, energia:4} },
  { nome:'Taiga Nevada',    inimigos:['romantico','doido','ble'],          nivel:2, premio:{racao:6, energia:4} },
  { nome:'Montanhas',       inimigos:['gritante','zoio','lele'],           nivel:3, forca:0.95, premio:{racao:6, energia:5} },
  { nome:'Picos Gelados',   inimigos:['inteligente','romantico','gritante'],nivel:3, forca:0.95, premio:{racao:8, energia:6} },
  { nome:'Castelo da Lua',  inimigos:['ibuprofeno','olhudo','inteligente'],nivel:3, forca:0.9, premio:{racao:12,energia:10}, chefe:true },
];
const PREMIO_REPETIR = { racao:1 };   // vencer uma fase já vencida
