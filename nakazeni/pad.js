// NAKAZENÍ – ovládač v mobile: dva joysticky, tlačidlo predmetu a výsuvný panel.
(function(){
const $=id=>document.getElementById(id);
const COLS=window.NAK_COLS,CHARS=window.NAK_CHARS;
const qs=new URLSearchParams(location.search);
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const P=$('P'),code=clean(qs.get('r'));
let pid=store.get('hry-pid');if(!pid){pid='p'+Math.random().toString(36).slice(2,12);store.set('hry-pid',pid)}
let name=store.get('hry-name')||'';
let col=Number(store.get('nak-col'));if(!Number.isInteger(col)||col<0||col>=COLS.length){const l=Number(store.get('hry-col'));col=Number.isInteger(l)&&l>=0&&l<COLS.length?l:Math.floor(Math.random()*COLS.length)}
let ch=Number(store.get('nak-ch'))||0;if(ch<0||ch>=CHARS.length)ch=0;
const SID=Math.random().toString(36).slice(2,9);
let seq=0,st=null,stAt=0,hs=null,stN=-1,ready=false,leaving=false;
const inp={mx:0,my:0,jh:false,jc:0,uc:0,cmd:null,cn:0};

// ---------- panel: meno, postavička, farba ----------
const svg=i=>{
  const hat=i===0?'<path d="M14 26 Q30 4 46 26 Z" fill="currentColor" stroke="#000" stroke-width="2"/><rect x="10" y="24" width="40" height="5" rx="2" fill="currentColor" stroke="#000" stroke-width="2"/>'
   :i===1?'<path d="M15 26 Q30 8 45 26 Z" fill="currentColor" stroke="#000" stroke-width="2"/><rect x="38" y="23" width="16" height="5" rx="2" fill="currentColor" stroke="#000" stroke-width="2"/>'
   :'<path d="M24 22 L27 6 L30 20 L33 4 L36 22 Z" fill="currentColor" stroke="#000" stroke-width="2"/>';
  return '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="34" r="14" fill="#f1c7a1" stroke="#000" stroke-width="2"/><circle cx="25" cy="34" r="2"/><circle cx="35" cy="34" r="2"/>'+hat+'</svg>';
};
$('chars').innerHTML=CHARS.map((n,i)=>'<button data-i="'+i+'" aria-label="'+n+'">'+svg(i)+n+'</button>').join('');
$('cols').innerHTML=COLS.map((c,i)=>'<button data-i="'+i+'" aria-label="'+c[1]+'" style="background:'+c[0]+'"></button>').join('');
$('nm').value=name;
function drawPanel(){
  document.documentElement.style.setProperty('--pc',COLS[col][0]);
  for(const b of $('chars').children){b.classList.toggle('sel',+b.dataset.i===ch);b.style.color=COLS[col][0]}
  const used=new Set((st&&st.used)||[]);const mine=st&&st.pl&&st.pl[pid];
  for(const b of $('cols').children){const i=+b.dataset.i;b.classList.toggle('sel',i===col);b.classList.toggle('used',used.has(i)&&!(mine&&mine.c===i))}
  $('pName').textContent=name||'Hráč';
}
$('chars').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;ch=+b.dataset.i;store.set('nak-ch',ch);drawPanel();send(true)});
$('cols').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('used'))return;col=+b.dataset.i;store.set('nak-col',col);drawPanel();send(true)});
$('nm').addEventListener('input',()=>{name=$('nm').value.trim().slice(0,14);drawPanel()});
$('ok').addEventListener('click',()=>{
  name=$('nm').value.trim().slice(0,14)||'Hráč';store.set('hry-name',name);ready=true;
  P.classList.remove('open');try{document.activeElement.blur()}catch(e){}
  try{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}
  try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
  drawPanel();send(true);
});
$('tab').addEventListener('click',()=>{P.classList.add('open')});
$('lead').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;inp.cmd=b.dataset.c;inp.cn++;send(true);if(b.dataset.c==='start'){ready=true;P.classList.remove('open')}});

// ---------- sieť ----------
const net=window.NakNet.pad(code,onSt);
function send(force){
  const m={t:'p',pid,s:SID,n:++seq,name:name||'Hráč',c:col,ch,rd:ready,mx:+inp.mx.toFixed(2),my:+inp.my.toFixed(2),jh:inp.jh,jc:inp.jc,uc:inp.uc,cmd:inp.cmd,cn:inp.cn};
  net.send(m,!force);lastSend=performance.now();
}
let lastSend=0,dirty=false;
setInterval(()=>{const now=performance.now();if(dirty&&now-lastSend>45){dirty=false;send(false)}else if(now-lastSend>400)send(true)},30);
function onSt(d){
  if(d.s!==hs){hs=d.s;stN=-1}if(d.n<=stN)return;stN=d.n;st=d;stAt=performance.now();
  if(d.go&&/^\.\.\/\?r=[A-Z0-9]{1,6}&auto=1$/.test(d.go)&&!leaving){leaving=true;$('pst').textContent='Späť do lobby…';setTimeout(()=>location.href=d.go,150);return}
  for(const e of d.ev||[])if(e.pid===pid){
    if(e.k==='inf'){buzz([80,60,200]);$('hit').classList.add('on');setTimeout(()=>$('hit').classList.remove('on'),700)}
    else buzz(40);
  }
  render();
}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function render(){
  const ok=st&&performance.now()-stAt<4000;
  $('pst').textContent=ok?'Pripojené k obrazovke'+(code?' · '+code:''):'Hľadám obrazovku '+code+'…';
  if(!ok){$('role').textContent='SPOJENIE…';return}
  const me=st.pl&&st.pl[pid];
  if(me&&me.c!==col){col=me.c;store.set('nak-col',col)}
  drawPanel();
  const isLead=st.lead===pid&&(st.ph==='menu'||st.ph==='end');
  $('lead').classList.toggle('on',isLead);
  if(isLead){$('lMin').textContent=st.set.min+' min';$('lBots').textContent=st.set.bots;$('lDiff').textContent=st.set.diff==='hard'?'Náročná':'Stredná'}
  const r=$('role');
  if(st.ph==='menu'){r.textContent=isLead?'TY SPÚŠŤAŠ HRU':'ČAKÁ SA NA ŠTART';r.className=''}
  else if(st.ph==='end'){r.textContent=st.win==='inf'?'VYHRALI NAKAZENÍ':'VYHRALI ZDRAVÍ';r.className=''}
  else if(me){r.textContent=me.inf?'NAKAZENÝ – CHYŤ ICH!':st.ph==='count'?'UTEKAJ!':'ZDRAVÝ – UTEKAJ';r.className=me.inf?'inf':''}
  const fx=[];if(me){if(me.fz>0)fx.push('zamrznutý '+me.fz+' s');if(me.tr>0)fx.push('v pasci');if(me.sl>0)fx.push('spomalený '+me.sl+' s');if(me.pj>0)fx.push('skok ×3 '+me.pj+' s');if(me.sp>0)fx.push('rýchlosť ×2 '+me.sp+' s')}
  $('fx').textContent=fx.join(' · ');
  const tl=st.ph==='count'?st.cd:st.tl;$('pTime').textContent=st.ph==='play'||st.ph==='count'?Math.floor(tl/60)+':'+String(tl%60).padStart(2,'0'):'';
  const u=$('use'),it=me&&me.it,nr=me&&me.nr;u.className=it?'has '+it:nr?'has near':'';u.textContent=it==='bomb'?'HOĎ ELIXÍR':it==='ice'?'HOĎ VLOČKU':it==='jump'?'SKOK ×3':it==='speed'?'RÝCHLO ×2':nr?'ZOBER':'—';
}
setInterval(render,500);

// ---------- joysticky ----------
const R=62;
function stick(zone,el,onMove,onEnd,onTap){
  let id=null,ox=0,oy=0,t0=0,moved=0;
  zone.addEventListener('pointerdown',e=>{if(id!==null||P.classList.contains('open'))return;e.preventDefault();id=e.pointerId;try{zone.setPointerCapture(id)}catch(x){}
    ox=e.clientX;oy=e.clientY;t0=performance.now();moved=0;el.style.left=ox+'px';el.style.top=oy+'px';el.classList.add('on');el.firstChild.style.transform='';onMove(0,0)});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;e.preventDefault();
    let dx=e.clientX-ox,dy=e.clientY-oy;const d=Math.hypot(dx,dy);moved=Math.max(moved,d);if(d>R){dx*=R/d;dy*=R/d}
    el.firstChild.style.transform='translate('+dx+'px,'+dy+'px)';onMove(dx/R,-dy/R)});
  const end=e=>{if(e.pointerId!==id)return;id=null;el.classList.remove('on');if(moved<14&&performance.now()-t0<300&&onTap)onTap();onEnd()};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
}
stick($('zL'),$('sL'),(x,y)=>{const d=Math.hypot(x,y);if(d<0.15){x=y=0}inp.mx=x;inp.my=y;dirty=true},()=>{inp.mx=inp.my=0;dirty=true});
let upNow=false;
stick($('zR'),$('sR'),(x,y)=>{const up=y>0.45;if(up&&!upNow){inp.jc++;buzz(12)}upNow=up;inp.jh=up;dirty=true},()=>{upNow=false;inp.jh=false;dirty=true},()=>{inp.jc++;buzz(12);dirty=true});
$('use').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();$('use').classList.add('on');inp.uc++;buzz(25);send(true)});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('use').addEventListener(ev,()=>$('use').classList.remove('on'));

// ---------- nič sa nesmie zväčšovať ani posúvať ----------
for(const ev of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.target.closest&&e.target.closest('#panel')&&e.touches.length===1)return;if(e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('touchstart',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
let lastTouch=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lastTouch<350&&e.cancelable&&!(e.target.closest&&e.target.closest('input')))e.preventDefault();lastTouch=n},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());

// prvé spustenie: panel je otvorený; ak meno už poznáme z lobby, môžeme rovno hrať
drawPanel();
if(name&&qs.get('auto')==='1'){ready=true;P.classList.remove('open')}else P.classList.add('open');
send(true);
})();
