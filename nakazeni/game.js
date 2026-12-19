// NAKAZENÍ – veľká obrazovka: 3D svet, simulácia, boti a sieť.
import * as THREE from './vendor/three.module.min.js';
import {buildLevel,groundAt,MAPS} from './level.js';
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/jsm/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const COLS=window.NAK_COLS, CHARS=window.NAK_CHARS;
const qs=new URLSearchParams(location.search);
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const mkCode=()=>{const a='ABCDEFGHJKLMNPRSTUVXYZ23456789';let s='';for(let i=0;i<4;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

// ---------------- pravidlá ----------------
const SPEED=7.5, INF_BONUS=1.02, GRAV=26, JUMP=13.2, PJUMP=JUMP*Math.sqrt(3), R=0.6, H=3.3;
const COUNTDOWN=20, PJ_TIME=5, SPD_TIME=5, SLOW_TIME=3, FREEZE_TIME=3, TRAP_TIME=2.5, BLAST_R=3.4;
const SET={min:Number(store.get('nak-min'))||5,bots:store.get('nak-bots')===null?2:Number(store.get('nak-bots')),diff:store.get('nak-diff')||'mid',map:store.get('nak-map')||'lab'};

// ---------------- scéna ----------------
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
$('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const hemi=new THREE.HemisphereLight('#a9a4ff','#3a2c4a',0.9);scene.add(hemi);
scene.add(new THREE.AmbientLight('#ffffff',0.22));
const sun=new THREE.DirectionalLight('#e4e2ff',2.2);sun.position.set(-70,120,60);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:10,far:300});
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;scene.add(sun);sun.target.position.set(-10,0,-10);scene.add(sun.target);
const camera=new THREE.PerspectiveCamera(50,1,0.5,900);
let world=null,L=null;
function applyTheme(){
  const th=L.theme;const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d');const gr=x.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,th.sky[0]);gr.addColorStop(0.55,th.sky[1]);gr.addColorStop(1,th.sky[2]);x.fillStyle=gr;x.fillRect(0,0,2,256);
  if(scene.background&&scene.background.dispose)scene.background.dispose();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;scene.background=t;
  scene.fog=new THREE.Fog(th.fog[0],th.fog[1],th.fog[2]);
  hemi.color.set(th.hemi[0]);hemi.groundColor.set(th.hemi[1]);hemi.intensity=th.hemi[2];sun.color.set(th.sun[0]);sun.intensity=th.sun[1];
  renderer.toneMappingExposure=th.exposure||1;
  const cx=(L.B.x0+L.B.x1)/2,cz=(L.B.z0+L.B.z1)/2,r=Math.max(L.B.x1-L.B.x0,L.B.z1-L.B.z0)*0.62+8;
  sun.target.position.set(cx,0,cz);sun.position.set(cx-70,120,cz+60);Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r});sun.shadow.camera.updateProjectionMatrix();
}
function loadMap(id){
  if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()})}
  world=new THREE.Group();scene.add(world);L=buildLevel(world,id);SET.map=L.map;applyTheme();
}
loadMap(SET.map);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),0.5,0.4,0.92);composer.addPass(bloom);composer.addPass(new OutputPass());
let useBloom=store.get('nak-bloom')!=='0';
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);composer.setSize(w,h);bloom.resolution.set(w/2,h/2);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// ---------------- postavičky ----------------
const TOX='#6cff3a';
function tagTex(text,bg,fg){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.fillStyle=bg;x.strokeStyle='#111';x.lineWidth=6;x.beginPath();x.roundRect(4,4,248,56,28);x.fill();x.stroke();
  x.fillStyle=fg;x.font='800 34px system-ui, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const ICOL={jump:'#5dff3a',speed:'#ffb21a',ice:'#7fe3ff',bomb:'#6cff3a'};
const INAME={jump:'SKOK ×3',speed:'RÝCHLOSŤ ×2',ice:'VLOČKA',bomb:'ELIXÍR'};
const iconTex={};
let _dot=null;function dotTex(){if(_dot)return _dot;const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(0.4,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return _dot=new THREE.CanvasTexture(c)}
function drawIcon(x,kind,S){ // S = veľkosť plátna
  const k=S/64;x.save();x.scale(k,k);x.lineJoin='round';x.lineCap='round';
  x.beginPath();x.arc(32,32,29,0,7);x.fillStyle='#14121f';x.fill();x.lineWidth=4;x.strokeStyle=ICOL[kind];x.stroke();
  x.fillStyle=ICOL[kind];x.strokeStyle=ICOL[kind];
  if(kind==='jump'){for(const ox of [18,32,46]){x.beginPath();x.moveTo(ox,14);x.lineTo(ox+8,26);x.lineTo(ox+3,26);x.lineTo(ox+3,48);x.lineTo(ox-3,48);x.lineTo(ox-3,26);x.lineTo(ox-8,26);x.closePath();x.fill()}}
  else if(kind==='speed'){x.lineWidth=8;for(const ox of [16,32]){x.beginPath();x.moveTo(ox,16);x.lineTo(ox+14,32);x.lineTo(ox,48);x.stroke()}}
  else if(kind==='ice'){x.lineWidth=4.5;for(let i=0;i<6;i++){const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);x.beginPath();x.moveTo(32,32);x.lineTo(32+c*21,32+s*21);x.stroke();
    for(const t of [11,16]){const bx=32+c*t,by=32+s*t;for(const d of [-1,1]){const a2=a+d*0.9;x.beginPath();x.moveTo(bx,by);x.lineTo(bx+Math.cos(a2)*6,by+Math.sin(a2)*6);x.stroke()}}}}
  else{x.beginPath();x.arc(32,40,13,0,7);x.fill();x.fillRect(27,14,10,20);x.fillStyle='#8a5a2b';x.fillRect(25,10,14,7);x.fillStyle='#d6ffd0';x.beginPath();x.arc(27,37,3.5,0,7);x.fill()}
  x.restore();
}
function icon(kind){
  if(iconTex[kind])return iconTex[kind];
  const c=document.createElement('canvas');c.width=c.height=128;drawIcon(c.getContext('2d'),kind,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return iconTex[kind]=t;
}
// 3D tvary power-upov
const glowM={};const gm=(c,o={})=>glowM[c+JSON.stringify(o)]||=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0.9,roughness:0.25,...o});
function arrowUp(m){const g=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.55,10),m);sh.position.y=-0.12;const hd=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.32,12),m);hd.position.y=0.3;g.add(sh,hd);return g}
function itemModel(type){
  const g=new THREE.Group();
  if(type==='jump'){const m=gm(ICOL.jump);for(const ox of [-0.38,0,0.38]){const a=arrowUp(m);a.position.x=ox;a.position.y=ox===0?0.15:0;g.add(a)}}
  else if(type==='speed'){const m=gm(ICOL.speed);for(const ox of [-0.2,0.25]){for(const s of [-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.14,0.16),m);b.position.set(ox,s*0.17,0);b.rotation.z=-s*0.8;g.add(b)}}}
  else if(type==='ice'){const m=gm(ICOL.ice,{emissiveIntensity:0.7});for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.1,0.1),m);b.rotation.z=i*Math.PI/3;g.add(b);
      for(const sgn of [-1,1])for(const t of [0.32]){const a=i*Math.PI/3+(sgn<0?Math.PI:0);for(const d of [-1,1]){const br=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.07,0.07),m);br.position.set(Math.cos(a)*t+Math.cos(a+d*0.9)*0.09,Math.sin(a)*t+Math.sin(a+d*0.9)*0.09,0);br.rotation.z=a+d*0.9;g.add(br)}}}
    const c=new THREE.Mesh(new THREE.SphereGeometry(0.12,10,8),m);g.add(c)}
  else{const glass=new THREE.MeshStandardMaterial({color:'#bfffd0',transparent:true,opacity:0.45,roughness:0.05,metalness:0.1});
    const liq=gm(TOX);const b=new THREE.Mesh(new THREE.SphereGeometry(0.4,18,14),glass);b.position.y=-0.15;const l=new THREE.Mesh(new THREE.SphereGeometry(0.33,16,12),liq);l.position.y=-0.18;
    const n=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.14,0.35,12),glass);n.position.y=0.35;const ck=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.11,0.14,10),new THREE.MeshStandardMaterial({color:'#8a5a2b'}));ck.position.y=0.58;g.add(b,l,n,ck)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  return g;
}
function makeChar(p){
  const col=COLS[p.c][0];
  const G=new THREE.Group();scene.add(G);G.scale.setScalar(1.75);
  const M=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:0.28,clearcoat:1,clearcoatRoughness:0.15,...o});
  const body=M(col),skin=body,dark=body,hat=M('#f4f4f8',{roughness:0.35});
  const mesh=(geo,m,x,y,z,par=G)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
  const V=[{tr:0.32,tl:0.42,lr:0.125,ll:0.5,ar:0.095,al:0.46,hr:0.39},{tr:0.4,tl:0.34,lr:0.14,ll:0.44,ar:0.11,al:0.42,hr:0.41},{tr:0.27,tl:0.52,lr:0.11,ll:0.6,ar:0.085,al:0.52,hr:0.36}][p.ch||0];
  const legTop=V.ll+V.lr*2+0.05,trY=legTop+V.tl/2+V.tr-0.08,shY=trY+V.tl/2+V.tr*0.35,hdY=trY+V.tl/2+V.tr+V.hr*0.82;
  const hip=[0,1].map(i=>{const g=new THREE.Group();g.position.set((i?1:-1)*V.tr*0.5,legTop,0);G.add(g);mesh(new THREE.CapsuleGeometry(V.lr,V.ll,8,14),dark,0,-(V.ll/2+V.lr),0,g);return g});
  const torso=mesh(new THREE.CapsuleGeometry(V.tr,V.tl,10,20),body,0,trY,0);
  const sh=[0,1].map(i=>{const g=new THREE.Group();g.position.set((i?1:-1)*(V.tr+V.ar*0.6),shY,0);G.add(g);mesh(new THREE.CapsuleGeometry(V.ar,V.al,8,12),body,0,-(V.al/2+V.ar)*0.95,0,g);mesh(new THREE.SphereGeometry(V.ar*1.35,14,10),body,0,-(V.al+V.ar*1.6),0,g);return g});
  mesh(new THREE.SphereGeometry(V.hr,32,24),skin,0,hdY,0);
  const eyeM=new THREE.MeshBasicMaterial({color:'#ffffff'});
  const aura=new THREE.Mesh(new THREE.SphereGeometry(1.1,18,14),new THREE.MeshBasicMaterial({color:TOX,transparent:true,opacity:0.18,depthWrite:false,blending:THREE.AdditiveBlending}));aura.position.y=1.3;aura.visible=false;G.add(aura);
  const ice=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.6,1.3),new THREE.MeshStandardMaterial({color:'#9fe8ff',transparent:true,opacity:0.45,roughness:0.1}));ice.position.y=1.3;ice.visible=false;G.add(ice);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.75,0.95,28),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.9,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=0.06;G.add(ring);
  const slowFx=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.08,6,20),new THREE.MeshBasicMaterial({color:'#ff7a1a'}));slowFx.rotation.x=Math.PI/2;slowFx.position.y=2.6;slowFx.visible=false;G.add(slowFx);
  const pjFx=new THREE.Sprite(new THREE.SpriteMaterial({map:icon('jump'),depthTest:false,fog:false}));pjFx.renderOrder=11;pjFx.visible=false;scene.add(pjFx);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:tagTex(p.name,col,'#111'),depthTest:false,fog:false}));tag.renderOrder=10;
  const item=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,fog:false}));item.renderOrder=11;item.visible=false;
  scene.add(tag);scene.add(item);
  let wasInf=null;
  const trail=[];const trM=new THREE.SpriteMaterial({map:dotTex(),color:TOX,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=0;i<18;i++){const s=new THREE.Sprite(trM.clone());s.visible=false;s.life=0;scene.add(s);trail.push(s)}
  let ti=0,tAcc=0;
  return {G,tag,item,
    sync(t){
      if(p.inf!==wasInf){wasInf=p.inf;body.color.set(p.inf?'#3fdc22':col);body.emissive.set(p.inf?'#2fb514':'#000');body.emissiveIntensity=p.inf?0.8:0;eyeM.color.set(p.inf?'#ff2020':'#ffffff');aura.visible=p.inf;
        tag.material.map.dispose();tag.material.map=tagTex((p.inf?'☣ ':'')+p.name,p.inf?TOX:col,p.inf||['#ffd60a','#f2f2f7','#b8ff2e','#6fd6ff','#ffb3a1'].includes(col)?'#111':'#fff');}
      G.position.set(p.x,p.y,p.z);G.rotation.y=p.yaw;
      const sp=Math.hypot(p.vx,p.vz),air=!p.onGround&&!p.climb;
      p.anim+=sp*0.016*1.6;
      const sw=air?0.6:Math.sin(p.anim*1.4)*Math.min(1,sp/5)*0.9;
      hip[0].rotation.x=air?-0.9:sw;hip[1].rotation.x=air?0.5:-sw;
      if(p.inf){sh[0].rotation.x=sh[1].rotation.x=-1.45}else if(p.climb){sh[0].rotation.x=-2.6+Math.sin(t*10)*0.4;sh[1].rotation.x=-2.6-Math.sin(t*10)*0.4}
      else if(air){sh[0].rotation.x=sh[1].rotation.x=-2.7}else{sh[0].rotation.x=-sw;sh[1].rotation.x=sw}
      tAcc+=0.016;const spd=Math.hypot(p.vx,p.vz);
      if(p.inf&&spd>1&&tAcc>0.05){tAcc=0;const s=trail[ti++%trail.length];s.visible=true;s.life=1;s.position.set(p.x+(Math.random()-0.5)*0.8,p.y+0.5+Math.random()*1.6,p.z+(Math.random()-0.5)*0.8)}
      for(const s of trail)if(s.visible){s.life-=0.035;if(s.life<=0){s.visible=false;continue}s.material.opacity=s.life;const k=0.25+0.35*s.life;s.scale.set(k,k,1);s.position.y+=0.01}
      ice.visible=p.frz>0;slowFx.visible=p.slow>0||p.trap>0;slowFx.material.color.set(p.trap>0?'#ff2a2a':'#ff7a1a');slowFx.rotation.z=t*4;
      const fk=p.pj>0?'jump':p.spd>0?'speed':null;pjFx.visible=!!fk;if(fk){if(pjFx.material.map!==icon(fk)){pjFx.material.map=icon(fk);pjFx.material.needsUpdate=true}const s2=Math.max(1.2,camDist/40);pjFx.scale.set(s2,s2,1);pjFx.position.set(p.x-1.6*s2*0.8,p.y+4.9+Math.sin(t*8)*0.1,p.z)}
      tag.position.set(p.x,p.y+4.9,p.z);const s=Math.max(1.6,camDist/30);tag.scale.set(2.6*s,0.65*s,1);
      if(p.item){item.visible=true;if(item.material.map!==icon(p.item)){item.material.map=icon(p.item);item.material.needsUpdate=true}item.position.set(p.x,p.y+6.2,p.z);item.scale.set(1.2,1.2,1)}else item.visible=false;
    },
    dispose(){for(const s of trail)scene.remove(s);scene.remove(G);scene.remove(tag);scene.remove(item);scene.remove(pjFx)}
  };
}

// ---------------- hráči ----------------
const players=new Map(); // id -> hráč
function newPlayer(id,kind,name,c,ch){
  const p={id,kind,name,c,ch,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,onGround:true,climb:false,anim:0,
    inf:false,slow:0,frz:0,pj:0,spd:0,trap:0,item:null,in:{wx:0,wz:0,mx:0,my:0,jh:false,jc:0,uc:0},jcSeen:0,ucSeen:0,jumpBuf:0,
    bot:null,score:0,seen:performance.now(),ready:false};
  players.set(id,p);return p;
}
function freeCol(skip){const used=new Set([...players.values()].filter(q=>q!==skip).map(q=>q.c));for(let i=0;i<COLS.length;i++)if(!used.has(i))return i;return 0}

// ---------------- fyzika ----------------
function insideLadder(p){for(const l of L.ladders)if(p.x>l.x0-0.15&&p.x<l.x1+0.15&&p.z>l.z0-0.15&&p.z<l.z1+0.15&&p.y<l.top-0.02)return l;return null}
function step(p,dt){
  const stuck=p.frz>0||p.trap>0;
  let wx=stuck?0:p.in.wx,wz=stuck?0:p.in.wz;const m=Math.hypot(wx,wz);if(m>1){wx/=m;wz/=m}
  let sp=SPEED*(p.inf?INF_BONUS:1)*(p.spd>0?2:1)*(p.slow>0?0.45:1)*(p.bot&&p.bot.diff==='mid'?0.93:1);
  const k=p.onGround?14:5;
  p.vx+=(wx*sp-p.vx)*Math.min(1,dt*k);p.vz+=(wz*sp-p.vz)*Math.min(1,dt*k);
  if(m>0.15){const ty=Math.atan2(wx,wz);let d=ty-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*Math.min(1,dt*14)}
  // skok: tlačidlo (počítadlo) alebo držanie
  if(!stuck&&p.in.jc!==p.jcSeen){p.jcSeen=p.in.jc;p.jumpBuf=0.15}
  if(p.jumpBuf>0)p.jumpBuf-=dt;
  const lad=insideLadder(p);
  p.climb=false;
  const toward=lad?(wx*(lad.bx-(lad.x0+lad.x1)/2)+wz*(lad.bz-(lad.z0+lad.z1)/2))/(Math.hypot(lad.bx-(lad.x0+lad.x1)/2,lad.bz-(lad.z0+lad.z1)/2)||1):0;
  if(lad&&!stuck&&(p.in.jh||(!p.bot&&toward>0.35))){p.climb=true;p.vy=9;p.vx*=0.3;p.vz*=0.3}
  else if(lad&&!p.onGround&&p.vy<-4)p.vy=-4;
  if((p.jumpBuf>0||(p.in.jh&&!lad))&&p.onGround&&!stuck){p.vy=p.pj>0?PJUMP:JUMP;p.onGround=false;p.jumpBuf=0}
  const desc=p.in.down&&!stuck?L.ladders.find(l=>p.x>l.x0-0.4&&p.x<l.x1+0.4&&p.z>l.z0-0.4&&p.z<l.z1+0.4&&p.y>0.05&&p.y<=l.top+0.1):null;
  if(desc){p.climb=false;p.vy=-9;p.onGround=false}
  if(!p.climb&&!desc)p.vy-=GRAV*dt;
  // vodorovne
  let nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;
  for(let it=0;it<2;it++)for(const b of L.boxes){
    if(b.y1-p.y<=0.5||p.y+H<=b.y0)continue;
    const cx=Math.max(b.x0,Math.min(nx,b.x1)),cz=Math.max(b.z0,Math.min(nz,b.z1));
    let dx=nx-cx,dz=nz-cz,d=Math.hypot(dx,dz);
    if(d>=R)continue;
    if(d<1e-4){const o=[nx-b.x0,b.x1-nx,nz-b.z0,b.z1-nz],mi=Math.min(...o);
      if(mi===o[0])nx=b.x0-R;else if(mi===o[1])nx=b.x1+R;else if(mi===o[2])nz=b.z0-R;else nz=b.z1+R;continue}
    nx=cx+dx/d*R;nz=cz+dz/d*R;
  }
  const cl=p.climb?lad:desc;if(cl){const cx=(cl.x0+cl.x1)/2,cz=(cl.z0+cl.z1)/2;nx=p.x+(cx-p.x)*Math.min(1,dt*8);nz=p.z+(cz-p.z)*Math.min(1,dt*8)}
  nx=Math.max(L.B.x0+0.8,Math.min(L.B.x1-0.8,nx));nz=Math.max(L.B.z0+0.8,Math.min(L.B.z1-0.8,nz));
  // zvisle
  let ny=p.y+p.vy*dt;
  if(p.vy>0){for(const b of L.boxes){if(nx+R*0.7<b.x0||nx-R*0.7>b.x1||nz+R*0.7<b.z0||nz-R*0.7>b.z1)continue;if(p.climb&&lad&&b.y1<=lad.top+0.05)continue;if(b.y0>=p.y+H-0.05&&b.y0<ny+H){ny=b.y0-H;p.vy=0}}}
  const g=desc?groundAt(L,nx,nz,ny-0.05):groundAt(L,nx,nz,Math.max(p.y,ny)+0.5);
  if(ny<=g||(p.onGround&&p.vy<=0&&p.y-g<0.7)){ny=g;if(p.vy<0)p.vy=0;p.onGround=!p.climb||ny>=g}else p.onGround=false;
  if(p.climb&&lad&&ny>=lad.top){ny=lad.top;p.vy=0;p.onGround=true}
  p.x=nx;p.z=nz;p.y=ny;
  for(const k of ['slow','frz','pj','spd','trap'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
}

// ---------------- predmety, pasce, strely ----------------
const items=[],traps=[],shots=[],blasts=[];
const itemGeo=new THREE.SphereGeometry(0.55,18,14);
function spawnSpot(filter){
  for(let i=0;i<40;i++){const n=L.nav[Math.floor(Math.random()*L.nav.length)];if(n.y>32||!n.reach||n.tag==='ladder'||n.tag==='ramp'||n.tag==='mast')continue;if(filter&&!filter(n))continue;
    if(items.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<4)||traps.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<4))continue;return n}
  return null;
}
function spawnItem(){
  const ninf=[...players.values()].filter(p=>p.inf).length,nheal=players.size-ninf;
  const pool=['jump','speed','ice','jump','speed','ice'];if(ninf>0&&nheal>0)pool.push('bomb','bomb','bomb');
  const type=pool[Math.floor(Math.random()*pool.length)];const n=spawnSpot();if(!n)return;
  const col=ICOL[type];
  const g=new THREE.Group();g.position.set(n.x,n.y+1.1,n.z);scene.add(g);
  const s=itemModel(type);s.scale.setScalar(1.8);g.add(s);
  const halo=new THREE.Mesh(new THREE.RingGeometry(0.9,1.1,24),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.7,side:THREE.DoubleSide,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=-1.0;g.add(halo);
  const lab=new THREE.Sprite(new THREE.SpriteMaterial({map:tagTex(INAME[type],'#111',col),depthTest:false,fog:false}));lab.position.y=1.4;lab.scale.set(2.4,0.6,1);lab.renderOrder=9;g.add(lab);
  items.push({type,x:n.x,y:n.y,z:n.z,g,t:0});
}
function spawnTrap(){
  const n=spawnSpot(n=>n.tag==='ground'||n.tag==='slab'||n.tag==='cont'||n.tag==='land');if(!n)return;
  const g=new THREE.Group();g.position.set(n.x,n.y+0.05,n.z);scene.add(g);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.1,0.12,20),new THREE.MeshStandardMaterial({color:'#3a3a3a',metalness:0.6,roughness:0.4}));base.position.y=0.06;g.add(base);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const t=new THREE.Mesh(new THREE.ConeGeometry(0.1,0.42,6),new THREE.MeshStandardMaterial({color:'#d8d8d8',metalness:0.7}));t.position.set(Math.cos(a)*0.8,0.3,Math.sin(a)*0.8);g.add(t)}
  const warn=new THREE.Mesh(new THREE.RingGeometry(1.2,1.5,24),new THREE.MeshBasicMaterial({color:'#ff2a2a',transparent:true,opacity:0.8,side:THREE.DoubleSide,depthWrite:false}));warn.rotation.x=-Math.PI/2;warn.position.y=0.1;g.add(warn);
  traps.push({x:n.x,y:n.y,z:n.z,g,warn,t:0});
  feed('Na mape sa objavila pasca!','#ff5a5a');
}
function canTake(p,t){return t!=='bomb'||p.inf}
function useBtn(p){
  if(p.item==='jump'){p.item=null;p.pj=PJ_TIME;evt(p,'pj');feed(p.name+' má trojitý skok!',ICOL.jump);return}
  if(p.item==='speed'){p.item=null;p.spd=SPD_TIME;evt(p,'spd');feed(p.name+' má dvojnásobnú rýchlosť!',ICOL.speed);return}
  if(p.item){throwItem(p);return}
  let best=null,bd=9;for(const o of items){const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<2.6&&Math.abs(o.y-p.y)<2.6&&canTake(p,o.type)&&d<bd){bd=d;best=o}}
  if(best){p.item=best.type;evt(p,'item');removeObj(items,best)}
}
function removeObj(arr,o){scene.remove(o.g);arr.splice(arr.indexOf(o),1)}
function throwItem(p,target){
  const type=p.item;p.item=null;
  let vx,vy,vz;
  if(target){const T=0.85,dx=target.x-p.x,dz=target.z-p.z,dy=(target.y+1)-(p.y+2.4);vx=dx/T;vz=dz/T;vy=(dy+0.5*GRAV*T*T)/T;const h=Math.hypot(vx,vz);if(h>26){vx*=26/h;vz*=26/h}}
  else{const air=p.onGround?0:1,v=6.2+air*3;vx=Math.sin(p.yaw)*v;vz=Math.cos(p.yaw)*v;vy=4+Math.max(0,p.vy)*0.5}
  const g=itemModel(type);g.scale.setScalar(0.75);g.position.set(p.x,p.y+2.4,p.z);scene.add(g);
  shots.push({type,owner:p,x:p.x,y:p.y+2.4,z:p.z,vx:vx+p.vx*0.3,vy,vz:vz+p.vz*0.3,g,t:0});
}
function explode(s){
  const col=s.type==='bomb'?TOX:'#8fe9ff';
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.6,depthWrite:false}));m.position.set(s.x,s.y,s.z);scene.add(m);blasts.push({m,t:0});
  for(const p of players.values()){
    if(Math.hypot(p.x-s.x,(p.y+1.2)-s.y,p.z-s.z)>BLAST_R+0.6)continue;
    if(s.type==='bomb'&&!p.inf){p.slow=SLOW_TIME;evt(p,'slow')}
    if(s.type==='ice'&&p!==s.owner&&p.inf!==s.owner.inf){p.frz=FREEZE_TIME;p.vx=p.vz=0;evt(p,'frz')}
  }
}

// ---------------- boti ----------------
const BOT_NAMES=['Bot Ada','Bot Max','Bot Zoe','Bot Rex'];
function nearestNode(x,y,z){let b=0,bd=1e9;for(let i=0;i<L.nav.length;i++){const n=L.nav[i];const d=(n.x-x)**2+(n.z-z)**2+((n.y-y)*2)**2;if(d<bd){bd=d;b=i}}return b}
function astar(s,goal){
  const N=L.nav,gS=new Map([[s,0]]),from=new Map(),open=[[0,s]],closed=new Set();
  const h=i=>Math.hypot(N[i].x-N[goal].x,N[i].z-N[goal].z)+Math.abs(N[i].y-N[goal].y);
  let it=0;
  while(open.length&&it++<4000){
    let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;
    const [,c]=open.splice(bi,1)[0];if(c===goal)break;if(closed.has(c))continue;closed.add(c);
    for(const [j,w] of N[c].e){const ng=gS.get(c)+w;if(ng<(gS.get(j)??1e9)){gS.set(j,ng);from.set(j,c);open.push([ng+h(j),j])}}
  }
  if(!from.has(goal)&&s!==goal)return null;
  const path=[goal];let c=goal;while(c!==s){c=from.get(c);path.push(c)}return path.reverse();
}
function botThink(p,t){
  const b=p.bot,hard=b.diff==='hard';
  const others=[...players.values()].filter(q=>q!==p);
  const infs=others.filter(q=>q.inf),heal=others.filter(q=>!q.inf);
  const dist=q=>Math.hypot(q.x-p.x,q.z-p.z)+Math.abs(q.y-p.y)*0.7;
  b.think-=1;
  if(!p.item&&p.near)useBtn(p);
  if(p.item==='jump')useBtn(p);
  if(p.item==='speed'){const th=p.inf?(heal.length?Math.min(...heal.map(dist)):99):(infs.length?Math.min(...infs.map(dist)):99);if((p.inf&&th<18&&th>2.5)||(!p.inf&&th<12))useBtn(p)}
  // hádzanie
  if(p.item==='bomb'&&p.inf){const tq=heal.filter(q=>{const d=dist(q);return d>3&&d<16}).sort((a,c)=>dist(a)-dist(c))[0];
    if(tq&&Math.random()<(hard?0.9:0.35)){const n=hard?0:2.5;throwItem(p,{x:tq.x+tq.vx*0.5+(Math.random()-0.5)*n,y:tq.y,z:tq.z+tq.vz*0.5+(Math.random()-0.5)*n})}}
  if(p.item==='ice'){const tq=(p.inf?heal:infs).filter(q=>dist(q)<12&&q.frz<=0).sort((a,c)=>dist(a)-dist(c))[0];
    if(tq&&Math.random()<(hard?0.95:0.4)){const n=hard?0:2.5;throwItem(p,{x:tq.x+(Math.random()-0.5)*n,y:tq.y,z:tq.z+(Math.random()-0.5)*n})}}
  let goal=null,chase=null;
  if(p.inf){
    const want=p.item?[]:items.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<(hard?14:8)&&Math.abs(o.y-p.y)<3);
    const hunters=others.filter(q=>q.inf&&q.bot);
    chase=heal.map(q=>[q,dist(q)+hunters.filter(h=>h.bot.chase===q&&dist(h)<dist(q)+15).length*9+(q===b.chase?-4:0)]).sort((a,c)=>a[1]-c[1])[0]?.[0];
    if(want.length&&(!chase||dist(chase)>10))goal=nearestNode(want[0].x,want[0].y,want[0].z);
    else if(chase){
      const d=dist(chase);let tx=chase.x+chase.vx*(hard?0.8:0.4),tz=chase.z+chase.vz*(hard?0.8:0.4);
      const mates=hunters.filter(h=>h.bot.chase===chase).length;
      if(d>9&&mates>0){const ang=Math.atan2(p.x-chase.x,p.z-chase.z)+(b.side||(b.side=Math.random()<0.5?-1:1))*0.9,r=Math.min(8,d*0.5);tx=chase.x+Math.sin(ang)*r;tz=chase.z+Math.cos(ang)*r}
      goal=nearestNode(tx,chase.y,tz);
    }
  }else{
    const threat=infs.length?Math.min(...infs.map(dist)):99;
    const want=p.item?[]:items.filter(o=>o.type!=='bomb'&&Math.hypot(o.x-p.x,o.z-p.z)<12&&Math.abs(o.y-p.y)<3);
    if(want.length&&threat>10&&(hard||Math.random()<0.6))goal=nearestNode(want[0].x,want[0].y,want[0].z);
    else if(b.goal==null||b.goalT<=0||(threat<8&&(b.flee||0)<=0)||Math.hypot(L.nav[b.goal].x-p.x,L.nav[b.goal].z-p.z)<2){
      let best=null,bs=-1e9;
      for(let i=0;i<40;i++){const j=Math.floor(Math.random()*L.nav.length),n=L.nav[j];if(n.y>34)continue;
        const dm=Math.hypot(n.x-p.x,n.z-p.z);if(dm>45)continue;
        const di=infs.length?Math.min(...infs.map(q=>Math.hypot(q.x-n.x,q.z-n.z)+Math.abs(q.y-n.y)*0.6)):30;
        // cesta nesmie viesť cez nakazeného
        let near=0;for(const q of heal){const dq=Math.hypot(q.x-n.x,q.z-n.z);if(dq<12)near+=(12-dq)*0.6;if(q.bot&&q.bot.goal!=null){const gq=L.nav[q.bot.goal];if(gq&&Math.hypot(gq.x-n.x,gq.z-n.z)<10)near+=5}}
        for(const q of infs){const ax=n.x-p.x,az=n.z-p.z,bx=q.x-p.x,bz=q.z-p.z;if(ax*bx+az*bz>0&&dist(q)<10)near+=6}
        const edge=Math.min(n.x-L.B.x0,L.B.x1-n.x,n.z-L.B.z0,L.B.z1-n.z);const sc=Math.min(di,35)-dm*0.25-near+n.y*(hard?0.06:0.02)-(n.tag==='ladtop'||n.tag==='ladder'?6:0)-(edge<10?(10-edge)*1.2:0)+Math.random()*3;if(sc>bs){bs=sc;best=j}}
      if(best!==null){b.goal=best;b.goalT=hard?3:5;b.flee=hard?1.2:2}
    }
    if(!goal&&b.goal!=null)goal=b.goal;
  }
  b.chase=chase;
  if(goal==null)return;
  if(goal===b.pgoal&&b.path&&b.pi<b.path.length&&b.stuckT<1)return;
  const s=nearestNode(p.x,p.y,p.z);
  const path=astar(s,goal);b.pgoal=goal;
  b.path=path||[goal];b.pi=0;
  if(b.path.length>1){const a=L.nav[b.path[0]],c=L.nav[b.path[1]];if(Math.hypot(c.x-p.x,c.z-p.z)<Math.hypot(c.x-a.x,c.z-a.z)+0.3&&Math.abs(a.y-p.y)<1)b.pi=1}
  b.prog=1e9;b.stuckT=0;
}
function smoothIn(p,ox,oz,dt){const k=Math.min(1,dt*9);p.in.wx=ox+(p.in.wx-ox)*k;p.in.wz=oz+(p.in.wz-oz)*k;const m=Math.hypot(p.in.wx,p.in.wz);if(m>0.05&&m<0.6){p.in.wx/=m/0.6;p.in.wz/=m/0.6}}
function botDrive(p,dt){
  const b=p.bot,hard=b.diff==='hard';
  b.timer-=dt;b.goalT-=dt;b.flee=(b.flee||0)-dt;const tw=p.in.wx||0,tz=p.in.wz||0;
  if(b.timer<=0){b.timer=hard?0.35:0.8;botThink(p)}
  p.in.jh=false;p.in.down=false;
  // nakazený blízko cieľa: priamo za ním
  if(p.inf&&b.chase&&!b.chase.inf&&Math.hypot(b.chase.x-p.x,b.chase.z-p.z)<4&&Math.abs(b.chase.y-p.y)<1.5){
    const dx=b.chase.x-p.x,dz=b.chase.z-p.z,d=Math.hypot(dx,dz)||1;p.in.wx=dx/d;p.in.wz=dz/d;smoothIn(p,tw,tz,dt);return}
  const path=b.path;if(!path||!path.length){p.in.wx=p.in.wz=0;return}
  let n=L.nav[path[Math.min(b.pi,path.length-1)]];
  let dx=n.x-p.x,dz=n.z-p.z,d=Math.hypot(dx,dz);
  if(d<1.1&&Math.abs(n.y-p.y)<1.4&&b.pi<path.length-1){b.pi++;b.prog=1e9;n=L.nav[path[b.pi]];dx=n.x-p.x;dz=n.z-p.z;d=Math.hypot(dx,dz)}
  if(n.tag==='ladder'&&Math.hypot(n.x-p.x,n.z-p.z)<2.2&&(b.desc||(p.onGround&&p.y>n.y+1.5))){b.desc=p.y>n.y+0.3;p.in.down=b.desc;if(d>0.3){p.in.wx=dx/d*0.6;p.in.wz=dz/d*0.6}else p.in.wx=p.in.wz=0;return}
  b.desc=false;
  if(n.tag==='ladtop'&&insideLadder(p)){p.in.jh=true;p.in.wx=dx*0.3;p.in.wz=dz*0.3;return}
  if(n.tag==='ladder'&&d<1.2&&insideLadder(p)&&b.pi<path.length-1&&L.nav[path[b.pi+1]].tag==='ladtop'){b.pi++;p.in.jh=true;return}
  if(d<0.4){p.in.wx=p.in.wz=0}else{p.in.wx=dx/d;p.in.wz=dz/d;smoothIn(p,tw,tz,dt)}
  if(p.onGround){
    if(n.y>p.y+0.7&&d<3.8&&n.tag!=='ladtop')p.jumpBuf=0.1;
    const ax=p.x+p.in.wx*1.3,az=p.z+p.in.wz*1.3,g=groundAt(L,ax,az,p.y+0.5);
    if(g<p.y-1.2&&n.y>p.y-1.2&&d>1.5)p.jumpBuf=0.1;
  }
  if(d<b.prog-0.05){b.prog=d;b.stuckT=0}else{b.stuckT+=dt;if(b.stuckT>1.2&&p.onGround)p.jumpBuf=0.1;if(b.stuckT>2.2){const c=L.nav[nearestNode(p.x,p.y,p.z)];const e=c.e[Math.floor(Math.random()*c.e.length)];if(e){b.path=[e[0]];b.pi=0;b.pgoal=null;b.prog=1e9;b.timer=hard?0.9:1.4}else{b.goal=null;b.pgoal=null;b.timer=0}b.stuckT=0}}
}

// ---------------- stav hry ----------------
let phase='menu',phaseT=0,timeLeft=0,winner=null,keyboard=null;
const feedEl=$('feed');
function feed(text,col){const d=document.createElement('div');d.textContent=text;if(col)d.style.borderColor=col;feedEl.prepend(d);setTimeout(()=>d.remove(),5000);while(feedEl.children.length>4)feedEl.lastChild.remove()}
const events=[];function evt(p,k){events.push({pid:p.id,k});}
function big(text,sub,ms){const b=$('big');b.innerHTML='';const h=document.createElement('b');h.textContent=text;b.append(h);if(sub){const s=document.createElement('small');s.textContent=sub;b.append(s)}b.className='on';clearTimeout(big.t);if(ms)big.t=setTimeout(()=>b.className='',ms)}

function rebuildBots(){
  for(const [id,p] of players)if(p.kind==='bot'){p.view&&p.view.dispose();players.delete(id)}
  for(let i=0;i<SET.bots;i++){const p=newPlayer('bot'+i,'bot',BOT_NAMES[i],0,i%3);p.c=freeCol(p);p.bot={diff:SET.diff,timer:Math.random()*0.5,goal:null,goalT:0,path:null,pi:0,prog:1e9,stuckT:0}}
}
function startGame(){
  const list=[...players.values()];
  if(list.length<2){big('Treba aspoň 2 hráčov','Pridaj botov alebo sa pripoj mobilom',2200);return}
  let i=0;for(const p of list){const s=L.spawns[i++%L.spawns.length];Object.assign(p,{x:s.x+(Math.random()-0.5),y:0,z:s.z,vx:0,vy:0,vz:0,inf:false,slow:0,frz:0,pj:0,spd:0,trap:0,item:null,yaw:Math.PI});if(p.bot)Object.assign(p.bot,{goal:null,path:null,timer:0})}
  for(const o of [...items])removeObj(items,o);for(const o of [...traps])removeObj(traps,o);for(const s of shots)scene.remove(s.g);shots.length=0;
  phase='count';phaseT=COUNTDOWN;timeLeft=SET.min*60;winner=null;nextItem=4;nextTrap=12+Math.random()*10;
  $('menu').className='';big('UTEKAJ!','O 20 sekúnd sa niekto nakazí',2500);feed('Hra začala','#ffc21a');
}
let nextItem=0,nextTrap=0;
function update(dt,t){
  for(const p of players.values()){if(p.bot&&phase!=='menu'&&phase!=='end')botDrive(p,dt);else if(p.bot)p.in={wx:0,wz:0,jh:false,jc:p.in.jc,uc:p.in.uc};if(phase!=='menu')step(p,dt)}
  if(phase==='count'){phaseT-=dt;if(phaseT<=0){phase='play';const list=[...players.values()];const z=list[Math.floor(Math.random()*list.length)];z.inf=true;evt(z,'inf');big(z.name+' je NAKAZENÝ!','Utekajte pred ním',2600);feed(z.name+' je prvý nakazený',TOX)}}
  if(phase==='play'||phase==='count'){
    if(phase==='play'){timeLeft-=dt;
      for(const a of players.values()){if(!a.inf)continue;for(const q of players.values()){if(q.inf)continue;
        if(Math.hypot(a.x-q.x,a.z-q.z)<1.35&&Math.abs(a.y-q.y)<2.2){q.inf=true;evt(q,'inf');feed(a.name+' nakazil hráča '+q.name+'!',TOX)}}}
      const heal=[...players.values()].filter(p=>!p.inf);
      if(!heal.length){endGame('inf')}else if(timeLeft<=0){endGame('heal',heal)}
    }
    nextItem-=dt;if(nextItem<=0){nextItem=6+Math.random()*4;if(items.length<5)spawnItem()}
    if(phase==='play'){nextTrap-=dt;if(nextTrap<=0){nextTrap=16+Math.random()*14;if(traps.length<3)spawnTrap()}}
    for(const p of players.values()){
      p.near=null;if(!p.item)for(const o of items){if(Math.hypot(o.x-p.x,o.z-p.z)<2.6&&Math.abs(o.y-p.y)<2.6&&canTake(p,o.type)){p.near=o.type;break}}
      if(p.in.uc!==p.ucSeen){p.ucSeen=p.in.uc;if(p.frz<=0&&p.trap<=0)useBtn(p)}
      for(const o of [...traps]){if(o.t<1)continue;if(Math.hypot(o.x-p.x,o.z-p.z)<1.2&&Math.abs(o.y-p.y)<0.8){p.trap=TRAP_TIME;p.vx=p.vz=0;evt(p,'trap');feed(p.name+' šliapol do pasce!','#ff5a5a');removeObj(traps,o)}}
    }
  }
  for(const o of items){o.t+=dt;o.g.children[0].position.y=Math.sin(t*3+o.x)*0.25;o.g.rotation.y+=dt}
  for(const o of [...traps]){o.t+=dt;o.warn.material.opacity=o.t<1?0.3+0.6*Math.abs(Math.sin(t*10)):0.5;if(o.t>30)removeObj(traps,o)}
  for(const s of [...shots]){s.t+=dt;s.vy-=GRAV*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.g.position.set(s.x,s.y,s.z);s.g.rotation.x+=dt*9;s.g.rotation.y+=dt*5;
    const g=groundAt(L,s.x,s.z,s.y+0.6,0.1);let hit=s.y<=g+0.3||s.t>3;
    if(!hit)for(const b of L.boxes)if(s.x>b.x0&&s.x<b.x1&&s.z>b.z0&&s.z<b.z1&&s.y>b.y0&&s.y<b.y1){hit=true;break}
    if(!hit)for(const p of players.values())if(p!==s.owner&&Math.hypot(p.x-s.x,p.z-s.z)<0.9&&s.y>p.y&&s.y<p.y+H){hit=true;break}
    if(hit){explode(s);scene.remove(s.g);shots.splice(shots.indexOf(s),1)}}
  for(const b of [...blasts]){b.t+=dt;const k=b.t/0.5;b.m.scale.setScalar(0.5+k*BLAST_R);b.m.material.opacity=0.6*(1-k);if(k>=1){scene.remove(b.m);blasts.splice(blasts.indexOf(b),1)}}
}
function endGame(who,surv){
  phase='end';phaseT=9;
  if(who==='inf'){big('NAKAZENÍ VYHRALI!','Chytili všetkých',0);winner='inf'}
  else{big('ZDRAVÍ VYHRALI!','Prežili: '+surv.map(p=>p.name).join(', '),0);winner='heal'}
}

// ---------------- kamera ----------------
const camTarget=new THREE.Vector3(-10,6,-10),camPos=new THREE.Vector3(-60,50,50);let camDist=60;
const CAM_DIR=new THREE.Vector3(-0.62,0.62,0.48).normalize();
function updateCamera(dt){
  const co=window.NAK&&window.NAK.camOverride;if(co){camera.position.set(...co.pos);camera.lookAt(...co.target);return}
  const list=[...players.values()];let tx=(L.B.x0+L.B.x1)/2,ty=4,tz=(L.B.z0+L.B.z1)/2,spread=Math.max(L.B.x1-L.B.x0,L.B.z1-L.B.z0)*0.8;
  if(phase!=='menu'&&list.length){
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
    for(const p of list){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
    tx=(x0+x1)/2;ty=(y0+y1)/2+1.5;tz=(z0+z1)/2;spread=Math.max(x1-x0,z1-z0,(y1-y0)*1.4);
  }
  const want=Math.max(26,Math.min(105,spread*1.05+16));
  const k=Math.min(1,dt*1.6);camDist+=(want-camDist)*k;
  camTarget.x+=(tx-camTarget.x)*k;camTarget.y+=(ty-camTarget.y)*k;camTarget.z+=(tz-camTarget.z)*k;
  camera.position.copy(camTarget).addScaledVector(CAM_DIR,camDist);camera.lookAt(camTarget);
}
// pohyb z ovládača je vzhľadom na kameru (hore = od kamery)
function camAxes(){const f=new THREE.Vector3(-CAM_DIR.x,0,-CAM_DIR.z).normalize();return {fx:f.x,fz:f.z,rx:-f.z,rz:f.x}}

// ---------------- vstupy: mobily ----------------
let code=clean(qs.get('room'))||clean(store.get('hry-code'))||mkCode();store.set('hry-code',code);
const HS=Math.random().toString(36).slice(2,8);let stN=0,lead=null,go=null;
const padSeq=new Map();
function onPad(d){
  if(typeof d.pid!=='string'||d.pid.length>40)return;
  const last=padSeq.get(d.pid);if(last&&last.s===d.s&&d.n<=last.n)return;padSeq.set(d.pid,{s:d.s,n:Number(d.n)||0});
  let p=players.get(d.pid);
  const c=Number.isInteger(d.c)&&d.c>=0&&d.c<COLS.length?d.c:null,ch=Number.isInteger(d.ch)&&d.ch>=0&&d.ch<CHARS.length?d.ch:0;
  const name=String(d.name||'Hráč').slice(0,14);
  if(!p){
    if([...players.values()].filter(q=>q.kind!=='bot').length>=6)return;
    p=newPlayer(d.pid,'pad',name,c??freeCol(),ch);p.c=c!==null&&![...players.values()].some(q=>q!==p&&q.c===c)?c:freeCol(p);
    if(phase==='play'||phase==='count'){const s=L.spawns[0];Object.assign(p,{x:s.x,y:0,z:s.z,inf:phase==='play'})}
    feed(name+' sa pripojil','#ffc21a');if(!lead)lead=d.pid;
  }
  p.seen=performance.now();
  const look=c!==null&&c!==p.c&&![...players.values()].some(q=>q!==p&&q.c===c);
  if(name!==p.name||ch!==p.ch||look){p.name=name;p.ch=ch;if(look)p.c=c;if(p.view){p.view.dispose();p.view=null}}
  p.ready=!!d.rd;
  if(typeof d.mx==='number'){p.in.mx=Math.max(-1,Math.min(1,d.mx));p.in.my=Math.max(-1,Math.min(1,d.my))}
  p.in.jh=!!d.jh;if(Number.isInteger(d.jc))p.in.jc=d.jc;if(Number.isInteger(d.uc))p.in.uc=d.uc;
  if(typeof d.cmd==='string'&&Number.isInteger(d.cn)&&d.cn!==p.cn){p.cn=d.cn;if(d.pid===lead)command(d.cmd)}
}
const net=window.NakNet.host(code,onPad,st=>{$('net').textContent=(st.p2p||st.mqtt?'Pripojenie OK':'Pripájam…')+' · priame '+(st.p2p?'✓':'✗')+' · servery '+st.mqtt+'/2'});
function sendState(){
  const pl={};for(const p of players.values())if(p.kind==='pad')pl[p.id]={c:p.c,ch:p.ch,nm:p.name,inf:p.inf,it:p.item,nr:p.near,pj:+p.pj.toFixed(1),sp:+p.spd.toFixed(1),sl:+p.slow.toFixed(1),fz:+p.frz.toFixed(1),tr:+p.trap.toFixed(1)};
  const used=[...players.values()].map(p=>p.c);
  net.send({t:'st',s:HS,n:++stN,ph:phase,tl:Math.ceil(timeLeft),cd:Math.ceil(phaseT),pl,lead,used,set:SET,go,ev:events.splice(0),win:winner});
}
function command(c){
  if(phase==='menu'||phase==='end'){
    if(c==='min-')SET.min=Math.max(1,SET.min-1);if(c==='min+')SET.min=Math.min(10,SET.min+1);
    if(c==='bot-'){SET.bots=Math.max(0,SET.bots-1);rebuildBots()}if(c==='bot+'){SET.bots=Math.min(4,SET.bots+1);rebuildBots()}
    if(c==='diff'){SET.diff=SET.diff==='mid'?'hard':'mid';rebuildBots()}
    if(c==='map'||c==='map-'){const i=MAPS.findIndex(m=>m.id===SET.map),n=MAPS.length;SET.map=MAPS[(i+(c==='map'?1:n-1))%n].id;store.set('nak-map',SET.map);loadMap(SET.map);for(const o of [...items])removeObj(items,o);for(const o of [...traps])removeObj(traps,o)}
    if(c==='start')startGame();
    store.set('nak-min',SET.min);store.set('nak-bots',SET.bots);store.set('nak-diff',SET.diff);
  }
  if(c==='lobby')toLobby();
  if(c==='menu'&&phase!=='menu')toMenu();
  drawMenu();
}
function toMenu(){phase='menu';$('big').className='';for(const p of players.values()){p.inf=false;p.item=null}drawMenu();$('menu').className='on'}
function toLobby(){go='../?r='+code+'&auto=1';big('Späť do lobby…','',0);sendState();const iv=setInterval(sendState,200);setTimeout(()=>{clearInterval(iv);location.href='../?room='+code},1300)}

// ---------------- klávesnica (hráč na počítači) ----------------
const keys=new Set();
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(['w','a','s','d',' ','e'].includes(k)){e.preventDefault();keys.add(k);
    if(!keyboard&&(phase==='menu'||phase==='end')){keyboard=newPlayer('kb','kb','Počítač',freeCol(),0);drawMenu()}
    if(keyboard&&k===' '&&!e.repeat)keyboard.in.jc++;if(keyboard&&k==='e'&&!e.repeat)keyboard.in.uc++;return}
  if(phase==='menu'||phase==='end'){
    if(k==='b'){useBloom=!useBloom;store.set('nak-bloom',useBloom?'1':'0')}
    const m={'arrowleft':'min-','arrowright':'min+','arrowdown':'bot-','arrowup':'bot+','enter':'start','m':'map'}[k];if(m){e.preventDefault();command(m)}
    if(k==='h')command('diff');if(k==='escape')command('lobby');
  }else if(k==='escape')command('menu');
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
$('menu').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)command(b.dataset.c)});

// ---------------- menu a HUD ----------------
function drawMenu(){
  $('mMin').textContent=SET.min+' min';$('mBots').textContent=SET.bots;$('mDiff').textContent=SET.diff==='hard'?'Náročná':'Stredná';$('mMap').textContent=MAPS.find(m=>m.id===SET.map).name;
  const ul=$('mPl');ul.innerHTML='';
  for(const p of players.values()){const li=document.createElement('li'),i=document.createElement('i');i.style.background=COLS[p.c][0];li.append(i,document.createTextNode(p.name+(p.kind==='bot'?' · '+(SET.diff==='hard'?'náročný':'stredný'):p.kind==='kb'?' · klávesnica':'')+(p.id===lead?' · hlavný hráč':'')));ul.append(li)}
  if(!players.size)ul.innerHTML='<li class="none">Pripoj sa mobilom alebo pridaj botov</li>';
}
function hud(){
  const m=Math.max(0,Math.floor(timeLeft/60)),s=Math.max(0,Math.floor(timeLeft%60));
  $('tm').textContent=phase==='count'?'0:'+String(Math.ceil(phaseT)).padStart(2,'0'):m+':'+String(s).padStart(2,'0');
  $('tml').textContent=phase==='count'?'NÁKAZA O':'DO KONCA';
  const ul=$('pls');ul.innerHTML='';
  const list=[...players.values()].sort((a,b)=>(a.inf-b.inf));
  for(const p of list){const li=document.createElement('li');li.className=p.inf?'inf':'';const i=document.createElement('i');i.style.background=COLS[p.c][0];
    const st=p.frz>0?'zamrznutý':p.trap>0?'v pasci':p.slow>0?'spomalený':p.pj>0?'skok ×3':p.spd>0?'rýchlosť ×2':'';
    li.append(i,document.createTextNode(p.name));const sm=document.createElement('small');sm.textContent=(p.inf?'NAKAZENÝ':'zdravý')+(st?' · '+st:'')+(p.item?' · '+INAME[p.item].toLowerCase():'');li.append(sm);ul.append(li)}
  const nI=list.filter(p=>p.inf).length;$('cnt').textContent=(list.length-nI)+' zdravých · '+nI+' nakazených';
}

// ---------------- QR pre priame pripojenie ----------------
function showJoin(){
  const url=location.origin+location.pathname+'?r='+code;
  $('code').textContent=code;$('lnk').textContent=url.replace(/^https?:\/\//,'');
  try{$('qr').innerHTML='';new QRCode($('qr'),{text:url,width:180,height:180,colorDark:'#000',colorLight:'#fff',correctLevel:QRCode.CorrectLevel.L})}catch(e){}
}

// ---------------- hlavná slučka ----------------
rebuildBots();drawMenu();showJoin();$('menu').className='on';
let last=performance.now(),acc=0,sendT=0,hudT=0,menuT=0;const t0=last;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(0.1,(now-last)/1000);last=now;const t=(now-t0)/1000;
  // vstupy hráčov (mobil/klávesnica) prepočítame na smer vo svete podľa kamery
  const ax=camAxes();
  if(keyboard){const kx=(keys.has('d')?1:0)-(keys.has('a')?1:0),ky=(keys.has('w')?1:0)-(keys.has('s')?1:0);keyboard.in.mx=kx;keyboard.in.my=ky;keyboard.in.jh=false}
  for(const p of players.values())if(p.kind!=='bot'){p.in.wx=ax.rx*p.in.mx+ax.fx*p.in.my;p.in.wz=ax.rz*p.in.mx+ax.fz*p.in.my}
  // odpojené mobily
  for(const [id,p] of players)if(p.kind==='pad'&&now-p.seen>8000){p.view&&p.view.dispose();players.delete(id);if(lead===id)lead=[...players.values()].find(q=>q.kind==='pad')?.id||null;drawMenu()}
  acc+=dt;while(acc>=1/60){update(1/60,t);acc-=1/60}
  if(phase==='end'){phaseT-=dt;if(phaseT<=0)toMenu()}
  for(const p of players.values()){if(!p.view)p.view=makeChar(p);p.view.sync(t);p.view.G.visible=p.view.tag.visible=phase!=='menu';if(window.NAK.camOverride)p.view.tag.visible=false}
  updateCamera(dt);
  if(useBloom)composer.render();else renderer.render(scene,camera);
  sendT-=dt;if(sendT<=0){sendT=0.2;sendState()}
  hudT-=dt;if(hudT<=0){hudT=0.25;hud();if(phase==='menu'){menuT-=1;if(menuT<=0){menuT=4;drawMenu()}}}
  document.body.dataset.phase=phase;
}
requestAnimationFrame(frame);
// na testovanie
window.NAK={spawnItem,throwItem,astar,nearestNode,players,L,SET,command,startGame,get phase(){return phase},items,traps,sim(sec){let t=0;for(let i=0;i<sec*60;i++){t+=1/60;update(1/60,t)}}};
