/* =========================================================================
   GATOLAND — cenário procedural em PIXEL ART (v3)
   Desenha numa tela pequena (1 pixel do cenário = P pixels da tela) e amplia
   sem suavizar. Sorteia uma cena nova a cada abertura; tema medieval:
   castelos, vilas, moinhos, capelas, acampamentos, ruínas e tochas.

   Camadas: céu (estático) → estrelas/pássaros → terra do meio (estática) →
   bandeiras/pás/fogo/fumaça/névoa → terra da frente (estática) → andarilhos →
   clarões. Só o que mexe é redesenhado, a ~12 quadros por segundo.
   window.__clima alimenta as partículas ('neve' | 'folhas' | 'petalas').
   window.__pixel informa o tamanho do pixel (as partículas usam a mesma grade).
   ========================================================================= */
(function(){
  const host = document.querySelector('.cenario-svg');
  if(!host) return;

  // RNG com semente: ao redimensionar, a cena é redesenhada IGUAL
  const SEED = (Math.random()*2**32)>>>0;
  let _s = SEED;
  const rnd = ()=>{ _s=(_s+0x6D2B79F5)>>>0; let t=_s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
  const R  = (a,b)=>a+rnd()*(b-a);
  const RI = (a,b)=>Math.floor(R(a,b+1));
  const pick = a=>a[Math.floor(rnd()*a.length)];
  const chance = p=>rnd()<p;
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toque  = matchMedia('(pointer: coarse)').matches;

  /* ---- cores ---- */
  const hex = h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const rgb = (c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
  const mix = (a,b,t)=>[a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
  const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];

  /* ---- biomas (é só ir somando linhas) ---- */
  const BIOMAS = {
    cerejal:          { horizonte:.64, serra:'suave', pico:.12, arvore:'cereja',  dens:14, neve:false, clima:'petalas', tint:'#3a2340' },
    floresta_densa:   { horizonte:.62, serra:'suave', pico:.12, arvore:'pinheiro',dens:26, neve:false, clima:'folhas',  tint:'#102a20' },
    taiga_nevada:     { horizonte:.62, serra:'suave', pico:.16, arvore:'pinheiro',dens:22, neve:true,  clima:'neve',    tint:'#1c2f44' },
    bosque:           { horizonte:.66, serra:'suave', pico:.10, arvore:'carvalho',dens:14, neve:false, clima:'folhas',  tint:'#14302a' },
    montanhas:        { horizonte:.60, serra:'picos', pico:.32, arvore:'pinheiro',dens:9,  neve:true,  clima:'neve',    tint:'#1a2b40' },
    picos_gelados:    { horizonte:.58, serra:'picos', pico:.40, arvore:'nenhuma', dens:0,  neve:true,  clima:'neve',    tint:'#213a54' },
    planicie_gelada:  { horizonte:.72, serra:'plana', pico:.05, arvore:'pinheiro',dens:4,  neve:true,  clima:'neve',    tint:'#1b3450' },
    litoral:          { horizonte:.70, serra:'plana', pico:.04, arvore:'nenhuma', dens:0,  neve:true,  clima:'neve',    tint:'#17364a', agua:true },
    savana:           { horizonte:.70, serra:'suave', pico:.07, arvore:'acacia',  dens:6,  neve:false, clima:'folhas',  tint:'#2b2a1a' },
    vale:             { horizonte:.66, serra:'vale',  pico:.24, arvore:'pinheiro',dens:12, neve:false, clima:'folhas',  tint:'#16283a' },
  };
  const ESTRUTURAS=['castelo','castelo','vila','vila','moinho','acampamento','ruinas','capela','torre'];

  /* ---- desenho em pixels inteiros (nada de borda borrada) ---- */
  function px(g,x,y,w,h,c){ g.fillStyle=c; g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))); }
  function disco(g,cx,cy,r,c){
    g.fillStyle=c; cx=Math.round(cx); cy=Math.round(cy);
    for(let dy=-r;dy<=r;dy++){ const m=Math.floor(Math.sqrt(r*r-dy*dy)+.35); g.fillRect(cx-m,cy+dy,m*2+1,1); }
  }
  function triangulo(g,cx,yb,larg,alt,c){ // isósceles, ponta pra cima
    g.fillStyle=c; cx=Math.round(cx);
    for(let i=0;i<alt;i++){ const m=Math.round((i+1)/alt*larg/2); g.fillRect(cx-m,Math.round(yb-alt+i),m*2+1,1); }
  }
  function ameias(g,x,y,larg,u,c){ // dentes de castelo
    for(let i=0;i<larg;i+=u*2) px(g,x+i,y-u,Math.min(u,larg-i),u,c);
  }
  function sprite(g,linhas,x,y,esc,c,espelha){
    g.fillStyle=c; const w=linhas[0].length;
    linhas.forEach((l,j)=>{ for(let i=0;i<w;i++) if(l[i]==='#'){ const xx=espelha?w-1-i:i; g.fillRect(Math.round(x+xx*esc),Math.round(y+j*esc),esc,esc); } });
  }
  function camada(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }

  /* ---- relevo: um valor por coluna, então sempre cobre a largura toda ---- */
  function ruido(w,passo){
    const n=Math.ceil(w/passo)+2, k=Array.from({length:n},()=>rnd()), out=new Float32Array(w);
    for(let x=0;x<w;x++){ const t=x/passo, i=Math.floor(t), f=t-i, s=(1-Math.cos(f*Math.PI))/2; out[x]=k[i]*(1-s)+k[i+1]*s; }
    return out;
  }
  function perfil(w,base,amp,tipo){
    const a=ruido(w,Math.max(10,w/R(2.5,5))), b=ruido(w,Math.max(4,w/R(14,24)));
    const ys=new Int16Array(w);
    for(let x=0;x<w;x++){
      let v;
      if(tipo==='picos'){ v=1-Math.abs(a[x]*2-1); v=v*v*.82+b[x]*.18; }
      else if(tipo==='plana') v=a[x]*.25+b[x]*.1;
      else if(tipo==='vale')  v=(Math.cos(x/w*Math.PI*2)*.5+.5)*.65+a[x]*.25+b[x]*.1;
      else v=a[x]*.8+b[x]*.2;
      ys[x]=Math.round(base-v*amp);
    }
    return ys;
  }
  function pintaPerfil(g,ys,h,cor,borda,neveAte){
    for(let x=0;x<ys.length;x++){
      px(g,x,ys[x],1,h-ys[x],cor);
      if(borda) px(g,x,ys[x],1,1,borda);
      if(neveAte!=null && ys[x]<neveAte){ // neve só no cume, afinando conforme desce
        const prof=Math.max(1,Math.round((neveAte-ys[x])*.45)+((x*7)%3)-1);
        px(g,x,ys[x],1,prof,'#b9cde3'); px(g,x,ys[x],1,Math.max(1,prof>>1),'#dbe7f5');
      }
    }
  }

  /* ---- árvores ---- */
  function pinheiro(g,x,yb,h,cor,claro,neve){
    const tw=Math.max(1,Math.round(h/12));
    px(g,x-(tw>>1),yb-Math.round(h*.18),tw,Math.round(h*.18),cor);
    const larg=h*.62;
    for(let i=0;i<3;i++){
      const th=Math.round(h*.42), yy=Math.round(yb-h*.14-i*h*.25), ww=larg*(1-i*.24);
      triangulo(g,x,yy,ww,th,cor);
      px(g,x-Math.round(ww/2)+1,yy-1,1,1,claro);              // luz da lua na ponta do galho
      if(neve){ const r=Math.round(th*.3), m=Math.floor(r/th*ww/2); px(g,x-m,yy-th+r,m*2+1,1,'#dbe7f5'); triangulo(g,x,yy-th+r,m*2,r,'#c9d9ec'); }
    }
  }
  function carvalho(g,x,yb,h,cor,claro){
    const tw=Math.max(2,Math.round(h/9));
    px(g,x-(tw>>1),yb-Math.round(h*.45),tw,Math.round(h*.45),cor);
    const r=Math.max(3,Math.round(h*.3)), cy=yb-Math.round(h*.62);
    disco(g,x,cy,r,cor); disco(g,x-Math.round(r*.7),cy+Math.round(r*.35),Math.round(r*.7),cor); disco(g,x+Math.round(r*.7),cy+Math.round(r*.3),Math.round(r*.75),cor);
    for(let i=0;i<5;i++) px(g,x-r+RI(0,r),cy-r+RI(1,r),1,1,claro);
  }
  function cerejeira(g,x,yb,h,cor){
    const tw=Math.max(1,Math.round(h/12));
    px(g,x-(tw>>1),yb-Math.round(h*.5),tw,Math.round(h*.5),cor);
    px(g,x-Math.round(h*.12),yb-Math.round(h*.55),Math.round(h*.12),1,cor);
    const r=Math.max(3,Math.round(h*.2)), cx=x-Math.round(h*.04), cy=yb-Math.round(h*.68);
    const rosa=['#46294c','#5a3460','#8a5a8c'];
    for(let i=0;i<4;i++) disco(g,cx+RI(-r,r),cy+RI(-r>>1,r>>1),Math.max(2,Math.round(r*R(.55,.85))),rosa[i%2]);
    for(let i=0;i<8;i++) px(g,cx+RI(-r,r),cy+RI(-r,r>>1),1,1,rosa[2]);
  }
  function acacia(g,x,yb,h,cor){
    const tw=Math.max(1,Math.round(h/14));
    px(g,x-(tw>>1),yb-Math.round(h*.6),tw,Math.round(h*.6),cor);
    const rx=Math.round(h*.5), ry=Math.max(2,Math.round(h*.13)), cy=yb-Math.round(h*.68);
    for(let dy=-ry;dy<=ry;dy++){ const m=Math.round(rx*Math.sqrt(1-(dy/ry)**2)); px(g,x-m,cy+dy,m*2+1,1,cor); }
  }
  function arvores(g,w,ys,tipo,cor,claro,dens,hmin,hmax,neve,fator){
    if(tipo==='nenhuma'||!dens) return;
    const n=Math.round(dens*fator), passo=w/n;
    for(let x=passo*R(.1,.6);x<w;x+=passo*R(.5,1.4)){
      const xi=Math.round(x), h=Math.round(R(hmin,hmax)), yb=ys[Math.min(w-1,Math.max(0,xi))]+RI(1,3);
      if(tipo==='cereja') cerejeira(g,xi,yb,h,cor);
      else if(tipo==='acacia') acacia(g,xi,yb,h,cor);
      else if(tipo==='carvalho') (chance(.75)?carvalho:pinheiro)(g,xi,yb,h,cor,claro,neve);
      else pinheiro(g,xi,yb,h,cor,claro,neve);
    }
  }

  /* ---- construções medievais (desenham na camada e devolvem o que é animado) ---- */
  function janela(g,x,y,u,luzes,dist){ px(g,x,y,Math.max(1,u>>1),u,'#ffb24a'); if(chance(.5)) luzes.push({x,y,r:Math.round(10*u*dist)}); }
  function construir(tipo,g,x,ys,U,cor,claro,cena){
    const yb=ys[Math.min(ys.length-1,Math.max(0,Math.round(x)))]+1, u=Math.max(1,Math.round(U));
    const luzes=cena.luzes, din=cena.din;
    if(tipo==='castelo'){
      const W=Math.round(40*U), hw=Math.round(16*U), tw=Math.round(8*U), th=Math.round(30*U), kw=Math.round(14*U), kh=Math.round(38*U);
      px(g,x,yb-hw,W,hw+2,cor); ameias(g,x,yb-hw,W,u,cor);
      for(const tx of [x-tw/2, x+W-tw/2]){ px(g,tx,yb-th,tw,th+2,cor); ameias(g,tx,yb-th,tw,u,cor); px(g,tx,yb-th,1,th,claro); janela(g,tx+tw/2-u/4,yb-th+4*u,u,luzes,1); }
      const kx=x+W/2-kw/2; px(g,kx,yb-kh,kw,kh+2,cor); px(g,kx,yb-kh,1,kh,claro);
      if(chance(.5)) triangulo(g,kx+kw/2,yb-kh,kw+2*u,Math.round(10*U),cor); else ameias(g,kx,yb-kh,kw,u,cor);
      janela(g,kx+kw/2-u/4,yb-kh+8*u,u,luzes,1.2); janela(g,kx+3*u,yb-kh+16*u,u,luzes,1);
      // portão
      const gw=Math.round(6*U); px(g,x+W/2-gw/2,yb-Math.round(7*U),gw,Math.round(7*U)+2,'#05080d'); disco(g,x+W/2,yb-Math.round(7*U),Math.round(gw/2),'#05080d');
      const topo=yb-kh-(chance(.5)?Math.round(10*U):u);
      px(g,kx+kw/2,topo-Math.round(8*U),1,Math.round(8*U),cor);
      din.push({t:'bandeira',x:kx+kw/2+1,y:topo-Math.round(8*U),u,cor:pick(['#a8323a','#2f5fa8','#c99a2e'])});
    }
    else if(tipo==='vila'){
      let xx=x; const n=RI(3,5);
      for(let i=0;i<n;i++){
        const hw=Math.round(R(10,14)*U), hh=Math.round(R(7,10)*U), yy=ys[Math.min(ys.length-1,Math.max(0,Math.round(xx+hw/2)))]+1;
        px(g,xx,yy-hh,hw,hh+2,cor); px(g,xx,yy-hh,1,hh,claro);
        triangulo(g,xx+hw/2,yy-hh,hw+2*u,Math.round(hw*.55),mixC(cor,'#000000',.35));
        if(chance(.8)) janela(g,xx+Math.round(hw*.25),yy-Math.round(hh*.6),u,luzes,.9);
        if(chance(.6)){ const cx=xx+Math.round(hw*.7); px(g,cx,yy-hh-Math.round(hw*.45),u,Math.round(hw*.3),cor); din.push({t:'fumaca',x:cx,y:yy-hh-Math.round(hw*.45),u}); }
        xx+=hw+Math.round(R(2,6)*U);
      }
    }
    else if(tipo==='moinho'){
      const hh=Math.round(24*U), b=Math.round(11*U), t=Math.round(6*U);
      for(let i=0;i<hh;i++){ const wl=Math.round(b-(b-t)*i/hh); px(g,x-wl/2,yb-i,wl,1,cor); }
      px(g,x-b/2,yb-hh,1,hh,claro);
      triangulo(g,x,yb-hh,t+2*u,Math.round(5*U),cor);
      janela(g,x-u/4,yb-Math.round(hh*.5),u,luzes,1);
      din.push({t:'pas',x,y:yb-hh-u,L:Math.round(16*U),cor,u});
    }
    else if(tipo==='acampamento'){
      for(let i=0;i<RI(2,3);i++){ const tx=x+i*Math.round(16*U); triangulo(g,tx,yb,Math.round(14*U),Math.round(10*U),i%2?mixC(cor,'#7a2a2a',.25):cor); px(g,tx,yb-Math.round(4*U),u,Math.round(4*U),'#05080d'); }
      const fx=x+RI(2,3)*Math.round(16*U)-Math.round(4*U);
      px(g,fx-2*u,yb-u+1,5*u,u,'#3a2414');
      din.push({t:'fogo',x:fx,y:yb-u,u:u+1}); luzes.push({x:fx,y:yb-3*u,r:Math.round(18*U),fogo:true});
    }
    else if(tipo==='ruinas'){
      const cols=RI(3,5);
      for(let i=0;i<cols;i++){ const cx=x+i*Math.round(9*U), ch=Math.round(R(8,26)*U); px(g,cx,yb-ch,Math.round(4*U),ch+2,cor); px(g,cx,yb-ch,1,ch,claro); if(chance(.4)) px(g,cx+Math.round(4*U),yb-ch+u,u,u,cor); }
      px(g,x,yb-Math.round(4*U),cols*Math.round(9*U),Math.round(4*U)+2,cor);
    }
    else if(tipo==='capela'){
      const nw=Math.round(20*U), nh=Math.round(12*U), tw=Math.round(7*U), th=Math.round(26*U);
      px(g,x,yb-nh,nw,nh+2,cor); triangulo(g,x+nw/2,yb-nh,nw+2*u,Math.round(8*U),mixC(cor,'#000000',.3));
      px(g,x-tw,yb-th,tw,th+2,cor); px(g,x-tw,yb-th,1,th,claro); triangulo(g,x-tw/2,yb-th,tw+u,Math.round(12*U),cor);
      disco(g,x+nw/2,yb-Math.round(nh*.55),Math.max(1,Math.round(2*U)),'#ffb24a'); luzes.push({x:x+nw/2,y:yb-nh*.55,r:Math.round(12*U)});
      janela(g,x-tw/2-u/4,yb-th+Math.round(6*U),u,luzes,.8);
    }
    else if(tipo==='torre'){
      const tw=Math.round(9*U), th=Math.round(36*U);
      px(g,x,yb-th,tw,th+2,cor); px(g,x,yb-th,1,th,claro); px(g,x-u,yb-th-u,tw+2*u,2*u,cor); ameias(g,x-u,yb-th-u,tw+2*u,u,cor);
      janela(g,x+tw/2-u/4,yb-Math.round(th*.55),u,luzes,1);
      din.push({t:'fogo',x:x+tw/2,y:yb-th-2*u,u}); luzes.push({x:x+tw/2,y:yb-th-3*u,r:Math.round(16*U),fogo:true});
    }
  }
  const mixC=(a,b,t)=>rgb(mix(hex(a),hex(b),t));
  function tocha(g,x,ys,U,cor,cena){
    const yb=ys[Math.round(x)]+1, h=Math.round(12*U), u=Math.max(1,Math.round(U));
    px(g,x,yb-h,u,h+1,cor);
    cena.din.push({t:'fogo',x:x+u/2,y:yb-h,u}); cena.luzes.push({x:x,y:yb-h-2*u,r:Math.round(13*U),fogo:true});
  }

  /* ---- sprites dos andarilhos (2 quadros cada, virados pra direita) ---- */
  const SPR={
    gato:[["#......#.#","#......###",".########.","..######..","..#.#..#.#"],
          ["#......#.#","#......###",".########.","..######..","...#.#.#.."]],
    gente:[[".##..",".##..","####.","####.","####.",".##..",".#.#.",".#.#."],
           [".##..",".##..","####.","####.","####.",".##..","#..#.","#...#"]],
    cavaleiro:[["....##......","....##......","...####..##.","#..#####.###",".#########..",".#########..",".#.#...#.#..",".#.#...#.#.."],
               ["....##......","....##......","...####..##.","#..#####.###",".#########..",".#########..","#...#.#...#.","#...#.#...#."]],
  };
  SPR.cervo=[["........#.#.",".........#..","........##..","........####",".########...","#########...",".#.#...#.#..",".#.#...#.#.."],
             ["........#.#.",".........#..","........##..","........####",".########...","#########...","..#.#.#..#..",".#...#...#.."]];
  SPR.coelho=[["....#.#","....###",".#####.","######.",".#...#."],
              ["....#.#","....###",".#####.","######.","#.....#"]];
  const PASSARO=[["#...#",".#.#.","..#.."],[".....","##.##","..#.."]];
  const MORCEGO=[["#.....#","##.#.##",".#####.","...#..."],[".......","..#.#..","#######","#.....#"]];
  const PESCADOR=["..##..","..##..",".###..","#####.",".###..",".####.",".#..##"];
  const CACADOR=["..##..","..##..",".####.",".#####",".###..",".####.","##.##."];

  /* ---- monta a cena (camadas estáticas + lista do que é animado) ---- */
  let cena=null, ultimaLarg=0, altGerada=0;
  const cv=document.createElement('canvas'); cv.className='cenario-pixel';
  host.innerHTML=''; host.appendChild(cv);
  const ctx=cv.getContext('2d');

  function gerar(){
    _s=SEED;
    const W=innerWidth, H=Math.max(innerHeight, toque ? (screen.height||0) : 0);
    ultimaLarg=W; altGerada=H;
    const P=Math.max(2,Math.round(Math.min(W,H)/260));
    const w=Math.ceil(W/P), h=Math.ceil(H/P);
    cv.width=w; cv.height=h; cv.style.width=(w*P)+'px'; cv.style.height=(h*P)+'px';
    window.__pixel=P;

    const B=BIOMAS[pick(Object.keys(BIOMAS))];
    const tint=hex(B.tint);
    const C=['#243a55','#1a2e46','#132336','#0b1826','#060d17'].map(c=>rgb(mix(hex(c),tint,.3)));
    const CL=['#3a587a','#2e4a68','#253f58','#1b3148'].map(c=>rgb(mix(hex(c),tint,.25))); // bordas iluminadas
    const U=Math.min(w,h)/160;                                  // unidade de tamanho dos objetos
    const fator=Math.max(1,(w/h)/.55);                          // tela larga = mais árvores
    const horizY=Math.round(h*B.horizonte), amp=Math.round(Math.min(h,w*1.3)*B.pico), chaoY=horizY+Math.round(h*.05);
    const quente=chance(.55);
    const c={w,h,P,B,quente,luzes:[],din:[],estrelas:[],passaros:[],andarilhos:[],agua:null};

    /* céu com degradê pontilhado (dithering) */
    const ceu=camada(w,h), g0=ceu.getContext('2d');
    const topo=[3,6,10], meio=mix([10,19,32],tint,.4), base=mix([40,60,84],tint,.4);
    const img=g0.createImageData(w,h), d=img.data, N=7;
    for(let y=0;y<h;y++){
      const t=Math.min(1,y/horizY)*(N-1), i=Math.floor(t), f=t-i;
      const cor=k=>{ const tt=k/(N-1); return tt<.6?mix(topo,meio,tt/.6):mix(meio,base,(tt-.6)/.4); };
      const c0=cor(i), c1=cor(Math.min(N-1,i+1));
      for(let x=0;x<w;x++){ const cc=(BAYER[y&3][x&3]/16)<f?c1:c0; const o=(y*w+x)*4; d[o]=cc[0]; d[o+1]=cc[1]; d[o+2]=cc[2]; d[o+3]=255; }
    }
    g0.putImageData(img,0,0);
    // lua com halo em faixas
    const lr=Math.max(4,Math.round(R(5,9)*U)), lx=Math.round(R(w*.1,w*.9)), ly=Math.round(R(h*.08,h*.3));
    const lm=Math.round(lr*2.7)+1, lc=camada(lm*2+1,lm*2+1), gl=lc.getContext('2d');
    [[2.6,.04],[2,.06],[1.5,.09]].forEach(([k,a])=>disco(gl,lm,lm,Math.round(lr*k),`rgba(188,214,240,${quente?a*.6:a})`));
    disco(gl,lm,lm,lr,'#eef4fd');
    disco(gl,lm+Math.round(lr*.35),lm-Math.round(lr*.3),Math.max(1,Math.round(lr*.18)),'#d3dfee');
    disco(gl,lm-Math.round(lr*.3),lm+Math.round(lr*.3),Math.max(1,Math.round(lr*.24)),'#d9e4f2');
    px(gl,lm-Math.round(lr*.5),lm-Math.round(lr*.2),1,1,'#d3dfee');
    c.lua={x:lx,y:ly,x0:lx,y0:ly,r:lr,m:lm,spr:lc,vel:w/300};   // atravessa o céu em ~5 min
    c.ceu=ceu;
    for(let i=0;i<Math.round(R(30,50)*fator);i++) c.estrelas.push({x:RI(0,w-1),y:RI(0,Math.round(horizY*.75)),f:R(0,6.3),v:R(.8,2.6),b:chance(.2)});
    { const n=RI(3,6), dir=chance(.5)?1:-1, y0=R(h*.12,h*.35), off=R(0,w);
      for(let i=0;i<n;i++) c.passaros.push({y:y0+R(-10,10)*U,dir,vel:R(7,10)*U,off:off+R(-14,14)*U,fase:R(0,2)}); }
    c.morcegos=[]; if(chance(.55)) for(let i=0;i<RI(2,3);i++) c.morcegos.push({cx:R(.1,.9)*w,cy:R(.35,.55)*h,rx:R(10,30)*U,ry:R(4,10)*U,v:R(.4,.9),f:R(0,6.3)});
    c.cadente=null; c.proxCadente=R(3,9);

    /* terra do meio: serras, morro, construções, árvores */
    const meioC=camada(w,h), g1=meioC.getContext('2d');
    if(B.serra!=='plana'){
      pintaPerfil(g1,perfil(w,horizY-amp*.45,amp,B.serra),h,C[0],CL[0],B.neve&&B.serra==='picos'?horizY-amp*.95:null);
      pintaPerfil(g1,perfil(w,horizY-amp*.2,amp*.75,B.serra),h,C[1],CL[1],B.neve&&B.serra==='picos'?horizY-amp*.8:null);
    }
    if(B.agua){
      px(g1,0,horizY,w,h-horizY,'#0b2133');
      for(let i=0;i<RI(10,18)*fator;i++) px(g1,RI(0,w),RI(horizY+2,h),RI(3,9),1,'#12324a');
      c.agua={y:horizY};
    }
    const ysM=perfil(w,horizY,amp*.4,B.serra==='plana'?'plana':'suave');
    if(!B.agua) pintaPerfil(g1,ysM,h,C[2],CL[2]);
    else{ // ilhota com a construção
      for(let x=0;x<w;x++) ysM[x]=Math.max(ysM[x],horizY-2);
    }
    arvores(g1,w,ysM,B.arvore,C[2],CL[2],B.dens,14*U,26*U,B.neve,fator);
    // 1 construção (2 em tela larga), em regiões diferentes
    const qtd=fator>2?2:1;
    for(let i=0;i<qtd;i++){
      const x=Math.round(R(w*(.08+i*.5/qtd), w*(.5/qtd+i*.5/qtd+.15)));
      if(B.agua){ // ilha
        const iw=Math.round(60*U); for(let xx=Math.max(0,x-8);xx<Math.min(w,x+iw);xx++) ysM[xx]=horizY-2-Math.round(Math.sin((xx-x+8)/(iw+8)*Math.PI)*4*U);
        for(let xx=Math.max(0,x-8);xx<Math.min(w,x+iw);xx++) px(g1,xx,ysM[xx],1,horizY+2-ysM[xx],C[2]);
      }
      construir(pick(ESTRUTURAS),g1,x,ysM,U,C[2],CL[2],c);
    }
    if(chance(.45)) tocha(g1,Math.round(R(w*.6,w*.95)),ysM,U,C[2],c);
    c.horizY=horizY; c.meio=meioC;

    /* terra da frente */
    const frenteC=camada(w,h), g2=frenteC.getContext('2d');
    const ysF=perfil(w,chaoY,amp*.25+4*U,'suave');
    pintaPerfil(g2,ysF,h,C[3],CL[3]);
    arvores(g2,w,ysF,B.arvore,C[3],CL[3],Math.round(B.dens*.55),26*U,48*U,B.neve,fator);
    const chaoSolido=chaoY+Math.round(h*.04);
    for(let y=chaoSolido;y<h;y++){ const t=(y-chaoSolido)/(h-chaoSolido); for(let x=0;x<w;x+=1){ if((BAYER[y&3][x&3]/16)<t) px(g2,x,y,1,1,C[4]); else px(g2,x,y,1,1,C[3]); } }
    for(let i=0;i<Math.round(RI(4,8)*fator);i++){ // pedras / montes de neve
      const x=RI(0,w), y=RI(chaoSolido-4,chaoSolido+Math.round(h*.06)), rw=RI(3,9)*Math.max(1,Math.round(U));
      px(g2,x,y,rw,Math.max(1,rw>>2),B.neve?'rgba(223,234,247,.35)':CL[3]);
    }
    c.frente=frenteC; c.chaoY=chaoSolido;
    // luz cuja fonte (janela, tocha) ficou atrás das árvores da frente não brilha: era o clarão "solto" no meio do nada
    const tapa=(x,y)=>{ x=Math.round(x); y=Math.round(y); return x<0||y<0||x>=w||y>=h||g2.getImageData(x,y,1,1).data[3]>0; };
    c.luzes=c.luzes.filter(l=>!tapa(l.x,l.y) && !tapa(l.x,l.y+(l.fogo?2*U:1)));
    c.ysF=ysF;
    const esc=Math.max(1,Math.round(U*1.6));   // gente e bichos um pouco maiores que o resto, pra dar pra ver
    // andarilhos e bichos andando pelo morro da frente
    const n=RI(2,3)+(fator>2?1:0);
    for(let i=0;i<n;i++){ const tipo=pick(['gato','gato','gente','gente','cavaleiro','cervo','coelho']);
      const vel={cavaleiro:12,cervo:5,coelho:6}[tipo]||R(3,6);
      c.andarilhos.push({tipo,dir:chance(.5)?1:-1,vel:vel*U*R(.8,1.2),off:R(0,w),esc,fase:R(0,9)}); }
    // gente fazendo coisas: pescar e caçar (em pontos fixos do morro)
    c.ativ=[]; const usados=[];
    const lugar=()=>{ for(let k=0;k<20;k++){ const x=Math.round(R(w*.08,w*.82)); if(usados.every(u=>Math.abs(u-x)>w*.25)){ usados.push(x); return x; } } return null; };
    const fazeres=chance(.5)?['pescador','cacador']:['cacador','pescador']; if(fator>2) fazeres.push('pescador');
    for(const t of fazeres.slice(0,fator>1.4?3:2)){
      const x=lugar(); if(x==null) continue;
      const y=ysF[Math.min(w-1,x)];
      if(t==='pescador'){ // laguinho cavado no morro
        const lw=Math.round(17*esc), ly=y+Math.round(2*esc), lh=Math.max(3,Math.round(2.5*esc)), lx0=x+Math.round(7*esc);
        for(let k=0;k<lh;k++){ const enc=Math.round(Math.sin((k+1)/(lh+1)*Math.PI)*lw/2); px(g2,lx0+lw/2-enc,ly+k,enc*2,1,'#0b2133'); }
        px(g2,lx0+lw*.2,ly,lw*.6,1,'#173a55');
        c.ativ.push({t,x,y,esc,lago:{x:lx0,y:ly,w:lw,h:lh},peixe:R(4,10)});
      } else c.ativ.push({t,x,y,esc,tiro:R(2,5)});
    }
    // vaga-lumes (ou brilhinhos na neve) perto do chão
    c.vaga=[]; for(let i=0;i<Math.round(R(10,18)*fator);i++){ const x=R(0,w); c.vaga.push({x,y:ysF[Math.min(w-1,x|0)]-R(-4,22)*U,f:R(0,6.3),v:R(.6,1.6),ax:R(3,10)*U,neve:B.neve}); }

    window.__clima=B.clima;
    window.dispatchEvent(new Event('clima-mudou'));
    cena=c;
  }

  /* ---- quadro animado ---- */
  const FOGO=['#ffe27a','#ffb13a','#ff7a24','#e0481c'];
  function quadro(seg){
    const c=cena, g=ctx, {w,h}=c;
    g.clearRect(0,0,w,h);
    g.drawImage(c.ceu,0,0);
    // lua: anda devagar pelo céu, num arco
    const L=c.lua, vao=w+L.m*2;
    L.x=((L.x0+seg*L.vel+L.m)%vao+vao)%vao-L.m; L.y=L.y0-Math.sin(Math.min(1,Math.max(0,L.x/w))*Math.PI)*h*.03;
    g.globalAlpha=.92+.08*Math.sin(seg*.8); g.drawImage(L.spr,Math.round(L.x-L.m),Math.round(L.y-L.m)); g.globalAlpha=1;
    for(const e of c.estrelas){
      const a=.15+.8*Math.pow(Math.sin(seg*e.v+e.f)*.5+.5,1.6);
      px(g,e.x,e.y,1,1,`rgba(223,232,245,${a.toFixed(2)})`);
      if(e.b && a>.7){ px(g,e.x-1,e.y,3,1,'rgba(223,232,245,.35)'); px(g,e.x,e.y-1,1,3,'rgba(223,232,245,.35)'); }
    }
    // estrela cadente de vez em quando
    if(!c.cadente && seg>c.proxCadente){ const dir=Math.random()<.5?1:-1; c.cadente={t0:seg,x:Math.random()*w,y:Math.random()*c.horizY*.4,vx:dir*w*.55,vy:w*.18}; }
    if(c.cadente){ const k=c.cadente, t=seg-k.t0;
      if(t>.9){ c.cadente=null; c.proxCadente=seg+6+Math.random()*12; }
      else for(let i=0;i<10;i++){ const tt=Math.max(0,t-i*.018); px(g,k.x+k.vx*tt,k.y+k.vy*tt,1,1,`rgba(240,246,255,${((1-i/10)*(1-t/.9)).toFixed(2)})`); } }
    for(const p of c.passaros){
      const span=w+40, x=((p.off+seg*p.vel)%span+span)%span-20, xx=p.dir>0?x:w-x;
      sprite(g,PASSARO[Math.floor(seg*4+p.fase)%2],xx,p.y+Math.sin(seg+p.fase)*2,1,'#070b12',p.dir<0);
    }
    for(const m of c.morcegos){ const a=seg*m.v+m.f;
      sprite(g,MORCEGO[Math.floor(seg*7+m.f)%2],m.cx+Math.sin(a)*m.rx,m.cy+Math.sin(a*2.3)*m.ry,1,'#05080f'); }
    g.drawImage(c.meio,0,0);
    if(c.agua){ const l=c.lua; for(let i=0;i<6;i++){ const y=c.agua.y+3+i*Math.max(2,Math.round(h*.012)); const ww=Math.round(l.r*(1.4-i*.15)*(0.8+0.2*Math.sin(seg*2+i))); px(g,l.x-ww/2+Math.round(Math.sin(seg*1.5+i)*2),y,ww,1,'rgba(188,214,240,.22)'); } }
    for(const d of c.din){
      if(d.t==='fogo'){
        for(let i=-1;i<=1;i++){ const hh=2+((Math.random()*2.4)|0)-Math.abs(i); for(let k=0;k<hh;k++) px(g,d.x+i*d.u-d.u/2,d.y-k*d.u-d.u,d.u,d.u,FOGO[Math.min(3,k+(Math.random()<.3?1:0))]); }
      }else if(d.t==='fumaca'){
        for(let k=0;k<5;k++){ const a=((seg*.18+k/5)%1); px(g,d.x+Math.sin(a*6+k)*2*d.u*a,d.y-a*14*d.u-d.u,d.u+(a>.5?1:0),d.u+(a>.5?1:0),`rgba(150,160,175,${(.35*(1-a)).toFixed(2)})`); }
      }else if(d.t==='bandeira'){
        const fw=6*d.u, fh=3*d.u;
        for(let i=0;i<fw;i++){ const off=Math.round(Math.sin(seg*5-i*.8)*d.u*.6); px(g,d.x+i,d.y+off,1,fh-(i>fw-3?1:0),d.cor); }
      }else if(d.t==='pas'){
        const ang=seg*.7;
        for(let b=0;b<4;b++){
          const a=ang+b*Math.PI/2, cx=Math.cos(a), cy=Math.sin(a), qx=-cy, qy=cx;
          for(let s=0;s<=d.L;s++){
            px(g,d.x+cx*s,d.y+cy*s,1,1,d.cor);
            if(s>d.L*.35) for(let k=1;k<=Math.max(2,d.u*2);k++) px(g,d.x+cx*s+qx*k,d.y+cy*s+qy*k,1,1,'rgba(150,135,110,.55)');
          }
        }
        disco(g,d.x,d.y,Math.max(1,d.u),d.cor);
      }
    }
    { // clarões em faixas, respirando (antes da frente: as árvores de perto tapam)
      const forca=c.quente?1:.7;
      for(const l of c.luzes){
        const resp=Math.sin(seg*(l.fogo?6:1.1)+l.x);
        const r=Math.max(3,l.r+Math.round(resp*(l.fogo?1.5:2.5))), al=forca*(1+resp*.35);
        [[1,.05],[.66,.06],[.36,.08]].forEach(([k,a])=>disco(g,l.x,l.y,Math.round(r*k),`rgba(255,${l.fogo?150:178},70,${(a*al).toFixed(3)})`));
      }
    }
    g.drawImage(c.frente,0,0);
    const chao=x=>c.ysF[Math.max(0,Math.min(w-1,Math.round(x)))];
    const SIL='#04080e';
    for(const a of c.andarilhos){
      const spr=SPR[a.tipo], larg=spr[0][0].length*a.esc, alt=spr[0].length*a.esc, span=w+larg*2;
      // anda, às vezes para um pouco (bicho cheirando o chão, gente olhando a paisagem)
      const ciclo=(seg+a.fase)%14, parado=a.tipo!=='cavaleiro' && ciclo>11;
      const t=seg-(Math.floor((seg+a.fase)/14))*3 - (parado?ciclo-11:0);
      const x=((a.off+t*a.vel)%span+span)%span-larg, xx=a.dir>0?x:w-x;
      const pulo=a.tipo==='coelho'&&!parado ? Math.abs(Math.sin(seg*7+a.fase))*2*a.esc : 0;
      const q=parado?0:Math.floor(seg*(a.tipo==='cavaleiro'?6:a.tipo==='coelho'?3.5:4))%2;
      sprite(g,spr[q],xx,chao(xx+larg/2)-alt+1-pulo,a.esc,SIL,a.dir<0);
    }
    for(const d of c.ativ){
      const e=d.esc;
      if(d.t==='pescador'){
        const lg=d.lago; sprite(g,PESCADOR,d.x,d.y-7*e+1,e,SIL);
        // vara balançando e linha até a água
        const bob=Math.sin(seg*1.6)*e*.8, mx=d.x+4*e, my=d.y-4*e, tx=d.x+14*e, ty=d.y-10*e+bob;
        const nv=Math.ceil(Math.hypot(tx-mx,ty-my)); for(let k=0;k<=nv;k++) px(g,mx+(tx-mx)*k/nv,my+(ty-my)*k/nv,1,1,SIL);
        const bx=lg.x+lg.w*.45, fl=Math.sin(seg*2.2)>.93?1:0;
        for(let y=ty;y<lg.y-1+fl;y+=1) px(g,tx+(bx-tx)*(y-ty)/(lg.y-ty),y,1,1,'rgba(200,210,225,.35)');
        px(g,bx,lg.y-1+fl,1,1,'#d04848');
        // ondinha e peixe pulando
        px(g,bx-2-(seg*3%3),lg.y,1,1,'rgba(188,214,240,.4)'); px(g,bx+2+(seg*3%3),lg.y,1,1,'rgba(188,214,240,.4)');
        const tp=(seg+d.peixe)%9; if(tp<.8){ const fx=lg.x+lg.w*.75-tp*6*e, fy=lg.y-Math.sin(tp/.8*Math.PI)*5*e; px(g,fx,fy,2*e,e,'#9fb6c8'); }
        if(tp>=.8&&tp<1.3){ const r=Math.round((tp-.8)*8); px(g,lg.x+lg.w*.75-4.8*e-r,lg.y,r*2+1,1,'rgba(188,214,240,.45)'); }
      } else if(d.t==='cacador'){
        sprite(g,CACADOR,d.x,d.y-7*e+1,e,SIL);
        const ciclo=(seg+d.tiro)%7, puxa=ciclo>2.5&&ciclo<4 ? (ciclo-2.5)/1.5 : 0;
        const ax=d.x+6*e, ay=d.y-7*e+1;
        for(let k=0;k<7;k++) px(g,ax+Math.round(Math.sin(k/6*Math.PI)*2*e),ay+k*e,e,e,SIL);   // arco
        for(let k=0;k<7*e;k++) px(g,ax-Math.round(Math.sin(k/(7*e)*Math.PI)*puxa*3*e),ay+k,1,1,'rgba(200,210,225,.5)'); // corda
        if(ciclo<4) px(g,ax-3*e-puxa*3*e,ay+3*e,6*e,1,SIL);                               // flecha na mão
        else if(ciclo<5.4){ const t2=ciclo-4, fx=ax+t2*w*.5, fy=ay+3*e-Math.sin(t2/1.4*Math.PI)*8*e+t2*2*e; px(g,fx,fy,5*e,1,SIL); }
      }
    }
    // vaga-lumes / brilho da neve
    for(const v of c.vaga){
      const pul=Math.max(0,Math.sin(seg*v.v+v.f)); if(pul<.05) continue;
      if(v.neve){ const a=Math.pow(pul,3); px(g,v.x,v.y+12,1,1,`rgba(235,245,255,${a.toFixed(2)})`); if(a>.6){ px(g,v.x-1,v.y+12,3,1,'rgba(235,245,255,.3)'); px(g,v.x,v.y+11,1,3,'rgba(235,245,255,.3)'); } continue; }
      const x=v.x+Math.sin(seg*.4+v.f)*v.ax, y=v.y+Math.sin(seg*.7+v.f*2)*3;
      disco(g,x,y,2,`rgba(220,255,120,${(pul*.12).toFixed(3)})`); px(g,x,y,1,1,`rgba(235,255,150,${pul.toFixed(2)})`);
    }
  }

  let ultimo=0, inicio=performance.now();
  function loop(ts){
    if(!document.hidden && ts-ultimo>=83 && !document.documentElement.classList.contains('sem-anim')){ ultimo=ts; quadro(Math.max(0,ts-inicio)/1000); }
    requestAnimationFrame(loop);
  }
  gerar(); quadro(0);
  if(!parado) requestAnimationFrame(loop);

  // largura mudou (ou ficou mais alto que o gerado): redesenha a MESMA cena
  let t; addEventListener('resize',()=>{
    clearTimeout(t);
    t=setTimeout(()=>{ if(innerWidth!==ultimaLarg || innerHeight>altGerada){ gerar(); quadro((performance.now()-inicio)/1000); } },200);
  });
})();
