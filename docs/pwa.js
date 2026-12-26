// 홈 화면 웹앱: 전체 파일을 받아 두고 인터넷 없이 쓴다. Xcode 앱(vocab:)에는 이미 다 들어 있어 건너뛴다.
(async()=>{
  if(!/^https?:$/.test(location.protocol)||!('serviceWorker'in navigator)||!window.caches)return;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  const $=id=>document.getElementById(id),box=$('pwa'),text=$('pwa-t'),btn=$('pwa-b'),bar=$('pwa-p');
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  // 아이폰은 홈 화면 앱과 사파리의 저장 공간이 따로라서, 홈 화면에서 열었을 때만 내려받는다
  if(ios&&!installed){text.textContent='앱처럼 쓰려면 사파리 공유 버튼에서 “홈 화면에 추가”를 누르고, 새로 생긴 아이콘으로 여세요.';box.hidden=false;return}
  let files;
  try{files=await(await fetch('files.json')).json()}catch{return}
  const cache=await caches.open(files.cache),have=new Set((await cache.keys()).map(r=>new URL(r.url).pathname.split('/').pop()));
  let left=files.audio.filter(f=>!have.has(f));
  if(!left.length)return;
  const total=files.audio.length;
  const ask=m=>{text.textContent=m;btn.textContent='내려받기';btn.hidden=false;bar.hidden=true;box.hidden=false};
  ask(`발음을 모두 받아 두면 인터넷 없이 쓸 수 있습니다. 약 ${files.mb}MB이니 와이파이에서 받으세요.`);
  btn.onclick=async()=>{
    btn.hidden=true;bar.hidden=false;bar.max=total;let failed=false;
    const show=()=>{const n=total-left.length;bar.value=n;text.textContent=`내려받는 중 ${Math.floor(n/total*100)}%. 끝날 때까지 화면을 켜 두세요.`};
    show();navigator.storage?.persist?.().catch(()=>{});
    const queue=[...left],done=new Set;
    await Promise.all(Array.from({length:5},async()=>{
      for(let f;!failed&&(f=queue.shift());){
        try{const u='audio/'+f,r=await fetch(u);if(!r.ok)throw 0;if(!await cache.match(u))await cache.put(u,r);done.add(f);left=left.filter(x=>x!==f);show()}
        catch{failed=true}
      }
    }));
    if(left.length)return ask('내려받기가 중간에 멈췄습니다. 다시 누르면 남은 것부터 받습니다.');
    bar.hidden=true;text.textContent='다 받았습니다. 이제 인터넷 없이 쓸 수 있습니다.';setTimeout(()=>box.hidden=true,6000);
  };
})();
