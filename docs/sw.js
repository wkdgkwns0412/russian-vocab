// build.py가 만든 파일입니다. sw.template.js를 고치세요.
const SHELL='shell-c089ac1cc8',AUDIO='audio-8c7be5e492',FILES=["app.js", "device.css", "ex.json", "files.json", "fonts/golos-text-cyrillic-wght-normal.woff2", "fonts/golos-text-latin-wght-normal.woff2", "fonts/noto-sans-cyrillic-wght-normal.woff2", "fonts/noto-sans-latin-wght-normal.woff2", "forms.json", "icons/180.png", "icons/192.png", "icons/512.png", "index.html", "manifest.webmanifest", "pwa.js", "style.css", "words.json"];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(SHELL);
  await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(/^(shell|audio)-/.test(k)&&k!==SHELL&&k!==AUDIO)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  const audio=u.pathname.includes('/audio/');
  e.respondWith((async()=>{
    const c=await caches.open(audio?AUDIO:SHELL),key=e.request.mode==='navigate'?'index.html':u.pathname;
    const hit=await c.match(key);if(hit)return hit;
    const r=await fetch(e.request);if(audio&&r.status===200)await c.put(key,r.clone());return r;
  })());
});
