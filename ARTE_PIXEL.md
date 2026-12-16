# Artes em pixel das cartas (32×32)

> **Status (11/12):** 19 das 20 cartas já têm arte (`img/cartas/<id>.png`), mais os extras patinha, energia, trocar e habilidade, e as molduras `moldura_comum/raro/epico/lendario.jpg` + `verso.jpg`. Peitoral refeito em 12/12 (agora as 20 têm arte). Pra pôr uma arte nova: salve em `img/cartas/<id>.png` e inclua o id em `ARTE_PRONTA` no `js/cartas.js`. As imagens do Gemini vêm em 2000×2000 com fundo cinza; o recorte e a redução pra 160×160 foram feitos por script (tira o fundo pelos cantos e corta no objeto).

Hoje o jogo usa um ícone provisório (o emoji da carta desenhado em 16×16 e ampliado). Quando você gerar as artes, salve cada uma como `img/cartas/<id>.png` e me avise que eu ligo no jogo. Também dá pra pôr direto em `js/cartas.js`, no campo `arte:'img/cartas/<id>.png'` da carta.

## Regras para todas

- **Tamanho:** 32×32 pixels de verdade, sem suavização (nearest neighbor). Se o gerador só exportar maior, exporte em 512×512 com pixels de 16×16 que eu reduzo.
- **Fundo transparente** (PNG com alfa).
- **Contorno** escuro de 1 pixel (`#1a1206`) em volta do objeto.
- **Paleta curta**: no máximo 12 cores por imagem. As cores base do jogo são:
  - dourado `#e8c884`
  - âmbar `#ffb24a`
  - azul-noite `#13273a`
  - vermelho `#b43a3a`
  - verde `#5fd27a`
  - creme `#fff3d6`
- **Luz** vindo de cima à esquerda, com 1 tom de sombra embaixo à direita.
- **Objeto centralizado**, ocupando uns 26×26 e deixando 3 pixels de margem.
- **Estilo:** pixel art de RPG medieval fofo, legível em tamanho pequeno.
- **Sem texto** na imagem.

**Começo de prompt para colar antes de cada descrição:**

> 32x32 pixel art icon, transparent background, 1px dark outline, limited palette (max 12 colors), top-left lighting, cute medieval fantasy RPG item style, centered, no text, crisp pixels, no anti-aliasing —

## Cartas (20)

| id | Nome | O que desenhar (prompt) |
|---|---|---|
| `racao` | Pote de Ração | a wooden bowl overflowing with brown cat kibble, small sparkle on top, warm amber tones |
| `arranhao` | Arranhão | three diagonal white-gold claw slash marks, motion streaks, slight red tint at the tips |
| `lambida` | Lambida | a pink cat tongue licking, with two small green healing plus-sign sparkles |
| `caixa` | Caixa de Papelão | an open cardboard box with flaps up, cat ears peeking out, faint blue shield glow around it |
| `capacete` | Capacetinho | a tiny medieval knight helmet sized for a cat, with two holes for cat ears and a small red plume, steel gray |
| `coleira` | Coleira | a red leather cat collar with a golden buckle and a small round gold tag |
| `sininho` | Sininho | a small round golden jingle bell with a red ribbon, two tiny sound lines |
| `bote` | Bote | a cat silhouette mid-pounce, arched, with an orange impact star in front of its paws |
| `miado` | Miado Estridente | an open cat mouth shouting, with three yellow sound-wave arcs, comic style |
| `novelo` | Novelo | a ball of blue yarn with a loose thread curling out |
| `peitoral` | Peitoral | a small padded cat harness, like chest armor: brown leather with gold rivets and a crest in the center |
| `guia` | Guia | a coiled braided leash, green rope with a brass clip at the end |
| `sache` | Sachê | a small foil food pouch (cat treat sachet) torn open, purple with a fish drawn on it |
| `pena` | Varinha de Pena | a wooden wand toy with colorful feathers tied to a string, feathers fluttering |
| `bola` | Bola de Pelo | a fuzzy gray hairball with motion lines, flying, small dust puffs |
| `duplo` | Arranhão Duplo | two crossed claw slashes forming an X, white-gold, with sparks |
| `erva` | Erva-de-gato | a sprig of green catnip leaves with tiny pink sparkles and a happy aura |
| `garras` | Garras Afiadas | a cat paw with extended shiny sharp claws, steel glint on the claw tips |
| `ronrom` | Ronronar Sagrado | a glowing golden halo above a sleeping cat curled in a circle, soft music notes |
| `rugido` | Rugido do Leão | a fierce lion head roaring, golden mane, orange shockwave rings |

## Extras da tela de batalha (opcionais)

Mesmas regras, mesmo tamanho:

| arquivo | O que é | Prompt |
|---|---|---|
| `img/cartas/patinha.png` | ataque básico | a single cute cat paw print, pink toe beans, white-gold glow |
| `img/cartas/energia.png` | ícone de energia ⚡ | a yellow lightning bolt inside a small round amber gem |
| `img/cartas/verso.png` | verso da carta (32×48, vertical) | back of a playing card, dark navy with a golden cat-head emblem in the center and gold border corners |
| `img/cartas/trocar.png` | trocar com a reserva | two curved arrows forming a circle around a small cat head |
| `img/cartas/habilidade.png` | habilidade especial | a four-point golden star sparkle with a small cat ear silhouette |

## Ícones do app (pra depois, quando virar app)

Você comentou que vai fazer em pixel. Os tamanhos de que o app vai precisar:

- 512×512 (normal)
- 512×512 *maskable* (desenho dentro do círculo central de 80%, fundo cheio)
- 192×192
- 180×180 (iPhone)

Pode desenhar em 32×32 ou 64×64 e ampliar sem suavizar.

## Artes novas da v0.6.0 (hoje com emoji provisório)

28 ícones novos: 18 cartas de classe, 6 exiladas e 4 poções. Mesmas regras de cima (fundo cinza liso serve: o script recorta). Nome do arquivo: `img/cartas/<id>.png` (as poções: `img/cartas/pocao_<id>.png`).

**Prompt inicial (cole uma vez, antes de cada bloco):**

```
Pixel art 32x32 de item de RPG medieval fofo, fundo cinza liso, contorno escuro de 1 pixel, no máximo 12 cores, luz vindo de cima à esquerda, objeto centralizado, sem texto, pixels nítidos. Gere um ícone separado para cada linha abaixo (nome - descrição):
```

**Guerreiro 1/2**
```
investida - um javali de pelúcia avançando com rastro de poeira, chifrinhos dourados, sensação de impacto
erguido - um escudo redondo de madeira com borda de ferro e uma pegada de gato pintada no centro
sangue - uma garra de gato com três riscos vermelho-escuro e gotinhas, brilho perigoso
berserk - um rosto de gato bravo com olhos vermelhos brilhando e pelos eriçados
grito - uma corneta de guerra dourada com faixa vermelha e ondas de som laranja
```
**Guerreiro 2/2 + Mago 1/2**
```
vampira - uma luva de garras de metal escuro com uma gema vermelha no punho
faisca - uma faísca mágica azul-clara estourando em estrelinhas
maldicao - uma vela roxa com chama verde e fumaça em espiral
gelo - um raio de gelo azul saindo de um cristal, flocos ao redor
arcana - um círculo mágico dourado com uma cruz verde de cura no meio
```
**Mago 2/2 + Arqueiro 1/2**
```
estrelas - três estrelas cadentes amarelas caindo com rastro brilhante
cristal - um cristal de mana azul em forma de losango preso num pingente de prata
flecha - uma flecha rápida na diagonal com penas verdes e rastro de vento
mira - um alvo redondo vermelho e branco com uma flecha cravada no centro
leve - uma folha verde flutuando com linhas de vento ao redor
```
**Arqueiro 2/2 + Exiladas 1/2**
```
saraivada - várias flechas caindo do céu em leque
tripla - três flechas lado a lado saindo de um arco de madeira
aljava - uma aljava de couro marrom cheia de flechas de penas verdes
tempestade - um redemoinho de pelos de gato cinza com raios pequenos
emboscada - olhos amarelos brilhando no escuro atrás de uma lua minguante
```
**Exiladas 2/2 + Poções 1/2**
```
folego - uma lufada de vento branco-azulado em forma de espiral com brilho
banquete - um prato com coxa de frango, peixe e ração, com brilho dourado
bencao - uma lua cheia dourada com um halo e uma patinha de gato no centro
noveVidas - um meteoro em chamas com nove pequenas silhuetas de gato no rastro
pocao_vida - um frasco redondo de vidro com líquido vermelho e um coração na rolha
```
**Poções 2/2**
```
pocao_forca - um frasco de vidro com líquido laranja e um bracinho musculoso desenhado
pocao_energia - um frasco fino com líquido amarelo elétrico e um raio dentro
pocao_pedra - um frasco quadrado com líquido cinza e pedrinhas flutuando
```

## Retratos do avatar (v0.6.3, hoje com emoji)

8 retratos de busto pro "Você" (aparecem na aba Você e no canto da luta, dentro de um círculo). Arquivo: `img/avatar/<id>.png`. Pra ligar: pôr o id em `RETRATOS_PRONTOS` no `js/batalha.js`. Fundo cinza liso serve (o script recorta). Rosto bem centralizado, olhando pra frente, ombros cortados embaixo: o círculo corta os cantos.

**Prompt inicial:**
```
Pixel art 48x48 de retrato de busto de personagem de RPG medieval fofo, olhando pra frente, rosto centralizado, ombros cortados embaixo, fundo cinza liso, contorno escuro de 1 pixel, no máximo 16 cores, luz vindo de cima à esquerda, sem texto, pixels nítidos. Gere um retrato separado para cada linha abaixo (nome - descrição):
```
**Bloco 1/2**
```
cavaleira - jovem de cabelo ruivo curto, armadura de placas com detalhe dourado, um band-aid no nariz, sorriso confiante
barbudo - guerreiro grandão de barba castanha trançada, elmo com chifrinhos, cicatriz na bochecha, pelo de gato grudado na roupa
maga - moça de cabelo roxo comprido, chapéu pontudo azul-noite com estrelinhas, um brinco de lua
sabio - mago velhinho de barba branca enorme, óculos redondos, capuz roxo, um gatinho espiando do ombro
arqueira - garota de trança loira, capuz verde de caçadora, uma pena atrás da orelha, sardas
```
**Bloco 2/2**
```
ranger - elfo de cabelo prateado, orelhas pontudas, capa verde-musgo, olhar sério, arco no ombro
menino - garotinho de cabelo bagunçado, cachecol vermelho, bochechas rosadas, segurando um peixe
vovo - vovó de coque branco, xale de crochê lilás, óculos na ponta do nariz, sorriso gentil
```
