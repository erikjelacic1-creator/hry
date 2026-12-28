// CRUNCHY PUNCH – ovládač v mobile: joystick, skok, schopnosť a obrazovka pripojenia.
(function(){
const $=id=>document.getElementById(id);
const T=window.T||((s,v)=>v?s.replace(/\{(\w+)\}/g,(m,n)=>v[n]):s);
const COLS=window.NAK_COLS,CHARS=window.NAK_CHARS;
const qs=new URLSearchParams(location.search);
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const P=$('P'),code=clean(qs.get('r'));
let pid=store.get('hry-pid');if(!pid){pid='p'+Math.random().toString(36).slice(2,12);store.set('hry-pid',pid)}
let name=store.get('hry-name')||'';
let col=Number(store.get('nak-col'));if(!Number.isInteger(col)||col<0||col>=COLS.length){const l=Number(store.get('hry-col'));col=Number.isInteger(l)&&l>=0&&l<COLS.length?l:Math.floor(Math.random()*COLS.length)}
let ch=0;
const SID=Math.random().toString(36).slice(2,9);
let seq=0,st=null,stAt=0,hs=null,stN=-1,ready=false,leaving=false;
const inp={mx:0,my:0,jh:false,fh:false,hh:false,jc:0,uc:0,hc:0,pc:0,cmd:null,cn:0};

// ---------- panel: meno a farba ----------
$('cols').innerHTML=COLS.map((c,i)=>'<button data-i="'+i+'" aria-label="'+T(c[1])+'" title="'+T(c[1])+'" style="--c:'+c[0]+';background-image:url(gfx/t_'+c[3]+'.webp)"></button>').join('');
$('nm').value=name;
if(window.Lang){Lang.strip($('plang'));Lang.on(()=>{rosKey='';$('lInfo').dataset.m='';delete $('useT').dataset.w;render()})}
function drawPanel(){
  document.documentElement.style.setProperty('--pc',COLS[col][0]);
  const used=new Set((st&&st.used)||[]);const mine=st&&st.pl&&st.pl[pid];
  for(const b of $('cols').children){const i=+b.dataset.i;b.classList.toggle('sel',i===col);b.classList.toggle('used',used.has(i)&&!(mine&&mine.c===i))}
  $('pName').textContent=name||T('Hráč');
}
$('cols').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('used'))return;col=+b.dataset.i;store.set('nak-col',col);drawPanel();send(true)});
$('nm').addEventListener('input',()=>{name=$('nm').value.trim().slice(0,14);drawPanel()});
$('ok').addEventListener('click',()=>{
  name=$('nm').value.trim().slice(0,14)||T('Hráč');store.set('hry-name',name);ready=true;
  P.classList.remove('open');try{document.activeElement.blur()}catch(e){}
  try{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}
  try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
  drawPanel();send(true);
});
if(window.NakRules){$('prl').onclick=()=>NakRules.open((st&&st.set&&st.set.mode)||'nakaza');$('ppad').onclick=()=>NakRules.open('pad')}
$('tab').addEventListener('click',()=>{P.classList.add('open')});
const cmd=e=>{const b=e.target.closest('[data-c]');if(!b)return;inp.cmd=b.dataset.c;inp.cn++;send(true);if(b.dataset.c==='start'){ready=true;P.classList.remove('open')}};
$('lead').addEventListener('click',cmd);
// tímy: klepnutie na meno presunie hráča do druhého tímu, klepnutie do stĺpca presunie mňa
const askTeam=(id,t)=>{inp.cmd='team:'+id+':'+t;inp.cn++;buzz(12);send(true)};
$('tpick').addEventListener('click',e=>{const c=e.target.closest('.tc');if(!c||!st||!st.ros)return;const t=+c.dataset.t,b=e.target.closest('button');
  if(b){const r=st.ros.find(q=>q[0]===b.dataset.id);if(r&&(r[4]||r[0]===pid||st.lead===pid)){askTeam(r[0],t?0:1);return}}
  askTeam(pid,t)});
let rosKey='';
function drawTeams(){
  const ros=st.ph==='menu'&&st.set&&st.set.mode==='tim'?st.ros:null;$('tpick').classList.toggle('on',!!ros);if(!ros)return;
  const k=JSON.stringify([ros,st.lead]);if(k===rosKey)return;rosKey=k;
  $('tpH').textContent=[0,1].every(t=>ros.some(r=>r[3]===t))?T(st.lead===pid?'Klepni na hráča a presuň ho do druhého tímu':'Klepni na tím, v ktorom chceš hrať'):T('V každom tíme musí byť aspoň jeden hráč');
  for(const c of document.querySelectorAll('.tc')){const d=c.lastElementChild;d.innerHTML='';for(const r of ros)if(r[3]===+c.dataset.t){const b=document.createElement('button'),im=new Image();im.src='gfx/t_'+COLS[r[2]][3]+'.webp';im.alt='';b.dataset.id=r[0];b.classList.toggle('me',r[0]===pid);b.append(im,r[1]);d.append(b)}}
}
for(const id of ['lstart','pzp','ppz'])$(id).addEventListener('click',cmd);

// ---------- sieť ----------
const net=window.NakNet.pad(code,onSt);
function send(force){
  const m={t:'p',pid,s:SID,n:++seq,name:name||T('Hráč'),c:col,ch,rd:ready,mx:+inp.mx.toFixed(2),my:+inp.my.toFixed(2),jh:inp.jh,fh:inp.fh,hh:inp.hh,jc:inp.jc,uc:inp.uc,hc:inp.hc,pc:inp.pc,cmd:inp.cmd,cn:inp.cn};
  net.send(m,!force);lastSend=performance.now();
}
let lastSend=0,dirty=false;
setInterval(()=>{const now=performance.now();if(dirty&&now-lastSend>45){dirty=false;send(false)}else if(now-lastSend>400)send(true)},30);
// mobil so starou stránkou z pamäte prehliadača si sám stiahne novú, keď má obrazovka novšiu verziu
const PADV=20;let fr_=false;
async function fresh(v){if(fr_)return;fr_=true;try{await Promise.all(['lang.js','pravidla.js','pad.js','net.js','icons.js','modes.js','gamepad.js'].map(f=>fetch(f,{cache:'reload'})))}catch(e){}const q=new URLSearchParams(location.search);q.set('v',v);location.replace(location.pathname+'?'+q)}
function onSt(d){
  if(d.pv>PADV&&d.pv>+(/[?&]v=(\d+)/.exec(location.search)?.[1]||0)){fresh(d.pv);return}
  if(d.s!==hs){hs=d.s;stN=-1}if(d.n<=stN)return;stN=d.n;st=d;stAt=performance.now();
  if(d.go&&/^\.\.\/\?r=[A-Z0-9]{1,6}&auto=1$/.test(d.go)&&!leaving){leaving=true;$('pst').textContent=T('Späť do lobby…');setTimeout(()=>location.href=d.go,150);return}
  for(const e of d.ev||[])if(e.pid===pid){
    if(e.k==='inf'){buzz([80,60,200]);$('hit').classList.add('on');setTimeout(()=>$('hit').classList.remove('on'),700)}
    else buzz(40);
  }
  render();
}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
const WPN={noz:['🔪','Nôž',0],pistol:['🔫','Pištoľ',5],smg:['💨','Samopal',5],rifle:['🪖','Puška',5],shotgun:['💥','Brokovnica',3],sniper:['🎯','Ostreľovačka',5],bazuka:['🚀','Bazuka',1],plasma:['🔮','Plazma',5],granat:['💣','Granátomet',2],pulse:['⚡','Pulzné delo',1],laser:['🔦','Laser',1],grenade:['🧨','Granáty',1]};
const hearts=n=>{const m=(st&&st.set&&st.set.lives)||3;return m>5?'♥ '+n+' / '+m:'♥'.repeat(Math.max(0,n))+'♡'.repeat(Math.max(0,m-n))};
function render(){
  const ok=st&&performance.now()-stAt<4000;
  $('pst').textContent=ok?T('Pripojené k obrazovke')+(code?' · '+code:''):T('Hľadám obrazovku {c}…',{c:code});
  if(!ok){$('role').textContent=T('SPOJENIE…');return}
  const me=st.pl&&st.pl[pid];
  if(me&&me.c!==col){col=me.c;store.set('nak-col',col)}
  drawPanel();
  const inMatch=st.ph==='end'&&st.mt&&!st.mt[1],isLead=st.lead===pid&&(st.ph==='menu'||(st.ph==='end'&&!inMatch));
  $('lead').classList.toggle('on',isLead);
  const gm=(st.set&&st.set.mode)||'nakaza';P.dataset.gm=gm;const shoot=gm==='ffa'||gm==='tim';
  drawTeams();
  if(isLead){const M=window.NAK_MODES.find(m=>m.id===gm);$('lMode').textContent=T(M.tab||M.name);$('lGoal').textContent=st.set.goal?T('{n} bodov',{n:st.set.goal}):T('1 kolo');$('lSwap').textContent=T(st.set.swap?'Áno':'Nie');
    if($('lInfo').dataset.m!==gm){$('lInfo').dataset.m=gm;$('lInfo').innerHTML='<b></b>';$('lInfo').firstChild.textContent=T(M.about);$('lInfo').append(M.pts.map(t=>T(t)).join(' '))}}
  if(isLead){$('lMin').textContent=T('{n} min',{n:st.set.min});$('lLiv').textContent=(st.set.lives||3)+' ♥';$('lBots').textContent=st.set.bots;$('lDiff').textContent=T(st.set.diff==='hard'?'Náročná':'Stredná');$('lMap').textContent=T((window.NAK_MAPS||{})[st.set.map]||'')}
  const r=$('role');
  if(st.ph==='menu'){r.textContent=T(isLead?'TY SPÚŠŤAŠ HRU':'ČAKÁ SA NA ŠTART');r.className=''}
  else if(st.ph==='end'){r.textContent=(st.mt&&me?T('{n} b.',{n:me.pt})+' · ':'')+(shoot&&me?T('zabití {n}',{n:me.kl})+' · ':'')+(st.wk?T(st.wk[0],{n:st.wk[1]}):st.wn||T(st.win==='inf'?'NAKAZENÍ VYHRALI!':'ZDRAVÍ VYHRALI!'));r.className=''}
  else if(gm!=='nakaza'&&me){r.textContent=me.out?T('VYPADOL – SLEDUJ'):gm==='lava'?T('FÁZA {n}',{n:st.lp||1})+' · '+hearts(me.lv):(gm==='tim'?(me.tm===1?'🔵 ':'🔴 '):'')+hearts(me.lv)+(me.dd?' · K.O.':'');if(st.mt)r.textContent+=' · '+T('{n} b.',{n:me.pt});r.className=me.out||me.dd?'inf':''}
  else if(me&&me.out){r.textContent=T('VYPADOL – SLEDUJ');r.className='inf'}
  else if(me){r.textContent=me.inf?T('NAKAZENÝ – CHYŤ ICH!')+(me.bh?' '+'♥'.repeat(3-me.bh)+'♡'.repeat(me.bh):''):T(st.ph==='count'?'UTEKAJ!':'ZDRAVÝ – UTEKAJ');r.className=me.inf?'inf':''}
  $('lstart').classList.toggle('on',isLead);$('pzp').classList.toggle('on',st.ph!=='menu');$('ppz').classList.toggle('on',!!st.pz&&!st.go);
  P.classList.toggle('inf',!!(me&&me.inf));
  const fx=[];if(me){if(me.fz>0)fx.push(T('zamrznutý {n} s',{n:me.fz}));if(me.tr>0)fx.push(T('v pasci'));if(me.sl>0)fx.push(T('spomalený'));if(me.sh>0)fx.push(T('štít {n} s',{n:me.sh}));if(me.dj>0)fx.push(T('dvojitý skok {n} s',{n:me.dj}));if(me.sp>0)fx.push(T('šprint {n} s',{n:me.sp}))}
  $('fx').textContent=fx.join(' · ');
  const tl=st.ph==='count'?st.cd:st.tl;$('pTime').textContent=st.ph==='play'||st.ph==='count'?String(Math.floor(tl/60)).padStart(2,'0')+':'+String(tl%60).padStart(2,'0'):'';
  if(gm!=='nakaza'){$('fx').textContent=shoot&&me?'❤ '+me.hp+'  🛡 '+me.ar:'';$('pTime').textContent='';P.classList.remove('inf');P.classList.toggle('out',!!(me&&me.out));
    P.classList.toggle('glv',gm==='lava'&&!!me&&me.w==='glove');if(gm==='lava'&&me&&me.w==='glove'){const k='glove'+me.mg;if($('useT').dataset.w!==k){$('useT').dataset.w=k;$('useT').innerHTML='<img alt="" src="gfx/w_glove.webp">'+T('VYSTREĽ')+'<br>'+'●'.repeat(me.mg)+'○'.repeat(Math.max(0,3-me.mg))}}
    if(shoot&&me){const w=me.w,W=WPN[w];
      if($('useT').dataset.w!==(w||'')){$('useT').dataset.w=w||'';const im=w?'<img alt="" src="gfx/w_'+w+'.webp">':'';
        $('useT').innerHTML=!w?'👊 '+T('ÚDER'):im+T(w==='noz'?'ÚDER':w==='grenade'?'HOĎ':'STRIEĽAJ');$('ammoW').textContent=!w?T('BEZ ZBRANE'):T(W[1]).toUpperCase()}
      $('ammoN').textContent=!w?T('nájdi zbraň'):w==='noz'?'∞':w==='laser'?String(me.mg.toFixed(1)).replace('.',',')+' s':String(me.mg);
      $('ammoN').style.fontSize=!w?'16px':'';$('ammo').classList.toggle('low',!!w&&w!=='noz'&&me.mg<=(w==='laser'?1.5:W[2]))}
    $('pushb').classList.toggle('cd',!!(me&&me.pd>0));return}
  P.classList.remove('out','glv');
  // tlačidlo schopnosti: predmet z kocky, bez neho je prázdne
  const u=$('use'),it=me&&me.it,inf=!!(me&&me.inf);const k=it||'sprint';
  if(u.dataset.k!==k){u.dataset.k=k;$('useImg').src=window.NakIcons.url(k,168,false)}
  u.className='rbtn'+(inf?' inf':'')+(!it?' empty':'');
  $('pushb').classList.toggle('cd',!!(me&&me.pd>0));
  $('itn').textContent=T(it?window.NakIcons.AB[it].name:'ZBER KOCKY');
}
setInterval(render,500);

// celá obrazovka: po príchode z lobby sa zapne pri prvom ťuknutí (prehliadač ju bez dotyku nedovolí)
addEventListener('pointerup',()=>{try{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).then(()=>{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}).catch(()=>{})}catch(e){}},{once:true});

// ---------- joystick (vľavo) a tlačidlá (vpravo) ----------
const R=64,base=$('base'),knob=base.lastElementChild;
let sid=null,ox=0,oy=0;
function home(){base.style.left='';base.style.top='';knob.style.transform=''}
$('zL').addEventListener('pointerdown',e=>{if(sid!==null||P.classList.contains('open'))return;e.preventDefault();sid=e.pointerId;try{$('zL').setPointerCapture(sid)}catch(x){}
  ox=e.clientX;oy=e.clientY;base.style.left=ox+'px';base.style.top=oy+'px';knob.style.transform='';inp.mx=inp.my=0;dirty=true});
$('zL').addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;e.preventDefault();
  let dx=e.clientX-ox,dy=e.clientY-oy;const d=Math.hypot(dx,dy);if(d>R){dx*=R/d;dy*=R/d}
  knob.style.transform='translate('+dx+'px,'+dy+'px)';let x=dx/R,y=-dy/R;if(Math.hypot(x,y)<0.15)x=y=0;inp.mx=x;inp.my=y;dirty=true});
const endL=e=>{if(e.pointerId!==sid)return;sid=null;home();inp.mx=inp.my=0;dirty=true};
$('zL').addEventListener('pointerup',endL);$('zL').addEventListener('pointercancel',endL);
const J=$('jump');
J.addEventListener('pointerdown',e=>{e.preventDefault();try{J.setPointerCapture(e.pointerId)}catch(x){}J.classList.add('on');inp.jc++;inp.jh=true;buzz(12);send(true)});
for(const ev of ['pointerup','pointercancel'])J.addEventListener(ev,()=>{J.classList.remove('on');inp.jh=false;dirty=true});
$('use').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{$('use').setPointerCapture(e.pointerId)}catch(x){}$('use').classList.add('on');inp.uc++;inp.fh=true;buzz(25);send(true)});
for(const ev of ['pointerup','pointercancel'])$('use').addEventListener(ev,()=>{inp.fh=false;dirty=true});
$('pushb').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();$('pushb').classList.add('on');inp.pc++;buzz(20);send(true)});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('pushb').addEventListener(ev,()=>$('pushb').classList.remove('on'));
// podržaný ÚDER bije ďalej rovnakým tempom
$('hitb').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{$('hitb').setPointerCapture(e.pointerId)}catch(x){}$('hitb').classList.add('on');inp.hc++;inp.hh=true;buzz(30);send(true)});
for(const ev of ['pointerup','pointercancel'])$('hitb').addEventListener(ev,()=>{$('hitb').classList.remove('on');inp.hh=false;send(true)});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('use').addEventListener(ev,()=>$('use').classList.remove('on'));

// ---------- ovládač PlayStation / Xbox pripojený k mobilu cez Bluetooth ----------
// ľavá páčka = pohyb, X skok, krúžok sotiť, štvorček schopnosť (v strieľačke úder), R1/R2 streľba (v láve rukavica), Options pauza alebo štart
const gdo=(c)=>{inp.cmd=c;inp.cn++;send(true);if(c==='start'){ready=true;P.classList.remove('open')}};
const hold=(id,on)=>$(id).classList.toggle('on',on);
window.NakGamepad({
  connect(on){$('gpad').classList.toggle('on',on)},
  stick(x,y){if(sid!==null)return;inp.mx=x;inp.my=y;knob.style.transform=x||y?'translate('+x*R+'px,'+-y*R+'px)':'';dirty=true},
  button(b,on){
    const gm=P.dataset.gm,shoot=gm==='ffa'||gm==='tim',menu=!st||st.ph==='menu',tap=()=>{buzz(15);send(true)};
    if(P.classList.contains('open')){if(on&&(b==='x'||b==='opt'))$('ok').click();return}
    if(st&&st.pz){if(on&&(b==='x'||b==='opt'))gdo('resume');return}
    if(b==='opt'){if(on){if(!menu)gdo('pause');else if(st&&st.lead===pid)gdo('start')}return}
    if(b==='x'){hold('jump',on);inp.jh=on;if(on)inp.jc++;return tap()}
    if(b==='o'){hold('pushb',on);if(on){inp.pc++;tap()}return}
    if(b==='sq'&&shoot){hold('hitb',on);inp.hh=on;if(on)inp.hc++;return tap()}
    if((b==='sq'&&gm==='nakaza')||(b==='r'&&gm!=='nakaza')){hold('use',on);inp.fh=on;if(on)inp.uc++;return tap()}
  }});

// ---------- nič sa nesmie zväčšovať ani posúvať ----------
for(const ev of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.target.closest&&e.target.closest('#panel,.tc,#rul')&&e.touches.length===1)return;if(e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('touchstart',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
let lastTouch=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lastTouch<350&&e.cancelable&&!(e.target.closest&&e.target.closest('input')))e.preventDefault();lastTouch=n},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());

// prvé spustenie: panel je otvorený; ak meno už poznáme z lobby, môžeme rovno hrať
drawPanel();
if(name&&qs.get('auto')==='1'){ready=true;P.classList.remove('open')}else P.classList.add('open');
send(true);
})();
