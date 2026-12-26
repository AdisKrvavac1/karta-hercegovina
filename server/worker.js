// Zajednica: nalozi, recenzije, fotografije i prijave. Cloudflare Worker, baza D1 (DB), slike R2 (SLIKE), tajna TAJNA.
// Preglednik ne šalje lozinku, nego ključ izveden iz nje (PBKDF2, 600.000 koraka). Ovdje se ključ još jednom soli i hešira.
const IZVORI=['https://karta-hercegovina.onrender.com'],SAT=3600e3,DAN=24*SAT;
const MAX_FOTO=800e3,FOTO_REC=6,FOTO_UK=10000; // uz ovo slike ne mogu preći besplatnih 10 GB
const STANJA=['suho','blato','snijeg','zaraslo','osteceno','markacija','voda'],RAZLOZI=['spam','uvreda','netacno','privatnost','drugo'];
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),bajti=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16)),slucaj=n=>hex(crypto.getRandomValues(new Uint8Array(n))),sha=async t=>hex(await crypto.subtle.digest('SHA-256',enc.encode(t)));
class Greska extends Error{constructor(s,p){super(p);this.s=s}}
const ne=(s,p)=>{throw new Greska(s,p)};
async function hes(kljuc,so){const k=await crypto.subtle.importKey('raw',bajti(kljuc),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bajti(so),iterations:20000},k,256))}
const isto=(a,b)=>{let r=a.length^b.length;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i%b.length);return r===0};
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',noviKod=()=>[...crypto.getRandomValues(new Uint8Array(20))].map((x,i)=>(i&&i%5==0?'-':'')+ABC[x&31]).join(''),cistKod=k=>String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const imeK=s=>s.normalize('NFKC').toLowerCase();
function uzmiIme(v){if(typeof v!='string')ne(400,'Upiši ime.');const s=v.normalize('NFKC').trim().replace(/\s+/g,' ');if(!/^[\p{L}\p{N}](?:[\p{L}\p{N} ._-]{1,22})[\p{L}\p{N}]$/u.test(s))ne(400,'Ime treba imati od 3 do 24 slova ili broja.');return s}
const uzmiKljuc=v=>typeof v=='string'&&/^[0-9a-f]{64}$/.test(v)?v:ne(400,'Lozinka nije ispravna.');
const idBroj=v=>/^\d{1,12}$/.test(v)?+v:ne(404,'Toga više nema.');
// Miče EXIF i ostale dodatne podatke (npr. lokaciju) iz JPEG-a
function ocisti(b){if(b[0]!=0xff||b[1]!=0xd8||b[2]!=0xff)ne(415,'Slika mora biti JPEG.');const D=[b.subarray(0,2)];let i=2;while(i+4<=b.length&&b[i]==0xff){const m=b[i+1],n=(b[i+2]<<8)|b[i+3];if(m==0xda){D.push(b.subarray(i));i=-1;break}if(n<2||i+2+n>b.length)break;if(!(m>=0xe1&&m<=0xef)&&m!=0xfe)D.push(b.subarray(i,i+2+n));i+=2+n}if(i!=-1)ne(415,'Slika je oštećena.');return new Blob(D).arrayBuffer()}

export default{async fetch(q,env){
 const u=new URL(q.url),o=q.headers.get('origin'),H={'cache-control':'no-store','x-content-type-options':'nosniff','vary':'Origin'};
 if(o&&(IZVORI.includes(o)||env.PROBA&&/^http:\/\/localhost(:\d+)?$/.test(o)))H['access-control-allow-origin']=o;
 if(q.method=='OPTIONS')return new Response(null,{status:204,headers:{...H,'access-control-allow-methods':'GET,POST,PUT,DELETE','access-control-allow-headers':'authorization,content-type','access-control-max-age':'86400'}});
 try{const r=await put(q,u,env);if(r instanceof Response)return r;const{kes,...d}=r;if(kes)H['cache-control']='public,max-age='+kes;return Response.json(d,{headers:H})}
 catch(e){if(!(e instanceof Greska)){console.error(e.stack||e);e=new Greska(500,'Server trenutno ne radi. Probaj ponovo.')}return Response.json({g:e.message},{status:e.s,headers:H})}},
 // jednom dnevno briše istekla ograničenja (heš IP adrese) i istekle prijave
 async scheduled(e,env){const t=Date.now();await env.DB.batch([env.DB.prepare('DELETE FROM brzina WHERE istek<?').bind(t),env.DB.prepare('DELETE FROM sesije WHERE istek<?').bind(t)])}};

async function put(q,u,env){const db=env.DB,M=q.method,P=u.pathname.split('/').slice(1),sad=Date.now(),je=(m,...p)=>M==m&&P.length==p.length&&p.every((x,i)=>x==='*'||x===P[i]);
 const tijelo=async()=>{if(+q.headers.get('content-length')>2e4)ne(413,'Previše teksta.');const t=await q.text();if(t.length>2e4)ne(413,'Previše teksta.');try{const d=JSON.parse(t);if(d&&typeof d=='object')return d}catch(e){}ne(400,'Zahtjev nije ispravan.')};
 // ograničenja: broji pokušaje u vremenskom prozoru. IP adresa se čuva samo kao heš s tajnom i briše se kad prozor prođe
 const ip=async()=>(await sha(env.TAJNA+(q.headers.get('cf-connecting-ip')||''))).slice(0,24);
 const broji=async(k,max,ms,p='Previše pokušaja. Probaj kasnije.')=>{const r=await db.prepare('INSERT INTO brzina(k,n,istek) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN istek<?3 THEN 1 ELSE n+1 END,istek=CASE WHEN istek<?3 THEN ?2 ELSE istek END RETURNING n').bind(k,sad+ms,sad).first();if(r.n>max)ne(429,p)};
 const znak=(q.headers.get('authorization')||'').replace(/^Bearer /,''),imaZnak=/^[0-9a-f]{64}$/.test(znak);
 const ja=async(mora=true)=>{const r=imaZnak?await db.prepare('SELECT k.id,k.ime,k.admin,k.blokiran FROM sesije s JOIN korisnici k ON k.id=s.kid WHERE s.h=? AND s.istek>?').bind(await sha(znak),sad).first():null;if(!r&&mora)ne(401,'Prijavi se ponovo.');return r};
 const pise=async()=>{const k=await ja();if(k.blokiran)ne(403,'Ovaj nalog ne može objavljivati.');return k},vodi=async()=>{const k=await ja();if(!k.admin)ne(403,'Nemaš pristup.');return k};
 const otvori=async(kid)=>{const z=slucaj(32);await db.prepare('INSERT INTO sesije(h,kid,istek) VALUES(?,?,?)').bind(await sha(z),kid,sad+180*DAN).run();return z};
 const brisiSlike=async(w,...a)=>{const L=(await db.prepare(`SELECT f.k FROM foto f JOIN recenzije r ON r.id=f.rid WHERE ${w}`).bind(...a).all()).results.map(x=>x.k);for(let i=0;i<L.length;i+=1000)await env.SLIKE.delete(L.slice(i,i+1000))};
 const REC='SELECT r.id,r.tura,r.z,r.b,r.stanje,r.dan,r.t,r.skriveno,r.kid,k.ime,(SELECT group_concat(f.k) FROM foto f WHERE f.rid=r.id) f FROM recenzije r JOIN korisnici k ON k.id=r.kid ',obl=(r,k)=>({id:r.id,tura:r.tura,z:r.z,b:r.b,stanje:r.stanje?r.stanje.split(','):[],dan:r.dan,t:r.t,ime:r.ime,foto:r.f?r.f.split(','):[],...(k&&k.id==r.kid?{moja:1}:{}),...(r.skriveno?{skriveno:1}:{}),...(k&&k.admin?{kid:r.kid}:{})});

 // ---- čitanje
 if(je('GET','pregled')){const r=await db.prepare('SELECT tura,sum(z) z,count(*) n FROM recenzije WHERE skriveno=0 GROUP BY tura').all();return{t:Object.fromEntries(r.results.map(x=>[x.tura,[x.z,x.n]])),kes:60}}
 if(je('GET','recenzije')){const k=await ja(false),tu=u.searchParams.get('tura'),pr=+u.searchParams.get('prije')||9e15,v=k?k.id:0,a=k?.admin||0,n=20;
  const r=await db.prepare(REC+'WHERE (?1 IS NULL OR r.tura=?1) AND r.t<?2 AND (r.skriveno=0 OR r.kid=?3 OR ?4=1) ORDER BY r.t DESC LIMIT ?5').bind(tu,pr,v,a,n+1).all();return{r:r.results.slice(0,n).map(x=>obl(x,k)),jos:r.results.length>n}}
 if(je('GET','foto','*')){if(!/^[0-9a-f]{32}$/.test(P[1]))ne(404,'Slike nema.');const r=await db.prepare('SELECT r.skriveno FROM foto f JOIN recenzije r ON r.id=f.rid WHERE f.k=?').bind(P[1]).first(),s=r&&!r.skriveno&&await env.SLIKE.get(P[1]);if(!s)ne(404,'Slike nema.');return new Response(s.body,{headers:{'content-type':'image/jpeg','cache-control':'public,max-age=86400','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'",'cross-origin-resource-policy':'cross-origin'}})}

 // ---- nalozi
 if(je('POST','registracija')){const d=await tijelo(),ime=uzmiIme(d.ime),kl=uzmiKljuc(d.kljuc);if(/^(admin|administrator|moderator|podrska|podrška)$/i.test(ime))ne(409,'To ime je zauzeto.');await broji('r'+await ip(),20,DAN);const so=slucaj(16),kod=noviKod();
  const r=await db.prepare('INSERT INTO korisnici(ime,ime_k,so,lozinka,kod,t) VALUES(?,?,?,?,?,?) ON CONFLICT(ime_k) DO NOTHING RETURNING id').bind(ime,imeK(ime),so,await hes(kl,so),await sha(cistKod(kod)),sad).first();if(!r)ne(409,'To ime je zauzeto.');return{znak:await otvori(r.id),ime,kod}}
 if(je('POST','prijava')){const d=await tijelo(),ime=uzmiIme(d.ime),kl=uzmiKljuc(d.kljuc),i=await ip();await broji('p'+i,60,SAT/4);await broji('p'+i+imeK(ime),10,SAT/4);const r=await db.prepare('SELECT id,ime,so,lozinka,admin FROM korisnici WHERE ime_k=?').bind(imeK(ime)).first(),h=await hes(kl,r?r.so:'00'.repeat(16));if(!r||!isto(h,r.lozinka))ne(401,'Ime ili lozinka nisu tačni.');return{znak:await otvori(r.id),ime:r.ime,...(r.admin?{admin:1}:{})}}
 if(je('POST','oporavak')){const d=await tijelo(),ime=uzmiIme(d.ime),kl=uzmiKljuc(d.kljuc);await broji('o'+await ip(),10,SAT);const r=await db.prepare('SELECT id,ime,kod,admin FROM korisnici WHERE ime_k=?').bind(imeK(ime)).first(),h=await sha(cistKod(d.kod));if(!r||!isto(h,r.kod))ne(401,'Ime ili kod nisu tačni.');const so=slucaj(16),kod=noviKod();
  await db.batch([db.prepare('UPDATE korisnici SET so=?,lozinka=?,kod=? WHERE id=?').bind(so,await hes(kl,so),await sha(cistKod(kod)),r.id),db.prepare('DELETE FROM sesije WHERE kid=?').bind(r.id)]);return{znak:await otvori(r.id),ime:r.ime,kod,...(r.admin?{admin:1}:{})}}
 if(je('POST','odjava')){if(imaZnak)await db.prepare('DELETE FROM sesije WHERE h=?').bind(await sha(znak)).run();return{}}
 if(je('GET','ja')){const k=await ja(),n=await db.prepare('SELECT count(*) n FROM recenzije WHERE kid=?').bind(k.id).first();return{ime:k.ime,n:n.n,...(k.admin?{admin:1}:{}),...(k.blokiran?{blokiran:1}:{})}}
 if(je('POST','brisi-nalog')){const k=await ja(),d=await tijelo(),kl=uzmiKljuc(d.kljuc);await broji('b'+k.id,10,SAT);const r=await db.prepare('SELECT so,lozinka FROM korisnici WHERE id=?').bind(k.id).first();if(!isto(await hes(kl,r.so),r.lozinka))ne(403,'Lozinka nije tačna.');await brisiSlike('r.kid=?',k.id);await db.prepare('DELETE FROM korisnici WHERE id=?').bind(k.id).run();return{}}

 // ---- pisanje
 if(je('PUT','recenzije','*')){const k=await pise(),d=await tijelo(),tu=P[1];if(!/^[a-z0-9-]{1,60}$/.test(tu))ne(400,'Te ture nema.');const b=typeof d.b=='string'?d.b.trim():'';if(!Number.isInteger(d.z)||d.z<1||d.z>5)ne(400,'Izaberi ocjenu.');if(b.length>1500)ne(400,'Recenzija je preduga.');
  const st=Array.isArray(d.stanje)?STANJA.filter(x=>d.stanje.includes(x)).join(','):'',dan=typeof d.dan=='string'&&/^20\d\d-\d\d-\d\d$/.test(d.dan)&&!isNaN(Date.parse(d.dan))&&Date.parse(d.dan)<sad+DAN?d.dan:ne(400,'Izaberi datum.');await broji('w'+k.id,40,DAN,'Danas je objavljeno previše recenzija. Probaj sutra.');
  const r=await db.prepare('INSERT INTO recenzije(tura,kid,z,b,stanje,dan,t) VALUES(?,?,?,?,?,?,?) ON CONFLICT(tura,kid) DO UPDATE SET z=excluded.z,b=excluded.b,stanje=excluded.stanje,dan=excluded.dan RETURNING id').bind(tu,k.id,d.z,b,st,dan,sad).first();return{id:r.id}}
 if(je('POST','recenzije','*','foto')){const k=await pise(),id=idBroj(P[1]);if(+q.headers.get('content-length')>MAX_FOTO)ne(413,'Slika je prevelika.');await broji('f'+k.id,80,DAN,'Danas je dodano previše slika. Probaj sutra.');
  const r=await db.prepare('SELECT (SELECT count(*) FROM foto WHERE rid=r.id) n,(SELECT count(*) FROM foto) uk FROM recenzije r WHERE r.id=? AND r.kid=?').bind(id,k.id).first();if(!r)ne(404,'Recenzije više nema.');if(r.n>=FOTO_REC)ne(400,'Najviše 6 slika po recenziji.');if(r.uk>=FOTO_UK)ne(507,'Trenutno nema mjesta za nove slike.');
  const b=new Uint8Array(await q.arrayBuffer());if(b.length>MAX_FOTO)ne(413,'Slika je prevelika.');const c=await ocisti(b),f=slucaj(16);await env.SLIKE.put(f,c,{httpMetadata:{contentType:'image/jpeg'}});
  // uslov je u samom upisu, pa ni istovremena slanja ne mogu preći granicu
  const n=await db.prepare('INSERT INTO foto(k,rid) SELECT ?1,?2 WHERE (SELECT count(*) FROM foto WHERE rid=?2)<?3 RETURNING k').bind(f,id,FOTO_REC).first().catch(async e=>{await env.SLIKE.delete(f);throw e});if(!n){await env.SLIKE.delete(f);ne(400,'Najviše 6 slika po recenziji.')}return{k:f}}
 if(je('DELETE','foto','*')){const k=await ja(),r=await db.prepare('SELECT r.kid FROM foto f JOIN recenzije r ON r.id=f.rid WHERE f.k=?').bind(P[1]).first();if(!r||r.kid!=k.id&&!k.admin)ne(404,'Slike nema.');await env.SLIKE.delete(P[1]);await db.prepare('DELETE FROM foto WHERE k=?').bind(P[1]).run();return{}}
 if(je('DELETE','recenzije','*')){const k=await ja(),id=idBroj(P[1]),r=await db.prepare('SELECT kid FROM recenzije WHERE id=?').bind(id).first();if(!r||r.kid!=k.id&&!k.admin)ne(404,'Recenzije više nema.');await brisiSlike('r.id=?',id);await db.prepare('DELETE FROM recenzije WHERE id=?').bind(id).run();return{}}
 if(je('POST','recenzije','*','prijavi')){const k=await pise(),id=idBroj(P[1]),d=await tijelo();if(!RAZLOZI.includes(d.razlog))ne(400,'Izaberi razlog.');await broji('j'+k.id,30,DAN);const r=await db.prepare('SELECT kid FROM recenzije WHERE id=? AND skriveno=0').bind(id).first();if(!r)ne(404,'Recenzije više nema.');if(r.kid==k.id)ne(400,'Svoju recenziju možeš urediti ili obrisati.');await db.prepare('INSERT INTO prijave(rid,kid,razlog,t) VALUES(?,?,?,?) ON CONFLICT(rid,kid) DO UPDATE SET razlog=excluded.razlog').bind(id,k.id,d.razlog,sad).run();return{}}

 // ---- administracija
 if(je('GET','admin','prijave')){const k=await vodi(),r=await db.prepare(REC.replace(' f FROM',' f,(SELECT group_concat(p.razlog) FROM prijave p WHERE p.rid=r.id) raz,k.blokiran bl FROM')+'WHERE r.id IN (SELECT rid FROM prijave) OR r.skriveno=1 OR k.blokiran=1 ORDER BY r.skriveno,r.t DESC LIMIT 100').all();return{r:r.results.map(x=>({...obl(x,k),razlozi:x.raz?x.raz.split(','):[],blokiran:x.bl}))}}
 if(je('POST','admin','recenzije','*')){await vodi();const d=await tijelo(),id=idBroj(P[2]),B=[db.prepare('UPDATE recenzije SET skriveno=? WHERE id=?').bind(d.skriveno?1:0,id)];if(!d.skriveno)B.push(db.prepare('DELETE FROM prijave WHERE rid=?').bind(id));await db.batch(B);return{}}
 if(je('POST','admin','korisnici','*')){const k=await vodi(),d=await tijelo(),id=idBroj(P[2]);if(id==k.id)ne(400,'Ne možeš blokirati svoj nalog.');await db.prepare('UPDATE korisnici SET blokiran=? WHERE id=? AND admin=0').bind(d.blokiran?1:0,id).run();return{}}
 ne(404,'Nema te adrese.')}
