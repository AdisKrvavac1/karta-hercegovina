// Snimanje aktivnosti GPS-om, bez zadate rute. Stanje se stalno čuva na uređaju da se ništa ne izgubi
import {stavi,brisi} from './spremnik.js';
export const VRSTE={pjes:'Pješačenje',trc:'Trčanje',set:'Šetnja',bic:'Bicikl'};
const m2=(a,b)=>Math.hypot((a[0]-b[0])*111320*Math.cos((a[1]+b[1])/2*Math.PI/180),(a[1]-b[1])*111130);
export const traj=ms=>{const s=Math.max(0,Math.round(ms/1000)),h=s/3600|0;return(h?h+':':'')+String((s/60|0)%60).padStart(h?2:1,'0')+':'+String(s%60).padStart(2,'0')};
export function snimac({m,ml,el,br,km,javi,src,F,ln,visina,ik,kraj,zavrseno}){const NV=document.getElementById('nav');let Z=null,sat=0;
 const mark=new ml.Marker({element:el('div',{class:'bio'})}),br4=(i,n)=>el('div',{},el('dt',{},n),el('dd',{id:i},'–')),$=i=>document.getElementById(i);
 const vrijeme=()=>Z.ms+(Z.radi?Date.now()-Z.od:0);
 const cuvaj=()=>Z&&stavi('tok',{id:'tok',tip:Z.tip,poc:Z.poc,ms:vrijeme(),T:Z.T,m:Z.m,up:Z.up,hr:Z.hr}).catch(()=>{});
 function crtaj(){if(!Z)return;$('s1').textContent=traj(vrijeme());$('s2').textContent=km(Z.m/1000);$('s3').textContent=br(Z.up)+' m';const l=Z.T.at(-1);$('s4').textContent=l&&l[2]!=null?br(l[2])+' m':'–'}
 const linija=()=>src('trag',Z.T.length>1?[F(ln(Z.T.map(t=>[t[0],t[1]])))]:[]);
 function dug(){$('ndu').replaceChildren(el('button',{class:Z.radi?'':'g',on:{click:()=>{if(Z.radi){Z.ms=vrijeme();Z.radi=false}else{Z.od=Date.now();Z.radi=true;Z.skok=true}$('nst').textContent=Z.radi?'Snimam':'Pauzirano';dug();cuvaj()}}},ik(Z.radi?'pau':'pla'),Z.radi?'Pauza':'Nastavi'),el('button',{class:'t',on:{click:stani}},ik('kva'),'Završi'))}
 async function primi(e){if(!Z)return;const c=e.coords,p=[c.longitude,c.latitude];mark.setLngLat(p);if(!Z.ima){mark.addTo(m);Z.ima=true;Z.prim=true}if(Z.prati){if(Z.prim&&m.getZoom()>15)Z.prim=false;m.easeTo({center:p,duration:Z.prim?600:800,...(Z.prim?{zoom:15.5}:{})})};
  if(!Z.radi)return;$('nst').textContent=c.accuracy>40?`Slab signal, tačnost ${Math.round(c.accuracy)} m`:'Snimam';if(c.accuracy>40)return;const l=Z.T.at(-1),d=l?m2(l,p):0;if(l&&d<Math.max(6,c.accuracy*.5))return;
  const t=[+p[0].toFixed(6),+p[1].toFixed(6),null,Date.now()];Z.T.push(t);if(l&&!Z.skok)Z.m+=d;Z.skok=false;const z=Z,h=await visina(p).catch(()=>null)??c.altitude;if(h!=null){t[2]=Math.round(h);if(z.hr==null)z.hr=h;else if(h>z.hr+4){z.up+=h-z.hr;z.hr=h}else if(h<z.hr-4)z.hr=h}
  if(Z===z){linija();crtaj();if(Date.now()-z.zad>9000){z.zad=Date.now();cuvaj()}}}
 const budan=()=>{if(Z&&document.visibilityState=='visible')navigator.wakeLock?.request('screen').then(w=>{Z?Z.wl=w:w.release()}).catch(()=>{})};document.addEventListener('visibilitychange',budan);
 function kreni(tip,st){if(!navigator.geolocation)return javi('Ovaj preglednik ne daje lokaciju.');Z={tip,poc:Date.now(),ms:0,T:[],m:0,up:0,hr:null,...st,od:Date.now(),radi:true,prati:true,zad:0,skok:!!st};document.body.classList.add('nav','snima');NV.hidden=false;NV.dataset.v='snima';
  NV.replaceChildren(el('p',{class:'nst',id:'nst',role:'status'},'Tražim tvoju lokaciju…'),el('dl',{class:'n4'},br4('s1','Vrijeme'),br4('s2','Dužina'),br4('s3','Uspon'),br4('s4','Visina')),el('div',{class:'ndu',id:'ndu'}),el('p',{class:'nsi'},'Drži ekran upaljen dok snimaš. Preglednik prekida GPS kad se telefon zaključa.'));dug();crtaj();linija();sat=setInterval(crtaj,1000);budan();cuvaj();
  Z.w=navigator.geolocation.watchPosition(primi,e=>{if(!Z)return;if(e.code==1){const pr=!Z.T.length;$('nst').textContent='Lokacija nije dozvoljena.';if(pr){ugasi();brisi('tok','tok').catch(()=>{});javi('Lokacija nije dozvoljena. Uključi je u postavkama preglednika.');kraj()}}else $('nst').textContent='Čekam GPS signal…'},{enableHighAccuracy:true,maximumAge:1000,timeout:30000})}
 function ugasi(){clearInterval(sat);if(Z){navigator.geolocation.clearWatch(Z.w);Z.wl?.release().catch(()=>{})}Z=null;mark.remove();src('trag',[]);document.body.classList.remove('nav','snima');NV.hidden=true}
 function stani(){const a={tip:Z.tip,poc:Z.poc,ms:vrijeme(),T:Z.T,m:Z.m,up:Z.up};ugasi();if(a.T.length<2){brisi('tok','tok').catch(()=>{});javi('Snimanje je prekratko, pa nije sačuvano.');return kraj()}stavi('tok',{id:'tok',...a}).catch(()=>{});kraj();zavrseno(a)}
 m.on('dragstart',()=>{if(Z)Z.prati=false});
 return{kreni,radi:()=>!!Z,naMene:()=>{if(!Z)return false;Z.prati=true;const l=Z.T.at(-1);l&&m.easeTo({center:[l[0],l[1]]});return true}}}
