# GatoLand — anotações para continuar o trabalho

Este arquivo é o "ponto de partida" para uma sessão nova do Claude Code (ou qualquer pessoa) continuar o projeto.
**Leia antes de mexer em qualquer coisa** e atualize no fim de cada sessão (o que foi feito, o que ficou pendente).

## O que é

Site-joguinho de gatos (roleta estilo "skins" → coleção → time de batalha). Um dos projetos "carro-chefe" do jogador.
HTML, CSS e JS puro, **sem framework e sem build**. Roda no GitHub Pages.

- Repositório: `mmbrosium/gatoland` (branch `main` = publicado; trabalho em branches `claude/...`)
- Site: https://mmbrosium.github.io/gatoland/
- O jogador joga **no celular, em pé (retrato)**. Teste sempre nesse formato (iPhone 13 no Playwright).
- Idioma: português do Brasil, tom descontraído ("gatinho", "bora"). Todo texto novo em PT.
- Versão atual: **0.5.0** (`APP_VERSION` em `js/dados.js` + `VERSAO` em `sw.js`).

## Estrutura

```
index.html            # header (⚙️ config, 🎁 presente, ?), 3 abas, modais (config, instruções, diário, carta, figurinha, arena)
css/styles.css        # visual (tema noite nevada, Cinzel + Nunito, dourado). Peças da v0.3 no fim do arquivo.
js/cenario.js         # fundo procedural em PIXEL ART (canvas pequeno ampliado), medieval, 10 biomas, ~12 qps. Semente fixa por abertura.
js/dados.js           # TODOS os números e conteúdos: CONFIG, RARIDADES, CATS, EVENTOS, DIARIO, MISSOES, CONQUISTAS, CAMPANHA
js/estado.js          # save no localStorage (schema 3), migração, backup (código GL1.), energia, utilidades
js/cartas.js          # batalha de CARTAS: catálogo CARTAS, baralhos da IA, Motor (regras) e IA. Sem tela.
js/efeitos.js         # áudio (efeitos + música medieval gerada, volumes separados), vibração, avisos, confete, Lendário
js/game.js            # roleta, GatoPédia, gaveta, compartilhar carta, missões, conquistas, diário, boot, PWA
js/batalha.js         # aba Batalha (Fases · Time · Cartas · Loja) + arena de cartas interativa
sw.js                 # service worker (offline). SUBIR A VERSAO A CADA MUDANÇA.
manifest.webmanifest  # PWA (instalar na tela inicial)
icons/                # ícones do app (gerados com ImageMagick a partir do GatoOlhudo)
img/gato-*.webp       # 492 figurinhas (WebP; estáticas até 320px, animadas 240px)
img/mini/gato-*.webp  # pôster parado (160px) de cada figurinha animada, usado nas miniaturas
img/cartas/           # (futuro) artes 32x32 das cartas. Prompts em ARTE_PIXEL.md
```

Ordem dos scripts importa: `cenario → dados → cartas → estado → efeitos → game → batalha` (estado usa `cartasIniciais()`).
Todo progresso do jogo passa por `evento(tipo)` em `game.js` (missões + conquistas).

## O que já existe

| Recurso | Onde |
|---|---|
| Roleta com esteira animada, tique sonoro por gato que passa | `game.js` `girar()` |
| Energia (regen 3 min, teto 10; prêmios podem passar do teto) e ração | `estado.js` `regenerarEnergia`, `game.js` `trocarRacao` |
| Pity: no máx. 15 giros sem Épico+ (contador embaixo do botão) | `CONFIG.pityEpico`, `state.pity`, `sortearGato(minimo)` |
| Giro especial (ficha, Épico+ garantido, botão roxo) | `state.giroEspecial`, vem do dia 7 do diário |
| Resultado: som por raridade, vibração, confete (Épico/Lendário), tela cheia "LENDÁRIO!" | `mostrarResultado`, `efeitos.js` |
| Selo "NOVO!" na carta até abrir a gaveta; contador na aba | `colecao[id].novo` |
| GatoPédia por raridade, silhueta "?", atributos já com bônus de nível | `renderColecao` |
| Grupo de evento sazonal (só aparece com evento ativo ou se já tem o gato) | `EVENTOS`, `c.evento` |
| Gaveta: atributos, "faltam X cópias pro próximo nível", figurinha, compartilhar | `abrirGaveta` |
| Compartilhar carta: desenha carta 600x800 no canvas e usa o compartilhar do celular (fallback: baixa) | `cartaCanvas`, `compartilharCarta` |
| Presente diário (ciclo de 7 dias, perdeu um dia volta pro 1; abre sozinho) | `DIARIO`, `abrirDiario` |
| 3 missões por dia (sorteio fixo pela data, sem repetir tipo) | `MISSOES`, `garantirMissoesDoDia`, `evento()` |
| 13 conquistas com prêmio automático e títulos | `CONQUISTAS`, `checarConquistas` |
| **Batalha de cartas** (manual, energia por turno). Regras na seção abaixo | `cartas.js` `Motor`, `batalha.js` |
| Time 3 + 2 reservas, baralho 15 cartas (até 3 iguais, Auto), loja de cartas com ração + baú surpresa | `batalha.js` `renderTime/renderCartas/renderLoja` |
| Campanha 10 fases: cada 1ª vitória dá uma carta nova; repetir escolhe nível original ou do seu time; "Jogar de novo" | `CAMPANHA`, `renderCampanha`, `terminar()` |
| Baú das missões: fez as 3 do dia, ganha uma carta aleatória | `game.js` (resgate de missão), `cartaAleatoria` |
| Instruções com tabela de chances (exigência de loja de app) | `renderInstru` |
| PWA: instala e abre offline | `sw.js`, `manifest.webmanifest` |
| Backup/restauração por código de texto (até ter conta na nuvem) | `exportarCodigo`/`importarCodigo` |
| Acessibilidade: cartas por teclado, foco preso nos modais, Esc fecha, `prefers-reduced-motion` | `clicavel`, `abrirModal` |
| Configurações (⚙️, menu central desfocado): como jogar, música e efeitos (volume + liga/desliga), vibração, idioma (só PT, estrutura `IDIOMAS`/`TEXTOS`/`t()`), exportar/importar/apagar | `game.js` `renderConfig`, `state.opcoes` |
| Música de fundo medieval gerada na hora (ré dórico: bordão, alaúde, flauta, tambor), começa no 1º toque | `efeitos.js` `Musica` |
| Avisos: compactos, máx. 3, ✕ e arrastar pro lado | `efeitos.js` `toast` |
| GatoPédia: filtros (todos/meus/novos/faltando, raridade), ordenar por ⚔️🛡️💨❤️⭐, "✓ Ver todos" | `game.js` `filtroPedia` |

### Números atuais (ajustáveis em `js/dados.js`)
- Raridade: Comum 60% · Raro 25% · Épico 12% · Lendário 3%. Ração por duplicata 1/1/2/5. 3 ração = 1 ⚡.
- Nível = 1 + (cópias−1)/3. Cada nível acima do 1 = +10% em todos os atributos.
- Dano = ataque × 18 / (10 + defesa) × variação (0,85–1,15; GatoLelé 0,4–2,0). Mínimo 1.
- Luta com mais de 30 rodadas: vence quem tem mais % de vida somada.
- Diário: 3⚡, 3🍖, 5⚡, 5🍖, 8⚡, 8🍖, giro especial.

### Habilidades: o que mudou em relação ao texto original (v0.2)
Ajustadas pra funcionar na batalha automática e ficarem equilibradas. **O jogador ainda não aprovou**; se ele quiser
voltar algum número, é só mudar o `hab` em `dados.js` E a regra com o mesmo id em `batalha.js`.
- GatoBolado: +1 → **+3** de ataque com menos da metade da vida.
- GatoTímido: esquiva 30% só do 1º golpe → **de todos** os golpes.
- GatoBanho: lentidão de 1 turno → **−3 de velocidade por 2 rodadas**.
- GatoSoneca: "recupera 3 se não atacar" → **com menos de 40% de vida, cochila e cura 5 (3x por luta)**.
- GatoSério: +2 de defesa no 1º turno → **+4 nas 2 primeiras rodadas**.
- GatoRomântico: cura 5 → **cura 6, recarga 2** (só usa se alguém estiver abaixo de 60%).
- GatoInteligente: ganhou **recarga 3**; copia só as ativas (Berro, Buquê, Dose, Hipnose).
- GatoOlhudo: "controla o inimigo" → **o inimigo ataca o próprio time no próximo turno**.

### Regras da batalha de cartas (v0.5)
- Time: 3 em campo + 2 reservas. Reserva entra sozinha quando alguém cai (só age no turno seguinte); trocar custa 1 ⚡.
- Turno: 3 ⚡ (chefe final do adversário: 4), compra até 5 cartas, descarta a mão no fim. Cada gato age 1x por turno.
- 🐾 Patinha (1 ⚡) não é carta: sempre disponível. Cartas de ataque gastam a vez do gato; suporte/equip não.
- Equipamentos ficam a luta toda (1 de cada tipo por gato): coleira +2 atk, peitoral +3 atk +2 def,
  capacetinho +3 def e imune a atordoar, guia +3 vel +1 atk.
- Velocidade: alvo mais rápido que o atacante desvia 3% por ponto de diferença (até 25%).
- Habilidades ativas dos originais viraram botão ✨ (1 ⚡, gasta a vez, recarga): Berro, Buquê, Dose, Hipnose,
  Tática (GatoInteligente copia a última usada). Passivas e `efeito` dos gatos novos valem como antes.
- Provoca: ataques de alvo único têm que ir nele. Atordoado/hipnotizado perde a vez no início do turno dele.
- Limite de 30 rodadas → decide pela % de vida. Desistir/fechar no meio conta derrota.
- 20 cartas em `CARTAS` (4 raridades). Preço na loja: 4/9/18/35 🍖; baú 6 🍖. Baralho inicial em `BARALHO_INICIAL`.
- Arte: ícone provisório = emoji em 16x16 ampliado (`arteCarta`). Arte final: campo `arte` (ver ARTE_PIXEL.md).

### Equilíbrio da campanha de cartas (IA x IA, 150 lutas por célula; o jogador humano joga melhor que a IA)
% de vitória por fase (1 a 10), baralho inicial pros comuns, baralho bom pros outros:
```
5 comuns Nv1                  100 100  61  71  56   5  23   4   0   0
2 raros + 3 comuns Nv1        100 100  91  96  95  63  72  31  14   1
1 épico + 2 raros + 2 com Nv2 100 100 100 100 100  89  95  85  44  20
lend + 2 épicos + 2 raros Nv3 100 100 100 100 100 100 100  99  97  71
```
Script: `Motor.simular({...})` rodado na página (ver "Como testar"). Ajuste fino: `forca`, `ia` (0–2, baralho
do adversário em `BARALHO_IA`), `reservas` e `energia` de cada fase em `CAMPANHA`.

## Catálogo: 60 gatos (27 comuns, 16 raros, 11 épicos, 6 lendários)

- **Leva 1 (16):** os originais, com habilidades especiais ligadas pelo `id` em `cartas.js` (`golpe`, `ATIVAS`).
- **Leva 2 (44, 11/12):** vieram do zip de figurinhas do WhatsApp do jogador (`sticko.zip`, 122 figurinhas).
  Usam o campo `efeito` (combinável). 5 são animadas (`anim:true`): Banana, Fofoqueiro, Fantasma, Dançarino, Falante.
  - **Ficaram de fora:** hamsters (nº 13–36 do zip, não são gatos); figurinhas com texto por cima; com pessoa
    real ou personagem de anime; de teor adulto; repetidas ou que já estavam no jogo; e o "focinho" (close de
    nariz que pode ser lido de forma constrangedora). Desenhos/pixel art também ficaram de fora (destoam das fotos).
  - Fundo transparente foi preenchido com `#1b2d3e`.
- **Curadoria é minha (decisão do jogador, 11/12):** ele manda as figurinhas e EU escolho quais entram, dou nome,
  raridade, atributos e habilidade, sem pedir aprovação gato por gato. Ele só aponta se algo incomodar.
- **O acervo dele tem ~1 GB de figurinhas**; o `sticko.zip` foi menos de 20%. Vão chegar mais levas.
- Equilíbrio dentro da raridade (time com o gato + 2 da mesma raridade vs. 3 aleatórios, 500 lutas, Nv1):
  tudo entre ~36% e ~66%. Extremos são originais (GatoSoneca 36%, GatoBagre 66%).
  Reavaliar se mexer em efeito: script na seção "Como testar".

## Como adicionar gatos (o jogador quer MUITOS mais)

1. Foto quadrada (ou quase) do gato, de preferência o rosto centralizado. Converter:
   `convert foto.jpg -resize '320x320>' -strip -quality 82 img/gato-<id>.webp`
2. Uma linha em `CATS` (`js/dados.js`): `id`, `nome` (padrão "Gato" + apelido), `raridade`, `img`, `attrs`
   (atk+def+vel somam ~16 nos comuns, ~21 nos raros, ~23–25 nos épicos, ~25–27 nos lendários; vida 18–26 até
   épico, 30+ no lendário), `desc`, `hab`.
3. Habilidade: de preferência um `efeito` da lista do topo do motor (`batalha.js`), combinando chaves
   (ex.: `efeito:{escudo:6, blindado:1}`). Só crie regra nova por `id` se nenhum efeito servir.
   Figurinha animada: `convert in.webp -coalesce -resize 240x240^ -gravity center -extent 240x240 -quality 60 out.webp`
   (mantenha abaixo de ~300 KB) e marque `anim:true`.
4. Opcional: `evento:'natal'` pra gato sazonal (janela em `EVENTOS`).
5. Pôr a imagem na lista `ARQUIVOS` do `sw.js` e subir a `VERSAO`.
6. Se for de evento, não entra nas conquistas de completar raridade/GatoPédia (já tratado).

**Nunca** inventar foto de gato: as imagens são do jogador. Nome/atributos/habilidade dá pra propor e ele aprova.

## Como testar

```bash
python3 -m http.server 8765          # na raiz do repo
```
Playwright já vem instalado (`require('playwright')`). Use `devices['iPhone 13']`. Coisas úteis no console da página:
- `mostrarResultado(registrarGanho(gatoPorId('olhudo'))); render();` → simula ganhar um gato.
- `Motor.simular({timeJ, timeI, baralhoJ, baralhoI, forcaI, energiaI})` → luta IA x IA instantânea
  (`time = [{cat:gatoPorId(id), nivel:n}, ...]`, 3 primeiros em campo; baralho = lista de ids de `CARTAS`).
  Devolve o estado `B` (`B.fim.venceu`, `B.ev` = log de eventos).
- `Batalha.luta` → a luta aberta na arena (pra testes: `Motor.jogarIA(Batalha.luta,'j')` joga um turno por você).
- `state` é o save inteiro; `salvar()` grava. `localStorage.clear()` zera.
- Testar equilíbrio: rodar `Motor.simular` centenas de vezes por fase (como na tabela acima).
- Equilíbrio por gato: pra cada gato, montar time `[gato, 2 aleatórios da mesma raridade]` (Nv1) contra 3
  aleatórios da mesma raridade, 500 lutas; o ideal é ficar entre ~40% e ~60%.

## Como publicar

1. Subir `APP_VERSION` (`js/dados.js`) e `VERSAO` (`sw.js`) — **sem isso o celular continua com a versão velha em cache**.
2. Merge na `main`. GitHub Pages publica sozinho (Settings → Pages → branch `main`, pasta `/root`).

## Ideia registrada (12/12): donos dos gatos e adversários
- O jogador terá um **personagem (dono dos gatos)**; os adversários das fases também viram personagens (um dono/treinador por fase, chefes com cara própria).
- Na tela de batalha já há espaço: retrato do dono no canto do painel de pedra (como o herói no canto das referências) e retrato do adversário junto do nome da fase no topo.
- Arte: o usuário gera (prompts em blocos de 5, em português); nada copiado de outro jogo.
- Multiplayer: talvez numa build futura (precisa do servidor/app do plano maior).

## Próximo grande passo: batalha com 3 recursos e rotas (pedido em 12/12) — FILA ATUAL

Ele quer a mecânica do Night of the Full Moon (só a mecânica, nada de nomes/arte de lá) misturada com Pokémon
(monta o baralho antes) e Hearthstone (mana que cresce). Três tipos de custo de carta:
- **Livre**: sem custo, joga quantas tiver na mão.
- **Ação** 🐾: contador **do time, 2 por turno** (qualquer gato gasta).
- **Mana** 🔮: **começa em 1, +1 por turno até 10, recarrega cheia** a cada turno.

**Rotas** (decisão dele: **cada gato tem rota**; os gatos do time definem quais cartas podem entrar no baralho;
time misto = baralho híbrido). Cartas atuais (ração, coleira, peitoral...) viram neutras.
- Guerreiro 🗡️: quase sem cartas de ação; cartas livres e de mana barata; bate forte, aguenta muito.
- Arqueiro 🏹: muitas cartas de ação; vários golpes rápidos.
- Mago 🔮: algumas de ação, mas maioria de mana (caras e fortes).
Distribuição sugerida dos 60 gatos: atk/def alto = guerreiro, vel alta = arqueiro, habilidade de efeito = mago.

**Baralho: os dois modos** (decisão dele): campanha com baralho fixo (como hoje: monta antes, cartas vêm de
fases/missões/loja) + um **modo extra roguelike** (começa com baralho básico, escolhe cartas novas entre as lutas,
some ao terminar).

Plano: (1) Motor com os 3 custos + rota nos gatos + pool de cartas por rota (~10 por rota + neutras);
(2) montagem de baralho filtrada pelas rotas do time; (3) rebalancear com IA x IA; (4) modo roguelike;
(5) atualizar ARTE_PIXEL.md com os prompts das cartas novas.

## Mecânica de baralho explicada pelo jogador (15/12), base no Night of the Full Moon (só a mecânica)

**Zonas da luta:** Monte (compra) · Mão · Cemitério (descarte) · Exílio · Mesa (equipamentos).
- **Compra:** todo turno compra 5 (padrão; efeitos raros mudam isso). O monte é embaralhado no início de cada luta.
- **Fim do turno:** a mão inteira vai pro cemitério, usada ou não (o motor já faz isso).
- **Monte acabando:** se sobrarem menos de 5 no monte, a mão vem só com o que sobrou (é "aí que mora o perigo").
  O cemitério só volta embaralhado quando o monte chega a **0**. **DIFERENTE do motor atual**: hoje `comprar()`
  reembaralha o cemitério no meio da compra pra completar 5. Mudar.
- **Equipamento:** ao equipar, a carta fica na **mesa** (no gato) e sai do ciclo: não vai pro cemitério nem volta
  pro monte. **DIFERENTE do motor atual**: hoje `jogarCarta()` manda tudo pro cemitério e dá pra comprar o mesmo
  equipamento de novo. Inimigos podem ter cartas que quebram equipamento (sai da luta).
- **Exiladas** (embaralham no monte como qualquer carta; não usada no turno = cemitério normal):
  - **Uso único:** usou, vai pro exílio até o fim **desta luta**; na próxima luta está no baralho de novo.
  - **Permanente:** bem apelona; usou, **some da coleção** (queima). Vem **só da loja** (consumível).
  - Limite: baralho de 15 + até **5 exiladas** = 20.
  - Não precisa de "duas mãos": é uma mão só; exílio é só mais uma zona.
- **Fichas (cópias temporárias):** efeito tipo "atacou com ataque básico, ganha uma cópia dele" — a cópia não
  vai pro cemitério nem pro monte, some depois de usada, e cópia não gera cópia.
- **Roubo de vida:** cura uma parte do dano causado.
- **Ferreiro:** melhora carta em 3 níveis (ex.: 5 em si/10 no inimigo → 10/20 → 15/25-30). Entra nas cidades do mapa.
- No jogo de referência o ataque básico é carta de custo 0; aqui o ataque básico é a Patinha de cada gato (decidir se continua custando 1 ⚡).

**DECIDIDO (15/12):** a **classe fica no avatar** (dono), que é quem joga as cartas (eficácia fora da classe:
proposta 100/50/25%). Os gatos continuam sendo os lutadores, com atributos e habilidades próprias. Pode mudar no futuro.

**Ideia (15/12): assistente de baralho ("Gato Estelar", nome provisório).** Na montagem do baralho ele oferece
baralhos prontos por estilo (Dano, Tanque, Esquiva, Cura/Suporte, Controle, Equipamentos), montados só com as cartas
que o jogador tem, com explicação curta; o jogador aceita e edita. Nada de luta automática: na luta, no máximo
uma dica opcional que destaca uma jogada boa, sem jogar sozinho. Precisa de: etiquetas de estilo em cada carta
e **vários baralhos salvos** (ex.: 3 espaços), pra variar builds (guerreiro tanque, ladino, à distância...).

## Pedidos do jogador em 11/12 (noite)

**Status (v0.5.0):** itens 1 a 6 FEITOS. Falta: arte das cartas (ele gera com os prompts do ARTE_PIXEL.md),
item 7 (app + servidor, depois) e item 8 (próximas figurinhas, ele vai separar).

Ele testou a v0.4 no celular: som e tudo "perfeito, bem bonitinho". Pediu (na ordem que falou):

1. **Avisos (toasts)** se sobrepõem ao layout e não dá pra tirar. Precisa: arrastar pro lado pra dispensar
   (e/ou ✕), não cobrir o conteúdo.
2. **Filtros na GatoPédia**: novos, raridade, e ordenar por maior velocidade / defesa / ataque / vida.
   Botão "ver todos" que tira os selos de "NOVO!" de uma vez.
3. **Configurações**: engrenagem no canto superior ESQUERDO (o "?" de como jogar fica no direito). Abre um menu
   central com o resto desfocado. Opções: como jogar; **música de fundo** (barra de volume + liga/desliga);
   **efeitos sonoros** (barra + liga/desliga); **idioma**; importar / exportar / apagar progresso.
4. **Música de fundo** tocando (tema medieval).
5. **Batalha vira jogo de cartas** (NÃO automática):
   - Deck = **3 gatos + 2 reservas + 15 cartas** (as cartas são os acessórios/ações).
   - Cartas: **ataque básico = patinha**; **pote de ração** = ação extra no turno; **acessórios** pra dar mais
     dano etc. (peitoral, capacetinho, coleira, guia); **ataques especiais** próprios.
   - Arte das cartas em **pixel art 32x32**: eu escrevo os prompts (descrição + tamanho), ele gera as imagens,
     depois a gente implementa. Fica "mistura de pixelado com foto real".
   - Bug: na seleção do time, o 3º gato extrapola a largura da tela.
   - Depois da luta: **jogar de novo**; ao repetir uma fase, escolher o nível dos inimigos: **igual/aproximado ao
     do meu time** ou **nível original** (pra sentir a evolução). Inimigo de fase nova: sempre no nível previsto.
   - Talvez recompensa ao terminar missão (mostrar melhor o prêmio).
6. **Cenário**: (a) **pixelizar** o cenário todo (continua mudando a cada abertura); (b) no PC a geração **não vai
   até a borda direita** em tela grande: tem que cobrir a largura inteira; (c) tema **medieval / Idade Média**:
   nada moderno no cenário (nada de prédio; castelo pode). Acessórios das cartas são exceção.
7. **Depois** (não agora): virar **aplicativo** (download) e ter **servidor** (abrir e jogar online). Ícones do
   app ele vai fazer em pixel art.
8. **Figurinhas**: ele vai separar à mão (são ~8.000, muita coisa não é gato). **Prioridade pras animadas**
   (ele adorou os gatos animados).

Decisões dele (perguntei em 11/12):
- Turno da batalha: **energia por turno** (estilo Slay the Spire: ganha ⚡ por turno, cada carta custa ⚡; ração dá ⚡).
- Cartas: vêm de **fases + missões E de uma lojinha com ração** (as duas coisas).
- Idioma: **só o seletor por enquanto** (estrutura pronta, só PT); traduzir quando o jogo estabilizar.
- Música: **eu crio no próprio jogo** (trilha medieval sintetizada, sem arquivo); dá pra trocar por arquivo depois.

Pode consultar ele em caso de dúvida ("leva o tempo que for").

## Pendências / ideias

1. **Próximas levas de figurinhas** (~1 GB no total). Antes de crescer muito:
   - Deduplicar automaticamente contra o que já está no jogo (hash perceptual), não só no olho.
   - `sw.js` pré-carrega TODAS as imagens: com centenas de gatos isso fica pesado. Trocar imagens pra cache
     sob demanda (guarda ao ver) e pré-carregar só o código.
   - Manter a proporção de raridades (~45% comum, ~27% raro, ~18% épico, ~10% lendário) e o equilíbrio por raridade.
   - Ainda falta um gato de **Natal** pra estrear `EVENTOS.natal` (01/12 a 31/12).
1b. Campanha ainda só usa os 16 originais como inimigos. Ideia: fases 11–15 com a leva 2.
1c. ~~GatoPédia longa~~ (filtros feitos na v0.5). Falta só uma busca por nome.
1d. Batalha de cartas: ligar as artes 32x32 quando chegarem; mais cartas (ex.: cartas exclusivas de gatos);
    habilidade dos gatos da leva 2 como botão ✨; PvP assíncrono no futuro usa o mesmo Motor.
2. Aprovar as mudanças de habilidade (lista acima).
3. Fase 4 do roadmap, precisa de decisão/conta do jogador:
   - Conta + save na nuvem (Supabase ou Firebase). O backup por código é o tapa-buraco até lá.
   - Sorteio validado no servidor (hoje dá pra editar o localStorage). Só importa com ranking/trocas.
   - Social: trocar gatos, PvP assíncrono, ranking semanal.
   - Métricas (retenção D1/D7, onde o jogador desiste). Ex.: Plausible/Umami/GoatCounter.
   - Loja de app via Capacitor (mesmo código).
4. Ideias soltas: mais fases/biomas, molduras desbloqueáveis
   pelas conquistas, títulos escolhíveis (hoje fica o último ganho), notificação push do presente diário.

## Histórico
- **v0.2** (11/12): corrigido cenário trocando no celular, GatoPédia recriada a cada segundo, moldura quadrada,
  silhueta reconhecível, imagens pesadas, oval da coroa do Lendário, selo de cópias colado no nome.
- **v0.3** (11/12): roadmap fases 1–3 inteiras + compartilhar e backup da fase 4 (tudo da tabela "O que já existe").
  PR #1 mergeado na `main`.
- **v0.4** (11/12): +44 gatos das figurinhas do Zap; motor de batalha com efeitos combináveis; tag "✨ animada".
  PR #2 mergeado na `main`; testado o código da `main` (fluxo completo, save antigo, offline, efeitos novos).
- **v0.5** (11/12–12/12): pedidos da noite de 11/12: avisos dispensáveis, ⚙️ configurações (música/efeitos/
  vibração/idioma/backup), música medieval gerada, filtros da GatoPédia, cenário em pixel art medieval cobrindo
  a tela toda, e a **batalha virou jogo de cartas** (cartas.js + batalha.js reescritos, loja, baú das missões,
  escolha de nível ao repetir, jogar de novo). Prompts das artes em ARTE_PIXEL.md.
- **v0.5.1** (12/12): artes do usuário ligadas: 19 ícones de carta + 4 ícones da batalha (patinha, energia, trocar, habilidade); carta virou vertical com moldura por raridade (`img/cartas/moldura_*.jpg`) e texto por cima (fonte em `cqw`, escala com a largura); mão da batalha em fileira com rolagem; monte mostra o verso. Peitoral refeito (v0.5.2): as 20 cartas têm arte.
- **v0.5.3** (12/12): celular abria metade velho/metade novo (HTML novo + CSS/JS do cache de 10 min do GitHub Pages → JS travava, coleção vazia). CSS/JS agora com `?v=` da versão no index, service worker busca com `cache:'no-cache'` e recarrega a página uma vez quando a versão nova assume. **Ao lançar versão: subir APP_VERSION, VERSAO do sw.js e os `?v=` do index.html.**
- **v0.5.4** (12/12): batalha ganhou **tela própria** em tela cheia (antes era janela/modal): o resto do app some (`body.em-luta`), cenário em pixel atrás, inimigos em cima, faixa de narração no meio, seus gatos embaixo, mão em leque (`leque()` em batalha.js calcula a sobreposição pra caber 5 cartas no celular) e painel de pedra com barra de energia, monte e "Encerrar turno" verde. Botão ⬅ no canto e o voltar do celular/navegador = sair (pergunta, conta derrota). Referência visual: prints do Night of the Full Moon que o usuário mandou (só o layout, nada de arte/nome).
- **v0.5.5** (12/12): **Dev Test** nas configurações: um jogo separado (chave `gatoland:dev`, flag `gatoland:modo='dev'`, ver `MODO_DEV`/`estadoDev()` em estado.js) com todos os gatos no nível 10, todas as cartas ×3, campanha toda aberta, ração e energia que se enchem sozinhas. O save real (`gatoland:v1`) não é tocado. Selo verde "🧪 DEV TEST" no canto; "Recomeçar" zera só o Dev Test. **Batalha tutorial** (card 📘 no topo das Fases, e também na tela sem gatos): 3 gatos comuns emprestados contra 2 fracos, mão montada (Ração, Arranhão, Capacetinho, Lambida, Miado) e um balão de 9 passos (`PASSOS_TUTOR` em batalha.js) que espera o jogador fazer cada coisa. Primeira vitória: +10 ração (`state.tutorialFeito`). Não conta pra campanha nem pra estatística.
- **v0.5.6** (15/12) lote 1: configurações em acordeão (Aprender, Som, Gráfico, Batalha, Idioma, Outros); tamanho da interface (zoom só no conteúdo, `--zoom`), animações liga/desliga (`html.sem-anim`), velocidade da luta (`fatorVel`), confirmar fim de turno. Na luta: ⚙️ abre o menu rápido (`#config.cfg-luta`), ⓘ em cada gato abre a ficha, tocar na narração abre o histórico, contador de cartas do inimigo. Motor: o cemitério só volta quando o monte ZERA (mão vem com o que sobrou) e equipamento vai pra `B.mesa` (não volta). Fundo do `html` escuro (faixa branca) e topo sólido.
- **v0.5.7** lote 2: exiladas (`exilio:'unico'|'permanente'` em CARTAS, `state.exiladas` até 5, `B.exilio`, `B.queimadas`; as que queimam saem da coleção no fim da luta e só são vendidas na loja).
- **v0.5.8** lote 3: avatar (`state.avatar` nome/rosto/classe/kits) e classes em `CLASSES` (cartas.js): Guerreiro (3 ⚡ fixa, Patinha +20%), Mago (mana 2→6 por rodada), Arqueiro (foco 3 + sobra até 2). 18 cartas de classe com efeito genérico `fx` (`efeitoFx`), `eficacia()` 100/50/25%, `naoGasta` nas flechas. Kit de 4 cartas ao escolher a classe pela 1ª vez. 3 baralhos salvos (`state.slots`). Sub-aba "Você".
- **v0.5.9** lote 4: 🌟 Gato Estelar. Etiquetas `TAGS`/`ESTILOS` em cartas.js; `montarEstilo()` monta baralho por estilo na aba Cartas; na luta `melhorCombo()` simula jogadas numa cópia (`structuredClone`, `Math.random` fixo em .5) e sugere o combo guloso (até 8 passos). Opção `dicas` nas configurações.
- **v0.6.0** lote 5: 🗺️ mapa (sub-aba Mapa no lugar de Fases e Loja): caminho em zigue-zague com `CIDADES` (Vila do Começo sempre aberta; Bigode, Porto das Sardinhas e Cidadela abrem depois das fases 3, 6 e 9). Prédios: 🛒 Loja, ⚒️ Ferreiro (`state.melhorias`, +25%/nível até +2, `PRECO_MELHORIA`) e ⚗️ Boticário (`POCOES`, `state.pocoes`, 1 por turno via `Motor.pocao`, botão 🧪 na luta). Arte nova toda provisória (emoji); prompts no ARTE_PIXEL.md.
- **v0.6.1** artes pixel das 18 cartas de classe, 6 exiladas e 4 poções (`img/cartas/<id>.png`, `pocao_<id>.png`; `POCOES[id].arte`). Recorte com o mesmo script das primeiras (flood-fill do cinza, 160px).
- **v0.6.2** adversário com baralho próprio por fase (`BARALHO_FASE`/`baralhoDaFase`: 12→20 cartas, classe a partir da fase 3, exiladas nos chefes). A IA joga cartas de classe e exiladas pelo `fx` (`especial()` no `jogarIA`). A mão do adversário é comprada no fim do turno dele e fica virada (leque de versos) durante o seu turno; carta que ele joga aparece por um instante (`revelar`); tocar no contador abre "Cartas do adversário" (classe, mão/monte/cemitério, o que já jogou). Força das fases 4, 5, 7 e 8 reajustada pra manter a curva (sim: comuns 100 99 63 83 62 11 21 5 0 0; forte nv3 100…82).
- **v0.6.3** (16/12): o adversário não mostra mais o que tem (só a quantidade de cartas na mão, em versos); a classe e as cartas aparecem conforme ele joga (`classeVistaI`/`jogadasVistasI`). Ideias 1–7:
  1. **Personalidade**: `lider`/`fala` em cada fase (balão no início da luta) e `regra` especial (`REGRAS` em cartas.js: pelagem, bando, furia, lua, ronrom, espinhos, veloz; selo no título abre a explicação).
  2. **Escolha 1 de 3** depois de vencer (`ofertaCartas`); pular = +3 🍖. Substitui a carta aleatória de 15%.
  3. **Torre da Lua** (card no topo do mapa, `state.torre`): 7 andares gerados (`gerarTorre`), vida não volta entre andares, fogueira depois de cada um (descansar 40% / afiar +1 nível na subida / vasculhar +8 🍖), topo = 12 ⚡ + 20 🍖 + escolha com exiladas.
  4. **Animação** de compra (cartas voam do monte, `animarCompra`), descarte (voam pro cemitério, `animarDescarte`) e versos novos do adversário.
  5. **Ato II**: fases 11–15 (Ilha das Sardinhas, Pântano Sombrio, Vulcão Ronronante, Ruínas Estelares, Trono das Nove Vidas) + cidade Mercado Estelar.
  6. **Retratos do avatar**: `RETRATOS`/`RETRATOS_PRONTOS` em batalha.js, `img/avatar/<id>.png`; prompts no ARTE_PIXEL.md.
  7. **Conquistas de batalha**: ato1, chefe1, semPerdas, relampago, mestreClasse, tresClasses, torre (`stats.feitos`, `stats.classesVenc`).
- **v0.6.4** (17/12): **música** virou playlist de 10 faixas (`FAIXAS` em efeitos.js: tom, modo, andamento, compasso 8 ou 6, progressão, timbres alaúde/harpa/caixinha + flauta/gaita/sino/violino/caixinha, roteiro de frases com semente fixa, ~2 min cada; no fim entra outra sem repetir). Sair da janela pausa e voltar **continua do mesmo ponto** no PC; no celular (`pointer:coarse`) troca de faixa. Nas configurações: "♪ nome da faixa" + ⏭ Próxima. **Cenário**: clarão de janela/tocha escondida atrás das árvores da frente era descartado só depois; agora a luz some se a fonte estiver tapada, e os halos são pintados antes da camada da frente.
- **v0.6.5** (17/12): **fim dos emojis**: 48 ícones em pixel 16×16 gerados por `ferramentas/icones.py` (formas + contorno e luz automáticos) em `img/ui/`. `Icones` (efeitos.js) observa a página e troca todo emoji conhecido por `<img class="ic">` (ícone de UI ou a arte da própria carta); emoji sem arte some, setas viram texto (← » ↺ ✎). `<title>`, `<option>` e campos de texto não são tocados. Pra trocar um ícone: edite a função no script e rode `python3 ferramentas/icones.py`, ou ponha uma arte nova com o mesmo nome em `img/ui/`. Avatar mostra o busto em pixel até os retratos chegarem (seletor de emoji saiu). Número de custo centralizado na moeda da moldura (`.cj-custo`). Equipamentos do gato embaixo do ⓘ. **Desempenho da aba Time**: grade sem a cópia borrada da foto (`molduraHTML(c,false,true)`, também na GatoPédia, inimigos do mapa e Torre), brilho pulsante do lendário só em telas de um gato, e tocar num gato só redesenha os 5 lugares.
- **v0.6.6** (18/12): **ícones novos**: 32 ícones feitos pelo usuário (Gemini, fundo cinza tirado, 96×96 em `img/ui/`) e 29 redesenhados em 32×32 por `ferramentas/icones.py` (salvos 3× = 96px). O script agora **não sobrescreve arte do usuário**: só grava se o arquivo não existe, é 16×16 antigo ou tem a marca `gerador` no PNG. 14 emojis que sumiam sem ícone ganharam arte (💀 caveira, 🧠 tática, ✋ mão, ❓ dúvida, 😍 charme, 🔊 som, 📳 vibrar, 🖥 gráfico, 🌐 idioma, 💾 salvar, 📥 importar, 📤 compartilhar, 🗑 lixeira, 🚪 porta); ♻ vira ↺. `.ic` e `.av-img` sem `pixelated` (reduzir 96→~20px fica liso).
- **v0.6.7** (19/12): +15 ícones do usuário (o redemoinho foi completado sobrepondo a própria espiral girada 180°). **Patinha grátis**: só gasta a vez do gato, a energia fica pra cartas/habilidade/troca (IA idem; botão Encerrar pulsa quando ninguém pode agir e nenhuma carta cabe). **Animação de ataque**: investida do atacante até o alvo (Web Animations), garras + clarão no impacto, desvio com pulinho pro lado, brilho verde subindo na cura. **Estrelas por fase** (`campanha.estrelas`): ⭐ vencer, ⭐ ninguém do seu time cair, ⭐ até 6 rodadas, só no nível original ou maior. **Recomeçar campanha** (fim do mapa): zera fases e estrelas; `campanha.premiada` guarda até onde o prêmio de 1ª vez já foi pago (não repete) e mantém cidades/Torre abertas. **Cenário vivo**: lua anda pelo céu (~5 min), estrelas piscam mais, estrela cadente, pássaros sempre, morcegos, luzes respirando em toda cena, vaga-lumes (ou brilho na neve), gente/gatos/cervos/coelhos andando pelo morro da frente (param às vezes), pescador com laguinho e peixe pulando, caçador que atira flecha. **Home/ocioso** (`Ocioso` no game.js): botão 🏡 ou 12 s parado fora da luta e sem janela aberta → o menu some devagar e fica só o cenário ("toque pra voltar").
- **v0.6.8** (20/12): **Criador de avatar em camadas** (`js/avatar.js`, aba Batalha → Você): gênero, pele (6), cabelo (8) + cor (7), olhos, expressão (sobrancelhas), boca, acessório (óculos, tapa-olho, cicatriz, bochechas, sardas, barba, bigode, brincos) e botão Sortear; roupa muda por classe (guerreiro/mago/arqueiro/sem classe), mago ganha chapéu, arqueiro aljava. Tudo é placeholder desenhado em código numa grade 32×32 (×3 = 96). `state.avatar.visual` guarda as escolhas (`rosto` emoji saiu). **Arte do Gemini**: `python3 ferramentas/avatar_partes.py <img> <camada> <id>` tira o fundo, encaixa a peça na caixa da camada e grava `img/avatar/partes/<camada>/<id>.png`; depois marcar `'<camada>/<id>':1` em `ARTE_AVATAR`. Cabelo, cabeça, barba e bigode viram cinza e o jogo tinge (cor do cabelo / pele).
- **v0.6.9** (24/12): 13 figurinhas estáticas viraram **animadas** (versões animadas que o usuário mandou nas pastas stickopt2–5): desdem, potinho, semreacao, arregalado, chocado, filhote, doido, educado, caixinha, zoio, gritante, bagre, ble. Conversão: corte quadrado 240px, WebP q55, se passar de ~260 KB pula 1 quadro a cada 2 (somando a duração). **Pôster parado** em `img/mini/gato-<id>.webp` (160px) pra todo gato `anim:true`: `molduraHTML` usa ele nas miniaturas (`leve`) e em gato bloqueado, pra grade não decodificar 18 animações juntas; nos 13 trocados o pôster é a estática antiga. Gato animado novo → gerar o pôster também.
- **v0.7.0** (25/12): **Leva 3: +432 gatos** (total 492) em `js/gatos3.js` (carrega logo depois de dados.js; `CATS.push`). Vieram das pastas stickopt2–5 (672 figurinhas): tiradas as repetidas, as que já estavam no jogo, as que não são gato (hamster, cachorro, pessoa) e 5 com conteúdo que não dava pra limpar (piada racista, forca, fálico, Gato de Botas da DreamWorks, 1 repetida). 11 com texto/contexto pesado foram limpas (corte ou texto apagado). Raridade: 166 comuns, 168 raros, 80 épicos, 18 lendários; 83 animadas (com pôster em img/mini/). Atributos e habilidade saem da raridade + um tipo (esquiva, roubo, medo, escudo, emboscada, cura, cura do time, crítico, atordoa, veneno, espinhos, enfraquece, blindado, regen, provoca, imune, fúria, executa, duplo). **GatoRena** é o gato do evento de Natal. Curioso e Lelê também viraram animados. GatoPédia: gato não descoberto não baixa mais a foto (vulto escuro com "?") e os cards usam `content-visibility:auto` (idem miniaturas da aba Time), senão 400+ imagens borradas travavam o celular. As fotos dos gatos novos não entram no pré-cache do service worker (iriam ~15 MB na instalação): ficam em cache quando aparecem.
- **v0.7.1** (25/12): **Aviso de atualização**: o service worker novo não assume mais sozinho (sem `skipWaiting` no install); a página mostra "Nova atualização disponível! Atualizar agora?" e, no aceite, salva, manda `'atualizar'` pro SW e recarrega. Confere versão nova ao voltar pro app e a cada 30 min. **GatoPédia**: filtros grudados abaixo do topo (`--topo-h` medido por ResizeObserver) e **busca por nome** (sem acento, só acha gato já descoberto).
- **v0.7.2** (25/12): **Cidades e vida da campanha** (estilo NotFM). A vida dos gatos agora **continua entre as fases da campanha** (`state.campanha.hp`, fração 0..1; 0 = desmaiado, que não entra na luta). Moeda nova **🪙 moedas** (`state.moedas`, saves antigos ganham 20): 1ª vitória `6+2·i`, repetir `2+⌊i/4⌋`. Ração fica pra roleta e loja de cartas. Mapa com rótulos `1-1…1-10 / 2-1…2-5` e cidades **1-0 Bigodópolis (vila central)**, **1-5 Porto das Sardinhas (vila)**, **2-0 Cidadela da Lua (central)**, **2-3 Mercado Estelar (vila)**. Lugares: 🏨 **Hotel** (quarto +50% / suíte vida cheia; sofá grátis só sem moeda e com desmaiado), 🛒 **Mercadinho** (sardinha, banquete, poções, energia, ração; vila só o básico), 🧚 **Fada** (1× por cidade: ouro OU cura OU bênção +20% ataque por 3 lutas), 🧙 **Bruxa** (1× por cidade central: 1 de 3 poções grátis; ofertas fixas no save), ⚒️ **Ferreiro** (agora em moedas), 🃏 **Loja de cartas** (ração). Boticário saiu (virou Mercadinho). Poções novas só da Bruxa: 🐸 Sapo (−3 atk inimigos), ☠️ Venenosa, 🐌 Lerdeza. Ícones placeholder novos em `ferramentas/icones.py`: moeda, hotel, fada, bruxa, peixe, banquete, cama, sofa, sapo. Recomeçar campanha zera vida, usos da fada/bruxa e bênção.
