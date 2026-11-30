const version='trademind-shell-v7';
const shell=['./','./trademind.css?v=1','./motion.css?v=2','./interface.css?v=7','./trademind.mjs?v=4','./games.mjs?v=2','./metrics.mjs','./halcon.png','./trademind.webmanifest?v=5','./halcon-192.png','./halcon-512.png','./freedom-system-touch.png','./freedom-system-maskable.png'];
self.addEventListener('install', event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('trademind-shell-')&&key!==version).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;
  const url=new URL(event.request.url), home=new URL('./',location.href);
  const allowed=shell.some(path=>new URL(path,location.href).href===url.href);
  if(event.request.mode==='navigate'&&url.pathname===home.pathname){
    event.respondWith(fetch(event.request).catch(()=>caches.match('./')));
  }else if(allowed)event.respondWith(fetch(event.request).catch(()=>caches.match(event.request)));
});
