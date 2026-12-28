// Zvuky hry: schválená paleta v priečinku zvuky/ (všetko vyrobené vlastným kódom, žiadne cudzie nahrávky).
// Prehliadač smie zvuk pustiť až po prvom kliknutí na obrazovku (v lobby alebo tu); dovtedy je hra ticho.
const AC=window.AudioContext||window.webkitAudioContext,C=AC?new AC():null,B={},last={};
const VER='1';
// zvuk: [hlasitosť, najkratší odstup dvoch rovnakých (s)]
const S={bublina:[.5,.12],vyprsk:[.55,.3],stupa:[.8,1],pad:[.8,.12],potop:[.4,.3],vynor:[.4,.3],varuj:[.5,.6],sotenie:[.7,.06],
  noz:[.7,.05],pistol:[.55,.04],smg:[.42,.05],rifle:[.5,.05],shotgun:[.7,.05],sniper:[.75,.05],bazuka:[.7,.05],vybuch:[.85,.08],plasma:[.45,.05],granat:[.65,.05],pulse:[.7,.05],laser:[.4,0],hodgranat:[.55,.05],rukavica:[.8,.05],
  stit:[.6,.1],lad:[.65,.08],ladprask:[.65,.08],knot:[.55,.05],zem:[.8,1],odpocet:[.75,1],cas:[.75,1]};
const AMB=['lab','lava','sklenik','strecha','stavba'],AMB_G=.6; // kuchyňa zámerne nemá zvuk okolia
let master=null,mute=false,held=false,want=null,amb=null,pan=()=>0;const loops={};
try{mute=localStorage.getItem('nak-mute')==='1'}catch(e){}
if(C){master=C.createGain();master.gain.value=mute?0:1;const k=C.createDynamicsCompressor();k.threshold.value=-12;k.ratio.value=5;k.attack.value=.002;master.connect(k).connect(C.destination)}
const load=id=>B[id]||=fetch('zvuky/'+id+'.mp3?v='+VER).then(r=>{if(!r.ok)throw new Error(id);return r.arrayBuffer()}).then(b=>new Promise((y,n)=>C.decodeAudioData(b,y,n))).then(b=>B[id].buf=b).catch(()=>{delete B[id]});
const live=()=>C&&C.state==='running'&&!held;
function node(id,gain,p){const s=C.createBufferSource(),g=C.createGain();s.buffer=B[id].buf;g.gain.value=gain;s.connect(g);let o=g;if(p&&C.createStereoPanner){o=C.createStereoPanner();o.pan.value=p;g.connect(o)}o.connect(master);return {s,g}}
const fade=(n,t=.1)=>{n.g.gain.setTargetAtTime(0,C.currentTime,t/3);n.s.stop(C.currentTime+t*2)};
function setAmb(){if(!live()||(amb&&amb.id===want))return;if(amb){fade(amb.n,.6);amb=null}
  if(!want)return;if(!B[want]?.buf){load(want);return}
  // súbor má na oboch koncoch presah, preto je slučka bez medzery
  const n=node(want,0);n.s.loop=true;n.s.loopStart=.15;n.s.loopEnd=14.15;n.g.gain.setTargetAtTime(AMB_G,C.currentTime,.5);n.s.start(0,.15);amb={id:want,n}}
export const ZV={
  // poloha x,z určuje, z ktorej strany zvuk znie; vráti funkciu na zastavenie
  play(id,at,o={}){const q=S[id];if(!q||!live()||!B[id]?.buf)return null;const now=C.currentTime;if(now-(last[id]??-9)<q[1])return null;last[id]=now;
    const n=node(id,q[0]*(o.vol??1),at?pan(at.x,at.z):0);n.s.playbackRate.value=o.vary===0?1:.95+Math.random()*.1;n.s.start();return ()=>fade(n,.05)},
  loop(id,on){if(!on){if(loops[id]){fade(loops[id],.08);delete loops[id]}return}if(loops[id]||!live()||!B[id]?.buf)return;
    const n=node(id,S[id][0]);n.s.loop=true;n.s.loopStart=.2;n.s.loopEnd=1;n.s.start(0);loops[id]=n},
  ambient(id){want=AMB.includes(id)?id:null;setAmb()},
  hold(on){if(!C||on===held)return;held=on;if(on)C.suspend();else C.resume()},
  setPan(f){pan=f},
  get on(){return !!C&&!mute&&(C.state==='running'||held)},
  // tlačidlo: najprv odomkne zvuk, inak ho vypína a zapína
  toggle(){if(!C)return;if(C.state!=='running'&&!held){mute=false;C.resume()}else mute=!mute;master.gain.value=mute?0:1;try{localStorage.setItem('nak-mute',mute?'1':'0')}catch(e){}},
  stat:()=>({state:C?.state,amb:amb?.id,want,buf:Object.keys(B).filter(k=>B[k]?.buf).length,last,loops:Object.keys(loops)})
};
if(C){
  Object.keys(S).forEach(load);
  const go=()=>{if(C.state!=='running'&&!held)C.resume()};
  const docs=[window];try{if(parent!==window&&parent.location.origin===location.origin)docs.push(parent)}catch(e){}
  for(const w of docs)for(const e of ['pointerdown','keydown'])w.addEventListener(e,ev=>{if(!ev.target?.closest?.('[data-snd]'))go()},true);
  go();
}
