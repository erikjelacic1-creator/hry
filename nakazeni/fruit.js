// OVOCNÁ NÁKAZA – postavičky z ovocia a zeleniny. Zdraví sú vyľakaní, nakazení sú hnilí a zlí.
import * as THREE from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/jsm/utils/BufferGeometryUtils.js';

// poradie zodpovedá window.NAK_COLS (farba menovky, názov, emoji)
export const KINDS=['jahoda','mrkva','banan','paradajka','brokolica','baklazan','jablko','pomaranc','hrib','cucoriedka','uhorka','hruska'];

const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:0.42,metalness:0,envMapIntensity:1.6,...o});
const sph=(r,w=24,h=18)=>new THREE.SphereGeometry(r,w,h);
const lathe=(pts,seg=36)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg);
let rotTex=null;
function rot(){if(rotTex)return rotTex;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#8a7a4a';x.fillRect(0,0,256,256);
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<80;i++){x.fillStyle=['#4a3418','#7a7a30','#2e2210','#8a6430','#5a7a20'][i%5];x.globalAlpha=0.55;x.beginPath();x.ellipse(rnd()*256,rnd()*256,6+rnd()*28,5+rnd()*18,rnd()*3,0,7);x.fill()}
  rotTex=new THREE.CanvasTexture(c);rotTex.colorSpace=THREE.SRGBColorSpace;rotTex.wrapS=rotTex.wrapT=THREE.RepeatWrapping;return rotTex}

// zlúči statické diely jedného telíčka podľa materiálu (menej kreslení = plynulejšia hra)
function merge(g){
  g.updateMatrixWorld(true);const by=new Map();
  for(const o of [...g.children]){if(!o.isMesh)continue;const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());geo.applyMatrix4(o.matrix);
    for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k);
    if(!geo.attributes.uv)geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(geo);g.remove(o);o.geometry.dispose()}
  for(const [m,list] of by){const mg=mergeGeometries(list);for(const l of list)l.dispose();const mesh=new THREE.Mesh(mg,m);mesh.castShadow=true;g.add(mesh)}
}
function add(g,geo,m,x=0,y=0,z=0,s,r){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(s)o.scale.set(...s);if(r)o.rotation.set(...r);o.updateMatrix();g.add(o);return o}

const CREAM=std('#fbe7cf',{roughness:0.55}),BLK=std('#120d0a',{roughness:0.3}),WHITE=std('#ffffff'),SLIME=std('#8fe02a',{emissive:'#4aa000',emissiveIntensity:0.55,roughness:0.15});
const GLOW=new THREE.MeshBasicMaterial({color:new THREE.Color('#fff23a').multiplyScalar(1.7)}),GUM=std('#1a0a04'),TOOTH=std('#e8e0b0'),SWEAT=std('#8fd8ff',{roughness:0.05,transparent:true,opacity:0.85});
// tvár: vyľakaná (krémové okienko, veľké oči, zdvihnuté obočie, ústa „O“, kvapka potu) / zlá (žiariace šikmé oči, zúbky)
function face(g,y,z,F,mode){
  if(mode==='evil'){
    for(const s of [-1,1]){add(g,sph(F*0.15,14,10),GLOW,s*F*0.3,y+F*0.05,z,[1.35,0.6,0.5],[0,0,s*0.4]);add(g,new THREE.BoxGeometry(F*0.4,F*0.09,F*0.1),BLK,s*F*0.3,y+F*0.26,z+F*0.02,null,[0,0,s*0.5])}
    add(g,new THREE.CircleGeometry(F*0.3,18,Math.PI,Math.PI),GUM,0,y-F*0.16,z+F*0.01,[1.15,0.85,1]);
    for(let i=-2;i<=2;i++)add(g,new THREE.ConeGeometry(F*0.045,F*0.11,5),TOOTH,i*F*0.11,y-F*0.2,z+F*0.03,null,[Math.PI,0,0]);
    return}
  add(g,sph(F*0.58),CREAM,0,y,z-F*0.12,[1,0.8,0.34]);
  const ez=z+F*0.06;
  for(const s of [-1,1]){const ex=s*F*0.17,ey=y+F*0.03;
    if(mode==='hit'){for(const r of [0.55,-0.55])add(g,new THREE.BoxGeometry(F*0.15,F*0.035,F*0.035),BLK,ex+s*F*0.02,ey+(r>0?1:-1)*F*0.035,ez,null,[0,0,s*r])}
    else if(mode==='ko'){for(const r of [0.78,-0.78])add(g,new THREE.BoxGeometry(F*0.17,F*0.035,F*0.035),BLK,ex,ey,ez,null,[0,0,r])}
    else{add(g,new THREE.CapsuleGeometry(F*0.05,mode==='angry'?F*0.05:F*0.11,6,10),BLK,ex,ey,ez);add(g,sph(F*0.026,8,6),WHITE,ex+F*0.016,ey+F*0.07,z+F*0.11)}
    if(mode==='scared')add(g,new THREE.BoxGeometry(F*0.17,F*0.035,F*0.035),BLK,s*F*0.18,y+F*0.22,z+F*0.05,null,[0,0,-s*0.5]);
    if(mode==='angry')add(g,new THREE.BoxGeometry(F*0.2,F*0.045,F*0.04),BLK,s*F*0.17,y+F*0.15,z+F*0.06,null,[0,0,s*0.55]);
  }
  if(mode==='scared'){add(g,new THREE.TorusGeometry(F*0.05,F*0.02,8,14),BLK,0,y-F*0.15,z+F*0.06,[1,1.3,1]);add(g,sph(F*0.08,12,10),SWEAT,F*0.5,y+F*0.32,z-F*0.1,[0.8,1.2,0.8])}
  if(mode==='angry')add(g,new THREE.BoxGeometry(F*0.16,F*0.035,F*0.03),BLK,0,y-F*0.15,z+F*0.06,null,[0,0,0.08]);
  if(mode==='hit'){add(g,new THREE.TorusGeometry(F*0.06,F*0.02,8,14,Math.PI),BLK,0,y-F*0.19,z+F*0.06);add(g,sph(F*0.07,12,10),SWEAT,-F*0.48,y+F*0.3,z-F*0.1,[0.8,1.2,0.8])}
  if(mode==='ko')add(g,new THREE.TorusGeometry(F*0.055,F*0.02,8,14),BLK,0,y-F*0.16,z+F*0.06,[1,1.2,1]);
}
// doplnky na hlavu: okuliare s páskou a slúchadlá, slnečné okuliare, pirátska šatka, šiltovka
const ACC_M={strap:std('#2a2a32',{roughness:0.5}),lens:std('#9ad8ff',{roughness:0.05,metalness:0.2,envMapIntensity:3}),rim:std('#4a4a52',{metalness:0.6,roughness:0.3}),shade:std('#0a0a10',{roughness:0.1,envMapIntensity:3}),red:std('#d8283a'),cap:std('#2a6ad8')};
function accessory(g,acc,fy,fz,ax){if(!acc)return;
  const top=fy+0.62;
  if(acc==='goggles'){add(g,new THREE.TorusGeometry(ax*0.98,0.06,8,32),ACC_M.strap,0,fy+0.42,0,[1,1,0.95],[Math.PI/2+0.12,0,0]);
    for(const s of [-1,1]){add(g,new THREE.CylinderGeometry(0.2,0.2,0.14,20),ACC_M.rim,s*0.25,fy+0.45,fz*0.93,null,[Math.PI/2-0.25,0,0]);add(g,new THREE.CylinderGeometry(0.15,0.15,0.16,20),ACC_M.lens,s*0.25,fy+0.45,fz*0.93+0.02,null,[Math.PI/2-0.25,0,0])}
    add(g,new THREE.TorusGeometry(ax*0.72,0.07,8,24,Math.PI),ACC_M.strap,0,fy+0.55,0,null,[0,Math.PI/2,0]);for(const s of [-1,1])add(g,new THREE.CylinderGeometry(0.26,0.26,0.2,18),ACC_M.rim,s*ax*0.86,fy+0.3,0,null,[0,0,Math.PI/2])}
  if(acc==='shades'){add(g,new THREE.BoxGeometry(0.78,0.05,0.05),ACC_M.shade,0,fy+0.1,fz+0.08);for(const s of [-1,1])add(g,new THREE.BoxGeometry(0.32,0.2,0.05),ACC_M.shade,s*0.2,fy+0.04,fz+0.08,null,[0,0,s*0.08])}
  if(acc==='bandana'){add(g,new THREE.TorusGeometry(ax*0.9,0.1,8,28),ACC_M.red,0,fy+0.4,0,null,[Math.PI/2+0.1,0,0]);add(g,sph(0.14,10,8),ACC_M.red,0,fy+0.38,-ax*0.9);for(const s of [-1,1])add(g,new THREE.BoxGeometry(0.1,0.4,0.1),ACC_M.red,s*0.12,fy+0.2,-ax*0.95,null,[0.3,0,s*0.3])}
  if(acc==='cap'){add(g,sph(ax*0.75,20,10,0,Math.PI*2,0,Math.PI/2),ACC_M.cap,0,fy+0.48,0,[1,0.6,1]);add(g,new THREE.CylinderGeometry(0.5,0.5,0.05,20,1,false,-Math.PI/2,Math.PI),ACC_M.cap,0,fy+0.5,ax*0.55,[1,1,1.4])}
}
function leaves(g,y,n,len,m,tilt=0.45){for(let i=0;i<n;i++){const a=i/n*Math.PI*2;add(g,sph(1,10,8),m,Math.cos(a)*len*0.35,y,Math.sin(a)*len*0.35,[len*0.18,len*0.06,len*0.5],[tilt,-a+Math.PI/2,0])}}

// jedno telíčko (bez rúk a nôh); súradnice: spodok ~0.3, výška 2–2.8
const BASE={jahoda:'#e3262e',mrkva:'#ff8a1e',banan:'#ffd93a',paradajka:'#e8322a',brokolica:'#9bd85a',baklazan:'#5a2a8a',jablko:'#d8262a',pomaranc:'#ff9a1a',hrib:'#f3e2c4',cucoriedka:'#3a56c8',uhorka:'#3f9a3a',hruska:'#c8d24a'};
const LIMB={jahoda:'#c41f28',mrkva:'#6b3a1f',banan:'#e0b020',paradajka:'#6b3a1f',brokolica:'#7cc444',baklazan:'#3a1a5a',jablko:'#a01a1a',pomaranc:'#6b3a1f',hrib:'#d8c4a0',cucoriedka:'#24307a',uhorka:'#2a6a26',hruska:'#7a5a2a'};
function body(kind,rotten,o={}){
  const g=new THREE.Group();
  const mk=c=>rotten?std(new THREE.Color(c).lerp(new THREE.Color('#ffffff'),0.5),{map:rot(),roughness:0.85}):std(c,{roughness:0.32});
  const leaf=std(rotten?'#4a4a18':'#3cae2a',{roughness:0.5}),stem=std(rotten?'#3a2a10':'#5a3a1a');
  const B=mk(BASE[kind]);
  let fy=1.25,fz=0.86,F=1,ax=0.88,ay=1.0;
  if(kind==='jahoda'){add(g,lathe([[0,0.32],[0.35,0.4],[0.7,0.75],[0.92,1.2],[0.95,1.55],[0.75,1.85],[0.3,1.98],[0,2]]),B);
    const sm=std(rotten?'#a09040':'#ffd84a');let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<34;i++){const t=0.15+r()*0.75,a=r()*7,yy=0.45+t*1.4,rr=Math.sin(Math.min(1,t*1.2)*Math.PI*0.62)*0.95;if(Math.cos(a)>0.5&&yy>0.9&&yy<1.6)continue;add(g,sph(0.035,6,5),sm,Math.sin(a)*rr,yy,Math.cos(a)*rr)}
    leaves(g,1.98,6,1.0,leaf);add(g,new THREE.CylinderGeometry(0.05,0.07,0.3,8),stem,0,2.15,0);fy=1.25}
  else if(kind==='mrkva'){add(g,lathe([[0,0.3],[0.25,0.4],[0.55,0.9],[0.78,1.6],[0.8,2.1],[0.6,2.35],[0,2.4]]),B);
    for(let i=0;i<6;i++)add(g,new THREE.ConeGeometry(0.12,0.9,8),leaf,0,2.75,0,null,[i%2?0.3:-0.3,0,(i-2.5)*0.25]);
    for(const yy of [0.8,1.15])add(g,new THREE.TorusGeometry(0.62*(yy/1.2),0.025,6,24),mk('#d86a10'),0,yy,0,null,[Math.PI/2,0,0]);fy=1.6;fz=0.8;ax=0.82;ay=1.3}
  else if(kind==='banan'){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0.35,0.4,0),new THREE.Vector3(-0.1,1.1,0),new THREE.Vector3(-0.05,1.9,0),new THREE.Vector3(0.45,2.6,0)]);
    const tg=new THREE.TubeGeometry(curve,36,0.55,20,false);const pos=tg.attributes.position;for(let i=0;i<pos.count;i++){const yy=pos.getY(i);const k=Math.sin(Math.min(1,Math.max(0,(yy-0.3)/2.4))*Math.PI)*0.6+0.4;const c=curve.getPointAt(Math.min(1,Math.max(0,(yy-0.4)/2.2)));pos.setX(i,c.x+(pos.getX(i)-c.x)*k);pos.setZ(i,pos.getZ(i)*k)}tg.computeVertexNormals();
    add(g,tg,B);add(g,new THREE.CylinderGeometry(0.06,0.09,0.3,8),stem,0.5,2.75,0);add(g,sph(0.15),stem,0.32,0.35,0);fy=1.5;fz=0.55;F=0.85;ax=0.55;ay=1.15}
  else if(kind==='paradajka'){add(g,sph(1,28,20),B,0,1.15,0,[1,0.88,0.95]);for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(g,new THREE.ConeGeometry(0.12,0.55,6),leaf,Math.cos(a)*0.22,2.0,Math.sin(a)*0.22,null,[0,-a,Math.PI/2])}
    if(!rotten){const hm=std('#ffffff',{roughness:0.7});add(g,new THREE.CylinderGeometry(0.45,0.45,0.35,20),hm,0,2.2,0);for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(g,sph(0.32,14,10),hm,Math.cos(a)*0.28,2.55,Math.sin(a)*0.28)}add(g,sph(0.35,14,10),hm,0,2.65,0)}
    fy=1.15;fz=0.9;ax=0.95;ay=0.95}
  else if(kind==='brokolica'){add(g,new THREE.CylinderGeometry(0.6,0.7,1.4,20),B,0,1.0,0);const cm=std(rotten?'#3a3a14':'#2f9a2a',{roughness:0.8});let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<14;i++){const a=r()*7,rr=r()*0.75;add(g,sph(0.45+r()*0.15,12,9),cm,Math.cos(a)*rr,2.0+r()*0.45,Math.sin(a)*rr)}fy=1.05;fz=0.62;F=0.9;ax=0.68;ay=1.05}
  else if(kind==='baklazan'){add(g,lathe([[0,0.3],[0.5,0.38],[0.85,0.8],[0.85,1.4],[0.55,1.95],[0.35,2.3],[0,2.4]]),B);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(g,new THREE.ConeGeometry(0.14,0.6,6),leaf,Math.cos(a)*0.25,2.3,Math.sin(a)*0.25,null,[-Math.sin(a)*1.9,0,Math.cos(a)*1.9])}
    add(g,new THREE.CylinderGeometry(0.07,0.1,0.35,8),leaf,0,2.55,0);fy=1.2;fz=0.85;ax=0.86;ay=1.05}
  else if(kind==='jablko'){add(g,lathe([[0,0.3],[0.6,0.38],[0.98,0.9],[1.0,1.4],[0.75,1.92],[0.25,1.95],[0,1.8]]),B);add(g,new THREE.CylinderGeometry(0.05,0.06,0.4,8),stem,0.05,2.0,0,null,[0,0,-0.3]);
    add(g,sph(1,10,8),leaf,0.3,2.1,0,[0.3,0.05,0.15],[0,0,0.4]);fy=1.2;fz=0.95;ax=0.98;ay=1.0}
  else if(kind==='pomaranc'){add(g,sph(1,28,20),B,0,1.2,0);add(g,new THREE.CylinderGeometry(0.06,0.07,0.2,8),stem,0,2.2,0);add(g,sph(1,10,8),leaf,0.25,2.22,0,[0.3,0.05,0.15],[0,0,0.3]);
    let s=9;const r=()=>(s=(s*16807)%2147483647)/2147483647;const dm=mk('#f08a10');for(let i=0;i<26;i++){const a=r()*7,b=0.3+r()*2.4;const v=new THREE.Vector3(Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a));if(v.z>0.55&&v.y<0.5&&v.y>-0.4)continue;add(g,sph(0.04,6,5),dm,v.x*0.99,1.2+v.y*0.99,v.z*0.99)}fy=1.15;fz=0.95;ax=0.98;ay=1.0}
  else if(kind==='hrib'){add(g,new THREE.CylinderGeometry(0.55,0.66,1.3,20),B,0,0.95,0);const cap=mk(rotten?'#7a4a2a':'#d83a2a');add(g,sph(1.25,28,14,0,Math.PI*2,0,Math.PI/2),cap,0,1.45,0,[1,0.75,1]);add(g,new THREE.CircleGeometry(1.25,28),mk('#e8d4b0'),0,1.45,0,null,[Math.PI/2,0,0]);
    const dot=std(rotten?'#a09060':'#ffffff');for(let i=0;i<7;i++){const a=i/7*Math.PI*2+0.3,b=i%2?0.5:0.95;add(g,sph(0.17,10,8),dot,Math.cos(a)*Math.sin(b)*1.2,1.45+Math.cos(b)*0.9,Math.sin(a)*Math.sin(b)*1.2,[1,0.45,1],[b*Math.sin(a),0,-b*Math.cos(a)])}
    add(g,sph(0.2,10,8),dot,0,2.38,0,[1,0.4,1]);fy=0.9;fz=0.6;F=0.85;ax=0.62;ay=0.95}
  else if(kind==='cucoriedka'){add(g,sph(0.98,28,20),B,0,1.22,0);const cr=mk('#1a2460');for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(g,new THREE.ConeGeometry(0.1,0.3,5),cr,Math.cos(a)*0.2,2.25,Math.sin(a)*0.2,null,[Math.sin(a)*0.6,0,-Math.cos(a)*0.6])}
    add(g,new THREE.CylinderGeometry(0.22,0.18,0.08,10),cr,0,2.18,0);fy=1.2;fz=0.92;ax=0.96;ay=1.0}
  else if(kind==='uhorka'){add(g,new THREE.CapsuleGeometry(0.72,1.15,10,20),B,0,1.3,0);const bm=mk('#2e7a2a');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<30;i++){const a=r()*7,yy=0.7+r()*1.3;if(Math.cos(a)>0.5&&yy>0.9&&yy<1.6)continue;add(g,sph(0.06,6,5),bm,Math.sin(a)*0.72,yy,Math.cos(a)*0.72)}add(g,new THREE.CylinderGeometry(0.1,0.14,0.22,8),stem,0,2.42,0);fy=1.3;fz=0.72;F=0.92;ax=0.75;ay=1.15}
  else if(kind==='hruska'){add(g,lathe([[0,0.3],[0.55,0.36],[0.92,0.8],[0.9,1.25],[0.55,1.7],[0.42,2.05],[0.25,2.25],[0,2.3]]),B);add(g,new THREE.CylinderGeometry(0.05,0.06,0.35,8),stem,0.03,2.4,0,null,[0,0,-0.2]);
    add(g,sph(1,10,8),leaf,0.25,2.45,0,[0.28,0.05,0.14],[0,0,0.4]);fy=1.02;fz=0.88;ax=0.9;ay=0.95}
  accessory(g,!rotten&&o.acc,fy,fz,ax);
  if(rotten){let s=13;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<7;i++){const a=r()*2.6-1.3+(i%2?Math.PI:0);add(g,sph(0.07+r()*0.07,8,6),SLIME,Math.sin(a)*ax*0.95,0.7+r()*1.1,Math.cos(a)*ax*0.95,[1,1.7,1])}}
  merge(g);
  // výrazy tváre ako samostatné skupiny (prepínajú sa podľa situácie)
  const faces={};for(const mode of rotten?['evil']:['scared','angry','hit','ko']){const fg=new THREE.Group();face(fg,fy,fz,F,mode);merge(fg);fg.visible=mode==='scared'||mode==='evil';g.add(fg);faces[mode]=fg}
  return {g,fy,ax,ay,faces};
}

// postavička s kostrou (rovnaké kĺby ako predtým: bedrá, kolená, ramená, lakte)
export function buildFruit(kind,opt={}){
  kind=KINDS.includes(kind)?kind:'jahoda';
  const root=new THREE.Group(),spine=new THREE.Group(),head=new THREE.Group();const legTop=0.46;
  spine.position.y=legTop;root.add(spine);
  const hb=body(kind,false,opt),rb=body(kind,true);hb.g.position.y=-legTop;rb.g.position.y=-legTop;rb.g.visible=false;spine.add(hb.g,rb.g);spine.add(head);
  const limb=std(LIMB[kind],{roughness:0.45});
  const hip=[],knee=[],sh=[],elb=[],claws=[];
  for(const i of [0,1]){const s=i?1:-1;
    const h=new THREE.Group();h.position.set(s*0.33,legTop,0);root.add(h);add(h,new THREE.CapsuleGeometry(0.12,0.1,6,10),limb,0,-0.12,0).castShadow=true;
    const k=new THREE.Group();k.position.y=-0.22;h.add(k);add(k,new THREE.CapsuleGeometry(0.11,0.06,6,10),limb,0,-0.06,0).castShadow=true;add(k,sph(0.19,14,10),limb,0,-0.17,0.07,[1,0.7,1.35]).castShadow=true;
    hip.push(h);knee.push(k);
    const base=new THREE.Group();base.position.set(s*hb.ax,hb.ay-legTop,0);base.rotation.z=s*0.55;spine.add(base);
    const a=new THREE.Group();base.add(a);add(a,new THREE.CapsuleGeometry(0.1,0.18,6,10),limb,0,-0.16,0).castShadow=true;
    const e=new THREE.Group();e.position.y=-0.3;a.add(e);add(e,new THREE.CapsuleGeometry(0.095,0.12,6,10),limb,0,-0.1,0).castShadow=true;add(e,sph(0.16,14,10),limb,0,-0.26,0).castShadow=true;
    const cl=new THREE.Group();for(const kx of [-1,0,1])add(cl,new THREE.ConeGeometry(0.035,0.14,5),TOOTH,kx*0.06,-0.43,0.03,null,[Math.PI,0,0]);cl.visible=false;e.add(cl);claws.push(cl);
    sh.push(a);elb.push(e)}
  const healthyLimb=new THREE.Color(LIMB[kind]),rotLimb=new THREE.Color('#3a2a14');
  return {root,spine,head,hip,knee,sh,elb,legTop,height:2.6,
    setFace(m){for(const [k,f] of Object.entries(hb.faces))f.visible=k===m},
    setRotten(v){hb.g.visible=!v;rb.g.visible=v;limb.color.copy(v?rotLimb:healthyLimb);for(const c of claws)c.visible=v}};
}
