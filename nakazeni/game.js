// CRUNCHY PUNCH – veľká obrazovka: 3D svet, simulácia, boti a sieť.
import * as THREE from './vendor/three.module.min.js';
import {buildLevel,groundAt,MAPS} from './level.js';
import {over,pushOut,place,moveAll,drawMovers,kitTick,kitReset,wheelTick,wheelReset,WHEEL_DIP,holdT} from './motion.js';
import {EffectComposer} from './vendor/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from './vendor/jsm/postprocessing/ShaderPass.js';
import {RoomEnvironment} from './vendor/jsm/environments/RoomEnvironment.js';
import {buildFruit,loadFruits,KINDS,RIM} from './fruit.js';
import {loadMapGfx,mapReady,BAKED,lavaU,lavaMat,lavaField,phaseTag,freeMaps,warm} from './gfx.js';
import {KIND,trapModel,TRAP_MAX,TRAP_HOLD} from './pasce.js';
import {ZV} from './zvuk.js';
import {WEAPONS,loadWeapons,weaponModel,gloveFx,pickupModel,hexShield,muzzleFlash} from './weapons.js';

const $=id=>document.getElementById(id);
const COLS=window.NAK_COLS, CHARS=window.NAK_CHARS;
const T=window.T||((s,v)=>v?s.replace(/\{(\w+)\}/g,(m,n)=>v[n]):s);
const qs=new URLSearchParams(location.search);
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const mkCode=()=>{const a='ABCDEFGHJKLMNPRSTUVXYZ23456789';let s='';for(let i=0;i<4;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

// ---------------- pravidlá ----------------
const SPEED=8.66, INF_BONUS=1.07, GRAV=26, JUMP=13.2, R=0.6, H=3.3;
const WEAPON_T=3.9; // každých 3,9 s pribudne na zemi jedna zbraň
const COUNTDOWN=20, SPRINT_T=4, SHIELD_T=5, DJ_T=10, SLOW_TIME=3, FREEZE_TIME=2, ZONE_T=10, ZONE_R=3.4, HIT_CD=0.4, PUSH_R=2.6, PUSH_CD=0.45, BLAST_R=3.6, BURN_T=2, BOMB_HITS=3, PULSE_R=3.8, PULL_R=15, SMOKE_T=6, SMOKE_R=4.5;
const MODES=window.NAK_MODES.map(m=>m.id),GOALS=[0,5,10,15,20,25,30,35]; // GOALS: do koľkých bodov sa hrá, 0 = jedno kolo
if(MODES.includes(qs.get('mode')))store.set('nak-mode',qs.get('mode'));
const SET={mode:MODES.includes(store.get('nak-mode'))?store.get('nak-mode'):'nakaza',min:Number(store.get('nak-min'))||5,bots:store.get('nak-bots')===null?2:Number(store.get('nak-bots')),diff:store.get('nak-diff')||'mid',map:store.get('nak-map')||'kuchyna',lives:Math.max(1,Math.min(10,Number(store.get('nak-lives'))||3)),goal:GOALS.includes(Number(store.get('nak-goal')??15))?Number(store.get('nak-goal')??15):15,swap:store.get('nak-swap')==='1'};

if(!MAPS.some(m=>m.id===SET.map))SET.map='kuchyna';
if(qs.get('mode')==='lava')SET.map='lava';
const loadEl=$('load');
await Promise.all([loadFruits(),loadWeapons(),loadMapGfx(SET.map),document.fonts?.load("800 54px 'Baloo 2'",'FÁZA 2').catch(()=>0)]);if(loadEl)loadEl.classList.remove('on');
// ---------------- scéna ----------------
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
$('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const hemi=new THREE.HemisphereLight('#a9a4ff','#3a2c4a',0.9);scene.add(hemi);
const amb=new THREE.AmbientLight('#ffffff',0.22);scene.add(amb);const back=new THREE.DirectionalLight('#ffd08a',0);scene.add(back,back.target);
const sun=new THREE.DirectionalLight('#e4e2ff',2.2);sun.position.set(-70,120,60);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:10,far:300});
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;scene.add(sun);sun.target.position.set(-10,0,-10);scene.add(sun.target);
const camera=new THREE.PerspectiveCamera(50,1,0.5,900);
let world=null,L=null;const lockOv=[];const faded=new Map();const qFix=qs.has('q')?Math.max(0,Math.min(2,Number(qs.get('q'))||0)):null;let quality=qFix??2;
const CAM_DIR=new THREE.Vector3(-0.22,0.9,0.78).normalize(),CAM_NEAR=new THREE.Vector3(-0.2,0.62,0.86).normalize();
function applyTheme(){
  const nw=!!L.baked;amb.intensity=nw?0:0.22;back.intensity=0;scene.environmentIntensity=nw?0.22:0.32;sun.castShadow=!nw;renderer.toneMapping=nw?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
  const mcx=(L.B.x0+L.B.x1)/2,mcz=(L.B.z0+L.B.z1)/2;
  if(nw){const g=BAKED[L.map],a=(g.cam||46)*Math.PI/180;
    if(scene.background&&scene.background.dispose)scene.background.dispose();scene.background=new THREE.Color(g.bg);scene.fog=null;renderer.toneMappingExposure=1;
    const l=g.light||{};hemi.color.set(l.sky||'#fff2f6');hemi.groundColor.set(l.gnd||'#ffc9a0');hemi.intensity=l.hemi||1.8;sun.color.set(l.key||'#fff2e2');sun.intensity=l.keyI||1.7;sun.position.set(mcx-30,70,mcz+70);sun.target.position.set(mcx,0,mcz);
    back.color.set(l.back||'#ffd08a');back.intensity=l.backI||1.7;back.position.set(mcx+60,50,mcz-50);back.target.position.set(mcx,0,mcz);RIM.col.value.set(l.rim||'#ffdca8');RIM.k.value=l.rimK||0.8;
    CAM_DIR.set(0,Math.sin(a+0.05),Math.cos(a+0.05));CAM_NEAR.set(0,Math.sin(a-0.03),Math.cos(a-0.03));return}
  CAM_DIR.set(-0.22,0.9,0.78).normalize();CAM_NEAR.set(-0.2,0.62,0.86).normalize();RIM.k.value=0.5;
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
// wantMap: mapa, ktorá sa práve načítava; mapWait: o koľko sekúnd sa má načítať vybraná mapa; menuPaint: koľkokrát ešte prekresliť scénu za menu
let wantMap=null,builtMode='',mapWait=0,menuPaint=2,startT=0;
// v menu sa pri výbere hneď ukáže obrázok mapy, samotná 3D mapa sa postaví až keď hráč chvíľu neklikne alebo spustí hru
function pickMap(id){SET.map=id;wantMap=null;mapWait=1.2}
function ensureMap(){mapWait=0;if(wantMap!==SET.map&&(L.map!==SET.map||builtMode!==SET.mode))loadMap(SET.map)}
function loadMap(id){
  if(!mapReady(id)){wantMap=id;loadMapGfx(id).then(()=>{if(wantMap!==id){freeMaps(L?.map,wantMap,SET.map);return}wantMap=null;loadMap(id);drawMenu()});return}
  wantMap=null;builtMode=SET.mode;menuPaint=2;
  if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map)o.material.map.dispose()})}
  faded.clear();world=new THREE.Group();scene.add(world);L=buildLevel(world,id,SET.mode);SET.map=L.map;applyTheme();lockOv.length=0;freeMaps(id);
}
loadMap(SET.map);
// odlesky prostredia (lesklé postavičky a kov), vyhladzovanie hrán aj so žiarou, farebná úprava a vinetácia
{const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;pm.dispose()}
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{samples:2,type:THREE.HalfFloatType}));composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),0.45,0.4,0.9);composer.addPass(bloom);composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,1.14);col=(col-0.5)*1.05+0.5;vec2 d=vUv-0.5;col*=1.0-dot(d,d)*0.6;gl_FragColor=vec4(col,c.a);}'}));
let useBloom=store.get('nak-bloom')!=='0';
function draw(){if(useBloom&&quality>=2&&!L.baked)composer.render();else renderer.render(scene,camera)}
function applyQuality(){
  const sh=quality>0;if(renderer.shadowMap.enabled!==sh){renderer.shadowMap.enabled=sh;if(!L.baked)scene.traverse(o=>{if(o.material&&!Array.isArray(o.material))o.material.needsUpdate=true})}resize();
}
// najviac toľko bodov obrazu sa kreslí (na 4K obrazovke by inak karta nestíhala); nižšia kvalita = menej bodov
const PIX=[0.75e6,1.3e6,2.2e6];
function resize(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio,1.5,Math.sqrt(PIX[quality]/(w*h)));renderer.setPixelRatio(pr);composer.setPixelRatio(pr);renderer.setSize(w,h);composer.setSize(w,h);bloom.resolution.set(w/2,h/2);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',()=>{resize();menuPaint=2});resize();if(qFix!==null&&qFix<2)setTimeout(applyQuality,0);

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
let _star=null;function starTex(){if(_star)return _star;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?12:27;x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}x.closePath();x.lineJoin='round';x.lineWidth=7;x.strokeStyle='#7a3a00';x.stroke();x.fillStyle='#ffe04a';x.fill();_star=new THREE.CanvasTexture(c);_star.colorSpace=THREE.SRGBColorSpace;return _star}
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
// bodka: biely stred s jemným tmavým okrajom, aby bola čitateľná na svetlej aj tmavej podlahe
const DOTS=5,dotGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),dotMat=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='rgba(30,14,40,.5)';x.beginPath();x.arc(32,32,31,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(32,32,21,0,7);x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.72,depthWrite:false,fog:false,toneMapped:false})})();
function makeChar(p){
  const col=COLS[p.c][0];
  const G=new THREE.Group();scene.add(G);G.scale.setScalar(1.4);
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:0.22,metalness:0.08,envMapIntensity:2.2,...o});
  // telíčko z ovocia/zeleniny s kostrou (fruit.js); nakazený = hnilá verzia
  const kind=KINDS[p.c%KINDS.length],shooter=isShoot();
  const fr=buildFruit(kind);fr.setColor(col);G.add(fr.root);let face='scared',glv=null,wk=null,wm=null,flash=null;
  const hpBg=new THREE.Sprite(new THREE.SpriteMaterial({color:'#1a1426',depthTest:false,fog:false}));hpBg.center.set(0,0.5);hpBg.renderOrder=12;
  const hpF=new THREE.Sprite(new THREE.SpriteMaterial({color:'#5aff6a',depthTest:false,fog:false}));hpF.center.set(0,0.5);hpF.renderOrder=13;
  const arF=new THREE.Sprite(new THREE.SpriteMaterial({color:'#4ab8ff',depthTest:false,fog:false}));arF.center.set(0,0.5);arF.renderOrder=13;
  for(const o of [hpBg,hpF,arF]){o.visible=false;scene.add(o)}
  const {root}=fr;
  const shield=new THREE.Mesh(new THREE.SphereGeometry(1.25,24,18),new THREE.MeshBasicMaterial({color:'#36b4ff',transparent:true,opacity:0.22,depthWrite:false,blending:THREE.AdditiveBlending}));shield.position.y=1.1;shield.visible=false;G.add(shield);
  const aura=new THREE.Mesh(new THREE.SphereGeometry(0.95,18,14),new THREE.MeshBasicMaterial({color:TOX,transparent:true,opacity:0.08,depthWrite:false,blending:THREE.AdditiveBlending}));aura.position.y=1.1;aura.visible=false;G.add(aura);
  const ice=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.6,1.3),new THREE.MeshStandardMaterial({color:'#9fe8ff',transparent:true,opacity:0.45,roughness:0.1}));ice.position.y=1.3;ice.visible=false;G.add(ice);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.5,32),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.75,depthWrite:false}));ring.rotation.x=-Math.PI/2;scene.add(ring);
  const blob=new THREE.Mesh(new THREE.CircleGeometry(1.1,24),new THREE.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,opacity:0.7}));blob.rotation.x=-Math.PI/2;scene.add(blob);

  // päť jemných bodiek na podlahe ukazuje, kam je postavička otočená
  const dots=[];for(let i=0;i<DOTS;i++){const m=new THREE.Mesh(dotGeo,dotMat);scene.add(m);dots.push(m)}
  const slowFx=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.08,6,20),new THREE.MeshBasicMaterial({color:'#ff7a1a'}));slowFx.rotation.x=Math.PI/2;slowFx.position.y=2.6;slowFx.visible=false;G.add(slowFx);
  const pjFx=new THREE.Sprite(new THREE.SpriteMaterial({map:icon('sprint'),depthTest:false,fog:false}));pjFx.renderOrder=11;pjFx.visible=false;scene.add(pjFx);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:tagTex(p.name,col,'#111'),depthTest:false,fog:false}));tag.renderOrder=10;
  const item=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,fog:false}));item.renderOrder=11;item.visible=false;
  scene.add(tag);scene.add(item);
  let wasInf=null,wasTeam=null,wasHit=0;
  const trail=[];const trM=new THREE.SpriteMaterial({map:dotTex(),color:TOX,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=0;i<18;i++){const s=new THREE.Sprite(trM.clone());s.visible=false;s.life=0;scene.add(s);trail.push(s)}
  let ti=0,tAcc=0,ph=0,lastYaw=p.yaw,lastSp=0;
  return {G,tag,item,ring,blob,fr,dots,
    sync(t,dt=0.016){
      const tmc=SET.mode==='tim'?TEAM_C[p.team||0]:null;
      if(p.inf!==wasInf||tmc!==wasTeam||p.bh!==wasHit){if(p.inf!==wasInf)fr.setRotten(p.inf);wasInf=p.inf;wasTeam=tmc;wasHit=p.bh;
        tag.material.map.dispose();tag.material.map=tmc?tagTex(p.name,tmc,'#fff'):tagTex((p.inf?'☣ ':'')+p.name+(p.inf&&p.bh?' '+'♥'.repeat(BOMB_HITS-p.bh):''),p.inf?TOX:col,p.inf?'#fff':['#ffd60a','#f2f2f7','#b8ff2e','#6fd6ff','#ffb3a1'].includes(col)?'#111':'#fff');}
      // výraz tváre a zbraň v rukách
      const fc=p.dead?'ko':p.hurt>0||p.burnT>0?'hit':(shooter&&p.w&&phase==='play')?'angry':'scared';if(fc!==face&&!p.inf){face=fc;fr.setFace(fc)}
      const want=p.w&&(shooter||p.w==='glove')?p.w:null;if(want!==wk){wk=want;if(wm){wm.parent.remove(wm);wm=null;flash=null}if(want){wm=weaponModel(want);wm.scale.setScalar(want==='bazuka'?0.8:0.95);wm.rotation.x=Math.PI/2;fr.hand.add(wm);flash=muzzleFlash();flash.position.z=wm.userData.muzzle;flash.visible=false;wm.add(flash)}}
      if(p.gl){if(!glv){glv=gloveFx();scene.add(glv.g)}const l=Math.max(0.05,p.gl.len-1.1);glv.g.position.set(p.x+Math.sin(p.gl.yaw)*0.9,p.y+2,p.z+Math.cos(p.gl.yaw)*0.9);glv.g.rotation.y=p.gl.yaw;glv.spring.scale.z=l;glv.head.position.z=l}
      if(glv)glv.g.visible=!!p.gl;if(wm&&wm.userData.head)wm.userData.head.visible=!p.gl;
      if(flash)flash.visible=p.flashT>0;fr.setHit(p.hurt>0?0.4:0);
      fr.root.visible=!(p.inv>0&&!p.dead&&Math.floor(t*12)%2===0);
      G.position.set(p.x,p.y,p.z);G.rotation.y=p.yaw;
      const gy=groundAt(L,p.x,p.z,p.y+0.3);ring.position.set(p.x,gy+0.05,p.z);blob.position.set(p.x,gy+0.04,p.z);const hgt=Math.max(0,p.y-gy);blob.material.opacity=0.65/(1+hgt*0.25);blob.scale.setScalar(1/(1+hgt*0.08));ring.material.color.set(tmc||(p.inf?TOX:col));
      {const on=!p.out&&!p.dead&&!p.lad&&!window.NAK.camOverride?.nodots,fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),low=SET.mode==='lava'?LV.sheet:-1,ds=0.5*Math.max(1,camDist/44);
        for(let i=0;i<DOTS;i++){const m=dots[i],k=1.8+i*0.95,x=p.x+fx*k,z=p.z+fz*k;m.visible=on;if(on){m.position.set(x,Math.max(low,groundAt(L,x,z,p.y+0.5,0.05))+0.07,z),m.scale.setScalar(ds*(1-i*0.08))}}}
      const sp=Math.hypot(p.vx,p.vz),air=!p.onGround&&!p.climb,frozen=p.frz>0||(p.trap>0&&!p.hold),r=Math.min(1.25,sp/SPEED);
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
        T.s0=S*0.95*r;T.s1=-S*0.95*r;T.e0=-0.5-1.15*r;T.e1=-0.5-1.15*r;T.sz=0.16;
        T.lean=0.04+0.2*r+Math.max(-0.15,Math.min(0.2,accF*0.012));T.bob=0;T.tilt=Math.max(-0.25,Math.min(0.25,-yawRate*0.03*r))}
      if(p.inf&&!p.climb){T.s0=-1.45+S*0.15*r;T.s1=-1.45-S*0.15*r;T.e0=-0.1;T.e1=-0.1;T.sz=0.05}
      if(p.pushA>0){const g=1-p.pushA/PUSH_A;// sotenie: ruky k hrudi (nápriahnutie) → prudko natiahnuť obe dlane dopredu → pomaly späť
        if(g<0.18){T.s0=T.s1=-0.7;T.e0=T.e1=-2.0;T.sz=0.32;T.lean-=0.12}else if(g<0.75){T.s0=T.s1=-1.62;T.e0=T.e1=-0.02;T.sz=-0.08;T.lean+=0.42;T.h0=-0.5;T.k0=0.5}else{const r2=(g-0.75)/0.25;T.s0=T.s1=-1.62+r2*0.9;T.e0=T.e1=-0.02-r2*0.5;T.sz=0.1;T.lean+=0.42*(1-r2)}}
      else if(p.hitA>0){const k2=p.hitA/0.3,a=p.hitN%2?'0':'1';T['s'+a]=-1.7+(1-k2)*0.6;T['e'+a]=-0.05;T['s'+(a==='0'?1:0)]=-0.8;T['e'+(a==='0'?1:0)]=-1.9;T.lean+=0.25*(1-k2);T.sz=0.05}
      const gun=wk&&wk!=='noz'&&!p.climb&&!p.dead&&!(p.pushA>0);
      if(gun&&!(p.hitA>0)){T.s1=-1.5-(p.fireA>0?0.25:0);T.e1=-0.05;T.s0=-1.3;T.e0=-0.35}
      if(p.ko>0&&!p.dead){T.lean=-0.5;T.s0=T.s1=-2.4;T.sz=1}
      if(p.hold){T.s0=-2.5+Math.sin(t*15)*0.5;T.s1=-2.5-Math.sin(t*15)*0.5;T.sz=0.5;T.h0=Math.sin(t*13)*0.7;T.h1=-T.h0;T.k0=T.k1=0.6;T.lean=0}
      if(p.dead){T.lean=0;T.s0=T.s1=-0.4;T.sz=1.2;T.h0=T.h1=0.5;T.k0=T.k1=0.2}
      const k=frozen?0:Math.min(1,dt*(p.pushA>0?30:16));
      if(gun&&!(p.hitA>0)){T.s1=-1.42-(p.fireA>0?0.22:0);T.e1=-0.15;T.sz=-0.12;T.s0=-1.15;T.e0=-0.75;T.ez=-0.5}
      const st=!air&&!p.climb&&!p.inf&&!gun&&!p.dead&&p.ko<=0&&!(p.pushA>0)&&!(p.hitA>0)?Math.max(0,1-r*2.4):0;
      fr.pose(T,k,st,!air&&!p.climb&&!p.dead,t+p.c*1.7,dt);
      {const kd=Math.min(1,dt*10);root.rotation.x+=((p.dead?-1.45:0)-root.rotation.x)*kd;root.rotation.z+=(T.tilt-root.rotation.z)*k;root.position.y+=((p.dead?0.5:0)-root.position.y)*k}
      // stlačenie pri dopade, natiahnutie pri skoku
      if(p.land>0){p.land=Math.max(0,p.land-dt*4)}if(p.sqz>0)p.sqz=Math.max(0,p.sqz-dt);
      const sq=p.land>0?1-p.land*0.28:p.sqz>0?1.12:air?1.04:1;root.scale.set(1+(1-sq)*0.6,sq,1+(1-sq)*0.6);
      tAcc+=0.016;const spd=Math.hypot(p.vx,p.vz);
      if(p.inf&&spd>1&&tAcc>0.05){tAcc=0;const s=trail[ti++%trail.length];s.visible=true;s.life=1;s.position.set(p.x+(Math.random()-0.5)*0.8,p.y+0.5+Math.random()*1.6,p.z+(Math.random()-0.5)*0.8)}
      for(const s of trail)if(s.visible){s.life-=0.035;if(s.life<=0){s.visible=false;continue}s.material.opacity=s.life;const k=0.25+0.35*s.life;s.scale.set(k,k,1);s.position.y+=0.01}
      ice.visible=p.frz>0;shield.visible=p.shd>0;shield.material.opacity=0.18+Math.sin(t*6)*0.05;slowFx.visible=!p.hold&&(p.slow>0||p.glue>0);slowFx.material.color.set(p.glue>0?'#7be02a':'#ff7a1a');slowFx.rotation.z=t*4;
      const fk=p.dj>0?'djump':p.spd>0?'sprint':null;pjFx.visible=!!fk;if(fk){if(pjFx.material.map!==icon(fk)){pjFx.material.map=icon(fk);pjFx.material.needsUpdate=true}const s2=Math.max(1.2,camDist/40);pjFx.scale.set(s2,s2,1);pjFx.position.set(p.x-1.6*s2*0.8,p.y+4.9+Math.sin(t*8)*0.1,p.z)}
      tag.position.set(p.x,p.y+5.0,p.z);const s=Math.max(0.85,camDist/46);tag.scale.set(2.6*s,0.65*s,1);
      const hb=shooter&&phase!=='menu'&&!p.out&&!window.NAK.camOverride;hpBg.visible=hpF.visible=arF.visible=hb;
      if(hb){const W=2.4*s,x0=p.x-W/2,y=p.y+4.35;hpBg.position.set(x0-0.06*s,y,p.z);hpBg.scale.set(W+0.12*s,0.34*s,1);const hf=Math.max(0,p.hp)/100;hpF.position.set(x0,y+0.04*s,p.z);hpF.scale.set(Math.max(0.001,W*hf),0.16*s,1);hpF.material.color.set(hf>0.5?'#5aff6a':hf>0.25?'#ffc21a':'#ff4a4a');arF.position.set(x0,y-0.1*s,p.z);arF.scale.set(Math.max(0.001,W*Math.min(1,p.ar/100)),0.08*s,1);arF.visible=p.ar>0}
      if(p.item){item.visible=true;if(item.material.map!==icon(p.item)){item.material.map=icon(p.item);item.material.needsUpdate=true}item.position.set(p.x+1.9*s,p.y+5.0,p.z);item.scale.set(0.8*s,0.8*s,1)}else item.visible=false;
    },
    dispose(){fr.dispose();for(const m of dots)scene.remove(m);if(glv)scene.remove(glv.g);for(const o of [hpBg,hpF,arF])scene.remove(o);for(const s of trail)scene.remove(s);scene.remove(ring);scene.remove(blob);scene.remove(G);scene.remove(tag);scene.remove(item);scene.remove(pjFx)}
  };
}

// ---------------- hráči ----------------
const players=new Map(); // id -> hráč
function newPlayer(id,kind,name,c,ch){
  const p={id,kind,name,c,ch,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,onGround:true,climb:false,anim:0,
    inf:false,slow:0,frz:0,dj:0,djUsed:false,spd:0,shd:0,ko:0,trap:0,hold:null,glue:0,slip:0,trCd:0,tox:0,hcd:0,hitA:0,pcd:0,item:null,hp:100,ar:0,lives:SET.lives,bh:0,pts:0,kills:0,outAt:0,w:null,mag:0,res:0,rl:0,fcd:0,fbuf:0,flashT:0,fireA:0,hurt:0,inv:0,burnT:0,zapT:0,dead:false,deadT:0,out:false,team:null,in:{wx:0,wz:0,mx:0,my:0,jh:false,fh:false,jc:0,uc:0,hc:0,pc:0},jcSeen:0,ucSeen:0,hcSeen:0,pcSeen:0,jumpBuf:0,
    cvx:0,cvz:0,gl:null,hbuf:0,hitN:0,bot:null,score:0,seen:performance.now(),ready:false};
  // postavičiek je 8: keď príde ďalší človek, uvoľní mu miesto bot
  if(kind!=='bot'&&kind!=='test'&&players.size>=COLS.length){const b=[...players.values()].reverse().find(q=>q.kind==='bot');if(b){if(b.view)b.view.dispose();players.delete(b.id)}}
  players.set(id,p);return p;
}
function freeCol(skip){const used=new Set([...players.values()].filter(q=>q!==skip).map(q=>q.c));for(let i=0;i<COLS.length;i++)if(!used.has(i))return i;return 0}

// ---------------- fyzika ----------------
function nearLadder(p){return L.ladders.find(l=>p.x>l.x0-0.8&&p.x<l.x1+0.8&&p.z>l.z0-0.8&&p.z<l.z1+0.8&&p.y<l.top-0.3&&p.y>=(l.bot||0)-0.3)||null}
function insideLadder(p){for(const l of L.ladders)if(p.x>l.x0-0.15&&p.x<l.x1+0.15&&p.z>l.z0-0.15&&p.z<l.z1+0.15&&p.y<l.top-0.02)return l;return null}
function ladN(l){const cx=(l.x0+l.x1)/2,cz=(l.z0+l.z1)/2,dx=l.bx-cx,dz=l.bz-cz,d=Math.hypot(dx,dz)||1;return {cx,cz,nx:dx/d,nz:dz/d,bot:l.bot||0}}
function ladderAtTop(p){for(const l of L.ladders){if(Math.abs(p.y-l.top)>0.35)continue;if(p.x>l.x0-0.5&&p.x<l.x1+0.5&&p.z>l.z0-0.5&&p.z<l.z1+0.5)return l}return null}
function step(p,dt){
  if(p.hold)return holdStep(p,dt);
  const stuck=p.frz>0||p.trap>0;
  let wx=stuck?0:p.in.wx,wz=stuck?0:p.in.wz;const m=Math.hypot(wx,wz);if(m>1){wx/=m;wz/=m}
  let sp=SPEED*(p.inf?INF_BONUS:1)*(p.spd>0?1.8:1)*(p.slow>0?0.5:1)*(p.tox>0?0.6:1)*(p.glue>0?0.35:1)*(p.bot&&p.bot.diff==='mid'?0.93:1);
  const press=!stuck&&!(p.glue>0)&&!(p.slip>0)&&p.in.jc!==p.jcSeen;if(p.glue>0||p.slip>0)p.jumpBuf=0;if(p.in.jc!==p.jcSeen)p.jcSeen=p.in.jc;
  // ---------- rebrík: chodí sa po ňom joystickom hore aj dole ----------
  if(p.lad&&(stuck||p.ko>0))p.lad=null;
  if(!p.lad&&!stuck&&p.ko<=0){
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
  const tvx=wx*sp,tvz=wz*sp,acc=p.onGround?(m>0.1?16.5:24.2):7.7;
  // na tuku sa nedá brzdiť ani zatáčať, postavička sa šmýka a točí
  if(p.slip>0){p.vx=p.sdx;p.vz=p.sdz;p.yaw+=dt*11*p.sdr}
  else if(p.ko>0){if(p.onGround){p.vx*=1-Math.min(1,dt*3);p.vz*=1-Math.min(1,dt*3)}}
  else{p.vx+=(tvx-p.vx)*Math.min(1,dt*acc);p.vz+=(tvz-p.vz)*Math.min(1,dt*acc)}
  if(m>0.15&&p.ko<=0&&!(p.slip>0)){const ty=Math.atan2(wx,wz);let d=ty-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*Math.min(1,dt*(p.onGround?17.6:8.8))}
  // skok: vyrovnávač stlačenia + „kojot“ čas po zídení z hrany + kratší skok pri krátkom stlačení
  if(press){if(!p.onGround&&p.coy<=0&&(p.dj>0||isShoot())&&!p.djUsed){p.vy=JUMP*0.95;p.djUsed=true;p.jumpBuf=0;p.cut=false;p.sqz=0.12}else p.jumpBuf=0.15}
  if(p.jumpBuf>0)p.jumpBuf-=dt;
  if(p.onGround)p.coy=0.12;else p.coy=Math.max(0,(p.coy||0)-dt);
  if(p.jumpBuf>0&&(p.onGround||p.coy>0)&&!stuck){p.vy=JUMP;p.onGround=false;p.jumpBuf=0;p.coy=0;p.cut=false;p.sqz=0.12}
  if(!p.bot&&p.kind!=='bot'&&!p.in.jh&&p.vy>4&&!p.cut&&p.ko<=0){p.vy*=0.6;p.cut=true}
  p.vy-=GRAV*dt;if(p.vy<-30)p.vy=-30;
  // vodorovne
  // po odraze z pohyblivej plošiny si hráč nesie jej rýchlosť, aby pri skoku na mieste dopadol späť na ňu
  const cv=!p.onGround;let nx=p.x+(p.vx+(cv?p.cvx:0))*dt,nz=p.z+(p.vz+(cv?p.cvz:0))*dt;
  for(let it=0;it<2;it++)for(const b of L.boxes){
    if(b.y1-p.y<=0.5||p.y+H<=b.y0)continue;
    if(b.o){if(nx+R<b.x0||nx-R>b.x1||nz+R<b.z0||nz-R>b.z1)continue;const q=pushOut(b,nx,nz,R);if(q){if(b.mv.wh){const k=Math.min(1,0.2/(Math.hypot(q[0]-nx,q[1]-nz)||1));nx+=(q[0]-nx)*k;nz+=(q[1]-nz)*k;continue}nx=q[0];nz=q[1]}continue}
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
  if(p.vy>0){for(const b of L.boxes){if(nx+R*0.7<b.x0||nx-R*0.7>b.x1||nz+R*0.7<b.z0||nz-R*0.7>b.z1||(b.o&&!over(b,nx,nz,R*0.7)))continue;if(b.y0>=p.y+H-0.05&&b.y0<ny+H){ny=b.y0-H;p.vy=0}}}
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
  if(p.frz>0&&p.frz<=dt)ZV.play('ladprask',p);
  for(const h of L.hazards){
    if(h.type==='tox'){if(p.y<(h.y||0)+0.4&&p.y>(h.y||0)-0.3&&p.x>h.x0&&p.x<h.x1&&p.z>h.z0&&p.z<h.z1)p.tox=0.35}
    else if(h.type==='boost'){if(p.onGround&&Math.abs(p.y-h.y)<0.6&&Math.hypot(p.x-h.x,p.z-h.z)<h.r&&p.ko<=0){p.vx=h.dx*20;p.vz=h.dz*20;p.ko=0.45;p.yaw=Math.atan2(h.dx,h.dz)}}
    else if(h.type==='hammer'){if(p.y<2.2&&p.ko<=0){const ca=Math.cos(h.ang),sa=Math.sin(h.ang),rx=p.x-h.x,rz=p.z-h.z,along=rx*ca+rz*sa,perp=-rx*sa+rz*ca;
      if(Math.abs(along)<h.len&&Math.abs(along)>0.9&&Math.abs(perp)<0.95){const sg=Math.sign(along)*Math.sign(h.spin);p.vx=-sa*sg*16+ca*Math.sign(along)*4;p.vz=ca*sg*16+sa*Math.sign(along)*4;p.vy=8;p.onGround=false;p.ko=0.6;evt(p,'hit')}}}
  }
  for(const k of ['slow','frz','dj','spd','shd','ko','trap','tox','hcd','hitA','pushA','pcd','fcd','fbuf','flashT','fireA','hurt','inv','burnT','zapT','hbuf','glue','slip','trCd'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
}

// ---------------- predmety, pasce, strely ----------------
const items=[],traps=[],shots=[],blasts=[];
const itemGeo=new THREE.SphereGeometry(0.55,18,14);
function spawnSpot(filter){
  for(let i=0;i<40;i++){const n=L.nav[Math.floor(Math.random()*L.nav.length)];if(n.y>32||!n.reach||n.tag==='ladder'||n.tag==='ramp'||n.tag==='mast'||n.box?.mv)continue;if((filter&&!filter(n))||riseBlk(n))continue;
    if(items.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<4)||traps.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<4))continue;return n}
  return null;
}
const H_ITEMS=['sprint','shield','djump','ice'],I_ITEMS=['pulse','smoke','pull'];
// bomby majú vlastný čas: s jedným nakazeným o 40 % častejšie ako predtým (30,4 s → 21,7 s), každý ďalší nakazený pridá 30 %
const BOMB_T=21.7,BOMB_MORE=0.3,infN=()=>alive().filter(p=>p.inf).length;
function bombTick(dt){const n=infN();nextBomb-=dt*(1+BOMB_MORE*Math.max(0,n-1));if(nextBomb>0)return;nextBomb=BOMB_T*(0.75+Math.random()*0.5);if(items.filter(o=>o.type==='bomb').length<2+n)spawnItem('bomb')}
function spawnItem(type){
  const al=alive(),ninf=al.filter(p=>p.inf).length;
  const pool=[...H_ITEMS,...H_ITEMS];if(ninf>0&&ninf<al.length)pool.push(...I_ITEMS,...I_ITEMS);
  type||=pool[Math.floor(Math.random()*pool.length)];const n=spawnSpot();if(!n)return;
  const col=AB[type].col;
  const g=new THREE.Group();g.position.set(n.x,n.y+1.1,n.z);scene.add(g);
  const s=itemModel(type);s.scale.setScalar(1.15);g.add(s);
  const halo=new THREE.Mesh(new THREE.RingGeometry(0.75,1.0,24),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.75,side:THREE.DoubleSide,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=-1.0;g.add(halo);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:col,transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.set(2.6,2.6,1);glow.material.opacity=0.3;g.add(glow);
  items.push({type,x:n.x,y:n.y,z:n.z,g,t:0});
}
// miesto pre pascu: rovná voľná plocha, dosť výšky, ďaleko od hráčov aj od iných pascí
function trapFits(n,K){
  if(!['ground','slab','cont','land'].includes(n.tag)||n.x<L.B.x0+3||n.x>L.B.x1-3||n.z<L.B.z0+3||n.z>L.B.z1-3)return false;
  if(traps.some(o=>Math.hypot(o.x-n.x,o.z-n.z)<11)||alive().some(p=>Math.hypot(p.x-n.x,p.z-n.z)<5))return false;
  if(L.hazards.some(h=>h.x!==undefined?Math.hypot(h.x-n.x,h.z-n.z)<(h.len||h.r||1)+K.foot:n.x>h.x0-K.foot&&n.x<h.x1+K.foot&&n.z>h.z0-K.foot&&n.z<h.z1+K.foot))return false;
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;for(const k of [0.55,1]){const x=n.x+Math.cos(a)*K.foot*k,z=n.z+Math.sin(a)*K.foot*k;if(Math.abs(groundAt(L,x,z,n.y+0.5)-n.y)>0.05||rampBlock(x,z,n.y))return false}}
  if(L.wheels.some(w=>Math.abs(n.x-w.x)<w.R+K.foot+1&&Math.abs(n.z-w.z)<K.foot+3))return false;
  if(L.ladders.some(l=>n.x>l.x0-3&&n.x<l.x1+3&&n.z>l.z0-3&&n.z<l.z1+3))return false;
  return !L.boxes.some(b=>b.y1>n.y+0.1&&b.y0<n.y+K.room&&over(b,n.x,n.z,K.foot));
}
function spawnTrap(){
  const K=KIND[SET.map];if(!K)return false;let n=null;for(let i=0;i<4&&!n;i++)n=spawnSpot(n=>trapFits(n,K));if(!n)return false;
  const m=trapModel(K.k);m.root.position.set(n.x,n.y,n.z);m.g.scale.setScalar(0.01);scene.add(m.root);
  traps.push({K,m,g:m.root,x:n.x,y:n.y,z:n.z,t:0,life:14+Math.random()*8,who:null,ht:0,end:0});return true;
}
const TRAP_ARM=1.2,TRAP_END=0.6;
function trapsTick(dt,t){
  nextTrap-=dt;if(nextTrap<=0){nextTrap=traps.length<TRAP_MAX&&spawnTrap()?2.5+Math.random()*2.5:1}
  for(const o of [...traps]){
    if(o.who){o.ht+=dt;if(o.who.hold!==o||o.who.out||!players.has(o.who.id)){if(o.who.hold===o)o.who.hold=null;o.who=null;o.end=o.end||0.001}}
    else if(!o.end&&o.t>TRAP_ARM){
      for(const p of players.values()){if(p.out||p.hold||p.trCd>0||p.lad)continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d>o.K.r||p.y-o.y>(o.K.hold?1.6:0.3)||p.y<o.y-0.4)continue;
        if(caught(o,p,d)&&o.K.hold)break}
      if(!o.who&&o.t>o.life)o.end=0.001}
    if(o.end&&(o.end+=dt)>TRAP_END){removeObj(traps,o);nextTrap=Math.min(nextTrap,1.5)}
  }
}
// čo pasca urobí s hráčom; true = chytila ho
function caught(o,p,d){
  const k=o.K.k;
  if(o.K.hold){p.hold=o;p.trap=TRAP_HOLD;p.ko=p.slip=p.glue=0;o.who=p;o.ht=0;evt(p,'trap');ringFx(o.x,o.y,o.z,'#ff4a3a',3,0.4);dust(p.x,o.y,p.z,0.8);return true}
  if(k==='lava'){const dx=(p.x-o.x)/(d||1),dz=(p.z-o.z)/(d||1);p.vx=dx*9;p.vz=dz*9;p.vy=14;p.onGround=false;p.ko=0.5;p.burnT=0.9;p.slow=Math.max(p.slow,4);p.trCd=1;evt(p,'trap');dust(p.x,p.y,p.z,0.8);ringFx(p.x,p.y,p.z,'#ff7a1a',2.2,0.4);ZV.play('pad',p);return true}
  if(!p.onGround)return false;
  if(k==='tuk'){if(p.slip<=0){const v=Math.hypot(p.vx,p.vz),q=v>1?1/v:0,sp=Math.max(12,v*1.25);p.sdx=(q?p.vx*q:Math.sin(p.yaw))*sp;p.sdz=(q?p.vz*q:Math.cos(p.yaw))*sp;p.sdr=Math.random()<0.5?-1:1;p.slip=1.1;p.trCd=1.8;evt(p,'trap')}return true}
  if(k==='sliz'){if(!(p.glue>0.1)){evt(p,'trap');ZV.play('bublina',p)}p.glue=2;return true}
  return false}
// hráč v pasci: hýbe ním pasca, on sa len mece; po 5 s ho pustí
function holdStep(p,dt){
  const o=p.hold,q=o.m.at(clock,o);p.trap-=dt;p.jcSeen=p.in.jc;p.lad=null;p.climb=false;p.jumpBuf=0;p.vx=p.vy=p.vz=p.cvx=p.cvz=0;p.onGround=false;
  const k=Math.min(1,dt*11);p.x+=(o.x+q.x-p.x)*k;p.y+=(o.y+q.y-p.y)*k;p.z+=(o.z+q.z-p.z)*k;
  if(p.trap<=0||!traps.includes(o)){p.trap=0;p.hold=null;p.trCd=1.5;p.y=Math.max(p.y,o.y+0.05);p.vy=o.K.k==='vtak'?0:9;if(o.who===p){o.who=null;o.end=0.001}dust(p.x,o.y,p.z,0.8)}
  const tr=p.trap;p.trap=0;tick(p,dt);p.trap=tr}
function trapsDraw(dt,t){for(const o of traps){o.t+=dt;const a=Math.min(1,o.t/TRAP_ARM),e=o.end?Math.max(0.01,1-o.end/TRAP_END):1,b=1+1.7*Math.pow(a-1,3)+0.7*Math.pow(a-1,2);
  o.m.g.scale.setScalar(Math.max(0.01,(o.K.k==='vtak'?1:b)*(o.K.k==='vtak'&&o.end?1:e)));o.m.up(t,dt,o);o.m.warn.visible=!o.end&&!o.who;o.m.warn.material.opacity=a<1?0.35+0.6*Math.abs(Math.sin(o.t*10)):0.35}}
function canTake(p,t){const tm=AB[t].team;return tm==='a'||(tm==='i')===p.inf}
function removeObj(arr,o){if(o.who&&o.who.hold===o){o.who.hold=null;o.who.trap=0}scene.remove(o.g);arr.splice(arr.indexOf(o),1)}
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
function foe(p,maxD,need){let best=null,bs=1e9;for(const q of players.values()){if(q===p||q.out||q.inf===p.inf||(need&&!need(q)))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)+Math.abs(q.y-p.y)*0.8;if(d>maxD)continue;const front=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/(Math.hypot(dx,dz)||1);const sc=d-front*3;if(sc<bs){bs=sc;best=q}}return best}
function useBtn(p){
  const it=p.item;
  if(!it)return;
  p.item=null;evt(p,'use');if(it==='shield')ZV.play('stit',p);
  if(it==='sprint'){p.spd=SPRINT_T;}
  else if(it==='shield'){p.shd=SHIELD_T;}
  else if(it==='djump'){p.dj=DJ_T;p.djUsed=false;}
  else if(it==='ice'||it==='bomb'){const q=foe(p,18,q=>it!=='ice'||q.frz<=0);throwItem(p,it,q?{x:q.x+q.vx*0.35,y:q.y,z:q.z+q.vz*0.35}:null)}
  else if(it==='pulse'){ringFx(p.x,p.y,p.z,AB.pulse.col,PULSE_R,0.6);
    for(const q of players.values())if(!q.inf&&!q.out&&Math.hypot(q.x-p.x,q.z-p.z)<PULSE_R&&Math.abs(q.y-p.y)<2.5)infect(p,q)}
  else if(it==='smoke'){smokeAt(p.x,p.y,p.z);}
  else if(it==='pull'){const q=foe(p,PULL_R);
    if(q){const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)||1,v=Math.min(17,d*1.6+4);q.vx=dx/d*v;q.vz=dz/d*v;q.vy=Math.max(5,(p.y-q.y)*1.2+6);q.onGround=false;q.ko=0.5;evt(q,'hit');
      const ln=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,1,6),new THREE.MeshBasicMaterial({color:AB.pull.col,transparent:true,blending:THREE.AdditiveBlending}));ln.position.set((p.x+q.x)/2,(p.y+q.y)/2+1.4,(p.z+q.z)/2);ln.scale.y=d;ln.lookAt(p.x,p.y+1.4,p.z);ln.rotateX(Math.PI/2);scene.add(ln);fxs.push({m:ln,t:0,life:0.35,kind:'line'})}}
}
function infect(a,q){if(q.inf||q.out||q.shd>0)return false;q.inf=true;q.item=null;evt(q,'inf');return true}
function throwItem(p,type,target){
  let vx,vy,vz;
  if(target){const T=0.75,dx=target.x-p.x,dz=target.z-p.z,dy=(target.y+1)-(p.y+2.4);vx=dx/T;vz=dz/T;vy=(dy+0.5*GRAV*T*T)/T;const h=Math.hypot(vx,vz);if(h>28){vx*=28/h;vz*=28/h}p.yaw=Math.atan2(dx,dz)}
  else{const air=p.onGround?0:1,v=9+air*3;vx=Math.sin(p.yaw)*v;vz=Math.cos(p.yaw)*v;vy=5+Math.max(0,p.vy)*0.5}
  const g=itemModel(type);g.scale.setScalar(0.6);g.position.set(p.x,p.y+2.4,p.z);scene.add(g);
  shots.push({snd:type==='bomb'?ZV.play('knot',p):null,type,owner:p,inf:p.inf,x:p.x,y:p.y+2.4,z:p.z,vx:vx+p.vx*0.2,vy,vz:vz+p.vz*0.2,g,t:0});
}
function explode(s){
  const col=AB[s.type].col,hit=new Set();if(s.snd)s.snd();ZV.play(s.type==='ice'?'lad':'vybuch',s);
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.6,depthWrite:false}));m.position.set(s.x,s.y,s.z);scene.add(m);blasts.push({m,t:0});
  for(const p of players.values()){
    if(p.out||p.inf===s.inf)continue;
    if(Math.hypot(p.x-s.x,(p.y+1.2)-s.y,p.z-s.z)>BLAST_R+0.6)continue;
    if(s.type==='bomb'&&!s.inf){hit.add(p);bombHit(p)}
    if(s.type==='ice'&&p.inf){p.frz=FREEZE_TIME;p.slow=Math.max(p.slow,ZONE_T);p.vx=p.vz=0;evt(p,'frz')}
  }
  // hnilá bomba nakazených horí 10 s, bomba zdravých 2 s; ľad zdravých ostane 10 s a spomaľuje nakazených
  zoneAt(s.type==='ice'?'ice':s.inf?'fire':'burn',s.x,groundAt(L,s.x,s.z,s.y+0.5),s.z,s.owner,hit);
}
// zásah bombou zdravých: jedna bomba zasiahne nakazeného najviac raz, tretí zásah ho zničí
function bombHit(p){
  p.bh=(p.bh||0)+1;p.slow=SLOW_TIME;p.hurt=0.4;evt(p,'hit');sparkFx(p.x,p.y+1.8,p.z,'#ffb03a',10);if(p.bh<BOMB_HITS)return;
  p.out=true;p.item=null;evt(p,'die');dust(p.x,p.y,p.z,1);sparkFx(p.x,p.y+1.6,p.z,TOX,22);ringFx(p.x,p.y,p.z,TOX,4,0.6)}
const zones=[];
function zoneAt(type,x,y,z,owner,hit){
  const g=new THREE.Group();g.position.set(x,y+0.06,z);scene.add(g);
  const burnZ=type==='burn',fire=type==='fire'||burnZ,col=burnZ?'#ffd23a':fire?'#ff7a1a':'#8fe6ff';
  const disc=new THREE.Mesh(new THREE.CircleGeometry(ZONE_R,40),new THREE.MeshBasicMaterial({color:fire?'#6a2a06':'#bff4ff',transparent:true,opacity:fire?0.75:0.55,depthWrite:false}));disc.rotation.x=-Math.PI/2;g.add(disc);
  const edge=new THREE.Mesh(new THREE.RingGeometry(ZONE_R-0.25,ZONE_R,48),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));edge.rotation.x=-Math.PI/2;edge.position.y=0.02;g.add(edge);
  const parts=[];
  if(fire){const fm=new THREE.SpriteMaterial({map:dotTex(),color:'#ff8a1a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    for(let i=0;i<22;i++){const s=new THREE.Sprite(fm.clone());const a=Math.random()*7,r=Math.sqrt(Math.random())*(ZONE_R-0.4);s.userData={x:Math.cos(a)*r,z:Math.sin(a)*r,ph:Math.random()*7,sp:1.2+Math.random()};s.material.color.set(i%3?'#ff6a10':burnZ?'#ffd23a':'#9be22a');g.add(s);parts.push(s)}}
  else{const im=new THREE.MeshStandardMaterial({color:'#c8f4ff',roughness:0.05,transparent:true,opacity:0.8,emissive:'#3ab8ff',emissiveIntensity:0.4});
    for(let i=0;i<12;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(0.22+Math.random()*0.2,0.8+Math.random()*1.1,5),im);const a=Math.random()*7,r=Math.sqrt(Math.random())*(ZONE_R-0.5);c.position.set(Math.cos(a)*r,0.4,Math.sin(a)*r);c.rotation.set((Math.random()-0.5)*0.6,0,(Math.random()-0.5)*0.6);g.add(c)}}
  zones.push({type,x,y,z,g,disc,edge,parts,t:0,life:burnZ?BURN_T:ZONE_T,owner,hit});
}
// ---------- kus zeme: 2 s sa trasie, potom sa vysunie o tri poschodia a po chvíli zíde späť ----------
const RISE={m:null,st:0,t:0,next:0,cam:new THREE.OrthographicCamera(-2.5,2.5,2.5,-2.5,0.1,12),rt:null},RISE_H=12.8,RISE_SHAKE=2,RISE_HOLD=9;
function riseReset(){RISE.m=L?.movers.find(m=>m.k==='rise')||null;RISE.st=0;RISE.next=12+Math.random()*6;if(RISE.warn)RISE.warn.visible=false;if(RISE.m)riseTo(-3)}
function riseTo(y){const m=RISE.m;m.ty=y;m.sx=0;place(m,m.x,y,m.z,0);m.py=y}
// vrch dostane presný obrázok podlahy z miesta, kde sa práve dvíha
function riseTop(){const m=RISE.m;if(!m.g)return;RISE.rt||=new THREE.WebGLRenderTarget(256,256,{type:THREE.HalfFloatType});
  if(!m.top){m.top=new THREE.Mesh(new THREE.PlaneGeometry(4.9,4.9),new THREE.MeshBasicMaterial({map:RISE.rt.texture,toneMapped:false,fog:false}));m.top.rotation.x=-Math.PI/2;m.top.position.y=0.015;m.g.add(m.top)}
  if(!RISE.warn){const w=RISE.warn=new THREE.Mesh(new THREE.RingGeometry(3.6,4.15,4,1,Math.PI/4),new THREE.MeshBasicMaterial({color:'#ff7a1a',transparent:true,depthWrite:false,fog:false,toneMapped:false}));w.rotation.x=-Math.PI/2;w.position.y=0.07}
  scene.add(RISE.warn);RISE.warn.position.x=m.x;RISE.warn.position.z=m.z;RISE.warn.visible=true;
  const c=RISE.cam,vis=[];c.position.set(m.x,9,m.z);c.up.set(0,0,-1);c.lookAt(m.x,0,m.z);c.updateMatrixWorld();
  for(const o of scene.children)if(o.visible&&o!==world&&!o.isLight){o.visible=false;vis.push(o)}
  const bg=scene.background,gv=m.g.visible;scene.background=null;m.g.visible=false;renderer.setRenderTarget(RISE.rt);renderer.render(scene,c);renderer.setRenderTarget(null);scene.background=bg;m.g.visible=gv;for(const o of vis)o.visible=true}
function riseTick(dt){const R0=RISE,m=R0.m;if(!m)return;R0.t-=dt;m.sx=0;
  if(R0.st===0){R0.next-=dt;if(R0.next>0)return;
    // vyberá sa miesto, pri ktorom sa práve niečo deje, ale nie vždy to isté
    const near=q=>Math.min(...alive().map(p=>Math.hypot(p.x-q[0],p.z-q[1]))),c=L.rise.map(q=>[q,Math.min(20,near(q))+Math.random()*16-(q[0]===m.x&&q[1]===m.z?-30:0)]).sort((a,b)=>a[1]-b[1]);
    [m.x,m.z]=c[0][0];riseTop();riseTo(0.14);ZV.play('zem',m,{vary:0});R0.st=1;R0.t=RISE_SHAKE;R0.d=0;ringFx(m.x,0,m.z,'#ffb03a',4.6,0.8);return}
  if(R0.st===1||R0.st===4){m.sx=Math.sin(R0.t*52)*0.13;R0.d-=dt;if(R0.d<=0){R0.d=0.14;const a=Math.floor(Math.random()*4)*Math.PI/2,u=(Math.random()-0.5)*5;dust(m.x+Math.cos(a)*2.6+Math.sin(a)*u,0,m.z+Math.sin(a)*2.6+Math.cos(a)*u,0.6)}
    if(R0.t<=0)R0.st=R0.st===1?2:5}
  else if(R0.st===2){m.ty=Math.min(RISE_H,m.y+dt*Math.min(8,2+m.y*2));if(m.ty>=RISE_H){R0.st=3;R0.t=RISE_HOLD}}
  else if(R0.st===3){if(R0.t<=0){R0.st=4;R0.t=0.9}}
  else if(R0.st===5){m.ty=m.y-dt*7;if(m.ty<=0){riseTo(-3);R0.st=0;R0.next=11+Math.random()*8}}
  // blikajúci obrys ukazuje, kde sa zem dvihne
  if(R0.warn){R0.warn.visible=R0.st===1;R0.warn.material.opacity=0.55+0.45*Math.sin(R0.t*16)}
  // čo na ňom leží, ide s ním
  for(const o of [...items,...traps])if(Math.abs(o.x-m.x)<2.7&&Math.abs(o.z-m.z)<2.7){const y=Math.max(0,m.ty);o.g.position.y+=y-o.y;o.y=y}}
// body siete, ktoré práve zaberá vysunutý kus zeme
function riseBlk(n){const m=RISE.m;return !!m&&RISE.st>0&&n.y<m.y-0.5&&Math.abs(n.x-m.x)<3.1&&Math.abs(n.z-m.z)<3.1}
// sotenie: strčí najbližšieho hráča pred sebou o kúsok; nakazený ním nakazí zdravého
const PUSH_A=0.36;
function push(p){
  if(p.pcd>0||p.frz>0||p.trap>0||p.lad)return false;
  p.pcd=PUSH_CD;p.hitA=0;p.pushA=PUSH_A;evt(p,'swing');
  let best=null,bd=1e9;
  for(const q of players.values()){if(q===p)continue;const dx=q.x-p.x,dz=q.z-p.z,d0=Math.hypot(dx,dz),d=d0+(p.inf&&q.inf?10:0);if(q.out||d0>PUSH_R||Math.abs(q.y-p.y)>2.2)continue;
    const front=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/(d0||1);if(d0>1.3&&front<0.2)continue;if(d<bd){bd=d;best=q}}
  if(!best)return false;
  const dx=best.x-p.x,dz=best.z-p.z,d=Math.hypot(dx,dz)||1,k=best.shd>0?5:9;
  if(p.inf&&!best.inf&&infect(p,best))ringFx(best.x,best.y+0.6,best.z,TOX,1.6,0.35);
  best.vx=dx/d*k;best.vz=dz/d*k;best.vy=4.5;best.onGround=false;best.ko=0.3;best.lad=null;evt(best,'hit');ZV.play('sotenie',best);dust(best.x,best.y,best.z,0.4);return true;
}
// tlačidlo ÚDER (len v strieľačke): jedno ťuknutie = jeden úder, podržané bije stále rovnakým tempom
function punchBtn(p,go){if(p.in.hc!==p.hcSeen){p.hcSeen=p.in.hc;p.hbuf=0.25}if((p.hbuf>0||p.in.hh)&&p.hcd<=0){p.hbuf=0;go()}}

// ================= MÓDY: Podlaha je láva a Ovocná strieľačka =================
const TEAM_C=['#ff4a4a','#3a9aff'],TEAM_N=['Červení','Modrí'];
function isShoot(){return SET.mode==='ffa'||SET.mode==='tim'}
function alive(){return [...players.values()].filter(p=>!p.out)}
function foeOf(p,q){return q!==p&&!q.out&&!q.dead&&!(SET.mode==='tim'&&p.team===q.team)}
// lúč proti svetu (bedne, steny; zábradlia a ploty ignoruje) – vráti vzdialenosť po prvú prekážku
function rayWorld(ox,oy,oz,dx,dy,dz,max){
  let best=max;if(dy<-1e-4){const t=-oy/dy;if(t>0&&t<best)best=t}
  for(const b of L.boxes){if(b.kind==='rail'||b.kind==='fence')continue;
    let t0=0,t1=best;const o=[ox,oy,oz],d=[dx,dy,dz],lo=[b.x0,b.y0,b.z0],hi=[b.x1,b.y1,b.z1];let ok=true;
    for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-6){if(o[a]<lo[a]||o[a]>hi[a]){ok=false;break}continue}
      let ta=(lo[a]-o[a])/d[a],tb=(hi[a]-o[a])/d[a];if(ta>tb){const x=ta;ta=tb;tb=x}if(ta>t0)t0=ta;if(tb<t1)t1=tb;if(t0>t1){ok=false;break}}
    if(ok&&t0<best)best=t0}
  return best;
}
function rayPlayer(q,ox,oy,oz,dx,dy,dz){const r=0.85;let t0=0,t1=1e9;const o=[ox,oy,oz],d=[dx,dy,dz],lo=[q.x-r,q.y,q.z-r],hi=[q.x+r,q.y+(q.dead?1.2:3.0),q.z+r];
  for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-6){if(o[a]<lo[a]||o[a]>hi[a])return 1e9;continue}let ta=(lo[a]-o[a])/d[a],tb=(hi[a]-o[a])/d[a];if(ta>tb){const x=ta;ta=tb;tb=x}if(ta>t0)t0=ta;if(tb<t1)t1=tb;if(t0>t1)return 1e9}return t0}
function los(p,q){const ox=p.x,oy=p.y+2,oz=p.z,dx=q.x-ox,dy=q.y+1.6-oy,dz=q.z-oz,d=Math.hypot(dx,dy,dz)||1;return rayWorld(ox,oy,oz,dx/d,dy/d,dz/d,d)>=d-0.4}

// ---------- strieľačka ----------
// žiadne prebíjanie: p.mag = zostávajúce náboje (pri laseri sekundy lúča); keď dôjdu, zbraň zmizne a hráč bojuje päsťami
const WD={noz:{melee:250,rate:0.42},pistol:{dmg:14.3,rate:0.3,ammo:30,spr:0.03,rng:45},smg:{dmg:6.9,rate:0.09,auto:1,ammo:30,spr:0.09,rng:44,cone:1.02,far:14},
  rifle:{dmg:9,rate:0.12,auto:1,ammo:30,spr:0.045,rng:48},shotgun:{dmg:9.2,pel:8,rate:0.9,ammo:13,spr:0.17,rng:20},sniper:{dmg:70,rate:1.4,ammo:10,spr:0,rng:95},
  bazuka:{dmg:80,rate:1.5,ammo:5,proj:'rocket',splash:4.95,rng:72,cone:1.26},plasma:{dmg:17,rate:0.22,auto:1,ammo:30,proj:'plasma',spr:0.03,rng:50},
  granat:{dmg:71.3,rate:0.75,ammo:7,proj:'gren',splash:4.62,rng:48,cone:0.94},pulse:{dmg:84,rate:0.9,ammo:5,proj:'pulse',splash:3.74,rng:72,cone:1.26},
  glove:{ammo:3,rng:7},laser:{dps:75,ammo:5,beam:1,auto:1,rng:70},grenade:{dmg:75,rate:0.8,ammo:3,proj:'hgren',splash:5.5,rng:30}};
const W_TIER={noz:0,pistol:1,grenade:1.5,smg:2,rifle:2,shotgun:2,sniper:2,plasma:2,granat:3,bazuka:3,pulse:4,laser:4};
const GROUND_W=[['pistol',2.2],['smg',2.2],['rifle',2.1],['shotgun',1.9],['sniper',1.2],['noz',0.7],['bazuka',1],['granat',1.1],['grenade',1.5],['pulse',0.75],['laser',0.65]];
const FIST=10,AIM_CONE=0.78,BOT_CONE=1.6,AIM_ERR=0.0245;const chests=[],pickups=[],projs=[],beams=new Map();
const ammoTxt=(w,n)=>!w?'':WD[w].melee?'∞':WD[w].beam?n.toFixed(1).replace('.',',')+' s':String(Math.ceil(n));
function giveW(p,w,n){const W=WD[w];n??=W.ammo||0;if(p.w===w&&W.ammo)p.mag=Math.min(W.ammo*2,p.mag+n);else{p.w=w;p.mag=n}p.res=0;p.rl=0}
function canTakeW(p,w){if(!p.w||p.w===w)return true;const W=WD[p.w];if(!W.melee&&p.mag<=0)return true;return W_TIER[w]>W_TIER[p.w]}
function emptyW(p){if(p.w&&!WD[p.w].melee&&p.mag<=0){p.w=null;p.mag=0}}
function aimTarget(p,rng,cone){let best=null,bs=1e9;for(const q of players.values()){if(!foeOf(p,q))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>rng)continue;
  let a=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-p.yaw),Math.cos(Math.atan2(dx,dz)-p.yaw)));if(d>3&&a>cone)continue;if(!los(p,q))continue;const sc=d+a*7;if(sc<bs){bs=sc;best=q}}return best}
function tracerFx(ax,ay,az,bx,by,bz,col,r=0.06){const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz);if(l<0.1)return;const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.4,l,5),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(2.4),transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.position.set(ax+dx/2,ay+dy/2,az+dz/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/l,dy/l,dz/l));scene.add(m);fxs.push({m,t:0,life:0.12,kind:'line'})}
function sparkFx(x,y,z,col,n=6){const mt=new THREE.SpriteMaterial({map:dotTex(),color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});for(let i=0;i<n;i++){const s=new THREE.Sprite(mt.clone());s.position.set(x,y,z);s.scale.setScalar(0.5);scene.add(s);const a=Math.random()*7;fxs.push({m:s,t:0,life:0.3,kind:'dust',vx:Math.cos(a)*6,vz:Math.sin(a)*6,k:0.3})}}
function dmgP(q,amt,dx,dz,a,kn,quiet){
  if(q.out||q.dead||q.inv>0||phase!=='play')return;if(a&&a!==q&&SET.mode==='tim'&&a.team===q.team)return;
  let r=amt;if(q.ar>0){const u=Math.min(q.ar,r);q.ar-=u;r-=u}q.hp-=r;q.hurt=0.35;if(!quiet)evt(q,'hit');
  const k=kn??Math.min(13,2.5+amt*0.2),d=Math.hypot(dx,dz)||1;q.vx+=dx/d*k;q.vz+=dz/d*k;if(k>5){q.vy=Math.max(q.vy,3+k*0.35);q.onGround=false;q.lad=null}q.ko=Math.max(q.ko,Math.min(0.3,amt*0.005));
  if(q.hp<=0){q.hp=0;q.lives--;q.dead=true;q.deadT=2.8;q.vy=Math.max(q.vy,7);q.onGround=false;q.lad=null;q.rl=0;evt(q,'die');dropW(q);
    if(a&&a!==q){a.score++;a.kills++}}
}
function melee(p,dmg){p.hcd=HIT_CD;p.fcd=Math.max(p.fcd,HIT_CD);p.hitA=0.3;p.hitN++;p.pushA=0;evt(p,'swing');if(p.w==='noz')ZV.play('noz',p);let best=null,bd=1e9;
  for(const q of players.values()){if(!foeOf(p,q))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>2.9||Math.abs(q.y-p.y)>2.2)continue;const f=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/(d||1);if(d>1.3&&f<0.2)continue;if(d<bd){bd=d;best=q}}
  if(best){dmgP(best,dmg,best.x-p.x,best.z-p.z,p,4);sparkFx(best.x,best.y+1.8,best.z,'#ffffff',5)}}
// far: od tejto vzdialenosti sa rozptyl zužuje, aby samopal trafil aj ďaleko
// smer streľby: autoaim má obmedzený uhol a nie je úplne presný (malá náhodná chyba)
function aimDir(p,W){const bot=p.bot,tg=aimTarget(p,W.rng,bot?BOT_CONE:W.cone||AIM_CONE);if(tg)p.yaw=Math.atan2(tg.x-p.x,tg.z-p.z);
  const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),ox=p.x+fx*1.4,oy=p.y+1.95,oz=p.z+fz*1.4;
  let dx=fx,dy=0,dz=fz;if(tg){const ax=tg.x-ox,ay=tg.y+1.5-oy,az=tg.z-oz,d=Math.hypot(ax,ay,az);dx=ax/d;dy=ay/d;dz=az/d}
  const e=tg?(bot?(bot.diff==='mid'?0.13:0.06):AIM_ERR):0;dx+=(Math.random()-0.5)*2*e;dy+=(Math.random()-0.5)*e;dz+=(Math.random()-0.5)*2*e;const l=Math.hypot(dx,dy,dz);
  return {tg,ox,oy,oz,dx:dx/l,dy:dy/l,dz:dz/l,fx,fz}}
// raketa a pulz: miera do stredu súpera s predstihom podľa jeho behu; strela letí rovno, takže zmenou smeru sa dá uhnúť
const PROJ_V={rocket:30,pulse:38,plasma:40},PROJ_HIT={pulse:1.8,rocket:1.5}; // PROJ_HIT: ako blízko musí strela preletieť, aby zasiahla
function aimProj(p,W){
  const tg=!p.bot&&aimTarget(p,W.rng,W.cone);if(!tg)return aimDir(p,W);
  const sp=PROJ_V[W.proj],aim=t=>[tg.x+tg.vx*t,tg.y+1.5,tg.z+tg.vz*t];let T=Math.hypot(tg.x-p.x,tg.z-p.z)/sp,a=aim(T);T=Math.hypot(a[0]-p.x,a[2]-p.z)/sp;
  let fx,fz,ox,oz,dx,dy,dz,l;const oy=p.y+1.95;
  // keď predstihu stojí v ceste prekážka, mieri sa bližšie k tomu, kde je súper teraz
  for(const k of [1,0.6,0.25,0]){a=aim(T*k);p.yaw=Math.atan2(a[0]-p.x,a[2]-p.z);fx=Math.sin(p.yaw);fz=Math.cos(p.yaw);ox=p.x+fx*1.4;oz=p.z+fz*1.4;dx=a[0]-ox;dy=a[1]-oy;dz=a[2]-oz;l=Math.hypot(dx,dy,dz)||1;
    let free=true;for(let s=0;s<l-1&&free;s+=0.4)free=!projHit({x:ox+dx/l*s,y:oy+dy/l*s,z:oz+dz/l*s});if(free)break}
  return {tg,ox,oy,oz,dx:dx/l,dy:dy/l,dz:dz/l,fx,fz}}
function fire(p){
  if(p.fcd>0||p.dead||p.frz>0)return;const W=WD[p.w];
  if(!W)return melee(p,FIST);if(W.melee)return melee(p,W.melee);if(W.beam)return;
  if(p.mag<=0){emptyW(p);return melee(p,FIST)}
  p.mag--;p.fcd=W.rate;p.flashT=0.07;p.fireA=0.1;evt(p,'shot');ZV.play(p.w==='grenade'?'hodgranat':p.w,p);
  const A=W.proj==='rocket'||W.proj==='pulse'?aimProj(p,W):aimDir(p,W),{ox,oy,oz,fx,fz}=A;let bdx=A.dx,bdy=A.dy,bdz=A.dz;
  if(W.proj){
    if(W.proj==='gren'||W.proj==='hgren'){// oblúk: granát dopadne zhruba na cieľ
      const d=A.tg?Math.min(W.rng,Math.hypot(A.tg.x-ox,A.tg.z-oz)):(W.proj==='hgren'?13:20);let sp=W.proj==='hgren'?15:21,hz=Math.hypot(bdx,bdz)||1;const tt=Math.max(0.35,d/sp);
      // granátomet mieri tam, kde bude bežiaci súper pri dopade
      if(W.proj==='gren'&&A.tg&&!p.bot){const lx=A.tg.x+A.tg.vx*tt*0.45-ox,lz=A.tg.z+A.tg.vz*tt*0.45-oz;sp=Math.hypot(lx,lz)/tt;bdx=lx;bdz=lz;hz=Math.hypot(lx,lz)||1}
      const vy=Math.min(16,(A.tg?A.tg.y+0.5-oy:-oy)/tt+0.5*GREN_G*tt);bdx=bdx/hz*sp;bdz=bdz/hz*sp;
      const g=W.proj==='hgren'?grenadeModel():grenShellModel();g.position.set(ox,oy,oz);scene.add(g);
      const s={type:W.proj,owner:p,x:ox,y:oy,z:oz,vx:bdx,vy,vz:bdz,g,t:0,dmg:W.dmg,splash:W.splash,fuse:W.proj==='hgren'?5:0};projs.push(s);
      if(W.proj==='hgren'){s.tag=fuseTag();scene.add(s.tag);}}
    else{const sp=PROJ_V[W.proj];const g=W.proj==='rocket'?rocketModel():W.proj==='pulse'?pulseModel():plasmaModel();g.position.set(ox,oy,oz);scene.add(g);
      projs.push({type:W.proj,owner:p,x:ox,y:oy,z:oz,vx:bdx*sp,vy:bdy*sp,vz:bdz*sp,g,t:0,dmg:W.dmg,splash:W.splash||0});g.lookAt(ox+bdx,oy+bdy,oz+bdz);
      if(W.proj==='rocket'||W.proj==='pulse'){p.vx-=fx*5;p.vz-=fz*5}}}
  else{const spr=(W.spr||0)*1.5*(W.far&&A.tg?Math.min(1,W.far/Math.hypot(A.tg.x-ox,A.tg.z-oz)):1);for(let i=0;i<(W.pel||1);i++){
    let dx=bdx+(Math.random()-0.5)*2*spr,dy=bdy+(Math.random()-0.5)*spr,dz=bdz+(Math.random()-0.5)*2*spr;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    let tw=rayWorld(ox,oy,oz,dx,dy,dz,W.rng),hitQ=null;
    for(const q of players.values()){if(!foeOf(p,q))continue;const t=rayPlayer(q,ox,oy,oz,dx,dy,dz);if(t<tw){tw=t;hitQ=q}}
    tracerFx(ox,oy,oz,ox+dx*tw,oy+dy*tw,oz+dz*tw,p.w==='sniper'?'#9ae8ff':'#ffe070',p.w==='sniper'?0.09:0.05);
    if(hitQ){const fall=W.pel?Math.max(0.4,1-tw/W.rng):1;dmgP(hitQ,W.dmg*fall,dx,dz,p);sparkFx(ox+dx*tw,oy+dy*tw,oz+dz*tw,'#ff6a4a',4)}else if(tw<W.rng-0.1)sparkFx(ox+dx*tw,oy+dy*tw,oz+dz*tw,'#ffe8a0',3)}}
  if(p.mag<=0)emptyW(p);
}
// laserové delo: kým držíš STRIEĽAJ, páli súvislý lúč (spolu 5 s)
const _bm={};function beamMesh(){const g=new THREE.Group();_bm.c||=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd0e0').multiplyScalar(2.2),transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending});
  _bm.o||=new THREE.MeshBasicMaterial({color:new THREE.Color('#ff2a6a').multiplyScalar(2),transparent:true,opacity:0.45,depthWrite:false,blending:THREE.AdditiveBlending});
  const core=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1,8),_bm.c),glow=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,1,10),_bm.o);g.add(core,glow);scene.add(g);return g}
function laserTick(p,dt,on){let b=beams.get(p);
  if(!on){if(b)b.g.visible=false;return}
  if(!b){b={g:beamMesh(),acc:0};beams.set(p,b)}
  const A=aimDir(p,WD.laser);let tw=rayWorld(A.ox,A.oy,A.oz,A.dx,A.dy,A.dz,WD.laser.rng),hq=null;
  for(const q of players.values()){if(!foeOf(p,q))continue;const t=rayPlayer(q,A.ox,A.oy,A.oz,A.dx,A.dy,A.dz);if(t<tw){tw=t;hq=q}}
  b.g.visible=true;b.g.position.set(A.ox+A.dx*tw/2,A.oy+A.dy*tw/2,A.oz+A.dz*tw/2);b.g.scale.set(1,tw,1);b.g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(A.dx,A.dy,A.dz));
  b.g.children[1].scale.x=b.g.children[1].scale.z=0.85+Math.random()*0.3;p.flashT=0.05;p.fireA=0.05;
  b.acc+=dt;if(b.acc>=0.1){if(hq)dmgP(hq,WD.laser.dps*b.acc,A.dx,A.dz,p,1.5,Math.random()<0.7);b.acc=0;sparkFx(A.ox+A.dx*tw,A.oy+A.dy*tw,A.oz+A.dz*tw,'#ff4a8a',3)}
  p.mag=Math.max(0,p.mag-dt);if(p.mag<=0){b.g.visible=false;emptyW(p)}}
let _rk=null,_pl=null,_pu=null,_gr=null;const GREN_G=22;
function rocketModel(){const g=new THREE.Group();_rk||=[new THREE.MeshStandardMaterial({color:'#e8e8f0',metalness:0.4,roughness:0.3}),new THREE.MeshStandardMaterial({color:'#e8402a',roughness:0.4})];
  const b=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.18,0.9,10),_rk[0]);b.rotation.x=Math.PI/2;g.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry(0.18,0.45,10),_rk[1]);n.rotation.x=Math.PI/2;n.position.z=0.65;g.add(n);
  const f=muzzleFlash();f.rotation.y=Math.PI;f.position.z=-0.55;g.add(f);return g}
function plasmaModel(){_pl||=new THREE.MeshBasicMaterial({color:new THREE.Color('#d080ff').multiplyScalar(2.6)});const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32,12,10),_pl));
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:'#c060ff',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.set(2,2,1);g.add(s);return g}
function pulseModel(){_pu||=new THREE.MeshBasicMaterial({color:new THREE.Color('#7ae8ff').multiplyScalar(2.6)});const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.SphereGeometry(0.55,14,12),_pu));
  for(const r of [0.9,1.25]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,0.07,6,24),_pu);g.add(t)}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:'#3ac8ff',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.set(3.6,3.6,1);g.add(s);return g}
function grenShellModel(){_gr||=new THREE.MeshStandardMaterial({color:'#5a7a2a',roughness:0.4,metalness:0.3});const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CapsuleGeometry(0.18,0.3,4,10),_gr);b.rotation.x=Math.PI/2;g.add(b);
  const r=new THREE.Mesh(new THREE.TorusGeometry(0.19,0.04,6,14),new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd23a').multiplyScalar(1.6)}));g.add(r);return g}
function grenadeModel(){const g=weaponModel('grenade');g.scale.setScalar(0.8);return g}
function fuseTag(){const c=document.createElement('canvas');c.width=c.height=64;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,fog:false,toneMapped:false,transparent:true}));s.scale.set(1.3,1.3,1);s.userData.c=c;s.userData.n=-1;s.renderOrder=20;return s}
function drawFuse(s,n){if(s.userData.n===n)return;s.userData.n=n;const c=s.userData.c,x=c.getContext('2d');x.clearRect(0,0,64,64);x.fillStyle='#1a1030';x.strokeStyle='#ff7a2a';x.lineWidth=6;x.beginPath();x.arc(32,32,27,0,7);x.fill();x.stroke();
  x.fillStyle='#fff';x.font='900 34px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),32,34);s.material.map.needsUpdate=true}
function boom(x,y,z,owner,dmg,r,col='#ffa030'){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(2),transparent:true,opacity:0.8,depthWrite:false,blending:THREE.AdditiveBlending}));m.position.set(x,y,z);scene.add(m);blasts.push({m,t:0,r});
  sparkFx(x,y,z,col,12);dust(x,y,z,1);ZV.play('vybuch',{x,z});
  for(const q of players.values()){if(q.out||q.dead)continue;const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,q.y+1.4-y,dz);if(d>r)continue;const k=1-d/r;
    if(q===owner){q.vx+=dx/(d||1)*14*k;q.vz+=dz/(d||1)*14*k;q.vy=Math.max(q.vy,13*k);q.onGround=false;if(q.inv<=0&&dmg>60)dmgP(q,dmg*0.25*k,dx||0.01,dz,null,0);continue}
    if(los({x,y:y-2+0.3,z},q)||d<1.8)dmgP(q,dmg*(0.35+0.65*k),dx||0.01,dz,owner,6+14*k)}
}
// zbrane ležia na zemi: model v bubline a nad ním emoji, názov a počet nábojov – hráč vidí, čo berie
const _wb={};function wBadge(w,n){const key=(window.Lang?.cur||'')+w+(n===undefined?'':':'+ammoTxt(w,n));if(_wb[key])return _wb[key];const c=document.createElement('canvas');c.width=300;c.height=112;const x=c.getContext('2d'),col=WEAPONS[w].col;
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const nm=T(WEAPONS[w].name.replace('Útočná puška','Puška').replace('Laserové delo','Laser').replace('Plazmová puška','Plazma').replace('Boxerská rukavica','Rukavica')),F=s=>`800 ${s}px 'Baloo 2',system-ui,sans-serif`;
  x.fillStyle='#24124aee';x.strokeStyle=col;x.lineWidth=9;x.beginPath();x.roundRect(6,6,288,100,30);x.fill();x.stroke();
  let s=36;x.font=F(s);while(x.measureText(nm).width>172&&s>18)x.font=F(--s);x.textBaseline='middle';x.fillStyle='#fff';x.fillText(nm,108,40);
  x.fillStyle='#ffd23a';x.font=F(34);x.fillText(n!==undefined?ammoTxt(w,n):w==='noz'?'∞':w==='laser'?T('5 s lúč'):w==='grenade'?'3 · 5 s':String(WD[w].ammo),108,79);
  const i=pic('w_'+w);i.onload=()=>{x.drawImage(i,16,14,86,86);t.needsUpdate=true};return _wb[key]=t}
function pickW(){let r=Math.random()*GROUND_W.reduce((a,c)=>a+c[1],0);for(const [k,v] of GROUND_W){r-=v;if(r<=0)return k}return 'pistol'}
// at = miesto a počet nábojov zbrane, ktorú stratil zabitý hráč; inak nová zbraň na náhodnom mieste
function spawnChest(w,at){const n=at||spawnSpot(n=>n.tag!=='riser'&&!chests.some(c=>Math.hypot(c.x-n.x,c.z-n.z)<8));if(!n)return;w||=pickW();const col=WEAPONS[w].col;
  const g=new THREE.Group();g.position.set(n.x,n.y,n.z);scene.add(g);
  const hold=new THREE.Group();hold.position.y=1.25;g.add(hold);const wm=weaponModel(w);wm.scale.setScalar(w==='bazuka'?0.75:w==='grenade'?1.4:1);wm.rotation.y=Math.PI/2;hold.add(wm);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.95,1.2,32),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.8,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=0.06;g.add(ring);
  const bd=new THREE.Sprite(new THREE.SpriteMaterial({map:wBadge(w,at?.mag),depthWrite:false,fog:false,toneMapped:false,transparent:true}));bd.scale.set(4.0,1.493,1);bd.position.y=3.3;g.add(bd);
  chests.push({x:n.x,y:n.y,z:n.z,g,hold,ring,w,t:0,mag:at?.mag})}
function dropW(q){const w=q.w,mag=q.mag;q.w=null;q.mag=0;if(!w||(!WD[w].melee&&mag<=0))return;
  const old=chests.filter(c=>c.mag!==undefined);if(old.length>=12)removeObj(chests,old[0]);spawnChest(w,{x:q.x,y:groundAt(L,q.x,q.z,q.y+0.5),z:q.z,mag})}
function spawnPickup(){const n=spawnSpot(n=>!pickups.some(c=>Math.hypot(c.x-n.x,c.z-n.z)<8));if(!n)return;const type=Math.random()<0.5?'ar':'hp';const g=new THREE.Group();g.position.set(n.x,n.y+1.3,n.z);scene.add(g);
  const pm=pickupModel(type);pm.scale.setScalar(type==='ar'?0.95:0.9);g.add(pm);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.8,1.0,28),new THREE.MeshBasicMaterial({color:type==='ar'?'#4ab8ff':'#ff4a6a',transparent:true,opacity:0.8,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=-1.2;g.add(ring);
  pickups.push({type,x:n.x,y:n.y,z:n.z,g,t:0})}
function spawnFar(p){let best=null,bs=-1e9;const foes=[...players.values()].filter(q=>q!==p&&!q.out&&!q.dead&&(SET.mode!=='tim'||q.team!==p.team));
  for(let i=0;i<60;i++){const n=L.nav[Math.floor(Math.random()*L.nav.length)];if(!n.reach||n.y>12||n.tag==='ladder'||n.tag==='ladtop'||n.tag==='ramp')continue;
    let sc=foes.length?Math.min(...foes.map(q=>Math.hypot(q.x-n.x,q.z-n.z))):Math.random()*10;if(SET.mode==='tim')sc-=Math.abs(n.x-((p.team?1:0)?L.B.x1-10:L.B.x0+10))*0.5;sc=Math.min(sc,40)+Math.random()*4;if(sc>bs){bs=sc;best=n}}
  return best||L.spawns[0]}
function projHit(s){if(s.y<0.05||s.x<L.B.x0||s.x>L.B.x1||s.z<L.B.z0||s.z>L.B.z1)return 'w';
  for(const b of L.boxes){if(b.kind==='rail'||b.kind==='fence')continue;if(s.x>b.x0&&s.x<b.x1&&s.z>b.z0&&s.z<b.z1&&s.y>b.y0&&s.y<b.y1)return b}return null}
function updateShoot(dt,t){
  if(phase==='play'){
    const want=Math.max(6,Math.ceil(alive().length*2.3));nextItem-=dt;if(nextItem<=0){nextItem=WEAPON_T;if(chests.filter(c=>c.mag===undefined).length<want)spawnChest()}
    nextTrap-=dt;if(nextTrap<=0){nextTrap=9+Math.random()*5;if(pickups.length<3)spawnPickup()}
  }
  for(const p of players.values()){
    if(p.out){laserTick(p,dt,false);continue}
    if(p.dead){laserTick(p,dt,false);p.deadT-=dt;p.in.wx=p.in.wz=0;if(p.deadT<=0){if(p.lives<=0){p.out=true;p.outAt=++outN;p.dead=false}else{const n=spawnFar(p);Object.assign(p,{x:n.x,y:n.y||0,z:n.z,vx:0,vy:0,vz:0,dead:false,hp:100,ar:0,inv:2,ko:0,lad:null,w:null,mag:0});}}continue}
    if(phase!=='play'){laserTick(p,dt,false);continue}
    if(p.in.uc!==p.ucSeen){p.ucSeen=p.in.uc;p.fbuf=0.22}
    punchBtn(p,()=>{if(p.frz<=0)melee(p,FIST)});
    if(p.in.pc!==p.pcSeen){p.pcSeen=p.in.pc;push(p)}
    const W=WD[p.w];
    if(W&&W.beam)laserTick(p,dt,(p.in.fh||p.fbuf>0)&&p.mag>0&&p.frz<=0);
    else{laserTick(p,dt,false);if((p.fbuf>0||((!W||W.auto||W.melee)&&p.in.fh))&&p.fcd<=0){p.fbuf=0;fire(p)}}
    for(const c of [...chests])if(c.t>0.5&&Math.hypot(c.x-p.x,c.z-p.z)<2&&Math.abs(c.y-p.y)<2.4&&canTakeW(p,c.w)){
      giveW(p,c.w,c.mag);evt(p,'item');ringFx(c.x,c.y,c.z,WEAPONS[c.w].col,2.5,0.5);removeObj(chests,c);}
    for(const c of [...pickups])if(Math.hypot(c.x-p.x,c.z-p.z)<1.8&&Math.abs(c.y-p.y)<2.4){if(c.type==='ar'){if(p.ar>=100)continue;p.ar=Math.min(100,p.ar+50)}else{if(p.hp>=100)continue;p.hp=Math.min(100,p.hp+40)}evt(p,'item');ringFx(c.x,c.y,c.z,c.type==='ar'?'#4ab8ff':'#ff4a6a',2,0.4);removeObj(pickups,c)}
  }
  for(const c of chests){c.t+=dt;c.hold.rotation.y+=dt*1.4;c.hold.position.y=1.25+Math.sin(t*3+c.x)*0.18;c.ring.material.opacity=0.55+Math.sin(t*5)*0.25}
  for(const c of pickups){c.t+=dt;c.g.children[0].rotation.y+=dt*1.5;c.g.children[0].position.y=Math.sin(t*3+c.x)*0.2}
  for(const s of [...projs]){s.t+=dt;const px=s.x,py=s.y,pz=s.z;
    if(s.type==='gren'||s.type==='hgren')s.vy-=GREN_G*dt;
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.g.position.set(s.x,s.y,s.z);
    if(s.type==='rocket'&&Math.random()<0.6){const m=new THREE.Sprite(dustM.clone());m.material.map=dotTex();m.position.set(s.x,s.y,s.z);m.scale.setScalar(0.6);scene.add(m);fxs.push({m,t:0,life:0.6,kind:'dust',vx:0,vz:0,k:1})}
    if(s.type==='hgren'){// ručný granát sa odráža a vybuchne po 5 s
      if(!s.snd&&s.t>=s.fuse-1.85)s.snd=ZV.play('knot',s,{vary:0})||1;s.g.rotation.x+=dt*6;const h=projHit(s);if(h){s.x=px;s.y=py;s.z=pz;if(h==='w'&&(s.y<0.3)){s.vy=Math.abs(s.vy)*0.35;s.vx*=0.6;s.vz*=0.6;s.y=Math.max(0.05,s.y)}else if(h!=='w'&&py>=h.y1-0.05){s.vy=Math.abs(s.vy)*0.35;s.vx*=0.6;s.vz*=0.6}else{s.vx*=-0.4;s.vz*=-0.4}
        if(Math.abs(s.vy)<1.2)s.vy=Math.max(0,s.vy)}
      s.tag.position.set(s.x,s.y+1.2,s.z);drawFuse(s.tag,Math.max(1,Math.ceil(s.fuse-s.t)));
      if(s.t>=s.fuse){boom(s.x,s.y+0.3,s.z,s.owner,s.dmg,s.splash);scene.remove(s.g,s.tag);projs.splice(projs.indexOf(s),1)}continue}
    let hit=s.t>3.5?'w':projHit(s),hq=null;
    if(!hit)for(const q of players.values())if(foeOf(s.owner,q)&&Math.hypot(q.x-s.x,q.z-s.z)<(PROJ_HIT[s.type]||1)&&s.y>q.y&&s.y<q.y+3.1){hit=true;hq=q;break}
    if(hit){if(s.type==='rocket'||s.type==='gren')boom(px,py,pz,s.owner,s.dmg,s.splash,s.type==='gren'?'#c0ff40':'#ffa030');
      else if(s.type==='pulse'){boom(px,py,pz,s.owner,s.dmg,s.splash,'#3ac8ff');ringFx(px,Math.max(0,py-1.5),pz,'#3ac8ff',4,0.45)}
      else{if(hq)dmgP(hq,s.dmg,s.vx,s.vz,s.owner,5);sparkFx(s.x,s.y,s.z,'#d080ff',8)}scene.remove(s.g);projs.splice(projs.indexOf(s),1)}}
  // koniec: posledný (alebo posledný tím) nažive
  if(phase==='play'){const al=alive();
    if(SET.mode==='tim'){const tms=new Set(al.map(p=>p.team));if(tms.size<=1)endMode(al.length?[TEAM_N[al[0].team]+' vyhrali!']:['Remíza'],al.map(p=>p.name).join(', '),al.length?al[0].team:null)}
    else if(al.length<=1)endMode(al.length?['{n} vyhráva!',al[0].name]:['Remíza'],T('Posledný nažive'),null)}
}

// ---------- podlaha je láva ----------
const LV={t:0,ph:0,cells:[],order:[],next:0,sheet:-5,lim:1e9,inst:null,field:null,sheetM:null,dirty:false,lastOut:null};
const LAVA_CELL=4,LAVA_PH=[0,30,62,95,125],FAST=1.4,FASTBOX=1.75; // od fázy 4 sa boxy a stĺpy potápajú a vynárajú 1,75× rýchlejšie; fáza 5: všetky plošiny 1,4× rýchlejšie, plte sa striedajú a čo má na sebe hráča, to sa potápa
function lavaClear(){for(const k of ['inst','sheetM'])if(LV[k]){scene.remove(LV[k]);LV[k].geometry.dispose();LV[k].material.dispose();LV[k]=null}for(const o of lockOv)scene.remove(o.m);lockOv.length=0;
  for(const b of L.boxes)if(b.on){b.on.visible=true;b.off.visible=false}
  if(L.field)L.field.reset();
  for(const g of [...gloves]){g.m.gl=false;removeObj(gloves,g)}if(L.kit)kitReset(L.kit);wheelReset(L.wheels);LV.ks={};LV.fin=0;LV.sheet=-5;LV.lim=1e9;LV.cells=[]}
function lavaSetup(){
  lavaClear();const B=L.B,cells=[];
  for(let x=B.x0;x<B.x1-0.1;x+=LAVA_CELL)for(let z=B.z0;z<B.z1-0.1;z+=LAVA_CELL)cells.push({x:x+LAVA_CELL/2,z:z+LAVA_CELL/2,st:0,w:0});
  LV.cells=cells;LV.cols=Math.ceil((B.z1-B.z0-0.1)/LAVA_CELL);
  // poradie: od okrajov k stredu s náhodou
  LV.order=cells.map((c,i)=>[i,Math.min(c.x-B.x0,B.x1-c.x,c.z-B.z0,B.z1-c.z)+Math.random()*14]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);LV.oi=0;
  // jedna plocha s lávou: stav štvorcov je v malej textúre, okraje sú organické a kôrka žiari
  // pod ruskými kolesami je láva od začiatku
  for(const w of L.wheels)for(const c of cells)if(Math.abs(c.x-w.x)<w.R+1.4+LAVA_CELL/2-0.6&&Math.abs(c.z-w.z)<1.4+LAVA_CELL/2-0.2){c.st=1;c.w=3}
  LV.field=lavaField(L,LAVA_CELL,LV.cols);LV.inst=LV.field.mesh;if(LV.inst)scene.add(LV.inst);LV.dirty=true;lavaDraw();
  LV.sheetM=new THREE.Mesh(new THREE.BoxGeometry(B.x1-B.x0+(L.map==='lava'?60:0),24,B.z1-B.z0+(L.map==='lava'?50:0)).translate(0,-12,0),lavaMat(0.4));LV.sheetM.position.set((B.x0+B.x1)/2,-5,(B.z0+B.z1)/2);LV.sheetM.visible=false;scene.add(LV.sheetM);
  // vyššie poschodia sú zamknuté (červené pole) a odomykajú sa po fázach
  for(const b of L.boxes){if(!b.walk||b.kind==='rail'||b.mv||(b.y1<4.7&&!b.lock))continue;const w=b.x1-b.x0,d=b.z1-b.z0;if(w*d<1.2)continue;
    const lvl=b.lock||(b.y1>L.cap+0.1?3:b.y1>9.6?2:1),col=lvl===2?'#ff2f9a':'#ff4a74';const m=new THREE.Mesh(new THREE.BoxGeometry(w*0.96,1.4,d*0.96),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.2,depthWrite:false,fog:false,side:THREE.DoubleSide}));
    m.position.set((b.x0+b.x1)/2,b.y1+0.74,(b.z0+b.z1)/2);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:'#ff9ac0',transparent:true,opacity:0.75,fog:false})));
    const tg=new THREE.Sprite(tagM[(window.Lang?.cur||'')+lvl]||=phaseTag(lvl===3?'STOP':T('FÁZA {n}',{n:lvl+1})));tg.scale.set(3.3,0.88,1);tg.position.set(0,1.15,d*0.2);tg.renderOrder=9;m.add(tg);scene.add(m);lockOv.push({m,b,lvl})}
  LV.t=0;LV.ph=1;LV.next=3;LV.sheet=-5;LV.lim=4.7;LV.lastOut=null;
}
function lavaDraw(){if(!LV.dirty)return;LV.dirty=false;LV.field.set(LV.cells)}
const tagM={};
function cellAt(x,z){const i=Math.floor((x-L.B.x0)/LAVA_CELL)*LV.cols+Math.floor((z-L.B.z0)/LAVA_CELL);return LV.cells[i]}
function lockedBox(b){return !!(b&&b.lock&&LV.ph<=b.lock)}
function lavaUnsafe(x,y,z){if(y<LV.sheet+0.9)return 2;if(y<0.4){const c=cellAt(x,z);if(c&&c.st)return c.st}if(y>LV.lim+0.05)return 3;return 0}
function burn(p){p.vy=15;p.onGround=false;p.lad=null;p.burnT=0.9;dust(p.x,p.y,p.z,0.8);ZV.play('pad',p);if(p.inv>0)return;p.lives--;p.inv=1.6;evt(p,'hit');ringFx(p.x,p.y,p.z,'#ff7a1a',2.2,0.4);
  if(p.lives<=0){p.out=true;p.outAt=++outN;LV.lastOut=p;}}
function updateLava(dt,t){
  lavaU.t.value=t;if(LV.field)LV.field.tick(dt);
  if(phase!=='play')return;
  LV.t+=dt;const nph=LAVA_PH.filter(x=>LV.t>=x).length;
  if(nph!==LV.ph){LV.ph=nph;if(nph>=3)ZV.play('stupa',null,{vary:0});if(nph<4)LV.lim=nph===2?9.6:L.cap+2.9;
    if(nph===2)gloveSpawn();
    else if(nph===3){LV.sheet=0.02;LV.sheetM.visible=true}}
  for(const o of lockOv){const on=(o.lvl===1&&LV.ph<2)||(o.lvl===2&&LV.ph<3)||o.lvl===3;if(o.b.on&&o.m.visible!==on){o.b.on.visible=on;o.b.off.visible=!on}o.m.visible=on;if(on)o.m.material.opacity=0.17+0.06*Math.sin(t*4)}
  // štvorce: najprv výstraha, potom láva
  LV.next-=dt;if(LV.next<=0&&LV.ph<3){LV.next=2.0;const k=Math.ceil(LV.cells.length*0.04);for(let i=0;i<k&&LV.oi<LV.order.length;i++){const c=LV.cells[LV.order[LV.oi++]];if(!c.st){c.st=1;c.w=2.5}}LV.dirty=true}
  for(const c of LV.cells)if(c.st===1){c.w-=dt;if(c.w<=0){c.st=2;LV.dirty=true}}
  // hladina vystúpi nad všetky pevné plošiny a tam ostane; hrá sa na stĺpoch, pltiach a boxoch, nakoniec zaleje aj tie
  if(LV.ph>=3){const top=L.cap+(LV.fin>95?(LV.fin-95)*0.4:0);LV.sheet=Math.min(top,LV.sheet+(0.14+0.006*(LV.t-LAVA_PH[2]))*dt);if(LV.sheet>=L.cap)LV.fin+=dt;LV.sheetM.position.y=LV.sheetM.material.uniforms.top.value=LV.sheet}
  lavaDraw();gloveFloat(t);
  for(const p of players.values()){if(p.out)continue;
    if(p.in.pc!==p.pcSeen){p.pcSeen=p.in.pc;push(p)}gloveTick(p,dt);
    const c=p.y<0.4?cellAt(p.x,p.z):null;if(p.y<=LV.sheet+0.1||(c&&c.st===2&&p.y<0.35))burn(p);
    // zamknuté poschodie: elektrické pole ťa odhodí dole
    const sb=p.onGround&&p.zapT<=0?L.boxes.find(o=>o.walk&&Math.abs(o.y1-p.y)<0.1&&p.x>o.x0-0.4&&p.x<o.x1+0.4&&p.z>o.z0-0.4&&p.z<o.z1+0.4):null;
    if(p.onGround&&((p.y>LV.lim+0.05&&!sb?.mv?.wh)||lockedBox(sb))&&p.zapT<=0){let b=sb;
      let dx=-Math.sin(p.yaw),dz=-Math.cos(p.yaw);if(b){const e=[[p.x-b.x0,-1,0],[b.x1-p.x,1,0],[p.z-b.z0,0,-1],[b.z1-p.z,0,1]].sort((a,c)=>a[0]-c[0])[0];dx=e[1];dz=e[2]}
      p.vx=dx*11;p.vz=dz*11;p.vy=8;p.onGround=false;p.ko=0.45;p.zapT=0.6;p.lad=null;evt(p,'hit');ringFx(p.x,p.y,p.z,'#ff3a3a',1.8,0.3);}
  }
  const al=alive();if(al.length<=1&&players.size>=2){const w=al[0]||LV.lastOut;endMode(w?['{n} vyhráva!',w.name]:['Remíza'],T('Posledný nad lávou'),null)}
}
// ---------- výbava lávy: stĺpy, plte, výsuvné boxy a boxerská rukavica ----------
function kitUpdate(dt){if(phase!=='play')return;
  const on=new Set(),p5=Math.max(0,LV.t-LAVA_PH[4]);if(LV.ph>=5)for(const p of players.values())if(!p.out&&p.onGround){const m=standBox(p)?.mv;if(!m)continue;on.add(m);if(m.wh&&!m.wh.dip)m.wh.dip=WHEEL_DIP+holdT(p5)}
  wheelTick(L.wheels,LV.sheet,LV.fin,dt);
  kitTick(L.kit,{ph:LV.ph,t:LV.t,on,p5,box:LV.ph>=4?FASTBOX:1,all:LV.ph>=5?FAST:1,wheels:L.wheels,boxes:L.boxes,B:L.B,cap:L.cap,sheet:LV.sheet,fin:LV.fin,st:LV.ks,warn:m=>ringFx(m.x,Math.max(0,LV.sheet),m.z,'#ffe04a',3,0.9)},dt);kitSound()}
// zvuk podľa toho, čo sa s výbavou práve stalo: vynorenie, potopenie, blikanie plte pred zmiznutím
function kitSound(){for(const m of L.kit){const was=m.sst||0,bl=m.k==='raft'&&m.bl>0&&m.bl<1.6;if(m.st!==was){m.sst=m.st;if(m.k==='pop'&&m.st===2||m.k==='pil'&&was===2&&m.st===0)ZV.play('vynor',m);else if(m.k==='pop'&&m.st===3||m.k==='pil'&&m.st===2)ZV.play('potop',m)}if(bl&&!m.sbl)ZV.play('varuj',m,{vary:0});m.sbl=bl}}
const gloves=[],GLOVE_R=7;
// svetelný stĺp a žiara, aby bolo rukavicu vidieť z druhého konca mapy
const glowTex=(()=>{let t=null;return ()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,4,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(0.45,'rgba(120,240,255,.9)');q.addColorStop(1,'rgba(30,170,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return t=new THREE.CanvasTexture(c)}})();
const beamTex=(()=>{let t=null;return ()=>{if(t)return t;const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),im=g.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4,k=Math.max(0,1-Math.abs(x-31.5)/32);im.data[i]=130;im.data[i+1]=240;im.data[i+2]=255;im.data[i+3]=255*k*k*Math.pow(y/127,1.3)}g.putImageData(im,0,0);return t=new THREE.CanvasTexture(c)}})();
// po prvej fáze: na stupienkoch v strede mapy je toľko rukavíc, koľko je hráčov; podlaha okolo sa zmení na lávu
function gloveSpawn(){const ped=L.kit.filter(m=>m.k==='ped'),n=Math.min(alive().length,ped.length);
  for(const c of LV.cells)if(!c.st&&ped.some(m=>Math.hypot(m.x-c.x,m.z-c.z)<6)){c.st=1;c.w=2.5;LV.dirty=true}
  for(const m of ped.slice(0,n)){const g=new THREE.Group();scene.add(g);const h=weaponModel('glove');h.scale.setScalar(2.1);g.add(h);
    const sp=(map,w,y,o,ro)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,opacity:o,depthWrite:false,fog:false,toneMapped:false}));q.scale.set(w,y,1);q.renderOrder=ro;g.add(q);return q};
    const glow=sp(glowTex(),5.4,5.4,0.95,3),beam=sp(beamTex(),3.4,13,1,2);glow.position.y=1.7;beam.position.y=6.5;m.gl=true;gloves.push({m,g,h,glow})}}
// rukavica sa vznáša nad stupienkom; keď stupienky zaleje láva, presunie sa na niektorý zo stĺpov
function gloveFloat(t){for(const o of gloves){
  if(LV.ph>=3&&LV.sheet>0.9&&o.m.k==='ped'){const f=L.kit.filter(m=>m.k==='pil'&&!m.gl&&m.st===0&&m.y>LV.sheet+1.5);if(f.length){o.m.gl=false;o.m=f[Math.floor(Math.random()*f.length)];o.m.gl=true}}
  const up=o.m.y>Math.max(0,LV.sheet)+0.3;o.up=up;o.g.visible=up;o.g.position.set(o.m.x,o.m.y,o.m.z);o.h.position.y=1.7+Math.sin(t*3+o.m.x)*0.18;o.h.rotation.y=t*1.8;const k=5.8+Math.sin(t*5)*0.7;o.glow.scale.set(k,k,1)}}
function gloveShoot(p){if(p.w!=='glove'||p.gl||p.mag<=0||p.fcd>0||p.lad)return;
  p.mag--;p.fcd=0.7;evt(p,'shot');ZV.play('rukavica',p);const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);p.gl={len:0.6,back:false,yaw:p.yaw,max:Math.max(1,rayWorld(p.x,p.y+2,p.z,fx,0,fz,GLOVE_R))}}
// päsť letí rovno pred hráčom; zasiahne len toho, kto stojí presne v osi, a ďaleko ho odhodí
function gloveTick(p,dt){
  if(p.in.uc!==p.ucSeen){p.ucSeen=p.in.uc;gloveShoot(p)}
  // zoberie sa sama: stačí na stupienok doskočiť alebo cezeň preletieť
  if(!p.w)for(const o of gloves){const dy=p.y-o.m.y;if(o.up&&Math.hypot(o.m.x-p.x,o.m.z-p.z)<2.4&&dy>-1.6&&dy<3.4){p.w='glove';p.mag=3;p.fcd=0.15;p.ucSeen=p.in.uc;evt(p,'item');ringFx(o.m.x,o.m.y,o.m.z,WEAPONS.glove.col,2.5,0.5);o.m.gl=false;removeObj(gloves,o);break}}
  const g=p.gl;if(!g)return;const fx=Math.sin(g.yaw),fz=Math.cos(g.yaw);
  if(g.back){g.len-=dt*20;if(g.len<=0.6){p.gl=null;if(p.mag<=0)p.w=null}return}
  p.yaw=g.yaw;g.len+=dt*40;
  for(const q of players.values()){if(q===p||q.out||q.dead||q.inv>0)continue;const dx=q.x-p.x,dz=q.z-p.z,al=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
    if(al<0.3||al>g.len+0.5||al>g.max+0.6||side>0.95||p.y+2.2<q.y||p.y+1.6>q.y+H)continue;
    q.vx=fx*20;q.vz=fz*20;q.vy=9;q.onGround=false;q.lad=null;q.ko=0.75;q.hurt=0.4;evt(q,'hit');sparkFx(q.x,q.y+2,q.z,'#ffe04a',12);ringFx(q.x,q.y+1.4,q.z,'#ff4a5a',2.4,0.35);g.back=true;return}
  if(g.len>=g.max)g.back=true;
}
let winText='',winKey=null; // winKey = [slovenský kľúč, meno]: každý mobil si výsledok preloží do svojho jazyka
const say=k=>T(k[0],{n:k[1]});
// ---------- kolá a body: 1. miesto 3 body, 2. miesto 2, 3. miesto 1; v tímoch berie 3 body víťazný tím ----------
const MT={on:false,done:false,round:0,team:[0,0],mem:new Map(),next:null};let outN=0;
const rounds=()=>SET.mode!=='nakaza'&&SET.goal>0;
function otherMap(){const l=MAPS.filter(m=>m.id!==SET.map);return l[Math.floor(Math.random()*l.length)].id}
function endMode(key,sub,wt){
  let text=say(key);phase='end';winner='mode';winKey=key;winText=text;phaseT=isShoot()?12:9;if(!rounds()&&!isShoot()){big(text,sub,0);return}
  let rows;const tim=SET.mode==='tim',rnd=rounds(),all=[...players.values()];
  if(tim){if(wt!==null&&rnd)MT.team[wt]+=3;for(const p of all)p.pts=MT.team[p.team||0];rows=[0,1].map(t=>({n:T(TEAM_N[t]),t,c:TEAM_C[t],win:t===wt,add:t===wt?3:0,pts:MT.team[t],k:all.filter(p=>(p.team||0)===t).reduce((a,p)=>a+p.kills,0)}))}
  else{const rk=all.sort((a,b)=>(b.out?b.outAt:1e9)-(a.out?a.outAt:1e9));
    rows=rk.map((p,i)=>{const add=p.out&&!p.outAt?0:Math.max(0,3-i);if(rnd)p.pts+=add;return {n:p.name,c:COLS[p.c][0],pic:COLS[p.c][3],win:!i,add,pts:p.pts,k:p.kills}})}
  for(const p of players.values())MT.mem.set(p.id,[p.pts,p.kills]);
  if(!rnd){drawScore(text,rows.sort((a,b)=>b.win-a.win));return}
  rows.sort((a,b)=>b.pts-a.pts||b.add-a.add);
  // kto má dosť bodov a je sám na čele, vyhral celý zápas; pri zhode sa hrá ďalej
  MT.done=rows[0].pts>=SET.goal&&rows[0].pts>(rows[1]?.pts??-1);phaseT=MT.done?14:isShoot()?9:7;
  if(MT.done){winKey=tim?[TEAM_N[rows[0].t]+' vyhrali celý zápas!']:['{n} vyhráva celý zápas!',rows[0].n];winText=text=say(winKey)}
  else if(SET.swap){MT.next=otherMap();if(!mapReady(MT.next))loadMapGfx(MT.next)}
  drawScore(text,rows)}
// tabuľka po kole: poradie, v strieľačke počet zabití za celú hru a pri hre na body aj body
function drawScore(text,rows){const el=$('res'),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},rnd=rounds(),sh=isShoot();el.innerHTML='';
  const box=mk('div','rs'),pic=k=>{const im=mk('i');if(k)im.style.backgroundImage='url(gfx/t_'+k+'.webp)';return im};
  box.append(mk('small','',!rnd||MT.done?T('KONIEC HRY'):T('KOLO {n}',{n:MT.round})),mk('h2','',text));const ol=mk('ol',(rnd?'':'one')+(sh?' kl':''));
  if(sh){const h=mk('li','hd');h.append(mk('span'),mk('span','',T('Zabití')));if(rnd)h.append(mk('span','',T('Kolo')),mk('span','',T('Body')));ol.append(h)}
  rows.forEach((r,i)=>{const li=mk('li',i===0?'top':''),bar=mk('u'),fill=mk('s');li.style.setProperty('--c',r.c);li.append(mk('b','',(i+1)+'.'),pic(r.pic),mk('span','',r.n));
    if(rnd){fill.style.width=Math.min(100,r.pts/SET.goal*100)+'%';bar.append(fill);li.append(bar)}
    if(sh)li.append(mk('var','',r.k));if(rnd)li.append(mk('em',r.add?'':'z',r.add?'+'+r.add:'0'),mk('strong','',r.pts));ol.append(li)});
  box.append(ol);
  if(SET.mode==='tim'){const d=mk('div','ks');for(const p of [...players.values()].sort((a,b)=>b.kills-a.kills)){const e=mk('div');e.style.setProperty('--c',TEAM_C[p.team||0]);e.append(pic(COLS[p.c][3]),mk('span','',p.name),mk('var','',p.kills));d.append(e)}box.append(d)}
  box.append(mk('p'));el.append(box);el.className='on'}
// posledný riadok tabuľky: odpočet do ďalšieho kola
function scoreFoot(){const p=$('res').querySelector('p');if(!p)return;const n=Math.max(0,Math.ceil(phaseT));p.textContent=!rounds()||MT.done?T('Späť do menu o {n}',{n}):T('Hrá sa do {g} bodov · ďalšie kolo o {n}',{g:SET.goal,n})+(MT.next?' · '+T(MAPS.find(m=>m.id===MT.next).name):'')}
function modeClear(){for(const p of players.values()){p.w=null;p.gl=null}for(const o of [...chests])removeObj(chests,o);for(const o of [...pickups])removeObj(pickups,o);for(const s of projs)scene.remove(s.g,s.tag);projs.length=0;for(const b of beams.values())scene.remove(b.g);beams.clear();if(L)lavaClear()}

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
    for(const [j,w] of N[c].e){const ng=gS.get(c)+w+(SET.mode==='lava'?lavaPen(N[j]):turned(N[j])||riseBlk(N[j])?400:traps.some(o=>!o.end&&Math.abs(o.y-N[j].y)<1&&Math.hypot(o.x-N[j].x,o.z-N[j].z)<o.K.r+0.6)?14:0);if(ng<(gS.get(j)??1e9)){gS.set(j,ng);from.set(j,c);open.push([ng+h(j),j])}}
  }
  if(!from.has(goal)&&s!==goal)return null;
  const path=[goal];let c=goal;while(c!==s){c=from.get(c);path.push(c)}return path.reverse();
}
function botThink(p,t){
  if(p.bot.wander>0)return botPath(p,p.bot.wgoal);
  if(SET.mode!=='nakaza')return botPath(p,SET.mode==='lava'?lavaGoal(p):shootGoal(p));
  const b=p.bot,hard=b.diff==='hard';
  const others=alive().filter(q=>q!==p);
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
  b.chase=chase;botPath(p,goal);
}
function botPath(p,goal){
  const b=p.bot;
  if(goal==null)return;
  if(goal===b.pgoal&&b.path&&b.pi<b.path.length&&b.stuckT<1)return;
  const s=nearestNode(p.x,p.y,p.z);
  const path=astar(s,goal);b.pgoal=goal;
  b.path=path||[goal];b.pi=0;
  if(b.path.length>1){const a=L.nav[b.path[0]],c=L.nav[b.path[1]];if(Math.hypot(c.x-p.x,c.z-p.z)<Math.hypot(c.x-a.x,c.z-a.z)+0.3&&Math.abs(a.y-p.y)<1)b.pi=1}
  b.prog=1e9;if(b.stuckT<1)b.stuckT=0;
}
// ---------- boti v nových módoch ----------
// bod na ramene žeriavu, ktorý je práve otočený
function turned(n){const m=n.box&&n.box.mv;return !!m&&Math.abs(m.ang)>0.03}
function nodeOk(n){if(n.tag==='ladder')return true;if(lockedBox(n.box))return false;if(turned(n))return false;return !lavaUnsafe(n.x,n.y,n.z)}
function lavaPen(n){if(n.tag==='ladder')return 0;if(lockedBox(n.box))return 500;if(turned(n))return 400;const u=lavaUnsafe(n.x,n.y,n.z);return u===2?300:u===3?500:u===1?12:0}
function lavaGoal(p){const b=p.bot,hard=b.diff==='hard';const cur=L.nav[nearestNode(p.x,p.y,p.z)];
  const here=!lavaUnsafe(p.x,p.y,p.z)&&p.onGround;const danger=LV.ph>=3&&p.y<LV.sheet+3;
  if(here&&!danger&&b.goal!=null&&nodeOk(L.nav[b.goal])&&Math.hypot(L.nav[b.goal].x-p.x,L.nav[b.goal].z-p.z)<2.5&&b.goalT>0)return b.goal;
  if(here&&!danger&&p.y>0.5&&b.goalT>-2&&Math.random()<0.85){b.goalT=hard?2:3;return nearestNode(p.x,p.y,p.z)}
  const cand=[],pil=L.kit.filter(m=>m.k==='pil');
  for(let i=0;i<(hard?90:50);i++){const j=Math.floor(Math.random()*L.nav.length),n=L.nav[j];if(!n.reach||!nodeOk(n))continue;
    const dm=Math.hypot(n.x-p.x,n.z-p.z)+Math.abs(n.y-p.y);if(dm>40)continue;
    let crowd=0;for(const q of players.values())if(q!==p&&!q.out&&Math.hypot(q.x-n.x,q.z-n.z)<3)crowd+=4;
    const fut=(n.y<0.4?-10:0)-(LV.ph>1&&pil.length?Math.min(...pil.map(m=>Math.hypot(m.x-n.x,m.z-n.z)))*0.45:0);cand.push([j,n.y*(LV.ph>=3?2.2:0.6)-dm*0.25-crowd+fut+Math.random()*2])}
  cand.sort((a,c)=>c[1]-a[1]);const s0=nearestNode(p.x,p.y,p.z);
  // cesta nesmie viesť cez lávu
  for(const [j] of cand.slice(0,hard?6:3)){const path=astar(s0,j);if(path&&path.every(i=>L.nav[i].tag==='ladder'||lavaUnsafe(L.nav[i].x,L.nav[i].y,L.nav[i].z)!==2)){b.goal=j;b.goalT=hard?4:6;return j}}
  if(cand.length){b.goal=cand[0][0];b.goalT=2;return cand[0][0]}return null}
function shootGoal(p){const b=p.bot,hard=b.diff==='hard';const W=WD[p.w]||WD.noz;
  const foes=[...players.values()].filter(q=>foeOf(p,q));const dist=q=>Math.hypot(q.x-p.x,q.z-p.z)+Math.abs(q.y-p.y)*0.7;
  const tg=foes.sort((a,c)=>dist(a)-dist(c))[0];b.tg=tg;
  const needGun=!p.w||W.melee||p.mag<=0;
  // k zbrani, ku ktorej sa bot 8 s nevie dostať, už nejde
  const bad=b.badC||=new Set();if(bad.size>20)bad.clear();
  const ch=chests.filter(c=>canTakeW(p,c.w)&&!bad.has(c)).sort((a,c)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(c.x-p.x,c.z-p.z))[0];
  if(ch&&(needGun||(W_TIER[ch.w]>W_TIER[p.w]&&Math.hypot(ch.x-p.x,ch.z-p.z)<(hard?22:14)))){if(b.ch!==ch){b.ch=ch;b.chT=ch.t}if(ch.t-b.chT>8)bad.add(ch);return nearestNode(ch.x,ch.y,ch.z)}
  b.ch=null;
  const pk=pickups.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<20&&((c.type==='hp'&&p.hp<60)||(c.type==='ar'&&p.ar<40)));if(pk)return nearestNode(pk.x,pk.y,pk.z);
  if(!tg)return null;
  if(needGun)return nearestNode(tg.x,tg.y,tg.z);
  const pref=p.w==='shotgun'?5:p.w==='sniper'?24:p.w==='bazuka'?14:11;
  if(b.goal!=null&&b.goalT>0){const n=L.nav[b.goal];if(Math.abs(Math.hypot(n.x-tg.x,n.z-tg.z)-pref)<5)return b.goal}
  let best=null,bs=-1e9;for(let i=0;i<40;i++){const j=Math.floor(Math.random()*L.nav.length),n=L.nav[j];if(!n.reach||n.y>14)continue;const dm=Math.hypot(n.x-p.x,n.z-p.z);if(dm>30)continue;
    const sc=-Math.abs(Math.hypot(n.x-tg.x,n.z-tg.z)-pref)-dm*0.3+Math.random()*3;if(sc>bs){bs=sc;best=j}}
  if(best!=null){b.goal=best;b.goalT=hard?2.5:4}return best}
function botCombat(p,dt){const b=p.bot,hard=b.diff==='hard';if(phase!=='play')return;const W=WD[p.w]||WD.noz;
  p.in.fh=false;
  const melee=!p.w||W.melee||p.mag<=0;
  const tg=aimTarget(p,melee?2.8:W.rng*(hard?1:0.75),Math.PI);
  if(!tg){b.react=null;return}
  b.react=(b.react??(hard?0.15:0.45+Math.random()*0.3))-dt;if(b.react>0)return;
  if(W.auto&&!melee)p.in.fh=true;else if(p.fcd<=0&&Math.random()<(hard?0.5:0.18))p.fbuf=0.1;
}
// ostrovčeky v láve: bot sa rozbehne, na hrane skočí a vo vzduchu dorovnáva dopad
function standBox(p){let r=null;for(const b of L.boxes)if(b.walk&&Math.abs(b.y1-p.y)<0.12&&over(b,p.x,p.z,0.3)){r=b;if(b.mv)break}return r}
function islandOk(b,S){const m=b.mv;if(!b.walk||b.kind==='rail'||b.y1>LV.lim||lockedBox(b))return false;
  if(!m)return (b.x1-b.x0)*(b.z1-b.z0)>=4&&b.y1>Math.max(1,S+1.4);if(!m.k)return false;
  if(m.k==='pop')return m.st===2&&m.t>1.8;if((m.k==='pil'&&m.st)||(m.k==='raft'&&m.bl>0))return false;if(m.k==='wheel'&&(m.wh?.dip||m.y<m.py&&m.y<S+3.4))return false;if(m.k==='raft'&&m.wt<0)return false;return m.y>S+0.5&&m.y>0.8}
function hopPick(p,cur,S){let best=null,bs=1e9;const x0=cur?cur.x0:p.x,x1=cur?cur.x1:p.x,z0=cur?cur.z0:p.z,z1=cur?cur.z1:p.z;
  for(const b of L.boxes){if(b===cur||!islandOk(b,S))continue;const gap=Math.hypot(Math.max(0,b.x0-x1,x0-b.x1),Math.max(0,b.z0-z1,z0-b.z1)),up=b.y1-p.y;
    if(up>2.7||gap>(up>1.2?3.8:5)+(cur?0:2))continue;const k=b.mv?.k,has=k==='ped'&&!p.w&&gloves.some(g=>g.m===b.mv);if(k==='ped'&&!has&&LV.ph>=3)continue;
    let sc=gap*0.6+Math.random()*1.6+(has?-6:k==='pil'?0:k==='wheel'?0.8:k==='raft'?1:k==='pop'?2.5:b.y1<S+4?3:0.5);
    for(const q of players.values())if(q!==p&&!q.out&&over(b,q.x,q.z,0.5)&&Math.abs(q.y-b.y1)<2)sc+=1.6;if(sc<bs){bs=sc;best=b}}
  return best}
function botHop(p,dt){const b=p.bot,hard=b.diff==='hard',S=Math.max(0,LV.sheet);if(p.lad)return false;
  const cur=p.onGround?standBox(p):null;b.stay=(b.stay??2)-dt;b.hopT=(b.hopT||0)+dt;
  if(p.onGround){
    if(b.hop&&cur===b.hop){b.hop=null;b.stay=LV.ph>=5?(hard?0.05:0.2)+Math.random()*0.25:(hard?2:3)+Math.random()*4}
    if(b.hop&&(b.hopT>3.5||!islandOk(b.hop,S)))b.hop=null;
    const m=cur&&cur.mv,bad=!cur||(m?(m.k==='pil'&&m.st===1)||(m.k==='pop'&&m.t<1.7)||(m.k==='ped')||(m.k==='raft'&&m.bl>0)||(m.k==='wheel'&&m.y<m.py&&m.y<S+3.2):LV.ph>=3&&cur.y1<S+2.6);
    if(!b.hop&&(bad||b.stay<=0)){b.hopW=(b.hopW??(hard?0.05:0.3))-dt;if(b.hopW<=0){b.hopW=null;b.hop=hopPick(p,cur,S);b.hopT=0;if(!b.hop)b.stay=LV.ph>=5?0.1:0.5}}
    if(!b.hop){if(!m||!m.k)return false;const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz);p.in.wx=d>0.8?dx/d*0.5:0;p.in.wz=d>0.8?dz/d*0.5:0;return true}
  }else if(!b.hop){b.hop=hopPick(p,null,S);b.hopT=0;if(!b.hop)return false}
  const h=b.hop,v=h.mv||{vx:0,vz:0},w=Math.min(1.1,(h.x1-h.x0)/2),d2=Math.min(1.1,(h.z1-h.z0)/2);
  let ax=Math.max(h.x0+w,Math.min(h.x1-w,p.x)),az=Math.max(h.z0+d2,Math.min(h.z1-d2,p.z));
  if(!p.onGround){const q=p.vy*p.vy+2*GRAV*(p.y-h.y1),T=q>0?Math.max(0.12,(p.vy+Math.sqrt(q))/GRAV):0.25,vx=(ax+v.vx*T-p.x)/T-(p.cvx||0),vz=(az+v.vz*T-p.z)/T-(p.cvz||0),l=Math.max(1,Math.hypot(vx,vz)*1.12/SPEED);p.in.wx=vx*1.12/SPEED/l;p.in.wz=vz*1.12/SPEED/l;return true}
  ax+=v.vx*0.7;az+=v.vz*0.7;const dx=ax-p.x,dz=az-p.z,d=Math.hypot(dx,dz)||1;p.in.wx=dx/d;p.in.wz=dz/d;
  if(cur?!over(cur,p.x+dx/d*0.8,p.z+dz/d*0.8,-0.05)||h.y1>p.y+0.45&&over(h,p.x,p.z,2.6):over(h,p.x,p.z,2.8)||cellAt(p.x+dx/d*1.2,p.z+dz/d*1.2)?.st===2)p.jumpBuf=0.1;
  return true}
function smoothIn(p,ox,oz,dt){const k=Math.min(1,dt*9);p.in.wx=ox+(p.in.wx-ox)*k;p.in.wz=oz+(p.in.wz-oz)*k;const m=Math.hypot(p.in.wx,p.in.wz);if(m>0.05&&m<0.6){p.in.wx/=m/0.6;p.in.wz/=m/0.6}}
function botDrive(p,dt){
  const b=p.bot,hard=b.diff==='hard';
  p.in.hh=false;
  // bot, ktorý 5 s stojí na mieste (cieľ sa nedá dosiahnuť), sa na chvíľu vyberie inam
  b.wander=(b.wander||0)-dt;const an=b.anc||={x:0,y:0,z:0,t:0};if(Math.hypot(an.x-p.x,an.y-p.y,an.z-p.z)>1.5)b.anc={x:p.x,y:p.y,z:p.z,t:0};
  else if(SET.mode!=='lava'&&phase==='play'&&!p.dead&&(an.t+=dt)>5){an.t=0;for(let i=0;i<30;i++){const j=Math.floor(Math.random()*L.nav.length),n=L.nav[j],d=Math.hypot(n.x-p.x,n.z-p.z);if(n.reach&&d>5&&d<25&&n.y<p.y+3){b.wgoal=j;b.wander=4;b.pgoal=null;b.timer=0;break}}}
  b.timer-=dt;b.goalT-=dt;b.flee=(b.flee||0)-dt;const tw=p.in.wx||0,tz=p.in.wz||0;
  if(b.timer<=0){b.timer=hard?0.35:0.8;botThink(p)}
  p.in.jh=false;p.in.down=false;
  if(p.lad){p.in.wx=p.in.wz=0;return}

  if(isShoot())botCombat(p,dt);
  if(p.w==='glove'&&!p.gl&&p.fcd<=0&&phase==='play')for(const q of players.values()){if(q===p||q.out||q.inv>0)continue;const dx=q.x-p.x,dz=q.z-p.z;if(Math.hypot(dx,dz)<GLOVE_R-0.5&&Math.abs(q.y-p.y)<1.4&&Math.random()<(hard?0.05:0.02)){p.yaw=Math.atan2(dx,dz)+(Math.random()-0.5)*(hard?0.16:0.4);gloveShoot(p);break}}
  if(SET.mode==='lava'&&p.pcd<=0&&phase==='play'){for(const q of players.values()){if(q===p||q.out)continue;const dx=q.x-p.x,dz=q.z-p.z;if(Math.hypot(dx,dz)<2.2&&Math.abs(q.y-p.y)<1.2&&Math.random()<(hard?0.05:0.015)){p.yaw=Math.atan2(dx,dz);push(p);break}}}
  if(isShoot()&&b.tg&&!b.tg.dead&&!b.tg.out&&(!p.w||WD[p.w].melee||p.mag<=0)&&Math.hypot(b.tg.x-p.x,b.tg.z-p.z)<5&&Math.abs(b.tg.y-p.y)<1.5){const dx=b.tg.x-p.x,dz=b.tg.z-p.z,d=Math.hypot(dx,dz)||1;p.in.wx=dx/d;p.in.wz=dz/d;smoothIn(p,tw,tz,dt);return}
  if(SET.mode==='lava'&&LV.ph>=2&&phase==='play'&&botHop(p,dt))return;
  // nakazený: keď je zdravý na dosah pred ním, udrie (stredný bot s oneskorením)
  if(p.inf&&p.pcd<=0){let nearH=false;for(const q of players.values()){if(q.inf||q.out)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<PUSH_R-0.2&&Math.abs(q.y-p.y)<2){nearH=true;if(d>0.3)p.yaw=Math.atan2(dx,dz);break}}
    if(nearH){b.hw=(b.hw??(hard?0.05:0.18+Math.random()*0.25))-dt;if(b.hw<=0){b.hw=null;push(p)}}else b.hw=null}
  // zdravý bot občas sotí nakazeného, ktorý je tesne pri ňom
  if(!p.inf&&p.pcd<=0){for(const q of players.values()){if(!q.inf||q.out)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<2.0&&Math.abs(q.y-p.y)<1.5&&Math.random()<(hard?0.12:0.04)){p.yaw=Math.atan2(dx,dz);push(p);break}}}
  // nakazený blízko cieľa: priamo za ním
  if(p.inf&&b.chase&&!b.chase.inf&&!b.chase.out&&Math.hypot(b.chase.x-p.x,b.chase.z-p.z)<4&&Math.abs(b.chase.y-p.y)<1.5){
    const dx=b.chase.x-p.x,dz=b.chase.z-p.z,d=Math.hypot(dx,dz)||1;p.in.wx=dx/d;p.in.wz=dz/d;smoothIn(p,tw,tz,dt);return}
  const path=b.path;if(!path||!path.length){p.in.wx=p.in.wz=0;return}
  let n=L.nav[path[Math.min(b.pi,path.length-1)]];
  let dx=n.x-p.x,dz=n.z-p.z,d=Math.hypot(dx,dz);
  if(d<1.1&&Math.abs(n.y-p.y)<1.4&&b.pi<path.length-1){b.pi++;b.prog=1e9;n=L.nav[path[b.pi]];dx=n.x-p.x;dz=n.z-p.z;d=Math.hypot(dx,dz)}
  if(n.tag==='ladder'&&Math.hypot(n.x-p.x,n.z-p.z)<2.2&&(b.desc||(p.onGround&&p.y>n.y+1.5))){b.desc=p.y>n.y+0.3;p.in.down=b.desc;if(d>0.3){p.in.wx=dx/d*0.6;p.in.wz=dz/d*0.6}else p.in.wx=p.in.wz=0;return}
  b.desc=false;
  if(n.tag==='ladtop'&&nearLadder(p)){p.in.jh=true;p.in.wx=dx*0.3;p.in.wz=dz*0.3;return}
  if(n.tag==='ladder'&&d<1.4&&nearLadder(p)&&b.pi<path.length-1&&L.nav[path[b.pi+1]].tag==='ladtop'){b.pi++;p.in.jh=true;return}
  if(d<0.4||(SET.mode==='lava'&&b.pi>=path.length-1&&d<1.2&&Math.abs(n.y-p.y)<0.5)){p.in.wx=p.in.wz=0}else{p.in.wx=dx/d;p.in.wz=dz/d;smoothIn(p,tw,tz,dt)}
  if(p.onGround){
    if(n.y>p.y+0.7&&d<3.8&&n.tag!=='ladtop')p.jumpBuf=0.1;
    const ax=p.x+p.in.wx*1.3,az=p.z+p.in.wz*1.3,g=groundAt(L,ax,az,p.y+0.5);
    if(g<p.y-1.2&&n.y>p.y-1.2&&d>1.5)p.jumpBuf=0.1;
  }
  if(d<b.prog-0.05){b.prog=d;b.stuckT=0}else{b.stuckT+=dt;if(b.stuckT>1.2&&p.onGround)p.jumpBuf=0.1;if(b.stuckT>2.2){const c=L.nav[nearestNode(p.x,p.y,p.z)];const e=c.e[Math.floor(Math.random()*c.e.length)];if(e){b.path=[e[0]];b.pi=0;b.pgoal=null;b.prog=1e9;b.timer=hard?0.9:1.4}else{b.goal=null;b.pgoal=null;b.timer=0}b.stuckT=0}}
}

// ---------------- stav hry ----------------
let phase='menu',phaseT=0,timeLeft=0,winner=null,keyboard=null;
const events=[];function evt(p,k){events.push({pid:p.id,k});}
function big(text,sub,ms){const b=$('big');b.innerHTML='';const h=document.createElement('b');h.textContent=text;b.append(h);if(sub){const s=document.createElement('small');s.textContent=sub;b.append(s)}b.classList.add('on');clearTimeout(big.t);if(ms)big.t=setTimeout(()=>b.classList.remove('on'),ms)}

// kto ešte nemá tím, ide do menšieho; hotový výber hráčov sa nemení
function fillTeams(){const l=[...players.values()],n=t=>l.filter(p=>p.team===t).length;for(const p of l)if(p.team!==0&&p.team!==1)p.team=n(0)<=n(1)?0:1}
function setTeam(id,t){const p=players.get(id);if(p&&(t===0||t===1)&&(phase==='menu'||phase==='end')){p.team=t;drawMenu()}}
function rebuildBots(){
  for(const [id,p] of players)if(p.kind==='bot'){p.view&&p.view.dispose();players.delete(id)}
  for(let i=0;i<Math.min(SET.bots,COLS.length-players.size);i++){const p=newPlayer('bot'+i,'bot',BOT_NAMES[i],0,i%3);p.c=freeCol(p);p.bot={diff:SET.diff,timer:Math.random()*0.5,goal:null,goalT:0,path:null,pi:0,prog:1e9,stuckT:0}}
}
function startGame(){
  if(phase!=='menu'&&phase!=='end')return;
  if(MT.next){modeClear();SET.map=MT.next;MT.next=null}
  ensureMap();clearTimeout(startT);if(loadEl)loadEl.classList.toggle('on',!!wantMap);if(wantMap){startT=setTimeout(startGame,60);return}
  const list=[...players.values()];
  if(list.length<2){big(T('Treba aspoň 2 hráčov'),T('Pridaj botov alebo sa pripoj mobilom'),2200);return}
  modeClear();
  if(SET.mode==='tim'){fillTeams();
    if(new Set(list.map(p=>p.team)).size<2){big(T('Treba hráčov v oboch tímoch'),T('Klepni na hráča a presuň ho do druhého tímu'),2600);return}}
  // ďalšie kolo toho istého zápasu si body necháva, nový zápas začína od nuly
  if(phase==='end'&&MT.on&&!MT.done)MT.round++;else{MT.on=rounds();MT.done=false;MT.round=1;MT.team=[0,0];MT.mem.clear();for(const p of list)p.pts=p.kills=0}
  $('res').className='';$('big').classList.remove('on');outN=0;riseReset();
  let i=0;for(const p of list){const s=L.spawns[i++%L.spawns.length];Object.assign(p,{x:s.x+(Math.random()-0.5),y:0,z:s.z,vx:0,vy:0,vz:0,inf:false,slow:0,frz:0,dj:0,djUsed:false,spd:0,shd:0,ko:0,trap:0,hold:null,glue:0,slip:0,trCd:0,tox:0,hcd:0,hitA:0,pcd:0,item:null,yaw:Math.PI,lad:null,
    hp:100,ar:0,lives:SET.lives,w:null,mag:0,res:0,rl:0,fcd:0,fbuf:0,hurt:0,inv:0,burnT:0,dead:false,deadT:0,out:false,score:0,hbuf:0,cvx:0,cvz:0,gl:null,bh:0,outAt:0});if(p.bot)Object.assign(p.bot,{goal:null,path:null,timer:0})
    if(isShoot()){const n=spawnFar(p);p.x=n.x;p.y=n.y||0;p.z=n.z;p.w=null;p.mag=0}}
  if(p0view())for(const p of list)if(p.view){p.view.dispose();p.view=null}
  for(const o of [...items])removeObj(items,o);for(const o of [...traps])removeObj(traps,o);for(const s of shots)scene.remove(s.g);shots.length=0;for(const sm of smokes)scene.remove(sm.g);smokes.length=0;for(const z of zones)scene.remove(z.g);zones.length=0;
  phase='count';phaseT=COUNTDOWN;timeLeft=SET.min*60;winner=null;winText='';winKey=null;nextItem=4;nextBomb=BOMB_T*Math.random();nextTrap=3;$('menu').className='';
  if(SET.mode!=='nakaza'){phaseT=3;nextItem=WEAPON_T;nextTrap=6;if(SET.mode==='lava')lavaSetup();else for(let k=0;k<Math.max(4,list.length);k++)spawnChest()}
}
let nextItem=0,nextTrap=0,nextBomb=0,mvT=0;
function update(dt,t){
  if(phase!=='menu'){if(L.movers.length){mvT+=dt*(SET.mode==='lava'&&phase==='play'&&LV.ph>=5?FAST:1);if(SET.mode==='lava')kitUpdate(dt);moveAll(L.movers,mvT,dt,[...players.values()])}}
  for(const p of players.values()){if(p.out)continue;if(p.bot&&phase!=='menu'&&phase!=='end'&&!p.dead)botDrive(p,dt);else if(p.bot)p.in={wx:0,wz:0,jh:false,fh:false,gh:false,jc:p.in.jc,uc:p.in.uc,hc:p.in.hc,pc:p.in.pc};if(p.dead)p.in.wx=p.in.wz=0;if(phase!=='menu')step(p,dt)}
  if(SET.mode!=='nakaza'){if(phase==='count'){phaseT-=dt;if(phaseT<=0){phase='play';big(T('ŠTART!'),'',1200)}}
    if(SET.mode==='lava')updateLava(dt,t);else updateShoot(dt,t);updateCommon(dt,t);return}
  if(phase==='count'){phaseT-=dt;if(phaseT<=0){phase='play';const list=[...players.values()];const z=list[Math.floor(Math.random()*list.length)];z.inf=true;evt(z,'inf');big(T('{n} je NAKAZENÝ!',{n:z.name}),T('Utekajte pred ním'),2600);}}
  if(phase==='play'||phase==='count'){
    if(phase==='play'){timeLeft-=dt;
      const al=alive(),heal=al.filter(p=>!p.inf);
      if(!heal.length)endGame('inf');else if(heal.length===al.length)endGame('bomb',heal);else if(timeLeft<=0)endGame('heal',heal);
    }
    nextItem-=dt;if(nextItem<=0){nextItem=8+Math.random()*5.5;if(items.filter(o=>o.type!=='bomb').length<4)spawnItem()}
    bombTick(dt);
    if(phase==='play')trapsTick(dt,t);
    if(phase==='play')riseTick(dt);
    for(const p of players.values()){if(p.out)continue;
      if(!p.item)for(const o of items){if(Math.hypot(o.x-p.x,o.z-p.z)<1.8&&Math.abs(o.y-p.y)<2.4&&canTake(p,o.type)){p.item=o.type;evt(p,'item');removeObj(items,o);break}}
      if(p.in.uc!==p.ucSeen){p.ucSeen=p.in.uc;if(p.frz<=0&&p.trap<=0)useBtn(p)}
      if(p.in.pc!==p.pcSeen){p.pcSeen=p.in.pc;push(p)}
    }
  }
  updateCommon(dt,t);
}
function updateCommon(dt,t){
  for(const o of items){o.t+=dt;o.g.children[0].position.y=Math.sin(t*3+o.x)*0.2;o.g.children[0].rotation.y+=dt*1.2}
  for(const h of L.hazards)if(h.type==='hammer'){h.ang+=h.spin*dt;h.obj.rotation.y=-h.ang}
  for(const f of [...fxs]){f.t+=dt;const k=f.t/f.life;if(f.kind==='ring')f.m.scale.setScalar(0.3+k*f.r);if(f.kind==='dust'){f.m.position.x+=f.vx*dt;f.m.position.z+=f.vz*dt;f.m.position.y+=dt*0.8;f.vx*=0.9;f.vz*=0.9;f.m.scale.setScalar(0.4+k*f.k*1.6)}f.m.material.opacity=(f.kind==='dust'?0.45:0.8)*(1-k);if(k>=1){scene.remove(f.m);fxs.splice(fxs.indexOf(f),1)}}
  for(const sm of [...smokes]){sm.t+=dt;sm.g.rotation.y+=dt*0.3;sm.mt.opacity=0.85*Math.min(1,sm.t*3,(SMOKE_T-sm.t)/1.2);
    for(const p of players.values())if(!p.inf&&Math.hypot(p.x-sm.x,p.z-sm.z)<SMOKE_R&&Math.abs(p.y-sm.y)<3)p.slow=Math.max(p.slow,0.3);
    if(sm.t>=SMOKE_T){scene.remove(sm.g);smokes.splice(smokes.indexOf(sm),1)}}
  for(const z of [...zones]){z.t+=dt;const fade=Math.min(1,(z.life-z.t)/0.8,z.t*4);z.edge.material.opacity=0.9*fade;z.disc.material.opacity=(z.type==='ice'?0.55:0.75)*fade;z.g.scale.setScalar(Math.min(1,0.3+z.t*4));
    for(const s of z.parts){const u=s.userData,k=((t*u.sp+u.ph)%1);s.position.set(u.x,0.2+k*2.2,u.z);const sc=(1-k)*1.4+0.3;s.scale.set(sc,sc,1);s.material.opacity=(1-k)*0.9*fade}
    if(phase==='play'||phase==='count')for(const p of players.values()){if(p.out||Math.hypot(p.x-z.x,p.z-z.z)>ZONE_R||Math.abs(p.y-z.y)>1.5)continue;
      if(z.type==='fire'&&!p.inf&&phase==='play')infect(z.owner&&z.owner.inf?z.owner:null,p);
      if(z.type==='burn'&&p.inf&&!z.hit.has(p)&&phase==='play'){z.hit.add(p);bombHit(p)}
      if(z.type==='ice'&&p.inf)p.slow=Math.max(p.slow,0.4)}
    if(z.t>=z.life){scene.remove(z.g);zones.splice(zones.indexOf(z),1)}}
  trapsDraw(dt,t);
  for(const s of [...shots]){s.t+=dt;s.vy-=GRAV*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.g.position.set(s.x,s.y,s.z);s.g.rotation.x+=dt*9;s.g.rotation.y+=dt*5;
    const g=groundAt(L,s.x,s.z,s.y+0.6,0.1);let hit=s.y<=g+0.3||s.t>3;
    if(!hit)for(const b of L.boxes)if(s.x>b.x0&&s.x<b.x1&&s.z>b.z0&&s.z<b.z1&&s.y>b.y0&&s.y<b.y1){hit=true;break}
    if(!hit)for(const p of players.values())if(p!==s.owner&&Math.hypot(p.x-s.x,p.z-s.z)<0.9&&s.y>p.y&&s.y<p.y+H){hit=true;break}
    if(hit){explode(s);scene.remove(s.g);shots.splice(shots.indexOf(s),1)}}
  for(const b of [...blasts]){b.t+=dt;const k=b.t/0.5;b.m.scale.setScalar(0.5+k*(b.r||BLAST_R));b.m.material.opacity=0.6*(1-k);if(k>=1){scene.remove(b.m);blasts.splice(blasts.indexOf(b),1)}}
}
function p0view(){return true}
function endGame(who,surv){
  phase='end';phaseT=9;winKey=null;
  if(who==='inf'){big(T('NAKAZENÍ VYHRALI!'),T('Chytili všetkých'),0);winner='inf'}
  else{big(T('ZDRAVÍ VYHRALI!'),who==='bomb'?T('Zničili všetkých nakazených'):T('Prežili: {l}',{l:surv.map(p=>p.name).join(', ')}),0);winner='heal'}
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
  const list=[...players.values()].filter(p=>p.view&&!p.out);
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
// čo stojí medzi kamerou a panákom, sa spriehľadní
const ray=new THREE.Raycaster();let occT=0;
function occlusion(dt){
  occT-=dt;const hit=new Set();
  if(phase!=='menu'&&!window.NAK.camOverride){
    // zapečené mapy sú jedna veľká sieť, ktorú netreba (a je drahé) prehľadávať – skúšame len samostatné predmety
    if(occT<=0){occT=0.15;occlusion.hit=hit;const cand=[];world.traverse(o=>{if(o.isMesh&&!o.userData.merged&&!Array.isArray(o.material))cand.push(o)});
      for(const p of players.values()){_c.set(p.x,p.y+1.8,p.z);const dir=_c.sub(camera.position);const d=dir.length();dir.multiplyScalar(1/d);ray.set(camera.position,dir);ray.far=d-1.2;
        for(const h of ray.intersectObjects(cand,false))hit.add(h.object)}}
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
  const name=String(d.name||T('Hráč')).slice(0,14);
  if(!p){
    if([...players.values()].filter(q=>q.kind!=='bot').length>=6)return;
    p=newPlayer(d.pid,'pad',name,c??freeCol(),ch);p.c=c!==null&&![...players.values()].some(q=>q!==p&&q.c===c)?c:freeCol(p);
    if(phase==='play'||phase==='count'){const s=L.spawns[0];Object.assign(p,{x:s.x,y:0,z:s.z},SET.mode==='nakaza'?{inf:phase==='play'}:{out:true})}
    [p.pts,p.kills]=MT.mem.get(d.pid)||[0,0];
    if(!lead)lead=d.pid;
  }
  p.seen=performance.now();
  const look=c!==null&&c!==p.c&&![...players.values()].some(q=>q!==p&&q.c===c);
  if(name!==p.name||ch!==p.ch||look){p.name=name;p.ch=ch;if(look)p.c=c;if(p.view){p.view.dispose();p.view=null}}
  p.ready=!!d.rd;
  if(typeof d.mx==='number'){p.in.mx=Math.max(-1,Math.min(1,d.mx));p.in.my=Math.max(-1,Math.min(1,d.my))}
  p.in.jh=!!d.jh;p.in.fh=!!d.fh;p.in.hh=!!d.hh;if(Number.isInteger(d.jc))p.in.jc=d.jc;if(Number.isInteger(d.uc))p.in.uc=d.uc;if(Number.isInteger(d.hc))p.in.hc=d.hc;if(Number.isInteger(d.pc))p.in.pc=d.pc;
  if(fresh){p.jcSeen=p.in.jc;p.ucSeen=p.in.uc;p.hcSeen=p.in.hc;p.pcSeen=p.in.pc}
  if(typeof d.cmd==='string'&&Number.isInteger(d.cn)&&d.cn!==p.cn){p.cn=d.cn;const tm=/^team:(.+):([01])$/.exec(d.cmd);
    // tím si mení každý sám, botov ktokoľvek, ostatných hráčov len vedúci
    if(tm){if(tm[1]===d.pid||d.pid===lead||players.get(tm[1])?.kind==='bot')setTeam(tm[1],+tm[2])}
    // pauzu môže zapnúť, zrušiť aj ukončiť hru ktokoľvek, nastavenia mení len vedúci
    else if(d.pid===lead||d.cmd==='pause'||d.cmd==='resume'||(paused&&(d.cmd==='lobby'||d.cmd==='menu')))command(d.cmd)}
}
function showNet(st){$('net').textContent=T(st.p2p||st.mqtt?'Pripojenie OK':'Pripájam…')+' · '+T('priame {a} · servery {b}',{a:st.p2p?'✓':'✗',b:st.mqtt+'/2'})}
const net=window.NakNet.host(code,onPad,st=>showNet(st));
function sendState(){
  const pl={};for(const p of players.values())if(p.kind==='pad')pl[p.id]={c:p.c,ch:p.ch,nm:p.name,inf:p.inf,it:p.item,pd:+p.pcd.toFixed(1),dj:+p.dj.toFixed(1),sh:+p.shd.toFixed(1),sp:+p.spd.toFixed(1),sl:+p.slow.toFixed(1),fz:+p.frz.toFixed(1),tr:+p.trap.toFixed(1),hp:Math.ceil(p.hp),ar:Math.ceil(p.ar),lv:p.lives,w:p.w,bh:p.bh,pt:p.pts,kl:p.kills,mg:p.w==='laser'?+p.mag.toFixed(1):Math.ceil(p.mag),tm:p.team,out:p.out?1:0,dd:p.dead?1:0};
  const used=[...players.values()].map(p=>p.c);
  const ros=SET.mode==='tim'&&phase==='menu'?[...players.values()].map(p=>[p.id,p.name,p.c,p.team,p.kind==='bot'?1:0]):undefined;
  net.send({t:'st',pv:20,pz:paused?1:0,ros,s:HS,n:++stN,ph:phase,tl:Math.ceil(timeLeft),cd:Math.ceil(phaseT),pl,lead,used,set:SET,go,ev:events.splice(0),win:winner,wn:winText,wk:winKey||undefined,lp:SET.mode==='lava'?LV.ph:0,mt:MT.on?[MT.round,MT.done?1:0]:0});
}
let paused=false;
// ---------------- zvuk: okolie mapy, odpočet, bublanie lávy a laser ----------------
{const v=new THREE.Vector3();ZV.setPan((x,z)=>{v.set(x,1,z).project(camera);return Math.max(-0.7,Math.min(0.7,v.x*0.7))||0})}
let sndPh='',sndSec=0,bubT=2;
function soundTick(dt){
  const on=phase==='play'||phase==='count';ZV.ambient(on?SET.map:null);
  if(phase!==sndPh){sndPh=phase;sndSec=0}
  // zvuk odpočtu trvá do štartu presne 2,1 s
  if(phase==='count'&&!sndSec&&phaseT<=2.1){sndSec=1;ZV.play('odpocet',null,{vary:0})}
  if(phase==='play'&&SET.mode==='nakaza'){const n=Math.ceil(timeLeft);if(n!==sndSec&&n>0&&n<=5)ZV.play('cas',null,{vary:0,vol:0.75+0.07*(5-n)});sndSec=n}
  if(on&&(SET.map==='lava'||SET.mode==='lava')&&(bubT-=dt)<=0){bubT=1.2+Math.random()*2.6;ZV.play(Math.random()<0.7?'bublina':'vyprsk',{x:L.B.x0+Math.random()*(L.B.x1-L.B.x0),z:0},{vol:0.45+Math.random()*0.4})}
  let beam=false;if(on)for(const b of beams.values())beam=beam||b.g.visible;ZV.loop('laser',beam);
  const u=ZV.on;if(u!==sndOn){sndOn=u;for(const b of document.querySelectorAll('[data-snd]')){b.classList.toggle('off',!u);b.setAttribute('aria-label',T(u?'Vypnúť zvuk':'Zapnúť zvuk'))}}
}
let sndOn=null;for(const b of document.querySelectorAll('[data-snd]'))b.addEventListener('click',()=>{ZV.toggle();b.blur()});
function setPause(on){
  on=on&&phase!=='menu'&&!go;if(on===paused)return;paused=on;ZV.hold(on);$('pause').className=on?'on':'';
  // čo sa stláčalo počas pauzy, sa po nej nevykoná
  if(!on){const n=performance.now();for(const p of players.values()){p.seen=n;p.jcSeen=p.in.jc;p.ucSeen=p.in.uc;p.hcSeen=p.in.hc;p.pcSeen=p.in.pc}}
  sendState()}
function command(c){
  if(c==='pause')return setPause(!paused);if(c==='resume')return setPause(false);
  if(paused&&c!=='menu'&&c!=='lobby')return;
  // medzi kolami sa nastavenia nemenia, dá sa len pokračovať alebo skončiť
  if(phase==='end'&&MT.on&&!MT.done){if(c==='start')startGame()}
  else if(phase==='menu'||phase==='end'){
    if(c==='liv-'||c==='liv+'){SET.lives=Math.max(1,Math.min(10,SET.lives+(c==='liv+'?1:-1)));store.set('nak-lives',SET.lives)}
    if(c==='min-')SET.min=Math.max(1,SET.min-1);if(c==='min+')SET.min=Math.min(10,SET.min+1);
    if(c==='bot-'){SET.bots=Math.max(0,SET.bots-1);rebuildBots()}if(c==='bot+'){SET.bots=Math.min(4,SET.bots+1);rebuildBots()}
    if(c==='diff'){SET.diff=SET.diff==='mid'?'hard':'mid';rebuildBots()}
    if(c==='map'||c==='map-'){const i=MAPS.findIndex(m=>m.id===SET.map),n=MAPS.length;SET.map=MAPS[(i+(c==='map'?1:n-1))%n].id;store.set('nak-map',SET.map);modeClear();pickMap(SET.map);for(const o of [...items])removeObj(items,o);for(const o of [...traps])removeObj(traps,o)}
    if(c==='goal-'||c==='goal+'){const i=GOALS.indexOf(SET.goal);SET.goal=GOALS[Math.max(0,Math.min(GOALS.length-1,i+(c==='goal+'?1:-1)))];store.set('nak-goal',SET.goal)}
    if(c==='swap'){SET.swap=!SET.swap;store.set('nak-swap',SET.swap?'1':'0')}
    const md=/^mode:(\w+)$/.exec(c)?.[1];
    if(c==='mode'||c==='mode-'||(MODES.includes(md)&&md!==SET.mode)){const i=MODES.indexOf(SET.mode),n=MODES.length;SET.mode=md||MODES[(i+(c==='mode'?1:n-1))%n];store.set('nak-mode',SET.mode);modeClear();{const cur=SET.map;if(SET.mode==='lava')SET.map='lava';else if(cur==='lava')SET.map=store.get('nak-map')!=='lava'&&store.get('nak-map')||'kuchyna'}pickMap(SET.map);for(const o of [...items])removeObj(items,o);for(const o of [...traps])removeObj(traps,o);for(const p of players.values())if(p.view){p.view.dispose();p.view=null}}
    if(c==='start')startGame();
    store.set('nak-min',SET.min);store.set('nak-bots',SET.bots);store.set('nak-diff',SET.diff);
  }
  if(c==='team'&&keyboard&&(phase==='menu'||phase==='end')){setTeam(keyboard.id,keyboard.team?0:1)}
  if(c==='lobby')toLobby();
  if(c==='menu'&&phase!=='menu')toMenu();
  drawMenu();
}
function toMenu(fin){paused=false;ZV.hold(false);$('pause').className='';phase='menu';menuPaint=2;$('big').classList.remove('on');$('res').className='';MT.on=MT.done=false;MT.next=null;modeClear();riseReset();if(fin&&SET.swap)pickMap(otherMap());for(const p of players.values()){if(p.view){p.view.dispose();p.view=null}Object.assign(p,{inf:false,item:null,out:false,dead:false,hp:100,ar:0,w:null,inv:0})}drawMenu();$('menu').className='on'}
// hra beží v okne lobby (rám), takže celá obrazovka ostane zapnutá aj pri prechode medzi lobby a hrou
const FRAMED=(()=>{try{return parent!==window&&parent.location.origin===location.origin}catch(e){return false}})();
function toggleFS(){try{const d=FRAMED?parent.document:document,e=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else(e.requestFullscreen||e.webkitRequestFullscreen).call(e)}catch(e){}}
$('fsb').addEventListener('click',e=>{toggleFS();e.currentTarget.blur()});
function toLobby(){if(go)return;go='../?r='+code+'&auto=1';$('pause').className='';$('res').className='';big(T('Späť do lobby…'),'',0);sendState();const iv=setInterval(sendState,200);setTimeout(()=>{clearInterval(iv);if(FRAMED){net.close();parent.postMessage({hry:'lobby'},location.origin)}else location.href='../?room='+code},1300)}

// ---------------- klávesnica (hráč na počítači) ----------------
const keys=new Set();
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(['w','a','s','d',' ','e','f','q'].includes(k)){e.preventDefault();keys.add(k);
    if(!keyboard&&(phase==='menu'||phase==='end')){keyboard=newPlayer('kb','kb',T('Počítač'),freeCol(),0);drawMenu()}
    if(keyboard&&k==='e')keyboard.in.fh=true;if(keyboard&&k===' '&&!e.repeat)keyboard.in.jc++;if(keyboard&&k==='e'&&!e.repeat)keyboard.in.uc++;if(keyboard&&k==='f'&&!e.repeat)keyboard.in.hc++;if(keyboard&&k==='q'&&!e.repeat)keyboard.in.pc++;return}
  if(phase==='menu'||phase==='end'){
    if(k==='b'){useBloom=!useBloom;store.set('nak-bloom',useBloom?'1':'0')}
    const m={'arrowleft':'min-','arrowright':'min+','arrowdown':'bot-','arrowup':'bot+','enter':'start','m':'map','n':'mode','t':'team'}[k];if(m){e.preventDefault();command(m)}
    if(k==='h')command('diff');if(k==='escape')command('lobby');
  }else if((k==='escape'||k==='p')&&!e.repeat)command('pause');
});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);if(k==='e'&&keyboard)keyboard.in.fh=false});
for(const id of ['menu','pause','pzb'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){b.blur();command(b.dataset.c)}});

// ---------------- menu a HUD ----------------
let menuKey='';
function drawMenu(){
  const M=window.NAK_MODES.find(m=>m.id===SET.mode);
  for(const b of $('mTabs').children)b.classList.toggle('sel',b.dataset.c==='mode:'+SET.mode);
  if($('mInfo').dataset.m!==M.id){$('mInfo').dataset.m=M.id;$('mInfo').innerHTML='<b></b><ul></ul>';$('mInfo').style.setProperty('--mc',M.col);$('mInfo').firstChild.textContent=T(M.about);$('mInfo').lastChild.append(...M.pts.map(t=>{const l=document.createElement('li');l.textContent=T(t);return l}))}
  $('mGoal').textContent=SET.goal?T('{n} bodov',{n:SET.goal}):T('1 kolo');$('mSwap').textContent=T(SET.swap?'Áno':'Nie');$('mSwap').classList.toggle('on',SET.swap);
  $('mMin').textContent=T('{n} min',{n:SET.min});$('mLiv').textContent=SET.lives+' ♥';$('mBots').textContent=SET.bots;$('mDiff').textContent=T(SET.diff==='hard'?'Náročná':'Stredná');$('mMap').textContent=T(MAPS.find(m=>m.id===SET.map).name);
  const tim=SET.mode==='tim';if(tim)fillTeams();
  const list=[...players.values()],key=JSON.stringify([tim,SET.diff,lead,list.map(p=>[p.id,p.name,p.c,p.kind,tim&&p.team])]);
  const pv='gfx/p_'+SET.map+'.webp';if($('prev').getAttribute('src')!==pv)$('prev').src=pv;
  $('mPlT').textContent=T(tim?'TÍMY – KLEPNI NA HRÁČA A PRESUŇ HO':'PRIPOJENÍ HRÁČI');
  if(key!==menuKey){menuKey=key;const ul=$('mPl');ul.innerHTML='';ul.classList.toggle('tim',tim);
    const row=p=>{const li=document.createElement('li'),i=document.createElement('i');i.style.backgroundImage='url(gfx/t_'+COLS[p.c][3]+'.webp)';i.style.backgroundColor=COLS[p.c][0]+'55';
      const sm=document.createElement('small');sm.textContent=p.kind==='bot'?T(tim?'bot':SET.diff==='hard'?'bot · náročný':'bot · stredný'):p.kind==='kb'?T('klávesnica'):'';
      li.append(i,document.createTextNode(p.name),sm);if(p.id===lead){const c=document.createElement('em');c.textContent='♛';li.append(c)}if(tim)li.onclick=()=>setTeam(p.id,p.team?0:1);return li};
    if(tim)for(const t of [0,1]){const c=document.createElement('li'),h=document.createElement('b'),u=document.createElement('ul');c.className='t'+t;h.textContent=T(TEAM_N[t]).toUpperCase();u.append(...list.filter(p=>p.team===t).map(row));c.append(h,u);ul.append(c)}
    else ul.append(...list.map(row));
    if(!list.length)ul.innerHTML='<li class="none">'+T('Naskenuj QR kód mobilom alebo pridaj botov')+'</li>'}
  $('mCnt').textContent=[...players.values()].filter(p=>p.kind!=='bot').length+'/8';
}
const pic=n=>{const i=new Image();i.src='gfx/'+n+'.webp';i.alt='';return i};
// jediný údaj na obrazovke: čas alebo fáza, malým vľavo hore
function hud(){
  const m=Math.max(0,Math.floor(timeLeft/60)),x=Math.max(0,Math.floor(timeLeft%60)),c=phase==='count',n=Math.max(0,Math.ceil(phaseT));
  const t=SET.mode==='nakaza'?(c?T('Nákaza o {n}',{n}):m+':'+String(x).padStart(2,'0')):c?T('Štart o {n}',{n}):SET.mode==='lava'?T('Fáza {n}',{n:(LV.ph||1)+'/5'}):'';
  if($('info').textContent!==t)$('info').textContent=t;
}

// ---------------- QR pre priame pripojenie ----------------
function showJoin(){
  const url=location.origin+location.pathname+'?r='+code;
  $('code').textContent=code;$('codeH').textContent='#'+code;$('lnk').textContent=url.replace(/^https?:\/\//,'');
  try{$('qr').innerHTML='';new QRCode($('qr'),{text:url+(window.Lang?'&l='+Lang.cur:''),width:196,height:196,colorDark:'#000',colorLight:'#fff',correctLevel:QRCode.CorrectLevel.L})}catch(e){}
}

// ---------------- hlavná slučka ----------------
for(const m of MAPS)new Image().src='gfx/p_'+m.id+'.webp';setTimeout(()=>warm(()=>phase==='menu'&&!wantMap&&!mapWait),2500);
const drawTabs=()=>{$('mTabs').innerHTML=window.NAK_MODES.map(m=>'<button data-c="mode:'+m.id+'" style="--mc:'+m.col+'"><i>'+m.ico+'</i>'+T(m.tab||m.name)+'</button>').join('')};drawTabs();
if(window.NakRules)$('rlb').addEventListener('click',e=>{e.currentTarget.blur();NakRules.open(SET.mode)});
if(window.Lang){Lang.menu($('lang'));Lang.on(()=>{menuKey='';sndOn=null;$('mInfo').dataset.m='';drawTabs();showJoin();showNet(net.status);drawMenu()})}
rebuildBots();drawMenu();showJoin();riseReset();$('menu').className='on';
let fpsN=0,fpsT=0,qT=performance.now()+4000,last=performance.now(),acc=0,sendT=0,hudT=0,menuT=0,clock=0;
function frame(now){
  requestAnimationFrame(frame);
  // pri pauze stojí herný čas aj všetky animácie, sieť a ovládanie bežia ďalej
  const rdt=Math.min(0.1,(now-last)/1000),dt=paused?0:rdt;last=now;const t=clock+=dt;
  // vstupy hráčov (mobil/klávesnica) prepočítame na smer vo svete podľa kamery
  const ax=camAxes();
  if(keyboard){const kx=(keys.has('d')?1:0)-(keys.has('a')?1:0),ky=(keys.has('w')?1:0)-(keys.has('s')?1:0);keyboard.in.mx=kx;keyboard.in.my=ky;keyboard.in.jh=keys.has(' ');keyboard.in.hh=keys.has('f')}
  for(const p of players.values())if(p.kind!=='bot'){p.in.wx=ax.rx*p.in.mx+ax.fx*p.in.my;p.in.wz=ax.rz*p.in.mx+ax.fz*p.in.my}
  // odpojené mobily
  for(const [id,p] of players)if(p.kind==='pad'&&!paused&&now-p.seen>8000){p.view&&p.view.dispose();players.delete(id);if(lead===id)lead=[...players.values()].find(q=>q.kind==='pad')?.id||null;drawMenu()}
  if(window.NAK.pause)acc=0;else acc+=dt;while(acc>=1/60){for(const p of players.values()){p.ox=p.x;p.oy=p.y;p.oz=p.z}update(1/60,t);acc-=1/60}
  soundTick(dt);
  if(phase==='end'){phaseT-=dt;if(phaseT<=0){if(MT.on&&!MT.done)startGame();else toMenu(true)}}
  // medzi dvoma krokmi výpočtu sa poloha dopočíta, aby bol pohyb plynulý pri každej frekvencii obrazovky
  const mix=1-acc*60,lerped=[];for(const p of players.values()){if(p.ox===undefined||window.NAK.pause)continue;const dx=p.ox-p.x,dy=p.oy-p.y,dz=p.oz-p.z;if(dx*dx+dy*dy+dz*dz>4)continue;lerped.push([p,p.x,p.y,p.z]);p.x+=dx*mix;p.y+=dy*mix;p.z+=dz*mix}
  const inMenu=phase==='menu';
  if(!inMenu&&!paused)for(const p of players.values()){if(!p.view)p.view=makeChar(p);p.view.sync(t,dt);p.view.G.visible=p.view.tag.visible=p.view.ring.visible=p.view.blob.visible=!p.out;if(p.out)for(const m of p.view.dots)m.visible=false;if(window.NAK.camOverride)p.view.tag.visible=false}
  if(!inMenu&&!paused){updateCamera(dt);occlusion(dt)}for(const [p,x,y,z] of lerped){p.x=x;p.y=y;p.z=z}
  // automatická kvalita: keď hra nestíha (< 48 snímok/s), zníži rozlíšenie, vypne žiaru a nakoniec tiene
  if(!inMenu&&!paused){fpsN++;fpsT+=dt;if(fpsT>=1.5){const fps=fpsN/fpsT;fpsN=0;fpsT=0;if(qFix===null&&fps<48&&quality>0&&now-qT>2000&&!document.hidden){quality--;qT=now;applyQuality()}}}
  if(inMenu&&mapWait>0&&(mapWait-=dt)<=0)ensureMap();
  // za menu je nehybný obrázok mapy: nakreslí sa len pri zmene, aby menu nebrzdilo
  drawMovers(L.movers,window.NAK.pause?0:mix);
  if(!inMenu)draw();
  else if(menuPaint>0&&!wantMap){menuPaint--;updateCamera(1);draw()}
  sendT-=rdt;if(sendT<=0){sendT=0.2;sendState()}
  hudT-=rdt;if(hudT<=0){hudT=0.25;hud();if(phase==='end')scoreFoot();if(phase==='menu'){menuT-=1;if(menuT<=0){menuT=4;drawMenu()}}}
  document.body.dataset.phase=phase;document.body.dataset.gm=SET.mode;
}
requestAnimationFrame(frame);
// na testovanie
window.NAK={ZV,bombTick,get clock(){return clock},set clock(v){clock=v},projs,dmgP,MT,RISE,explode,zones,bombHit,endMode,shot(){updateCamera(0.016);draw();return renderer.domElement.toDataURL('image/png')},addTest(i){const p=newPlayer('t'+i,'test',KINDS[i],i,0);return p},LV,chests,fire,get mode(){return SET.mode},updateShoot,scene,renderer,get quality(){return quality},spawnItem,throwItem,astar,nearestNode,players,get L(){return L},SET,command,startGame,gloves,gloveShoot,get phase(){return phase},get paused(){return paused},items,traps,sim(sec){let t=0;for(let i=0;i<sec*60;i++){t+=1/60;clock+=1/60;update(1/60,t)}}};
