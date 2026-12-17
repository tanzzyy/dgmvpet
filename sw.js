// Digi V-Pet offline support.
// Game files (this folder): network first so uploads show up, cached copy when offline.
// Sprites, digimon.json and PeerJS from the CDNs: kept in a cache once loaded, so they work offline.
const APP='dvpet-app-v7',SPR='dvpet-sprites';
const FILES=["./", "index.html", "manifest.webmanifest", "bg.png", "evo.png", "forest.png", "orbs.png", "hit.png", "shield.png", "energy.png", "device.png", "dojo.png", "eggs.png", "icon-192.png", "icon-512.png", "meat.png", "memkeys.png", "memtable.png", "pill.png", "poop.png", "popup_adv.png", "popup_battle.png", "rope.png", "sandbag.png", "trainbtns.png", "turret.png", "wave.png", "zone_desert.png", "zone_sea.png", "zone_sky.png", "zone_volcano.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('dvpet-app-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const CDN=/^https:\/\/(cdn\.jsdelivr\.net|raw\.githubusercontent\.com)\//;
function timeout(p,ms){return new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('slow')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})})}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const url=req.url;
  if(url.startsWith(self.registration.scope)){
    // own files: try the network (5 s), fall back to the cache
    e.respondWith((async()=>{const c=await caches.open(APP);
      try{const r=await timeout(fetch(req),5000);if(r.ok)c.put(req,r.clone());return r}
      catch(err){return (await c.match(req,{ignoreSearch:true}))||(req.mode==='navigate'&&await c.match('index.html'))||Response.error()}})());
    return;
  }
  if(!CDN.test(url))return;
  if(url.endsWith('digimon.json')){
    // data: use the saved copy right away if there is one, refresh it in the background
    e.respondWith((async()=>{const c=await caches.open(SPR),hit=await c.match(url);
      const net=fetch(req).then(r=>{if(r.ok)c.put(url,r.clone());return r}).catch(()=>null);
      if(hit){e.waitUntil(net);return hit}return (await net)||Response.error()})());
    return;
  }
  // sprite frames and libraries: cache first
  e.respondWith((async()=>{const c=await caches.open(SPR),hit=await c.match(url);if(hit)return hit;
    try{const r=await fetch(req);if(r.ok)c.put(url,r.clone());return r}catch(err){return Response.error()}})());
});
