// NAKAZENÍ – veľká obrazovka: 3D svet, simulácia, boti a sieť.
import * as THREE from './vendor/three.module.min.js';
import {buildLevel,groundAt,MAPS} from './level.js';
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from './vendor/jsm/postprocessing/ShaderPass.js';
import {RoomEnvironment} from './vendor/jsm/environments/RoomEnvironment.js';
import {buildFruit,KINDS} from './fruit.js';

const $=id=>document.getElementById(id);
const COLS=window.NAK_COLS, CHARS=window.NAK_CHARS;
const qs=new URLSearchParams(location.search);
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const mkCode=()=>{const a='ABCDEFGHJKLMNPRSTUVXYZ23456789';let s='';for(let i=0;i<4;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

// ---------------- pravidlá ----------------
const SPEED=8.66, INF_BONUS=1.02, GRAV=26, JUMP=13.2, R=0.6, H=3.3;
const COUNTDOWN=20, SPRINT_T=4, SHIELD_T=5, DJ_T=10, SLOW_TIME=3, FREEZE_TIME=2, ZONE_T=10, ZONE_R=3.4, HIT_R=2.5, HIT_CD=0.55, PUSH_R=2.6, PUSH_CD=1.1, TRAP_TIME=2.5, BLAST_R=3.6, LUNGE_CD=4, PULSE_R=3.8, PULL_R=15, SMOKE_T=6, SMOKE_R=4.5;
const SET={min:Number(store.get('nak-min'))||5,bots:store.get('nak-bots')===null?2:Number(store.get('nak-bots')),diff:store.get('nak-diff')||'mid',map:store.get('nak-map')||'lab'};

// ---------------- scéna ----------------
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
$('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const hemi=new THREE.HemisphereLight('#a9a4ff','#3a2c4a',0.9);scene.add(hemi);
scene.add(new THREE.AmbientLight('#ffffff',0.22));
const sun=new THREE.DirectionalLight('#e4e2ff',2.2);sun.position.set(-70,120,60);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:10,far:300});
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;scene.add(sun);sun.target.position.set(-10,0,-10);scene.add(sun.target);
const camera=new THREE.PerspectiveCamera(50,1,0.5,900);
let world=null,L=null;const faded=new Map();const qFix=qs.has('q')?Math.max(0,Math.min(2,Number(qs.get('q'))||0)):null;let quality=qFix??2;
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
  faded.clear();world=new THREE.Group();scene.add(world);L=buildLevel(world,id);SET.map=L.map;applyTheme();
}
loadMap(SET.map);
// odlesky prostredia (lesklé postavičky a kov), vyhladzovanie hrán aj so žiarou, farebná úprava a vinetácia
{const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;scene.environmentIntensity=0.32;pm.dispose()}
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{samples:2,type:THREE.HalfFloatType}));composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),0.45,0.4,0.9);composer.addPass(bloom);composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,1.14);col=(col-0.5)*1.05+0.5;vec2 d=vUv-0.5;col*=1.0-dot(d,d)*0.6;gl_FragColor=vec4(col,c.a);}'}));
let useBloom=store.get('nak-bloom')!=='0';
function applyQuality(){
  const pr=quality>=2?Math.min(devicePixelRatio,1.25):quality===1?1:0.75;renderer.setPixelRatio(pr);composer.setPixelRatio(pr);
  renderer.shadowMap.enabled=quality>0;scene.traverse(o=>{if(o.material&&!Array.isArray(o.material))o.material.needsUpdate=true});resize();
}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);composer.setSize(w,h);bloom.resolution.set(w/2,h/2);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();if(qFix!==null&&qFix<2)setTimeout(applyQuality,0);

// ---------------- postavičky ----------------
const TOX='#8fe02a';
function tagTex(text,bg,fg){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.fillStyle=bg;x.strokeStyle='#111';x.lineWidth=6;x.beginPath();x.roundRect(4,4,248,56,28);x.fill();x.stroke();
  x.fillStyle=fg;x.font='800 34px system-ui, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const AB=window.NakIcons.AB;
const iconTex={};
let _sh=null;function shadowTex(){if(_sh)return _sh;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(0.6,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return _sh=new THREE.CanvasTexture(c)}
let _dot=null;function dotTex(){if(_dot)return _dot;const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(0.4,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return _dot=new THREE.CanvasTexture(c)}
function icon(kind){
  if(iconTex[kind])return iconTex[kind];
  const c=document.createElement('canvas');c.width=c.height=128;window.NakIcons.draw(c.getContext('2d'),kind,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return iconTex[kind]=t;
}
// svietiaca kocka s ikonou
const cubeM={};
function itemModel(type){
  const m=cubeM[type]||=new THREE.MeshStandardMaterial({map:icon(type),emissiveMap:icon(type),emissive:'#ffffff',emissiveIntensity:0.55,roughness:0.3});
  const g=new THREE.Group();const c=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m);c.castShadow=true;g.add(c);
  const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04,1.04,1.04)),new THREE.LineBasicMaterial({color:AB[type].col}));g.add(e);
  return g;
}
function makeChar(p){
  const col=COLS[p.c][0];
  const G=new THREE.Group();scene.add(G);G.scale.setScalar(1.4);
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:0.22,metalness:0.08,envMapIntensity:2.2,...o});
  // telíčko z ovocia/zeleniny s kostrou (fruit.js); nakazený = hnilá verzia
  const fr=buildFruit(KINDS[p.c%KINDS.length]);G.add(fr.root);
  const {root,spine,head,hip,knee,sh,elb}=fr;
  const shield=new THREE.Mesh(new THREE.SphereGeometry(1.25,24,18),new THREE.MeshBasicMaterial({color:'#36b4ff',transparent:true,opacity:0.22,depthWrite:false,blending:THREE.AdditiveBlending}));shield.position.y=1.1;shield.visible=false;G.add(shield);
  const aura=new THREE.Mesh(new THREE.SphereGeometry(0.95,18,14),new THREE.MeshBasicMaterial({color:TOX,transparent:true,opacity:0.08,depthWrite:false,blending:THREE.AdditiveBlending}));aura.position.y=1.1;aura.visible=false;G.add(aura);
  const ice=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.6,1.3),new THREE.MeshStandardMaterial({color:'#9fe8ff',transparent:true,opacity:0.45,roughness:0.1}));ice.position.y=1.3;ice.visible=false;G.add(ice);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.5,32),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.75,depthWrite:false}));ring.rotation.x=-Math.PI/2;scene.add(ring);
  const blob=new THREE.Mesh(new THREE.CircleGeometry(1.1,24),new THREE.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,opacity:0.7}));blob.rotation.x=-Math.PI/2;scene.add(blob);
  const slowFx=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.08,6,20),new THREE.MeshBasicMaterial({color:'#ff7a1a'}));slowFx.rotation.x=Math.PI/2;slowFx.position.y=2.6;slowFx.visible=false;G.add(slowFx);
  const pjFx=new THREE.Sprite(new THREE.SpriteMaterial({map:icon('sprint'),depthTest:false,fog:false}));pjFx.renderOrder=11;pjFx.visible=false;scene.add(pjFx);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:tagTex(p.name,col,'#111'),depthTest:false,fog:false}));tag.renderOrder=10;
  const item=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,fog:false}));item.renderOrder=11;item.visible=false;
  scene.add(tag);scene.add(item);
  let wasInf=null;
  const trail=[];const trM=new THREE.SpriteMaterial({map:dotTex(),color:TOX,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=0;i<18;i++){const s=new THREE.Sprite(trM.clone());s.visible=false;s.life=0;scene.add(s);trail.push(s)}
  let ti=0,tAcc=0,ph=0,lastYaw=p.yaw,lastSp=0;
  return {G,tag,item,ring,blob,
    sync(t,dt=0.016){
      if(p.inf!==wasInf){wasInf=p.inf;fr.setRotten(p.inf);aura.visible=p.inf;
        tag.material.map.dispose();tag.material.map=tagTex((p.inf?'☣ ':'')+p.name,p.inf?TOX:col,p.inf?'#fff':['#ffd60a','#f2f2f7','#b8ff2e','#6fd6ff','#ffb3a1'].includes(col)?'#111':'#fff');}
      G.position.set(p.x,p.y,p.z);G.rotation.y=p.yaw;
      const gy=groundAt(L,p.x,p.z,p.y+0.3);ring.position.set(p.x,gy+0.05,p.z);blob.position.set(p.x,gy+0.04,p.z);const hgt=Math.max(0,p.y-gy);blob.material.opacity=0.65/(1+hgt*0.25);blob.scale.setScalar(1/(1+hgt*0.08));ring.material.color.set(p.inf?TOX:col);
      const sp=Math.hypot(p.vx,p.vz),air=!p.onGround&&!p.climb,frozen=p.frz>0||p.trap>0,r=Math.min(1.25,sp/SPEED);
      if(!frozen){if(p.climb)ph=p.anim*2.6;else if(!air)ph+=sp*dt/0.62}
      const yawRate=Math.atan2(Math.sin(p.yaw-lastYaw),Math.cos(p.yaw-lastYaw))/Math.max(dt,1e-3);lastYaw=p.yaw;
      const accF=(sp-lastSp)/Math.max(dt,1e-3);lastSp=sp;
      const T={};const S=Math.sin(ph),C=Math.cos(ph);
      if(p.climb){const a=Math.sin(ph),b2=Math.cos(ph);
        T.h0=-0.9-a*0.45;T.h1=-0.9+a*0.45;T.k0=1.4+a*0.3;T.k1=1.4-a*0.3;T.s0=-2.7+a*0.5;T.s1=-2.7-a*0.5;T.e0=-0.5;T.e1=-0.5;T.sz=0.1;T.lean=0.05;T.bob=0;T.tilt=0}
      else if(air){const up=p.vy>0;
        T.h0=-1.0;T.k0=1.3;T.h1=0.45;T.k1=0.5;T.s0=up?-2.6:-1.2;T.s1=up?-2.3:-1.0;T.e0=-0.4;T.e1=-0.4;T.sz=up?0.25:0.9;T.lean=0.12;T.bob=0;T.tilt=0}
      else{
        T.h0=-S*0.85*r;T.h1=S*0.85*r;T.k0=(Math.max(0,C)*1.35+0.12)*r;T.k1=(Math.max(0,-C)*1.35+0.12)*r;
        T.s0=S*0.85*r;T.s1=-S*0.85*r;T.e0=-0.35-0.8*r;T.e1=-0.35-0.8*r;T.sz=0.12;
        T.lean=0.08+0.2*r+Math.max(-0.15,Math.min(0.2,accF*0.012));T.bob=Math.abs(C)*0.07*r+(r<0.05?Math.sin(t*2.2)*0.008:0);T.tilt=Math.max(-0.25,Math.min(0.25,-yawRate*0.03*r))}
      if(p.inf&&!p.climb){T.s0=-1.45+S*0.15*r;T.s1=-1.45-S*0.15*r;T.e0=-0.1;T.e1=-0.1;T.sz=0.05}
      if(p.hitA>0&&p.pushA>0){const k2=p.hitA/0.3;T.s0=T.s1=-1.6+(1-k2)*0.2-k2*0.6;T.e0=T.e1=-0.1-k2*0.9;T.lean+=0.3*(1-k2)}
      else if(p.hitA>0){const k2=p.hitA/0.3;T.s1=-3.0+(1-k2)*2.6;T.e1=-0.2;T.lean+=0.25*(1-k2);T.sz=0.05}
      if(p.ko>0){T.lean=-0.5;T.s0=T.s1=-2.4;T.sz=1}
      const k=frozen?0:Math.min(1,dt*16),L2=(o,ax,v)=>{o.rotation[ax]+=(v-o.rotation[ax])*k};
      L2(hip[0],'x',T.h0);L2(hip[1],'x',T.h1);L2(knee[0],'x',T.k0);L2(knee[1],'x',T.k1);
      L2(sh[0],'x',T.s0);L2(sh[1],'x',T.s1);L2(elb[0],'x',T.e0);L2(elb[1],'x',T.e1);L2(sh[0],'z',-T.sz);L2(sh[1],'z',T.sz);
      L2(spine,'x',T.lean);L2(root,'z',T.tilt);root.position.y+=(T.bob-root.position.y)*k;L2(head,'x',-T.lean*0.6);
      // stlačenie pri dopade, natiahnutie pri skoku
      if(p.land>0){p.land=Math.max(0,p.land-dt*4)}if(p.sqz>0)p.sqz=Math.max(0,p.sqz-dt);
      const sq=p.land>0?1-p.land*0.28:p.sqz>0?1.12:air?1.04:1;root.scale.set(1+(1-sq)*0.6,sq,1+(1-sq)*0.6);
      tAcc+=0.016;const spd=Math.hypot(p.vx,p.vz);
      if(p.inf&&spd>1&&tAcc>0.05){tAcc=0;const s=trail[ti++%trail.length];s.visible=true;s.life=1;s.position.set(p.x+(Math.random()-0.5)*0.8,p.y+0.5+Math.random()*1.6,p.z+(Math.random()-0.5)*0.8)}
      for(const s of trail)if(s.visible){s.life-=0.035;if(s.life<=0){s.visible=false;continue}s.material.opacity=s.life;const k=0.25+0.35*s.life;s.scale.set(k,k,1);s.position.y+=0.01}
      ice.visible=p.frz>0;shield.visible=p.shd>0;shield.material.opacity=0.18+Math.sin(t*6)*0.05;slowFx.visible=p.slow>0||p.trap>0;slowFx.material.color.set(p.trap>0?'#ff2a2a':'#ff7a1a');slowFx.rotation.z=t*4;
      const fk=p.dj>0?'djump':p.spd>0?'sprint':null;pjFx.visible=!!fk;if(fk){if(pjFx.material.map!==icon(fk)){pjFx.material.map=icon(fk);pjFx.material.needsUpdate=true}const s2=Math.max(1.2,camDist/40);pjFx.scale.set(s2,s2,1);pjFx.position.set(p.x-1.6*s2*0.8,p.y+4.9+Math.sin(t*8)*0.1,p.z)}
      tag.position.set(p.x,p.y+5.0,p.z);const s=Math.max(0.85,camDist/46);tag.scale.set(2.6*s,0.65*s,1);
      if(p.item){item.visible=true;if(item.material.map!==icon(p.item)){item.material.map=icon(p.item);item.material.needsUpdate=true}item.position.set(p.x+1.9*s,p.y+5.0,p.z);item.scale.set(0.8*s,0.8*s,1)}else item.visible=false;
    },
    dispose(){for(const s of trail)scene.remove(s);scene.remove(ring);scene.remove(blob);scene.remove(G);scene.remove(tag);scene.remove(item);scene.remove(pjFx)}
  };
}

// ---------------- hráči ----------------
const players=new Map(); // id -> hráč
function newPlayer(id,kind,name,c,ch){
  const p={id,kind,name,c,ch,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,onGround:true,climb:false,anim:0,
    inf:false,slow:0,frz:0,dj:0,djUsed:false,spd:0,shd:0,ko:0,dash:0,lcd:0,trap:0,tox:0,hcd:0,hitA:0,pcd:0,item:null,in:{wx:0,wz:0,mx:0,my:0,jh:false,jc:0,uc:0,hc:0,pc:0},jcSeen:0,ucSeen:0,hcSeen:0,pcSeen:0,jumpBuf:0,
    bot:null,score:0,seen:performance.now(),ready:false};
  players.set(id,p);return p;
}
function freeCol(skip){const used=new Set([...players.values()].filter(q=>q!==skip).map(q=>q.c));for(let i=0;i<COLS.length;i++)if(!used.has(i))return i;return 0}

// ---------------- fyzika ----------------
function nearLadder(p){return L.ladders.find(l=>p.x>l.x0-0.8&&p.x<l.x1+0.8&&p.z>l.z0-0.8&&p.z<l.z1+0.8&&p.y<l.top-0.3&&p.y>=(l.bot||0)-0.3)||null}
function insideLadder(p){for(const l of L.ladders)if(p.x>l.x0-0.15&&p.x<l.x1+0.15&&p.z>l.z0-0.15&&p.z<l.z1+0.15&&p.y<l.top-0.02)return l;return null}
function ladN(l){const cx=(l.x0+l.x1)/2,cz=(l.z0+l.z1)/2,dx=l.bx-cx,dz=l.bz-cz,d=Math.hypot(dx,dz)||1;return {cx,cz,nx:dx/d,nz:dz/d,bot:l.bot||0}}
function ladderAtTop(p){for(const l of L.ladders){if(Math.abs(p.y-l.top)>0.35)continue;if(p.x>l.x0-0.5&&p.x<l.x1+0.5&&p.z>l.z0-0.5&&p.z<l.z1+0.5)return l}return null}
function step(p,dt){
  const stuck=p.frz>0||p.trap>0;
  let wx=stuck?0:p.in.wx,wz=stuck?0:p.in.wz;const m=Math.hypot(wx,wz);if(m>1){wx/=m;wz/=m}
  let sp=SPEED*(p.inf?INF_BONUS:1)*(p.spd>0?1.8:1)*(p.slow>0?0.5:1)*(p.tox>0?0.6:1)*(p.bot&&p.bot.diff==='mid'?0.93:1);
  const press=!stuck&&p.in.jc!==p.jcSeen;if(p.in.jc!==p.jcSeen)p.jcSeen=p.in.jc;
  // ---------- rebrík: chodí sa po ňom joystickom hore aj dole ----------
  if(p.lad&&(stuck||p.ko>0||p.dash>0))p.lad=null;
  if(!p.lad&&!stuck&&p.ko<=0&&p.dash<=0){
    const inL=L.ladders.find(l=>p.x>l.x0-0.8&&p.x<l.x1+0.8&&p.z>l.z0-0.8&&p.z<l.z1+0.8&&p.y<l.top-0.3&&p.y>=(l.bot||0)-0.3);
    if(inL){const q=ladN(inL),c=p.bot?(p.in.jh?1:0):wx*q.nx+wz*q.nz;if(c>0.35){p.lad=inL;p.vy=0;p.ladDir=1}}
    if(!p.lad&&p.onGround){const tl=ladderAtTop(p);if(tl){const q=ladN(tl),c=p.bot?(p.in.down?-1:0):wx*q.nx+wz*q.nz;if(c<-0.35){p.lad=tl;p.y=tl.top-0.15;p.onGround=false;p.ladDir=-1}}}
  }
  if(p.lad){
    const l=p.lad,q=ladN(l);
    let c=p.bot?p.ladDir:wx*q.nx+wz*q.nz;if(Math.abs(c)<0.2)c=0;
    p.vx=p.vz=0;p.vy=c>0?6.5*Math.min(1,c*1.4):c<0?7.5*Math.max(-1,c*1.4):0;
    p.yaw=Math.atan2(q.nx,q.nz);p.climb=true;p.onGround=false;p.djUsed=false;
    p.x+=(q.cx-q.nx*0.1-p.x)*Math.min(1,dt*12);p.z+=(q.cz-q.nz*0.1-p.z)*Math.min(1,dt*12);
    p.y+=p.vy*dt;p.anim+=Math.abs(p.vy)*dt;
    if(press&&!p.bot){p.lad=null;p.climb=false;p.vy=JUMP*0.75;p.vx=-q.nx*6;p.vz=-q.nz*6;p.yaw=Math.atan2(-q.nx,-q.nz);p.coy=0}
    else if(p.y>=l.top-0.05&&c>0){p.y=l.top;p.x=q.cx+q.nx*0.95;p.z=q.cz+q.nz*0.95;p.lad=null;p.climb=false;p.onGround=true;p.vy=0}
    else if(p.y<=q.bot+0.02&&c<=0){p.y=q.bot;p.lad=null;p.climb=false;p.onGround=true;p.vy=0}
    if(p.lad)return tick(p,dt);
  }
  p.climb=false;
  // ---------- pohyb: rýchly rozbeh, ostré zastavenie, menej kontroly vo vzduchu ----------
  const tvx=wx*sp,tvz=wz*sp,acc=p.onGround?(m>0.1?15:22):7;
  if(p.dash>0){p.vx=Math.sin(p.yaw)*22;p.vz=Math.cos(p.yaw)*22}
  else if(p.ko>0){if(p.onGround){p.vx*=1-Math.min(1,dt*3);p.vz*=1-Math.min(1,dt*3)}}
  else{p.vx+=(tvx-p.vx)*Math.min(1,dt*acc);p.vz+=(tvz-p.vz)*Math.min(1,dt*acc)}
  if(m>0.15&&p.dash<=0&&p.ko<=0){const ty=Math.atan2(wx,wz);let d=ty-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*Math.min(1,dt*(p.onGround?16:8))}
  // skok: vyrovnávač stlačenia + „kojot“ čas po zídení z hrany + kratší skok pri krátkom stlačení
  if(press){if(!p.onGround&&p.coy<=0&&p.dj>0&&!p.djUsed){p.vy=JUMP*0.95;p.djUsed=true;p.jumpBuf=0;p.cut=false;p.sqz=0.12}else p.jumpBuf=0.15}
  if(p.jumpBuf>0)p.jumpBuf-=dt;
  if(p.onGround)p.coy=0.12;else p.coy=Math.max(0,(p.coy||0)-dt);
  if(p.jumpBuf>0&&(p.onGround||p.coy>0)&&!stuck){p.vy=JUMP;p.onGround=false;p.jumpBuf=0;p.coy=0;p.cut=false;p.sqz=0.12}
  if(!p.bot&&p.kind!=='bot'&&!p.in.jh&&p.vy>4&&!p.cut&&p.ko<=0){p.vy*=0.6;p.cut=true}
  p.vy-=GRAV*dt;if(p.vy<-30)p.vy=-30;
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
  // schody/rampy sú pevné zboku aj zospodu a ich zábradlie sa nedá prejsť
  if(rampBlock(nx,nz,p.y)&&!rampBlock(p.x,p.z,p.y)){if(!rampBlock(nx,p.z,p.y))nz=p.z;else if(!rampBlock(p.x,nz,p.y))nx=p.x;else{nx=p.x;nz=p.z}}
  for(const r of L.ramps){if(!r.rails)continue;const o=rampLocal(r,p.x,p.z),n=rampLocal(r,nx,nz);if(n.t<0.04||n.t>0.96||o.t<0.04||o.t>0.96)continue;
    const h=r.ay+(r.by-r.ay)*n.t;if(p.y<h-0.6||p.y>h+4.2||h<0.7)continue;const lim=r.w/2-0.35,lim2=r.w/2+0.35;
    if(Math.abs(o.lat)<=lim+0.05&&Math.abs(n.lat)>lim){const d=Math.sign(n.lat)*lim-n.lat;nx+=-r.dz*d;nz+=r.dx*d}
    else if(Math.abs(o.lat)>=lim2-0.05&&Math.abs(n.lat)<lim2){const d=Math.sign(o.lat)*lim2-n.lat;nx+=-r.dz*d;nz+=r.dx*d}}
  nx=Math.max(L.B.x0+0.8,Math.min(L.B.x1-0.8,nx));nz=Math.max(L.B.z0+0.8,Math.min(L.B.z1-0.8,nz));
  // zvisle
  let ny=p.y+p.vy*dt;
  if(p.vy>0){for(const b of L.boxes){if(nx+R*0.7<b.x0||nx-R*0.7>b.x1||nz+R*0.7<b.z0||nz-R*0.7>b.z1)continue;if(b.y0>=p.y+H-0.05&&b.y0<ny+H){ny=b.y0-H;p.vy=0}}}
  const g=groundAt(L,nx,nz,Math.max(p.y,ny)+0.5);
  const was=p.onGround,fall=p.vy;
  if(ny<=g||(p.onGround&&p.vy<=0&&p.y-g<0.7)){ny=g;if(p.vy<0)p.vy=0;p.onGround=true}else p.onGround=false;
  if(!was&&p.onGround&&fall<-9){p.land=Math.min(1,-fall/26);dust(nx,ny,nz,p.land)}
  p.x=nx;p.z=nz;p.y=ny;if(p.onGround)p.djUsed=false;
  tick(p,dt);
}
function rampLocal(r,x,z){const rx=x-r.ax,rz=z-r.az;return {t:(rx*r.dx+rz*r.dz)/r.hl,lat:-rx*r.dz+rz*r.dx}}
function rampBlock(x,z,y){for(const r of L.ramps){const q=rampLocal(r,x,z);if(q.t<0||q.t>1||Math.abs(q.lat)>r.w/2+0.3)continue;const h=r.ay+(r.by-r.ay)*q.t;if(h-y>0.55&&y+H>h-0.35)return true}return false}
function tick(p,dt){
  for(const h of L.hazards){
    if(h.type==='tox'){if(p.y<(h.y||0)+0.4&&p.y>(h.y||0)-0.3&&p.x>h.x0&&p.x<h.x1&&p.z>h.z0&&p.z<h.z1)p.tox=0.35}
    else if(h.type==='boost'){if(p.onGround&&Math.abs(p.y-h.y)<0.6&&Math.hypot(p.x-h.x,p.z-h.z)<h.r&&p.ko<=0){p.vx=h.dx*20;p.vz=h.dz*20;p.ko=0.45;p.yaw=Math.atan2(h.dx,h.dz)}}
    else if(h.type==='hammer'){if(p.y<2.2&&p.ko<=0){const ca=Math.cos(h.ang),sa=Math.sin(h.ang),rx=p.x-h.x,rz=p.z-h.z,along=rx*ca+rz*sa,perp=-rx*sa+rz*ca;
      if(Math.abs(along)<h.len&&Math.abs(along)>0.9&&Math.abs(perp)<0.95){const sg=Math.sign(along)*Math.sign(h.spin);p.vx=-sa*sg*16+ca*Math.sign(along)*4;p.vz=ca*sg*16+sa*Math.sign(along)*4;p.vy=8;p.onGround=false;p.ko=0.6;evt(p,'hit')}}}
  }
  for(const k of ['slow','frz','dj','spd','shd','ko','dash','lcd','trap','tox','hcd','hitA','pcd'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
}

// ---------------- predmety, pasce, strely ----------------
const items=[],traps=[],shots=[],blasts=[];
const itemGeo=new THREE.SphereGeometry(0.55,18,14);
function spawnSpot(filter){
  for(let i=0;i<40;i++){const n=L.nav[Math.floor(Math.random()*L.nav.length)];if(n.y>32||!n.reach||n.tag==='ladder'||n.tag==='ramp'||n.tag==='mast')continue;if(filter&&!filter(n))continue;
    if(items.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<4)||traps.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<4))continue;return n}
  return null;
}
const H_ITEMS=['sprint','shield','djump','ice','bomb'],I_ITEMS=['pulse','smoke','pull','bomb'];
function spawnItem(){
  const ninf=[...players.values()].filter(p=>p.inf).length,nheal=players.size-ninf;
  let pool=[...H_ITEMS,'sprint','shield','djump','ice'];if(ninf>0&&nheal>0)pool.push(...I_ITEMS,...I_ITEMS);
  const type=pool[Math.floor(Math.random()*pool.length)];const n=spawnSpot();if(!n)return;
  const col=AB[type].col;
  const g=new THREE.Group();g.position.set(n.x,n.y+1.1,n.z);scene.add(g);
  const s=itemModel(type);s.scale.setScalar(1.15);g.add(s);
  const halo=new THREE.Mesh(new THREE.RingGeometry(0.75,1.0,24),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.75,side:THREE.DoubleSide,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=-1.0;g.add(halo);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:col,transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.set(2.6,2.6,1);glow.material.opacity=0.3;g.add(glow);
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
function canTake(p,t){const tm=AB[t].team;return tm==='a'||(tm==='i')===p.inf}
function removeObj(arr,o){scene.remove(o.g);arr.splice(arr.indexOf(o),1)}
const fxs=[]; // krátke efekty (vlny, dym)
function ringFx(x,y,z,col,r,life=0.5){const m=new THREE.Mesh(new THREE.RingGeometry(0.8,1,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.8,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(x,y+0.3,z);scene.add(m);fxs.push({m,t:0,life,r,kind:'ring'})}
const dustM=new THREE.SpriteMaterial({color:'#c9cbd6',transparent:true,opacity:0.5,depthWrite:false});
function dust(x,y,z,k=0.5){if(!dustM.map)dustM.map=dotTex();for(let i=0;i<Math.round(3+k*6);i++){const s=new THREE.Sprite(dustM.clone());const a=Math.random()*7;s.position.set(x+Math.cos(a)*0.3,y+0.2,z+Math.sin(a)*0.3);s.scale.setScalar(0.4);scene.add(s);fxs.push({m:s,t:0,life:0.45+Math.random()*0.25,kind:'dust',vx:Math.cos(a)*(1.5+k*3),vz:Math.sin(a)*(1.5+k*3),k:0.6+k})}}
const smokes=[];
function smokeAt(x,y,z){
  const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
  const mt=new THREE.SpriteMaterial({map:dotTex(),color:'#4a2a33',transparent:true,opacity:0.85,depthWrite:false});
  for(let i=0;i<26;i++){const s=new THREE.Sprite(mt);const a=Math.random()*7,r=Math.random()*SMOKE_R;s.position.set(Math.cos(a)*r,0.6+Math.random()*3.2,Math.sin(a)*r);const k=3+Math.random()*3;s.scale.set(k,k,1);g.add(s)}
  smokes.push({x,y,z,g,t:0,mt});
}
// najbližší súper (prednosť pred hráčom) pre hody a schopnosti
function foe(p,maxD,need){let best=null,bs=1e9;for(const q of players.values()){if(q===p||q.inf===p.inf||(need&&!need(q)))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)+Math.abs(q.y-p.y)*0.8;if(d>maxD)continue;const front=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/(Math.hypot(dx,dz)||1);const sc=d-front*3;if(sc<bs){bs=sc;best=q}}return best}
function lunge(p){if(p.lcd>0||p.frz>0||p.trap>0)return;const q=foe(p,9);if(q)p.yaw=Math.atan2(q.x-p.x,q.z-p.z);p.dash=0.28;p.lcd=LUNGE_CD;ringFx(p.x,p.y,p.z,AB.lunge.col,2,0.3);evt(p,'lunge')}
function useBtn(p){
  const it=p.item;
  if(!it){if(p.inf)lunge(p);return}
  p.item=null;evt(p,'use');const nm=AB[it].name;
  if(it==='sprint'){p.spd=SPRINT_T;feed(p.name+': '+nm,AB[it].col)}
  else if(it==='shield'){p.shd=SHIELD_T;feed(p.name+': '+nm,AB[it].col)}
  else if(it==='djump'){p.dj=DJ_T;p.djUsed=false;feed(p.name+': '+nm,AB[it].col)}
  else if(it==='ice'||it==='bomb'){const q=foe(p,18,q=>it!=='ice'||q.frz<=0);throwItem(p,it,q?{x:q.x+q.vx*0.35,y:q.y,z:q.z+q.vz*0.35}:null)}
  else if(it==='pulse'){ringFx(p.x,p.y,p.z,AB.pulse.col,PULSE_R,0.6);feed(p.name+': '+nm,AB[it].col);
    for(const q of players.values())if(!q.inf&&Math.hypot(q.x-p.x,q.z-p.z)<PULSE_R&&Math.abs(q.y-p.y)<2.5)infect(p,q)}
  else if(it==='smoke'){smokeAt(p.x,p.y,p.z);feed(p.name+': '+nm,AB[it].col)}
  else if(it==='pull'){const q=foe(p,PULL_R);feed(p.name+': '+nm,AB[it].col);
    if(q){const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)||1,v=Math.min(17,d*1.6+4);q.vx=dx/d*v;q.vz=dz/d*v;q.vy=Math.max(5,(p.y-q.y)*1.2+6);q.onGround=false;q.ko=0.5;evt(q,'hit');
      const ln=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,1,6),new THREE.MeshBasicMaterial({color:AB.pull.col,transparent:true,blending:THREE.AdditiveBlending}));ln.position.set((p.x+q.x)/2,(p.y+q.y)/2+1.4,(p.z+q.z)/2);ln.scale.y=d;ln.lookAt(p.x,p.y+1.4,p.z);ln.rotateX(Math.PI/2);scene.add(ln);fxs.push({m:ln,t:0,life:0.35,kind:'line'})}}
}
function infect(a,q){if(q.inf||q.shd>0)return false;q.inf=true;q.item=null;evt(q,'inf');feed(a&&a!==q?a.name+' nakazil hráča '+q.name+'!':q.name+' zhnil v ohni!',TOX);return true}
function throwItem(p,type,target){
  let vx,vy,vz;
  if(target){const T=0.75,dx=target.x-p.x,dz=target.z-p.z,dy=(target.y+1)-(p.y+2.4);vx=dx/T;vz=dz/T;vy=(dy+0.5*GRAV*T*T)/T;const h=Math.hypot(vx,vz);if(h>28){vx*=28/h;vz*=28/h}p.yaw=Math.atan2(dx,dz)}
  else{const air=p.onGround?0:1,v=9+air*3;vx=Math.sin(p.yaw)*v;vz=Math.cos(p.yaw)*v;vy=5+Math.max(0,p.vy)*0.5}
  const g=itemModel(type);g.scale.setScalar(0.6);g.position.set(p.x,p.y+2.4,p.z);scene.add(g);
  shots.push({type,owner:p,inf:p.inf,x:p.x,y:p.y+2.4,z:p.z,vx:vx+p.vx*0.2,vy,vz:vz+p.vz*0.2,g,t:0});
}
function explode(s){
  const col=AB[s.type].col;
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.6,depthWrite:false}));m.position.set(s.x,s.y,s.z);scene.add(m);blasts.push({m,t:0});
  for(const p of players.values()){
    if(p.inf===s.inf)continue;
    if(Math.hypot(p.x-s.x,(p.y+1.2)-s.y,p.z-s.z)>BLAST_R+0.6)continue;
    if(s.type==='bomb'&&!s.inf){p.slow=SLOW_TIME;evt(p,'slow')}
    if(s.type==='ice'&&p.inf){p.frz=FREEZE_TIME;p.slow=Math.max(p.slow,ZONE_T);p.vx=p.vz=0;evt(p,'frz')}
  }
  // hnilá bomba nakazených horí 10 s; ľad zdravých ostane 10 s a spomaľuje nakazených
  if(s.type==='ice'||(s.type==='bomb'&&s.inf))zoneAt(s.type==='ice'?'ice':'fire',s.x,groundAt(L,s.x,s.z,s.y+0.5),s.z,s.owner);
}
const zones=[];
function zoneAt(type,x,y,z,owner){
  const g=new THREE.Group();g.position.set(x,y+0.06,z);scene.add(g);
  const fire=type==='fire',col=fire?'#ff7a1a':'#8fe6ff';
  const disc=new THREE.Mesh(new THREE.CircleGeometry(ZONE_R,40),new THREE.MeshBasicMaterial({color:fire?'#6a2a06':'#bff4ff',transparent:true,opacity:fire?0.75:0.55,depthWrite:false}));disc.rotation.x=-Math.PI/2;g.add(disc);
  const edge=new THREE.Mesh(new THREE.RingGeometry(ZONE_R-0.25,ZONE_R,48),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));edge.rotation.x=-Math.PI/2;edge.position.y=0.02;g.add(edge);
  const parts=[];
  if(fire){const fm=new THREE.SpriteMaterial({map:dotTex(),color:'#ff8a1a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    for(let i=0;i<22;i++){const s=new THREE.Sprite(fm.clone());const a=Math.random()*7,r=Math.sqrt(Math.random())*(ZONE_R-0.4);s.userData={x:Math.cos(a)*r,z:Math.sin(a)*r,ph:Math.random()*7,sp:1.2+Math.random()};s.material.color.set(i%3?'#ff6a10':'#9be22a');g.add(s);parts.push(s)}}
  else{const im=new THREE.MeshStandardMaterial({color:'#c8f4ff',roughness:0.05,transparent:true,opacity:0.8,emissive:'#3ab8ff',emissiveIntensity:0.4});
    for(let i=0;i<12;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(0.22+Math.random()*0.2,0.8+Math.random()*1.1,5),im);const a=Math.random()*7,r=Math.sqrt(Math.random())*(ZONE_R-0.5);c.position.set(Math.cos(a)*r,0.4,Math.sin(a)*r);c.rotation.set((Math.random()-0.5)*0.6,0,(Math.random()-0.5)*0.6);g.add(c)}}
  zones.push({type,x,y,z,g,disc,edge,parts,t:0,owner});
  feed(fire?'Hnilý oheň horí 10 sekúnd!':'Ľadová plocha spomaľuje nakazených',col);
}
// sotenie: ktokoľvek strčí najbližšieho hráča pred sebou o kúsok (len na zlosť, nikoho nenakazí)
function push(p){
  if(p.pcd>0||p.frz>0||p.trap>0||p.lad)return false;
  p.pcd=PUSH_CD;p.hitA=0.3;p.pushA=0.3;evt(p,'swing');
  let best=null,bd=1e9;
  for(const q of players.values()){if(q===p)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>PUSH_R||Math.abs(q.y-p.y)>2.2)continue;
    const front=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/(d||1);if(d>1.3&&front<0.2)continue;if(d<bd){bd=d;best=q}}
  if(!best)return false;
  const dx=best.x-p.x,dz=best.z-p.z,d=Math.hypot(dx,dz)||1,k=best.shd>0?5:9;
  best.vx=dx/d*k;best.vz=dz/d*k;best.vy=4.5;best.onGround=false;best.ko=0.3;best.lad=null;evt(best,'hit');dust(best.x,best.y,best.z,0.4);return true;
}
// úder nakazeného: nakazí len zdravého, ktorého trafí pred sebou
function hit(p){
  if(!p.inf||p.hcd>0||p.frz>0||p.trap>0||p.lad)return false;
  p.hcd=HIT_CD;p.hitA=0.3;p.pushA=0;evt(p,'swing');
  let best=null,bd=1e9;
  for(const q of players.values()){if(q.inf||q===p)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>HIT_R||Math.abs(q.y-p.y)>2.2)continue;
    const front=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/(d||1);if(d>1.3&&front<0.25)continue;if(d<bd){bd=d;best=q}}
  if(!best)return false;
  const dx=best.x-p.x,dz=best.z-p.z,d=Math.hypot(dx,dz)||1;
  if(best.shd>0){best.vx=dx/d*10;best.vz=dz/d*10;best.vy=5;best.onGround=false;best.ko=0.3;evt(best,'hit');return true}
  infect(p,best);best.vx=dx/d*9;best.vz=dz/d*9;best.vy=6;best.onGround=false;best.ko=0.35;ringFx(best.x,best.y+0.6,best.z,TOX,1.6,0.35);return true;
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
  // schopnosti
  const pr=hard?0.9:0.4,it=p.item,near=q=>q?dist(q):99;
  const th=infs.length?Math.min(...infs.map(dist)):99,tg=heal.length?heal.reduce((a,c)=>dist(c)<dist(a)?c:a):null;
  if(it&&Math.random()<pr){
    if(!p.inf&&(it==='sprint'||it==='shield')&&th<(it==='shield'?4:9))useBtn(p);
    else if(it==='djump'&&th<14)useBtn(p);
    else if((it==='ice'||it==='bomb')&&!p.inf&&th<14&&th>2)useBtn(p);
    else if(it==='bomb'&&p.inf&&near(tg)<15&&near(tg)>3)useBtn(p);
    else if(it==='pulse'&&near(tg)<PULSE_R-0.6)useBtn(p);
    else if(it==='pull'&&near(tg)>5&&near(tg)<PULL_R-2)useBtn(p);
    else if(it==='smoke'&&near(tg)<7)useBtn(p);
  }
  if(p.inf&&!it&&p.lcd<=0&&tg&&Math.abs(tg.y-p.y)<1&&near(tg)>2.5&&near(tg)<7&&Math.random()<(hard?0.8:0.3)){p.yaw=Math.atan2(tg.x-p.x,tg.z-p.z);lunge(p)}
  let goal=null,chase=null;
  if(p.inf){
    const want=p.item?[]:items.filter(o=>canTake(p,o.type)&&Math.hypot(o.x-p.x,o.z-p.z)<(hard?14:8)&&Math.abs(o.y-p.y)<3);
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
    const want=p.item?[]:items.filter(o=>canTake(p,o.type)&&Math.hypot(o.x-p.x,o.z-p.z)<12&&Math.abs(o.y-p.y)<3);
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
  if(p.lad){p.in.wx=p.in.wz=0;return}

  // nakazený: keď je zdravý na dosah pred ním, udrie (stredný bot s oneskorením)
  if(p.inf&&p.hcd<=0){let nearH=false;for(const q of players.values()){if(q.inf)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<HIT_R-0.2&&Math.abs(q.y-p.y)<2){nearH=true;if(d>0.3)p.yaw=Math.atan2(dx,dz);break}}
    if(nearH){b.hw=(b.hw??(hard?0.05:0.18+Math.random()*0.25))-dt;if(b.hw<=0){b.hw=null;hit(p)}}else b.hw=null}
  // zdravý bot občas sotí nakazeného, ktorý je tesne pri ňom
  if(!p.inf&&p.pcd<=0){for(const q of players.values()){if(!q.inf)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<2.0&&Math.abs(q.y-p.y)<1.5&&Math.random()<(hard?0.12:0.04)){p.yaw=Math.atan2(dx,dz);push(p);break}}}
  // nakazený blízko cieľa: priamo za ním
  if(p.inf&&b.chase&&!b.chase.inf&&Math.hypot(b.chase.x-p.x,b.chase.z-p.z)<4&&Math.abs(b.chase.y-p.y)<1.5){
    const dx=b.chase.x-p.x,dz=b.chase.z-p.z,d=Math.hypot(dx,dz)||1;p.in.wx=dx/d;p.in.wz=dz/d;smoothIn(p,tw,tz,dt);return}
  const path=b.path;if(!path||!path.length){p.in.wx=p.in.wz=0;return}
  let n=L.nav[path[Math.min(b.pi,path.length-1)]];
  let dx=n.x-p.x,dz=n.z-p.z,d=Math.hypot(dx,dz);
  if(d<1.1&&Math.abs(n.y-p.y)<1.4&&b.pi<path.length-1){b.pi++;b.prog=1e9;n=L.nav[path[b.pi]];dx=n.x-p.x;dz=n.z-p.z;d=Math.hypot(dx,dz)}
  if(n.tag==='ladder'&&Math.hypot(n.x-p.x,n.z-p.z)<2.2&&(b.desc||(p.onGround&&p.y>n.y+1.5))){b.desc=p.y>n.y+0.3;p.in.down=b.desc;if(d>0.3){p.in.wx=dx/d*0.6;p.in.wz=dz/d*0.6}else p.in.wx=p.in.wz=0;return}
  b.desc=false;
  if(n.tag==='ladtop'&&nearLadder(p)){p.in.jh=true;p.in.wx=dx*0.3;p.in.wz=dz*0.3;return}
  if(n.tag==='ladder'&&d<1.4&&nearLadder(p)&&b.pi<path.length-1&&L.nav[path[b.pi+1]].tag==='ladtop'){b.pi++;p.in.jh=true;return}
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
function big(text,sub,ms){const b=$('big');b.innerHTML='';const h=document.createElement('b');h.textContent=text;b.append(h);if(sub){const s=document.createElement('small');s.textContent=sub;b.append(s)}b.classList.add('on');clearTimeout(big.t);if(ms)big.t=setTimeout(()=>b.classList.remove('on'),ms)}

function rebuildBots(){
  for(const [id,p] of players)if(p.kind==='bot'){p.view&&p.view.dispose();players.delete(id)}
  for(let i=0;i<SET.bots;i++){const p=newPlayer('bot'+i,'bot',BOT_NAMES[i],0,i%3);p.c=freeCol(p);p.bot={diff:SET.diff,timer:Math.random()*0.5,goal:null,goalT:0,path:null,pi:0,prog:1e9,stuckT:0}}
}
function startGame(){
  const list=[...players.values()];
  if(list.length<2){big('Treba aspoň 2 hráčov','Pridaj botov alebo sa pripoj mobilom',2200);return}
  let i=0;for(const p of list){const s=L.spawns[i++%L.spawns.length];Object.assign(p,{x:s.x+(Math.random()-0.5),y:0,z:s.z,vx:0,vy:0,vz:0,inf:false,slow:0,frz:0,dj:0,djUsed:false,spd:0,shd:0,ko:0,dash:0,lcd:0,trap:0,tox:0,hcd:0,hitA:0,pcd:0,item:null,yaw:Math.PI,lad:null});if(p.bot)Object.assign(p.bot,{goal:null,path:null,timer:0})}
  for(const o of [...items])removeObj(items,o);for(const o of [...traps])removeObj(traps,o);for(const s of shots)scene.remove(s.g);shots.length=0;for(const sm of smokes)scene.remove(sm.g);smokes.length=0;for(const z of zones)scene.remove(z.g);zones.length=0;
  phase='count';phaseT=COUNTDOWN;timeLeft=SET.min*60;winner=null;nextItem=4;nextTrap=12+Math.random()*10;
  $('menu').className='';big('UTEKAJ!','O 20 sekúnd sa niekto nakazí',2500);feed('Hra začala','#ffc21a');
}
let nextItem=0,nextTrap=0;
function update(dt,t){
  for(const p of players.values()){if(p.bot&&phase!=='menu'&&phase!=='end')botDrive(p,dt);else if(p.bot)p.in={wx:0,wz:0,jh:false,jc:p.in.jc,uc:p.in.uc,hc:p.in.hc,pc:p.in.pc};if(phase!=='menu')step(p,dt)}
  if(phase==='count'){phaseT-=dt;if(phaseT<=0){phase='play';const list=[...players.values()];const z=list[Math.floor(Math.random()*list.length)];z.inf=true;evt(z,'inf');big(z.name+' je NAKAZENÝ!','Utekajte pred ním',2600);feed(z.name+' je prvý nakazený',TOX)}}
  if(phase==='play'||phase==='count'){
    if(phase==='play'){timeLeft-=dt;
      const heal=[...players.values()].filter(p=>!p.inf);
      if(!heal.length){endGame('inf')}else if(timeLeft<=0){endGame('heal',heal)}
    }
    nextItem-=dt;if(nextItem<=0){nextItem=6+Math.random()*4;if(items.length<5)spawnItem()}
    if(phase==='play'){nextTrap-=dt;if(nextTrap<=0){nextTrap=16+Math.random()*14;if(traps.length<3)spawnTrap()}}
    for(const p of players.values()){
      if(!p.item)for(const o of items){if(Math.hypot(o.x-p.x,o.z-p.z)<1.8&&Math.abs(o.y-p.y)<2.4&&canTake(p,o.type)){p.item=o.type;evt(p,'item');removeObj(items,o);break}}
      if(p.in.uc!==p.ucSeen){p.ucSeen=p.in.uc;if(p.frz<=0&&p.trap<=0)useBtn(p)}
      if(p.in.hc!==p.hcSeen){p.hcSeen=p.in.hc;hit(p)}
      if(p.in.pc!==p.pcSeen){p.pcSeen=p.in.pc;push(p)}
      for(const o of [...traps]){if(o.t<1)continue;if(Math.hypot(o.x-p.x,o.z-p.z)<1.2&&Math.abs(o.y-p.y)<0.8){p.trap=TRAP_TIME;p.vx=p.vz=0;evt(p,'trap');feed(p.name+' šliapol do pasce!','#ff5a5a');removeObj(traps,o)}}
    }
  }
  for(const o of items){o.t+=dt;o.g.children[0].position.y=Math.sin(t*3+o.x)*0.2;o.g.children[0].rotation.y+=dt*1.2}
  for(const h of L.hazards)if(h.type==='hammer'){h.ang+=h.spin*dt;h.obj.rotation.y=-h.ang}
  for(const f of [...fxs]){f.t+=dt;const k=f.t/f.life;if(f.kind==='ring')f.m.scale.setScalar(0.3+k*f.r);if(f.kind==='dust'){f.m.position.x+=f.vx*dt;f.m.position.z+=f.vz*dt;f.m.position.y+=dt*0.8;f.vx*=0.9;f.vz*=0.9;f.m.scale.setScalar(0.4+k*f.k*1.6)}f.m.material.opacity=(f.kind==='dust'?0.45:0.8)*(1-k);if(k>=1){scene.remove(f.m);fxs.splice(fxs.indexOf(f),1)}}
  for(const sm of [...smokes]){sm.t+=dt;sm.g.rotation.y+=dt*0.3;sm.mt.opacity=0.85*Math.min(1,sm.t*3,(SMOKE_T-sm.t)/1.2);
    for(const p of players.values())if(!p.inf&&Math.hypot(p.x-sm.x,p.z-sm.z)<SMOKE_R&&Math.abs(p.y-sm.y)<3)p.slow=Math.max(p.slow,0.3);
    if(sm.t>=SMOKE_T){scene.remove(sm.g);smokes.splice(smokes.indexOf(sm),1)}}
  for(const z of [...zones]){z.t+=dt;const fade=Math.min(1,(ZONE_T-z.t)/0.8,z.t*4);z.edge.material.opacity=0.9*fade;z.disc.material.opacity=(z.type==='fire'?0.75:0.55)*fade;z.g.scale.setScalar(Math.min(1,0.3+z.t*4));
    for(const s of z.parts){const u=s.userData,k=((t*u.sp+u.ph)%1);s.position.set(u.x,0.2+k*2.2,u.z);const sc=(1-k)*1.4+0.3;s.scale.set(sc,sc,1);s.material.opacity=(1-k)*0.9*fade}
    if(phase==='play'||phase==='count')for(const p of players.values()){if(Math.hypot(p.x-z.x,p.z-z.z)>ZONE_R||Math.abs(p.y-z.y)>1.5)continue;
      if(z.type==='fire'&&!p.inf&&phase==='play')infect(z.owner&&z.owner.inf?z.owner:null,p);
      if(z.type==='ice'&&p.inf)p.slow=Math.max(p.slow,0.4)}
    if(z.t>=ZONE_T){scene.remove(z.g);zones.splice(zones.indexOf(z),1)}}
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
const camTarget=new THREE.Vector3(-10,6,-10);let camDist=60,fitD=60,fitFor='';
// najmenšia vzdialenosť, pri ktorej sa celé ihrisko zmestí do obrazu
function fitDist(){
  const B=L.B,c=new THREE.Vector3((B.x0+B.x1)/2,3,(B.z0+B.z1)/2),pts=[];
  for(const x of [B.x0,B.x1])for(const z of [B.z0,B.z1])for(const y of [0,6])pts.push(new THREE.Vector3(x,y,z));
  let lo=10,hi=400;const v=new THREE.Vector3();
  for(let i=0;i<30;i++){const d=(lo+hi)/2;camera.position.copy(c).addScaledVector(CAM_DIR,d);camera.lookAt(c);camera.updateMatrixWorld();
    const ok=pts.every(p=>{v.copy(p).project(camera);return Math.abs(v.x)<0.97&&Math.abs(v.y)<0.93});if(ok)hi=d;else lo=d}
  return hi*(L.camK||0.88);
}
const CAM_DIR=new THREE.Vector3(-0.22,0.9,0.78).normalize();
// kamera sa približuje, keď sú panáci blízko seba, a oddiali, keď sa rozbehnú (max. celá mapa)
const _v=new THREE.Vector3(),_c=new THREE.Vector3();
function playersDist(list,c){
  let lo=CAM_MIN,hi=fitD*1.05;
  for(let i=0;i<18;i++){const d=(lo+hi)/2;camera.position.copy(c).addScaledVector(CAM_DIR,d);camera.lookAt(c);camera.updateMatrixWorld();
    let ok=true;for(const p of list){for(const yy of [0,4.6]){_v.set(p.x,p.y+yy,p.z).project(camera);if(Math.abs(_v.x)>0.72||Math.abs(_v.y)>0.66){ok=false;break}}if(!ok)break}
    if(ok)hi=d;else lo=d}
  return hi;
}
const CAM_MIN=24;
function updateCamera(dt){
  const co=window.NAK&&window.NAK.camOverride;if(co){camera.position.set(...co.pos);camera.lookAt(...co.target);return}
  const mx=(L.B.x0+L.B.x1)/2,mz=(L.B.z0+L.B.z1)/2;
  if(fitFor!==L.map+camera.aspect){fitFor=L.map+camera.aspect;fitD=fitDist();camDist=fitD;camTarget.set(mx,3,mz)}
  const list=[...players.values()].filter(p=>p.view);
  let want=fitD,tx=mx,ty=3,tz=mz;
  if((phase==='play'||phase==='count'||phase==='end')&&list.length){
    let x0=1e9,x1=-1e9,y0=1e9,z0=1e9,z1=-1e9;for(const p of list){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);y0=Math.min(y0,p.y)}
    tx=(x0+x1)/2;tz=(z0+z1)/2+1.5;ty=Math.max(1.5,y0+1.5);
    _c.set(tx,ty,tz);want=Math.min(fitD,playersDist(list,_c));
    // pri veľkom oddialení sa stred vracia k stredu mapy, aby okraje nevybiehali
    const f=Math.max(0,Math.min(1,(want-CAM_MIN)/(fitD-CAM_MIN)));tx+=(mx-tx)*f*f;tz+=(mz-tz)*f*f;ty+=(3-ty)*f*f;
  }
  const kz=1-Math.exp(-dt*(want>camDist?2.6:1.4)),kt=1-Math.exp(-dt*3);
  camDist+=(want-camDist)*kz;
  camTarget.x+=(tx-camTarget.x)*kt;camTarget.y+=(ty-camTarget.y)*kt;camTarget.z+=(tz-camTarget.z)*kt;
  const f2=Math.max(0,Math.min(1,(camDist-CAM_MIN)/Math.max(1,fitD-CAM_MIN)));_v.copy(CAM_NEAR).lerp(CAM_DIR,f2).normalize();
  camera.position.copy(camTarget).addScaledVector(_v,camDist);camera.lookAt(camTarget);
}
const CAM_NEAR=new THREE.Vector3(-0.2,0.62,0.86).normalize();
// čo stojí medzi kamerou a panákom, sa spriehľadní
const ray=new THREE.Raycaster();let occT=0;
function occlusion(dt){
  occT-=dt;const hit=new Set();
  if(phase!=='menu'&&!window.NAK.camOverride){
    if(occT<=0){occT=0.15;occlusion.hit=hit;
      for(const p of players.values()){_c.set(p.x,p.y+1.8,p.z);const dir=_c.sub(camera.position);const d=dir.length();dir.multiplyScalar(1/d);ray.set(camera.position,dir);ray.far=d-1.2;
        for(const h of ray.intersectObject(world,true))if(h.object.isMesh&&!h.object.userData.merged&&!Array.isArray(h.object.material))hit.add(h.object)}}
    else for(const o of occlusion.hit||[])hit.add(o);
  }
  for(const o of hit)if(!faded.has(o)){const om=o.material,m=om.clone();m.transparent=true;m.depthWrite=false;const base=om.transparent?om.opacity:1;faded.set(o,{om,m,a:base,base});o.material=m}
  for(const [o,f] of faded){const tg=hit.has(o)?Math.min(f.base,0.2):f.base;f.a+=(tg-f.a)*Math.min(1,dt*9);f.m.opacity=f.a;
    if(!hit.has(o)&&Math.abs(f.a-f.base)<0.02){o.material=f.om;f.m.dispose();faded.delete(o)}}
}
// pohyb z ovládača je vzhľadom na kameru (hore = od kamery)
function camAxes(){const f=new THREE.Vector3(-CAM_DIR.x,0,-CAM_DIR.z).normalize();return {fx:f.x,fz:f.z,rx:-f.z,rz:f.x}}

// ---------------- vstupy: mobily ----------------
let code=clean(qs.get('room'))||clean(store.get('hry-code'))||mkCode();store.set('hry-code',code);
const HS=Math.random().toString(36).slice(2,8);let stN=0,lead=null,go=null;
const padSeq=new Map();
function onPad(d){
  if(typeof d.pid!=='string'||d.pid.length>40)return;
  // rovnaké ID z inej karty/zariadenia: kým aktuálne posiela, cudzie správy ignorujeme (inak by sa jeho počítadlá
  // tlačidiel striedali s naším a postavička by sama skákala či použila schopnosť)
  const now=performance.now(),last=padSeq.get(d.pid);
  if(last&&last.s===d.s&&d.n<=last.n)return;
  if(last&&last.s!==d.s&&now-last.t<2500)return;
  const fresh=!last||last.s!==d.s;padSeq.set(d.pid,{s:d.s,n:Number(d.n)||0,t:now});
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
  p.in.jh=!!d.jh;if(Number.isInteger(d.jc))p.in.jc=d.jc;if(Number.isInteger(d.uc))p.in.uc=d.uc;if(Number.isInteger(d.hc))p.in.hc=d.hc;if(Number.isInteger(d.pc))p.in.pc=d.pc;
  if(fresh){p.jcSeen=p.in.jc;p.ucSeen=p.in.uc;p.hcSeen=p.in.hc;p.pcSeen=p.in.pc}
  if(typeof d.cmd==='string'&&Number.isInteger(d.cn)&&d.cn!==p.cn){p.cn=d.cn;if(d.pid===lead)command(d.cmd)}
}
const net=window.NakNet.host(code,onPad,st=>{$('net').textContent=(st.p2p||st.mqtt?'Pripojenie OK':'Pripájam…')+' · priame '+(st.p2p?'✓':'✗')+' · servery '+st.mqtt+'/2'});
function sendState(){
  const pl={};for(const p of players.values())if(p.kind==='pad')pl[p.id]={c:p.c,ch:p.ch,nm:p.name,inf:p.inf,it:p.item,lc:+p.lcd.toFixed(1),hd:+p.hcd.toFixed(1),pd:+p.pcd.toFixed(1),dj:+p.dj.toFixed(1),sh:+p.shd.toFixed(1),sp:+p.spd.toFixed(1),sl:+p.slow.toFixed(1),fz:+p.frz.toFixed(1),tr:+p.trap.toFixed(1)};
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
function toMenu(){phase='menu';$('big').classList.remove('on');for(const p of players.values()){p.inf=false;p.item=null}drawMenu();$('menu').className='on'}
function toLobby(){go='../?r='+code+'&auto=1';big('Späť do lobby…','',0);sendState();const iv=setInterval(sendState,200);setTimeout(()=>{clearInterval(iv);location.href='../?room='+code},1300)}

// ---------------- klávesnica (hráč na počítači) ----------------
const keys=new Set();
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(['w','a','s','d',' ','e','f','q'].includes(k)){e.preventDefault();keys.add(k);
    if(!keyboard&&(phase==='menu'||phase==='end')){keyboard=newPlayer('kb','kb','Počítač',freeCol(),0);drawMenu()}
    if(keyboard&&k===' '&&!e.repeat)keyboard.in.jc++;if(keyboard&&k==='e'&&!e.repeat)keyboard.in.uc++;if(keyboard&&k==='f'&&!e.repeat)keyboard.in.hc++;if(keyboard&&k==='q'&&!e.repeat)keyboard.in.pc++;return}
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
  for(const p of players.values()){const li=document.createElement('li'),i=document.createElement('i');i.style.background=i.style.color=COLS[p.c][0];
    const sm=document.createElement('small');sm.textContent=p.kind==='bot'?(SET.diff==='hard'?'bot · náročný':'bot · stredný'):p.kind==='kb'?'klávesnica':'';
    li.append(i,document.createTextNode(p.name),sm);if(p.id===lead){const c=document.createElement('em');c.textContent='♛';li.append(c)}ul.append(li)}
  if(!players.size)ul.innerHTML='<li class="none">Naskenuj QR kód mobilom alebo pridaj botov</li>';
  $('mCnt').textContent=[...players.values()].filter(p=>p.kind!=='bot').length+'/6';
}
function hud(){
  const m=Math.max(0,Math.floor(timeLeft/60)),s=Math.max(0,Math.floor(timeLeft%60));
  $('tm').textContent=phase==='count'?'00:'+String(Math.ceil(phaseT)).padStart(2,'0'):String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
  $('tml').textContent=phase==='count'?'NÁKAZA O':'DO KONCA';
  const list=[...players.values()],nI=list.filter(p=>p.inf).length;
  $('nInf').textContent=nI+' / '+list.length;$('nHeal').textContent=(list.length-nI)+' / '+list.length;
}

// ---------------- QR pre priame pripojenie ----------------
function showJoin(){
  const url=location.origin+location.pathname+'?r='+code;
  $('code').textContent=code;$('codeH').textContent='#'+code;$('code2').textContent='#'+code;$('lnk').textContent=url.replace(/^https?:\/\//,'');
  try{$('qr').innerHTML='';new QRCode($('qr'),{text:url,width:196,height:196,colorDark:'#000',colorLight:'#fff',correctLevel:QRCode.CorrectLevel.L})}catch(e){}
}

// ---------------- hlavná slučka ----------------
rebuildBots();drawMenu();showJoin();$('menu').className='on';
let fpsN=0,fpsT=0,qT=performance.now()+4000,prevT=0,last=performance.now(),acc=0,sendT=0,hudT=0,menuT=0;const t0=last;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(0.1,(now-last)/1000);last=now;const t=(now-t0)/1000;
  // vstupy hráčov (mobil/klávesnica) prepočítame na smer vo svete podľa kamery
  const ax=camAxes();
  if(keyboard){const kx=(keys.has('d')?1:0)-(keys.has('a')?1:0),ky=(keys.has('w')?1:0)-(keys.has('s')?1:0);keyboard.in.mx=kx;keyboard.in.my=ky;keyboard.in.jh=keys.has(' ')}
  for(const p of players.values())if(p.kind!=='bot'){p.in.wx=ax.rx*p.in.mx+ax.fx*p.in.my;p.in.wz=ax.rz*p.in.mx+ax.fz*p.in.my}
  // odpojené mobily
  for(const [id,p] of players)if(p.kind==='pad'&&now-p.seen>8000){p.view&&p.view.dispose();players.delete(id);if(lead===id)lead=[...players.values()].find(q=>q.kind==='pad')?.id||null;drawMenu()}
  acc+=dt;while(acc>=1/60){update(1/60,t);acc-=1/60}
  if(phase==='end'){phaseT-=dt;if(phaseT<=0)toMenu()}
  for(const p of players.values()){if(!p.view)p.view=makeChar(p);p.view.sync(t,dt);p.view.G.visible=p.view.tag.visible=p.view.ring.visible=p.view.blob.visible=phase!=='menu';if(window.NAK.camOverride)p.view.tag.visible=false}
  updateCamera(dt);occlusion(dt);
  // automatická kvalita: keď hra nestíha (< 40 snímok/s), zníži rozlíšenie, vypne žiaru a nakoniec tiene
  fpsN++;fpsT+=dt;if(fpsT>=2){const fps=fpsN/fpsT;fpsN=0;fpsT=0;if(qFix===null&&fps<40&&quality>0&&now-qT>3000&&!document.hidden){quality--;qT=now;applyQuality()}}
  if(useBloom&&quality>=2)composer.render();else renderer.render(scene,camera);
  if(phase==='menu'&&now-prevT>700){prevT=now;const pc=$('prev'),cv=renderer.domElement,w=cv.width,h=cv.height,sw=Math.min(w,h*16/9),sh=sw*9/16;pc.getContext('2d').drawImage(cv,(w-sw)/2,(h-sh)/2,sw,sh,0,0,pc.width,pc.height)}
  sendT-=dt;if(sendT<=0){sendT=0.2;sendState()}
  hudT-=dt;if(hudT<=0){hudT=0.25;hud();if(phase==='menu'){menuT-=1;if(menuT<=0){menuT=4;drawMenu()}}}
  document.body.dataset.phase=phase;
}
requestAnimationFrame(frame);
// na testovanie
window.NAK={scene,renderer,get quality(){return quality},spawnItem,throwItem,astar,nearestNode,players,L,SET,command,startGame,get phase(){return phase},items,traps,sim(sec){let t=0;for(let i=0;i<sec*60;i++){t+=1/60;update(1/60,t)}}};
