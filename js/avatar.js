/* =========================================================================
   GATOLAND — avatar em camadas (você, o dono dos gatos)
   Tudo numa grade fixa de 32x32. Cada peça é desenhada em código (placeholder) até
   chegar a arte: ponha o PNG (96x96, fundo transparente, já alinhado com
   ferramentas/avatar_partes.py) em img/avatar/partes/<camada>/<id>.png e marque em ARTE_AVATAR.
   Cabelo e cabeça vêm em tons de cinza e são tingidos aqui (cor do cabelo / tom de pele).

   Ordem das camadas: costas (aljava, cabelo de trás) → roupa → pescoço/cabeça → olhos →
   expressão → barba → boca → acessório → cabelo da frente → chapéu.
   ========================================================================= */
const Avatar = (()=>{
  const N=32, E=3;          // grade e escala da imagem final (96x96)

  /* ---------- opções (é só ir somando) ---------- */
  const OPCOES={
    genero:   [['masc','Masculino'],['fem','Feminino']],
    pele:     [['p1','Clara',['#ffe0c4','#e8b48c']],['p2','Pêssego',['#f2c49a','#d49866']],['p3','Morena clara',['#d9a066','#b07840']],
               ['p4','Morena',['#b77a48','#8a5630']],['p5','Negra',['#8a5430','#663a1c']],['p6','Retinta',['#5e3a22','#40240f']]],
    cabelo:   [['curto','Curto'],['espetado','Espetado'],['franja','Franja'],['longo','Longo'],['coque','Coque'],['trancas','Tranças'],['cacheado','Cacheado'],['careca','Careca']],
    corCabelo:[['preto','Preto','#2e2630'],['castanho','Castanho','#6e3f1e'],['ruivo','Ruivo','#c4521e'],['loiro','Loiro','#e8c25e'],['branco','Branco','#e4e4ee'],['azul','Azul','#4a6ed0'],['rosa','Rosa','#e070b0']],
    olhos:    [['redondos','Redondos'],['grandes','Grandes'],['felizes','Felizes'],['sonolentos','Sonolentos'],['verdes','Verdes'],['azuis','Azuis']],
    expressao:[['neutra','Neutra'],['brava','Brava'],['triste','Preocupada'],['surpresa','Surpresa'],['marota','Marota']],
    boca:     [['sorriso','Sorriso'],['neutra','Séria'],['aberta','Aberta'],['lingua','Língua'],['dentes','Sorrisão']],
    acessorio:[['nenhum','Nenhum'],['oculos','Óculos'],['tapa','Tapa-olho'],['cicatriz','Cicatriz'],['bochechas','Bochechas'],['sardas','Sardas'],['barba','Barba'],['bigode','Bigode'],['brinco','Brincos']],
  };
  const ROTULO={genero:'Gênero',pele:'Pele',cabelo:'Cabelo',corCabelo:'Cor do cabelo',olhos:'Olhos',expressao:'Expressão',boca:'Boca',acessorio:'Acessório'};
  const PADRAO={genero:'masc',pele:'p2',cabelo:'curto',corCabelo:'castanho',olhos:'redondos',expressao:'neutra',boca:'sorriso',acessorio:'nenhum'};

  /* peças que já têm arte (img/avatar/partes/<camada>/<id>.png). Ex.: 'cabelo/longo':1, 'roupa/mago':1 */
  const ARTE_AVATAR={};

  const K='#1c1218';
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const tom=(h,f)=>'#'+hex(h).map(v=>Math.max(0,Math.min(255,Math.round(v*f))).toString(16).padStart(2,'0')).join('');
  const op=(cat,id)=>OPCOES[cat].find(o=>o[0]===id)||OPCOES[cat][0];

  /* ---------- pincel na grade 32x32 ---------- */
  function pincel(g){
    const P={
      px:(x,y,c)=>{ g.fillStyle=c; g.fillRect(x,y,1,1); },
      ret:(x0,y0,x1,y1,c)=>{ g.fillStyle=c; g.fillRect(x0,y0,x1-x0+1,y1-y0+1); },
      elip:(cx,cy,rx,ry,c)=>{ g.fillStyle=c; for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++) for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){ const dx=(x+.5-cx)/rx, dy=(y+.5-cy)/ry; if(dx*dx+dy*dy<=1) g.fillRect(x,y,1,1); } },
      linha:(pts,c)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]], n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),1); for(let k=0;k<=n;k++) P.px(Math.round(a[0]+(b[0]-a[0])*k/n),Math.round(a[1]+(b[1]-a[1])*k/n),c); } },
      apaga:(x0,y0,x1,y1)=>g.clearRect(x0,y0,x1-x0+1,y1-y0+1),
    };
    return P;
  }

  /* ---------- peças em código (placeholders) ---------- */
  const CX=15.5, CY=14;   // centro da cabeça
  const D={
    roupa(P,v,classe){
      const larg=v.genero==='fem'?[6,25]:[4,27];
      const cores={guerreiro:['#9aa6b4','#6a7686'],mago:['#7a4ac0','#55308c'],arqueiro:['#4f9a48','#336a30']}[classe]||['#a06a3a','#744820'];
      P.elip(CX,31,(larg[1]-larg[0])/2+1,9,cores[1]); P.elip(CX-1,31.5,(larg[1]-larg[0])/2,8.5,cores[0]);
      if(classe==='guerreiro'){ P.elip(larg[0]+3,25,3.5,2.6,'#b8c2cc'); P.elip(larg[1]-3,25,3.5,2.6,'#b8c2cc'); P.ret(14,25,17,31,'#c03a3a'); P.ret(14,25,17,25,'#e8c25e'); P.ret(12,22,19,23,'#7a8696'); }
      else if(classe==='mago'){ P.linha([[11,23],[15,29]],'#f2c860'); P.linha([[20,23],[16,29]],'#f2c860'); P.px(15,27,'#bdf0ff'); P.px(16,27,'#bdf0ff'); }
      else if(classe==='arqueiro'){ P.ret(11,21,20,23,'#336a30'); P.linha([[larg[0]+3,24],[larg[1]-5,31]],'#6a3a1a'); P.linha([[larg[0]+4,24],[larg[1]-4,31]],'#8a5228'); }
      else { P.linha([[13,23],[15,26],[16,26],[18,23]],'#6a3a1a'); }
    },
    costas(P,v,classe){
      if(classe==='arqueiro'){ P.ret(23,15,26,24,'#6a3a1a'); for(const x of [23,25]) { P.px(x,13,'#e04a2a'); P.px(x+1,14,'#fff3d6'); } }
    },
    cabeca(P,v,pele){
      const [b,s]=pele;
      P.ret(13,20,18,24,s); P.ret(13,20,17,23,b);                 // pescoço
      P.elip(7.5,15,1.6,2.2,s); P.elip(23.5,15,1.6,2.2,s);       // orelhas
      P.elip(CX,CY,7.6,8.4,s); P.elip(CX-.7,CY-.3,7,8,b);        // rosto com sombra à direita
    },
    olhos(P,v){
      const L=[11,19], y=14, iris={verdes:'#3aa858',azuis:'#3a7ad8'}[v.olhos];
      for(const x of L){
        if(v.olhos==='felizes'){ P.px(x-1,y+1,K); P.px(x,y,K); P.px(x+1,y,K); P.px(x+2,y+1,K); continue; }
        if(v.olhos==='sonolentos'){ P.ret(x,y+1,x+1,y+1,K); P.ret(x-1,y,x+2,y,tom(op('pele',v.pele)[2][1],.9)); continue; }
        if(v.olhos==='grandes'){ P.ret(x,y-1,x+1,y+1,K); P.px(x,y-1,'#fff'); continue; }
        P.ret(x,y,x+1,y+1,iris||K); P.px(x,y,'#fff'); if(iris) P.px(x+1,y+1,K);
      }
      if(v.genero==='fem' && v.olhos!=='felizes' && v.olhos!=='sonolentos'){ P.px(9,y-(v.olhos==='grandes'?2:1),K); P.px(22,y-(v.olhos==='grandes'?2:1),K); }
    },
    expressao(P,v,cab){
      const c=tom(cab,.8), e=v.expressao;
      const par=(a,b)=>{ P.linha(a,c); P.linha(b,c); };
      if(e==='brava') par([[10,10],[12,11],[13,12]],[[18,12],[19,11],[21,10]]);
      else if(e==='triste') par([[10,12],[12,11],[13,10]],[[18,10],[19,11],[21,12]]);
      else if(e==='surpresa') par([[10,10],[11,9],[13,10]],[[18,10],[20,9],[21,10]]);
      else if(e==='marota') par([[10,10],[13,10]],[[18,11],[20,9],[21,10]]);
      else par([[10,11],[13,11]],[[18,11],[21,11]]);
    },
    barba(P,v,cab){
      if(v.acessorio!=='barba') return;
      const s=tom(cab,.8);
      P.elip(CX,20.6,6,3,s); P.elip(CX-.5,20.4,5.4,2.6,cab); P.ret(9,17,10,19,cab); P.ret(21,17,22,19,s);
    },
    boca(P,v,pele){
      const b=v.boca, y=18;
      if(b==='neutra') P.ret(14,y+1,17,y+1,K);
      else if(b==='aberta'){ P.ret(14,y,17,y+2,K); P.ret(15,y+1,16,y+2,'#c04050'); }
      else if(b==='lingua'){ P.px(13,y,K); P.ret(14,y+1,17,y+1,K); P.px(18,y,K); P.ret(15,y+2,16,y+3,'#ff7a9a'); P.px(16,y+3,'#d04868'); }
      else if(b==='dentes'){ P.ret(13,y,18,y,K); P.ret(13,y+1,18,y+1,'#fff'); P.px(13,y+1,K); P.px(18,y+1,K); P.ret(14,y+2,17,y+2,K); }
      else { P.px(13,y,K); P.ret(14,y+1,17,y+1,K); P.px(18,y,K); }
      if(v.acessorio==='bigode'){ const c=v._cab; P.ret(12,17,19,17,c); P.px(11,18,c); P.px(20,18,c); P.ret(15,17,16,17,tom(c,.8)); }
    },
    acessorio(P,v){
      const a=v.acessorio;
      if(a==='oculos'){ const f='#3a2a1a'; for(const x of [9,17]){ P.ret(x,12,x+5,12,f); P.ret(x,17,x+5,17,f); P.ret(x,12,x,17,f); P.ret(x+5,12,x+5,17,f); } P.ret(15,13,16,13,f); P.px(10,13,'#bdf0ff'); P.px(18,13,'#bdf0ff'); }
      if(a==='tapa'){ P.linha([[12,7],[22,12]],K); P.linha([[8,13],[17,13]],K); P.ret(18,13,21,16,K); }
      if(a==='cicatriz'){ P.linha([[10,15],[13,19]],'#b04040'); P.px(11,17,'#b04040'); P.px(12,16,'#b04040'); }
      if(a==='bochechas'){ P.ret(9,17,10,17,'#ff8a9a'); P.ret(21,17,22,17,'#ff8a9a'); }
      if(a==='sardas'){ for(const [x,y] of [[10,16],[12,17],[11,18],[20,16],[19,17],[21,18],[15,16]]) P.px(x,y,'#a0603a'); }
      if(a==='brinco'){ P.px(7,18,'#f2c860'); P.px(24,18,'#f2c860'); }
    },
    cabeloTras(P,v,cab){
      const s=tom(cab,.78), e=v.cabelo;
      if(e==='longo'){ P.ret(6,9,25,26,s); P.ret(7,9,24,25,cab); }
      if(e==='trancas'){ for(let y=12;y<=27;y+=3){ for(const x of [5,24]){ P.ret(x,y,x+2,y+1,cab); P.ret(x,y+2,x+2,y+2,s); } } P.px(6,28,'#c03a3a'); P.px(25,28,'#c03a3a'); }
      if(e==='cacheado'){ for(const [x,y] of [[8,9],[23,9],[7,14],[24,14],[8,19],[23,19]]){ P.elip(x,y,3.2,3.2,s); P.elip(x-.4,y-.4,2.6,2.6,cab); } }
    },
    cabeloFrente(P,v,cab){
      const s=tom(cab,.78), l=tom(cab,1.25), e=v.cabelo;
      if(e==='careca'){ P.px(12,7,'rgba(255,255,255,.45)'); P.px(13,7,'rgba(255,255,255,.45)'); return; }
      // touca base
      P.elip(CX,9,8.4,5.2,s); P.elip(CX-.6,8.6,7.8,4.6,cab);
      P.ret(8,9,9,13,cab); P.ret(22,9,23,13,s);                        // costeletas
      for(const x of [10,13,16,19,21]) P.px(x,12,cab);                 // franja irregular
      P.linha([[10,6],[13,5]],l);                                      // brilho
      if(e==='espetado') for(const x of [9,13,17,21]){ P.ret(x,2,x+1,5,cab); P.px(x,1,cab); P.px(x+1,3,s); }
      if(e==='franja'){ P.elip(12,11,5,3,cab); P.ret(8,9,16,13,cab); P.ret(8,13,13,14,cab); P.linha([[9,10],[12,12]],s); }
      if(e==='coque'){ P.elip(CX,3,3.4,2.8,s); P.elip(CX-.4,2.6,2.8,2.3,cab); P.px(14,2,l); }
      if(e==='cacheado'){ for(const [x,y] of [[10,5],[15,4],[20,5],[8,8],[23,8]]){ P.elip(x,y,2.8,2.6,s); P.elip(x-.4,y-.4,2.2,2,cab); } }
      if(e==='longo'||e==='trancas'){ P.ret(7,10,8,18,cab); P.ret(23,10,24,18,s); }
    },
    chapeu(P,v,classe){
      if(classe==='mago'){ P.pol([[7,8],[24,8],[20,0],[17,-1]],'#55308c'); P.pol([[8,7],[22,7],[19,1],[17,0]],'#7a4ac0'); P.ret(4,7,27,8,'#55308c'); P.ret(5,7,26,7,'#7a4ac0'); P.px(16,4,'#f2c860'); P.ret(9,6,22,6,'#f2c860'); }
      if(classe==='guerreiro'&&v.cabelo==='careca'){ /* careca guerreiro fica sem elmo, mostra a careca */ }
    },
  };

  /* ---------- contorno 1 px na grade (em volta do que é opaco) ---------- */
  function contorno(c){
    const g=c.getContext('2d'), im=g.getImageData(0,0,N,N), d=im.data, a=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&d[(y*N+x)*4+3]>40;
    const k=hex(K), out=g.createImageData(N,N); out.data.set(d);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ if(a(x,y)) continue; if(a(x+1,y)||a(x-1,y)||a(x,y+1)||a(x,y-1)){ const o=(y*N+x)*4; out.data[o]=k[0]; out.data[o+1]=k[1]; out.data[o+2]=k[2]; out.data[o+3]=255; } }
    g.putImageData(out,0,0);
  }

  /* ---------- arte do usuário (carrega uma vez) ---------- */
  const imgs={};
  function arte(cam,id){
    const k=cam+'/'+id; if(!ARTE_AVATAR[k]) return null;
    if(!imgs[k]){ const i=new Image(); i.src=`img/avatar/partes/${k}.png`; i.onload=()=>{ cache.clear(); window.dispatchEvent(new Event('avatar-arte')); }; imgs[k]=i; }
    return imgs[k].complete&&imgs[k].naturalWidth?imgs[k]:null;
  }
  function tingida(img,cor){ // multiplica o cinza pela cor, mantendo a transparência
    const c=document.createElement('canvas'); c.width=N*E; c.height=N*E; const g=c.getContext('2d');
    g.drawImage(img,0,0,N*E,N*E); g.globalCompositeOperation='multiply'; g.fillStyle=cor; g.fillRect(0,0,N*E,N*E);
    g.globalCompositeOperation='destination-in'; g.drawImage(img,0,0,N*E,N*E); return c;
  }

  /* ---------- monta a imagem ---------- */
  const cache=new Map();
  function normal(v){ const o={...PADRAO,...(v||{})}; for(const k of Object.keys(PADRAO)) if(!OPCOES[k].some(x=>x[0]===o[k])) o[k]=PADRAO[k]; return o; }
  function url(v0,classe){
    const v=normal(v0), chave=JSON.stringify(v)+'|'+(classe||'');
    if(cache.has(chave)) return cache.get(chave);
    const pele=op('pele',v.pele)[2], cab=op('corCabelo',v.corCabelo)[2]; v._cab=cab;
    const fin=document.createElement('canvas'); fin.width=fin.height=N*E; const gf=fin.getContext('2d'); gf.imageSmoothingEnabled=false;
    // camadas em código são desenhadas juntas na grade 32 (com contorno) e coladas 3x; arte do usuário entra por cima na ordem
    let lote=null;
    const novoLote=()=>{ const c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; lote={c,P:pincel(g)}; lote.P.pol=(pts,cor)=>{ g.fillStyle=cor; g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); g.fill(); }; };
    const fecha=()=>{ if(!lote) return; contorno(lote.c); gf.drawImage(lote.c,0,0,N*E,N*E); lote=null; };
    const camada=(cam,id,desenha,tinta)=>{
      const im=arte(cam,id);
      if(im){ fecha(); gf.drawImage(tinta?tingida(im,tinta):im,0,0,N*E,N*E); return; }
      if(!lote) novoLote(); desenha(lote.P);
    };
    const cls=classe||'nenhuma';
    camada('costas',cls,P=>D.costas(P,v,classe));
    camada('cabelo-tras',v.cabelo,P=>D.cabeloTras(P,v,cab),cab);
    camada('roupa',cls+'-'+v.genero,P=>D.roupa(P,v,classe));
    camada('cabeca',v.genero,P=>D.cabeca(P,v,pele),pele[0]);
    camada('olhos',v.olhos,P=>D.olhos(P,v));
    camada('expressao',v.expressao,P=>D.expressao(P,v,cab));
    if(v.acessorio==='barba') camada('acessorio','barba',P=>D.barba(P,v,cab),cab);
    camada('boca',v.boca,P=>D.boca(P,v,pele));
    if(v.acessorio!=='barba'&&v.acessorio!=='bigode'&&v.acessorio!=='nenhum') camada('acessorio',v.acessorio,P=>D.acessorio(P,v));
    if(v.acessorio==='bigode') camada('acessorio','bigode',()=>{},cab);
    if(!(classe==='mago')) camada('cabelo',v.cabelo,P=>D.cabeloFrente(P,v,cab),cab);
    else { camada('cabelo',v.cabelo,P=>{ D.cabeloFrente(P,v,cab); P.apaga(0,0,31,7); },cab); camada('chapeu','mago',P=>D.chapeu(P,v,classe)); }
    fecha();
    const u=fin.toDataURL(); cache.set(chave,u); return u;
  }
  function aleatorio(){ const o={}; for(const k of Object.keys(OPCOES)){ const l=OPCOES[k]; o[k]=l[Math.floor(Math.random()*l.length)][0]; }
    if(Math.random()<.5) o.acessorio='nenhum'; return o; }

  return { OPCOES, ROTULO, PADRAO, ARTE_AVATAR, url, normal, aleatorio, op };
})();
