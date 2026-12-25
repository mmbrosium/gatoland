/* =========================================================================
   GATOLAND — dados e números do jogo (tudo calibrável aqui)
   Adicionar gato novo = 1 entrada em CATS (ou em js/gatos3.js) + a imagem em img/ (ver GATOLAND_NOTES.md).
   ========================================================================= */

const APP_VERSION = '0.7.2';

const CONFIG = {
  energiaMax: 10, energiaInicial: 10, custoGiro: 1,
  regenMs: 3 * 60 * 1000,      // +1 ⚡ a cada 3 min (só regenera até o teto)
  racaoPorEnergia: 3,          // 3 🍖 = 1 ⚡
  copiasPorNivel: 3,           // cada 3 cópias = +1 nível
  pityEpico: 15,               // no máx. 15 giros sem Épico+; o 15º é garantido
  bonusPorNivel: 0.10,         // +10% nos atributos de batalha por nível acima do 1
  tamanhoDeck: 5,              // 3 em campo + 2 reservas
  titulares: 3,
};

/* idiomas: por enquanto só PT; a estrutura já existe pra traduzir depois (textos em TEXTOS[idioma]) */
const IDIOMAS=[
  {id:'pt', nome:'Português (BR)'},
  {id:'en', nome:'English', breve:true},
  {id:'es', nome:'Español', breve:true},
];
const TEXTOS={ pt:{} };
function t(chave, padrao){ const l=TEXTOS[(typeof state!=='undefined'&&state.opcoes.idioma)||'pt']||{}; return l[chave] ?? TEXTOS.pt[chave] ?? padrao ?? chave; }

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
  { id:'bagre',   nome:'GatoBagre',   raridade:'comum', img:'img/gato-bagre.webp', anim:true,
    attrs:{atk:7,def:5,vel:4,vida:19}, desc:'Cara de bagre, totalmente escorregadio.',
    hab:'Escorrega: o primeiro golpe da luta ignora a defesa do inimigo.' },
  { id:'serio',   nome:'GatoSério',   raridade:'comum', img:'img/gato-serio.webp',
    attrs:{atk:6,def:8,vel:3,vida:22}, desc:'Não acha graça em nada. Em nada.',
    hab:'Cara séria: +4 de defesa nas 2 primeiras rodadas.' },
  // --- Raros ---
  { id:'ble',     nome:'GatoBlé',     raridade:'raro', img:'img/gato-ble.webp', anim:true,
    attrs:{atk:7,def:6,vel:8,vida:22}, desc:'Língua de fora, zoeira no talo.',
    hab:'Blé!: 20% de chance do inimigo errar o ataque contra ele.' },
  { id:'lele',    nome:'GatoLelé',    raridade:'raro', img:'img/gato-lele.webp', anim:true,
    attrs:{atk:8,def:4,vel:9,vida:20}, desc:'Da cabeça lelé, imprevisível.',
    hab:'Surto: o dano varia muito, de 40% até crítico de 200%.' },
  { id:'zoio',    nome:'GatoZóio',    raridade:'raro', img:'img/gato-zoio.webp', anim:true,
    attrs:{atk:6,def:7,vel:8,vida:23}, desc:'Enxerga tudo, prevê o golpe.',
    hab:'Visão: sempre acerta, ignora esquivas.' },
  { id:'sorriso', nome:'GatoSorriso', raridade:'raro', img:'img/gato-sorriso.webp',
    attrs:{atk:7,def:7,vel:7,vida:24}, desc:'Sorriso que desarma qualquer um.',
    hab:'Charme: o golpe tira 2 de defesa do inimigo por 2 rodadas.' },
  { id:'doido',   nome:'GatoDoido',   raridade:'raro', img:'img/gato-doido.webp', anim:true,
    attrs:{atk:11,def:3,vel:9,vida:18}, desc:'Fora de si. Bate forte, se cuida pouco.',
    hab:'Fúria: +4 de ataque e -2 de defesa a luta toda.' },
  // --- Épicos ---
  { id:'gritante',    nome:'GatoGritante',    raridade:'epico', img:'img/gato-gritante.webp', anim:true,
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
  /* ===================== Leva 2 (figurinhas do Zap, 11/12) =====================
     Habilidade = campo `efeito` (ver lista no topo do motor em js/batalha.js).
     anim:true = figurinha animada. */

  // --- Comuns ---
  { id:'pensativo', nome:'GatoPensativo', raridade:'comum', img:'img/gato-pensativo.webp',
    attrs:{atk:5,def:7,vel:4,vida:21}, desc:'Olhando pro nada, pensando em tudo.',
    hab:'Cara de paisagem: 15% de chance de esquivar.', efeito:{esquiva:.15} },
  { id:'chocado', nome:'GatoChocado', raridade:'comum', img:'img/gato-chocado.webp', anim:true,
    attrs:{atk:6,def:5,vel:5,vida:20}, desc:'Não acredita no que acabou de ver.',
    hab:'Choque: 15% de chance de atordoar com o golpe.', efeito:{atordoa:.15} },
  { id:'educado', nome:'GatoEducado', raridade:'comum', img:'img/gato-educado.webp', anim:true,
    attrs:{atk:4,def:7,vel:5,vida:22}, desc:'Patinhas juntas, pede licença pra tudo.',
    hab:'Bons modos: cura 7 do aliado mais ferido (recarga 2).', efeito:{cura:{v:7,rec:2}} },
  { id:'assustado', nome:'GatoAssustado', raridade:'comum', img:'img/gato-assustado.webp',
    attrs:{atk:5,def:5,vel:6,vida:19}, desc:'Qualquer barulhinho é o fim do mundo.',
    hab:'Pulo de susto: 20% de chance de esquivar.', efeito:{esquiva:.2} },
  { id:'carente', nome:'GatoCarente', raridade:'comum', img:'img/gato-carente.webp',
    attrs:{atk:5,def:6,vel:5,vida:21}, desc:'Só quer um carinho. Agora. Por favor.',
    hab:'Grude: recupera 25% do dano que causa.', efeito:{roubo:.25} },
  { id:'caixinha', nome:'GatoCaixinha', raridade:'comum', img:'img/gato-caixinha.webp', anim:true,
    attrs:{atk:5,def:7,vel:3,vida:21}, desc:'Se cabe, ele senta. Se não cabe, senta também.',
    hab:'Esconderijo: começa a luta com escudo de 5.', efeito:{escudo:5} },
  { id:'pompom', nome:'GatoPompom', raridade:'comum', img:'img/gato-pompom.webp',
    attrs:{atk:4,def:8,vel:4,vida:22}, desc:'Uma bolinha de pelo com olhos.',
    hab:'Pelúcia: recebe 1 a menos de dano em cada golpe.', efeito:{blindado:1} },
  { id:'achatado', nome:'GatoAchatado', raridade:'comum', img:'img/gato-achatado.webp',
    attrs:{atk:5,def:9,vel:3,vida:26}, desc:'Esparramado, ocupa o espaço de três.',
    hab:'Tapete: os inimigos miram nele e ele recebe 1 a menos por golpe.', efeito:{provoca:true, blindado:1} },
  { id:'bebe', nome:'GatoBebê', raridade:'comum', img:'img/gato-bebe.webp',
    attrs:{atk:5,def:6,vel:5,vida:19}, desc:'Acabou de abrir os olhos e já julga.',
    hab:'Fofura: o golpe tira 1 de ataque do inimigo por 2 rodadas.', efeito:{enfraquece:{v:1,r:2}} },
  { id:'desconfiado', nome:'GatoDesconfiado', raridade:'comum', img:'img/gato-desconfiado.webp',
    attrs:{atk:5,def:6,vel:4,vida:20}, desc:'Tem certeza que você tá aprontando.',
    hab:'De olho: o primeiro golpe dá dano dobrado.', efeito:{emboscada:true} },
  { id:'filhote', nome:'GatoFilhote', raridade:'comum', img:'img/gato-filhote.webp', anim:true,
    attrs:{atk:6,def:5,vel:6,vida:19}, desc:'Pequeno, barulhento e cheio de energia.',
    hab:'Miado agudo: 15% de chance de crítico.', efeito:{critico:.15} },
  { id:'preguica', nome:'GatoPreguiça', raridade:'comum', img:'img/gato-preguica.webp',
    attrs:{atk:4,def:8,vel:2,vida:24}, desc:'Barriga pra cima. Não é convite.',
    hab:'Armadilha: devolve 20% do dano recebido.', efeito:{espinhos:.2} },
  { id:'potinho', nome:'GatoPotinho', raridade:'comum', img:'img/gato-potinho.webp', anim:true,
    attrs:{atk:5,def:6,vel:4,vida:20}, desc:'Mora dentro do pote de ração.',
    hab:'Bafo de ração: o golpe causa 1 de dano por 3 rodadas.', efeito:{veneno:{v:1,r:3}} },
  { id:'desdem', nome:'GatoDesdém', raridade:'comum', img:'img/gato-desdem.webp', anim:true,
    attrs:{atk:6,def:6,vel:4,vida:20}, desc:'Te olha de cima, mesmo estando embaixo.',
    hab:'Desprezo: no início, inimigos perdem 1 de defesa a luta toda.', efeito:{medo:{v:1,r:99}} },
  { id:'curioso', nome:'GatoCurioso', raridade:'comum', img:'img/gato-curioso.webp', anim:true,
    attrs:{atk:6,def:5,vel:6,vida:19}, desc:'Enfia a cara em tudo que é buraco.',
    hab:'Faro: dano dobrado em inimigos com menos de 30% de vida.', efeito:{executa:.3} },
  { id:'lambao', nome:'GatoLambão', raridade:'comum', img:'img/gato-lambao.webp',
    attrs:{atk:5,def:6,vel:5,vida:20}, desc:'Língua de fora o dia inteiro.',
    hab:'Baba: o golpe causa 1 de dano por 3 rodadas.', efeito:{veneno:{v:1,r:3}} },
  { id:'satisfeito', nome:'GatoSatisfeito', raridade:'comum', img:'img/gato-satisfeito.webp',
    attrs:{atk:5,def:7,vel:4,vida:21}, desc:'Comeu bem, dormiu bem, tá em paz.',
    hab:'Barriga cheia: começa a luta com escudo de 4.', efeito:{escudo:4} },
  { id:'simpatico', nome:'GatoSimpático', raridade:'comum', img:'img/gato-simpatico.webp',
    attrs:{atk:6,def:6,vel:5,vida:20}, desc:'Sorriso de quem quer algo em troca.',
    hab:'Sorrisão: 10% de crítico e 10% de esquiva.', efeito:{critico:.1, esquiva:.1} },
  { id:'semreacao', nome:'GatoSemReação', raridade:'comum', img:'img/gato-semreacao.webp', anim:true,
    attrs:{atk:5,def:8,vel:3,vida:22}, desc:'Nada abala. Nada mesmo. 😐',
    hab:'Indiferença: não pode ser atordoado nem hipnotizado.', efeito:{imune:true} },
  { id:'fofura', nome:'GatoFofura', raridade:'comum', img:'img/gato-fofura.webp',
    attrs:{atk:4,def:7,vel:4,vida:22}, desc:'Orelhinha dobrada e cara de sono.',
    hab:'Ronrom: recupera 2 de vida no fim de cada rodada.', efeito:{regen:2} },
  { id:'apaixonado', nome:'GatoApaixonado', raridade:'comum', img:'img/gato-apaixonado.webp',
    attrs:{atk:5,def:6,vel:5,vida:22}, desc:'Coraçõezinhos voando pra todo lado.',
    hab:'Amorzinho: cura 7 do aliado mais ferido (recarga 2).', efeito:{cura:{v:7,rec:2}} },
  // --- Raros ---
  { id:'siames', nome:'GatoSiamês', raridade:'raro', img:'img/gato-siames.webp',
    attrs:{atk:8,def:6,vel:8,vida:22}, desc:'Pose de realeza, miado de sirene.',
    hab:'Elegância: 25% de chance de crítico.', efeito:{critico:.25} },
  { id:'elegante', nome:'GatoElegante', raridade:'raro', img:'img/gato-elegante.webp',
    attrs:{atk:7,def:7,vel:7,vida:22}, desc:'Sempre de smoking, sempre pronto.',
    hab:'Smoking: começa a luta com escudo de 7.', efeito:{escudo:7} },
  { id:'espiao', nome:'GatoEspião', raridade:'raro', img:'img/gato-espiao.webp',
    attrs:{atk:7,def:5,vel:8,vida:20}, desc:'Aparece do nada, por baixo da porta.',
    hab:'Tocaia: o primeiro golpe dá dano dobrado.', efeito:{emboscada:true} },
  { id:'suspeito', nome:'GatoSuspeito', raridade:'raro', img:'img/gato-suspeito.webp',
    attrs:{atk:7,def:6,vel:8,vida:21}, desc:'🤨 Hm. Sei.',
    hab:'Desconfiança: 25% de chance de esquivar.', efeito:{esquiva:.25} },
  { id:'metido', nome:'GatoMetido', raridade:'raro', img:'img/gato-metido.webp',
    attrs:{atk:7,def:8,vel:6,vida:23}, desc:'Nariz em pé e sorrisinho de lado.',
    hab:'Nem liga: devolve 25% do dano recebido.', efeito:{espinhos:.25} },
  { id:'arregalado', nome:'GatoArregalado', raridade:'raro', img:'img/gato-arregalado.webp', anim:true,
    attrs:{atk:7,def:6,vel:8,vida:22}, desc:'Olhos do tamanho de pires.',
    hab:'Olhar fixo: 20% de chance de atordoar com o golpe.', efeito:{atordoa:.2} },
  { id:'joia', nome:'GatoJoia', raridade:'raro', img:'img/gato-joia.webp',
    attrs:{atk:7,def:7,vel:7,vida:24}, desc:'Tá tudo joia. 👍',
    hab:'Positividade: cura 7 do aliado mais ferido (recarga 2).', efeito:{cura:{v:7,rec:2}} },
  { id:'pidao', nome:'GatoPidão', raridade:'raro', img:'img/gato-pidao.webp',
    attrs:{atk:7,def:6,vel:7,vida:22}, desc:'Olhinhos brilhando pro seu prato.',
    hab:'Pede um pedaço: recupera 35% do dano que causa.', efeito:{roubo:.35} },
  { id:'surpresa', nome:'GatoSurpresa', raridade:'raro', img:'img/gato-surpresa.webp',
    attrs:{atk:6,def:5,vel:9,vida:20}, desc:'Pula de trás do sofá sem aviso.',
    hab:'Susto: o primeiro golpe dá dano dobrado.', efeito:{emboscada:true} },
  { id:'amassado', nome:'GatoAmassado', raridade:'raro', img:'img/gato-amassado.webp',
    attrs:{atk:6,def:8,vel:5,vida:25}, desc:'Foi espremido e nem ligou.',
    hab:'Achatadinho: recebe 2 a menos de dano em cada golpe.', efeito:{blindado:2} },
  { id:'falante', nome:'GatoFalante', raridade:'raro', img:'img/gato-falante.webp', anim:true,
    attrs:{atk:7,def:6,vel:7,vida:23}, desc:'Tem opinião sobre tudo e fala sem parar.',
    hab:'Lábia: o golpe tira 3 de ataque do inimigo por 2 rodadas.', efeito:{enfraquece:{v:3,r:2}} },
  // --- Épicos ---
  { id:'soldado', nome:'GatoSoldado', raridade:'epico', img:'img/gato-soldado.webp',
    attrs:{atk:9,def:9,vel:6,vida:26}, desc:'Voltou da guerra e não fala sobre isso.',
    hab:'Capacete: começa com escudo de 10 e recebe 1 a menos por golpe.', efeito:{escudo:10, blindado:1} },
  { id:'fofoqueiro', nome:'GatoFofoqueiro', raridade:'epico', img:'img/gato-fofoqueiro.webp', anim:true,
    attrs:{atk:8,def:6,vel:9,vida:24}, desc:'Dois gatos, uma fofoca, zero discrição.',
    hab:'Em dupla: 45% de chance de atacar duas vezes.', efeito:{duplo:.45} },
  { id:'filosofo', nome:'GatoFilósofo', raridade:'epico', img:'img/gato-filosofo.webp',
    attrs:{atk:7,def:8,vel:7,vida:26}, desc:'Pensa, logo existe. Às vezes nem isso.',
    hab:'Reflexão: cura 7 de todo o time (recarga 2).', efeito:{cura:{v:7,rec:2,time:true}} },
  { id:'fantasma', nome:'GatoFantasma', raridade:'epico', img:'img/gato-fantasma.webp', anim:true,
    attrs:{atk:8,def:5,vel:10,vida:22}, desc:'Aparece na câmera às 3 da manhã.',
    hab:'Assombração: 35% de chance de esquivar.', efeito:{esquiva:.35} },
  { id:'dancarino', nome:'GatoDançarino', raridade:'epico', img:'img/gato-dancarino.webp', anim:true,
    attrs:{atk:9,def:6,vel:9,vida:24}, desc:'Ouviu música e não resistiu.',
    hab:'Passinho: 30% de chance de crítico.', efeito:{critico:.3} },
  { id:'pop', nome:'GatoPop', raridade:'epico', img:'img/gato-pop.webp',
    attrs:{atk:8,def:7,vel:8,vida:25}, desc:'Pop! Pop! Pop!',
    hab:'Pop!: 30% de chance de atordoar com o golpe.', efeito:{atordoa:.3} },
  { id:'chorao', nome:'GatoChorão', raridade:'epico', img:'img/gato-chorao.webp',
    attrs:{atk:6,def:10,vel:5,vida:30}, desc:'Chora por tudo, aguenta tudo.',
    hab:'Chororô: os inimigos miram nele e ele devolve 30% do dano.', efeito:{provoca:true, espinhos:.3} },
  { id:'panico', nome:'GatoPânico', raridade:'epico', img:'img/gato-panico.webp',
    attrs:{atk:10,def:5,vel:8,vida:24}, desc:'AAAAAAAAAAAAAAAAAAAA',
    hab:'AAAAA!: no início, inimigos perdem 2 de defesa por 2 rodadas.', efeito:{medo:{v:2,r:2}} },
  // --- Lendários ---
  { id:'banana', nome:'GatoBanana', raridade:'lendario', img:'img/gato-banana.webp', anim:true,
    attrs:{atk:8,def:9,vel:8,vida:30}, desc:'Ninguém sabe por que ele virou banana.',
    hab:'Disfarce: volta uma vez com 40% da vida depois de cair.', efeito:{renasce:.4} },
  { id:'vampiro', nome:'GatoVampiro', raridade:'lendario', img:'img/gato-vampiro.webp',
    attrs:{atk:10,def:7,vel:10,vida:28}, desc:'Só sai à noite. Morde.',
    hab:'Mordida: recupera 50% do dano que causa.', efeito:{roubo:.5} },
  { id:'patrao', nome:'GatoPatrão', raridade:'lendario', img:'img/gato-patrao.webp',
    attrs:{atk:8,def:10,vel:5,vida:34}, desc:'Sentado igual gente, mandando em todo mundo.',
    hab:'Manda quem pode: no início, aliados ganham +3 de ataque por 3 rodadas.', efeito:{furia:{v:3,r:3}} },
  { id:'executivo', nome:'GatoExecutivo', raridade:'lendario', img:'img/gato-executivo.webp',
    attrs:{atk:9,def:9,vel:8,vida:30}, desc:'De terno, com reunião às 9.',
    hab:'Corte de gastos: no início, inimigos perdem 2 de defesa a luta toda.', efeito:{medo:{v:2,r:99}} },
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
  { id:'ato1',      nome:'Fim do Ato I',         desc:'Vença o Castelo da Lua (fase 10).',  premio:{racao:10},
    ok:s=>s.campanha.fase>=10 },
  { id:'chefe1',    nome:'Caçador de chefes',    desc:'Vença uma luta contra um chefe 👑.', premio:{racao:5},
    ok:s=>!!(s.stats.feitos&&s.stats.feitos.chefe) },
  { id:'semPerdas', nome:'Ninguém fica pra trás',desc:'Vença uma luta sem nenhum gato seu cair.', premio:{racao:5},
    ok:s=>!!(s.stats.feitos&&s.stats.feitos.semPerdas) },
  { id:'relampago', nome:'Relâmpago',            desc:'Vença uma luta em até 3 rodadas.',   premio:{energia:3},
    ok:s=>!!(s.stats.feitos&&s.stats.feitos.relampago) },
  { id:'mestreClasse',nome:'Mestre da classe',   desc:'Jogue 5 cartas da sua classe numa luta e vença.', premio:{energia:3},
    ok:s=>!!(s.stats.feitos&&s.stats.feitos.classe5) },
  { id:'tresClasses',nome:'Faz de tudo',         desc:'Vença lutas como Guerreiro, Mago e Arqueiro.', premio:{energia:6}, titulo:'Faz de Tudo',
    ok:s=>!!(s.stats.classesVenc&&['guerreiro','mago','arqueiro'].every(c=>s.stats.classesVenc[c])) },
  { id:'torre',     nome:'Topo da Torre',        desc:'Chegue ao topo da Torre da Lua.',    premio:{energia:8}, titulo:'Senhor da Torre',
    ok:s=>!!(s.torre&&s.torre.vitorias>=1) },
  { id:'sequencia7',nome:'Freguês fiel',         desc:'Entre 7 dias seguidos.',             premio:{racao:8}, titulo:'Freguês Fiel',
    ok:s=>s.diario.maiorSequencia>=7 },
];
function tierCompleto(s,rar){ return CATS.filter(c=>c.raridade===rar&&!c.evento).every(c=>s.colecao[c.id]); }

/* Campanha: uma fase por bioma do cenário. inimigos = ids; nivel = nível dos inimigos;
   forca = multiplicador fino dos atributos do inimigo (1 = normal). Curva testada com
   milhares de lutas simuladas (ver GATOLAND_NOTES.md > Equilíbrio). */
const CAMPANHA = [
  { nome:'Planície Gelada', inimigos:['soneca','timido','serio'],          nivel:1, forca:0.8,  ia:0, premio:{racao:3, energia:2, carta:'miado'}, lider:'Gato Soneca', fala:'Hmm? Briga? Tá bom, mas rapidinho que eu tô com sono.' },
  { nome:'Praia Nevada',    inimigos:['banho','bagre','bolado'],           nivel:1, forca:1,    ia:0, premio:{racao:3, energia:2, carta:'novelo'}, lider:'Gato Banho', fala:'Ninguém me dá banho e ninguém passa por essa praia!' },
  { nome:'Cerejal',         inimigos:['sorriso','timido','banho'],         nivel:1, forca:1.05, ia:1, premio:{racao:4, energia:3, carta:'peitoral'}, lider:'Gato Sorriso', fala:'Que flores lindas… vão ficar mais lindas com você caído nelas.' },
  { nome:'Floresta Densa',  inimigos:['lele','bagre','bolado'],            nivel:1, forca:1.02, ia:1, premio:{racao:4, energia:3, carta:'guia'}, lider:'Gato Lelê', fala:'Aqui na floresta a flecha chega antes do miado.' },
  { nome:'Savana',          inimigos:['doido','ble','serio'],              nivel:2, forca:0.8,  ia:1, premio:{racao:5, energia:3, carta:'bola'}, chefe:true, reservas:['bolado'], lider:'Gato Doido', fala:'O BANDO! O BANDO TODO! Ninguém fica pra trás!', regra:'bando' },
  { nome:'Vale',            inimigos:['zoio','sorriso','soneca'],          nivel:2, forca:1,    ia:1, premio:{racao:5, energia:4, carta:'sache'}, reservas:['timido'], lider:'Gato Zóio', fala:'Eu vi você chegando lá do alto. Vi tudo.' },
  { nome:'Taiga Nevada',    inimigos:['romantico','doido','ble'],          nivel:2, forca:0.88,   ia:2, premio:{racao:6, energia:4, carta:'pena'}, reservas:['serio'], lider:'Gato Romântico', fala:'Uma luta na neve… quase um encontro.' },
  { nome:'Montanhas',       inimigos:['gritante','zoio','lele'],           nivel:3, forca:0.86, ia:2, premio:{racao:6, energia:5, carta:'duplo'}, reservas:['bagre','banho'], lider:'Gato Gritante', fala:'AAAAAAH! Era um grito de guerra. Ou de susto. Tanto faz.' },
  { nome:'Picos Gelados',   inimigos:['inteligente','romantico','gritante'],nivel:3, forca:0.95, ia:2, premio:{racao:8, energia:6, carta:'erva'}, reservas:['sorriso','doido'], lider:'Gato Inteligente', fala:'Calculei 14 jeitos de vencer. Você tem 1.' },
  { nome:'Castelo da Lua',  inimigos:['ibuprofeno','olhudo','inteligente'],nivel:3, forca:0.84, ia:2, premio:{racao:12,energia:10,carta:'rugido'}, chefe:true, reservas:['gritante','romantico'], energia:4, lider:'Gato Ibuprofeno', fala:'Sob a lua cheia, eu nunca fico sem cartas.', regra:'lua' },
  /* Ato II */
  { nome:'Ilha das Sardinhas', inimigos:['siames','elegante','fofoqueiro'], nivel:3, forca:1,    ia:2, premio:{racao:10,energia:6, carta:'gelo'},      reservas:['espiao','metido'], lider:'Gato Fofoqueiro', fala:'Já contei pra ilha toda que você vai perder.', regra:'pelagem' },
  { nome:'Pântano Sombrio',    inimigos:['fantasma','chorao','suspeito'],   nivel:4, forca:.9,   ia:2, premio:{racao:12,energia:7, carta:'emboscada'}, reservas:['pidao','surpresa'], lider:'Gato Fantasma', fala:'Buuu… quem encosta em mim sai espetado.', regra:'espinhos' },
  { nome:'Vulcão Ronronante',  inimigos:['soldado','filosofo','vampiro'],   nivel:4, forca:.85,  ia:2, premio:{racao:15,energia:10,carta:'tempestade'},chefe:true, reservas:['dancarino','joia'], lider:'Gato Vampiro', fala:'O calor do vulcão me cura. E você, cura o quê?', regra:'ronrom' },
  { nome:'Ruínas Estelares',   inimigos:['pop','panico','executivo'],       nivel:5, forca:.9,   ia:2, premio:{racao:15,energia:10,carta:'folego'},    reservas:['amassado','falante'], lider:'Gato Executivo', fala:'Reunião rápida: eu ataco primeiro, você perde depois.', regra:'veloz' },
  { nome:'Trono das Nove Vidas',inimigos:['patrao','banana','executivo'],   nivel:5, forca:.85,  ia:2, premio:{racao:25,energia:20,carta:'noveVidas'}, chefe:true, reservas:['olhudo','ibuprofeno'], lider:'Gato Patrão', fala:'Nove vidas. Todas minhas. Ajoelha.', regra:'furia' },
];
const PREMIO_REPETIR = { racao:1 };   // vencer uma fase já vencida
