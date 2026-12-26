// Sve što korisnik sačuva ostaje na uređaju: liste i oznake u localStorage, aktivnosti i rute u IndexedDB
const LS='staze1';let S=null;try{S=JSON.parse(localStorage.getItem(LS))}catch(e){}
export const stanje=Object.assign({liste:[{id:'fav',n:'Favoriti',t:[]}],gotovo:{},utisak:{},preuzeto:{},glas:true},S||{});
export function pamti(){try{localStorage.setItem(LS,JSON.stringify(stanje));return true}catch(e){return false}}
export const uListi=id=>stanje.liste.some(l=>l.t.includes(id));
export const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let db=null;
const otvori=()=>db||(db=new Promise((ok,ne)=>{const r=indexedDB.open('staze',1);r.onupgradeneeded=()=>{for(const s of['akt','rute','tok'])r.result.createObjectStore(s,{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;ne(r.error)}}));
const op=(s,na,f)=>otvori().then(d=>new Promise((ok,ne)=>{const t=d.transaction(s,na),q=f(t.objectStore(s));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>ne(t.error)}));
export const sve=s=>op(s,'readonly',o=>o.getAll()),uzmi=(s,i)=>op(s,'readonly',o=>o.get(i)),stavi=(s,v)=>op(s,'readwrite',o=>o.put(v)),brisi=(s,i)=>op(s,'readwrite',o=>o.delete(i));
// ---- rezervna kopija
const uTekst=b=>new Promise((ok,ne)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ne;r.readAsDataURL(b)});
export async function izvezi(){const akt=await sve('akt');for(const a of akt)a.foto=await Promise.all((a.foto||[]).map(uTekst));return new Blob([JSON.stringify({vrsta:'karta-hercegovine',v:1,liste:stanje.liste,gotovo:stanje.gotovo,utisak:stanje.utisak,akt,rute:await sve('rute')})],{type:'application/json'})}
export async function uvezi(txt){const d=JSON.parse(txt);if(d.vrsta!='karta-hercegovine'||!Array.isArray(d.akt)||!Array.isArray(d.rute)||!Array.isArray(d.liste))throw Error('vrsta');
 for(const a of d.akt){a.foto=await Promise.all((a.foto||[]).filter(u=>/^data:image\/(jpeg|png|webp);base64,/.test(u)).map(u=>fetch(u).then(r=>r.blob())));await stavi('akt',a)}
 for(const r of d.rute)await stavi('rute',r);
 for(const l of d.liste){if(typeof l.n!='string'||!Array.isArray(l.t))continue;const n=stanje.liste.find(x=>x.id==l.id);if(n)n.t=[...new Set([...n.t,...l.t])];else stanje.liste.push({id:l.id,n:l.n,t:l.t})}
 Object.assign(stanje.gotovo,d.gotovo);Object.assign(stanje.utisak,d.utisak);pamti();return d.akt.length+d.rute.length}
