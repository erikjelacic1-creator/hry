// Herný ovládač (PlayStation, Xbox…) pripojený k mobilu cez Bluetooth.
// Prehliadač ho sprístupní, až keď sa na ňom prvýkrát stlačí tlačidlo.
// on.stick(x,y): páčka alebo šípky, y hore je kladné; on.button(názov,stlačené): x, o, sq, tri, r (R1 alebo R2), opt; on.connect(áno/nie)
window.NakGamepad=function(on){
  if(!navigator.getGamepads)return;
  const MAP={0:'x',1:'o',2:'sq',3:'tri',5:'r',7:'r',9:'opt'},DEAD=0.18;let live=false,sx=0,sy=0,down={},lock=null;
  // s ovládačom sa mobilu nikto nedotýka, preto nesmie zhasnúť (inak by hráč z hry vypadol)
  const awake=()=>{try{if(live&&!lock&&document.visibilityState==='visible'&&navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>{lock=l;l.addEventListener('release',()=>{lock=null})}).catch(()=>{})}catch(e){}};
  document.addEventListener('visibilitychange',awake);
  function poll(){
    requestAnimationFrame(poll);let g=null;try{for(const q of navigator.getGamepads())if(q&&q.connected&&(!g||q.timestamp>g.timestamp))g=q}catch(e){return}
    if(!!g!==live){live=!!g;on.connect(live);awake()}
    let x=0,y=0;const now={};
    if(g){x=g.axes[0]||0;y=-(g.axes[1]||0);const m=Math.hypot(x,y),k=m<DEAD?0:Math.min(1,(m-DEAD)/(0.95-DEAD))/m;x*=k;y*=k;
      const b=i=>{const q=g.buttons[i];return !!q&&(q.pressed||q.value>0.35)};
      if(!x&&!y){x=(b(15)?1:0)-(b(14)?1:0);y=(b(12)?1:0)-(b(13)?1:0);if(x&&y){x*=0.707;y*=0.707}}
      for(const i in MAP)if(b(i))now[MAP[i]]=true}
    if(Math.abs(x-sx)>0.01||Math.abs(y-sy)>0.01||((x||y)?0:(sx||sy))){sx=x;sy=y;on.stick(x,y)}
    for(const n of new Set(Object.values(MAP)))if(!!now[n]!==!!down[n])on.button(n,!!now[n]);down=now}
  requestAnimationFrame(poll);
};
