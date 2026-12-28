// Pasce módu Nakazený: na každej mape iná. Modely sa vyrobia raz a potom sa už len presúvajú.
import * as THREE from './vendor/three.module.min.js';
import {lavaMat} from './gfx.js';

export const TRAP_MAX=4,TRAP_HOLD=5;
// hold = chytí a drží 5 s, potom zmizne; ostatné sú fľaky, ktoré ostanú ležať do konca svojho času. r = dosah, room = voľná výška
export const KIND={
  sklenik:{k:'rastlina',hold:1,r:2.3,foot:1.7,room:4.5},
  strecha:{k:'vtak',hold:1,r:2.1,foot:1.3,room:10},
  stavba:{k:'piesok',hold:1,r:1.9,foot:2.1,room:3.5},
  lava:{k:'lava',r:2.1,foot:2.2,room:3.5},
  kuchyna:{k:'tuk',r:2.1,foot:2.2,room:3.5},
  lab:{k:'sliz',r:2.1,foot:2.2,room:3.5}
};
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:0.3,metalness:0,...o});
const mesh=(g,m,x=0,y=0,z=0)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);return q};
const ball=(r,m,x,y,z,sx=1,sy=1,sz=1)=>{const q=mesh(new THREE.SphereGeometry(r,20,14),m,x,y,z);q.scale.set(sx,sy,sz);return q};
// nepravidelná kaluž: vypuklá v strede, okraj zaoblený
const edge=(a,s)=>1+0.13*Math.sin(a*3+s)+0.08*Math.sin(a*5+s*2.3)+0.05*Math.sin(a*8+s*4.1);
function puddle(R,h,s=1,k=1){const n=64,m=8,p=[],ix=[];p.push(0,h,0);
  for(let j=1;j<=m;j++)for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=j/m,r=R*q*(1+(edge(a,s)-1)*q)*k;p.push(Math.cos(a)*r,h*Math.sqrt(Math.max(0,1-q**4)),Math.sin(a)*r)}
  for(let i=0;i<n;i++){ix.push(0,1+(i+1)%n,1+i);for(let j=0;j<m-1;j++){const a=1+j*n+i,b=1+j*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}

function plant(){
  const g=new THREE.Group(),green=M('#5cb82e'),dark=M('#2f8a35'),red=M('#ff3f63',{side:THREE.BackSide,roughness:0.2}),lip=M('#b6ef4a'),tooth=M('#fff8e0',{roughness:0.2});
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2,l=ball(1,i%2?green:dark,Math.cos(a)*1.25,0.22,Math.sin(a)*1.25,1.05,0.13,0.45);l.rotation.y=-a;l.rotation.z=0.22;g.add(l)}
  g.add(ball(0.75,dark,0,0.3,0,1,0.7,1));
  const jaws=[],R=1.75;
  for(const s of [1,-1]){const j=new THREE.Group();j.position.y=0.5;// pánt je dole, čeľuste sa otvárajú nahor
    const sh=new THREE.SphereGeometry(R,28,18,0,Math.PI);if(s<0)sh.rotateY(Math.PI);sh.translate(0,R*0.95,0);
    j.add(mesh(sh,green),mesh(sh.clone().scale(0.96,0.98,0.96),red));
    const rim=mesh(new THREE.TorusGeometry(R,0.13,8,40),lip,0,R*0.95,0);j.add(rim);
    for(let i=0;i<13;i++){const a=(-18+i*18)*Math.PI/180,t=mesh(new THREE.ConeGeometry(0.13,0.75,8),tooth,Math.cos(a)*R,R*0.95+Math.sin(a)*R,-s*0.3);t.rotation.x=-s*Math.PI/2;j.add(t)}
    for(let i=0;i<5;i++)j.add(ball(0.17,dark,Math.cos(i*1.3)*R*0.55,R*(0.5+0.25*i%1.1),s*R*0.8,1,1,0.5));
    j.userData.s=s;g.add(j);jaws.push(j)}
  let open=0.8;
  return {g,up(t,dt,o){const want=o.who?0.16+0.07*Math.sin(t*13):0.78+0.09*Math.sin(t*2.4);open+=(want-open)*Math.min(1,dt*(o.who?18:5));
    for(const j of jaws)j.rotation.x=j.userData.s*open;g.rotation.z=o.who?Math.sin(t*9)*0.06:Math.sin(t*1.7)*0.03},
    at(t,o){return {x:Math.sin(t*9)*0.08,y:1.05+0.12*Math.sin(t*13),z:0}}}
}
function bird(){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);const blue=M('#4c5fd0'),lt=M('#cdd6ff'),dk=M('#2c3585'),or=M('#ffa31a'),w=M('#ffffff',{roughness:0.15}),bk=M('#14142a',{roughness:0.1});
  b.add(ball(1.15,blue,0,0,0,1,0.9,1.35),ball(0.95,lt,0,-0.24,0.2,0.95,0.8,1.2),ball(0.82,blue,0,0.75,1.25));
  const bk1=mesh(new THREE.ConeGeometry(0.32,0.95,12),or,0,0.6,2.25);bk1.rotation.x=Math.PI/2+0.25;b.add(bk1);
  for(const s of [1,-1]){b.add(ball(0.27,w,s*0.36,1.0,1.86),ball(0.14,bk,s*0.38,1.0,2.08));const br=mesh(new THREE.BoxGeometry(0.5,0.12,0.16),dk,s*0.38,1.31,1.92);br.rotation.z=s*0.45;b.add(br)}
  for(const x of [-0.45,0,0.45]){const t=ball(0.5,dk,x,0.12,-1.85,0.5,0.14,1.5);t.rotation.y=-x*0.6;b.add(t)}
  const wings=[];for(const s of [1,-1]){const q=new THREE.Group();q.position.set(s*0.85,0.35,0);q.add(ball(1,blue,s*1.0,0,-0.1,1.25,0.13,0.85));for(let i=0;i<3;i++)q.add(ball(0.5,dk,s*(1.75+i*0.2),0,-0.75+i*0.45,1.35,0.12,0.42));q.userData.s=s;b.add(q);wings.push(q);
    const l=new THREE.Group();l.position.set(s*0.4,-0.95,0.1);l.add(mesh(new THREE.CylinderGeometry(0.09,0.09,0.6,8),or,0,-0.2,0));for(const a of [-0.6,0,0.6]){const c=ball(0.12,or,Math.sin(a)*0.3,-0.52,Math.cos(a)*0.3,0.8,0.7,2);c.rotation.y=a;l.add(c)}b.add(l)}
  // tieň na zemi prezradí, kam vták mieri
  const sh=mesh(new THREE.CircleGeometry(1.5,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#160a26',transparent:true,opacity:0.42,depthWrite:false,fog:false}),0,0.07,0);g.add(sh);
  let y=9,held=0;
  return {g,reset(){y=9;held=0},up(t,dt,o){held=o.who?held+dt:0;const want=o.end?10:o.who?6.6:5.9+Math.sin(t*2)*0.25;y+=(want-y)*Math.min(1,dt*(o.who?3.4:2.2));
    b.position.set(o.who?Math.sin(t*1.6)*0.9:Math.sin(t*0.9)*0.5,y,o.who?Math.cos(t*1.6)*0.9:Math.cos(t*0.9)*0.5);b.rotation.y=o.who?Math.sin(t*1.6)*0.4:t*0.9+Math.PI/2;b.rotation.z=Math.sin(t*3)*0.06;const f=Math.sin(t*(o.who?17:10))*0.75+0.12;for(const q of wings)q.rotation.z=q.userData.s*f},
    at(){return {x:b.position.x,y:Math.max(0.2,(y-5)*Math.min(1,held*2)+0.4),z:b.position.z}}}
}
function sand(){
  const g=new THREE.Group(),c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#e2b566';x.fillRect(0,0,256,256);x.translate(128,128);
  const q=x.createRadialGradient(0,0,6,0,0,128);q.addColorStop(0,'#6e4420');q.addColorStop(0.35,'#a9743a');q.addColorStop(1,'#eac27a');x.fillStyle=q;x.fillRect(-128,-128,256,256);
  for(let k=0;k<4;k++){x.strokeStyle=k%2?'rgba(110,66,28,.55)':'rgba(255,226,160,.6)';x.lineWidth=7;x.beginPath();for(let i=0;i<=90;i++){const a=i/90*7+k*Math.PI/2,r=6+i*1.35;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.stroke()}
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const d=mesh(new THREE.CircleGeometry(2.25,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tx,fog:false}),0,0.09,0);g.add(d);
  const m=M('#d9a657',{roughness:0.9});for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=2.2+0.12*Math.sin(i*2.7);g.add(ball(0.5,m,Math.cos(a)*r,0.03,Math.sin(a)*r,1+0.25*Math.sin(i*1.9),0.42,0.8))}
  return {g,up(t,dt,o){d.rotation.y+=dt*(o.who?3.4:1.1)},
    // hráč sa pomaly prepadá až po hlavu, na konci ho piesok vypľuje
    at(t,o){return {x:Math.sin(t*7)*0.1,y:-2.2*Math.min(1,o.ht/4),z:0}}}
}
function lava(){
  const g=new THREE.Group(),cr=mesh(puddle(2.45,0.12,2),M('#4a1a16',{roughness:0.9})),l=mesh(puddle(2.15,0.17,2),lavaMat(0.55),0,0.02,0);g.add(cr,l);
  const bs=[0,1,2,3].map(i=>{const b=ball(0.3,new THREE.MeshBasicMaterial({color:'#ffb02e',fog:false}),Math.cos(i*1.9)*1.1,0.15,Math.sin(i*1.9)*1.1);g.add(b);return b});
  return {g,up(t){bs.forEach((b,i)=>{const k=(t*0.7+i*0.27)%1;b.scale.setScalar(k<0.85?0.3+k:0.01)})}}
}
function grease(){
  const g=new THREE.Group(),m=M('#ffc93a',{roughness:0.04,metalness:0.1,transparent:true,opacity:0.86,envMapIntensity:2.6});g.add(mesh(puddle(2.3,0.16,4),m));
  for(let i=0;i<5;i++){const a=i*1.35+0.4,s=mesh(puddle(0.28+0.07*(i%3),0.14,i),m,Math.cos(a)*(2.75+0.2*(i%2)),0,Math.sin(a)*2.75);g.add(s)}
  const hl=new THREE.MeshBasicMaterial({color:'#fffbe0',transparent:true,opacity:0.9,depthWrite:false,fog:false}),h=[];for(const [x,z,r,a] of [[-0.8,-0.9,0.5,0.5],[0.95,-0.4,0.28,-0.3],[0.1,1.0,0.22,0.9]]){const q=mesh(new THREE.CircleGeometry(r,20).rotateX(-Math.PI/2),hl,x,0.2,z);q.scale.z=0.35;q.rotation.y=a;g.add(q);h.push(q)}
  return {g,up(t){h.forEach((q,i)=>q.scale.x=1+0.12*Math.sin(t*2.2+i*2))}}
}
function goo(){
  const g=new THREE.Group(),m=M('#6fe01c',{roughness:0.06,emissive:'#2f8a00',emissiveIntensity:0.55,envMapIntensity:1.8}),p=mesh(puddle(2.3,0.3,6),m);g.add(p);
  for(let i=0;i<4;i++){const a=i*1.7+0.8;g.add(mesh(puddle(0.34,0.22,i+2),m,Math.cos(a)*2.8,0,Math.sin(a)*2.8))}
  const bm=M('#b6ff4a',{roughness:0.05,emissive:'#58c000',emissiveIntensity:0.6,transparent:true,opacity:0.85}),bs=[];for(let i=0;i<8;i++){const a=i*2.4,r=0.35+0.2*i,b=ball(0.36+0.1*(i%3),bm,Math.cos(a)*r,0.2,Math.sin(a)*r);g.add(b);bs.push(b)}
  return {g,up(t){p.scale.y=1+0.18*Math.sin(t*2.6);bs.forEach((b,i)=>{const k=(t*(0.45+0.05*i)+i*0.31)%1;b.scale.setScalar(k<0.88?0.2+k*0.95:0.01);b.position.y=0.18+k*0.12})}}
}
const MAKE={rastlina:plant,vtak:bird,piesok:sand,lava,tuk:grease,sliz:goo},pool={};
// voľný model daného druhu z police, alebo nový
export function trapModel(k){const l=pool[k]||=[];let m=l.find(q=>!q.root.parent);if(!m){m=MAKE[k]();
    const warn=new THREE.Mesh(new THREE.RingGeometry(2.55,2.9,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff3a2a',transparent:true,depthWrite:false,fog:false,toneMapped:false}));warn.position.y=0.08;m.warn=warn;m.root=new THREE.Group();m.root.add(m.g,warn);m.g.position.y=0.03;l.push(m)}
  m.reset?.();m.g.rotation.set(0,0,0);return m}
