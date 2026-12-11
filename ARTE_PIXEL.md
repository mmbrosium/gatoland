# Artes em pixel das cartas (32×32)

> **Status (11/12):** 19 das 20 cartas já têm arte (`img/cartas/<id>.png`), mais os extras patinha, energia, trocar e habilidade, e as molduras `moldura_comum/raro/epico/lendario.jpg` + `verso.jpg`. Falta só o **peitoral** (a primeira versão saiu como armadura de gente; enquanto isso a carta usa o emoji). Pra pôr uma arte nova: salve em `img/cartas/<id>.png` e inclua o id em `ARTE_PRONTA` no `js/cartas.js`. As imagens do Gemini vêm em 2000×2000 com fundo cinza; o recorte e a redução pra 160×160 foram feitos por script (tira o fundo pelos cantos e corta no objeto).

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
