// Solo la "carcassa" della pagina e le librerie pubbliche, mai i dati: venue e foto arrivano sempre da Supabase dopo l'accesso.
const C='venue-shell-v48',LIB='venue-lib-v1',SHELL=['./','index.html','world.json','manifest.json','icon-192.png'];
const LIBHOST=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==LIB).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // Librerie con versione fissa nell'indirizzo (Leaflet, Supabase, pdf.js, font): dalla cache, subito.
  if(LIBHOST.includes(u.hostname)){
    e.respondWith(caches.open(LIB).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}))));
    return;
  }
  if(u.origin!==location.origin)return;
  // Pagina: dalla rete (per avere sempre l'ultima versione), ma se la rete è lenta usa la copia salvata.
  const net=fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r});
  e.respondWith(new Promise(res=>{let done=false;
    const t=setTimeout(()=>caches.match(e.request).then(m=>{if(m&&!done){done=true;res(m)}}),2500);
    net.then(r=>{if(!done){done=true;clearTimeout(t);res(r)}}).catch(()=>caches.match(e.request).then(m=>{if(!done){done=true;res(m||Response.error())}}));
  }));
});
