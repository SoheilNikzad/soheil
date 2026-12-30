const shell='soheil-port-shell-v1'
self.oninstall=e=>e.waitUntil(caches.open(shell).then(c=>c.addAll(['./','index.html','app.js','worker.js','models.js','manifest.webmanifest','192.png','512.png','LICENSE.txt','Silero.txt','Credits.txt'])))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin && u.pathname.startsWith('/port/') && e.request.method==='GET')
 e.respondWith(caches.open(shell).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
}
