// OVOCNÁ NÁKAZA – chudé postavičky (rovnako vysoké aj široké, aby to bolo fér) s gumenými končatinami.
import * as THREE from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/jsm/utils/BufferGeometryUtils.js';

export const SLIM=['banan','mrkva','baklazan','uhorka','por','fazula','sparga','petrzlen'];
export const SLIM_INFO={banan:['#ffd93a','Banán','🍌'],mrkva:['#ff8a1e','Mrkva','🥕'],baklazan:['#9a4ae0','Baklažán','🍆'],uhorka:['#3fbf4a','Uhorka','🥒'],por:['#b8f07a','Pór','🧅'],fazula:['#6ad84a','Fazuľa','🫛'],sparga:['#5aa83a','Špargľa','🌱'],petrzlen:['#f4ead0','Petržlen','🌿']};
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:0.38,metalness:0,envMapIntensity:1.5,...o});
const sph=(r,w=22,h=16)=>new THREE.SphereGeometry(r,w,h);
const OUT=new THREE.MeshBasicMaterial({color:'#1a1020',side:THREE.BackSide});
function add(g,geo,m,x=0,y=0,z=0,s,r){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(s)o.scale.set(...s);if(r)o.rotation.set(...r);o.updateMatrix();g.add(o);return o}
function merge(g){g.updateMatrixWorld(true);const by=new Map();
  for(const o of [...g.children]){if(!o.isMesh)continue;const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());geo.applyMatrix4(o.matrix);
    for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k);
    if(!geo.attributes.uv)geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(geo);g.remove(o)}
  for(const [m,list] of by){const mesh=new THREE.Mesh(mergeGeometries(list),m);mesh.castShadow=m!==OUT;g.add(mesh)}}
// obrys ako pri hračke: zväčšená zadná strana tmavou farbou
function outline(g,geo,x,y,z,s=[1,1,1],r,k=0.05){const o=add(g,geo,OUT,x,y,z,s.map(v=>v*(1+k)),r);return o}
let rotTex=null;function rot(){if(rotTex)return rotTex;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#8a7a4a';x.fillRect(0,0,256,256);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<80;i++){x.fillStyle=['#4a3418','#7a7a30','#2e2210','#8a6430','#5a7a20'][i%5];x.globalAlpha=0.55;x.beginPath();x.ellipse(r()*256,r()*256,6+r()*28,5+r()*18,r()*3,0,7);x.fill()}
  rotTex=new THREE.CanvasTexture(c);rotTex.colorSpace=THREE.SRGBColorSpace;return rotTex}
const BLK=std('#120d0a',{roughness:0.3}),WHITE=std('#ffffff'),EYEW=std('#ffffff',{roughness:0.2}),GLOW=new THREE.MeshBasicMaterial({color:new THREE.Color('#fff23a').multiplyScalar(1.7)}),TONGUE=std('#ff5a6a'),MOUTH=std('#3a0a12');
// tvár: veľké okrúhle oči s bielkom (bez krémového okienka), ústa
function face(g,y,z,mode){
  const R=0.46,ez=z;
  if(mode==='evil'){for(const s of [-1,1]){add(g,sph(0.1,12,10),GLOW,s*0.16,y,ez,[1.4,0.6,0.5],[0,0,s*0.4]);add(g,new THREE.BoxGeometry(0.22,0.05,0.06),BLK,s*0.16,y+0.13,ez+0.01,null,[0,0,s*0.5])}
    add(g,new THREE.CircleGeometry(0.16,16,Math.PI,Math.PI),MOUTH,0,y-0.22,ez+0.01);for(let i=-2;i<=2;i++)add(g,new THREE.ConeGeometry(0.025,0.07,5),WHITE,i*0.06,y-0.24,ez+0.02,null,[Math.PI,0,0]);return}
  for(const s of [-1,1]){const ex=s*0.16;
    if(mode==='hit'){for(const r of [0.55,-0.55])add(g,new THREE.BoxGeometry(0.12,0.03,0.03),BLK,ex,y+(r>0?1:-1)*0.03,ez+0.04,null,[0,0,s*r]);continue}
    if(mode==='ko'){for(const r of [0.78,-0.78])add(g,new THREE.BoxGeometry(0.14,0.03,0.03),BLK,ex,y,ez+0.04,null,[0,0,r]);continue}
    add(g,sph(0.13,16,12),EYEW,ex,y,ez-0.03,[1,mode==='angry'?0.8:1.15,0.6]);add(g,sph(0.065,12,10),BLK,ex+s*0.01,y-(mode==='angry'?0.01:0.02),ez+0.04,[1,1.2,0.6]);add(g,sph(0.022,8,6),WHITE,ex+0.025,y+0.03,ez+0.075);
    if(mode==='angry')add(g,new THREE.BoxGeometry(0.17,0.04,0.04),BLK,ex,y+0.13,ez+0.05,null,[0,0,s*0.5]);
    if(mode==='scared')add(g,new THREE.BoxGeometry(0.14,0.03,0.03),BLK,ex,y+0.19,ez+0.03,null,[0,0,-s*0.35])}
  if(mode==='scared'){add(g,sph(0.07,12,10),MOUTH,0,y-0.22,ez,[1,1.3,0.4])}
  else if(mode==='angry'){add(g,new THREE.CircleGeometry(0.12,16,Math.PI,Math.PI),MOUTH,0,y-0.2,ez+0.01,[1.2,0.7,1]);add(g,new THREE.BoxGeometry(0.2,0.03,0.02),WHITE,0,y-0.2,ez+0.015)}
  else if(mode==='hit'){add(g,sph(0.08,12,10),MOUTH,0,y-0.23,ez,[1.3,0.9,0.4]);add(g,sph(0.04,10,8),TONGUE,0.02,y-0.27,ez+0.02,[1,0.6,0.5])}
  else add(g,sph(0.06,12,10),MOUTH,0,y-0.22,ez,[1,1,0.4]);
}
// rovnaký „rozmer“: telo od 0 po 2.3 nad bedrami, max. polomer 0.46
const H=2.3,RM=0.46;
function lathe(profile,seg=28){const pts=[];for(let i=0;i<=20;i++){const t=i/20;pts.push(new THREE.Vector2(Math.max(0.001,profile(t)*RM),t*H))}return new THREE.LatheGeometry(pts,seg)}
const LIMB={banan:'#e0a820',mrkva:'#3a9a2a',baklazan:'#3a8a3a',uhorka:'#2a7a2a',por:'#4aa03a',fazula:'#3aa02a',sparga:'#3a7a2a',petrzlen:'#3aa03a'};
function body(kind,rotten){
  const g=new THREE.Group(),mk=c=>rotten?std(new THREE.Color(c).lerp(new THREE.Color('#ffffff'),0.45),{map:rot(),roughness:0.85}):std(c,{roughness:0.3});
  const C=mk(SLIM_INFO[kind][0]),leaf=mk('#3cae2a'),dark=mk('#2a7a20');let fy=1.75,fz=RM*0.92;
  const shell=(geo,m,x=0,y=0,z=0,s,r)=>{add(g,geo,m,x,y,z,s,r);outline(g,geo,x,y,z,s||[1,1,1],r)};
  if(kind==='banan'){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0.12,0.05,0),new THREE.Vector3(-0.08,0.8,0),new THREE.Vector3(-0.05,1.6,0),new THREE.Vector3(0.2,2.3,0)]);
    const tg=new THREE.TubeGeometry(curve,30,RM*0.95,18,false);const pos=tg.attributes.position;for(let i=0;i<pos.count;i++){const yy=pos.getY(i),t=Math.max(0,Math.min(1,yy/2.3)),k=0.55+0.45*Math.sin(t*Math.PI),c=curve.getPointAt(t);pos.setX(i,c.x+(pos.getX(i)-c.x)*k);pos.setZ(i,pos.getZ(i)*k)}tg.computeVertexNormals();
    shell(tg,C);add(g,new THREE.CylinderGeometry(0.06,0.1,0.28,8),mk('#5a3a1a'),0.24,2.42,0);add(g,sph(0.1),mk('#4a2a10'),0.12,0.05,0);fz=0.36}
  else if(kind==='mrkva'){shell(lathe(t=>t<0.04?t*20:1-0.38*(1-t)**1.3*(t<0.5?1:1)-0.0*(t)),C);for(let i=0;i<7;i++)add(g,new THREE.ConeGeometry(0.09,0.8,8),leaf,(i-3)*0.05,2.65,0,null,[i%2?0.25:-0.25,0,(i-3)*0.22]);
    for(const yy of [0.5,0.9,1.3])add(g,new THREE.TorusGeometry(RM*(0.68+yy*0.13),0.018,6,20),mk('#d86a10'),0,yy,0,null,[Math.PI/2,0,0])}
  else if(kind==='baklazan'){shell(lathe(t=>t<0.05?t*16:t<0.55?0.8+0.2*Math.sin(t/0.55*Math.PI*0.5):1-0.45*((t-0.55)/0.45)**1.4),C);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add(g,new THREE.ConeGeometry(0.1,0.45,6),leaf,Math.cos(a)*0.16,2.2,Math.sin(a)*0.16,null,[-Math.sin(a)*1.9,0,Math.cos(a)*1.9])}add(g,new THREE.CylinderGeometry(0.05,0.08,0.3,8),leaf,0,2.45,0);fy=1.6}
  else if(kind==='uhorka'){const geo=new THREE.CapsuleGeometry(RM*0.92,H-RM*1.84,8,20);shell(geo,C,0,H/2,0);let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;const bm=mk('#2a8a2a');
    for(let i=0;i<34;i++){const a=r()*7,yy=0.3+r()*1.8;if(Math.cos(a)>0.45&&yy>1.3&&yy<2.1)continue;add(g,sph(0.04,6,5),bm,Math.sin(a)*RM*0.92,yy,Math.cos(a)*RM*0.92)}add(g,new THREE.CylinderGeometry(0.07,0.1,0.18,8),mk('#6a4a1a'),0,2.35,0)}
  else if(kind==='por'){const wb=mk('#f4f0dc'),lg=mk('#b8f07a');const g1=new THREE.CylinderGeometry(RM*0.9,RM*0.95,1.3,22);shell(g1,wb,0,0.65,0);const g2=new THREE.CylinderGeometry(RM*0.85,RM*0.9,0.9,22);shell(g2,lg,0,1.75,0);
    for(let i=0;i<5;i++)add(g,new THREE.BoxGeometry(0.34,1.0,0.06),dark,(i-2)*0.1,2.6,0,null,[0,i*0.6,(i-2)*0.28]);for(let i=0;i<8;i++)add(g,new THREE.CylinderGeometry(0.008,0.008,0.22,4),mk('#d8c8a0'),(i-3.5)*0.06,-0.05,0,null,[0,0,(i-3.5)*0.2]);fy=1.55}
  else if(kind==='fazula'){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.05,0),new THREE.Vector3(0.1,0.8,0),new THREE.Vector3(0.1,1.6,0),new THREE.Vector3(-0.05,2.3,0)]);
    const tg=new THREE.TubeGeometry(curve,30,RM*0.9,16,false);const pos=tg.attributes.position;for(let i=0;i<pos.count;i++){const yy=pos.getY(i),t=Math.max(0,Math.min(1,yy/2.3)),k=0.6+0.4*Math.sin(t*Math.PI),c=curve.getPointAt(t);pos.setX(i,c.x+(pos.getX(i)-c.x)*k);pos.setZ(i,pos.getZ(i)*k*0.85)}tg.computeVertexNormals();shell(tg,C);
    for(const yy of [0.35,0.75,1.2])add(g,sph(0.2,12,10),mk('#8ae86a'),0.12,yy,-0.25,[0.9,1,0.7]);add(g,new THREE.ConeGeometry(0.05,0.3,6),dark,-0.05,2.5,0,null,[0,0,0.3]);fz=0.36}
  else if(kind==='sparga'){shell(lathe(t=>t<0.04?t*22:t<0.8?0.86:0.86-0.86*((t-0.8)/0.2)**1.6),C);const sc=mk('#7a4a9a');for(let i=0;i<14;i++){const yy=1.85+(i%7)*0.07,a=i*2.4;add(g,new THREE.ConeGeometry(0.1,0.26,5),sc,Math.sin(a)*0.24*(1-(yy-1.8)*1.2),yy,Math.cos(a)*0.24*(1-(yy-1.8)*1.2),null,[Math.cos(a)*0.4,0,-Math.sin(a)*0.4])}
    for(const yy of [0.6,1.1,1.5]){const a=yy*5;add(g,new THREE.ConeGeometry(0.08,0.22,5),sc,Math.sin(a)*RM*0.85,yy,Math.cos(a)*RM*0.85,null,[0.5,0,0])}fy=1.45}
  else if(kind==='petrzlen'){shell(lathe(t=>t<0.05?t*10:0.5+0.5*Math.min(1,t/0.75)-(t>0.92?(t-0.92)*4:0)),C);for(const yy of [0.4,0.8,1.2,1.6])add(g,new THREE.TorusGeometry(RM*(0.5+yy*0.28),0.012,6,20),mk('#d8c8a0'),0,yy,0,null,[Math.PI/2,0,0]);
    for(let i=0;i<5;i++){const st=new THREE.CylinderGeometry(0.03,0.03,0.6,6);add(g,st,leaf,(i-2)*0.09,2.55,0,null,[0,0,(i-2)*0.3]);for(let k=0;k<3;k++)add(g,sph(0.12,10,8),leaf,(i-2)*0.09+Math.sin((i-2)*0.3)*0.3+(k-1)*0.08,2.85+(k%2)*0.06,(k-1)*0.06,[1,0.7,1])}fy=1.6}
  if(rotten){let s=13;const r=()=>(s=(s*16807)%2147483647)/2147483647;const SL=std('#8fe02a',{emissive:'#4aa000',emissiveIntensity:0.55,roughness:0.15});for(let i=0;i<6;i++){const a=r()*2.6-1.3+(i%2?Math.PI:0);add(g,sph(0.06+r()*0.05,8,6),SL,Math.sin(a)*RM,0.4+r()*1.4,Math.cos(a)*RM,[1,1.7,1])}}
  merge(g);
  const faces={};for(const mode of rotten?['evil']:['scared','angry','hit','ko','calm']){const fg=new THREE.Group();face(fg,fy,fz,mode);merge(fg);fg.visible=mode===(rotten?'evil':'calm');g.add(fg);faces[mode]=fg}
  return {g,faces,fy};
}
// gumená postavička: dlhé ruky s rukavicami, dlhé nohy s veľkými topánkami (kĺby: bedrá, kolená, ramená, lakte)
export function buildSlim(kind,opt={}){
  kind=SLIM.includes(kind)?kind:'banan';
  const root=new THREE.Group(),spine=new THREE.Group(),head=new THREE.Group();const legTop=0.95;
  spine.position.y=legTop;root.add(spine);
  const hb=body(kind,false),rb=body(kind,true);rb.g.visible=false;spine.add(hb.g,rb.g,head);
  const limb=std(LIMB[kind],{roughness:0.45}),glove=std(opt.glove||'#ffffff',{roughness:0.35}),shoe=std(opt.shoe||'#e8402a',{roughness:0.35}),sole=std('#fff4e0');
  const seg=(g,len,r,m,y0=0)=>{const geo=new THREE.CapsuleGeometry(r,len,6,10);add(g,geo,m,0,y0-len/2-r*0.3,0).castShadow=true;add(g,geo,OUT,0,y0-len/2-r*0.3,0,[1.18,1.04,1.18])};
  const hip=[],knee=[],sh=[],elb=[];
  for(const i of [0,1]){const s=i?1:-1;
    const h=new THREE.Group();h.position.set(s*0.2,legTop,0);root.add(h);seg(h,0.3,0.09,limb);
    const k=new THREE.Group();k.position.y=-0.45;h.add(k);seg(k,0.25,0.085,limb);
    const sg=sph(0.2,16,12);add(k,sg,shoe,0,-0.42,0.1,[1,0.7,1.5]).castShadow=true;add(k,sg,OUT,0,-0.42,0.1,[1.08,0.78,1.58]);add(k,new THREE.CylinderGeometry(0.2,0.21,0.06,16),sole,0,-0.53,0.1,[1,1,1.45]);
    hip.push(h);knee.push(k);
    const base=new THREE.Group();base.position.set(s*RM*0.95,1.35,0);base.rotation.z=s*0.35;spine.add(base);
    const a=new THREE.Group();base.add(a);seg(a,0.32,0.08,limb);
    const e=new THREE.Group();e.position.y=-0.48;a.add(e);seg(e,0.26,0.075,limb);
    const gg=sph(0.17,16,12);add(e,gg,glove,0,-0.46,0.02,[1,1,0.85]).castShadow=true;add(e,gg,OUT,0,-0.46,0.02,[1.1,1.1,0.95]);add(e,sph(0.07,10,8),glove,s*-0.13,-0.4,0.06);
    sh.push(a);elb.push(e)}
  const healthy=new THREE.Color(LIMB[kind]),rotC=new THREE.Color('#3a2a14');
  return {root,spine,head,hip,knee,sh,elb,legTop,height:3.25,
    setFace(m){for(const [k,f] of Object.entries(hb.faces))f.visible=k===m},
    setRotten(v){hb.g.visible=!v;rb.g.visible=v;limb.color.copy(v?rotC:healthy)}};
}
