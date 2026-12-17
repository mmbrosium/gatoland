"""Gera os ícones de interface em pixel art (img/ui/<nome>.png, 16x16).
Cada ícone é desenhado com formas simples; depois o script põe o contorno escuro de 1 px
e a luz/sombra (luz vindo de cima à esquerda), no mesmo estilo das artes das cartas.
Rodar:  python3 ferramentas/icones.py   (gera também ferramentas/icones_preview.png)"""
from PIL import Image, ImageDraw
import math, os

N = 16
PAL = {
 'k':'#1a1206','w':'#fff3d6','m':'#f4f0e8','g':'#e8c884','G':'#b08840','a':'#ffb24a','A':'#c87a1e',
 'r':'#d04848','R':'#8a2a2a','s':'#c8d0da','S':'#7a8696','T':'#4a5464','b':'#6cb6ff','B':'#2a5a9a',
 'p':'#b48aff','P':'#5a3a9a','v':'#5fd27a','V':'#2f8a46','n':'#a0683a','N':'#5a3414','y':'#ffe27a',
 'o':'#ff7a24','e':'#f0b898','c':'#9fe6ff','x':'#8a8a90','X':'#4a4a52','f':'#2a2018','h':'#7a5a20',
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
    def apaga(s,x,y): s.im.putpixel((x,y),(0,0,0,0))
    def fixo(s,k): s.sem_sombra.add(rgb(PAL[k]))   # cor que não ganha luz/sombra (detalhe)
    def fim(s):
        im=s.im; P=im.load(); out=im.copy(); O=out.load()
        cheio=lambda x,y: 0<=x<N and 0<=y<N and P[x,y][3]>0
        # luz/sombra por região de cor: borda de cima/esquerda clareia, de baixo/direita escurece
        for y in range(N):
            for x in range(N):
                if not cheio(x,y): continue
                c=P[x,y][:3]
                if c in s.sem_sombra or c==rgb(PAL['k']): continue
                mesma=lambda xx,yy: cheio(xx,yy) and P[xx,yy][:3]==c
                if not mesma(x-1,y) or not mesma(x,y-1): O[x,y]=tom(c,1.18)+(255,)
                elif not mesma(x+1,y) or not mesma(x,y+1): O[x,y]=tom(c,.78)+(255,)
        # contorno
        k=rgb(PAL['k'])+(255,)
        for y in range(N):
            for x in range(N):
                if cheio(x,y): continue
                if any(cheio(x+dx,y+dy) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))): O[x,y]=k
        return out

ICONES={}
def icone(f): ICONES[f.__name__]=f; return f

@icone
def config(i):
    cx=cy=7.5; pts=[]
    for k in range(32):
        a=k/32*2*math.pi; r=6.3 if (k//2)%2==0 else 4.6
        pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    i.pol(pts,'s'); i.elip(5,5,10,10,'S'); i.elip(6,6,9,9,'f'); i.fixo('f')
@icone
def presente(i):
    i.ret(2,6,13,13,'r'); i.ret(1,4,14,7,'r'); i.ret(7,4,8,13,'g'); i.ret(1,6,14,6,'R'); i.fixo('R')
    i.pol([(7,4),(3,1),(2,3),(5,4)],'g'); i.pol([(8,4),(12,1),(13,3),(10,4)],'g')
@icone
def mapa(i):
    i.pol([(1,3),(5,2),(10,3),(14,2),(14,12),(10,13),(5,12),(1,13)],'w')
    i.ret(5,2,5,12,'g'); i.ret(10,3,10,13,'g'); i.fixo('g')
    for x,y in [(3,10),(4,9),(6,8),(7,7),(8,7)]: i.px(x,y,'G')
    i.fixo('G'); i.px(10,5,'r'); i.px(12,5,'r'); i.px(11,6,'r'); i.px(10,7,'r'); i.px(12,7,'r'); i.fixo('r')
@icone
def voce(i):
    i.pol([(2,15),(3,10),(6,9),(9,9),(12,10),(13,15)],'B'); i.ret(7,10,8,15,'g'); i.fixo('g')
    i.elip(4,2,11,9,'e'); i.pol([(3,5),(5,1),(10,1),(12,5),(10,3),(5,3)],'n')
    i.px(6,6,'k'); i.px(9,6,'k')
@icone
def gato(i):
    i.pol([(2,1),(6,5),(2,7)],'a'); i.pol([(13,1),(9,5),(13,7)],'a')
    i.elip(1,4,14,14,'a'); i.px(3,3,'e'); i.px(12,3,'e'); i.fixo('e')
    i.ret(4,8,5,9,'k'); i.ret(10,8,11,9,'k'); i.px(4,8,'w'); i.px(10,8,'w'); i.fixo('w')
    i.px(7,10,'r'); i.px(8,10,'r'); i.fixo('r'); i.px(7,12,'A'); i.px(8,12,'A'); i.px(6,11,'A'); i.px(9,11,'A'); i.fixo('A')
@icone
def cartas(i):
    i.pol([(1,4),(7,2),(10,12),(4,14)],'B'); i.ret(6,2,13,14,'g'); i.ret(7,3,12,13,'w')
    i.pol([(9,5),(11,8),(9,11),(7,8)],'r')
@icone
def estrela(i):
    pts=[]
    for k in range(10):
        a=-math.pi/2+k*math.pi/5; r=7.4 if k%2==0 else 3.2
        pts.append((7.5+r*math.cos(a),8.2+r*math.sin(a)))
    i.pol(pts,'y'); i.px(7,6,'w'); i.px(8,6,'w'); i.fixo('w')
@icone
def livro(i):
    i.ret(2,2,13,13,'B'); i.ret(4,2,4,13,'P'); i.fixo('P'); i.ret(11,12,13,14,'w'); i.ret(3,13,12,14,'w')
    i.ret(7,5,10,6,'g'); i.fixo('g')
@icone
def loja(i):
    i.ret(2,8,13,14,'n'); i.ret(4,10,11,14,'f'); i.fixo('f'); i.ret(2,7,13,7,'N')
    for k,x in enumerate(range(1,15,2)): i.ret(x,3,x+1,6,'r' if k%2==0 else 'w')
    i.fixo('r'); i.fixo('w'); i.ret(1,2,14,2,'R'); i.fixo('R'); i.elip(6,10,8,12,'y')
@icone
def ferreiro(i):
    i.pol([(1,7),(13,7),(13,9),(10,10),(10,12),(12,14),(3,14),(5,12),(5,10),(1,9)],'S')
    i.lin([(4,1),(10,5)],'n',2); i.ret(2,1,5,3,'s')
@icone
def boticario(i):
    i.ret(6,1,9,2,'n'); i.ret(6,3,9,5,'c'); i.elip(2,5,13,15,'c'); i.elip(3,8,12,14,'v'); i.ret(3,8,12,9,'c')
    i.px(5,10,'w'); i.px(4,11,'w'); i.fixo('w')
@icone
def torre(i):
    i.ret(4,4,11,15,'s'); for_x=[4,6,8,10]
    for x in for_x: i.ret(x,2,x,3,'s')
    i.ret(3,4,12,5,'S'); i.ret(7,7,8,9,'y'); i.ret(6,12,9,15,'N'); i.fixo('y'); i.fixo('N')
    i.lin([(7,0),(7,2)],'N'); i.ret(8,0,10,1,'r'); i.fixo('r')
@icone
def casa(i):
    i.ret(3,7,12,14,'w'); i.pol([(1,8),(7,1),(8,1),(14,8)],'r'); i.ret(6,10,8,14,'N'); i.ret(10,9,11,10,'y')
    i.fixo('N'); i.fixo('y')
@icone
def aldeia(i):
    i.ret(1,8,7,14,'w'); i.pol([(0,9),(4,4),(8,9)],'r'); i.ret(8,6,14,14,'g'); i.pol([(7,7),(11,2),(15,7)],'B')
    i.ret(3,11,4,14,'N'); i.ret(10,9,11,10,'y'); i.fixo('N'); i.fixo('y')
@icone
def castelo(i):
    i.ret(2,6,13,14,'s'); i.ret(1,3,4,9,'s'); i.ret(11,3,14,9,'s')
    for x in (1,3,11,13): i.ret(x,1,x,2,'s')
    for x in (6,9): i.ret(x,4,x,5,'s')
    i.ret(6,10,9,14,'N'); i.px(2,5,'y'); i.px(12,5,'y'); i.fixo('N'); i.fixo('y')
@icone
def ancora(i):
    i.elip(5,0,10,5,'s'); i.elip(7,2,8,3,'f'); i.fixo('f'); i.ret(7,5,8,14,'s'); i.ret(4,6,11,7,'s')
    i.pol([(1,9),(3,9),(7,13),(8,13),(12,9),(14,9),(12,13),(8,15),(7,15),(3,13)],'s')
@icone
def mercado(i):
    i.pol([(1,13),(7,2),(8,2),(14,13)],'P'); i.ret(1,13,14,14,'P'); i.pol([(5,13),(7,8),(8,8),(10,13)],'f'); i.fixo('f')
    i.px(7,4,'y'); i.px(10,9,'y'); i.px(4,10,'y'); i.fixo('y')
@icone
def cadeado(i):
    i.elip(4,1,11,9,'S'); i.elip(6,3,9,8,'f'); i.ret(5,6,10,7,'f'); i.apaga(5,6); i.fixo('f')
    i.ret(2,7,13,14,'g'); i.ret(7,9,8,12,'h'); i.fixo('h')
@icone
def coroa(i):
    i.pol([(1,4),(4,8),(7,2),(8,2),(11,8),(14,4),(13,13),(2,13)],'g'); i.ret(2,11,13,13,'G')
    i.px(7,9,'r'); i.px(8,9,'r'); i.px(4,12,'b'); i.px(11,12,'b'); i.fixo('r'); i.fixo('b')
@icone
def trofeu(i):
    i.pol([(3,1),(12,1),(11,7),(9,9),(6,9),(4,7)],'g'); i.ret(7,9,8,11,'g'); i.ret(4,12,11,14,'G')
    i.lin([(3,2),(1,3),(2,5),(4,6)],'g'); i.lin([(12,2),(14,3),(13,5),(11,6)],'g')
@icone
def fogueira(i):
    i.lin([(1,14),(13,11)],'n',2); i.lin([(2,11),(14,14)],'N',2)
    i.pol([(4,11),(5,6),(7,8),(8,1),(10,6),(11,11)],'o'); i.pol([(6,11),(7,7),(8,9),(9,11)],'y')
@icone
def bau(i):
    i.ret(1,7,14,14,'n'); i.pol([(1,7),(2,3),(13,3),(14,7)],'N'); i.ret(1,7,14,8,'g'); i.ret(7,6,8,10,'g'); i.fixo('g')
@icone
def cemiterio(i):
    i.pol([(3,15),(3,5),(5,2),(10,2),(12,5),(12,15)],'S'); i.ret(7,4,8,11,'T'); i.ret(5,6,10,7,'T'); i.fixo('T')
    i.ret(1,14,14,15,'V'); i.fixo('V')
@icone
def exilio(i):
    i.elip(0,0,15,15,'P'); i.fixo('P'); pts=[]
    for k in range(70):
        a=k*0.24; r=0.4+k*0.088; pts.append((7.5+r*math.cos(a),7.5+r*math.sin(a)))
    i.lin(pts,'c'); i.fixo('c'); i.px(7,7,'w'); i.fixo('w')
@icone
def vida(i):
    i.elip(1,2,8,9,'r'); i.elip(7,2,14,9,'r'); i.pol([(1,7),(14,7),(7.5,14)],'r'); i.px(4,4,'w'); i.fixo('w')
@icone
def espada(i):
    i.lin([(4,11),(13,2)],'s',2); i.px(13,1,'s'); i.px(14,2,'s'); i.lin([(2,9),(6,13)],'g',2); i.lin([(1,14),(3,12)],'n',2)
@icone
def escudo(i):
    i.pol([(2,2),(13,2),(13,8),(7.5,14),(2,8)],'s'); i.pol([(4,4),(11,4),(11,8),(7.5,12),(4,8)],'B')
    i.ret(7,4,8,11,'g'); i.ret(4,6,11,7,'g'); i.fixo('g')
@icone
def vento(i):
    i.lin([(1,5),(9,5)],'c'); i.lin([(9,5),(11,4),(11,2),(9,1),(8,2)],'c')
    i.lin([(3,9),(13,9)],'c'); i.lin([(13,9),(14,10),(14,12),(12,13),(11,12)],'c'); i.lin([(1,12),(7,12)],'c')
@icone
def chapeu(i):
    i.pol([(7,0),(11,10),(4,10)],'P'); i.pol([(7,0),(4,3),(5,6)],'P'); i.ret(1,10,14,13,'P')
    i.ret(4,9,11,10,'g'); i.fixo('g'); i.px(8,5,'y'); i.fixo('y')
@icone
def arco(i):
    i.lin([(4,1),(8,2),(11,5),(12,8),(11,11),(8,14),(4,15)],'n',2); i.lin([(4,1),(4,15)],'w'); i.fixo('w')
    i.lin([(1,8),(13,8)],'s'); i.pol([(13,6),(15,8),(13,10)],'s'); i.px(1,7,'v'); i.px(1,9,'v'); i.fixo('v')
@icone
def mana(i):
    i.pol([(7.5,0),(13,6),(7.5,15),(2,6)],'b'); i.pol([(7.5,0),(7.5,15),(2,6)],'c')
@icone
def foco(i):
    i.elip(1,1,14,14,'r'); i.elip(3,3,12,12,'w'); i.elip(5,5,10,10,'r'); i.elip(7,7,8,8,'w'); i.fixo('w')
@icone
def lua(i):
    i.elip(1,1,14,14,'y'); i.elip(5,0,16,11,'k'); im=i.im; P=im.load()
    for y in range(N):
        for x in range(N):
            if P[x,y][:3]==rgb(PAL['k']): P[x,y]=(0,0,0,0)
    i.px(4,6,'g'); i.px(6,10,'g'); i.fixo('g')
@icone
def tontura(i):
    for k,(x,y) in enumerate([(3,4),(11,3),(7,11)]):
        i.pol([(x,y-2),(x+1,y-1),(x+2,y),(x+1,y+1),(x,y+2),(x-1,y+1),(x-2,y),(x-1,y-1)],'y')
@icone
def veneno(i):
    i.pol([(7.5,1),(12,8),(12,11),(10,14),(5,14),(3,11),(3,8)],'v'); i.px(5,9,'w'); i.px(5,10,'w'); i.fixo('w')
@icone
def furia(i):
    i.pol([(3,14),(2,8),(5,9),(5,4),(8,7),(9,1),(12,6),(13,10),(12,14)],'o'); i.pol([(5,14),(6,10),(8,11),(9,8),(11,12),(10,14)],'y')
@icone
def fraco(i):
    i.lin([(3,12),(8,7)],'s',2); i.lin([(10,5),(13,2)],'s',2); i.lin([(1,10),(5,14)],'g',2); i.px(9,7,'r'); i.px(9,5,'r'); i.fixo('r')
@icone
def medo(i):
    i.elip(2,2,13,13,'c'); i.ret(5,5,6,7,'k'); i.ret(9,5,10,7,'k'); i.elip(6,9,9,12,'k'); i.px(12,1,'b'); i.px(13,2,'b'); i.fixo('b')
@icone
def lento(i):
    i.elip(5,3,13,11,'n'); i.elip(7,5,11,9,'A'); i.elip(8,6,10,8,'n'); i.ret(1,11,13,12,'v'); i.ret(1,8,3,11,'v')
    i.px(1,6,'v'); i.px(3,6,'v'); i.fixo('A')
@icone
def chefe(i): coroa(i)
@icone
def baralho(i):
    i.ret(3,1,12,14,'B'); i.ret(4,2,11,13,'P'); i.fixo('P'); i.pol([(7.5,4),(10,7.5),(7.5,11),(5,7.5)],'g')
@icone
def ok(i):
    i.lin([(2,8),(6,12),(13,3)],'v',3)
@icone
def aviso(i):
    i.pol([(7.5,1),(14,14),(1,14)],'a'); i.ret(7,5,8,9,'k'); i.ret(7,11,8,12,'k')
@icone
def lupa(i):
    i.elip(1,1,10,10,'s'); i.elip(3,3,8,8,'c'); i.lin([(9,9),(14,14)],'n',3)
@icone
def roleta(i):
    i.elip(1,1,14,14,'g')
    for k in range(8):
        a=k*math.pi/4; i.pol([(7.5,7.5),(7.5+6*math.cos(a),7.5+6*math.sin(a)),(7.5+6*math.cos(a+math.pi/4),7.5+6*math.sin(a+math.pi/4))],'r' if k%2 else 'w')
    i.fixo('r'); i.fixo('w'); i.elip(6,6,9,9,'g')
@icone
def historico(i):
    i.ret(3,2,12,13,'w'); i.elip(1,1,4,4,'g'); i.elip(11,11,14,14,'g'); i.fixo('g')
    for y in (5,7,9): i.ret(5,y,10,y,'G')
    i.fixo('G')

@icone
def espinhos(i):
    i.ret(6,2,9,14,'v'); i.ret(2,5,4,9,'v'); i.ret(2,9,6,10,'v'); i.ret(11,4,13,8,'v'); i.ret(9,8,13,9,'v')
    for x,y in [(5,4),(10,6),(5,11),(10,12),(1,7),(14,5)]: i.px(x,y,'w')
    i.fixo('w'); i.ret(4,14,11,15,'n')
@icone
def ampulheta(i):
    i.ret(3,1,12,2,'n'); i.ret(3,13,12,14,'n'); i.pol([(4,3),(11,3),(8,8),(11,12),(4,12),(7,8)],'c')
    i.pol([(5,4),(10,4),(7.5,7)],'y'); i.pol([(5,12),(10,12),(7.5,9)],'y'); i.fixo('y')

if __name__=='__main__':
    raiz=os.path.join(os.path.dirname(__file__),'..','img','ui'); os.makedirs(raiz,exist_ok=True)
    feitos=[]
    for nome,f in ICONES.items():
        i=Ic(); f(i); im=i.fim(); im.save(os.path.join(raiz,nome+'.png')); feitos.append((nome,im))
    E=6; cols=10; rows=(len(feitos)+cols-1)//cols
    prev=Image.new('RGBA',(cols*(N*E+8),rows*(N*E+8)),(19,39,58,255))
    for k,(n,im) in enumerate(feitos):
        prev.alpha_composite(im.resize((N*E,N*E),Image.NEAREST),((k%cols)*(N*E+8)+4,(k//cols)*(N*E+8)+4))
    prev.save(os.path.join(os.path.dirname(__file__),'icones_preview.png'))
    print(len(feitos),'ícones')
