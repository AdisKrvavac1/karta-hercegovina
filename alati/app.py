import re,shutil,os
S='/home/claude/k2/site/';D='/home/claude/karta-hercegovina/javno/';os.makedirs(D,exist_ok=True)
k=open(S+'karta.js').read()
def z(a,b,n=1):
  global k
  assert k.count(a)>=1,('NEMA',a[:90]);k=k.replace(a,b) if n==0 else k.replace(a,b,n)
# paketi: 0 (do z10), m (z11-12), blok (z13-14)
z("const PAK=new Map(),raz={p:12,v:12,s:11,n:11},","const PAK=new Map(),")
z("r=raz[v],k=+z>r?`${v}-${x>>(z-r)}-${y>>(z-r)}`:v+'0',","k=+z>12?`${v}-${x>>(z-12)}-${y>>(z-12)}`:+z>10?`${v}m-${x>>(z-10)}-${y>>(z-10)}`:v+'0',")
z("if(PAK.size>70)","if(PAK.size>90)")
z("const GR=[[17.584,43.216],[18.100,43.661]]","const GR=[[16.72,42.33],[19.10,43.995]]")
z("bounds:[[17.70,43.32],[18.02,43.61]]","bounds:[[17.05,42.62],[18.62,43.88]]");z("minZoom:8.6","minZoom:7.2")
z("OK=[8992,5976,9016,6004]","OK=[8960,5952,9056,6064]")
# visine po dijelovima
i=k.index("let VI;const visine");j=k.index("const K14=16384")
k=k[:i]+"""const VI=new Map();function vis1(a,b){const n=a+'-'+b;if(!VI.has(n))VI.set(n,(async()=>{const r=await fetch(B+'h-'+n+'.webp');if(!r.ok)return null;const q=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(q,0,0);const d=x.getImageData(0,0,1024,1024).data,H=new Uint16Array(1048576);for(let i=0;i<H.length;i++)H[i]=d[i*4]*256+d[i*4+1];return H})().catch(e=>{VI.delete(n);throw e}));if(VI.size>14)VI.delete(VI.keys().next().value);return VI.get(n)}
// tacke su u plocicama z14; jedan dio visina je plocica z10 (16x16)
async function visine(P){const T=new Map();for(const[x,y]of P){const a=x>>4,b=y>>4;T.set(a*4096+b,[a,b])}const M=new Map();await Promise.all([...T].map(async([q,[a,b]])=>M.set(q,await vis1(a,b))));return(tx,ty)=>{const a=tx>>4,b=ty>>4,H=M.get(a*4096+b);if(!H)return 0;const u=Math.max(0,Math.min(1022.999,(tx/16-a)*1024-.5)),v=Math.max(0,Math.min(1022.999,(ty/16-b)*1024-.5)),i=u|0,j=v|0,e=u-i,f=v-j,q=j*1024+i;return((H[q]*(1-e)+H[q+1]*e)*(1-f)+(H[q+1024]*(1-e)+H[q+1025]*e)*f)/2}}
"""+k[j:]
# mreza po dijelovima
i=k.index("let MR;const mreza");j=k.index("const CJ={")
k=k[:i]+"""const MD=new Map(),dioM=n=>{if(!MD.has(n))MD.set(n,js('mreza/'+n+'.json').catch(e=>{MD.delete(n);throw e}));return MD.get(n)};let MR=null,MK='',MI=null;
async function mreza(P){MI=MI||await js('mreza/spisak.json');const X=P.map(q=>uT(...q)),q0=5;const a0=Math.min(...X.map(q=>q[0]))-q0,a1=Math.max(...X.map(q=>q[0]))+q0,b0=Math.min(...X.map(q=>q[1]))-q0,b1=Math.max(...X.map(q=>q[1]))+q0,L=MI.filter(n=>{const[a,b]=n.split('-').map(Number);return(a+1)*16>a0&&a*16<a1&&(b+1)*16>b0&&b*16<b1});if(L.length>16)throw Error('daleko');const kl=L.join();if(kl==MK&&MR)return MR;const D=await Promise.all(L.map(dioM)),q=2048,C=512,N=[],E=[],im=[],ID=new Map(),A=[],G=new Map();
 for(const d of D){const li=d.g.map((g,i)=>{let v=ID.get(g);if(v===undefined){v=ID.size;ID.set(g,v);N.push(d.n[i*2],d.n[i*2+1])}return v}),o=im.length;for(const s of d.i)im.push(s);for(const e of d.e){const r=e.slice();r[0]=li[e[0]];r[1]=li[e[1]];r[3]=e[3]+o;E.push(r)}}
 const Ln=new Float32Array(E.length),tac=e=>{const r=[[N[e[0]*2],N[e[0]*2+1]]];let[x,y]=r[0];for(let i=5;i<e.length;i+=2){x+=e[i];y+=e[i+1];r.push([x,y])}r.push([N[e[1]*2],N[e[1]*2+1]]);return r};
 E.forEach((e,i)=>{const t=tac(e);let l=0;for(let k=1;k<t.length;k++){const[a,b]=t[k-1],[c,f]=t[k];l+=Math.hypot(c-a,f-b);for(let u=Math.min(a,c)/C|0;u<=(Math.max(a,c)/C|0);u++)for(let v=Math.min(b,f)/C|0;v<=(Math.max(b,f)/C|0);v++){const g=u*4096+v;let s=G.get(g);s||G.set(g,s=[]);if(s.at(-1)!==i)s.push(i)}}Ln[i]=l/q*MT;(A[e[0]]||(A[e[0]]=[])).push(i);(A[e[1]]||(A[e[1]]=[])).push(i)});MK=kl;MR={N,E,L:Ln,A,G,C,q,tac,im};return MR}
"""+k[j:]
z("const[M,H]=await Promise.all([mreza(),visine()]);if(r!=PL.r)return;","let M;try{M=await mreza(PL.T)}catch(e){if(r!=PL.r)return;if(e.message=='daleko'){javi('Tačke su predaleko jedna od druge. Planer radi do oko 80 km odjednom.');PL.T.pop()}else javi('Mreža staza se nije učitala. Provjeri vezu.');PL.S=null;crtajPl();panelPl();return}if(r!=PL.r)return;")
z("let s=[0];for(let i=1;i<O.length;i++)s.push(s[i-1]+Math.hypot(O[i][0]-O[i-1][0],O[i][1]-O[i-1][1])*MT);const d=","const H=await visine(O);if(r!=PL.r)return;let s=[0];for(let i=1;i<O.length;i++)s.push(s[i-1]+Math.hypot(O[i][0]-O[i-1][0],O[i][1]-O[i-1][1])*MT);const d=")
z("racunaj();mreza().catch(()=>javi('Mreža staza se nije učitala. Provjeri vezu.'));if(mob()","racunaj();if(mob()")
z("const H=await visine(),h=H(...uT(ll[0],ll[1]))","const H=await visine([uT(ll[0],ll[1])]).catch(()=>()=>0),h=H(...uT(ll[0],ll[1]))")
z("if(p[0]<17.58||p[0]>18.105||p[1]<43.22||p[1]>43.68)return","if(p[0]<16.88||p[0]>18.98||p[1]<42.3||p[1]>44.08)return")
k=k.replace('creator="Karta Prenj i Mostar"','creator="Karta Hercegovine"')
z("window.gotovo=1})","window.gotovo=1})")
# pretraga: najblize mjesto
z("(r[1]=='put'?'Ulica':IME[r[1]]||'')+(r[4]?', '+br(r[4])+' m':'')","(r[1]=='put'?'Ulica':IME[r[1]]||'')+(r[4]?', '+br(r[4])+' m':r[5]?', '+r[5]:'')")
z(".sort((a,b)=>(a[0].startsWith(q)?0:10)+(VP[a[1][1]]??6)-(b[0].startsWith(q)?0:10)-(VP[b[1][1]]??6)||a[0].length-b[0].length)",".sort((a,b)=>(a[0]==q?-5:a[0].startsWith(q)?0:10)+(VP[a[1][1]]??6)-(b[0]==q?-5:b[0].startsWith(q)?0:10)-(VP[b[1][1]]??6)||a[0].length-b[0].length)")
open(D+'karta.js','w').write(k)
n=open(S+'nav.js').read();a='Praćenje počinje kad dođeš na područje Prenja i Mostara.';assert a in n;open(D+'nav.js','w').write(n.replace(a,'Praćenje počinje kad dođeš na područje Hercegovine.'))
s=open(S+'stil.js').read();s=s.replace("minzoom:9,maxzoom:14,attribution","minzoom:7,maxzoom:14,attribution").replace("tileSize:512,minzoom:9,maxzoom:13","tileSize:512,minzoom:7,maxzoom:13").replace("tiles:['k://v/{z}/{x}/{y}'],minzoom:9","tiles:['k://v/{z}/{x}/{y}'],minzoom:7")
def y(a,b):
  global s
  assert a in s,a[:80];s=s.replace(a,b,1)
y("V('vrh','vrh','symbol',{minzoom:10,","V('vrh','vrh','symbol',{minzoom:9.4,filter:['any',['>=',['zoom'],11.5],['>=',['coalesce',g('h'),0],1600]],")
y("V('selo','mjesto','symbol',{filter","V('selo','mjesto','symbol',{minzoom:9.8,filter")
y("'text-size':zl(9,14,14,24)","'text-size':zl(7.5,11.5,9,14,14,24)")
open(D+'stil.js','w').write(s)
h=open(S+'index.html').read()
for a,b in(('<title>Prenj i Mostar, planinarska karta</title>','<title>Hercegovina, planinarska karta</title>\n<meta name="robots" content="noindex,nofollow">\n<meta name="theme-color" content="#ffffff">'),('planinarska karta Prenja i Mostara:','planinarska karta Hercegovine:'),('filtrira 28 tura','filtrira 55 tura'),('aria-label="Karta Prenja i Mostara"','aria-label="Karta Hercegovine"')):
  assert a in h,a;h=h.replace(a,b,1)
open(D+'index.html','w').write(h)
for f in('inter-latin.woff2','inter-latin-ext.woff2','ma-karta.webp','ma-snimak.webp'):shutil.copy(S+f,D)

k=open(D+'karta.js').read()
def w(a,b):
  global k
  assert k.count(a)==1,(k.count(a),a[:80]);k=k.replace(a,b)
w("dataset.s=k;setTimeout(pad,0)}","dataset.s=k;pad()}")
w("const pad=()=>m.setPadding(mob()?","function pad(){const n=mob()?")
w(":{left:0,right:0,top:0,bottom:0});",":{left:0,right:0,top:0,bottom:0},s=m.getPadding();if(['left','right','top','bottom'].some(q=>Math.abs((s[q]||0)-n[q])>.5))m.setPadding(n)}")
w("uokviri=c=>m.fitBounds(","uokviri=c=>(mob()&&$('pl').dataset.s=='puno'&&snap('pola'),m.fitBounds(")
w("?0:900,maxZoom:15.5});","?0:900,maxZoom:15.5}));")
w("ce=r[1]=='put';m.flyTo(","ce=r[1]=='put';if(mob())snap('pola');m.flyTo(")
open(D+'karta.js','w').write(k)

s=open(D+'stil.js').read();q="'icon-allow-overlap':true,'icon-anchor':'bottom'";assert s.count(q)==1
open(D+'stil.js','w').write(s.replace(q,"'icon-allow-overlap':true,'icon-ignore-placement':true,'icon-anchor':'bottom'"))
h=open(D+'index.html').read();q='<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1';assert h.count(q)==1
open(D+'index.html','w').write(h.replace(q,"""<script>(()=>{const p=t=>{const u=document.getElementById('uc');u.textContent=t;u.style.maxWidth='300px';u.style.textAlign='center'};let g=null;try{const c=document.createElement('canvas');g=c.getContext('webgl2')||c.getContext('webgl');g&&g.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}
if(!g){window.bezGL=1;p('Karta se ne može nacrtati jer je u ovom pregledniku isključeno grafičko ubrzanje (WebGL). Uključi ga u postavkama ili otvori drugi preglednik.')}
addEventListener('error',e=>{if(!window.gotovo&&!window.bezGL&&!document.getElementById('uc').hidden)p('Karta se nije učitala. Provjeri internet i osvježi stranicu.')},true);addEventListener('unhandledrejection',e=>{if(!window.gotovo&&!window.bezGL&&!document.getElementById('uc').hidden)p('Karta se nije učitala. Provjeri internet i osvježi stranicu.')})})()</script>
"""+q))
