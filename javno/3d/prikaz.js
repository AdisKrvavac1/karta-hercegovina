import * as THREE from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
const D3=document.getElementById('d3'),$=i=>D3.querySelector('#'+i),B=new URL('.',import.meta.url).href,param=new URLSearchParams(location.search);
const mob=Math.min(innerWidth,innerHeight)<600||param.has('mob');
// ---- kvalitet: K = koliko daleko ide fini teren, RT = domet 3D stabala
const KV={K:mob?1.7:2.4,RT:mob?900:1900,R1:mob?330:720,razmak:mob?5.4:4.6,dpr:Math.min(devicePixelRatio,mob?1.6:1.5),MRE:mob?32:48};
// ---- koordinate: x istok, z jug, ishodiste sredina unutrasnjeg polja (UTM33)
// cijela regija je korijen od 245760 m; dijelovi: b = 30 m, a = 7,5 m, f = 3,75 m (samo Prenj). Ucitavaju se po potrebi
const CE=732480,CN=4824580,RX=-130560,RZ=-99840,RS=245760,DN=1032;
const VR={f:{s:3840,n:64,p:3.75,k:0,naj:240,G:[]},a:{s:7680,n:32,p:7.5,k:0,naj:480,G:[]},b:{s:30720,n:8,p:30,k:1,naj:1920,G:[]}};
const NAJF=mob?5:12,NAJB=mob?4:12,dio=new Map();let IMA;
// ---- ucitavanje s mjerenjem
const UKUPNO=10.5e6;let pr=0;const t0=performance.now();
const nap=()=>{$('tb').style.width=Math.min(100,pr/UKUPNO*100)+'%';$('tt').textContent=`Učitavam teren, ${(pr/1e6).toFixed(1).replace('.',',')} od ${(UKUPNO/1e6).toFixed(0)} MB`};
async function uzmi(n,b){for(let k=0;;k++)try{return await uzmi1(n,b)}catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,600*(k+1)))}}
async function uzmi1(n,b){const r=await fetch(B+n+'.webp');if(!r.ok)throw Error(n+' '+r.status);const c=[],R=r.body.getReader();for(;;){const{done,value}=await R.read();if(done)break;c.push(value);pr+=value.length;if(!window.krenulo)nap()}
  const B_=new Blob(c,{type:'image/webp'});if(b)return B_;return createImageBitmap(B_,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}
function piksele(b){const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);return g.getImageData(0,0,b.width,b.height).data}
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:!mob,powerPreference:'high-performance'});R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;
const aniz=Math.min(mob?4:8,R.capabilities.getMaxAnisotropy());
function tex(b,wrap=false){const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=aniz;t.needsUpdate=true;return t}
// ---- doba dana (azimut, visina, boja sunca, ambijent, izmaglica, ekspozicija)
const DOBA=[
 {n:'Jutro',az:105,el:24,s:[1.72,1.36,.98],a:[.27,.32,.47],h:[.60,.66,.80],e:1.70,t:[1.02,1,.99]},
 {n:'Dan',az:200,el:56,s:[1.80,1.68,1.50],a:[.31,.36,.50],h:[.50,.66,.92],e:1.32,t:[1,1,1]},
 {n:'Veče',az:286,el:17,s:[1.80,1.48,1.17],a:[.28,.33,.48],h:[.54,.64,.82],e:1.42,t:[1,1,1]}];
const smjer=d=>{const a=d.az*Math.PI/180,e=d.el*Math.PI/180;return new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
const V3=a=>new THREE.Vector3(...a);
const Z={sun:{value:smjer(DOBA[1])},sunC:{value:V3(DOBA[1].s)},amb:{value:V3(DOBA[1].a)},hz:{value:V3(DOBA[1].h)},sw:{value:new THREE.Vector3(0,1,0)},eks:{value:DOBA[1].e},ton:{value:V3(DOBA[1].t)},RT:{value:KV.RT},R1:{value:KV.R1},kam:{value:new THREE.Vector3()},KK:{value:KV.K},rT:{value:null},rB:{value:new THREE.Vector4(0,0,1,1)},rT2:{value:null},rB2:{value:new THREE.Vector4(0,0,1,1)},rOn:{value:0},rP:{value:0},rPx:{value:.001},rM:{value:new THREE.Vector3()}};
const ZAJ=`
precision highp float;precision highp int;
uniform vec3 sun,sunC,amb,hz,sw,ton,kam;uniform float eks,RT,R1;
vec3 agx(vec3 c){ // AgX, srednje jaci kontrast kao na renderu
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  c=A*max(c,1e-10);c=clamp((log2(c)+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=c*c,x4=x2*x2;
  c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  c=pow(max(c,0.),vec3(1.26));float l=dot(c,vec3(.2126,.7152,.0722));c=l+1.10*(c-l);return clamp(I*c,0.,1.);}
vec3 magla(vec3 c,vec3 p){float d=distance(p,kam);float a=max(p.y,0.),b=max(kam.y,0.),dy=b-a;if(abs(dy)<1.)dy=1.;float hf=(900.*(exp(-a/900.)-exp(-(a+dy)/900.))+1440.*(exp(-a/9000.)-exp(-(a+dy)/9000.)))/dy;float o=1.-exp(-d*hf/21000.);vec3 v=normalize(p-kam);float g=pow(max(dot(v,sun),0.),6.);return mix(c,hz*.43+sunC*.10*g,o);}
// Iste boje kao mirna 2D karta: blijed teren #ebeee3, zelene sume, zelenosive sjene, voda #a8d6ee. Magla je u boji podloge
const vec3 PZ=vec3(.902,.925,.890),SUM=vec3(.880,.965,.840),VODA=vec3(.659,.839,.933);
vec3 svj(float l,float y){vec3 c=l<.5?mix(vec3(.40,.465,.415),vec3(.725,.770,.705),smoothstep(0.,.5,l)):mix(vec3(.725,.770,.705),vec3(.955,.965,.925),smoothstep(.45,.9,l));return mix(c,vec3(1.),.03+.16*smoothstep(900.,2100.,y)*step(.45,l));}
vec4 vanS(vec3 c,vec3 p){float d=distance(p,kam),v=max(kam.y,0.);c*=mix(vec3(1.),sunC/dot(sunC,vec3(.333)),.03);return vec4(mix(c,PZ,(1.-exp(-d/(26000.+v*5.)))*.92),1.);}
`;
// ---- teren
const TV=ZAJ+`
uniform highp sampler2D hT;uniform vec2 org;uniform float S,N,KK,MR;
in vec3 position;in vec4 inst;out vec3 wp;out vec2 tuv;
uniform mat4 viewMatrix,projectionMatrix;
float H(vec2 p){p=clamp((p-org)/S*N-.5,vec2(0.),vec2(N-1.001));ivec2 i=ivec2(p);vec2 f=p-vec2(i);
 float a=texelFetch(hT,i,0).r,b=texelFetch(hT,i+ivec2(1,0),0).r,c=texelFetch(hT,i+ivec2(0,1),0).r,d=texelFetch(hT,i+ivec2(1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){vec2 g=position.xy,p=inst.xy+g*inst.z;float h=H(p),d=distance(kam,vec3(p.x,h,p.y));
 float k=clamp((d/(2.*inst.z*KK)-.70)/.24,0.,1.);vec2 fr=fract(g*MR*.5)*2./MR;p-=fr*inst.z*k;h=H(p);
 h-=position.z*inst.z*.05;wp=vec3(p.x,h,p.y);tuv=(p-org)/S;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
const TF=ZAJ+`
uniform sampler2D cT,mT,nT,sT,noT,t0,t1,t2,t3,t4,rT;uniform float FIN,rOn,rP,rPx;uniform vec4 rB,rB2;uniform vec3 rM;uniform sampler2D rT2;
in vec3 wp;in vec2 tuv;out vec4 o;
vec3 gx,gy,W;vec3 dn;
float tri(sampler2D t,float T,float am,float jac){float a=0.;vec3 q=wp/T,qx=gx/T,qy=gy/T;vec3 s;
 if(W.y>0.){s=textureGrad(t,q.xz,qx.xz,qy.xz).rgb;a+=s.r*W.y;s.gb=(s.gb*2.-1.)*am*W.y*jac;dn+=vec3(s.g,0.,s.b);}
 if(W.x>0.){s=textureGrad(t,q.zy+.37,qx.zy,qy.zy).rgb;a+=s.r*W.x;s.gb=(s.gb*2.-1.)*am*W.x*jac;dn+=vec3(0.,s.b,s.g);}
 if(W.z>0.){s=textureGrad(t,q.xy+.71,qx.xy,qy.xy).rgb;a+=s.r*W.z;s.gb=(s.gb*2.-1.)*am*W.z*jac;dn+=vec3(s.g,s.b,0.);}
 return a;}
float ov(float a,float g){return 1.+(a*2.-1.)*g;}
float mr(float v,float a,float b){return clamp((v-a)/(b-a),0.,1.);}
void main(){
 float D=distance(wp,kam);vec3 c=texture(cT,tuv).rgb;c*=c;
#if NIVO<2
 vec3 m=texture(mT,tuv).rgb,n=texture(nT,tuv).rgb;float sj=dot(texture(sT,tuv).rgb,sw);
#else
 vec3 m=vec3(0.,.3,.9),n=vec3(0.);float sj=1.;
c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.25)*1.3;
#endif
 vec3 Ng=normalize(texture(noT,tuv).rgb*2.-1.);vec3 Nn=Ng;float nz=Ng.y;
 float tr=m.r,ro=m.g,ao=m.b,uu=smoothstep(.09,.23,n.b)*(1.-smoothstep(.36,.46,n.b));
#if NIVO<2
 gx=dFdx(wp);gy=dFdy(wp);W=pow(abs(Ng),vec3(5.));W/=W.x+W.y+W.z;W=max(W-PRAG,0.);W/=W.x+W.y+W.z;dn=vec3(0.);
 float n1=texture(t3,wp.xz/270.).b,n2=texture(t3,wp.xz/37.+.3).b,n0=texture(t3,wp.xz/1900.+.6).b;
 float K1=texture(t3,wp.xz/88.).r,K2=texture(t3,wp.zx/61.+.2).g;
 float bl=1.-smoothstep(LAK==1?350.:500.,LAK==1?1300.:2600.,D),bb=1.-smoothstep(LAK==1?40.:60.,LAK==1?190.:420.,D);
 float steep=mr(nz,.84,.62),kk=max(K1,K2)*.85+(n2-.5)*.9,kf=mr(kk+ro*.62+steep*1.25-.12,.62,.86);
 float sf=n.g*mr(nz,.70,.80);
 float rv=1.;
 if(kf>.01){rv=ov(tri(t0,115.,2.724,kf*.75),.75);
#if LAK
  if(D<3500.)
#endif
  rv*=ov(tri(t1,46.,2.641,kf*.65),.75);
  if(bl>.01)rv*=ov(tri(t0,21.,2.724,kf*bl*.6),.6*bl);
  if(bb>.01){rv*=ov(tri(t1,7.5,2.641,kf*bb*.6),.5*bb);
#if !LAK
  rv*=ov(tri(t0,2.3,2.724,kf*bb*.4),.45*bb);
#endif
  }
  rv*=.62+n1*.76;}
 vec3 rk=c*clamp(rv,.18,2.1);
 vec3 gr=vec3(.105,.118,.038)*(.35+n2*1.3)*(.55+n1*.9);gr=mix(c*vec3(1.06,1.,.92)*(.72+n2*.36+n1*.2),gr,mix(.22,.62,smoothstep(550.,1350.,wp.y))*(1.-uu));
 if(bb>.01){vec3 q=textureGrad(t3,wp.xz/5.1,gx.xz/5.1,gy.xz/5.1).rgb;gr*=1.+(q.b-.5)*1.5*bb*(1.-uu*.75);vec2 e=vec2(.004,0.);dn.xz+=(1.-kf)*bb*.7*vec2(q.b-textureGrad(t3,wp.xz/5.1+e,gx.xz/5.1,gy.xz/5.1).b,q.b-textureGrad(t3,wp.xz/5.1+e.yx,gx.xz/5.1,gy.xz/5.1).b)*6.;}
 kf*=1.-uu*.75;c=mix(gr,rk,kf);
 if(sf>.01){vec3 od=dn;dn=vec3(0.);float s1=tri(t2,9.,4.685,.20*bl);if(bb>.01)s1=mix(s1,s1*tri(t2,2.6,4.685,.14*bb)*2.2,bb);s1=mix(s1,texture(t3,wp.xz/23.).g*.45+texture(t3,wp.zx/47.).r*.35+.15,.45);c=mix(c,c*0.+texture(cT,tuv).rgb*texture(cT,tuv).rgb*(.42+s1*1.18)*(.7+n1*.6),sf);dn=mix(od,dn,sf);}
 c=mix(c,vec3(.022,.030,.012),tr*.75);
 // udaljena suma: krosnje kao tekstura
 float da=FIN>.5?max(smoothstep(RT*.72,RT*.96,D),.8*smoothstep(R1*.75,R1*1.35,D)):1.,tm=smoothstep(.30,.62,tr+(n2-.5)*.7)*da;
 if(tm>.01){vec3 b=vec3(.043,.056,.018),k=vec3(.019,.029,.0145),j=vec3(.026,.039,.016);vec3 kc=mix(b,k,clamp(n.r*2.,0.,1.));kc=mix(kc,j,smoothstep(.5,.75,n.r));
  float cr=mix(texture(t4,wp.xz/192.).r,texture(t4,wp.zx/139.+.4).r,smoothstep(.42,.58,texture(t3,wp.xz/640.).b))*2.2;float cd=mix(1.,cr,1.-smoothstep(1200.,4500.,D)*.8);cd=pow(cd,.8);kc*=cd*(.45+n1*.55+n0*.55)*.86;c=mix(c,kc,tm);dn*=1.-tm;vec2 e=vec2(1./512.*2.,0.);float cx=texture(t4,wp.xz/192.+e).r-texture(t4,wp.xz/192.-e).r,cz=texture(t4,wp.xz/192.+e.yx).r-texture(t4,wp.xz/192.-e.yx).r;dn.xz+=vec2(cx,cz)*tm*1.6*(1.-smoothstep(800.,3500.,D));}
 float l=dot(c,vec3(.21,.72,.07));c=max(mix(vec3(l),c,1.12)*1.05,0.);
 Nn=normalize(Ng-dn+Ng*dot(dn,Ng));
#endif
 float nl=max(dot(Nn,sun),0.)*smoothstep(-.05,.12,dot(Ng,sun));
 vec3 L=sunC*nl*sj+amb*(.55+.45*Nn.y)*mix(ao,1.,.12)+sunC*.09*(1.-ao*.4)*(.6-.4*Nn.y);
 float nis=smoothstep(.25,.65,sun.y),l1=clamp(.70+(dot(normalize(Ng+Nn*.35),sun)-sun.y)*mix(.42,1.02,nis),0.,1.)*mix(mix(.88,.74,nis),1.,sj)*mix(.80,1.,ao);l1*=1.-.10*tr;vec3 r=svj(l1,wp.y);
#if NIVO<2
 r*=mix(vec3(1.),SUM,smoothstep(.22,.60,tr));
#else
 {vec3 q=texture(cT,tuv).rgb;r*=mix(vec3(1.),SUM,smoothstep(.03,.12,(2.*q.g-q.r-q.b)/(q.r+q.g+q.b+.01)));}
#endif
 float iw=fwidth(wp.y),e1=abs(fract(wp.y/100.-.5)-.5)*100./max(iw,.001),e5=abs(fract(wp.y/500.-.5)-.5)*500./max(iw,.001);
 r=mix(r,vec3(.36,.45,.32),step(2.,wp.y)*max((1.-smoothstep(.4,1.4,e1))*(1.-smoothstep(12.,34.,iw))*.17,(1.-smoothstep(.5,1.7,e5))*(1.-smoothstep(50.,150.,iw))*.34));
#if NIVO<2
 r=mix(r,VODA,.9*smoothstep(.4,.6,n.b));
#endif
 r=mix(r,VODA,1.-smoothstep(.2,1.2,wp.y));
 o=vanS(r,wp);
#if NIVO>=0
 if(rOn>.01){vec2 q=(wp.xz-rB.xy)/rB.zw,q2=(wp.xz-rB2.xy)/rB2.zw;bool u=q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.;
  if(u||(q2.x>0.&&q2.y>0.&&q2.x<1.&&q2.y<1.)){vec2 e=u?textureLod(rT,q,0.).rg:textureLod(rT2,q2,0.).rg;float a=clamp(D*rPx*4.6,2.6,u?40.:260.),b=min(a+max(a*.38,.7),u?55.:285.),w=min(max(D*rPx*1.2,.02),u?4.:12.); // polje rute zna udaljenost samo do 60 m (daleko do 300 m)
      vec3 k=mix(vec3(.373,.863,.333),vec3(.090,.318,.169),smoothstep(-.0012,.0012,rP-e.y));
   o.rgb=mix(o.rgb,vec3(.090,.318,.169),.95*rOn*(1.-smoothstep(b-w,b+w,e.x)));
   o.rgb=mix(o.rgb,k,rOn*(1.-smoothstep(a-w,a+w,e.x)));
   float m=distance(wp.xz,rM.xy),R=clamp(D*rPx*11.,5.,600.)*rM.z,mw=max(D*rPx*1.2,.05);
   if(R>1.){o.rgb=mix(o.rgb,vec3(.106,.110,.090),1.-smoothstep(R-mw,R+mw,m));o.rgb=mix(o.rgb,vec3(1.),1.-smoothstep(R*.68-mw,R*.68+mw,m));}}}
#endif
}`;
const NOF=`precision highp float;uniform highp sampler2D hT;uniform float N,P;out vec4 o;in vec2 u;
void main(){ivec2 i=ivec2(u*N),m=ivec2(int(N)-1);
#define h(a,b) texelFetch(hT,clamp(i+ivec2(a,b),ivec2(0),m),0).r
 float x=(h(1,0)-h(-1,0))*2.+h(1,1)-h(-1,1)+h(1,-1)-h(-1,-1),z=(h(0,1)-h(0,-1))*2.+h(1,1)-h(1,-1)+h(-1,1)-h(-1,-1);
 o=vec4(normalize(vec3(-x/(8.*P),1.,-z/(8.*P)))*.5+.5,1.);}`;
const S=new THREE.Scene(),K=new THREE.PerspectiveCamera(40,1,2,420000),nivoi=[];
const ctl=new MapControls(K,R.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.minDistance=25;ctl.maxDistance=170000;ctl.maxPolarAngle=2.15;ctl.zoomToCursor=!mob;ctl.screenSpacePanning=false;
let Hd,MM;
const uG=(V,x,z)=>{const i=Math.floor((x-RX)/V.s),j=Math.floor((z-RZ)/V.s);return i<0||j<0||i>=V.n||j>=V.n?null:V.G[j*V.n+i]||null};
const dioNa=(x,z)=>uG(VR.f,x,z)||uG(VR.a,x,z);
function bil(d,n,u,v){const i=u|0,j=v|0,a=u-i,b=v-j,q=j*n+i;return(d[q]*(1-a)+d[q+1]*a)*(1-b)+(d[q+n]*(1-a)+d[q+n+1]*a)*b}
function visina(x,z){const D=dioNa(x,z)||uG(VR.b,x,z);if(D)return bil(D.H,DN,(x-D.x)/D.p+3.5,(z-D.z)/D.p+3.5);const u=Math.max(1,Math.min(2045,(x-RX)/120-.5)),v=Math.max(1,Math.min(2045,(z-RZ)/120-.5));return bil(Hd,2048,u,v)}
// ---- mreza jednog polja sa "suknjom" koja krije pukotine
function mreza(n){const V=[],I=[];const st=n+1;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)V.push(i/n,j/n,0);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*st+i;I.push(a,a+st,a+1,a+1,a+st,a+st+1)}
 const rub=[[i=>[i,0]],[i=>[n,i]],[i=>[n-i,n]],[i=>[0,n-i]]];for(const[f]of rub){const b=V.length/3;for(let i=0;i<=n;i++){const[x,y]=f(i);V.push(x/n,y/n,0,x/n,y/n,1)}for(let i=0;i<n;i++){const a=b+2*i;I.push(a,a+2,a+1,a+2,a+3,a+1)}}
 return[new Float32Array(V),new Uint16Array(I)]}
const MAXP=[700,420,1100];let geoP,geoI,ZAJT,koren;
function mrezaTerena(k,u,x,z,s_,n){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',geoP);g.setIndex(geoI);const ia=new THREE.InstancedBufferAttribute(new Float32Array(MAXP[k]*4),4);ia.setUsage(THREE.DynamicDrawUsage);g.setAttribute('inst',ia);g.instanceCount=0;
  const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,defines:{NIVO:k,LAK:mob?1:0,PRAG:mob?'.16':'.04'},vertexShader:TV,fragmentShader:TF,side:THREE.DoubleSide,uniforms:{...Z,...ZAJT,...u,org:{value:new THREE.Vector2(x,z)},S:{value:s_},N:{value:n},MR:{value:KV.MRE},FIN:{value:k==0?1:0}}});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=k+1;S.add(o);return{o,ia,g,m,n:0,max:MAXP[k]}}
function napraviTeren(T){const[P,I]=mreza(KV.MRE);geoP=new THREE.BufferAttribute(P,3);geoI=new THREE.BufferAttribute(I,1);koren=mrezaTerena(2,T,RX,RZ,RS,2048)}
// ---- normale iz visina, racuna kartica
const qS=new THREE.Scene(),qK=new THREE.Camera();
function visTex(a,n,P){const h=new THREE.DataTexture(a,n,n,THREE.RedFormat,THREE.FloatType);h.minFilter=h.magFilter=THREE.NearestFilter;h.needsUpdate=true;const rt=new THREE.WebGLRenderTarget(n,n,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,anisotropy:aniz});
  const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'in vec3 position;in vec2 uv;out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOF,uniforms:{hT:{value:h},N:{value:n},P:{value:P}}}),o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);o.frustumCulled=false;qS.add(o);R.setRenderTarget(rt);R.render(qS,qK);R.setRenderTarget(null);qS.remove(o);o.geometry.dispose();m.dispose();return{h,rt}}
// ---- ucitavanje dijelova: jedna datoteka = slika 2x2 (boja, maske, voda, sjene) + visine + zgrade
const slika_=()=>new Promise(r=>document.hidden||param.has('test')?setTimeout(r,0):requestAnimationFrame(()=>r()));let uToku=0;const ceka=new Set(),SL={colorSpaceConversion:'none',premultiplyAlpha:'none'};
const kljuc=q=>{const[t,i,j]=q.split('-');return[VR[t],+i,+j,t]};
async function ucitajDio(q){if(dio.has(q)||ceka.has(q))return;ceka.add(q);uToku++;const[V,i,j,vr]=kljuc(q);try{const bl=await uzmi(q,true),dv=new DataView(await bl.slice(0,8).arrayBuffer()),n1=dv.getUint32(4,true)+8,n2=n1+new DataView(await bl.slice(n1,n1+8).arrayBuffer()).getUint32(4,true)+8,ty={type:'image/webp'};
  const[A,h]=await Promise.all([createImageBitmap(new Blob([bl.slice(0,n1)],ty),SL),createImageBitmap(new Blob([bl.slice(n1,n2)],ty),SL)]);const zb=bl.size>n2+8?await bl.slice(n2).arrayBuffer():null;
  const L=DN*DN,H=new Float32Array(L);let d=piksele(h),M=null;for(let k=0;k<L;k++)H[k]=(d[k*4]*256+d[k*4+1])*.2;await slika_();
  if(!V.k){M=new Uint8Array(L*9);d=piksele(A);const W=DN*2;for(const[o,ox,oy]of[[0,DN,0],[3,0,DN],[6,DN,DN]]){for(let y=0;y<DN;y++){let a=((y+oy)*W+ox)*4,b=(y*DN)*9+o;for(let x=0;x<DN;x++,a+=4,b+=9){M[b]=d[a];M[b+1]=d[a+1];M[b+2]=d[a+2]}}await slika_()}}
  const m=16,c=(DN-8)/m,mmv=new Float32Array(m*m*2);for(let y=0;y<m;y++)for(let x=0;x<m;x++){let lo=1e9,hi=-1e9;for(let b=0;b<=c;b+=2)for(let a=0;a<=c;a+=2){const v=H[(y*c+b+4)*DN+x*c+a+4];if(v<lo)lo=v;if(v>hi)hi=v}mmv[(y*m+x)*2]=lo;mmv[(y*m+x)*2+1]=hi}
  const x=RX+i*V.s,z=RZ+j*V.s,rub=4*V.p,v=visTex(H,DN,V.p),u={hT:{value:v.h},noT:{value:v.rt.texture}},T=[];for(const[k,ox,oy]of[['cT',0,0],['mT',DN,0],['nT',0,DN],['sT',DN,DN]]){const t=tex(await createImageBitmap(A,ox,oy,DN,DN,SL));u[k]={value:t};T.push(t);R.initTexture(t);await slika_()}
  const g=mrezaTerena(V.k,u,x-rub,z-rub,DN*V.p,DN),D={q,V,vr,i,j,p:V.p,x,z,s:V.s,H,M,g,v,T,mm:mmv};if(zb)D.zg=zgrade(D,zb);dio.set(q,D);V.G[j*V.n+i]=D;preci();zadX=1e9;prljavo=Math.max(prljavo,20);if(!V.k)brisiStabla(D);
 }catch(e){console.warn('dio',q,e.message);ceka.add(q);setTimeout(()=>ceka.delete(q),8000);uToku--;return}uToku--;ceka.delete(q)}
function brisiStabla(D){for(const[k,p]of kom)if(p.x>=D.x&&p.x<D.x+D.s&&p.z>=D.z&&p.z<D.z+D.s){stabla.bris&&stabla.bris(p);kom.delete(k)}}
function pustiDio(D){dio.delete(D.q);D.V.G[D.j*D.V.n+D.i]=null;S.remove(D.g.o);D.g.g.setIndex(null);D.g.g.deleteAttribute('position');D.g.g.dispose();D.g.m.dispose();D.v.h.dispose();D.v.rt.dispose();D.T.forEach(t=>{t.dispose();t.image.close&&t.image.close()});if(D.zg){S.remove(D.zg);D.zg.geometry.dispose()}if(!D.V.k)brisiStabla(D);preci();zadX=1e9}
// polja iznad ucitanih finijih dijelova moraju se dijeliti
let PRE=new Set();const kod=(n,i,j)=>n*4194304+j*2048+i;
function preci(){PRE=new Set();for(const D of dio.values()){let n=D.V.n,i=D.i,j=D.j;while(n>1){n/=2;i>>=1;j>>=1;PRE.add(kod(n,i,j))}}}
const udalj=(V,i,j,x,z)=>{const a=RX+i*V.s,b=RZ+j*V.s;return Math.hypot(Math.max(a-x,0,x-a-V.s),Math.max(b-z,0,z-b-V.s))};
function potrebniDijelovi(){const c=K.position,vis=Math.max(0,c.y-visina(c.x,c.z)),T=[[c.x,c.z,1],[ctl.target.x,ctl.target.z,1]];K.getWorldDirection(_v);const l=Math.hypot(_v.x,_v.z)||1,ux=_v.x/l,uz_=_v.z/l;if(RR.otv&&RU)for(const k of[600,1500]){const f=RR.f+k*(RU.J.k||1)/RU.J.duzina;T.push([naRuti(RU.X,f),naRuti(RU.Y,f),1.1])}T.push([c.x+ux*2600,c.z+uz_*2600,1.15]);
 const uz=(V,vr,dom,T)=>{const L=[];for(const[x,z]of T){const r=Math.min(3,Math.ceil(dom/V.s)),a=Math.floor((x-RX)/V.s),b=Math.floor((z-RZ)/V.s);for(let j=b-r;j<=b+r;j++)for(let i=a-r;i<=a+r;i++){const q=vr+'-'+i+'-'+j;if(!IMA.has(q)||L.some(e=>e[1]==q))continue;let d=1e9;for(const[x,z,w]of T)d=Math.min(d,(udalj(V,i,j,x,z)+1)*w);if(d<dom)L.push([d,q])}}return L};
 const F=[];if(vis<(mob?9000:16000))F.push(...uz(VR.a,'a',(mob?5200:13000)+vis*.8,T));if(vis<2600)F.push(...uz(VR.f,'f',mob?1500:4200,T).map(([d,q])=>[d*1.3+700,q]));F.sort((a,b)=>a[0]-b[0]);
 const T2=[...T,[c.x+ux*16000,c.z+uz_*16000,1.2]],G=vis<60000?uz(VR.b,'b',(mob?30000:60000)+vis,T2):[];G.sort((a,b)=>a[0]-b[0]);
 return{F:F.slice(0,NAJF).map(q=>q[1]),G:G.slice(0,NAJB).map(q=>q[1])}}
const _v=new THREE.Vector3();let zadD=0;
function dijelovi(){const t=performance.now();if(t-zadD<250)return uToku>0;zadD=t;const{F,G}=potrebniDijelovi(),red=[G[0],F[0],F[1],...G.slice(1,3),...F.slice(2),...G.slice(3)];for(const q of red)if(q&&!dio.has(q)&&!ceka.has(q)&&uToku<2)ucitajDio(q);
 for(const[P,naj,k]of[[F,NAJF,0],[G,NAJB,1]]){const im=[...dio.values()].filter(D=>D.V.k==k);if(im.length>=naj){const c=K.position,v=im.filter(D=>!P.includes(D.q)).sort((a,b)=>udalj(b.V,b.i,b.j,c.x,c.z)-udalj(a.V,a.i,a.j,c.x,c.z));if(v.length&&(im.length>naj||P.some(q=>!dio.has(q))))pustiDio(v[0])}}return uToku>0}
// ---- zgrade: zidovi i krovovi iz tlocrta
let zgM;
function zgrade(D,buf){const d=new DataView(buf);if(d.getUint32(0,true)!=0x4152475a)return null;const n=d.getUint32(4,true),P=[],N=[],C=[],I=[];let o=8;const r=rnd(D.i*977+D.j);
 const W=[[.50,.47,.41],[.43,.40,.34],[.54,.52,.49],[.42,.36,.29],[.38,.37,.355],[.50,.42,.32]];
 for(let k=0;k<n;k++){const m=d.getUint8(o),hv=d.getUint8(o+1)/4,z0=d.getUint16(o+2,true)/10;o+=4;let X=[],Y=[];for(let i=0;i<m;i++){X.push(d.getInt16(o,true)/4);Y.push(d.getInt16(o+2,true)/4);o+=4}
  let ar=0;for(let i=0;i<m;i++){const j=(i+1)%m;ar+=X[i]*Y[j]-X[j]*Y[i]}if(ar<0){X.reverse();Y.reverse();ar=-ar}ar/=2;
  const a=Math.max(0,Math.min(DN-1,(X[0]/D.p+4)|0)),b=Math.max(0,Math.min(DN-1,(Y[0]/D.p+4)|0)),e=(b*DN+a)*9,s0=D.M[e+6],s1=D.M[e+7],s2=D.M[e+8],w=W[(r()*6)|0],sv=.85+r()*.25,g0=D.H[Math.max(0,Math.min(DN-1,(Y.reduce((a,b)=>a+b,0)/m/D.p+4)|0))*DN+Math.max(0,Math.min(DN-1,(X.reduce((a,b)=>a+b,0)/m/D.p+4)|0))],z1=ar<450&&hv>10.5?Math.max(z0+5,Math.min(z0+hv,g0+7)):z0+hv;
  const kosi=m==4&&ar<420,cr=ar<700?[.27+r()*.10,.115+r()*.045,.065+r()*.025]:[.30,.295,.285];
  const T=(x,y,z,u,v,c,t)=>{P.push(x,y,z);N.push(u,v);C.push(Math.min(255,c[0]*255*sv),Math.min(255,c[1]*255*sv),Math.min(255,c[2]*255*sv),t,s0,s1,s2,0);return P.length/3-1};
  for(let i=0;i<m;i++){const j=(i+1)%m,l=Math.hypot(X[j]-X[i],Y[j]-Y[i]),q=T(X[i],z0,Y[i],0,0,w,255);T(X[j],z0,Y[j],l,0,w,255);T(X[i],z1,Y[i],0,z1-z0,w,255);T(X[j],z1,Y[j],l,z1-z0,w,255);I.push(q,q+1,q+2,q+1,q+3,q+2)}
  if(kosi){const l0=Math.hypot(X[1]-X[0],Y[1]-Y[0]),l1=Math.hypot(X[2]-X[1],Y[2]-Y[1]),g=l0>=l1?0:1,i=[g,g+1,g+2,(g+3)%4],rh=Math.min(Math.min(l0,l1)*.32,3.2)+z1,A=[(X[i[1]]+X[i[2]])/2,(Y[i[1]]+Y[i[2]])/2],B_=[(X[i[3]]+X[i[0]])/2,(Y[i[3]]+Y[i[0]])/2];
   let q=T(X[i[0]],z1,Y[i[0]],0,0,cr,0);T(X[i[1]],z1,Y[i[1]],0,0,cr,0);T(A[0],rh,A[1],0,0,cr,0);T(B_[0],rh,B_[1],0,0,cr,0);I.push(q,q+1,q+2,q,q+2,q+3);q=T(X[i[2]],z1,Y[i[2]],0,0,cr,0);T(X[i[3]],z1,Y[i[3]],0,0,cr,0);T(B_[0],rh,B_[1],0,0,cr,0);T(A[0],rh,A[1],0,0,cr,0);I.push(q,q+1,q+2,q,q+2,q+3);
   q=T(X[i[1]],z1,Y[i[1]],0,0,w,0);T(X[i[2]],z1,Y[i[2]],0,0,w,0);T(A[0],rh,A[1],0,0,w,0);I.push(q,q+1,q+2);q=T(X[i[3]],z1,Y[i[3]],0,0,w,0);T(X[i[0]],z1,Y[i[0]],0,0,w,0);T(B_[0],rh,B_[1],0,0,w,0);I.push(q,q+1,q+2)}
  else{const q=P.length/3;for(let i=0;i<m;i++)T(X[i],z1,Y[i],0,0,cr,0);if(m==4)I.push(q,q+1,q+2,q,q+2,q+3);else for(const t of THREE.ShapeUtils.triangulateShape(X.map((x,i)=>new THREE.Vector2(x,Y[i])),[]))I.push(q+t[0],q+t[1],q+t[2])}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('zu',new THREE.BufferAttribute(new Float32Array(N),2));const ib=new THREE.InterleavedBuffer(new Uint8Array(C),8);g.setAttribute('zc',new THREE.InterleavedBufferAttribute(ib,4,0,true));g.setAttribute('zs',new THREE.InterleavedBufferAttribute(ib,4,4,true));g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));g.computeBoundingSphere();
 if(!zgM)zgM=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:Z,vertexShader:ZAJ+`uniform mat4 modelMatrix,viewMatrix,projectionMatrix;in vec3 position;in vec2 zu;in vec4 zc,zs;out vec3 wp;out vec2 u;out vec4 c;out float sj;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;u=zu;c=zc;sj=dot(zs.rgb,sw);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:ZAJ+`in vec3 wp;in vec2 u;in vec4 c;in float sj;out vec4 o;void main(){vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(N,kam-wp)<0.)N=-N;vec3 k=c.rgb;float D=distance(wp,kam);
  if(c.a>.5){vec2 f=fract(u/vec2(2.9,3.0)),w=fwidth(u)/2.9+.02;float p=smoothstep(.30-w.x,.30+w.x,f.x)*(1.-smoothstep(.70-w.x,.70+w.x,f.x))*smoothstep(.34-w.y,.34+w.y,f.y)*(1.-smoothstep(.80-w.y,.80+w.y,f.y));k=mix(k,vec3(.07,.09,.11),p*.85*(1.-smoothstep(500.,1500.,D)));k*=.72+.28*smoothstep(0.,4.,u.y);}k=vec3(dot(k,vec3(.333)));
  vec3 L=sunC*max(dot(N,sun),0.)*sj+amb*(.6+.4*N.y)*.95+sunC*.06;float l=clamp(.60+(dot(N,sun)-.35)*.62,0.,1.)*mix(.7,1.,sj)*(c.a>.5?mix(.62,1.,smoothstep(.05,.30,k.r)):.92);o=vanS(svj(l,0.),wp);}`});
 const m=new THREE.Mesh(g,zgM);m.position.set(D.x,0,D.z);m.updateMatrixWorld();S.add(m);return m}
// ---- izbor polja (quadtree)
const fr=new THREE.Frustum(),pm=new THREE.Matrix4(),bx=new THREE.Box3();let brojPolja=0;
function granice(){MM=new Float32Array(64*64*2);for(let j=0;j<64;j++)for(let i=0;i<64;i++){let lo=1e9,hi=-1e9;for(let y=0;y<=32;y++)for(let x=0;x<=32;x++){const h=Hd[Math.min(2047,j*32+y)*2048+Math.min(2047,i*32+x)];if(h<lo)lo=h;if(h>hi)hi=h}MM[(j*64+i)*2]=lo;MM[(j*64+i)*2+1]=hi}}
function mm(D,x,z,s){const n=D?16:64,A=D?D.mm:MM,c=(D?D.s:RS)/n,X=D?D.x:RX,Zz=D?D.z:RZ,i0=Math.max(0,Math.floor((x-X)/c+.01)),j0=Math.max(0,Math.floor((z-Zz)/c+.01)),i1=Math.min(n-1,Math.max(i0,Math.ceil((x+s-X)/c-.01)-1)),j1=Math.min(n-1,Math.max(j0,Math.ceil((z+s-Zz)/c-.01)-1));let lo=1e9,hi=-1e9;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=(j*n+i)*2;lo=Math.min(lo,A[q]);hi=Math.max(hi,A[q+1])}return D?[lo-10,hi+10]:[lo-120,hi+160]}
function polja(){K.updateMatrixWorld();pm.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse);fr.setFromProjectionMatrix(pm);const sve=[koren];for(const D of dio.values())sve.push(D.g);for(const g of sve)g.r=[];const c=K.position;
 const f=(x,z,s,n,i,j)=>{const X=x+s/2,Zz=z+s/2;let D=s<=3840?uG(VR.f,X,Zz):null;if(!D&&s<=7680)D=uG(VR.a,X,Zz);if(!D&&s<=30720)D=uG(VR.b,X,Zz);const[lo,hi]=mm(D,x,z,s);bx.min.set(x,lo-s*.05,z);bx.max.set(x+s,hi,z+s);if(!fr.intersectsBox(bx))return;
  const mora=n<=64&&PRE.has(kod(n,i,j)),d=bx.distanceToPoint(c),naj=D?D.V.naj:3840;
  if(mora||(s>naj/(D&&!D.V.k&&!mob?2:1)&&d<s*KV.K)){const h=s/2,m=n*2,a=i*2,b=j*2;f(x,z,h,m,a,b);f(x+h,z,h,m,a+1,b);f(x,z+h,h,m,a,b+1);f(x+h,z+h,h,m,a+1,b+1);return}
  (D?D.g:koren).r.push([x,z,s,Math.hypot(X-c.x,Zz-c.z)])};
 f(RX,RZ,RS,1,0,0);brojPolja=0;for(const g of sve){g.r.sort((a,b)=>a[3]-b[3]);const n=Math.min(g.max,g.r.length),a=g.ia.array;for(let i=0;i<n;i++){a[i*4]=g.r[i][0];a[i*4+1]=g.r[i][1];a[i*4+2]=g.r[i][2]}g.g.instanceCount=n;g.o.visible=n>0;g.ia.needsUpdate=true;brojPolja+=n}
 for(const D of dio.values())if(D.zg)D.zg.visible=udalj(D.V,D.i,D.j,c.x,c.z)<(mob?5000:11000)&&c.y<(mob?6000:12000)}
// ---- nebo
function nebo(t){const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthWrite:false,depthTest:true,side:THREE.BackSide,uniforms:{...Z,nT:{value:t}},
 vertexShader:'precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec3 v;void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*1000.,1.);gl_Position.z=gl_Position.w*.9999999;}',
 fragmentShader:ZAJ+`uniform sampler2D nT;in vec3 v;out vec4 o;void main(){vec3 d=normalize(v);float az=atan(d.x,-d.z),sa=atan(sun.x,-sun.z);float u=.594970703125+(az-sa)/6.2831853;vec2 q=vec2(u,(.5-asin(clamp(d.y,-1.,1.))/3.14159265)*1.92);
  vec3 c=pow(textureLod(nT,vec2(q.x,min(q.y,.98)),0.).rgb,vec3(2.2))*3.*.86;c*=vec3(.92,1.02,1.05);c=mix(hz*.62,c,smoothstep(-.03,.24,d.y));float g=max(dot(d,sun),0.);c+=sunC*(.35*pow(g,24.)+.12*pow(g,5.))*(1.-.6*sun.y);o=vec4(mix(PZ,vec3(.70,.785,.875),smoothstep(.02,.75,d.y)),1.);}`});
 const o=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);o.frustumCulled=false;o.renderOrder=9;S.add(o)}
// ---- stabla i kamenje
const CH=120,kom=new Map(),red=[];let drvM,kamM,kvad,kamG;
const HC=[5.61,6.16,6.69,8.85,.9],SZ=[16.15,16.91,15.38,19.75,7.22];
function rnd(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function uz(D,x,z,c){const i=Math.max(0,Math.min(DN-1,((x-D.x)/D.p+4)|0)),j=Math.max(0,Math.min(DN-1,((z-D.z)/D.p+4)|0));return D.M[(j*DN+i)*9+c]/255}
function pripremiStabla(at){kvad=new THREE.PlaneGeometry(2,2);const zaj=ZAJ+'uniform vec2 org;';
 drvM=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,alphaToCoverage:!mob,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,uniforms:{...Z,aT:{value:at},HC:{value:HC},SZ:{value:SZ}},
 vertexShader:ZAJ+`uniform mat4 viewMatrix,projectionMatrix;uniform float HC[5],SZ[5],rOn;uniform sampler2D rT;uniform vec4 rB;
 float dr(vec2 p){vec2 q=(p-rB.xy)/rB.zw;return q.x<0.||q.y<0.||q.x>1.||q.y>1.?60.:textureLod(rT,q,0.).r;}
 in vec3 position;in vec4 ip,id;out vec2 q,uvA;out vec3 wp,n;out float sj,ni,ao;
 void main(){int r=int(id.x+.5);float d=distance(kam,ip.xyz),s=ip.w*(1.-smoothstep(RT*.80,RT*.99,d+id.y*RT*.12));
 if(rOn>.5&&kam.y>ip.y+30.){ // stablo koje zaklanja stazu iz ovog ugla se spusti
  float m=60.;for(int i=1;i<=4;i++){float hh=HC[r]*2.*ip.w*float(i)*.27;vec2 e=(ip.xz-kam.xz)*hh/max(kam.y-ip.y-hh,8.);float l=length(e);e*=min(1.,130./max(l,.01));m=min(m,min(dr(ip.xz+e),dr(ip.xz+e*.5)));}
  s*=smoothstep(4.,13.,m-min(d*.004,6.)-1.5);}
 vec3 c=ip.xyz+vec3(0.,HC[r]*s,0.),v=normalize(kam-c);
 float e=degrees(asin(clamp(v.y,-1.,1.)))+(id.y-.5)*9.;float k=e<12.5?0.:e<37.5?1.:e<60.?2.:e<80.?3.:4.;vec3 rt=normalize(cross(vec3(0.,1.,0.),v)),up=cross(v,rt);
 q=position.xy;wp=c+(rt*q.x+up*q.y)*SZ[r]*.5*s;float mx=fract(id.y*7.)<.5?-1.:1.;uvA=(vec2(k,float(r))+vec2(q.x*mx,-q.y)*.495+.5)/5.;n=normalize(vec3(0.,.55,0.)+rt*q.x*1.3+up*q.y*.9+v*.45);
 sj=dot(fract(id.z*vec3(1.,1./256.,1./65536.))*vec3(1.004),sw);ni=.72+.56*id.y;ao=id.w;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:ZAJ+`uniform sampler2D aT;in vec2 q,uvA;in vec3 wp,n;in float sj,ni,ao;out vec4 o;void main(){vec4 t=texture(aT,uvA);float lod=max(0.,log2(max(length(dFdx(uvA)),length(dFdy(uvA)))*1280.));float a=t.a*(1.+lod*.28);if(a<.45)discard;vec3 c=pow(t.rgb,vec3(2.2))*vec3(.60,.52,.56)*ni;
 float nl=dot(normalize(n),sun),w=max(nl*.75+.25,0.)*.95+pow(max(dot(normalize(wp-kam),sun),0.),3.)*.35;vec3 L=sunC*w*sj+amb*(.45+.55*smoothstep(-.6,.6,q.y))*ao*1.1;float l=clamp(.44+(nl*sj)*.34+q.y*.12+(ni-1.)*.22+(dot(t.rgb,vec3(.333))-.35)*.9,0.,1.)*mix(.78,1.,ao);o=vanS(mix(svj(l,0.)*vec3(.86,.96,.81),vec3(.72,.80,.67),.25),wp);o.a=clamp((a-.45)/max(fwidth(a),.0001)+.5,0.,1.);}`});
 kamG=new THREE.IcosahedronGeometry(.5,1);{const p=kamG.attributes.position,r=rnd(5),pl=[...Array(9)].map(()=>[new THREE.Vector3(r()-.5,r()-.5,r()-.5).normalize(),.26+r()*.14]),v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);for(const[n,k]of pl){const e=v.dot(n)-k;if(e>0)v.addScaledVector(n,-e)}p.setXYZ(i,v.x*1.25,v.y*.8,v.z)}kamG.computeVertexNormals()}
 kamM=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,uniforms:Z,vertexShader:ZAJ+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position,normal;in vec4 ip,id;out vec3 wp,n;out float sj,ni,ao;void main(){float a=id.y*6.28,c=cos(a),s=sin(a);mat3 R=mat3(c,0.,s,0.,1.,0.,-s,0.,c);float k=ip.w*(1.-smoothstep(RT*.24,RT*.34,distance(kam,ip.xyz)));wp=ip.xyz+R*position*k;n=R*normal;sj=dot(fract(id.z*vec3(1.,1./256.,1./65536.))*vec3(1.004),sw);ni=id.x;ao=id.w;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:ZAJ+`in vec3 wp,n;in float sj,ni,ao;out vec4 o;void main(){vec3 N=normalize(n);vec3 L=sunC*max(dot(N,sun),0.)*sj+amb*(.55+.45*N.y)*ao;o=vanS(svj(clamp(.62+(dot(N,sun)-.5)*.6,0.,1.)*mix(.7,1.,sj)*mix(.8,1.,ao)*ni,wp.y),wp);}`})}
// ---- ruta: polje udaljenosti (m) i predjenog puta, iz stvarne staze
let RU=null;
function doRute(x,z){if(!RU)return 1e9;const i=((x-RU.x)/RU.p)|0,j=((z-RU.z)/RU.p)|0;return i<0||j<0||i>=RU.w||j>=RU.h?1e9:THREE.DataUtils.fromHalfFloat(RU.d[(j*RU.w+i)*2])}
// polje udaljenosti za dio staze unutar okvira (x0,z0) w*h celija od p metara
function polje(X,Y,x0,z0,w,h,p,m){const D=new Float32Array(w*h).fill(m),F=new Float32Array(w*h),n=X.length-1,x1=x0+w*p,z1=z0+h*p;
 for(let k=0;k<n;k++){const ax=X[k],ay=Y[k],bx=X[k+1],by=Y[k+1];if(Math.max(ax,bx)<x0-m||Math.min(ax,bx)>x1+m||Math.max(ay,by)<z0-m||Math.min(ay,by)>z1+m)continue;const ux=bx-ax,uy=by-ay,l=ux*ux+uy*uy||1e-6,i0=Math.max(0,((Math.min(ax,bx)-m-x0)/p)|0),i1=Math.min(w-1,((Math.max(ax,bx)+m-x0)/p)|0),j0=Math.max(0,((Math.min(ay,by)-m-z0)/p)|0),j1=Math.min(h-1,((Math.max(ay,by)+m-z0)/p)|0);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=x0+(i+.5)*p,y=z0+(j+.5)*p,t=Math.max(0,Math.min(1,((x-ax)*ux+(y-ay)*uy)/l)),e=Math.hypot(x-ax-ux*t,y-ay-uy*t),q=j*w+i;if(e<D[q]){D[q]=e;F[q]=(k+t)/n}}}
 const H=new Uint16Array(w*h*2);for(let i=0;i<w*h;i++){H[i*2]=THREE.DataUtils.toHalfFloat(D[i]);H[i*2+1]=THREE.DataUtils.toHalfFloat(F[i])}const t=new THREE.DataTexture(H,w,h,THREE.RGFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return{t,H}}
const okvir=A=>{let a=1e9,b=-1e9;for(const v of A){if(v<a)a=v;if(v>b)b=v}return[a,b]};
function prozor(){const N=mob?1500:2200,r=RU,W=Math.max(2.5*N,r.J.k*4300),p=Math.min(6,W/N),s=N*p,cx=r.sve?r.cs[0]:naRuti(r.X,RR.f),cy=r.sve?r.cs[1]:naRuti(r.Y,RR.f);r.x=cx-s/2;r.z=cy-s/2;r.p=p;r.w=r.h=N;r.sr=[cx,cy];r.pol=s/2;const q=polje(r.X,r.Y,r.x,r.z,N,N,p,60);r.d=q.H;Z.rT.value&&Z.rT.value.dispose();Z.rT.value=q.t;Z.rB.value.set(r.x,r.z,s,s)}
function pripremiRutu(J){const n=J.t.length/2,X=new Float32Array(n),Y=new Float32Array(n);for(let i=0;i<n;i++){X[i]=J.t[i*2];Y[i]=J.t[i*2+1]}const T=(A,o)=>{const r=new Float32Array(A.length/3);for(let i=0;i<r.length;i++)r[i]=A[i*3+o];return r};
 RU={J,X,Y,cx:T(J.kam,0),ch:T(J.kam,1),cz:T(J.kam,2),lx:T(J.gl,0),ly:T(J.gl,1),lz:T(J.gl,2)};const[a,b]=okvir(X),[c,d]=okvir(Y),e=Math.max(b-a,d-c)+1600,p=e/(mob?900:1300),w=Math.ceil(e/p);RU.cs=[(a+b)/2,(c+d)/2];RU.sve=e-1200<(mob?1500:2200)*2.5;
 const q=polje(X,Y,RU.cs[0]-e/2,RU.cs[1]-e/2,w,w,p,Math.max(300,p*3));Z.rT2.value&&Z.rT2.value.dispose();Z.rT2.value=q.t;Z.rB2.value.set(RU.cs[0]-e/2,RU.cs[1]-e/2,w*p,w*p);RR.f=0;prozor()}
const naRuti=(A,f)=>{const n=A.length-1,v=Math.max(0,Math.min(1,f))*n,i=Math.min(n-1,v|0);return A[i]+(A[i+1]-A[i])*(v-i)};
function komad(i,j,rijetko){const x0=i*CH,z0=j*CH,r=rnd(i*73856093^j*19349663),A=[],D=[],A2=[],D2=[],g=KV.razmak*(rijetko?1.75:1),skale=Math.pow(g/4.3,.62);let hi=-1e9,lo=1e9;
 const Q_=dioNa(x0+CH/2,z0+CH/2);if(Q_){
 const pak=(x,z)=>Math.round(uz(Q_,x,z,6)*255)/256+Math.round(uz(Q_,x,z,7)*255)+Math.round(uz(Q_,x,z,8)*255)*256;
 for(let a=0;a<CH;a+=g)for(let b=0;b<CH;b+=g){const x=x0+a+(r()-.5)*g*.96,z=z0+b+(r()-.5)*g*.96,jx=x+(r()-.5)*9,jz=z+(r()-.5)*9,t=uz(Q_,jx,jz,0),ro=uz(Q_,x,z,1),h=visina(x,z);let p=0;if(t>.12){const s=Math.min(1,t*1.4);p=s*s*(3-2*s)}p+=Math.max(0,.05*(1-t*3))*(1-ro)+.012*ro;if(h>1750)p*=.55;
  if(r()>p||uz(Q_,x,z,5)>.36||(t<.3&&uz(Q_,x,z,5)>.15)||doRute(x,z)<11){r();r();r();continue}const v=uz(Q_,x,z,3),u=r();const kl=(v>.5&&u<v+.15)||(h>1450&&t<.2&&u<.8),ce=!kl&&u<Math.min(v,.5)*2;const alt=Math.min(1,Math.max(0,(h-1250)/500));const vr=kl?4:ce?(r()<.5?2:3):(r()<.5?0:1);let s=(.62+r()*.58)*(kl?1.25:1-.45*alt)*(t<.3?.42:1)*skale;const sl=Math.abs(visina(x+3,z)-visina(x-3,z))+Math.abs(visina(x,z+3)-visina(x,z-3));if(sl>14||(vr<2&&h>1780))continue;
  A.push(x,h-.3*s,z,s);D.push(vr,r(),pak(x,z),uz(Q_,x,z,2));if(h>hi)hi=h;if(h<lo)lo=h}
 const kn=rijetko?0:mob?260:900;for(let q=0;q<kn;q++){const x=x0+r()*CH,z=z0+r()*CH,sc=uz(Q_,x,z,4),ro=uz(Q_,x,z,1),t=uz(Q_,x,z,0);if(t>.4||r()>sc*.9+ro*.13+.02||doRute(x,z)<5)continue;const h=visina(x,z),s=Math.min(.55*Math.pow(r()+.001,-.42),6);A2.push(x,h+s*.12,z,s);D2.push(.75+r()*.5,r(),pak(x,z),uz(Q_,x,z,2));if(h>hi)hi=h;if(h<lo)lo=h}}
 const G=(base,a,d,m)=>{if(!a.length)return null;const g=new THREE.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);if(base.attributes.normal)g.setAttribute('normal',base.attributes.normal);g.setAttribute('ip',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('id',new THREE.InstancedBufferAttribute(new Float32Array(d),4));g.instanceCount=a.length/4;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+CH/2,(hi+lo)/2+5,z0+CH/2),Math.hypot(CH*.71,(hi-lo)/2+20));const o=new THREE.Mesh(g,m);S.add(o);return o};
 return{r:rijetko,s:G(kvad,A,D,drvM),k:G(kamG,A2,D2,kamM),n:A.length/4,x:x0+CH/2,z:z0+CH/2,h:(hi+lo)/2>-1e8?(hi+lo)/2:visina(x0+CH/2,z0+CH/2)}}
let zadX=1e9,zadZ=1e9,zadY=1e9;
function stabla(sve){const c=K.position,R_=KV.RT;if(Math.hypot(c.x-zadX,c.z-zadZ,c.y-zadY)>35){zadX=c.x;zadZ=c.z;zadY=c.y;red.length=0;const n=Math.ceil(R_/CH)+1,ci=Math.floor(c.x/CH),cj=Math.floor(c.z/CH);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const x=(ci+i+.5)*CH,z=(cj+j+.5)*CH,d=Math.hypot(x-c.x,z-c.z,Math.max(0,c.y-visina(x,z)-60));if(d<R_+CH*.7&&dioNa(x,z)){const rj=d>KV.R1,q=kom.get((ci+i)+','+(cj+j));if(!q||(q.r!=rj&&Math.abs(d-KV.R1)>60))red.push([d,ci+i,cj+j,rj])}}red.sort((a,b)=>b[0]-a[0]);
  const bris=q=>{for(const o of[q.s,q.k])if(o){S.remove(o);o.geometry.setIndex(null);o.geometry.deleteAttribute('position');o.geometry.deleteAttribute('normal');o.geometry.dispose()}};stabla.bris=bris;for(const[k,q]of kom)if(Math.hypot(q.x-c.x,q.z-c.z,Math.max(0,c.y-q.h-60))>R_+CH*1.8){bris(q);kom.delete(k)}}
 let n=0;const t=performance.now();while(red.length&&(sve||(performance.now()-t<(mob?5:7)&&n<6))){const[,i,j,rj]=red.pop(),k=i+','+j,st=kom.get(k);if(!st||st.r!=rj){kom.set(k,komad(i,j,rj));if(st)stabla.bris(st);n++}}return red.length>0||n>0}
// ---- pogledi
let let_=null;const mirno=matchMedia('(prefers-reduced-motion:reduce)').matches;
function idi(p,odmah){const o=innerWidth/innerHeight,c=new THREE.Vector3(...p[2]),k=new THREE.Vector3(...p[1]),f=param.has('kadar')?p[3]:o<1?Math.min(62,p[3]*1.4):p[3];if(o<1&&p[1][1]>40000)k.sub(c).multiplyScalar(1.12).add(c);if(odmah||mirno){K.position.copy(k);ctl.target.copy(c);K.fov=f;K.updateProjectionMatrix();zadX=1e9;prljavo=40;let_=null}else{const d=K.position.distanceTo(k);let_={t:0,k0:K.position.clone(),c0:ctl.target.clone(),f0:K.fov,k,c,f,tr:Math.min(7.5,3.2+d/14000)}}}
let dob=1,dobA=null;function svjetlo(i){dobA={t:0,a:{sun:Z.sun.value.clone(),sunC:Z.sunC.value.clone(),amb:Z.amb.value.clone(),hz:Z.hz.value.clone(),sw:Z.sw.value.clone(),ton:Z.ton.value.clone(),e:Z.eks.value},b:DOBA[i],i};dob=i;[...$('svjetlo').children].forEach((b,j)=>b.setAttribute('aria-pressed',j==i));prljavo=60}
function korakSvjetla(dt){if(!dobA)return;dobA.t=Math.min(1,dobA.t+dt/1.4);const u=dobA.t*dobA.t*(3-2*dobA.t),a=dobA.a,b=dobA.b,L=(q,v)=>Z[q].value.copy(a[q]).lerp(v,u);L('sun',smjer(b));Z.sun.value.normalize();L('sunC',V3(b.s));L('amb',V3(b.a));L('hz',V3(b.h));L('ton',V3(b.t));L('sw',new THREE.Vector3(+(dobA.i==0),+(dobA.i==1),+(dobA.i==2)));Z.eks.value=a.e+(b.e-a.e)*u;prljavo=10;if(dobA.t>=1)dobA=null}
// ---- pokretanje rute
const RR={otv:false,izb:false,igra:false,f:0,br:1,krug:0};
const kamRute=f=>({k:new THREE.Vector3(naRuti(RU.cx,f),naRuti(RU.ch,f),naRuti(RU.cz,f)),c:(()=>{const k=RU.J.k,a=f+(mob?12:70)*k/RU.J.duzina,v=new THREE.Vector3(naRuti(RU.lx,a),naRuti(RU.ly,a)+(mob?-14:22)*k,naRuti(RU.lz,a));return v})()});
const FR=()=>innerWidth/innerHeight<1?56:44;
function doKamere(f,posl,brzo){const q=kamRute(f);let_={t:0,k0:K.position.clone(),c0:ctl.target.clone(),f0:K.fov,k:q.k,c:q.c,f:FR(),tr:brzo||2.6,posl}}
function znak(){const f=RR.f;Z.rP.value=f>=1?1.01:f;Z.rM.value.set(naRuti(RU.X,f),naRuti(RU.Y,f),RR.otv?1:0);const J=RU.J,h=naRuti(J.hp,f);if(!RU.sve&&Math.max(Math.abs(naRuti(RU.X,f)-RU.sr[0]),Math.abs(naRuti(RU.Y,f)-RU.sr[1]))>RU.pol*.5)prozor();$('rkm').textContent=(f*J.duzina/1000).toFixed(1).replace('.',',')+' km';$('rh').textContent=Math.round(h).toLocaleString('de-DE')+' m';const t=J.tezina.find(q=>f*J.duzina<=q[1])||J.tezina.at(-1);$('rt').textContent=[J.v=='pjes'?'Težina nije upisana':'','Pješačka staza','Planinska staza','Zahtjevna staza','Alpinski dio, teško'][t[2]];$('rt').className=t[2]>2?'jako':'';const cp=J.cp.find(c=>Math.abs(c.f-f)*J.duzina<170);if(cp){$('rt').textContent=cp.n+', '+cp.t.toLowerCase();$('rt').className=''}$('klizac').value=Math.round(f*1000);$('klizac').setAttribute('aria-valuetext',$('rkm').textContent+', '+$('rh').textContent);$('pk').setAttribute('x2',f*1000);$('pk').setAttribute('x1',f*1000);$('pd').setAttribute('width',f*1000);prljavo=Math.max(prljavo,6)}
function dugme(){$('kreni').textContent=RR.igra?'Pauza':RR.f>=1?'Ispočetka':RR.f>0?'Nastavi':'Kreni'}
function kreni(){if(RR.f>=1){RR.f=0;znak()}RR.krug=0;RR.igra=false;doKamere(RR.f,()=>{RR.igra=true;dugme()});RR.igra=true;dugme()}
function stani(){RR.igra=false;RR.krug=0;dugme()}
function ocisti(){for(const q of kom.values())stabla.bris(q);kom.clear();zadX=1e9}
let cekaR=false;async function otvoriRutu(i=0){if(cekaR)return;cekaR=true;const g=$('lista').querySelector('[data-i="'+i+'"]');g&&g.setAttribute('aria-busy','true');let J;try{J=await fetch(B+'../r/'+PLAN.rute[i].id+'.json').then(r=>{if(!r.ok)throw 0;return r.json()})}catch(e){$('gr').textContent='Ruta se nije učitala. Provjeri vezu i dodirni je ponovo.';return}finally{cekaR=false;g&&g.removeAttribute('aria-busy')}$('gr').textContent='';pripremiRutu(J);popuniPlocu();ocisti();RR.izb=false;D3.classList.remove('izb');$('izbor').hidden=true;RR.otv=true;natpisi();Z.rOn.value=1;D3.classList.add('ruta');$('ploca').hidden=false;znak();dugme();doKamere(0);$('kreni').focus({preventScroll:true})}
function zatvoriRutu(){stani();RR.otv=false;RR.f=0;Z.rM.value.z=0;Z.rP.value=0;D3.classList.remove('ruta');$('ploca').hidden=true;Z.rOn.value=0;RU=null;ocisti();natpisi();prljavo=20}
function izbor(on){RR.izb=on;$('izbor').hidden=!on;D3.classList.toggle('ruta',on||RR.otv);D3.classList.toggle('izb',on);if(on)$('izbor').querySelector('button').focus({preventScroll:true})}
function korakRute(dt){if(RR.krug){RR.krug+=dt;const a=RR.a0+RR.krug*.10,r=RR.r;ctl.target.copy(RR.c);K.position.set(RR.c.x+Math.cos(a)*r,Math.max(RR.y,visina(RR.c.x+Math.cos(a)*r,RR.c.z+Math.sin(a)*r)+30),RR.c.z+Math.sin(a)*r);prljavo=6;return}
 if(!RR.igra||let_)return;RR.f+=dt*RR.br/(RU.J.duzina<10800?Math.max(50,RU.J.duzina/90):Math.min(300,120+(RU.J.duzina-10800)/450));if(RR.f>=1){RR.f=1;znak();RR.igra=false;dugme();if(!mirno){RR.c=ctl.target.clone();const d=K.position.clone().sub(RR.c);RR.r=Math.hypot(d.x,d.z);RR.a0=Math.atan2(d.z,d.x);RR.y=K.position.y;RR.krug=.001}return}
 const q=kamRute(RR.f);K.position.copy(q.k);ctl.target.copy(q.c);znak()}
const br1=v=>String(v).replace('.',',');let PLAN;
function popuniPlocu(){const J=RU.J;$('rime').textContent=J.ime;$('rinfo').textContent=`${br1(J.km)} km, uspon ${J.up.toLocaleString('de-DE')} m, oko ${br1(J.sati)} h, ${J.tez}`;$('rnap').textContent=J.nap||'';$('rnap').hidden=!J.nap;
 const lo=Math.min(...J.hp)-60,hi=Math.max(...J.hp)+40,y=v=>(100-(v-lo)/(hi-lo)*100).toFixed(1),d=J.hp.map((v,i)=>i%3&&i<J.hp.length-1?'':`${(i/(J.hp.length-1)*1000).toFixed(1)},${y(v)}`).filter(Boolean).join(' L');$('pp').setAttribute('d',`M0,100 L${d} L1000,100Z`);$('pp2').setAttribute('d',`M0,100 L${d} L1000,100Z`);$('p3l').setAttribute('d','M'+d)}
function pripremiPlocu(){const vis=()=>document.documentElement.style.setProperty('--pl',$('ploca').offsetHeight+$('izbor').offsetHeight+'px'),RO=new ResizeObserver(vis);RO.observe($('ploca'));RO.observe($('izbor'));$('kreni').onclick=()=>RR.igra?stani():kreni();$('brz').onclick=()=>{RR.br=RR.br==1?2:RR.br==2?.5:1;$('brz').textContent='Brzina '+br1(RR.br)+'×'};$('zatv').onclick=()=>{zatvoriRutu();window.d3zatvori()};$('zizb').onclick=()=>izbor(false);
 $('klizac').oninput=e=>{RR.krug=0;RR.f=e.target.value/1000;let_=null;const q=kamRute(RR.f);K.position.copy(q.k);ctl.target.copy(q.c);K.fov=FR();K.updateProjectionMatrix();znak();dugme()};
 const VRS=[['pjes','Pješice'],['bicikl','Biciklom'],['voda','Na vodi'],['vino','Autom']],lista=v=>{$('lista').textContent='';[...$('vrste').children].forEach((b,i)=>b.setAttribute('aria-pressed',VRS[i][0]==v));PLAN.rute.map((r,i)=>[r,i]).filter(([r])=>r.v==v).forEach(([r,i])=>{const e=document.createElement('button'),a=document.createElement('b'),c=document.createElement('span');a.textContent=r.ime;c.textContent=`${br1(r.km)} km, ${r.up>40?'uspon '+r.up.toLocaleString('de-DE')+' m, ':''}${r.tez}`;e.append(a,c);e.dataset.i=i;e.onclick=()=>otvoriRutu(i);$('lista').append(e)});$('izbor').scrollTop=0};
 VRS.forEach(([v,n])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>lista(v);$('vrste').append(b)});lista('pjes');
 const b=document.createElement('button');b.id='bruta';b.textContent='Rute';b.onclick=()=>izbor(true);$('pogledi').prepend(b)}
// ---- natpisi: mjesta, vrhovi i tacke rute, skriveni kad su iza brda
let NAT=[];const nd=document.createElement('div');nd.id='nat';D3.append(nd);
function natpisi(){nd.textContent='';NAT=[];const im=new Set();const d=(n,h,x,z,v)=>{const k=n.toLowerCase();if(im.has(k)&&v!=0)return;im.add(k);NAT.push({n,h,x,z,v,vid:0,op:0})};
 if(RR.otv)for(const c of RU.J.cp)d(c.n,c.h,c.p[0],c.p[1],0);for(const[n,v,x,z]of PLAN.mjesta)if(v<2)d(n,0,x,z,v==0?1:2);for(const[n,h,x,z]of PLAN.vrhovi)d(n,h,x,z,3);for(const[n,v,x,z]of PLAN.mjesta)if(v==2)d(n,0,x,z,4);zadN=0}
let zadN=0;function crtajNatpise(){const t=performance.now(),pr_=t-zadN>260,W=innerWidth,H=innerHeight,c=K.position,zau=[],vis=Math.max(0,c.y-visina(c.x,c.z));if(pr_)zadN=t;const dom=[RR.otv?9000+vis*2:0,150000,24000+vis*2.2,vis>9000?0:(RR.otv?6500:9500),vis>5000?0:5200];
 for(const q of NAT){q.ok=false;if(pr_){const d=Math.hypot(q.x-c.x,q.z-c.z);q.bl=d<dom[q.v]*(q.v==3&&q.h>1900?1.9:1)}if(!q.bl)continue;if(q.y===undefined||pr_)q.y=visina(q.x,q.z)+(q.v==3?4:14);const y=q.y;_v.set(q.x,y,q.z).project(K);const x=(_v.x*.5+.5)*W,s_=(-_v.y*.5+.5)*H;q.sx=x;q.sy=s_;if(!(_v.z<1&&x>46&&x<W-46&&s_>(mob?RR.otv?168:112:70)&&s_<H+20))continue;
  if(pr_){q.vid=1;if(vis<20000)for(let k=1;k<18;k++){const u=k/18*.985,X=q.x+(c.x-q.x)*(1-u),Zz=q.z+(c.z-q.z)*(1-u),Y=y+(c.y-y)*(1-u);if(visina(X,Zz)>Y+(q.v==3?6:12)){q.vid=0;break}}}q.ok=q.vid}
 for(const q of NAT){let ok=q.ok;if(ok){const b=[q.sx-52,q.sy-44,q.sx+52,q.sy];if(zau.some(a=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]))ok=false;else zau.push(b)}
  if(ok&&!q.e){const e=document.createElement('div');e.className='v'+(q.v==0?' r':q.v==3?'':' m');e.append(q.n);if(q.h){const s_=document.createElement('span');s_.textContent=q.h.toLocaleString('de-DE')+' m';e.append(s_)}e.style.opacity=0;nd.append(e);q.e=e}
  if(!q.e)continue;if(q.op!=+ok){q.op=+ok;q.e.style.opacity=q.op}if(q.ok)q.e.style.transform=`translate(${q.sx.toFixed(1)}px,${q.sy.toFixed(1)}px) translate(-50%,-100%)`}}
// ---- petlja: crta samo kad se nesto mijenja
let prljavo=60,zad=performance.now(),uk=0,br=0,fps=0,prvi=0,sp=0;
function velicina(){R.setPixelRatio(KV.dpr);R.setSize(innerWidth,innerHeight,false);K.aspect=innerWidth/innerHeight;K.updateProjectionMatrix();prljavo=20}
function stanje(){$('st').textContent=`Učitano za ${(prvi/1000).toFixed(1).replace('.',',')} s, ${(pr/1e6).toFixed(0)} MB`+(fps?`, ${fps} slika u sekundi`:'')}
function kadar(sve){Z.rPx.value=2*Math.tan(K.fov*Math.PI/360)/innerHeight;const c=K.position,g=visina(c.x,c.z)+(mob?6:4);if(c.y<g)c.y=g;Z.kam.value.copy(c);polja();const r=stabla(sve);const d=Math.max(1.5,(c.y-visina(c.x,c.z))*.08);K.near=Math.min(9000,d);K.updateProjectionMatrix();R.render(S,K);crtajNatpise();return r}
function petlja(t){requestAnimationFrame(petlja);if(window.d3stop){zad=t;return}const dt=Math.min(.1,(t-zad)/1000);const ms=t-zad;zad=t;
 if(let_){let_.t=Math.min(1,let_.t+dt/(mirno?.01:let_.tr||3.4));const u=let_.t*let_.t*let_.t*(let_.t*(let_.t*6-15)+10);K.position.lerpVectors(let_.k0,let_.k,u);const dd=let_.k0.distanceTo(let_.k);K.position.y+=Math.sin(Math.PI*u)*Math.max(0,Math.min(dd*(dd>6000?.22:.12),16000)-Math.max(let_.k0.y,let_.k.y)*.3*(dd>6000?1:0));ctl.target.lerpVectors(let_.c0,let_.c,u);K.fov=let_.f0+(let_.f-let_.f0)*u;K.updateProjectionMatrix();if(let_.t>=1){const p=let_.posl;let_=null;p&&p()}prljavo=10}
 korakRute(dt);
 korakSvjetla(dt);
 if(!let_){const y=visina(ctl.target.x,ctl.target.z);if(ctl.target.y<y)ctl.target.y=y}
 ctl.target.x=Math.max(-80000,Math.min(80000,ctl.target.x));ctl.target.z=Math.max(-56000,Math.min(116000,ctl.target.z));
 if(ctl.update())prljavo=Math.max(prljavo,4);
 if(dijelovi())prljavo=Math.max(prljavo,2);if(prljavo<=0){br=0;uk=0;return}prljavo--;if(kadar(false))prljavo=Math.max(prljavo,2);
 if(ms<400){uk+=ms;br++}if(uk>900){fps=Math.round(1000*br/uk);stanje();prilagodi();uk=0;br=0}}
let probe=0,stari=0,kap=false;
function prilagodi(){if(red.length||uToku)return;if(probe){probe=0;if(fps<stari*1.08&&fps>24){kap=true;KV.dpr=Math.min(devicePixelRatio,KV.dpr+.2);velicina();return}}const cilj=kap?24:40;if(fps>=cilj||++sp<2)return;sp=0;stari=fps;if(KV.dpr>1.05){KV.dpr=Math.max(1,KV.dpr-.2);probe=1;velicina()}else if(KV.RT>400){KV.RT*=.8;KV.R1*=.85;Z.RT.value=KV.RT;Z.R1.value=KV.R1;zadX=1e9}}
ctl.addEventListener('change',()=>{prljavo=Math.max(prljavo,6)});ctl.addEventListener('start',()=>{let_=null;if(RR.igra||RR.krug)stani()});addEventListener('resize',()=>{if(!window.d3stop)velicina()});
// ---- pocetak
let POG;
(async()=>{const im=['h2','c2','t0','t1','t2','t3','t4','drvece','nebo'],jp=fetch(B+'rute.json').then(r=>r.json()),b=Object.fromEntries(await Promise.all(im.map(async n=>[n,await uzmi(n)])));
 const d=piksele(b.h2),a=new Float32Array(2048*2048);for(let i=0;i<a.length;i++)a[i]=(d[i*4]*256+d[i*4+1])*2;Hd=a;const v=visTex(a,2048,120),T={hT:{value:v.h},noT:{value:v.rt.texture},cT:{value:tex(b.c2)}};
 PLAN=await jp;POG=PLAN.pog;IMA=new Set(PLAN.a.map(q=>'a-'+q));for(const q of PLAN.b)IMA.add('b-'+q);for(let i=32;i<36;i++)for(let j=24;j<28;j++)IMA.add('f-'+i+'-'+j);
 granice();ZAJT={};for(const t of['t0','t1','t2','t3','t4'])ZAJT[t]={value:tex(b[t],true)};napraviTeren(T);const nt=tex(b.nebo);nt.wrapS=THREE.RepeatWrapping;nt.generateMipmaps=false;nt.minFilter=THREE.LinearFilter;nebo(nt);const at=tex(b.drvece);at.anisotropy=1;pripremiStabla(at);
 POG.forEach(p=>{const e=document.createElement('button');e.textContent=p[0];e.onclick=()=>idi(p);$('pogledi').append(e)});DOBA.forEach((d,i)=>{const e=document.createElement('button');e.textContent=d.n;e.setAttribute('aria-pressed',i==1);e.onclick=()=>svjetlo(i);$('svjetlo').append(e)});pripremiPlocu();
 velicina();idi(POG[0],true);window.d3ruta&&await otvoriRutu(PLAN.rute.findIndex(r=>r.id==window.d3ruta));if(let_){const l=let_;K.position.copy(l.k);ctl.target.copy(l.c);K.fov=l.f;K.updateProjectionMatrix();let_=null}{const q=potrebniDijelovi();await Promise.all([q.G[0],q.F[0]].filter(Boolean).map(ucitajDio))}if(!RR.otv)natpisi();window.krenulo=1;
 window.pr_={ruta:async id=>{velicina();zadX=1e9;await otvoriRutu(PLAN.rute.findIndex(r=>r.id==id));if(let_&&let_.k0.distanceTo(let_.k)>9000){const l=let_;K.position.copy(l.k);ctl.target.copy(l.c);K.fov=l.f;K.updateProjectionMatrix();let_=null;l.posl&&l.posl()}prljavo=60},K,ctl,POG,idi,kadar,svjetlo,DOBA,Z,kom,R,KV,dio,polja:()=>brojPolja,korakSvjetla,RR,otvoriRutu,zatvoriRutu,znak,kamRute,visina,PLAN,NAT:()=>NAT,sviDijelovi:async()=>{for(let k=0;k<2;k++){const{F,G}=potrebniDijelovi(),P=[...F,...G];for(const D of [...dio.values()])if(!P.includes(D.q))pustiDio(D);for(const q of P)await ucitajDio(q)}},bezLeta:()=>{const l=let_;if(l){K.position.copy(l.k);ctl.target.copy(l.c);K.fov=l.f;K.updateProjectionMatrix();let_=null;l.posl&&l.posl()}}};
 prvi=performance.now()-t0;kadar(false);$('traka').hidden=true;stanje();if(!param.has('test'))requestAnimationFrame(petlja)})().catch(e=>{console.error(e);$('tt').textContent='Prikaz se nije pokrenuo: '+e.message});
