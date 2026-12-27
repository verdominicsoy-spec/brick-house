// Plays offline. Online it always checks for the newest version first, past the browser's own cache.
const C='break-it-down-2',F=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'],at=u=>new URL(u,self.registration.scope).href,HOME=at('./');
const get=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r}),names=t=>[...t.matchAll(/<script src="([^"]+)"/g)].map(m=>at(m[1])),kept=u=>caches.open(C).then(c=>c.match(u));
// The page names the scripts it belongs with. All of them arrive before any is kept and the page goes in last, so there's never half an update.
// The version before stays too, for a page that is still opening
async function bring(){const r=await get(HOME),l=names(await r.clone().text()),k=await Promise.all(l.map(get)),c=await caches.open(C),was=await c.match(HOME),stay=[...l,...was?names(await was.text()):[]];
 await Promise.all(l.map((u,i)=>c.put(u,k[i])));await c.put(HOME,r.clone());for(const q of await c.keys())if(q.url.includes('?v=')&&!stay.includes(q.url))await c.delete(q);return r}
// opening the app and looking for an update a moment later share one trip
let trip=null,set=0;const newest=()=>{if(!trip||Date.now()-set>2e3){set=Date.now();const t=trip=bring();t.catch(()=>{if(trip===t)trip=null})}return trip.then(r=>r.clone())};
self.addEventListener('install',e=>e.waitUntil(Promise.all([newest(),caches.open(C).then(c=>Promise.all(F.map(u=>get(at(u)).then(r=>c.put(at(u),r)))))]).then(()=>self.skipWaiting())));
// every game and app on this address shares one set of caches, so only this game's own old ones go
const old=n=>n!==C&&(['carom','brick-house','break-it-down'].includes(n)||n.startsWith('break-it-down-'));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(old).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// with a signal too weak to answer, the version already here opens after three seconds and the new one is kept for next time
async function page(e){const t=newest(),have=await kept(HOME);e.waitUntil(t.catch(()=>{}));return have?Promise.race([t,new Promise(r=>setTimeout(r,3e3))]).then(r=>r||have,()=>have):t}
const file=async(e,u)=>{const c=await caches.open(C),have=await c.match(u);if(have&&u.includes('?v='))return have;return get(u).then(r=>{e.waitUntil(c.put(u,r.clone()));return r}).catch(x=>{if(have)return have;throw x})};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(HOME))return;
 e.respondWith(u.origin+u.pathname===HOME||u.pathname.endsWith('/index.html')?page(e):file(e,u.search.startsWith('?v=')?u.href:u.origin+u.pathname))});
