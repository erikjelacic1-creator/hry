// OVOCNÁ STRIEĽAČKA – zbrane (modely z Blenderu v gfx/zbrane.bin), tajomná truhla, štít a efekty (hlaveň mieri v smere +z)
import * as THREE from './vendor/three.module.min.js';
import {RIM} from './fruit.js';
import {PACKS,prop,unzip} from './gfx.js';

export const WEAPONS={
  noz:{name:'Nôž',col:'#c8ccd8'},pistol:{name:'Pištoľ',col:'#3a8ad8'},smg:{name:'Samopal',col:'#a04ad8'},rifle:{name:'Útočná puška',col:'#f0a020'},
  shotgun:{name:'Brokovnica',col:'#b0603a'},sniper:{name:'Ostreľovačka',col:'#2aa8b8'},bazuka:{name:'Bazuka',col:'#5ab04a'},plasma:{name:'Plazmová puška',col:'#c060ff'},
  granat:{name:'Granátomet',col:'#7a9a3a'},pulse:{name:'Pulzné delo',col:'#3ac8ff'},laser:{name:'Laserové delo',col:'#ff2a6a'},grenade:{name:'Granáty',col:'#ff7a2a'},glove:{name:'Boxerská rukavica',col:'#ff3a4a'}};
// všetky zbrane zdieľajú jednu geometriu a jeden materiál; farby a tienenie kútov sú vo vrcholoch
const PARTS={};let MAT=null;
export async function loadWeapons(){
  const buf=await unzip('zbrane'),hl=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));
  const n=h.n,o=4+hl,F=new Float32Array(buf,o,n*5),B=new Int8Array(buf,o,n*20),U=new Uint8Array(buf,o,n*20),I=new Uint32Array(buf,o+n*20,h.i);
  const pos=new Float32Array(n*3),nor=new Int8Array(n*4),col=new Uint16Array(n*4),id=new Float32Array(n);
  const lin=Array.from({length:256},(_,i)=>{const s=i/255;return Math.round(65535*(s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4))});
  for(let i=0;i<n;i++){for(let j=0;j<3;j++){pos[i*3+j]=F[i*5+j];nor[i*4+j]=B[i*20+12+j];col[i*4+j]=lin[U[i*20+16+j]]}col[i*4+3]=65535;id[i]=Math.round(U[i*20+19]/60)}
  const A={position:new THREE.BufferAttribute(pos,3),normal:new THREE.BufferAttribute(nor,4,true),color:new THREE.BufferAttribute(col,4,true),aId:new THREE.BufferAttribute(id,1)};
  for(const [k,[s,c]] of Object.entries(h.parts)){const g=new THREE.BufferGeometry();for(const q in A)g.setAttribute(q,A[q]);g.setIndex(new THREE.BufferAttribute(I.subarray(s,s+c),1));
    const bb=new THREE.Box3(),v=new THREE.Vector3();for(let i=s;i<s+c;i++)bb.expandByPoint(v.fromBufferAttribute(A.position,I[i]));g.boundingBox=bb;g.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());g.userData.keep=true;PARTS[k]=g}
  MAT=new THREE.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:0.34});MAT.userData.keep=true;
  MAT.onBeforeCompile=s=>{s.uniforms.uRim=RIM.col;s.uniforms.uRK=RIM.k;s.vertexShader='attribute float aId;varying float vId;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvId=aId;');
    s.fragmentShader='uniform float uRK;uniform vec3 uRim;varying float vId;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vId<.5?.36:vId<1.5?.6:vId<2.5?.22:.14;')
    .replace('#include <opaque_fragment>',`float fr=pow(1.0-saturate(dot(normalize(vViewPosition),normal)),2.4);vec3 wn=inverseTransformDirection(normal,viewMatrix);
    outgoingLight+=uRim*fr*uRK*(.35+.65*smoothstep(-.35,.7,wn.y))*(.30+diffuseColor.rgb);if(vId>3.5)outgoingLight=diffuseColor.rgb*1.25+.10;
    #include <opaque_fragment>`)};
  MAT.customProgramCacheKey=()=>'nakgun';
}
const part=k=>{const m=new THREE.Mesh(PARTS[k],MAT);m.userData.merged=true;return m};
const MUZZLE={bazuka:1.95,sniper:2.35,shotgun:1.5,rifle:1.9,smg:1.45,plasma:1.32,noz:0,grenade:0,granat:1.32,pulse:1.5,laser:1.42};
export function weaponModel(kind){const g=new THREE.Group();if(kind==='glove'){const h=part('rukavH');h.position.set(0,0.22,0.5);h.scale.setScalar(1.15);g.add(part('rukavT'),h);g.userData.head=h}else g.add(part(kind));g.userData.muzzle=MUZZLE[kind]??0.9;return g}
// vystrelená päsť na pružine: hlava + špirála, ktorá sa naťahuje v smere +z
let _sp=null;export function gloveFx(){
  if(!_sp){const pts=[];for(let i=0;i<=180;i++){const a=i/180*Math.PI*2*10;pts.push(new THREE.Vector3(Math.cos(a)*0.17,Math.sin(a)*0.17,i/180))}
    _sp=[new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),260,0.035,6),new THREE.MeshStandardMaterial({color:'#dfe3f2',metalness:0.35,roughness:0.3})];_sp[0].userData.keep=_sp[1].userData.keep=true}
  const g=new THREE.Group(),spring=new THREE.Mesh(_sp[0],_sp[1]),head=part('rukavH');spring.userData.merged=true;head.scale.setScalar(1.5);g.add(spring,head);return {g,spring,head}}
export const pickupModel=t=>part(t==='ar'?'stit':'lekar');
// tajomná truhla (spawn náhodnej zbrane)
let gm=null;
export function mysteryChest(){
  const g=new THREE.Group();if(PACKS.props)g.add(prop('truhla',2.4,1.75,1.7,0,0,0));
  gm||=[new THREE.MeshBasicMaterial({color:'#ffd060',transparent:true,opacity:0.16,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),new THREE.MeshBasicMaterial({color:'#ffc62e',transparent:true,opacity:0.9,side:THREE.DoubleSide,fog:false})];gm.forEach(x=>x.userData.keep=true);
  const glow=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.4,3.4,28,1,true),gm[0]);glow.position.y=1.7;g.add(glow);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.6,1.82,40),gm[1]);ring.rotation.x=-Math.PI/2;ring.position.y=0.06;g.add(ring);
  return g;
}
// šesťuholníkový energetický štít
export function hexShield(){
  const g=new THREE.Group();const s=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,0.08,6),new THREE.MeshBasicMaterial({color:'#4ab8ff',transparent:true,opacity:0.32,depthWrite:false,blending:THREE.AdditiveBlending}));s.rotation.set(Math.PI/2,0,Math.PI/6);g.add(s);
  const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.1,1.1,0.08,6)),new THREE.LineBasicMaterial({color:new THREE.Color('#9ae0ff').multiplyScalar(2)}));e.rotation.copy(s.rotation);g.add(e);
  for(let i=0;i<7;i++){const a=i/6*Math.PI*2,r=i===6?0:0.55;const h=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CircleGeometry(0.3,6)),new THREE.LineBasicMaterial({color:'#7ad0ff',transparent:true,opacity:0.7}));h.position.set(Math.cos(a)*r,Math.sin(a)*r,0.05);h.rotation.z=Math.PI/6;g.add(h)}
  return g;
}
export function muzzleFlash(){const g=new THREE.Group();const mt=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd060').multiplyScalar(3),transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending});
  const c=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.9,8),mt);c.rotation.x=Math.PI/2;c.position.z=0.45;g.add(c);for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.55,4),mt);const a=i/5*Math.PI*2;s.position.set(Math.cos(a)*0.2,Math.sin(a)*0.2,0.15);s.rotation.set(Math.PI/2+Math.sin(a)*0.8,0,-Math.cos(a)*0.8);g.add(s)}
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),mt));return g}
