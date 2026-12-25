"""Gera os ícones de interface que ainda não têm arte própria (img/ui/<nome>.png).
Cada ícone é desenhado em 32x32 com formas simples; depois o script põe o contorno escuro,
a luz (cima/esquerda) e a sombra (baixo/direita), e salva ampliado 3x (96x96, pixel nítido).

NUNCA sobrescreve arte feita à mão/gerada pelo usuário: só grava se o arquivo não existe,
se é um ícone antigo de 16x16, ou se foi gerado por este script (marca 'gerador' no PNG).

Rodar:  python3 ferramentas/icones.py   (gera também ferramentas/icones_preview.png)"""
from PIL import Image, ImageDraw, PngImagePlugin
import math, os

N = 32; ESCALA = 3; MARCA = 'ferramentas/icones.py'
PAL = {
 'k':'#1c1218','w':'#fff3d6','g':'#f2c860','G':'#c8883a','h':'#7a4a1a',
 'r':'#d64545','R':'#8a2a2e','s':'#b8c2cc','S':'#7a8696','T':'#4a5464','b':'#5aa8f0','B':'#2a4a8a',
 'p':'#a070e0','P':'#4a2a7a','v':'#5fcf6f','V':'#2c8a44','n':'#b0703a','N':'#6a3a1a','y':'#ffe27a',
 'o':'#ff8a2a','O':'#e04a2a','c':'#bdf0ff','C':'#7ac8e8','e':'#f0b898','t':'#d0703a','f':'#2a1a14','q':'#ff9ab8','Q':'#c0507a',
}
def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def clamp(v): return max(0,min(255,int(v)))
def tom(c,f): return tuple(clamp(x*f) for x in c)

class Ic:
    def __init__(s): s.im=Image.new('RGBA',(N,N),(0,0,0,0)); s.d=ImageDraw.Draw(s.im); s.sem_sombra=set()
    def c(s,k): return rgb(PAL[k])+(255,)
    def ret(s,x0,y0,x1,y1,k): s.d.rectangle([x0,y0,x1,y1],fill=s.c(k))
    def elip(s,x0,y0,x1,y1,k): s.d.ellipse([x0,y0,x1,y1],fill=s.c(k))
    def pol(s,pts,k): s.d.polygon(pts,fill=s.c(k))
    def lin(s,pts,k,w=1): s.d.line(pts,fill=s.c(k),width=w)
    def px(s,x,y,k): s.im.putpixel((x,y),s.c(k))
    def apaga(s,x0,y0,x1=None,y1=None): s.d.rectangle([x0,y0,x0 if x1 is None else x1,y0 if y1 is None else y1],fill=(0,0,0,0))
    def fixo(s,*ks):   # cores que não ganham luz/sombra (detalhes, brilhos)
        for k in ks: s.sem_sombra.add(rgb(PAL[k]))
    def fim(s):
        im=s.im; P=im.load(); out=im.copy(); O=out.load()
        cheio=lambda x,y: 0<=x<N and 0<=y<N and P[x,y][3]>0
        K=rgb(PAL['k'])
        for y in range(N):
            for x in range(N):
                if not cheio(x,y): continue
                c=P[x,y][:3]
                if c in s.sem_sombra or c==K: continue
                mesma=lambda xx,yy: cheio(xx,yy) and P[xx,yy][:3]==c
                if not mesma(x-1,y) or not mesma(x,y-1): O[x,y]=tom(c,1.2)+(255,)
                elif not mesma(x+1,y) or not mesma(x,y+1) or not mesma(x+1,y+1): O[x,y]=tom(c,.76)+(255,)
        k=K+(255,)
        for y in range(N):
            for x in range(N):
                if cheio(x,y): continue
                if any(cheio(x+dx,y+dy) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))): O[x,y]=k
        return out

ICONES={}
def icone(f): ICONES[f.__name__]=f; return f

@icone
def loja(i):   # barraca com toldo listrado
    i.ret(4,15,27,28,'n'); i.ret(7,17,24,28,'f'); i.ret(3,25,28,28,'N')
    i.ret(9,21,13,24,'g'); i.ret(17,20,22,24,'v'); i.ret(18,19,21,19,'V')
    i.ret(3,3,28,5,'R')
    for k,x in enumerate(range(2,30,4)):
        cor='r' if k%2==0 else 'w'; i.ret(x,6,x+3,12,cor); i.elip(x,10,x+3,14,cor)
    i.px(10,22,'w'); i.fixo('f','w')
@icone
def ferreiro(i):   # bigorna + martelo + faísca
    i.pol([(2,15),(24,15),(24,19),(19,21),(19,24),(23,28),(8,28),(12,24),(12,21),(6,19),(2,17)],'S')
    i.ret(24,15,28,16,'S'); i.ret(4,15,24,15,'s')
    i.lin([(9,3),(19,12)],'n',3); i.pol([(3,4),(9,0),(13,4),(7,9)],'T')
    i.px(24,6,'y'); i.px(26,4,'o'); i.px(27,8,'y'); i.px(22,3,'o'); i.fixo('y','o')
@icone
def boticario(i):   # frasco redondo com líquido
    i.ret(12,1,19,4,'n'); i.ret(13,5,18,10,'c'); i.elip(4,9,27,30,'c')
    i.elip(6,15,25,28,'v'); i.ret(6,15,25,18,'c')
    i.ret(8,13,9,17,'w'); i.ret(10,12,11,12,'w'); i.px(15,22,'y'); i.px(19,20,'y'); i.px(12,25,'y')
    i.fixo('w','y')
@icone
def torre(i):   # torre de pedra com bandeira
    i.ret(8,9,23,30,'s'); i.ret(6,7,25,10,'S')
    for x in (6,11,16,21): i.ret(x,4,x+3,7,'S')
    i.ret(14,13,17,17,'y'); i.ret(13,24,18,30,'N'); i.elip(13,22,18,26,'N')
    i.ret(10,20,11,20,'T'); i.ret(19,15,20,15,'T'); i.ret(9,27,11,27,'T')
    i.lin([(15,0),(15,4)],'N'); i.pol([(16,0),(22,1),(16,3)],'r'); i.fixo('y','T')
@icone
def casa(i):   # casinha
    i.ret(6,15,26,29,'w'); i.ret(20,4,23,12,'t')
    i.pol([(1,16),(16,3),(31,16),(27,18),(16,8),(5,18)],'r'); i.pol([(5,18),(16,8),(27,18)],'w')
    i.ret(9,19,15,29,'N'); i.px(14,24,'g'); i.ret(18,19,23,24,'y'); i.ret(20,19,20,24,'h'); i.ret(18,21,23,21,'h')
    i.ret(5,29,27,30,'V'); i.fixo('y','h','g')
@icone
def coroa(i):   # coroa dourada com joias
    i.pol([(2,8),(9,17),(16,3),(23,17),(30,8),(27,26),(5,26)],'g'); i.ret(5,21,27,27,'G')
    i.elip(1,5,5,9,'w'); i.elip(14,0,18,4,'w'); i.elip(27,5,31,9,'w')
    i.elip(13,13,18,18,'r'); i.elip(7,22,10,25,'b'); i.elip(22,22,25,25,'b'); i.elip(15,22,17,25,'v')
    i.fixo('w')
@icone
def trofeu(i):   # taça de troféu
    i.pol([(6,2),(26,2),(25,11),(21,17),(18,19),(14,19),(11,17),(7,11)],'g')
    i.ret(14,19,18,23,'G'); i.ret(9,24,23,30,'N'); i.ret(12,26,20,28,'g')
    i.lin([(6,4),(2,5),(2,9),(5,12),(8,13)],'g',2); i.lin([(26,4),(30,5),(30,9),(27,12),(24,13)],'g',2)
    i.ret(10,5,11,10,'w'); i.pol([(14,7),(16,5),(18,7),(16,11)],'y'); i.fixo('w','y')
@icone
def fogueira(i):   # fogueira com lenha
    i.lin([(3,29),(27,22)],'n',4); i.lin([(4,22),(28,29)],'N',4)
    i.pol([(7,23),(8,13),(12,16),(15,3),(19,12),(22,9),(24,23)],'O')
    i.pol([(10,23),(11,16),(14,18),(16,9),(19,17),(21,23)],'o')
    i.pol([(13,23),(14,18),(16,15),(18,23)],'y'); i.px(9,7,'o'); i.px(23,5,'y'); i.fixo('y')
@icone
def bau(i):   # baú com faixas douradas
    i.ret(2,14,29,29,'n'); i.pol([(2,14),(4,5),(27,5),(29,14)],'N')
    for x in (6,24): i.ret(x,5,x+1,29,'G')
    i.ret(2,13,29,15,'g'); i.ret(13,11,18,19,'g'); i.ret(15,14,16,16,'f')
    i.ret(9,19,20,19,'N'); i.ret(5,8,22,8,'h'); i.fixo('f','h')
@icone
def cemiterio(i):   # lápide com cruz e grama
    i.pol([(7,29),(7,9),(11,4),(20,4),(24,9),(24,29)],'S')
    i.ret(15,8,16,20,'T'); i.ret(11,11,20,12,'T'); i.ret(10,23,21,23,'T')
    i.ret(2,27,29,30,'V'); i.px(4,26,'v'); i.px(27,26,'v'); i.px(5,25,'v'); i.px(26,25,'v')
    i.fixo('T','v')
@icone
def exilio(i):   # portal roxo com espiral
    i.elip(1,1,30,30,'P'); i.elip(4,4,27,27,'p'); pts=[]
    for k in range(150):
        a=k*0.13; r=0.6+k*0.085; pts.append((15.5+r*math.cos(a),15.5+r*math.sin(a)))
    i.lin(pts,'c',2); i.px(15,15,'w'); i.px(16,16,'w'); i.fixo('p','c','w')
@icone
def aviso(i):   # triângulo de alerta
    i.pol([(15.5,1),(30,28),(1,28)],'g'); i.pol([(15.5,6),(26,26),(5,26)],'o')
    i.ret(14,11,17,20,'k'); i.ret(14,22,17,24,'k'); i.ret(15,3,16,5,'w'); i.fixo('w')
@icone
def lento(i):   # caracol
    i.pol([(2,26),(4,19),(8,20),(10,26),(29,26),(29,28),(3,29)],'v')
    i.lin([(4,20),(2,13)],'v',2); i.lin([(7,20),(8,13)],'v',2); i.px(2,12,'k'); i.px(8,12,'k')
    i.elip(10,8,28,26,'n'); pts=[]
    for k in range(80):
        a=-k*0.17; r=0.5+k*0.085; pts.append((19+r*math.cos(a),17+r*math.sin(a)))
    i.lin(pts,'N',2); i.ret(13,11,14,13,'w'); i.fixo('w')
@icone
def espinhos(i):   # cacto com espinhos
    i.ret(12,3,19,26,'v'); i.elip(12,1,19,7,'v')
    i.ret(4,10,8,18,'v'); i.ret(4,16,12,20,'v'); i.elip(4,8,8,12,'v')
    i.ret(23,7,27,15,'v'); i.ret(19,13,27,17,'v'); i.elip(23,5,27,9,'v')
    i.ret(15,5,15,24,'V'); i.fixo('V')
    for x,y in [(11,6),(20,9),(11,14),(20,18),(11,22),(3,13),(9,11),(28,10),(22,11),(16,1)]: i.px(x,y,'w')
    i.pol([(8,25),(23,25),(21,31),(10,31)],'t'); i.ret(7,24,24,26,'R'); i.fixo('w')
@icone
def ampulheta(i):   # ampulheta de madeira
    i.ret(4,1,27,4,'n'); i.ret(4,27,27,30,'n'); i.ret(5,5,6,26,'N'); i.ret(25,5,26,26,'N')
    i.pol([(8,5),(23,5),(23,8),(17,15),(17,16),(23,23),(23,26),(8,26),(8,23),(14,16),(14,15),(8,8)],'c')
    i.pol([(10,8),(21,8),(15.5,14)],'y'); i.pol([(9,25),(22,25),(15.5,19)],'y'); i.ret(15,15,16,22,'y')
    i.ret(10,10,10,12,'w'); i.ret(10,22,10,23,'w'); i.fixo('w')

@icone
def caveira(i):   # derrota
    i.elip(4,2,27,23,'w'); i.ret(9,20,22,28,'w'); i.apaga(12,26,12,28); i.apaga(16,26,16,28); i.apaga(20,26,20,28)
    i.elip(8,10,14,17,'f'); i.elip(17,10,23,17,'f'); i.pol([(15.5,18),(17,21),(14,21)],'f'); i.fixo('f')
@icone
def tatica(i):   # cérebro
    i.elip(3,5,17,27,'q'); i.elip(14,5,28,27,'q'); i.elip(6,3,25,14,'q')
    i.lin([(15.5,5),(15.5,26)],'Q',1)
    for pts in ([(6,12),(9,10),(12,12)],[(7,19),(10,17),(13,20)],[(19,10),(22,12),(25,10)],[(18,19),(21,17),(24,20)],[(9,24),(12,23)],[(20,24),(23,23)]):
        i.lin(pts,'Q',1)
    i.ret(7,7,9,8,'w'); i.fixo('Q','w')
@icone
def mao(i):   # mão aberta
    for x,y0 in [(6,8),(11,4),(16,3),(21,6)]: i.ret(x,y0+1,x+3,18,'e'); i.elip(x,y0,x+3,y0+3,'e')
    i.ret(6,15,24,26,'e'); i.elip(6,20,24,30,'e'); i.pol([(23,19),(27,13),(30,15),(25,25)],'e')
    for x in (10,15,20): i.lin([(x,8),(x,16)],'k')
    i.ret(7,10,7,13,'w'); i.ret(12,6,12,9,'w'); i.fixo('w')
@icone
def duvida(i):   # ponto de interrogação
    i.elip(2,2,29,29,'b'); i.lin([(11,11),(12,8),(15,7),(19,8),(20,11),(19,14),(16,16),(16,19)],'w',3)
    i.ret(15,22,17,24,'w'); i.ret(7,6,8,7,'c'); i.fixo('w','c')
@icone
def charme(i):   # coração rosa com brilho
    i.elip(2,5,16,19,'q'); i.elip(15,5,29,19,'q'); i.pol([(3,14),(28,14),(15.5,28)],'q')
    i.ret(6,8,8,10,'w'); i.px(26,3,'y'); i.px(29,6,'y'); i.px(3,26,'y'); i.fixo('w','y')
@icone
def som(i):   # alto-falante
    i.ret(3,11,9,20,'S'); i.pol([(9,11),(17,4),(17,27),(9,20)],'s')
    i.lin([(21,11),(23,15),(21,20)],'c',2); i.lin([(25,7),(28,15),(25,24)],'c',2); i.fixo('c')
@icone
def vibrar(i):   # celular vibrando
    i.ret(10,3,21,28,'T'); i.ret(12,6,19,23,'b'); i.ret(14,25,17,26,'S')
    for x in (4,26): i.ret(x,10,x+1,13,'y'); i.ret(x,17,x+1,20,'y')
    i.ret(13,7,14,9,'c'); i.fixo('S','y','c')
@icone
def grafico(i):   # monitor
    i.ret(2,4,29,22,'T'); i.ret(4,6,27,20,'b'); i.ret(13,23,18,26,'S'); i.ret(8,27,23,29,'S')
    i.pol([(4,20),(11,12),(16,17),(21,10),(27,16),(27,20)],'v'); i.elip(20,7,24,11,'y'); i.fixo('v','y')
@icone
def idioma(i):   # globo
    i.elip(2,2,29,29,'b'); i.pol([(8,7),(14,6),(15,11),(11,15),(12,20),(8,22),(6,15)],'v')
    i.pol([(18,10),(25,11),(27,17),(22,24),(19,17)],'v'); i.ret(8,6,9,7,'c'); i.fixo('c')
@icone
def salvar(i):   # disquete
    i.pol([(3,3),(24,3),(29,8),(29,29),(3,29)],'B'); i.ret(8,3,22,11,'s'); i.ret(17,5,20,9,'T')
    i.ret(7,16,25,29,'w'); i.ret(10,20,22,20,'C'); i.ret(10,24,22,24,'C'); i.fixo('C','T')
@icone
def importar(i):   # caixa recebendo (seta para baixo)
    i.pol([(2,17),(9,17),(12,21),(20,21),(23,17),(30,17),(30,29),(2,29)],'n')
    i.ret(13,2,18,12,'v'); i.pol([(8,12),(24,12),(16,20)],'v')
@icone
def compartilhar(i):   # caixa enviando (seta para cima)
    i.pol([(2,17),(9,17),(12,21),(20,21),(23,17),(30,17),(30,29),(2,29)],'n')
    i.ret(13,10,18,20,'b'); i.pol([(8,10),(24,10),(16,2)],'b')
@icone
def lixeira(i):
    i.ret(4,6,27,9,'S'); i.ret(12,3,19,6,'S'); i.pol([(6,10),(25,10),(23,30),(8,30)],'s')
    for x in (11,15,19): i.ret(x,13,x+1,27,'T')
    i.fixo('T')
@icone
def porta(i):   # sair
    i.ret(5,2,24,30,'N'); i.ret(8,5,21,30,'n'); i.ret(10,8,19,15,'h'); i.ret(10,18,19,26,'h')
    i.elip(17,16,20,19,'g'); i.ret(2,29,27,30,'T'); i.fixo('h','T')

# ---- cidade (v0.7.2): placeholders até chegar a arte do Gemini
@icone
def moeda(i):   # moeda de ouro com patinha
    i.elip(3,3,28,28,'G'); i.elip(5,4,27,26,'g'); i.elip(9,8,23,22,'G'); i.elip(10,9,22,21,'g')
    i.elip(13,14,19,19,'h'); i.elip(11,10,13,13,'h'); i.elip(15,9,17,12,'h'); i.elip(19,10,21,13,'h')
    i.ret(7,7,8,10,'w'); i.fixo('w','h')
@icone
def hotel(i):   # prédio com placa e janelas acesas
    i.ret(5,8,26,30,'q'); i.ret(5,6,26,8,'Q'); i.ret(9,1,22,5,'R'); i.ret(11,2,20,4,'y')
    for y in (11,17):
        for x in (8,14,20): i.ret(x,y,x+3,y+3,'y')
    i.ret(13,23,18,30,'N'); i.px(17,26,'g'); i.ret(3,29,28,30,'T'); i.fixo('y','g','T')
@icone
def fada(i):   # fadinha com asas e varinha
    i.elip(1,6,13,18,'c'); i.elip(18,6,30,18,'c'); i.elip(3,15,13,24,'C'); i.elip(18,15,28,24,'C')
    i.pol([(12,14),(19,14),(21,27),(10,27)],'q'); i.elip(11,5,20,14,'e'); i.ret(11,4,20,6,'g')
    i.px(13,9,'f'); i.px(18,9,'f'); i.lin([(21,16),(27,4)],'n'); i.pol([(27,1),(29,4),(27,7),(25,4)],'y')
    i.px(23,3,'w'); i.px(30,7,'w'); i.fixo('y','w','f')
@icone
def bruxa(i):   # chapéu de bruxa sobre caldeirão
    i.elip(4,17,27,30,'T'); i.ret(3,16,28,19,'S'); i.elip(7,15,24,20,'v'); i.px(12,16,'y'); i.px(19,17,'y')
    i.pol([(9,13),(15,0),(21,4),(17,6),(22,13)],'P'); i.ret(6,12,25,14,'P'); i.ret(9,10,22,11,'p')
    i.fixo('y')
@icone
def peixe(i):   # sardinha
    i.elip(3,10,23,22,'s'); i.pol([(21,16),(30,8),(28,16),(30,24)],'S'); i.ret(5,16,21,17,'b')
    i.elip(6,12,9,15,'w'); i.px(7,13,'f'); i.lin([(11,12),(11,20)],'S'); i.fixo('w','f')
@icone
def banquete(i):   # coxa de frango
    i.elip(3,3,20,20,'t'); i.elip(5,4,17,16,'o'); i.lin([(16,16),(25,25)],'w',3)
    i.elip(23,22,29,27,'w'); i.elip(25,19,30,24,'w'); i.ret(7,6,9,8,'y'); i.fixo('y')
@icone
def cama(i):   # cama com travesseiro e coberta
    i.ret(2,10,5,28,'N'); i.ret(26,16,29,28,'N'); i.ret(5,18,26,23,'w'); i.ret(5,15,12,18,'w')
    i.ret(11,14,26,21,'b'); i.ret(11,14,26,15,'B'); i.ret(2,24,29,25,'n'); i.fixo('w')
@icone
def sofa(i):   # sofá
    i.ret(5,7,26,18,'r'); i.ret(2,13,6,26,'R'); i.ret(25,13,29,26,'R'); i.ret(6,17,25,23,'r')
    i.ret(15,8,16,22,'R'); i.ret(4,26,6,29,'N'); i.ret(25,26,27,29,'N'); i.fixo('R')
@icone
def sapo(i):   # sapinho
    i.elip(3,11,28,29,'v'); i.elip(4,5,13,14,'v'); i.elip(18,5,27,14,'v')
    i.elip(6,7,11,12,'w'); i.elip(20,7,25,12,'w'); i.ret(8,9,9,10,'f'); i.ret(22,9,23,10,'f')
    i.lin([(9,20),(16,23),(22,20)],'V',2); i.elip(7,24,12,29,'V'); i.elip(19,24,24,29,'V'); i.fixo('w','f')

def pode_gravar(caminho):
    if not os.path.exists(caminho): return True
    im=Image.open(caminho)
    return im.size==(16,16) or im.info.get('gerador')==MARCA

if __name__=='__main__':
    import sys
    raiz=os.path.join(os.path.dirname(__file__),'..','img','ui'); os.makedirs(raiz,exist_ok=True)
    feitos=[]; pulados=[]
    for nome,f in ICONES.items():
        i=Ic(); f(i); im=i.fim(); feitos.append((nome,im))
        dest=os.path.join(raiz,nome+'.png')
        if not pode_gravar(dest): pulados.append(nome); continue
        info=PngImagePlugin.PngInfo(); info.add_text('gerador',MARCA)
        im.resize((N*ESCALA,N*ESCALA),Image.NEAREST).save(dest,pnginfo=info,optimize=True)
    E=4; cols=8; rows=(len(feitos)+cols-1)//cols; L=N*E+8
    prev=Image.new('RGBA',(cols*L,rows*L),(40,30,50,255))
    for k,(n,im) in enumerate(feitos):
        prev.alpha_composite(im.resize((N*E,N*E),Image.NEAREST),((k%cols)*L+4,(k//cols)*L+4))
    prev.save(os.path.join(os.path.dirname(__file__),'icones_preview.png'))
    print(len(feitos)-len(pulados),'gravados; mantidos (arte própria):',', '.join(pulados) or '-')
