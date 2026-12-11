# 🐱 GatoLand

Site-joguinho estilo "roleta de skins": você gira, ganha um sticker de gato e vai
montando a coleção (a GatoPédia). Base pra, no futuro, virar um deck de cartas de batalha.

Feito em HTML, CSS e JavaScript puro — sem framework. Mobile-first, roda em qualquer
navegador e no GitHub Pages sem build.

## O que tem

- **🎰 Roleta** — energia, ração, pity (Épico garantido em até 15 giros), missões do dia.
- **📖 GatoPédia** — coleção por raridade, níveis, compartilhar carta, conquistas e títulos.
- **⚔️ Batalha** — time de 3 gatos, luta automática com as habilidades, campanha de 10 fases.
- **🎁 Presente diário**, som, vibração, confete, PWA (instala e roda offline), backup por código.

Números e conteúdo ficam todos em `js/dados.js`. **Detalhes, regras de equilíbrio e como continuar o
projeto: [`GATOLAND_NOTES.md`](GATOLAND_NOTES.md).**

## Rodar local

```bash
python3 -m http.server 8000   # abre http://localhost:8000
```

## Publicar no GitHub Pages

1. Sobe os arquivos na raiz do repo `gatoland` (`index.html`, `css/`, `js/`, `img/`).
2. Settings → Pages → Source: branch `main`, pasta `/root`.
3. Sai em `https://mmbrosium.github.io/gatoland/`.

## Estrutura

Ver `GATOLAND_NOTES.md`.
