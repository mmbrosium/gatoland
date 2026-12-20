#!/usr/bin/env python3
"""Encaixa uma peça de avatar gerada (ex.: Gemini) na grade do jogo.

Uso:
  python3 ferramentas/avatar_partes.py <imagem> <camada> <id> [--cinza]

  camada: roupa, cabeca, olhos, expressao, boca, acessorio, cabelo, cabelo-tras, chapeu, costas
  id:     o id da opção (ex.: cabelo longo -> "longo"; roupa do mago feminina -> "mago-fem";
          roupa sem classe -> "nenhuma-masc"; cabeça -> "masc"/"fem"; chapéu do mago -> "mago")
  --cinza converte pra tons de cinza (obrigatório pra cabelo, cabelo-tras e cabeca e barba/bigode,
          que o jogo tinge com a cor do cabelo / tom de pele). Sem a flag, cabelo/cabeca já viram cinza.

O que faz:
  1. tira o fundo liso (cor da borda) por preenchimento a partir das bordas;
  2. recorta a peça e encaixa, mantendo a proporção, na caixa da camada (grade 32x32 x3 = 96x96);
  3. grava img/avatar/partes/<camada>/<id>.png e diz a linha pra pôr em ARTE_AVATAR (js/avatar.js).
"""
import os, sys
from collections import deque
from PIL import Image, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = 3  # escala da grade 32 -> 96

# caixas na grade 32x32: (x0, y0, x1, y1, âncora vertical)  — iguais às peças em código de js/avatar.js
CAIXAS = {
    'roupa':       (3, 20, 28, 31, 'baixo'),
    'cabeca':      (6, 5, 25, 24, 'centro'),
    'olhos':       (9, 12, 22, 16, 'centro'),
    'expressao':   (9, 8, 22, 12, 'centro'),
    'boca':        (12, 17, 19, 21, 'centro'),
    'cabelo':      (6, 1, 25, 18, 'cima'),
    'cabelo-tras': (4, 5, 27, 29, 'cima'),
    'chapeu':      (4, 0, 27, 8, 'baixo'),
    'costas':      (22, 12, 27, 25, 'centro'),
}
ACESSORIOS = {
    'oculos':    (8, 11, 23, 18, 'centro'),
    'tapa':      (8, 6, 23, 17, 'centro'),
    'cicatriz':  (9, 14, 14, 20, 'centro'),
    'bochechas': (8, 16, 23, 18, 'centro'),
    'sardas':    (9, 15, 22, 19, 'centro'),
    'barba':     (8, 16, 23, 24, 'cima'),
    'bigode':    (11, 16, 20, 19, 'centro'),
    'brinco':    (6, 16, 25, 20, 'centro'),
}
TINGIDAS = {'cabelo', 'cabelo-tras', 'cabeca'}


def tira_fundo(im, tol=38, S=256):
    im = im.convert('RGB').resize((S, S), Image.BOX)
    px = im.load()
    borda = [px[x, 0] for x in range(S)] + [px[x, S - 1] for x in range(S)] + [px[0, y] for y in range(S)] + [px[S - 1, y] for y in range(S)]
    bg = tuple(sorted(c[i] for c in borda)[len(borda) // 2] for i in range(3))
    d = lambda c: max(abs(c[i] - bg[i]) for i in range(3))
    fundo = [[False] * S for _ in range(S)]
    q = deque((x, y) for x in range(S) for y in (0, S - 1))
    q.extend((x, y) for y in range(S) for x in (0, S - 1))
    while q:
        x, y = q.popleft()
        if not (0 <= x < S and 0 <= y < S) or fundo[y][x] or d(px[x, y]) > tol:
            continue
        fundo[y][x] = True
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # buracos fechados com a cor exata do fundo (ex.: entre tranças)
    for y in range(S):
        for x in range(S):
            c = px[x, y]
            if not fundo[y][x] and d(c) < 14 and max(c) - min(c) < 10:
                fundo[y][x] = True
    rgba = im.convert('RGBA')
    p2 = rgba.load()
    for y in range(S):
        for x in range(S):
            if fundo[y][x]:
                p2[x, y] = (0, 0, 0, 0)
    bb = rgba.getbbox()
    if not bb:
        sys.exit('não sobrou nada depois de tirar o fundo — o fundo é liso e diferente da peça?')
    return rgba.crop(bb)


def encaixa(peca, caixa):
    x0, y0, x1, y1, anc = caixa
    W, H = (x1 - x0 + 1) * E, (y1 - y0 + 1) * E
    w, h = peca.size
    f = min(W / w, H / h)
    nw, nh = max(1, round(w * f)), max(1, round(h * f))
    peca = peca.resize((nw, nh), Image.LANCZOS)
    out = Image.new('RGBA', (32 * E, 32 * E), (0, 0, 0, 0))
    px = x0 * E + (W - nw) // 2
    py = y0 * E + {'cima': 0, 'baixo': H - nh, 'centro': (H - nh) // 2}[anc]
    out.paste(peca, (px, py), peca)
    return out


def cinza(im):
    a = im.getchannel('A')
    g = ImageOps.autocontrast(im.convert('L'), cutoff=1)
    # clareia: o tingimento multiplica, então o tom mais claro vira a cor pura
    g = g.point(lambda v: int(90 + v * 165 / 255))
    out = Image.merge('RGBA', (g, g, g, a))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 3:
        sys.exit(__doc__)
    src, cam, pid = args
    if cam == 'acessorio':
        caixa = ACESSORIOS.get(pid)
    else:
        caixa = CAIXAS.get(cam)
    if not caixa:
        sys.exit(f'camada/id desconhecido: {cam}/{pid}')
    peca = tira_fundo(Image.open(src))
    out = encaixa(peca, caixa)
    if '--cinza' in sys.argv or cam in TINGIDAS or (cam == 'acessorio' and pid in ('barba', 'bigode')):
        out = cinza(out)
    pasta = os.path.join(RAIZ, 'img', 'avatar', 'partes', cam)
    os.makedirs(pasta, exist_ok=True)
    dst = os.path.join(pasta, pid + '.png')
    out.save(dst, optimize=True)
    print(f'gravado {os.path.relpath(dst, RAIZ)}')
    print(f"em js/avatar.js, ARTE_AVATAR: '{cam}/{pid}':1,")


if __name__ == '__main__':
    main()
