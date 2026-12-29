{
const $=i=>document.getElementById(i);
const POS={v:'동사',n:'명사',a:'형용사',adv:'부사',prep:'전치사',pron:'대명사',num:'수사',conj:'접속사',part:'조사'};
const TABS=[['all','전체'],['v','동사'],['n','명사'],['a','형용사'],['adv','부사'],['prep','전치사'],['etc','그 외']];
const CTABS=[['all','전체'],['n','명사'],['a','형용사'],['pron','대명사'],['num','수사'],['v','동사 활용']];
const ETC=['pron','num','conj','part'];
const CASES=[['주격','кто́? что́?'],['생격','кого́? чего́?'],['여격','кому́? чему́?'],['대격','кого́? что́?'],['조격','ке́м? че́м?'],['전치격','о ко́м? о чём?']];
const GEN={m:'남성',f:'여성',n:'중성',pl:'복수형 명사'};
const ASP={i:'불완료상',p:'완료상',b:'양태(불완료·완료 겸용)'};
const PAGE=100;
const ICON={
 play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>',
 star:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.500 2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z"/></svg>'};

const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const red=s=>esc(s).replace(/(\p{L}\u0301|ё)/gu,'<i class="s">$1</i>');
const flat=s=>s.toLowerCase().replace(/\u0301/g,'').replace(/ё/g,'е').trim();
const store={get(k,d){try{return JSON.parse(localStorage.getItem('ruvoca.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ruvoca.'+k,JSON.stringify(v))}catch{}}};

let W=[],byKey=new Map,F=null,X=null,view='list',mode='words';
const st=Object.assign({pos:'all',pages:{},hide:false,slow:false,cpos:'all',cur:null,rank:'n',card:{order:'rand',src:'all',pos:'all',range:0,seed:1},ci:{},auto:false,ex:true},store.get('state',{}));
const save=()=>store.set('state',st);

/* ---------- 소리: 여러 단어를 이어 붙인 mp3에서 필요한 부분만 잘라 재생 ---------- */
const au=new Audio();au.preload='auto';
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const packs=new Map,urls=new Map;
let token=0,unlocked=false,marked=null;
function pack(name){
  if(!packs.has(name))packs.set(name,fetch('audio/'+name+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{packs.delete(name);throw e}));
  return packs.get(name);
}
async function clipUrl([p,o,l]){
  const id=p+':'+o;
  if(!urls.has(id)){const b=await pack(p);urls.set(id,URL.createObjectURL(new Blob([b.slice(o,o+l)],{type:'audio/mpeg'})))}
  return urls.get(id);
}
function mark(el){marked?.classList.remove('on');marked=el||null;marked?.classList.add('on')}
async function play(clips,els=[],follow=false){
  const t=++token;au.pause();mark(null);$('run').textContent='이어 듣기';
  if(!unlocked){unlocked=true;au.src=SILENT;au.play().catch(()=>{})} // 첫 터치에서 재생 권한 확보(iOS)
  try{
    for(let i=0;i<clips.length;i++){
      const u=await clipUrl(clips[i]);if(t!==token)return;
      au.src=u;au.playbackRate=st.slow?.65:1;au.preservesPitch=true;mark(els[i]);
      if(follow&&els[i])els[i].scrollIntoView({block:'nearest'});
      const end=new Promise((ok,no)=>{au.onended=ok;au.onerror=()=>no(Error('audio'))});
      await au.play();au.playbackRate=st.slow?.65:1;await end;if(t!==token)return;
      if(i<clips.length-1)await new Promise(r=>setTimeout(r,follow?900:350));
      if(t!==token)return;
    }
    mark(null);
  }catch(e){if(t===token&&e.name!=='AbortError'){mark(null);toast('소리를 재생하지 못했습니다. 연결을 확인하고 다시 눌러 주세요.')}}
  if(t===token&&follow)$('run').textContent='이어 듣기';
}
function stop(){token++;au.pause();mark(null);$('run').textContent='이어 듣기'}
let tt;function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,3500)}

/* ---------- 즐겨찾기: 계정에 저장, 연결 전에는 이 브라우저에 보관 ---------- */
let favs=new Set(store.get('favs',[])),pend=store.get('pend',{}),col=null;
const busy=new Set;
function keep(){store.set('favs',[...favs]);store.set('pend',pend);$('favn').textContent=favs.size||''}
async function push(k){
  if(!col||busy.has(k)||!(k in pend))return;
  busy.add(k);const v=pend[k];
  try{
    if(v)await col.doc(k).set({w:byKey.get(k)?.id||k,at:Date.now()});else await col.doc(k).delete();
    if(pend[k]===v)delete pend[k];
  }catch(e){if(e?.code==='invalid_argument'||e?.code==='revoked')col=null}
  busy.delete(k);keep();if(k in pend&&pend[k]!==v)push(k);
}
function toggleFav(k){
  const on=!favs.has(k);on?favs.add(k):favs.delete(k);pend[k]=on;keep();push(k);
  document.querySelectorAll('[data-star="'+k+'"]').forEach(b=>star(b,on));
}
function star(b,on){b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'즐겨찾기 해제':'즐겨찾기 추가')}
(async()=>{
  try{
    const db=await window.claude?.use?.('db'),user=db&&await window.claude.use('user'),id=user&&await user.id();
    if(!id)return;
    col=db.collection('data/users/'+id);
    col.onSnapshot(s=>{
      if(s.metadata.fromCache)return;
      const n=new Set(s.docs.map(d=>d.id));for(const k in pend)pend[k]?n.add(k):n.delete(k);
      const same=n.size===favs.size&&[...n].every(k=>favs.has(k));favs=n;keep();
      if(!same){document.querySelectorAll('[data-star]').forEach(b=>star(b,favs.has(b.dataset.star)));if(mode==='favorites')draw();else if(mode==='cards'&&st.card.src==='fav'&&!at&&!open)deal()}
    },()=>{col=null});
    Object.keys(pend).forEach(push);
  }catch{}
})();

/* ---------- 순위: n=종합, c=회화(자막). 한쪽 순위에만 있는 단어도 있다 ---------- */
const RANK={n:'종합',c:'회화'};
const ranked=all=>{const r=st.rank;return W.filter(w=>all||w[r]).sort((a,b)=>(a[r]||9999)-(b[r]||9999)||(a.n||a.c)-(b.n||b.c))};
const snd=w=>st.rank==='c'&&w.ca||w.a||w.ca,exs=w=>st.rank==='c'&&w.cea||w.ea||w.cea;
const places=w=>['n','c'].filter(r=>w[r]).map(r=>`${RANK[r]} ${w[r]}위`).join(' · ');
function setRank(r){if(r===st.rank)return;stop();st.rank=r;st.card.range=0;save();rankUI();mode==='cards'?deal():draw()}
function rankUI(){for(const r of['n','c'])$('r-'+r).setAttribute('aria-pressed',st.rank===r);$('c-rank').value=st.rank}
$('r-n').onclick=()=>setRank('n');$('r-c').onclick=()=>setRank('c');$('c-rank').onchange=e=>setRank(e.target.value);

/* ---------- 예문: X[key]=[소리 묶음, [문장, 해석, 위치, 길이] 두 개]. 대괄호는 그 단어가 쓰인 자리 ---------- */
const xs=w=>{const x=X?.[w.key];return x?x.slice(1).map((e,i)=>`<p><button lang="ru" data-x="${i}" title="예문 듣기">${ICON.play}<span>${red(e[0]).replace(/\[/g,'<b>').replace(/\]/g,'</b>')}</span></button><span class="xk">${esc(e[1])}</span></p>`).join(''):''};
const xclip=(w,i)=>{const x=X[w.key],e=x[+i+1];return [x[0],e[2],e[3]]};

/* ---------- 단어 목록 ---------- */
const inPos=(w,p)=>p==='all'||(p==='etc'?ETC.includes(w.p):w.p===p);
function hits(q,arr){
  q=flat(q);if(!q)return arr;
  const a=[],b=[],c=[];
  for(const w of arr){const s=flat(w.w);
    if(s===q)a.unshift(w);else if(s.startsWith(q))a.push(w);else if(s.includes(q)||w.k.includes(q))b.push(w);
    else if(F&&F[w.key]?.set.some(x=>x===q||(q.length>2&&x.startsWith(q))))c.push(w)}
  return [...a,...b,...c];
}
function meta(w){
  if(w.p==='v')return ASP[w.as]+(w.pt?' · 짝 <span class="w2">'+red(w.pt)+'</span>':'');
  if(w.p==='n')return '명사 · '+GEN[w.g];
  return POS[w.p];
}
let full=[],shown=[],deck=[],at=0,open=false;
function chips(box,tabs,cur,count,pick){
  box.innerHTML=tabs.map(([k,l])=>`<button data-p="${k}" aria-pressed="${k===cur}">${l} <small>${count(k)}</small></button>`).join('');
  box.onclick=e=>{const b=e.target.closest('[data-p]');if(b)pick(b.dataset.p)};
}
const pkey=()=>mode+st.pos+(st.rank==='c'?'-c':'');
function draw(){
  const q=$('q').value,fav=mode==='favorites',base=fav?ranked(true).filter(w=>favs.has(w.key)):ranked(!!q);
  chips($('pos'),TABS,st.pos,k=>base.filter(w=>inPos(w,k)).length,p=>{stop();st.pos=p;save();draw()});
  const all=hits(q,base.filter(w=>inPos(w,st.pos)));
  const pk=pkey(),np=Math.max(1,Math.ceil(all.length/PAGE));
  let pg=q?0:Math.min(st.pages[pk]||0,np-1);if(q&&draw.q===q)pg=Math.min(draw.p||0,np-1);draw.q=q;draw.p=pg;
  full=all;shown=all.slice(pg*PAGE,pg*PAGE+PAGE);
  $('status').textContent=!all.length?'':q?`검색 결과 ${all.length}개`:`${TABS.find(t=>t[0]===st.pos)[1]} ${all.length}개, ${st.rank==='c'?'영화·드라마 자막에서 많이 나온 순서입니다. 왼쪽 숫자는 회화 순위입니다.':'여러 자료를 합쳐 많이 나온 순서입니다. 왼쪽 숫자는 종합 순위입니다.'}${fav&&all.some(w=>!w[st.rank])?` 줄표(–)는 ${RANK[st.rank]} 1000위 밖입니다.`:''}`;
  $('list').className=(st.hide?'hidek ':'')+(st.ex?'':'noex');$('ex').hidden=!shown.length;
  $('list').innerHTML=shown.map(w=>`<li data-k="${w.key}"><span class="n">${w[st.rank]||'–'}</span>
<div><button class="w" lang="ru" data-say title="발음 듣기">${red(w.w)}</button><span class="meta">${meta(w)}</span></div>
<div class="k"><span>${red(w.k)}</span>${w.ex?`<span class="ex"><button lang="ru" data-ex title="예시 듣기">${red(w.ex)}</button> ${esc(w.ek)}</span>`:''}</div>
<div class="act"><button class="tb ${w.t?'':'no'}" data-tab>${w.p==='v'?'활용':'격변화'}</button><button class="ic" data-say aria-label="발음 듣기">${ICON.play}</button><button class="ic star" data-star="${w.key}" aria-pressed="${favs.has(w.key)}" aria-label="${favs.has(w.key)?'즐겨찾기 해제':'즐겨찾기 추가'}">${ICON.star}</button></div><div class="xs">${xs(w)}</div></li>`).join('')
  ||`<li class="empty" style="display:block;border:0">${q?'찾는 단어가 없습니다. 다른 품사 칸이나 다른 철자로 찾아보세요.':mode==='favorites'?'아직 담은 단어가 없습니다. 단어장에서 별표를 누르면 여기에 모입니다.':''}</li>`;
  $('pager').hidden=np<2;$('run').hidden=!shown.length;
  $('page').innerHTML=Array.from({length:np},(_,i)=>`<option value="${i}"${i===pg?' selected':''}>${i*PAGE+1}–${Math.min(all.length,(i+1)*PAGE)}번째</option>`).join('');
  $('prev').disabled=pg===0;$('next').disabled=pg===np-1;
  if(!rail.drag)new Set(shown.map(w=>snd(w)[0])).forEach(p=>pack(p).catch(()=>{}));
  railBuild();
}
function go(p){stop();const q=$('q').value;if(q)draw.p=p;else{st.pages[pkey()]=p;save()}draw();scrollTo({top:0})}
$('prev').onclick=()=>go(+$('page').value-1);$('next').onclick=()=>go(+$('page').value+1);$('page').onchange=e=>go(+e.target.value);
$('q').oninput=()=>{stop();draw()};
$('ex').onclick=()=>{st.ex=!st.ex;save();toggles();$('list').classList.toggle('noex',!st.ex)};
$('hide').onclick=()=>{st.hide=!st.hide;save();toggles();draw()};
$('slow').onclick=$('c-slow').onclick=()=>{st.slow=!st.slow;save();toggles()};
$('run').onclick=()=>{
  if($('run').textContent==='멈추기')return stop();
  const lis=[...$('list').querySelectorAll('li[data-k]')];play(shown.map(snd),lis,true);$('run').textContent='멈추기'};
function toggles(){$('ex').setAttribute('aria-pressed',st.ex);$('hide').setAttribute('aria-pressed',st.hide);for(const i of['slow','c-slow'])$(i).setAttribute('aria-pressed',st.slow);$('c-auto').setAttribute('aria-pressed',st.auto)}
$('list').onclick=e=>{
  const li=e.target.closest('li[data-k]');if(!li)return;const w=byKey.get(li.dataset.k),b=e.target.closest('button');
  if(!b){const k=e.target.closest('.k,.xk');if(k&&st.hide)k.classList.toggle('open');return}
  if('say'in b.dataset)play([snd(w)],[li.querySelector('.w')]);
  else if('ex'in b.dataset)play([exs(w)],[b]);
  else if('x'in b.dataset)play([xclip(w,b.dataset.x)],[b]);
  else if('star'in b.dataset)toggleFav(w.key);
  else if('tab'in b.dataset){st.cur=w.key;save();location.hash='cases'}
};

/* ---------- 오른쪽 번호 막대: 누른 채 끌면 전체 목록 어디로든 간다. 번호는 목록 왼쪽 숫자와 같다 ---------- */
const rail={el:$('rail'),i:0,drag:null,hold:0,timer:0,at:-1};
const listBar=document.querySelector('#view-list .bar'),stuck=()=>(parseFloat(getComputedStyle(listBar).top)||0)+listBar.offsetHeight;
function railBuild(){
  const n=full.length,on=!$('q').value&&n>=15;
  $('view-list').classList.toggle('railed',on);rail.el.hidden=!on;if(!on||rail.drag)return;
  railPlace();
  const h=rail.el.clientHeight,no=i=>full[i][st.rank],marks=[[0,no(0)]];
  let end=n-1;while(end>0&&!no(end))end--; // 즐겨찾기에는 순위 밖 단어가 끝에 올 수 있다
  for(let r=100;r<=1000;r+=100){const i=full.findIndex(w=>w[st.rank]>=r);if(i>0&&i<end)marks.push([i,r])}
  if(end>0)marks.push([end,no(end)]);
  const y=i=>i/(n-1)*h,keep=[];
  marks.forEach((m,k)=>{if(!k||k===marks.length-1||y(m[0])-y(keep.at(-1)[0])>=20&&y(end)-y(m[0])>=20)keep.push(m)});
  $('rail-marks').innerHTML=keep.filter(m=>m[1]).map(([i,r])=>`<i style="top:${i/(n-1)*100}%">${r}</i>`).join('');
  rail.el.setAttribute('aria-valuemax',n);railSync();
}
function railPlace(){rail.el.style.top=Math.max(listBar.getBoundingClientRect().bottom,stuck())+22+'px'}
function railThumb(i){
  rail.i=i;const w=full[i],r=w[st.rank]||'–';
  $('rail-thumb').style.top=i/(full.length-1)*100+'%';$('rail-thumb').textContent=r;
  rail.el.setAttribute('aria-valuenow',i+1);rail.el.setAttribute('aria-valuetext',`${r}번 ${w.w}`);
}
function railSync(){ // 지금 맨 위에 보이는 단어로 손잡이를 옮긴다
  if(rail.el.hidden||rail.drag||!rail.el.offsetParent&&$('view-list').hidden)return;
  railPlace();if(performance.now()<rail.hold)return;
  const li=$('list').children,top=stuck()+8;let a=0,b=li.length-1;
  while(a<b){const m=a+b>>1;li[m].getBoundingClientRect().bottom>top?b=m:a=m+1}
  railThumb(Math.min(draw.p*PAGE+a,full.length-1));
}
function jump(i){
  const p=Math.floor(i/PAGE);
  if(p!==draw.p){st.pages[pkey()]=p;draw()}
  const li=$('list').children[i-p*PAGE];if(!li)return;
  rail.hold=performance.now()+300;
  scrollTo({top:li.getBoundingClientRect().top+scrollY-stuck(),behavior:'instant'});
  $('list').querySelector('.hit')?.classList.remove('hit');li.classList.add('hit');
}
function railMove(y){
  const {top,h}=rail.drag,i=Math.round(Math.min(1,Math.max(0,(y-top)/h))*(full.length-1));
  const tip=$('rail-tip');tip.style.top=Math.min(top+h,Math.max(top,y))+'px';
  if(i===rail.at)return;rail.at=i;railThumb(i);
  const w=full[i];tip.innerHTML=`<b>${w[st.rank]||'–'}</b><span><span lang="ru">${red(w.w)}</span>${st.hide?'':`<small>${esc(w.k)}</small>`}</span>`;
  clearTimeout(rail.timer);rail.timer=setTimeout(()=>jump(i),90);
}
function railEnd(){
  if(!rail.drag)return;
  clearTimeout(rail.timer);const i=rail.at;jump(i);rail.drag=null;rail.at=-1;rail.el.classList.remove('drag');$('rail-tip').hidden=true;
  draw();jump(i);railPlace();railThumb(i);
}
rail.el.onpointerdown=e=>{
  if(e.button||rail.drag)return;e.preventDefault();stop();
  const r=rail.el.getBoundingClientRect();rail.drag={top:r.top,h:r.height,id:e.pointerId};
  rail.el.setPointerCapture(e.pointerId);rail.el.classList.add('drag');$('rail-tip').hidden=false;railMove(e.clientY);
};
rail.el.onpointermove=e=>{if(rail.drag?.id===e.pointerId)railMove(e.clientY)};
rail.el.onpointerup=rail.el.onpointercancel=rail.el.onlostpointercapture=e=>{if(rail.drag?.id===e.pointerId)railEnd()};
rail.el.oncontextmenu=e=>e.preventDefault();
rail.el.onkeydown=e=>{
  const n=full.length-1,to={ArrowDown:rail.i+1,ArrowUp:rail.i-1,PageDown:rail.i+PAGE,PageUp:rail.i-PAGE,Home:0,End:n}[e.key];
  if(to===undefined)return;e.preventDefault();stop();const i=Math.min(n,Math.max(0,to));jump(i);railThumb(i);
};
let railTick=0;addEventListener('scroll',()=>{railTick||=requestAnimationFrame(()=>{railTick=0;railSync()})},{passive:true});
addEventListener('resize',()=>{if(!rail.el.hidden)railBuild()});
let railHead=0;new ResizeObserver(()=>{const y=$('view-list').offsetTop;if(y!==railHead&&!rail.el.hidden&&!rail.drag){railHead=y;railBuild()}}).observe(document.body); // 위쪽 안내가 뜨거나 사라질 때

/* ---------- 카드: 누르면 뜻, 한 번 더 누르면 다음 장 ---------- */
$('c-say').innerHTML=ICON.play;$('c-star').innerHTML=ICON.star;
$('c-pos').innerHTML=TABS.map(([k,l])=>`<option value="${k}">${k==='all'?'모든 품사':l}</option>`).join('');
const slot=()=>{const c=st.card;return [c.order,c.src,c.pos,c.range].join('-')+(st.rank==='c'?'-c':'')};
function shuffle(a,seed){a=[...a];let s=seed>>>0;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(){ // 고른 조건으로 카드 묶음을 만든다. 순서와 위치는 기억된다
  const c=st.card,pool=ranked(c.src==='fav').filter(w=>(c.src==='all'||favs.has(w.key))&&inPos(w,c.pos));
  if((c.range-1)*PAGE>=pool.length)c.range=0;
  $('c-src').value=c.src;$('c-pos').value=c.pos;
  $('c-range').innerHTML='<option value="0">모든 구간</option>'+(pool.length>PAGE?Array.from({length:Math.ceil(pool.length/PAGE)},(_,i)=>`<option value="${i+1}">${i*PAGE+1}–${Math.min(pool.length,(i+1)*PAGE)}번째</option>`).join(''):'');
  $('c-range').value=c.range;
  for(const o of['rand','freq'])$('o-'+o).setAttribute('aria-pressed',c.order===o);
  $('c-re').textContent=c.order==='rand'?'다시 섞기':'처음부터';
  const part=c.range?pool.slice((c.range-1)*PAGE,c.range*PAGE):pool;
  deck=c.order==='rand'?shuffle(part,c.seed):part;
  at=Math.min(st.ci[slot()]||0,deck.length);open=false;save();face();
}
function face(){
  const w=deck[at],n=deck.length;$('card').className=open?'back':'';$('c-x').innerHTML=w&&open?xs(w):'';
  $('c-count').textContent=n?`${Math.min(at+1,n)} / ${n}`:'0 / 0';$('c-bar').style.width=n?at/n*100+'%':0;
  $('c-prev').disabled=!at;$('c-next').disabled=!w;$('c-say').hidden=$('c-star').hidden=!w;
  if(!w){$('card').innerHTML=n?'<span class="msg">카드를 모두 봤습니다.</span><span class="ch">누르면 처음부터 다시 봅니다</span>'
    :`<span class="msg">${st.card.src==='fav'?'즐겨찾기한 단어가 없습니다.':'단어가 없습니다.'}</span><span class="ch">${st.card.src==='fav'?'누르면 전체 단어로 바꿉니다':''}</span>`;return}
  $('c-star').dataset.star=w.key;star($('c-star'),favs.has(w.key));
  $('card').innerHTML=`<span class="cw" lang="ru" style="--l:${w.w.replace(/\u0301/g,'').length}">${red(w.w)}</span>`+(open
    ?`<span class="meta">${meta(w)}</span><span class="meta">${places(w)}</span><span class="ck">${red(w.k)}</span>${w.ex?`<span class="cx"><span lang="ru">${red(w.ex)}</span> ${esc(w.ek)}</span>`:''}<span class="ch">누르면 다음 카드</span>`
    :'<span class="ch">누르면 뜻이 보입니다</span>');
  for(const x of deck.slice(at,at+4))pack(snd(x)[0]).catch(()=>{});
}
function step(d){stop();at=Math.max(0,Math.min(deck.length,at+d));open=false;st.ci[slot()]=at;save();face();if(st.auto&&deck[at])play([snd(deck[at])])}
function again(){stop();if(st.card.order==='rand')st.card.seed=Math.random()*2**32>>>0;for(const k in st.ci)if(k===slot()||(st.card.order==='rand'&&k.startsWith('rand')))delete st.ci[k];deal()}
function press(){
  if(!deck.length){if(st.card.src==='fav'){st.card.src='all';deal()}return}
  if(!deck[at])return again();
  if(open)step(1);else{open=true;face()}
}
$('card').onclick=press;$('c-x').onclick=e=>{const b=e.target.closest('[data-x]');b?play([xclip(deck[at],b.dataset.x)],[b]):press()};$('c-prev').onclick=()=>step(-1);$('c-next').onclick=()=>step(1);$('c-re').onclick=again;
$('c-say').onclick=()=>play([snd(deck[at])]);$('c-star').onclick=()=>toggleFav(deck[at].key);
$('c-auto').onclick=()=>{st.auto=!st.auto;save();toggles();if(st.auto&&deck[at])play([snd(deck[at])])};
for(const [i,k] of[['c-src','src'],['c-pos','pos'],['c-range','range']])$(i).onchange=e=>{stop();st.card[k]=k==='range'?+e.target.value:e.target.value;if(k!=='range')st.card.range=0;deal()};
for(const o of['rand','freq'])$('o-'+o).onclick=()=>{stop();st.card.order=o;deal()};
addEventListener('keydown',e=>{
  if(mode!=='cards'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input'))return;
  if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1);
  else if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();press()}
});

/* ---------- 격변화 ---------- */
const canTable=w=>!!w.t;
function drawCases(scroll){
  const T=ranked(true).filter(canTable),cin=(w,k)=>k==='all'||w.p===k;
  chips($('cpos'),CTABS,st.cpos,k=>T.filter(w=>cin(w,k)).length,p=>{st.cpos=p;save();drawCases(true)});
  const l=hits($('cq').value,T.filter(w=>cin(w,st.cpos))).slice(0,$('cq').value?60:2000);
  $('clist').innerHTML=l.map(w=>`<li><button data-k="${w.key}"${w.key===st.cur?' aria-current="true"':''}><b lang="ru">${red(w.w)}</b><span>${red(w.k)}</span></button></li>`).join('')||'<li class="empty">찾는 단어가 없습니다.</li>';
  if(scroll){const c=$('clist').querySelector('[aria-current]');$('clist').scrollTop=c?c.offsetTop-$('clist').offsetTop-60:0}
}
$('cq').oninput=()=>drawCases();
$('clist').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;st.cur=b.dataset.k;save();
  $('clist').querySelector('[aria-current]')?.removeAttribute('aria-current');b.setAttribute('aria-current','true');drawTable();
  if(innerWidth<=760)$('table').scrollIntoView()};
let stem=0;
function cell(x,f){
  if(!x)return '<span class="dash">없음</span>';
  return x.split('/').map(y=>{
    let i=0,n=0;while(i<y.length&&n<stem){i++;while(y[i]==='\u0301')i++;n++}
    const h=stem?red(y.slice(0,i))+'<u>'+red(y.slice(i))+'</u>':red(y);
    return `<button lang="ru" data-f="${esc(y)}" title="발음 듣기">${h}</button>`}).join('<span class="or">/</span>');
}
function lcp(a){a=a.flatMap(x=>x.split('/')).filter(Boolean).map(s=>s.replace(/\u0301/g,''));if(!a.length)return 0;let i=0;while(a.every(s=>i<s.length&&s[i]===a[0][i]))i++;return i>=2?i:0}
function drawTable(){
  const w=byKey.get(st.cur);if(!w)return;
  const f=F?.[w.key];
  const head=`<div class="top"><h2 lang="ru">${red(w.w)}</h2><button class="ic" data-head aria-label="발음 듣기">${ICON.play}</button><button class="ic star" data-star="${w.key}" aria-pressed="${favs.has(w.key)}" aria-label="즐겨찾기">${ICON.star}</button></div>
<p class="g">${red(w.k)}<br><span class="meta">${meta(w)}${w.p==='n'?(w.an?' · 활동체':' · 비활동체'):''}<br>${places(w)}</span></p>`;
  if(!f){$('table').innerHTML=head+'<p>변화표를 불러오는 중입니다.</p>';return}
  let h='';const g=f.f,ro=(c,tds)=>`<tr><th scope="row">${c[0]}<small lang="ru">${c[1]?red(c[1]):''}</small></th>${tds}</tr>`;
  if(w.t==='n'){
    stem=lcp(g);const cols=[['단수',0],['복수',6]].filter(([,o])=>g.slice(o,o+6).some(Boolean));if(cols.length<2)stem=lcp(g);
    h=`<table><thead><tr><th>격</th>${cols.map(c=>`<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${CASES.map((c,i)=>ro(c,cols.map(([,o])=>`<td>${cell(g[o+i])}</td>`).join(''))).join('')}</tbody></table>`;
    if(f.loc)h+=`<p class="note">장소·시간을 나타내는 в, на 뒤에서는 특별한 전치격을 씁니다: <span lang="ru">${red(f.loc)}</span></p>`;
  }else if(w.t==='c'){
    stem=0;h=`<table><thead><tr><th>격</th><th scope="col">형태</th></tr></thead><tbody>${CASES.map((c,i)=>ro(c,`<td>${cell(g[i])}</td>`)).join('')}</tbody></table>`;
  }else if(w.t==='a'){
    const cols=[['m','남성'],['n','중성'],['f','여성'],['pl','복수']].filter(c=>g[c[0]]);
    if(!g.n&&g.m)cols[0][1]='남성·중성';
    stem=lcp(cols.flatMap(c=>g[c[0]]));
    h=`<table class="adj"><thead><tr><th>격</th>${cols.map(c=>`<th scope="col">${c[1]}</th>`).join('')}</tr></thead><tbody>${CASES.map((c,i)=>ro(c,cols.map(k=>`<td data-l="${k[1]}">${cell(g[k[0]][i])}</td>`).join(''))).join('')}</tbody></table>
<p class="note">대격에 두 형태가 있으면 앞은 비활동체(사물), 뒤는 활동체(사람·동물)에 씁니다.</p>`;
    stem=0;
    if(f.sh)h+=`<h3>단어미형</h3><table class="mini"><tbody>${['남성','여성','중성','복수'].map((l,i)=>ro([l,''],`<td>${cell(f.sh[i])}</td>`)).join('')}</tbody></table>`;
    if(f.cmp)h+=`<h3>비교급</h3><table class="mini"><tbody>${ro(['더 ~한',''],`<td>${cell(f.cmp)}</td>`)}</tbody></table>`;
  }else if(w.t==='s'){
    stem=0;h=`<table class="mini"><tbody>${['남성','여성','중성','복수'].map((l,i)=>ro([l,''],`<td>${cell(f.sh[i])}</td>`)).join('')}</tbody></table>`;
  }else{
    stem=0;const pr=g.slice(0,6),t=w.as==='p'||f.fut?'미래':w.as==='b'?'현재·미래':'현재';
    const one=pr.filter(Boolean).length<3;
    h=`<h3>${t}</h3><table><thead><tr><th>인칭</th><th scope="col">단수</th><th scope="col">복수</th></tr></thead><tbody>${[['1인칭','я́ / мы́'],['2인칭','ты́ / вы́'],['3인칭','о́н, она́ / они́']].map((c,i)=>one&&i<2?'':ro(c,`<td>${cell(g[i])}</td><td>${cell(g[i+3])}</td>`)).join('')}</tbody></table>
<h3>과거</h3><table class="mini"><tbody>${['남성','여성','중성','복수'].map((l,i)=>g[6+i]?ro([l,''],`<td>${cell(g[6+i])}</td>`):'').join('')}</tbody></table>`;
    if(g[10])h+=`<h3>명령</h3><table class="mini"><tbody>${ro(['너',''],`<td>${cell(g[10])}</td>`)}${ro(['당신·너희',''],`<td>${cell(g[11])}</td>`)}</tbody></table>`;
  }
  $('table').innerHTML=head+(f.note?`<p class="note">${red(f.note)}</p>`:'')+`<p><button class="tg" data-all>표 전체 듣기</button></p>`+h;
  pack(f.p).catch(()=>{});
}
$('table').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const w=byKey.get(st.cur),f=F?.[w.key],clip=y=>[f.p,...f.a[y]];
  if('star'in b.dataset)toggleFav(w.key);
  else if('head'in b.dataset)play([snd(w)]);
  else if('f'in b.dataset)play([clip(b.dataset.f)],[b]);
  else if('all'in b.dataset){
    if(b.textContent==='멈추기'){stop();b.textContent='표 전체 듣기';return}
    const bs=[...$('table').querySelectorAll('[data-f]')];const p=play(bs.map(x=>clip(x.dataset.f)),bs);b.textContent='멈추기';p.then(()=>b.textContent='표 전체 듣기')}
};

/* ---------- 화면 전환 ---------- */
function route(){
  const h=location.hash.slice(1);mode=['words','cards','cases','favorites'].includes(h)?h:'words';stop();
  for(const m of['words','cards','cases','favorites'])m===mode?$('nav-'+m).setAttribute('aria-current','page'):$('nav-'+m).removeAttribute('aria-current');
  $('view-list').hidden=mode==='cases'||mode==='cards';$('view-cards').hidden=mode!=='cards';$('view-cases').hidden=mode!=='cases';
  if(!W.length)return;
  if(mode==='cases'){if(!byKey.get(st.cur)?.t)st.cur=W.find(w=>w.p==='n').key;
    if(!inC(byKey.get(st.cur)))st.cpos='all';$('cq').value='';drawCases(true);drawTable()}
  else if(mode==='cards'){if(st.card.seed===1)st.card.seed=Math.random()*2**32>>>0;deal()}
  else draw();
  scrollTo({top:0,behavior:'instant'});
}
const inC=w=>st.cpos==='all'||w.p===st.cpos;
addEventListener('hashchange',route);
const lines=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json()};
async function boot(){
  const ex=lines('ex.json').catch(()=>null);
  try{W=await lines('words.json')}catch{$('status').innerHTML='단어를 불러오지 못했습니다. <button class="tg" id="retry">다시 시도</button>';$('retry').onclick=boot;return}
  W.forEach(w=>byKey.set(w.key,w));keep();route();
  ex.then(x=>{X=x;if(!x)return toast('예문을 불러오지 못했습니다. 새로고침해 주세요.');
    $('list').querySelectorAll('li[data-k]').forEach(li=>{li.querySelector('.xs').innerHTML=xs(byKey.get(li.dataset.k))});if(mode==='cards'&&open)face()});
  try{const a=await lines('forms.json');F={};for(const x of a){x.set=Object.keys(x.a).map(flat);F[x.key]=x}if(mode==='cases')drawTable()}
  catch{toast('변화표를 불러오지 못했습니다. 새로고침해 주세요.')}
}
toggles();rankUI();keep();route();boot();
}
