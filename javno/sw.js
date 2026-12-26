// Rad bez interneta: ljuska aplikacije, slike i preuzeti dijelovi karte
const LJ='ljuska-6',ML='https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl';
const L=['./','izgled.css','karta.js','nav.js','stil.js','spremnik.js','offline.js','vrijeme.js','snimanje.js','stranice.js','zajednica.js','ture.json','trazi.json','paketi.json','inter-latin.woff2','inter-latin-ext.woff2','manifest.webmanifest','uvod-u.webp','uvod-s.webp','ma-karta.webp','ma-detaljna.webp','ma-snimak.webp',ML+'.css',ML+'.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(LJ).then(c=>c.addAll(L.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ljuska-')&&n!=LJ).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
const mreza=async(q,kljuc)=>{const c=await caches.open(LJ);try{const r=await fetch(q);if(r.ok)c.put(kljuc,r.clone());return r}catch(e){const r=await c.match(kljuc);if(r)return r;throw e}};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!='GET')return;
 if(u.origin=='https://cdn.jsdelivr.net'){if(u.href.startsWith(ML))e.respondWith(caches.match(q.url).then(r=>r||fetch(q)));return}
 if(u.origin!=location.origin)return;const p=u.pathname.slice(new URL(self.registration.scope).pathname.length);
 if(q.mode=='navigate'){if(!p||p=='index.html')e.respondWith(mreza(q,'./'));return}
 if(p.startsWith('foto/')){e.respondWith(caches.match(u.href).then(r=>r||fetch(q).then(async r=>{if(r.ok)(await caches.open('foto')).put(u.href,r.clone());return r})));return}
 if(/^[a-z]+0?(-\d+-\d+)?\.webp$/.test(p)&&!p.startsWith('ma-')){e.respondWith(caches.open('paketi').then(c=>c.match(u.href)).then(r=>r||fetch(q)));return}
 if(L.includes(p))e.respondWith(mreza(q,p))});
