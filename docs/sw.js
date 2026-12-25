const root=self.registration.scope,name='bloom-v1-'+root
const assets=['./','index.html','app.js','config.js','manifest.webmanifest','apple.png','bloom.png'].map(p=>new URL(p,root).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&assets.includes(e.request.url))e.respondWith((async()=>{
 const c=await caches.open(name)
 try{const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r}catch{return c.match(e.request)}
 })())
})
