// build.py가 만든 파일입니다. sw.template.js를 고치세요.
const SHELL='shell-__SHELL__',AUDIO='__AUDIO__',FILES=__FILES__;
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
