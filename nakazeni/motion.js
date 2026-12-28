// Pohyblivé diely máp: závesné plošiny, výťahy, otočné kolesá, žeriavy a výbava módu Podlaha je láva.
// Poloha dielu závisí len od času hry; jeho kolízne kvádre (v zozname L.boxes) sa posúvajú spolu s ním.
import * as THREE from './vendor/three.module.min.js';
import {PACKS,meshOf} from './gfx.js';

const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k);
// ---------- tvary: b.o = natočený obdĺžnik {cx,cz,hw,hd,c,s} alebo kruh {cx,cz,r}; x0..z1 je jeho obal ----------
export function over(b,x,z,r=0){
  const o=b.o;if(!o)return x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1;
  const dx=x-o.cx,dz=z-o.cz;if(o.r)return dx*dx+dz*dz<(o.r+r)*(o.r+r);
  return Math.abs(dx*o.c-dz*o.s)<o.hw+r&&Math.abs(dx*o.s+dz*o.c)<o.hd+r;
}
// vytlačí kruh s polomerom R z tvaru von; null = nedotýkajú sa
export function pushOut(b,x,z,R){
  const o=b.o;let dx=x-o.cx,dz=z-o.cz;
  if(o.r){const d=Math.hypot(dx,dz),m=o.r+R;if(d>=m)return null;if(d<1e-4)return [o.cx+m,o.cz];return [o.cx+dx/d*m,o.cz+dz/d*m]}
  let lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c;const qx=clamp(lx,-o.hw,o.hw),qz=clamp(lz,-o.hd,o.hd),ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);
  if(d>=R)return null;
  if(d<1e-4){const ax=o.hw-Math.abs(lx),az=o.hd-Math.abs(lz);if(ax<az)lx=Math.sign(lx||1)*(o.hw+R);else lz=Math.sign(lz||1)*(o.hd+R)}
  else{lx=qx+ex/d*R;lz=qz+ez/d*R}
  return [o.cx+lx*o.c+lz*o.s,o.cz-lx*o.s+lz*o.c];
}
// ---------- pohyblivý diel ----------
// parts: kolízne časti voči stredu otáčania {lx,lz,hw,hd,r,y0,y1,b}; y1 = 0 je vrch dielu
export function mover(o){
  const m={x:0,y:0,z:0,ang:0,vx:0,vz:0,on:true,...o};m.bs=m.parts.map(q=>{const b=q.b||{walk:q.walk!==false,kind:m.kind||'mv'};b.mv=m;return b});
  place(m,m.x,m.y,m.z,m.ang);m.px=m.x;m.py=m.y;m.pz=m.z;m.pa=m.ang;return m;
}
export function place(m,x,y,z,ang){
  m.x=x;m.y=y;m.z=z;m.ang=ang;const c=Math.cos(ang),s=Math.sin(ang);
  for(let i=0;i<m.bs.length;i++){const q=m.parts[i],b=m.bs[i],cx=x+q.lx*c+q.lz*s,cz=z-q.lx*s+q.lz*c;b.y0=y+q.y0;b.y1=y+q.y1;
    const o=b.o||(b.o={});o.cx=cx;o.cz=cz;let ex=q.r,ez=q.r;if(q.r)o.r=q.r;else{o.hw=q.hw;o.hd=q.hd;o.c=c;o.s=s;ex=Math.abs(q.hw*c)+Math.abs(q.hd*s);ez=Math.abs(q.hw*s)+Math.abs(q.hd*c)}
    b.x0=cx-ex;b.x1=cx+ex;b.z0=cz-ez;b.z1=cz+ez}
}
// posunie všetky diely na čas t a s nimi aj hráčov, ktorí na nich stoja
export function moveAll(movers,t,dt,players){
  for(const p of players)p.mvOn=false;
  for(const m of movers){
    const n=m.path?m.path(t,m):null,x=n?.x??m.tx??m.x,y=n?.y??m.ty??m.y,z=n?.z??m.tz??m.z,a=n?.ang??m.ta??m.ang;
    m.px=m.x;m.py=m.y;m.pz=m.z;m.pa=m.ang;if(m.roll!==undefined){m.pr=m.roll;m.roll=n.roll}
    if(x===m.x&&y===m.y&&z===m.z&&a===m.ang){m.vx=m.vz=0;continue}
    const ride=[];for(const p of players)if(p.onGround&&!p.out&&m.bs.some(b=>b.walk&&Math.abs(p.y-b.y1)<0.1&&over(b,p.x,p.z,0.3)))ride.push(p);
    const ox=m.x,oy=m.y,oz=m.z,da=a-m.ang,c=Math.cos(da),s=Math.sin(da);place(m,x,y,z,a);m.vx=(x-ox)/dt;m.vz=(z-oz)/dt;
    for(const p of ride){const rx=p.x-ox,rz=p.z-oz,nx=x+rx*c+rz*s,nz=z-rx*s+rz*c;p.cvx=(nx-p.x)/dt;p.cvz=(nz-p.z)/dt;p.x=nx;p.z=nz;p.y+=y-oy;p.yaw+=da;p.mvOn=true}
  }
  for(const p of players)if(p.onGround&&!p.mvOn)p.cvx=p.cvz=0;
}
// kreslenie medzi dvoma krokmi výpočtu
export function drawMovers(movers,mix){for(const m of movers){if(!m.g)continue;const g=m.g;g.visible=m.on&&!m.hide&&m.y>-1.5;if(!g.visible)continue;
  g.position.set(m.x+(m.px-m.x)*mix+(m.sx||0),m.y+(m.py-m.y)*mix,m.z+(m.pz-m.z)*mix);g.rotation.y=m.ang+(m.pa-m.ang)*mix;if(m.roll!==undefined)g.rotation.z=m.roll+((m.pr??m.roll)-m.roll)*mix}}
// model z balíka „pohyb“ tak, aby jeho vrch bol v nule
export function model(part,w,d){
  const P=PACKS.pohyb,g=new THREE.Group();if(!P)return g;const s=P.h.size[part],o=P.h.org[part],kx=w?w/s[0]:1,kz=d?d/s[2]:1,m=meshOf('pohyb',part);
  m.position.set(-o[0]*kx,-s[1],-o[2]*kz);m.scale.set(kx,1,kz);g.add(m);return g;
}
// ---------- dráhy ----------
// tam a späť s krátkym státím na koncoch
const swing=(t,len,sp,stop,off)=>{const go=len/sp,T=2*(go+stop),q=((t+off)%T+T)%T;return q<stop?0:q<stop+go?ease((q-stop)/go):q<2*stop+go?1:1-ease((q-2*stop-go)/go)};
export const glide=(part,a,b,y,{w=5,d=3.4,h=0.6,sp=3,stop=1.6,off=0,mw,md}={})=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return {part,mw,md,sweep:[a,b,Math.max(w,d)/2],parts:[{lx:0,lz:0,hw:w/2,hd:d/2,y0:-h,y1:0}],x:a[0],y,z:a[1],path:t=>{const k=swing(t,len,sp,stop,off);return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k}}}};
export const lift=(part,x,z,y0,y1,{w=3.8,d=3.8,sp=2.6,stop=2.2,off=0,mw,md}={})=>({part,mw,md,floor:true,sweep:[[x,z],[x,z],Math.max(w,d)/2],parts:[{lx:0,lz:0,hw:w/2,hd:d/2,y0:-0.6,y1:0}],x,z,y:y0,path:t=>({y:y0+(y1-y0)*swing(t,y1-y0,sp,stop,off)})});
// ruské koleso: rám sa točí v zvislej rovine a na ňom visia tri vodorovné plošiny, ďaleko od seba; w.y je výška osi.
// V láve je os nízko a stúpa s hladinou, takže plošiny sa do nej stále ponárajú a vynárajú.
export const WHEEL_R=4;
export const wheel=(x,z,{om=0.3,off=0}={})=>({wheel:true,floor:true,x,z,R:WHEEL_R,om,off,y:WHEEL_R+0.9,y0:WHEEL_R+0.9,sweep:[[x-WHEEL_R,z],[x+WHEEL_R,z],1.9]});
export function wheelMovers(w){
  const out=[{part:'stojan',parts:[],x:w.x,y:w.y,z:w.z,path:()=>({y:w.y})},{part:'ram',parts:[],x:w.x,y:w.y,z:w.z,roll:0,path:t=>({y:w.y,roll:t*w.om+w.off})}];
  for(let i=0;i<6;i+=2){const at=t=>{const a=t*w.om+w.off+i*TAU/6;return {x:w.x+Math.cos(a)*w.R,y:w.y+Math.sin(a)*w.R}};
    out.push({part:'kosM',k:w.lava?'wheel':undefined,wh:w,parts:[{lx:0,lz:0,hw:1.4,hd:1.4,y0:-0.5,y1:0}],z:w.z,...at(0),path:at})}
  return out;
}
export function wheelReset(ws){for(const w of ws){w.y=w.y0;w.dip=0;w.fast=false}}
// w.dip = koľko sekúnd ešte ostane ponorené koleso, na ktorom vo fáze 5 niekto stál
export function wheelTick(ws,sheet,fin,dt){for(const w of ws){w.dip=Math.max(0,(w.dip||0)-dt);const down=w.dip>0&&w.dip<WHEEL_DIP;
  const y=Math.max(0,sheet)+w.R*0.55-(down?w.R*1.8:Math.min(w.R*1.8,Math.max(0,fin-62)*0.22));w.y=toward(w.y,y,dt*(down?7:w.dip||w.fast?4:2));w.fast=down||(w.fast&&w.y<y-0.1)}}
export const WHEEL_DIP=2.6;
// žeriav dlho stojí, potom sa pomaly otočí, chvíľu počká a vráti sa
export const slew=(A,off,rest=9,go=6,hold=4)=>t=>{const T=2*(rest+go+hold+go),q=(t+off)%T,h=T/2,k=q%h,s=q<h?1:-0.7;return {ang:A*s*(k<rest?0:k<rest+go?ease((k-rest)/go):k<rest+go+hold?1:1-ease((k-rest-go-hold)/go))}};

// ---------- výbava lávy: stĺpy rovnakej výšky, stupienky s rukavicami, plte a výsuvné boxy (kolesá patria k mape) ----------
export const PIL_UP=2.4;
export function lavaKit({boxes,ramps,hazards,B,rnd,busy,rampY,wheels}){
  const cx=(B.x0+B.x1)/2,cz=(B.z0+B.z1)/2,tops=boxes.filter(b=>b.walk&&(b.x1-b.x0)*(b.z1-b.z0)>1.2&&b.y1<=14.5).map(b=>b.y1);
  const cap=Math.max(6,...tops)+0.35,hi=cap+PIL_UP+4;
  const inR=(x,z,r)=>x-r>B.x0+1&&x+r<B.x1-1&&z-r>B.z0+1&&z+r<B.z1-1;
  const ramp=(x,z,r)=>ramps.some(p=>[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]].some(([a,c])=>rampY(p,x+a,z+c)!==null));
  // stĺpec nad miestom je voľný; nízky stôl (do 2,6 m) nevadí, ak ho diel celý minie alebo je celý na ňom,
  // a plná budova nevadí, ak je diel celý v nej – vysunie sa zo strechy, až keď je láva blízko (thru = aj cez visiacu plošinu, 'low' = aj na mieste nízkych debien, vtedy až po ich zaliatí)
  const free=(x,z,r,low,thru)=>{if(!inR(x,z,r)||ramp(x,z,r+0.3))return false;
    for(const b of boxes){if(b.y0>hi)continue;const g=b.y1>2.6?0.7:0.25;if(x+r+g<b.x0||x-r-g>b.x1||z+r+g<b.z0||z-r-g>b.z1)continue;
      const inn=x-r>b.x0&&x+r<b.x1&&z-r>b.z0&&z+r<b.z1;if(!low&&inn&&b.walk&&(thru||b.y0<0.5)&&b.y1<cap)continue;
      if(thru==='low'&&b.y1<=5.3&&b.kind!=='rail')continue;if(b.y1>2.6||b.kind==='rail')return false;if(low)continue;if(!inn)return false}
    if(hazards.some(h=>h.type==='hammer'&&Math.hypot(h.x-x,h.z-z)<h.len+r))return false;
    return !busy.some(([a,c,q])=>{const vx=c[0]-a[0],vz=c[1]-a[1],l=vx*vx+vz*vz,k=l?clamp(((x-a[0])*vx+(z-a[1])*vz)/l,0,1):0;return Math.hypot(x-a[0]-vx*k,z-a[1]-vz*k)<q+r+0.4})};
  const flat=(x,z,r)=>free(x,z,r)&&!boxes.some(b=>x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1);
  const grid=[];for(let x=B.x0+2;x<B.x1-2;x+=1)for(let z=B.z0+2;z<B.z1-2;z+=1)grid.push([x,z,Math.hypot((x-cx)*0.8,z-cz)+rnd()*2]);
  grid.sort((a,b)=>a[2]-b[2]);const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const kit={cap,pil:[],ped:[],raft:[],pop:[]};
  // vzdialenosť od kolesa (úsečka cez jeho spodok); C = stred výbavy medzi stredom mapy a prvým kolesom
  const wD=(q,w)=>Math.hypot(Math.max(0,Math.abs(q[0]-w.x)-w.R),q[1]-w.z),dc=wheels[0],C=dc?[(cx+dc.x)/2,(cz+dc.z)/2]:[cx,cz];
  const near=[...grid].sort((a,b)=>D(a,C)+a[2]*0.5-D(b,C)-b[2]*0.5);
  for(const g of near){if(kit.ped.length>=8)break;if(!flat(g[0],g[1],1.35)||kit.ped.some(q=>D(g,q)<4.2))continue;kit.ped.push(g)}
  // dráhy pltí: voľný pás dlhý 12–18 m čo najbližšie k stredu
  for(let n=0;n<2;n++){let best=null,bs=1e9;for(let i=0;i<near.length;i+=2){const g=near[i];if(D(g,C)>26)break;if(D(g,C)*0.7>bs+4)break;
      for(let a=0;a<8;a++){const dx=Math.cos(a*Math.PI/8),dz=Math.sin(a*Math.PI/8);for(const L of [9,6]){const sc=D(g,C)+(9-L)*1.5;if(sc>=bs)continue;let ok=true;
        for(let s=-L;s<=L&&ok;s+=1.5){const x=g[0]+dx*s,z=g[1]+dz*s;ok=free(x,z,2.5,true)&&!kit.raft.some(r=>{const k=clamp((x-r.x)*r.dx+(z-r.z)*r.dz,-r.L,r.L);return Math.hypot(x-r.x-r.dx*k,z-r.z-r.dz*k)<5.4})}
        if(ok){bs=sc;best={x:g[0],z:g[1],dx,dz,L}}}}}
    if(best)kit.raft.push(best)}
  const lane=(g,m)=>kit.raft.some(r=>{const k=clamp((g[0]-r.x)*r.dx+(g[1]-r.z)*r.dz,-r.L,r.L);return Math.hypot(g[0]-r.x-r.dx*k,g[1]-r.z-r.dz*k)<m});
  // stĺpy: každý sa dá doskočiť z iného stĺpa, plte alebo kolesa; štyri okolo stredu sa vysunú až po zaliatí stupienkov
  const pilOk=(q,all)=>free(q[0],q[1],1.6,false,all?'low':true)&&!lane(q,4.6)&&!kit.pil.some(o=>D(q,o)<5.4);
  for(let k=0;k<4&&dc;k++){const g=near.find(q=>wD(q,dc)<6.6&&pilOk(q));if(!g)break;kit.pil.push(Object.assign([...g],{late:true}))}
  // ďalšie najprv spájajú oddelené skupinky ostrovčekov, potom dopĺňajú okolie
  const laneD=(g,r)=>{const k=clamp((g[0]-r.x)*r.dx+(g[1]-r.z)*r.dz,-r.L,r.L);return Math.hypot(g[0]-r.x-r.dx*k,g[1]-r.z-r.dz*k)},gapD=(q,o)=>o.L?laneD(q,o):o.R?wD(q,o)+1:D(q,o);
  const groups=()=>{const all=[...wheels,...kit.raft,...kit.pil],out=[];const touch=(u,v)=>u.L&&v.L?[-1,-.5,0,.5,1].some(k=>laneD([u.x+u.dx*u.L*k,u.z+u.dz*u.L*k],v)<7.8):u.R&&v.R?wD([v.x-v.R,v.z],u)<7||wD([v.x+v.R,v.z],u)<7:u.L&&v.R?[-1,-.5,0,.5,1].some(k=>wD([u.x+u.dx*u.L*k,u.z+u.dz*u.L*k],v)<6.8):v.L&&u.R?touch(v,u):u.L||u.R?gapD(v,u)<7.8:gapD(u,v)<7.8;
    while(all.length){const g=[all.pop()];for(let i=0;i<g.length;i++)for(let j=all.length-1;j>=0;j--)if(touch(g[i],all[j]))g.push(...all.splice(j,1));out.push(g)}return out.sort((u,v)=>v.length-u.length)};
  const byPed=q=>kit.ped.some(o=>D(q,o)<3.1),spots=all=>near.filter(q=>D(q,C)<34&&pilOk(q,all)&&(all||!byPed(q))),nearG=(q,g)=>g.some(o=>gapD(q,o)<7.8);
  // najkratšia cesta zo stĺpov medzi dvoma skupinkami (do šírky po voľných miestach)
  const bridge=()=>{const gr=groups();if(gr.length<2)return false;const ok=spots(true);
    for(let i=0;i<gr.length;i++){const rest=gr.filter((g,j)=>j!==i).flat(),from=new Map(),q=ok.filter(p=>nearG(p,gr[i]));q.forEach(p=>from.set(p,null));
      for(let k=0;k<q.length;k++){const p=q[k];if(nearG(p,rest)){const way=[];for(let w=p;w;w=from.get(w))way.push(w);if(kit.pil.length+way.length>15)break;for(const w of way)if(pilOk(w,true))kit.pil.push(Object.assign([...w],{late:byPed(w)}));return true}
        for(const n of ok)if(!from.has(n)&&D(n,p)>=5.4&&D(n,p)<7.8){from.set(n,p);q.push(n)}}}
    return false};
  for(let k=0;k<6&&bridge();k++);
  while(kit.pil.length<10||(kit.pil.length<15&&kit.pil.filter(q=>!q.late).length<6)){const ok=spots(),gr=groups();let g=null;for(const u of gr)if(g=ok.find(q=>nearG(q,u)))break;g=g||ok[0];if(!g)break;kit.pil.push(g)}
  for(let k=0;k<4&&bridge();k++);
  for(const g of near){if(kit.pop.length>=9)break;if(!free(g[0],g[1],1.45)||lane(g,4.4)||kit.pop.some(q=>D(g,q)<4.6)||kit.pil.some(q=>D(g,q)<3.8)||!kit.pil.some(q=>D(g,q)<8))continue;
    kit.pop.push(Object.assign([...g],{late:kit.ped.some(q=>D(g,q)<3.4)}))}
  return kit;
}
// z rozmiestnenia spraví pohyblivé diely
export function kitMovers(kit,boxes){
  const P=(x,z,w,h,part,k,o={})=>({part,k,kind:'isl',x,z,y:-3,ty:-3,st:0,t:0,parts:[o.r?{lx:0,lz:0,r:o.r,y0:-h,y1:0}:{lx:0,lz:0,hw:w/2,hd:(o.d||w)/2,y0:-h,y1:0}],...o.x}),out=[];
  kit.pil.forEach(g=>out.push(P(g[0],g[1],3,6,'pilier','pil',{x:{late:!!g.late,hold:Math.max(0,...boxes.filter(b=>b.y1<kit.cap&&g[0]+1.6>b.x0&&g[0]-1.6<b.x1&&g[1]+1.6>b.z0&&g[1]-1.6<b.z1).map(b=>!(g[0]-1.5>b.x0&&g[0]+1.5<b.x1&&g[1]-1.5>b.z0&&g[1]+1.5<b.z1)?b.y1<=5.3?b.y1+0.2:0:b.y0>=0.5?b.y1-1.7:0))}})));
  kit.ped.forEach((g,i)=>out.push(P(g[0],g[1],0,5,'stupien','ped',{r:1.3,x:{off:i*2.9}})));
  kit.raft.forEach((r,i)=>{const n=8;let low=0;for(let s=-n;s<=n;s++){const x=r.x+r.dx*r.L*s/n,z=r.z+r.dz*r.L*s/n;for(const b of boxes)if(b.y1<=2.7&&x+2.6>b.x0&&x-2.6<b.x1&&z+2.6>b.z0&&z-2.6<b.z1)low=Math.max(low,b.y1)}
    out.push(P(r.x-r.dx*r.L,r.z-r.dz*r.L,4.8,1.5,'plt','raft',{d:3.8,x:{r,r0:r,low,low0:low,ang:Math.atan2(-r.dz,r.dx),off:i*4}}))});
  // náhradné plte: vynoria sa až vo fáze 5 a striedajú sa s tými, čo zmiznú
  for(let i=kit.raft.length;i<4;i++)out.push(P(kit.pil[0][0],kit.pil[0][1],4.8,1.5,'plt','raft',{d:3.8,x:{r:null,low:0,off:i*4}}));
  kit.pop.forEach(g=>out.push(P(g[0],g[1],2.6,3.4,'box','pop',{x:{late:!!g.late}})));
  return out;
}
// fáza 5: plávajú dve plte; každá po čase 5 s bliká a zmizne, nová sa neďaleko vynorí už sekundu predtým
const BLINK=5,RAFT_LIFE=6,RAFT_LEAD=1.2;
function raftSwap(m,ms,e,S,dt){
  if(!m.bl){m.life-=dt;if(m.life>0)return;m.bl=BLINK;m.next=false}
  m.bl-=dt;
  if(m.bl<RAFT_LEAD&&!m.next){const q=ms.find(o=>o.k==='raft'&&!o.r),r=q&&raftLane(q,ms,e,m);if(r){raftPut(q,r,e,S);q.life=RAFT_LIFE;q.bl=q.wt=0;m.next=true}}
  if(m.bl>0){m.hide=Math.floor(m.bl*(m.bl<1.6?9:4))%2===1;return}
  m.bl=0;m.hide=false;
  // ak sa pre novú nenašlo miesto, vynorí sa znova na tej istej dráhe
  if(!m.next){m.life=RAFT_LIFE;raftPut(m,m.r,e,S)}else{m.r=null;place(m,m.x,-3,m.z,m.ang);m.py=m.ty=-3}}
function raftPut(m,q,e,S){
  if(q!==m.r){m.r=q;m.low=0}const k=swing(e.st.rt,2*q.L,3,1.4,m.off)*2-1,x=q.x+q.dx*q.L*k,z=q.z+q.dz*q.L*k;
  // premiestni sa naraz, takže hráči z nej padajú a neposunú sa s ňou
  place(m,x,S-1.6,z,Math.atan2(-q.dz,q.dx));m.px=m.tx=x;m.pz=m.tz=z;m.py=m.ty=m.y;m.pa=m.ang}
// voľná dráha pre plť m blízko miesta o: nesmie viesť cez stĺpy, kolesá, inú plť ani cez to, čo ešte trčí nad hladinou
function raftLane(m,ms,e,o){
  const high=e.boxes.filter(b=>!b.mv&&b.y1>e.cap+0.2&&b.y0<e.cap+4),pil=ms.filter(q=>q.k==='pil'),oth=ms.filter(q=>q.k==='raft'&&q!==m&&q!==o&&q.r);let best=null,bs=1e9;
  for(let i=0;i<160;i++){const a=Math.random()*TAU,d=6.6+Math.random()*2.4,L=3+Math.random()*4,b=Math.random()*Math.PI,r={dx:Math.cos(b),dz:Math.sin(b),L};
    // nová plť sa vynorí na mieste dráhy, ktoré práve zodpovedá času
    const k=swing(e.st.rt,2*L,3,1.4,m.off)*2-1;r.x=o.x+Math.cos(a)*d-r.dx*L*k;r.z=o.z+Math.sin(a)*d-r.dz*L*k;let ok=true;
    // starú plť, ktorá ešte chvíľu pláva, nesmie prejsť
    if(o.r)for(let t=0.3;t<=RAFT_LEAD*e.all+0.31&&ok;t+=0.3){const u=o.r,k1=swing(e.st.rt+t,2*L,3,1.4,m.off)*2-1,k2=swing(e.st.rt+t,2*u.L,3,1.4,o.off)*2-1;ok=Math.hypot(r.x+r.dx*L*k1-u.x-u.dx*u.L*k2,r.z+r.dz*L*k1-u.z-u.dz*u.L*k2)>5.4}
    for(let s=-L;s<=L+0.01&&ok;s+=L/4){const x=r.x+r.dx*s,z=r.z+r.dz*s;
      ok=x>e.B.x0+3&&x<e.B.x1-3&&z>e.B.z0+3&&z<e.B.z1-3&&!pil.some(q=>Math.hypot(q.x-x,q.z-z)<4.4)&&!e.wheels.some(w=>Math.hypot(Math.max(0,Math.abs(x-w.x)-w.R),z-w.z)<4.6)&&!high.some(b=>x+2.6>b.x0&&x-2.6<b.x1&&z+2.6>b.z0&&z-2.6<b.z1)
        &&!oth.some(q=>{const u=q.r,c=clamp((x-u.x)*u.dx+(z-u.z)*u.dz,-u.L,u.L);return Math.hypot(x-u.x-u.dx*c,z-u.z-u.dz*c)<5.2})}
    if(ok&&d-L*0.3<bs){bs=d-L*0.3;best=r}}
  return best}
const toward=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d);
// e = {ph,t,sheet,cap,fin (s od najvyššej hladiny),p5 (s od začiatku fázy 5),on (na čom práve niekto stojí),warn(m)}; mení len ciele, posun robí moveAll
// vo fáze 5 sa všetko, na čo niekto doskočí, po chvíľke potopí, takže sa treba stále presúvať
export const holdT=p5=>Math.max(0.35,0.7-p5*0.015);
export function kitReset(ms){for(const m of ms){m.st=0;m.t=0;m.ty=-3;m.sx=0;m.bl=m.life=m.wt=0;m.hide=m.next=false;if(m.k==='raft')m.r=m.r0||null;if(m.r0){m.low=m.low0;m.ang=m.pa=Math.atan2(-m.r.dz,m.r.dx)}place(m,m.x,-3,m.z,m.ang);m.py=-3}}
export function kitTick(ms,e,dt){
  const S=Math.max(0,e.sheet),pil=ms.filter(m=>m.k==='pil');
  e.st.dive=(e.st.dive??8)-dt*e.box;e.st.pop=(e.st.pop??1)-dt*e.box;e.st.rt=(e.st.rt||0)+dt*e.all;const hold=holdT(e.p5),gone=e.fin>55||e.p5>30;
  // stĺpy sa striedavo ponárajú: najprv zriedka, pri najvyššej hladine čoraz častejšie, nakoniec sa už nevrátia
  if(e.ph>=3&&e.sheet>2.5&&e.st.dive<=0){e.st.dive=e.fin>0?Math.max(1.6,4-e.fin*0.05):6.5;const up=pil.filter(m=>m.st===0&&m.y>0),keep=e.fin>55?0:e.fin>25?1:Math.max(2,pil.length-2-Math.floor(e.fin/6));
    if(up.length>keep){const m=up[Math.floor(Math.random()*up.length)];m.st=1;m.t=1.5/e.box}}
  if(e.ph>=2&&e.st.pop<=0){e.st.pop=e.ph>=3?1.5:2.4;const fr=ms.filter(m=>m.k==='pop'&&m.st===0&&!(m.late&&e.sheet<1.8));if(fr.length){const m=fr[Math.floor(Math.random()*fr.length)];m.st=1;m.t=1;e.warn(m)}}
  // plte neblikajú naraz: druhá začne o polovicu cyklu neskôr
  if(e.ph>=5&&!e.st.r5){e.st.r5=true;ms.filter(m=>m.k==='raft'&&m.r).forEach((m,i)=>m.life=i*5.5)}
  for(const m of ms){m.sx=0;
    if(m.k==='pil'){if(e.ph<2||(m.late&&e.sheet<1.8)||e.sheet<m.hold){m.ty=-3;continue}if(m.y<S-1.5)m.y=m.py=S-1.5;
      if(e.ph>=5&&e.on.has(m)&&(!m.st||(m.st===1&&m.t>hold))){m.st=1;m.t=hold}
      if(m.st===1){m.t-=dt;m.sx=Math.sin(e.t*46)*0.07;if(m.t<=0){m.st=2;m.t=gone?1e9:3.2/e.box}}
      else if(m.st===2){m.t-=dt;if(m.t<=0)m.st=0}
      m.ty=toward(m.y,m.st===2?S-1.4:S+PIL_UP,dt*e.box*(m.st===2?4.5:3))}
    else if(m.k==='ped'){const q=(e.t+m.off)%7.5;m.ty=e.ph<2?-3:toward(m.y,e.ph>=3&&e.sheet>1.1?-3:!m.gl&&q<1.7?-0.7:1.9,dt*3.4)}
    else if(m.k==='raft'){
      if(!m.r){m.ty=-3;if(e.ph<5||e.fin>=90||ms.filter(q=>q.k==='raft'&&q.r).length>=2)continue;const o=pil[Math.floor(Math.random()*pil.length)],q=raftLane(m,ms,e,{x:o.x,z:o.z});if(!q)continue;raftPut(m,q,e,S);m.life=RAFT_LIFE}
      const r=m.r,on=e.ph>=3&&e.sheet>m.low-0.4+0.5&&e.fin<90;if(on&&m.y<0){m.y=m.py=S-1}
      // wt: kladné = ako dlho na nej niekto stojí, záporné = ešte je ponorená
      if(e.ph>=5){if(m.wt<0)m.wt=Math.min(0,m.wt+dt);else if(m.wt>0||e.on.has(m)){m.wt+=dt;m.sx=Math.sin(e.t*46)*0.06;if(m.wt>hold)m.wt=-1.4}}
      m.ty=on?toward(m.y,m.wt<0?S-1.2:S+0.95+Math.sin(e.t*1.7+m.off)*0.1,dt*(e.ph>=5?6:2.5)):m.y<-2?-3:toward(m.y,S-2.5,dt*1.5);const k=swing(e.st.rt,2*r.L,3,1.4,m.off)*2-1;m.tx=r.x+r.dx*r.L*k;m.tz=r.z+r.dz*r.L*k;
      m.hide=false;if(e.ph>=5&&on)raftSwap(m,ms,e,S,dt)}
    else if(m.k==='pop'){m.t-=dt;if(e.ph>=5&&m.st===2&&m.t>hold&&e.on.has(m))m.t=hold;if(m.st===1&&m.t<=0){m.st=2;m.t=4.6/e.box;if(m.y<S-2)m.y=m.py=S-2}else if(m.st===2&&m.t<=0){m.st=3;m.t=1.4}else if(m.st===3&&m.t<=0){m.st=0;m.ty=-3;m.y=-3;continue}
      if(m.st===2&&m.t<0.9)m.sx=Math.sin(e.t*46)*0.06;m.ty=m.st===2?toward(m.y,S+2.1,dt*5*e.box):m.st===3?toward(m.y,S-2,dt*4*e.box):-3}
  }
}
