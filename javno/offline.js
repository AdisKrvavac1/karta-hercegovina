// Preuzimanje karte oko ture. Paketi idu u keš 'paketi', a sw.js ih vraća kad nema interneta
import {stanje,pamti} from './spremnik.js';
const K='paketi';let VEL=null;
export const moze=()=>'caches' in window&&'serviceWorker' in navigator;
const velicine=B=>VEL||(VEL=fetch(B+'paketi.json').then(r=>{if(!r.ok)throw Error('paketi');return r.json()}).catch(e=>{VEL=null;throw e}));
// dijelovi z12 kroz koje tura prolazi, s oko 1 km prostora oko nje
export async function popis(B,g,slike=[]){const V=await velicine(B),T=new Set(),o=.16;for(const[lo,la]of g){const x=(lo+180)/360*4096,y=(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*4096;for(const a of[-o,o])for(const b of[-o,o])T.add(Math.floor(x+a)+'-'+Math.floor(y+b))}
 const I=new Set(['b0','v0']);for(const t of T){const[x,y]=t.split('-').map(Number),d=(x>>2)+'-'+(y>>2);for(const n of['b-'+t,'v-'+t,'bm-'+d,'vm-'+d,'h-'+d])I.add(n)}
 const L=[...I].filter(n=>V[n]);return{f:[...L.map(n=>n+'.webp'),...slike],mb:L.reduce((s,n)=>s+V[n],0)/1024+slike.length*.06}}
export async function preuzmi(B,id,g,slike,nap){const P=await popis(B,g,slike),c=await caches.open(K);let i=0,gotovo=0;const novi=[];
 const radi=async()=>{while(i<P.f.length){const f=P.f[i++];if(!await c.match(B+f)){const r=await fetch(B+f);if(!r.ok)throw Error(f);await c.put(B+f,r);novi.push(f)}nap(++gotovo/P.f.length)}};
 try{await Promise.all([radi(),radi(),radi(),radi()])}catch(e){i=P.f.length;await Promise.all(novi.filter(f=>!uUpotrebi(f)).map(f=>c.delete(B+f)));throw e}
 stanje.preuzeto[id]={f:P.f,mb:P.mb,t:Date.now()};pamti();try{navigator.storage?.persist?.()}catch(e){}}
const uUpotrebi=(f,osim)=>Object.entries(stanje.preuzeto).some(([k,v])=>k!=osim&&v.f.includes(f));
export async function ukloni(B,id){const p=stanje.preuzeto[id];if(!p)return;const c=await caches.open(K);await Promise.all(p.f.filter(f=>!uUpotrebi(f,id)).map(f=>c.delete(B+f)));delete stanje.preuzeto[id];pamti()}
