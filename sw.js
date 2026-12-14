const C='emg-v4';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/data.js','/app.js'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
const keep=res=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy))}return res};
if(r.mode==='navigate')e.respondWith(fetch(r).then(keep).catch(()=>caches.match(r).then(m=>m||caches.match('/'))));
else if(r.destination==='script')e.respondWith(fetch(r).then(keep).catch(()=>caches.match(r)));
else if(r.destination==='image'||r.destination==='font'||r.destination==='style'||r.destination==='manifest')e.respondWith(caches.match(r).then(m=>m||fetch(r).then(keep)))});
