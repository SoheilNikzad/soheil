const shell='soheil-port-shell-v6'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(shell)
 await c.addAll(['outfit.woff2','vazirmatn.woff2','./','index.html','app.js','worker.js','pcm.js','models.js','manifest.webmanifest','192.png','512.png','LICENSE.txt','Silero.txt','Credits.txt'].map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),...['v1','v2','v3','v4','v5'].map(v=>caches.delete('soheil-port-shell-'+v))]))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin && u.pathname.startsWith('/port/') && e.request.method==='GET')
 e.respondWith(caches.open(shell).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
}
