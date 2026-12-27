// OVOCNÁ STRIEĽAČKA – modely zbraní, tajomná truhla, štít a efekty (hlaveň mieri v smere +z)
import * as THREE from './vendor/three.module.min.js';

export const WEAPONS={
  noz:{name:'Nôž',col:'#c8ccd8'},pistol:{name:'Pištoľ',col:'#3a8ad8'},smg:{name:'Samopal',col:'#a04ad8'},rifle:{name:'Útočná puška',col:'#f0a020'},
  shotgun:{name:'Brokovnica',col:'#b0603a'},sniper:{name:'Ostreľovačka',col:'#2aa8b8'},bazuka:{name:'Bazuka',col:'#5ab04a'},plasma:{name:'Plazmová puška',col:'#c060ff'},
  granat:{name:'Granátomet',col:'#7a9a3a'},pulse:{name:'Pulzné delo',col:'#3ac8ff'},laser:{name:'Laserové delo',col:'#ff2a6a'},grenade:{name:'Granáty',col:'#ff7a2a'}};
const MS={};const m=(c,o={})=>MS[c+JSON.stringify(o)]||=new THREE.MeshStandardMaterial({color:c,roughness:0.38,metalness:0.25,...o});
const GUN=()=>m('#2e3138',{metalness:0.65,roughness:0.32}),DARK=()=>m('#17181c',{metalness:0.5,roughness:0.45}),WOOD=()=>m('#8a4a22',{roughness:0.6,metalness:0});
function bx(g,w,h,d,mt,x,y,z,r){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);o.position.set(x,y,z);if(r)o.rotation.set(...r);o.castShadow=true;g.add(o);return o}
function cy(g,r1,r2,h,mt,x,y,z,seg=16,axis='z'){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mt);o.position.set(x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;o.castShadow=true;g.add(o);return o}
export function weaponModel(kind){
  const g=new THREE.Group(),A=m(WEAPONS[kind]?.col||'#888',{metalness:0.35,roughness:0.3}),G=GUN(),D=DARK();
  if(kind==='noz'){bx(g,0.14,0.16,0.5,D,0,0,-0.1);bx(g,0.3,0.06,0.08,m('#c8a040',{metalness:0.8}),0,0,0.16);const b=bx(g,0.05,0.16,0.85,m('#eef2f8',{metalness:0.95,roughness:0.12}),0,0.01,0.6);const tip=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.25,4),b.material);tip.rotation.x=Math.PI/2;tip.scale.x=0.4;tip.position.set(0,0.01,1.13);g.add(tip)}
  if(kind==='pistol'){bx(g,0.22,0.3,0.95,G,0,0.12,0.25);bx(g,0.23,0.08,0.9,A,0,0.3,0.25);bx(g,0.2,0.55,0.28,D,0,-0.18,-0.05,[0.25,0,0]);cy(g,0.07,0.07,0.2,D,0,0.17,0.8);bx(g,0.05,0.07,0.07,A,0,0.37,0.65)}
  if(kind==='smg'){bx(g,0.26,0.36,1.3,G,0,0.12,0.3);bx(g,0.27,0.1,1.0,A,0,0.33,0.3);bx(g,0.18,0.75,0.24,D,0,-0.38,0.5,[0.12,0,0]);bx(g,0.2,0.5,0.24,D,0,-0.2,-0.1,[0.3,0,0]);bx(g,0.12,0.12,0.7,D,0,0.15,-0.6);bx(g,0.1,0.32,0.12,D,0,0.02,-0.95);cy(g,0.07,0.07,0.45,D,0,0.16,1.15);cy(g,0.1,0.1,0.12,A,0,0.16,1.4)}
  if(kind==='rifle'){bx(g,0.26,0.38,1.6,G,0,0.12,0.35);bx(g,0.27,0.12,0.8,A,0,0.08,0.75);bx(g,0.2,0.7,0.3,D,0,-0.35,0.45,[0.22,0,0]);bx(g,0.2,0.5,0.24,D,0,-0.2,-0.15,[0.3,0,0]);bx(g,0.24,0.42,0.75,A,0,0.05,-0.75);cy(g,0.06,0.06,0.7,D,0,0.16,1.45);bx(g,0.1,0.12,0.5,D,0,0.38,0.2);cy(g,0.08,0.08,0.4,m('#9ad8ff',{metalness:0.3,roughness:0.05}),0,0.48,0.2)}
  if(kind==='shotgun'){cy(g,0.1,0.1,1.7,G,0,0.2,0.6);cy(g,0.1,0.1,1.5,G,0,0.0,0.5);bx(g,0.24,0.2,0.6,WOOD(),0,0.0,0.75);bx(g,0.22,0.4,0.5,G,0,0.12,-0.1);bx(g,0.2,0.5,0.24,WOOD(),0,-0.2,-0.25,[0.3,0,0]);bx(g,0.22,0.38,0.85,WOOD(),0,-0.02,-0.8,[-0.08,0,0])}
  if(kind==='sniper'){bx(g,0.24,0.32,1.5,G,0,0.12,0.2);cy(g,0.055,0.055,1.4,D,0,0.16,1.6);cy(g,0.13,0.13,0.9,D,0,0.48,0.25);cy(g,0.1,0.1,0.03,m('#9ad8ff',{metalness:0.3,roughness:0.05,emissive:'#3a8aff',emissiveIntensity:0.6}),0,0.48,0.72);bx(g,0.2,0.5,0.24,D,0,-0.2,-0.15,[0.3,0,0]);bx(g,0.22,0.45,0.9,A,0,0.02,-0.9);bx(g,0.05,0.5,0.05,D,0.12,-0.1,1.7,[0.4,0,0]);bx(g,0.05,0.5,0.05,D,-0.12,-0.1,1.7,[0.4,0,0])}
  if(kind==='bazuka'){cy(g,0.3,0.3,2.4,A,0,0.3,0.2,20);cy(g,0.36,0.36,0.3,D,0,0.3,1.35,20);cy(g,0.38,0.3,0.4,D,0,0.3,-1.05,20);bx(g,0.18,0.5,0.28,D,0,-0.15,0.25);bx(g,0.12,0.25,0.45,D,0,0.68,0.3);const rk=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.5,14),m('#e8402a'));rk.rotation.x=Math.PI/2;rk.position.set(0,0.3,1.7);g.add(rk)}
  if(kind==='plasma'){bx(g,0.3,0.4,1.3,m('#e8e8f4',{metalness:0.4,roughness:0.25}),0,0.12,0.2);const core=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.9,14),new THREE.MeshBasicMaterial({color:new THREE.Color('#d080ff').multiplyScalar(2.2)}));core.rotation.x=Math.PI/2;core.position.set(0,0.36,0.25);g.add(core);
    for(const z of [-0.1,0.25,0.6])cy(g,0.16,0.16,0.08,A,0,0.36,z);cy(g,0.12,0.18,0.5,A,0,0.14,1.05);bx(g,0.2,0.5,0.24,D,0,-0.2,-0.1,[0.3,0,0]);bx(g,0.22,0.36,0.6,A,0,0.05,-0.65)}
  if(kind==='granat'){cy(g,0.24,0.24,1.1,G,0,0.25,0.65,18);cy(g,0.28,0.28,0.12,A,0,0.25,1.2,18);cy(g,0.36,0.36,0.5,A,0,0.22,0.0,8);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;cy(g,0.08,0.08,0.52,D,Math.cos(a)*0.24,0.22+Math.sin(a)*0.24,0.0,8)}
    bx(g,0.2,0.5,0.24,D,0,-0.2,-0.3,[0.3,0,0]);bx(g,0.22,0.36,0.7,WOOD(),0,0.08,-0.8);bx(g,0.18,0.4,0.2,D,0,-0.05,0.55,[0.1,0,0])}
  if(kind==='pulse'){bx(g,0.36,0.44,1.2,m('#2a3a5a',{metalness:0.6,roughness:0.3}),0,0.15,0.1);const core=new THREE.MeshBasicMaterial({color:new THREE.Color('#5ae0ff').multiplyScalar(2.4)});
    for(const z of [0.55,0.8,1.05,1.3]){const r=new THREE.Mesh(new THREE.TorusGeometry(0.26,0.06,8,20),A);r.position.set(0,0.2,z);g.add(r)}const c=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.95,12),core);c.rotation.x=Math.PI/2;c.position.set(0,0.2,0.95);g.add(c);
    bx(g,0.2,0.5,0.24,D,0,-0.2,-0.1,[0.3,0,0]);bx(g,0.24,0.38,0.6,A,0,0.08,-0.75)}
  if(kind==='laser'){const W=m('#f4f4fa',{metalness:0.3,roughness:0.2});cy(g,0.22,0.3,1.7,W,0,0.22,0.45,20);cy(g,0.32,0.32,0.18,A,0,0.22,1.3,20);
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.05,20),new THREE.MeshBasicMaterial({color:new THREE.Color('#ff3a6a').multiplyScalar(2.5)}));lens.rotation.x=Math.PI/2;lens.position.set(0,0.22,1.4);g.add(lens);
    for(const z of [-0.1,0.3,0.7])cy(g,0.33,0.33,0.06,A,0,0.22,z,20);bx(g,0.2,0.5,0.24,D,0,-0.2,-0.05,[0.3,0,0]);bx(g,0.12,0.28,0.5,D,0,0.6,0.3);bx(g,0.24,0.4,0.6,A,0,0.08,-0.75)}
  if(kind==='grenade'){const b=new THREE.Mesh(new THREE.SphereGeometry(0.32,14,10),m('#3a6a2a',{roughness:0.5}));b.scale.y=1.2;b.position.y=0.2;g.add(b);cy(g,0.12,0.12,0.18,m('#c8c8d0',{metalness:0.7}),0,0.62,0,8,'y');bx(g,0.06,0.3,0.12,m('#c8c8d0',{metalness:0.7}),0.18,0.5,0)}
  g.userData.muzzle=kind==='bazuka'?1.9:kind==='sniper'?2.3:kind==='shotgun'?1.45:kind==='rifle'?1.8:kind==='smg'?1.5:kind==='plasma'?1.3:kind==='noz'||kind==='grenade'?0:kind==='granat'?1.3:kind==='pulse'?1.45:kind==='laser'?1.45:0.9;
  return g;
}
// tajomná truhla (spawn náhodnej zbrane)
export function mysteryChest(){
  const g=new THREE.Group(),gold=m('#ffb020',{metalness:0.8,roughness:0.25}),dark=m('#2a2238',{metalness:0.4,roughness:0.4});
  bx(g,2.2,1.2,1.5,dark,0,0.6,0);const lid=bx(g,2.25,0.45,1.55,dark,0,1.42,0);
  for(const x of [-1.05,1.05])for(const y of [0.6,1.4])bx(g,0.14,y===0.6?1.22:0.47,1.6,gold,x,y,0);bx(g,2.3,0.12,1.6,gold,0,1.2,0);bx(g,2.3,0.12,1.6,gold,0,0.06,0);
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#ffc21a';x.font='900 110px system-ui';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff8a00';x.shadowBlur=12;x.fillText('?',64,70);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const q=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.9),new THREE.MeshBasicMaterial({map:t,transparent:true,color:new THREE.Color(1.8,1.8,1.8)}));q.position.set(0,0.65,0.77);g.add(q);
  const glow=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,4,24,1,true),new THREE.MeshBasicMaterial({color:'#ffc040',transparent:true,opacity:0.14,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.y=2;g.add(glow);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.5,1.8,40),new THREE.MeshBasicMaterial({color:new THREE.Color('#ffc040').multiplyScalar(1.6),transparent:true,opacity:0.85,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=0.04;g.add(ring);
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
export function shell(){const o=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.18,8),m('#e8b030',{metalness:0.9,roughness:0.2}));o.castShadow=true;return o}
