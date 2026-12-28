// Mapy hry Nakazení: vizuál aj kolízie. Všetko sú osovo zarovnané kvádre + rampy (schody) + rebríky.
import * as THREE from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/jsm/utils/BufferGeometryUtils.js';
import {BAKED,PACKS,meshOf,prop,lavaMat,raftMat} from './gfx.js';
import {over,mover,model,glide,lift,wheel,wheelMovers,slew,lavaKit,kitMovers} from './motion.js';

export const FH=4.2;
export const Y=f=>f*FH+0.35;
export const MAPS=[
  {id:'kuchyna',name:'Kuchyňa'},
  {id:'lab',name:'Laboratórium'},
  {id:'lava',name:'Lávová dielňa'},
  {id:'sklenik',name:'Skleník'},
  {id:'strecha',name:'Strecha'},
  {id:'stavba',name:'Stavenisko'},
];

export function buildLevel(root,mapId,mode='nakaza'){
  if(!MAPS.some(m=>m.id===mapId))mapId=MAPS[0].id;
  const NEW=!!BAKED[mapId];let scene=NEW?new THREE.Group():root;
  let seed=42; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const boxes=[], ramps=[], ladders=[], cranes=[], hazards=[], moves=[];
  const shooter=mode==='ffa'||mode==='tim';let kit=null;
  const M={};
  const mat=(c,o={})=>M[c+JSON.stringify(o)]||=new THREE.MeshStandardMaterial({color:c,roughness:0.75,...o});
  const neon=(c,i=2.2)=>M['n'+c+i]||=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:0.4});
  const glassM=(c)=>M['g'+c]||=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0.12,transparent:true,opacity:0.5,roughness:0.35,metalness:0.1,depthWrite:false});
  const geoBox=new THREE.BoxGeometry(1,1,1);
  function vbox(w,h,d,c,x,y,z,parent,m){const o=new THREE.Mesh(geoBox,m||mat(c));o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=!m||!m.transparent;o.receiveShadow=true;(parent||scene).add(o);return o}
  function nbox(w,h,d,c,x,y,z,parent,i){const o=new THREE.Mesh(geoBox,neon(c,i));o.scale.set(w,h,d);o.position.set(x,y,z);(parent||scene).add(o);return o}
  function box(w,h,d,c,x,y,z,o={}){
    if(!o.hidden)vbox(w,h,d,c,x,y,z,null,o.m);
    const b={x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2,z0:z-d/2,z1:z+d/2,walk:o.walk!==false,kind:o.kind||'box'};
    if(!o.noCol)boxes.push(b);return b;
  }
  function cyl(r,h,c,x,y,z,parent,m,seg=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),m||mat(c));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;(parent||scene).add(o);return o}

  // téma: farby schodov, zábradlí atď. (mapa si ju prepíše)
  const T={deck:'#6c7384',step:'#4b5160',rail:'#ffc61a',trim:'#ffc61a',ladder:'#e8532b',pillar:'#2a2e3c',strip:'#36e0ff',railCol:true};
  let B={x0:-36,x1:36,z0:-24,z1:24};

  // zábradlie s kolíziou pozdĺž osi (y = výška podlahy)
  function rail(x0,z0,x1,z1,y,col=T.rail){
    const alongX=Math.abs(x1-x0)>Math.abs(z1-z0),len=alongX?Math.abs(x1-x0):Math.abs(z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;
    vbox(alongX?len:0.09,0.09,alongX?0.09:len,col,cx,y+1.05,cz);vbox(alongX?len:0.06,0.06,alongX?0.06:len,col,cx,y+0.55,cz);
    const n=Math.max(1,Math.round(len/1.6));for(let i=0;i<=n;i++){const t=i/n-0.5;vbox(0.09,1.1,0.09,col,cx+(alongX?t*len:0),y+0.55,cz+(alongX?0:t*len))}
    if(T.railCol)boxes.push({x0:cx-(alongX?len/2:0.08),x1:cx+(alongX?len/2:0.08),y0:y,y1:y+4.2,z0:cz-(alongX?0.08:len/2),z1:cz+(alongX?0.08:len/2),walk:false,kind:'rail'});
  }
  // plošina na nohách; rails = reťazec strán: n (z0), s (z1), w (x0), e (x1); o.glass = sklenená
  function platform(x,z,w,d,y,o={}){
    const th=o.th||0.4,c=o.col||T.deck;
    const b=box(w,th,d,c,x,y-th/2,z,{kind:o.kind||'slab',m:o.glass?glassM(o.glass):(o.tex||T.tex)?(o.tex||T.tex)(w,d):o.m});
    if(o.glass){for(const [a,bb,ww,dd] of [[0,-d/2,w,0.18],[0,d/2,w,0.18],[-w/2,0,0.18,d],[w/2,0,0.18,d]])vbox(ww,th+0.06,dd,'#3a4050',x+a,y-th/2,z+bb)}
    else if(o.trim!==false)for(const [a,bb,ww,dd] of [[0,-d/2,w,0.12],[0,d/2,w,0.12],[-w/2,0,0.12,d],[w/2,0,0.12,d]])vbox(ww,0.07,dd,T.trim,x+a,y+0.03,z+bb);
    if(o.legs!==false&&y>0.6){const lw=o.legW||T.legW||0.45,lx=w/2-lw/2-0.1,lz=d/2-lw/2-0.1;for(const [a,bb] of [[-lx,-lz],[lx,-lz],[-lx,lz],[lx,lz]]){vbox(lw,y-th,lw,o.legCol||T.pillar,x+a,(y-th)/2,z+bb);if(o.strip!==false)nbox(0.06,Math.max(0.5,y-th-0.8),0.47,T.strip,x+a,(y-th)/2,z+bb,null,1.6)}
      boxes.push(...[[-lx,-lz],[lx,-lz],[-lx,lz],[lx,lz]].map(([a,bb])=>({x0:x+a-lw/2,x1:x+a+lw/2,y0:0,y1:y-th,z0:z+bb-lw/2,z1:z+bb+lw/2,walk:false,kind:'col'})))}
    const rs=o.rails||'';
    if(rs.includes('n'))rail(x-w/2,z-d/2+0.1,x+w/2,z-d/2+0.1,y);if(rs.includes('s'))rail(x-w/2,z+d/2-0.1,x+w/2,z+d/2-0.1,y);
    if(rs.includes('w'))rail(x-w/2+0.1,z-d/2,x-w/2+0.1,z+d/2,y);if(rs.includes('e'))rail(x+w/2-0.1,z-d/2,x+w/2-0.1,z+d/2,y);
    b.rails=rs;return b;
  }
  // schody / rampa (y1,y2 = výška povrchu na koncoch)
  function ramp(x1,y1,z1,x2,y2,z2,w=3.1,o={}){
    const len=Math.hypot(x2-x1,y2-y1,z2-z1),hl=Math.hypot(x2-x1,z2-z1);
    const m=vbox(w,0.25,len,o.col||T.deck,(x1+x2)/2,(y1+y2)/2-0.12,(z1+z2)/2);m.lookAt(x2,y2-0.12,z2);
    const grp=new THREE.Group();grp.position.copy(m.position);grp.quaternion.copy(m.quaternion);scene.add(grp);
    if(o.rails!==false)for(const s of [-1,1]){vbox(0.1,0.1,len,o.rail||T.rail,s*w/2,1.0,0,grp);for(let t=-len/2;t<=len/2;t+=1.6)vbox(0.1,1.0,0.1,o.rail||T.rail,s*w/2,0.5,t,grp)}
    if(Math.abs(y2-y1)>0.5&&o.steps!==false){const sl=Math.atan2(y2-y1,hl);for(let t=-len/2+0.25;t<len/2;t+=0.5){const st=vbox(w-0.1,0.12,0.3,o.step||T.step,0,0.08,t,grp);st.rotation.x=sl}}
    ramps.push({ax:x1,ay:y1,az:z1,bx:x2,by:y2,bz:z2,w,dx:(x2-x1)/hl,dz:(z2-z1)/hl,hl,rails:o.rails!==false});
  }
  const CC=['#2457c9','#d8324a','#7b3fd1','#1e8fbf','#e8a21a'];let ci=0;
  function container(x,lvl,z,rot,c,len=12){
    const along=rot?'z':'x',w=along==='x'?len:2.45,d=along==='x'?2.45:len,y=lvl*2.6+1.3;
    box(w,2.6,d,c,x,y,z,{kind:'cont',m:M['c'+c]||=new THREE.MeshStandardMaterial({color:c,roughness:0.45,metalness:0.35})});
    const dark=new THREE.Color(c).multiplyScalar(0.72).getStyle();const n=Math.floor(len/1.05/2);
    for(let i=-n;i<=n;i++){if(along==='x')vbox(0.12,2.3,2.5,dark,x+i*1.05,y,z);else vbox(2.5,2.3,0.12,dark,x,y,z+i*1.05)}
    vbox(along==='x'?len+0.05:2.5,0.14,along==='x'?2.5:len+0.05,dark,x,y+1.27,z);
  }
  // rebrík (strana side, b = kváder hore, bot = výška spodku)
  function addLadder(b,side,bot,col=T.ladder){
    const top=b.y1;let x0,x1,z0,z1,bx,bz,rx,rz,along;
    const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
    if(side==='x0'){x0=b.x0-0.25;x1=b.x0+0.6;z0=cz-0.6;z1=cz+0.6;bx=b.x0+1.0;bz=cz;rx=b.x0-0.15;rz=cz;along='z'}
    if(side==='x1'){x0=b.x1-0.6;x1=b.x1+0.25;z0=cz-0.6;z1=cz+0.6;bx=b.x1-1.0;bz=cz;rx=b.x1+0.15;rz=cz;along='z'}
    if(side==='z0'){z0=b.z0-0.25;z1=b.z0+0.6;x0=cx-0.6;x1=cx+0.6;bz=b.z0+1.0;bx=cx;rz=b.z0-0.15;rx=cx;along='x'}
    if(side==='z1'){z0=b.z1-0.6;z1=b.z1+0.25;x0=cx-0.6;x1=cx+0.6;bz=b.z1-1.0;bx=cx;rz=b.z1+0.15;rx=cx;along='x'}
    const hgt=top-bot;
    // dobre viditeľný rebrík: hrubé bočnice, priečky a svietiaci pásik hore
    const lm=M['lad'+col]||=new THREE.MeshStandardMaterial({color:col,roughness:0.35,emissive:col,emissiveIntensity:0.35});
    for(const o of [-0.55,0.55])vbox(0.2,hgt+1.2,0.2,col,rx+(along==='x'?o:0),bot+(hgt+1.2)/2,rz+(along==='z'?o:0),null,lm);
    for(let y=bot+0.45;y<top+1.0;y+=0.55)vbox(along==='x'?1.1:0.14,0.14,along==='z'?1.1:0.14,col,rx,y,rz,null,lm);
    for(const o of [-0.55,0.55])nbox(0.24,0.24,0.24,'#ffffff',rx+(along==='x'?o:0),top+1.25,rz+(along==='z'?o:0),null,2);
    ladders.push({x0,x1,z0,z1,top:top+0.05,bot,bx,bz,auto:true});
    if(NEW){const n=Math.max(1,Math.round((hgt+0.9)/2.2)),h=(hgt+0.9)/n;for(let i=0;i<n;i++)root.add(prop('rebrik',1.3,h,0.3,rx,bot+i*h,rz,along==='x'?0:Math.PI/2,false))}
  }
  // vežový žeriav: rebrík, plošinka hore, lávka po ramene, zavesený kontajner
  function crane(x,z,h,arm,rot,drop,YEL='#f5b700'){
    const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=rot;scene.add(G);
    const c=Math.round(Math.cos(rot)),s=Math.round(Math.sin(rot));
    const W=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c],turn=[];
    function lbox(w,hh,d,col,lx,ly,lz,o={}){
      if(!o.hidden)vbox(w,hh,d,col,lx,ly,lz,G);
      const p=[W(lx-w/2,lz-d/2),W(lx+w/2,lz+d/2)];
      boxes.push({x0:Math.min(p[0][0],p[1][0]),x1:Math.max(p[0][0],p[1][0]),y0:ly-hh/2,y1:ly+hh/2,z0:Math.min(p[0][1],p[1][1]),z1:Math.max(p[0][1],p[1][1]),walk:o.walk!==false,kind:o.kind||'crane'});
      if(!o.fix)turn.push(boxes[boxes.length-1]);
    }
    for(let y=0;y<h;y+=3){for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])vbox(0.18,3,0.18,YEL,a*0.9,y+1.5,b*0.9,G);
      const d1=vbox(0.1,0.1,2.6,YEL,0.9,y+1.5,0,G);d1.rotation.x=0.86;const d2=vbox(0.1,0.1,2.6,YEL,-0.9,y+1.5,0,G);d2.rotation.x=-0.86}
    lbox(2,h,2,YEL,0,h/2,0,{hidden:true,walk:false,kind:'mast',fix:true});
    lbox(2.4,2.2,2.4,YEL,0,h+1.1,0);vbox(1.6,1.4,1.6,'#2f3b47',1.4,h+0.7,-1.2,G);
    lbox(arm,1.2,1.4,YEL,arm/2-6,h+2.8,0,{walk:false});
    for(let i=0;i<arm;i+=2)vbox(0.9,0.06,1.45,'#141414',i-6+1,h+2.8,0,G);
    lbox(8,1.6,2.2,'#6d6d78',-9,h+2.6,0);
    lbox(arm,0.15,3.0,'#5d6474',arm/2-6,h+3.475,0,{kind:'walk'});
    vbox(arm,0.07,0.07,'#ff3b30',arm/2-6,h+4.6,-0.9,G);nbox(0.3,0.3,0.3,'#ff2a3a',arm-6,h+4.3,0,G);
    lbox(0.3,5,0.3,YEL,0,h+6,0,{walk:false});
    for(let y=0.6;y<h+3.4;y+=0.6)vbox(0.9,0.08,0.08,T.ladder,0,y,1.6,G);
    for(const sx of [-0.45,0.45])vbox(0.08,h+3.5,0.08,T.ladder,sx,(h+3.5)/2,1.6,G);
    for(let y=1.5;y<h;y+=3)vbox(0.08,0.08,0.75,T.ladder,0,y,1.25,G);
    lbox(1.6,0.15,1.9,'#5d6474',0,h+3.475,1.85,{kind:'walk',fix:true});
    if(drop){const lx=arm*0.6,ly=h+2.2-drop;
      for(const sx of [-4,4])vbox(0.06,drop-1.3,0.06,'#222',lx+sx*0.5,ly+1.3+(drop-1.3)/2,0,G);
      const lc=CC[(ci++)%5],ld=new THREE.Color(lc).multiplyScalar(0.72).getStyle();
      lbox(12,2.6,2.6,lc,lx,ly,0,{kind:'load'});for(let i=-5;i<=5;i++)vbox(0.12,2.3,2.65,ld,lx+i*1.05,ly,0,G)}
    const lp=W(0,2.1),q0=W(-0.6,1.7),q1=W(0.6,2.6);
    ladders.push({x0:Math.min(q0[0],q1[0]),x1:Math.max(q0[0],q1[0]),z0:Math.min(q0[1],q1[1]),z1:Math.max(q0[1],q1[1]),top:h+3.55,bx:lp[0],bz:lp[1]});
    cranes.push({x,z,h,top:h+3.55,tip:W(arm-6.6,0),root:W(-1.2,0),turn});
  }
  // portálový žeriav: dve veže + lávka hore + zavesený kontajner
  function gantry(x0,x1,z,h,hangX,hangY){
    const YEL='#f2a900';
    for(const x of [x0,x1]){
      for(let y=0;y<h;y+=3){for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])vbox(0.2,3,0.2,YEL,x+a,y+1.5,z+b);const d=vbox(0.1,0.1,2.9,YEL,x+1,y+1.5,z);d.rotation.x=0.8;const d2=vbox(0.1,0.1,2.9,YEL,x-1,y+1.5,z);d2.rotation.x=-0.8}
      boxes.push({x0:x-1.1,x1:x+1.1,y0:0,y1:h,z0:z-1.1,z1:z+1.1,walk:false,kind:'mast'});
      const top=box(2.6,0.3,2.6,'#5d6474',x,h+0.15,z,{kind:'walk'});
      addLadder(top,'z1',0);
      nbox(0.35,0.35,0.35,'#ff2a3a',x,h+2.2,z);
    }
    const len=x1-x0;
    vbox(len,1.0,0.5,YEL,(x0+x1)/2,h+0.8,z-1.4);vbox(len,1.0,0.5,YEL,(x0+x1)/2,h+0.8,z+1.4);
    for(let i=0;i<len;i+=1.6){const s=vbox(0.9,0.08,0.52,'#141414',x0+i,h+0.8,z-1.4);s.rotation.z=0.6}
    box(len-2.6,0.3,2.4,'#5d6474',(x0+x1)/2,h+0.15,z,{kind:'walk'});
    rail(x0+1.4,z-1.25,x1-1.4,z-1.25,h+0.3);rail(x0+1.4,z+1.25,x1-1.4,z+1.25,h+0.3);
    if(hangX!=null){const lc=CC[(ci++)%5];for(const sx of [-1,1])vbox(0.05,h-hangY-1.3,0.05,'#222',hangX+sx*1.6,(h+hangY+1.3)/2,z);
      const b=box(6,2.6,2.6,lc,hangX,hangY,z,{kind:'load',m:M['c'+lc]||=new THREE.MeshStandardMaterial({color:lc,roughness:0.45,metalness:0.35})});
      for(let i=-2;i<=2;i++)vbox(0.12,2.3,2.65,new THREE.Color(lc).multiplyScalar(0.72).getStyle(),hangX+i*1.1,hangY,z)}
  }
  // bedňa / blok na skákanie (y = spodok)
  function crate(x,z,h,sz=2.4,style='metal',y=0){
    const c=style==='wood'?'#9a6436':style==='stone'?'#a8917a':style==='concrete'?'#7a778c':'#3c4252';
    box(sz,h,sz,c,x,y+h/2,z,{kind:'box'});
    if(style==='wood'){for(const o of [-1,1]){vbox(sz+0.04,0.16,0.16,'#6e4524',x,y+h/2+o*(h/2-0.1),z+sz/2);vbox(sz+0.04,0.16,0.16,'#6e4524',x,y+h/2+o*(h/2-0.1),z-sz/2);vbox(0.16,0.16,sz+0.04,'#6e4524',x+sz/2,y+h/2+o*(h/2-0.1),z);vbox(0.16,0.16,sz+0.04,'#6e4524',x-sz/2,y+h/2+o*(h/2-0.1),z)}
      const d=vbox(0.14,h*1.2,0.05,'#6e4524',x,y+h/2,z+sz/2+0.02);d.rotation.z=0.7}
    else if(style==='metal'){vbox(sz+0.05,0.12,sz+0.05,'#ffc61a',x,y+h-0.06,z);nbox(sz*0.6,0.08,0.05,T.strip,x,y+h*0.5,z+sz/2+0.02,null,1.6)}
    else if(style==='stone'){vbox(sz+0.1,0.15,sz+0.1,'#8f7a66',x,y+h-0.07,z);vbox(0.5,0.4,0.12,'#5d8a2e',x-0.4,y+h-0.3,z+sz/2+0.05)}
    else{vbox(sz+0.1,0.12,sz+0.1,'#5f5c70',x,y+h-0.06,z)}
  }
  // nízka bariéra na preskočenie
  function barrier(x,z,len,alongX,col='#ffc61a'){box(alongX?len:0.5,1.1,alongX?0.5:len,'#2a2e3c',x,0.55,z,{kind:'box'});for(let i=-len/2+0.5;i<len/2;i+=1){vbox(alongX?0.5:0.52,0.3,alongX?0.52:0.5,(Math.round(i)%2)?col:'#16161c',x+(alongX?i:0),0.85,z+(alongX?0:i))}}
  function fence(alongX,x,z,o={}){
    box(alongX?4:0.2,2.2,alongX?0.2:4,o.col||'#252a37',x,1.1,z,{walk:false,kind:'fence'});
    vbox(alongX?4:0.26,0.2,alongX?0.26:4,(Math.round((x+z)/4)%2)?(o.a||'#ffc61a'):(o.b||'#16161c'),x,2.25,z);
    nbox(alongX?3.2:0.24,0.1,alongX?0.24:3.2,o.strip||'#36e0ff',x,0.7,z,null,2);
    vbox(0.3,2.7,0.3,'#1c1f29',x+(alongX?2:0),1.35,z+(alongX?0:2));nbox(0.24,0.24,0.24,o.lamp||'#ff2a3a',x+(alongX?2:0),2.8,z+(alongX?0:2),null,3);
  }
  function perimeter(o){for(let x=B.x0;x<B.x1;x+=4){fence(true,x+2,B.z0,o);fence(true,x+2,B.z1,o)}for(let z=B.z0;z<B.z1;z+=4){fence(false,B.x0,z+2,o);fence(false,B.x1,z+2,o)}}
  function tiles(c1,c2,line,rough=0.5){
    const tc=document.createElement('canvas');tc.width=tc.height=256;const tx=tc.getContext('2d');tx.fillStyle=line;tx.fillRect(0,0,256,256);
    for(let i=0;i<4;i++)for(let k=0;k<4;k++){const c=new THREE.Color(c1).lerp(new THREE.Color(c2),rnd());tx.fillStyle=c.getStyle();tx.fillRect(i*64+2,k*64+2,60,60)}
    const t=new THREE.CanvasTexture(tc);t.wrapS=t.wrapT=THREE.RepeatWrapping;const W=B.x1-B.x0+30,D=B.z1-B.z0+30;t.repeat.set(W/8,D/8);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
    const g=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshStandardMaterial({map:t,roughness:rough,metalness:0.15}));g.rotation.x=-Math.PI/2;g.position.set((B.x0+B.x1)/2,0,(B.z0+B.z1)/2);g.receiveShadow=true;scene.add(g);
  }
  function puddles(n,c='#151722'){for(let i=0;i<n;i++){const p=new THREE.Mesh(new THREE.CircleGeometry(1+rnd()*2.6,18),new THREE.MeshStandardMaterial({color:c,roughness:0.03,metalness:0.6}));p.scale.y=0.5+rnd()*0.6;p.rotation.x=-Math.PI/2;p.position.set(B.x0+3+rnd()*(B.x1-B.x0-6),0.015,B.z0+3+rnd()*(B.z1-B.z0-6));p.receiveShadow=true;scene.add(p)}}
  function city(cols,dist=120){
    for(let i=0;i<60;i++){const a=rnd()*Math.PI*2,r=dist+rnd()*110,w=12+rnd()*22,h=30+rnd()*110;const x=(B.x0+B.x1)/2+Math.cos(a)*r,z=(B.z0+B.z1)/2+Math.sin(a)*r;
      vbox(w,h,w,rnd()<0.5?'#1a1830':'#221d3a',x,h/2-6,z);
      for(let k=0;k<10;k++){const fx=Math.cos(a)>0?-1:1,fz=Math.sin(a)>0?-1:1;const side=rnd()<0.5;nbox(side?0.2:1.6,1.1,side?1.6:0.2,cols[Math.floor(rnd()*cols.length)],x+(side?fx*w/2:(rnd()-0.5)*w*0.8),3+rnd()*(h-10),z+(side?(rnd()-0.5)*w*0.8:fz*w/2),null,1.4)}}
  }
  function signTex(draw,w=256,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
  function sign(tex,x,y,z,w,h,ry=0,glow='#ff3fc8'){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:glow,emissiveIntensity:2,transparent:true}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m}
  function point(){} // bodové svetlá vypnuté kvôli plynulosti (svieti len neón a odlesky)

  // skokanský mostík vo výške: plochá šikmá doska bez zábradlia, z ktorej sa preskakuje na ďalšiu plošinu
  function kicker(x1,y1,z1,x2,y2,z2,w=2.6){
    ramp(x1,y1,z1,x2,y2,z2,w,{rails:false,steps:false,col:'#ffc61a'});
    const hl=Math.hypot(x2-x1,z2-z1),dx=(x2-x1)/hl,dz=(z2-z1)/hl,px=-dz,pz=dx;
    for(const s of [-1,1]){const sx=x2+px*s*(w/2-0.15),sz=z2+pz*s*(w/2-0.15);vbox(0.16,y2-0.3,0.16,'#2a2e3c',sx,(y2-0.3)/2,sz)}
    // šípky na doske
    const n=Math.floor(hl/1.2);for(let i=1;i<n;i++){const t=i/n,cx=x1+(x2-x1)*t,cz=z1+(z2-z1)*t,cy=y1+(y2-y1)*t+0.02;const a=vbox(w*0.55,0.04,0.22,'#16161c',cx,cy,cz);a.lookAt(cx+dx,cy+(y2-y1)/hl,cz+dz)}
  }
  // ---------- nová grafika ----------
  function dressMap(){
    for(const n of BAKED[mapId].packs)for(const k of Object.keys(PACKS[n].parts)){if(n.endsWith('_s'))continue;const m=meshOf(n,k);m.renderOrder=-3;
      if(/^Z\d$/.test(k)){const c=cranes[+k[1]],g=new THREE.Group();g.position.set(c.x,0,c.z);m.position.set(-c.x,0,-c.z);g.add(m);root.add(g);c.g=g;continue}if(k==='plte')m.material=raftMat(m.material);root.add(m)}
    if(mapId==='lava'){const m=new THREE.Mesh(new THREE.PlaneGeometry(190,150),lavaMat(0.4));m.rotation.x=-Math.PI/2;m.position.set(0,-0.62,-20);m.renderOrder=-4;m.userData.merged=true;root.add(m)}
    for(const h of hazards)if(h.type==='hammer'){const g=new THREE.Group();g.position.set(h.x,0,h.z);root.add(g);const r=new THREE.Group();g.add(r);r.userData.dyn=true;
      if(mapId==='kuchyna'){const m=meshOf('kuchyna_s','S');m.position.set(-h.x,0,-h.z);r.add(m)}else r.add(prop('kladivo',10.8*h.len/5.3,1.1,1.1,0,0,0,0,false));h.obj=r}
    scene=new THREE.Group(); // ďalšie staré diely sa už nekreslia
  }
  // ---------- nebezpečenstvá ----------
  function toxPool(x,z,w,d){
    box(w+0.6,0.12,d+0.6,'#1b1e26',x,0.06,z,{noCol:true});
    for(const [a,bb,ww,dd] of [[0,-d/2-0.15,w+0.6,0.3],[0,d/2+0.15,w+0.6,0.3],[-w/2-0.15,0,0.3,d],[w/2+0.15,0,0.3,d]])for(let i=0;i<Math.max(ww,dd);i+=0.8){const al=ww>dd;vbox(al?0.4:0.3,0.14,al?0.3:0.4,(Math.round(i/0.8)%2)?'#ffc61a':'#16161c',x+a+(al?-ww/2+i+0.2:0),0.07,z+bb+(al?0:-dd/2+i+0.2))}
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:'#3fd61a',emissive:'#2bd010',emissiveIntensity:0.55,roughness:0.1,metalness:0.1}));m.rotation.x=-Math.PI/2;m.position.set(x,0.13,z);scene.add(m);
    for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(0.12+rnd()*0.12,8,6),neon('#b4ff7a',0.9));b.position.set(x+(rnd()-0.5)*w*0.8,0.16,z+(rnd()-0.5)*d*0.8);scene.add(b)}
    hazards.push({type:'tox',x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
  }
  let arrowTex=null;
  function boostPad(x,z,dx,dz,y=0){
    arrowTex||=signTex((c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#5ef0ff';c.lineWidth=22;c.lineCap='round';c.lineJoin='round';c.shadowColor='#5ef0ff';c.shadowBlur=18;for(const o of [40,110,180]){c.beginPath();c.moveTo(o,40);c.lineTo(o+50,128);c.lineTo(o,216);c.stroke()}},256,256);
    const base=new THREE.Mesh(new THREE.PlaneGeometry(4,3.2),mat('#141821',{roughness:0.4}));base.rotation.x=-Math.PI/2;base.position.set(x,y+0.03,z);scene.add(base);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3),new THREE.MeshStandardMaterial({map:arrowTex,emissiveMap:arrowTex,emissive:'#ffffff',emissiveIntensity:1.6,transparent:true,depthWrite:false}));
    m.rotation.order='YXZ';m.rotation.y=Math.atan2(dx,dz)-Math.PI/2;m.rotation.x=-Math.PI/2;m.position.set(x,y+0.05,z);scene.add(m);
    hazards.push({type:'boost',x,z,y,r:1.5,dx,dz});
  }
  function hammer(x,z,len,ang=0){
    const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
    cyl(1.2,0.5,'#3a3f4c',0,0.25,0,g,mat('#3a3f4c',{metalness:0.7,roughness:0.35}),20);
    cyl(0.55,1.6,'#9aa3b5',0,1.0,0,g,mat('#9aa3b5',{metalness:0.8,roughness:0.25}),16);
    const arm=new THREE.Group();arm.position.y=1.15;g.add(arm);
    const rot=new THREE.Group();g.add(rot);rot.add(arm);
    for(const s of [-1,1]){const n=Math.round(len/0.9);for(let i=0;i<n;i++){const c=cyl(0.55,0.9,(i%2)?'#f2f2f2':'#e0283c',s*(0.7+i*0.9+0.45),0,0,arm,mat((i%2)?'#f2f2f2':'#e0283c',{roughness:0.3,metalness:0.2}),14);c.rotation.z=Math.PI/2}
      const cap=cyl(0.5,0.25,'#3a3f4c',s*(0.7+n*0.9+0.1),0,0,arm,null,14);cap.rotation.z=Math.PI/2}
    box(1.6,1.8,1.6,'#000',x,0.9,z,{hidden:true,walk:false,kind:'col'});
    rot.userData.dyn=true;hazards.push({type:'hammer',x,z,len:0.7+len,ang:0,spin:ang||1.3,obj:rot});
  }
  let theme={sky:['#0d0b22','#2a1d5c','#6a2f7a'],fog:['#2a1d4a',150,330],hemi:['#a9a4ff','#3a2c4a',0.9],sun:['#e4e2ff',2.2],exposure:1};
  let spawns=[];

  // =====================================================================
  if(mapId==='lava'){
    // LÁVOVÁ DIELŇA: podlaha z drevených pltí (4×4), nitované plošiny, vzadu vyššie poschodia; model je v gfx/lava.bin
    B={x0:-28,x1:28,z0:-18,z1:18};theme.fog=['#4a1c2e',400,900];
    for(const [x,z,w,h] of [[-20,8,4.4,1.9],[-8,12,4.4,1.9],[5,7,4.8,1.9],[19,10,4.6,1.9],[-2,-1,4.4,2.4],[12,-2,4.2,2.4],[-13,0,4.2,2.4],[23,-1,4,2.4],[-24,-3,4,2.4]])box(w,h,w,'#c39aa2',x,h/2,z,{kind:'box'});
    for(const [x,z] of [[-17,-6.2],[3,-6.4],[20,-6.2]])box(3,2.6,3,'#5c78d6',x,1.3,z,{kind:'box'});
    for(const [x,z,w,d,y] of [[-17,-12,7,5,5],[-7,-14,5.5,5,7.6],[3,-13,7,5,5],[12,-14,5.5,5,7.6],[20.5,-12,6,5,5]])platform(x,z,w,d,y);
    platform(-1.4,-15.8,4.4,3.6,10.2,{legs:false});
    box(2.8,2.8,2.8,'#d99657',-25,1.4,-13.5,{kind:'box'});boxes.push({x0:24.6,x1:27.2,y0:0,y1:3.4,z0:-16.4,z1:-13.8,walk:true,kind:'box'});
    spawns=[[-14,8],[0,13],[12,13],[-24,14],[24,15],[-6,5],[14,5],[-2,8]];
  }
  else if(mapId==='lab'){
    B={x0:-36,x1:36,z0:-24,z1:24};
    theme={sky:['#05060c','#0b1220','#101a2a'],fog:['#0a1018',90,220],hemi:['#7f9cff','#1a1c26',0.75],sun:['#bcd6ff',1.6],exposure:1.05};
    tiles('#2b2f3b','#353a48','#14161d',0.35);puddles(18,'#0e1016');
    // kovové plechy na plošinách (panely, nity, vzor)
    const plCv=document.createElement('canvas');plCv.width=plCv.height=256;{const x=plCv.getContext('2d');x.fillStyle='#454b59';x.fillRect(0,0,256,256);
      for(let i=0;i<900;i++){x.fillStyle=`rgba(${rnd()<0.5?255:0},${rnd()<0.5?255:0},255,${0.03*rnd()})`;x.fillRect(rnd()*256,rnd()*256,2,2)}
      x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=2;for(let i=8;i<256;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+8,256);x.stroke()}
      x.strokeStyle='#23272f';x.lineWidth=5;x.strokeRect(2,2,252,252);x.beginPath();x.moveTo(128,0);x.lineTo(128,256);x.moveTo(0,128);x.lineTo(256,128);x.stroke();
      x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=1.5;x.strokeRect(6,6,244,244);
      x.fillStyle='#8a92a3';for(const a of [12,116,140,244])for(const b of [12,116,140,244]){x.beginPath();x.arc(a,b,3,0,7);x.fill()}}
    T.tex=(w,d)=>{const t=new THREE.CanvasTexture(plCv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(1,Math.round(w/3)),Math.max(1,Math.round(d/3)));t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,roughness:0.45,metalness:0.55})};
    T.legW=0.85;T.pillar='#22262f';
    perimeter({strip:'#36e0ff',lamp:'#ff2a3a'});
    // úroveň 1 (4.2) a 2 (8.4)
    const P1=platform(-24,-6,8,8,4.2,{rails:'nw'});
    const P2=platform(-14,-2,7,6,4.2,{glass:'#36e0ff'});
    const P3=platform(-4,-10,8,7,4.2,{rails:'w'});
    const P4=platform(8,-4,9,7,4.2,{rails:'s'});
    const P5=platform(18,5,7,6,4.2,{glass:'#36e0ff'});
    const P6=platform(26,-9,8,9,4.2,{rails:'e'});
    const Q1=platform(-18,-16,8,7,8.4,{rails:'n'});
    const Q2=platform(-4,-18,7,6,8.4,{glass:'#36e0ff'});
    const Q3=platform(12,-16,10,6,8.4,{rails:'n'});
    const Q4=platform(26,-19,7,6,8.4,{rails:'ne'});
    ramp(-24,0,6.5,-24,4.2,-2);                 // zem -> P1
    ramp(-4,0,1,-4,4.2,-6.5);                    // zem -> P3
    ramp(21,0,-1.5,12.5,4.2,-1.5);               // zem -> P4
    ramp(-1,4.2,-9,-1,8.4,-15);                  // P3 -> Q2
    ramp(-0.5,8.4,-17,7,8.4,-17,2.6,{col:'#3a4050'}); // most Q2 -> Q3
    ramp(17,8.4,-17,22.5,8.4,-18,2.6,{col:'#3a4050'}); // most Q3 -> Q4
    ramp(-17.5,4.2,-2,-20.3,4.2,-2,2.6);           // P2 -> P1 lávka
    gantry(-30,8,-21.5,14,-2,10.6);
    // nebezpečenstvá: toxické jazierka, šípkové rampy (výstrel), rotujúce kladivo
    toxPool(-12,6,6,4);toxPool(14,-10,5,4);toxPool(2,-20,6,3.5);toxPool(-28,-2,4,5);
    boostPad(-24,10.5,0,-1);boostPad(-4,5,0,-1);boostPad(25,-1.5,-1,0);boostPad(6,9,1,0);
    hammer(-4,13,4.6);hammer(20,12,4.6,-1.2);
    // mostíky vo výške na preskakovanie medzi plošinami
    kicker(11,4.2,-5.6,15.6,5.5,-5.6);          // P4 -> skok na P6
    kicker(-6,4.2,-8,-9.2,5.3,-5.8);            // P3 -> skok na P2
    kicker(-16,8.4,-17.8,-11.4,9.7,-17.8);      // Q1 -> skok na Q2
    kicker(24,4.2,-5.5,20.5,5.4,0.8,2.4);       // P6 -> skok na P5
    // nízke prekážky (do 1,4 m): dá sa cez ne preskočiť a nezakrývajú výhľad
    const consoleBox=(x,z,rot=0)=>{const w=rot?1.2:2.6,d=rot?2.6:1.2;box(w,1.15,d,'#2a2f3c',x,0.575,z,{kind:'box'});vbox(w-0.3,0.06,d-0.3,'#0d1016',x,1.18,z);
      nbox(rot?0.7:1.8,0.05,rot?1.8:0.7,['#36e0ff','#3cff6a','#ff3fc8'][Math.floor(rnd()*3)],x,1.22,z,null,1.4);vbox(w+0.06,0.08,d+0.06,'#ffc61a',x,0.04,z)};
    const barrel=(x,z,c='#d8324a')=>{const o=cyl(0.55,1.3,c,x,0.65,z,null,mat(c,{metalness:0.5,roughness:0.35}),14);cyl(0.57,0.08,'#1b1e26',x,0.35,z);cyl(0.57,0.08,'#1b1e26',x,0.95,z);
      nbox(0.5,0.02,0.5,'#5cff2a',x,1.31,z,null,1.2);boxes.push({x0:x-0.5,x1:x+0.5,y0:0,y1:1.3,z0:z-0.5,z1:z+0.5,walk:true,kind:'box'})};
    consoleBox(29.5,3,1);consoleBox(29.5,9,1);consoleBox(12.5,19.5);consoleBox(-31,-2,1);consoleBox(2,-14);
    for(const [x,z] of [[31.5,-2],[32.6,-0.8],[31.2,-0.2],[-31.5,6],[-30.4,7.2],[0.5,19.5],[1.6,20.6],[-20,6.5]])barrel(x,z,rnd()<0.5?'#d8324a':'#2457c9');
    crate(-31,-8.5,1.4,2.2,'metal');crate(-31,-11,2.8,2.2,'metal');
    crate(31,-12.5,1.4,2.2,'metal');
    // kontajnery v radoch
    // kontajnery po bokoch (nezakrývajú stred), vpredu len nízke prekážky
    container(-33.2,0,-1,1,'#d8324a',10);container(-33.2,0,10,1,'#2457c9',8);container(-33.2,1,-1,1,'#7b3fd1',6);
    container(33.2,0,14,1,'#d8324a',8);container(33.2,0,-4,1,'#2457c9',8);
    for(const [x,z,y] of [[-26,18.5,0],[-23.6,18.5,0],[-23.6,18.5,1.4],[-16,20.5,0],[7,17,0],[9.4,17,0],[24,19.5,0],[26.4,19.5,0],[26.4,19.5,1.4]])crate(x,z,1.4,2.2,'metal',y);
    // dekor: DNA nádrž, potrubia, steny haly, biohazard
    const tank=new THREE.Group();tank.position.set(-46,0,-34);scene.add(tank);
    cyl(5.5,2,'#2a2e3a',0,1,0,tank);cyl(5.5,2,'#2a2e3a',0,15,0,tank);
    const gl=new THREE.Mesh(new THREE.CylinderGeometry(5,5,12,32,1,true),new THREE.MeshStandardMaterial({color:'#36e0ff',emissive:'#1fc8e6',emissiveIntensity:0.8,transparent:true,opacity:0.35,side:THREE.DoubleSide,depthWrite:false}));gl.position.y=8;tank.add(gl);
    for(let i=0;i<34;i++){const t=i/34*Math.PI*4;for(const ph of [0,Math.PI]){const s=new THREE.Mesh(new THREE.SphereGeometry(0.35,10,8),neon('#7ffcff',2.5));s.position.set(Math.cos(t+ph)*2,3+i*0.3,Math.sin(t+ph)*2);tank.add(s)}}
    point('#36e0ff',-46,9,-28,500,50);
    for(const [x,z,r] of [[-58,-10,0],[-40,-46,1]]){const p=cyl(1.2,60,'#2b303b',x,10,z);p.rotation.z=r?0:Math.PI/2;p.rotation.x=r?Math.PI/2:0}
    vbox(140,40,2,'#14171f',0,20,-46);vbox(2,40,120,'#14171f',56,20,0);
    for(let i=0;i<9;i++){nbox(6,0.4,0.3,'#36e0ff',-50+i*13,7,-44.8,null,2);nbox(0.3,0.4,6,'#36e0ff',54.8,7,-40+i*11,null,2)}
    const bio=signTex((x,w,h)=>{x.fillStyle='#1a0508';x.fillRect(0,0,w,h);x.strokeStyle='#ff2a3a';x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#ff2a3a';x.font='bold 96px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('☣',w/2,h/2+6)},256,256);
    sign(bio,54.7,12,-20,8,8,-Math.PI/2,'#ff2a3a');
    for(const [x,z] of [[-20,-30],[10,-30],[40,-6]]){
      const cone=new THREE.Mesh(new THREE.ConeGeometry(7,30,24,1,true),new THREE.MeshBasicMaterial({color:'#bcd6ff',transparent:true,opacity:0.025,side:THREE.DoubleSide,depthWrite:false}));cone.position.set(x*0.8,15,z*0.65);scene.add(cone);cyl(0.8,1,'#222',x,30,z)}
    point('#ff2a3a',30,10,-18,250,40);point('#36e0ff',-10,10,8,250,50);point('#36e0ff',20,10,10,200,40);
    spawns=[[-10,10],[-2,12],[6,8],[14,12],[-14,6],[0,4],[10,1],[-6,18]];
  }
  // =====================================================================
  else if(mapId==='sklenik'){
    B={x0:-34,x1:34,z0:-22,z1:22};
    theme={sky:['#0f2b2a','#2d5a4a','#d9a35a'],fog:['#2c4a3e',90,240],hemi:['#ffe2b0','#1d3b2c',1.15],sun:['#ffd59a',2.6],exposure:1.05};
    Object.assign(T,{deck:'#b79e84',step:'#a48c72',rail:'#7a4f2a',trim:'#7c9a3a',ladder:'#ff7a3a',pillar:'#8d7a66',strip:'#4dffc3'});
    tiles('#5a5f4c','#666b55','#3d4234',0.85);
    // bazény s vodou a leknami
    for(const [x,z,w,d] of [[-2,6,10,7],[22,-16,9,6],[-26,-2,6,6],[-8,-4,6,5],[30,-2,5,8],[-14,18,8,4]]){
      const wat=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:'#1fae9a',emissive:'#0d8a7a',emissiveIntensity:0.6,roughness:0.05,metalness:0.3,transparent:true,opacity:0.9}));wat.rotation.x=-Math.PI/2;wat.position.set(x,0.04,z);scene.add(wat);
      for(const [a,b2,ww,dd] of [[0,-d/2,w+0.6,0.3],[0,d/2,w+0.6,0.3],[-w/2,0,0.3,d],[w/2,0,0.3,d]])vbox(ww,0.3,dd,'#7d6a57',x+a,0.15,z+b2);
      for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.CircleGeometry(0.5+rnd()*0.4,12,0.3,5.8),mat('#3c9b3a'));l.rotation.x=-Math.PI/2;l.position.set(x+(rnd()-0.5)*w*0.7,0.06,z+(rnd()-0.5)*d*0.7);scene.add(l);
        const f=new THREE.Mesh(new THREE.SphereGeometry(0.18,8,6),neon('#ff7ad9',1.2));f.position.set(l.position.x,0.15,l.position.z);scene.add(f)}}
    const stoneCv=document.createElement('canvas');stoneCv.width=stoneCv.height=128;{const x=stoneCv.getContext('2d');x.fillStyle='#7a6654';x.fillRect(0,0,128,128);
      for(let r=0;r<4;r++)for(let c=0;c<4;c++){const v=new THREE.Color('#c7ab8e').lerp(new THREE.Color('#a88f76'),rnd());x.fillStyle=v.getStyle();x.fillRect(c*32+(r%2)*16-16+2,r*32+2,28,28);x.fillRect(c*32+(r%2)*16+16+2,r*32+2,28,28)}
      x.fillStyle='rgba(90,140,50,.55)';for(let i=0;i<10;i++){x.beginPath();x.arc(rnd()*128,rnd()*128,3+rnd()*7,0,7);x.fill()}}
    const stoneTex=(w,d)=>{const t=new THREE.CanvasTexture(stoneCv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/3,d/3);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,roughness:0.9})};
    const stone={col:'#b79e84',th:0.8,legCol:'#8d7a66',strip:false,tex:stoneTex,legW:1.1,trim:false};
    const moss=(b)=>{for(let i=0;i<7;i++){const side=rnd()<0.5,x=side?b.x0+rnd()*(b.x1-b.x0):(rnd()<0.5?b.x0-0.06:b.x1+0.06),z=side?(rnd()<0.5?b.z0-0.06:b.z1+0.06):b.z0+rnd()*(b.z1-b.z0);const h=0.8+rnd()*1.8;vbox(side?0.4+rnd()*1.2:0.12,h,side?0.12:0.4+rnd()*1.2,rnd()<0.5?'#4f7d26':'#6f9a2e',x,b.y1-h/2,z)}};
    const T1=platform(-22,-8,12,8,3,{...stone});
    const T2=platform(-6,-12,10,8,3,{...stone});
    const T3=platform(10,-6,10,10,3,{...stone});
    const T4=platform(24,6,8,10,3,{...stone,rails:'s'});
    const T5=platform(-20,10,10,8,3,{...stone,rails:'sw'});
    const U1=platform(-28,-16,8,6,6,{...stone,rails:'nw'});
    const U2=platform(4,-19,10,6,6,{...stone,rails:'n'});
    const U3=platform(24,-10,8,8,6,{...stone,rails:'e'});
    const V1=platform(16,-18,6,5,9,{...stone,rails:'ne'});
    [T1,T2,T3,T4,T5,U1,U2,U3,V1].forEach(moss);
    // oblúky pod plošinami
    for(const b of [T1,T2,T3,T5]){const cx=(b.x0+b.x1)/2;const ar=new THREE.Mesh(new THREE.TorusGeometry(1.6,0.3,8,16,Math.PI),mat('#8d7a66'));ar.position.set(cx,b.y0-1.7,b.z1-0.3);scene.add(ar)}
    ramp(-16,3,-10,-11,3,-10,2.6,{col:'#8a5a32',steps:false});  // T1-T2 drevený most
    ramp(-1,3,-10,5,3,-10,2.6,{col:'#8a5a32',steps:false});     // T2-T3
    ramp(15,3,-3,20.5,3,3,2.6,{col:'#8a5a32',steps:false});     // T3-T4
    ramp(-17,3,6,-17,3,-4,2.4,{col:'#8a5a32',steps:false});     // T5-T1
    ramp(10,0,7,10,3,-1);                                         // zem -> T3 schody
    ramp(-24,0,3,-24,3,-4);                                       // zem -> T1
    ramp(-26,3,-6,-26,6,-13);                                     // T1 -> U1
    ramp(13,3,-9,20,6,-9);                                        // T3 -> U3
    ramp(9,6,-18,13,9,-18,2.4);                                   // U2 -> V1
    ramp(-6,0,-1,-6,3,-8);                                        // zem -> T2
    // kamenné bloky a bedne na skákanie
    crate(31,8,1.5,2.2,'stone');crate(30.2,5.4,2.4,2.2,'stone');
    crate(-3.2,-14.5,1.5,2,'stone',3);
    crate(-31,-8,1.4,2.2,'stone');crate(-31,-10.4,2.6,2.2,'stone');
    crate(0,15,1.3,2.2,'wood');crate(2.4,15,2.6,2.2,'wood');crate(16,15,1.3,2.2,'wood');crate(-12,3,1.3,2.2,'wood');crate(-30,14,1.3,2.2,'wood');crate(18,-1,1.3,2,'wood');
    for(const [x,z,h] of [[-10,-2,1.6],[-14,-1,2.4],[4,-4,1.6],[20,-4,2.2],[-4,18,1.8]]){cyl(0.9,h,'#a8917a',x,h/2,z,null,null,14);boxes.push({x0:x-0.75,x1:x+0.75,y0:0,y1:h,z0:z-0.75,z1:z+0.75,walk:true,kind:'box'});vbox(0.9,0.3,0.2,'#5d8a2e',x,h-0.2,z+0.85)}
    for(const [x,z,h] of [[-2,4.5,0.6],[0.5,6.5,1.0],[3,8.3,0.6],[23,-17,0.7],[21,-15,1.2]]){cyl(0.8,h,'#9c8670',x,h/2,z,null,null,12);boxes.push({x0:x-0.65,x1:x+0.65,y0:0,y1:h,z0:z-0.65,z1:z+0.65,walk:true,kind:'box'})}
    // kvetináče s fialovými kvetmi (dá sa na ne vyskočiť)
    for(const [x,y,z] of [[-24,3,-8],[8,3,-4],[24,3,8],[2,6,-19],[-20,3,11]]){box(2.4,0.9,1.6,'#7a4f2a',x,y+0.45,z,{kind:'box'});for(let i=0;i<7;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),neon(['#b36bff','#d78cff','#8f5bff'][i%3],0.9));f.position.set(x-0.9+rnd()*1.8,y+1.05,z-0.6+rnd()*1.2);scene.add(f)}}
    // svietiace huby
    const shroom=(x,z,s)=>{cyl(0.12*s,0.9*s,'#e8dcff',x,0.45*s,z);const c=new THREE.Mesh(new THREE.SphereGeometry(0.55*s,14,8,0,Math.PI*2,0,Math.PI/2),neon('#b05cff',1.8));c.position.set(x,0.85*s,z);scene.add(c)};
    for(const [x,z,s] of [[-31,18,1.6],[-29,19.5,1],[30,-19,1.4],[31.5,-17,0.9],[-31,-19,1.2],[28,19,1.5],[-8,19,1],[6,-21,0.8]])shroom(x,z,s);
    point('#b05cff',-30,4,18,200,25);point('#b05cff',30,4,-18,200,25);
    // veľké rastliny mimo poľa
    const leafG=new THREE.SphereGeometry(1,12,8);
    const plant=(x,z,s,c)=>{for(let i=0;i<9;i++){const l=new THREE.Mesh(leafG,mat(c,{roughness:0.5,emissive:c,emissiveIntensity:0.15}));l.scale.set(0.7*s,0.12*s,3*s);const a=i/9*Math.PI*2;l.position.set(x+Math.cos(a)*1.8*s,2.4*s,z+Math.sin(a)*1.8*s);l.rotation.y=-a+Math.PI/2;l.rotation.x=0.5;scene.add(l)}
      const core=new THREE.Mesh(new THREE.SphereGeometry(0.6*s,10,8),neon(c,1.5));core.position.set(x,2.6*s,z);scene.add(core)};
    for(const [x,z,s,c] of [[-48,-32,2.6,'#e0397a'],[46,-30,2.4,'#2fd3a0'],[52,4,2.4,'#e0397a'],[-52,6,2.2,'#2fd3a0'],[0,-40,3.4,'#a45cff'],[-22,-38,2,'#2fd3a0'],[24,-38,2.2,'#e0397a']])plant(x,z,s,c);
    // sklenená kupola vzadu a po bokoch: oblúky s tabuľami skla
    const frM=mat('#6d8a74',{metalness:0.5,roughness:0.4}),paneM=new THREE.MeshStandardMaterial({color:'#9fd8e0',transparent:true,opacity:0.18,roughness:0.1,metalness:0.3,side:THREE.DoubleSide,depthWrite:false});
    for(let x=B.x0-6;x<=B.x1+6;x+=12){const a=new THREE.Mesh(new THREE.TorusGeometry(9,0.35,6,24,Math.PI),frM);a.position.set(x,0,B.z0-7);scene.add(a);
      const pn=new THREE.Mesh(new THREE.CircleGeometry(9,24,0,Math.PI),paneM);pn.position.copy(a.position);scene.add(pn);
      const v=new THREE.Mesh(new THREE.TorusGeometry(9,0.12,4,24,Math.PI),frM);v.scale.set(0.55,1,1);v.position.copy(a.position);scene.add(v);
      for(let k=1;k<4;k++){const h=k*2.4;vbox(Math.sqrt(81-h*h)*2,0.2,0.2,'#3a4a40',x,h,B.z0-7)}}
    for(const sx of [B.x0-8,B.x1+8])for(let z=B.z0;z<=B.z1;z+=11){const a=new THREE.Mesh(new THREE.TorusGeometry(7,0.3,6,20,Math.PI),frM);a.rotation.y=Math.PI/2;a.position.set(sx,0,z);scene.add(a);const pn=new THREE.Mesh(new THREE.CircleGeometry(7,20,0,Math.PI),paneM);pn.rotation.y=Math.PI/2;pn.position.copy(a.position);scene.add(pn)}
    // visiace liany a popínavé rastliny na oblúkoch
    for(let i=0;i<40;i++){const x=B.x0-6+rnd()*(B.x1-B.x0+12),h=2+rnd()*6;vbox(0.25+rnd()*0.4,h,0.25,['#6f8f2a','#86a832','#4f7a26'][i%3],x,9-h/2+rnd()*3,B.z0-6.6)}
    // nízky kamenný múrik okolo
    for(let x=B.x0;x<B.x1;x+=4){box(4,1.4,0.8,'#7d6a57',x+2,0.7,B.z0,{walk:false,kind:'fence'});box(4,1.4,0.8,'#7d6a57',x+2,0.7,B.z1,{walk:false,kind:'fence'})}
    for(let z=B.z0;z<B.z1;z+=4){box(0.8,1.4,4,'#7d6a57',B.x0,0.7,z+2,{walk:false,kind:'fence'});box(0.8,1.4,4,'#7d6a57',B.x1,0.7,z+2,{walk:false,kind:'fence'})}
    // sklenená kupola: oblúky a rebrá
    const ribM=mat('#2b3a34',{metalness:0.6,roughness:0.4});
    spawns=[[-10,14],[-2,16],[6,14],[14,12],[-14,0],[0,1],[16,16],[-30,6]];
  }
  // =====================================================================
  // =====================================================================
  // KUCHYŇA: pracovná doska je ihrisko; hrniec, syrová rampa, valček ako mostík, polica s pohármi, drez, taniere
  else if(mapId==='kuchyna'){
    B={x0:-34,x1:34,z0:-22,z1:22};
    theme={sky:['#2a1840','#5a2a6a','#c0607a'],fog:['#4a2a5a',160,340],hemi:['#ffe8d0','#6a3a8a',0.8],sun:['#ffe0b8',2.3],exposure:0.92};
    Object.assign(T,{deck:'#c88a52',step:'#a86a3a',rail:'#8a5a32',trim:'#7a4a28',ladder:'#ff5a4a',pillar:'#8a5a32',strip:'#ffb860'});
    const cv=(draw,s=256)=>{const c=document.createElement('canvas');c.width=c.height=s;draw(c.getContext('2d'),s);return c};
    const texM=(c,rx,ry,o={})=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:0.55,...o})};
    const woodCv=(a,b)=>cv((x,s)=>{x.fillStyle=a;x.fillRect(0,0,s,s);x.globalAlpha=0.3;x.strokeStyle=b;for(let i=0;i<34;i++){x.lineWidth=1+rnd()*3;x.beginPath();const y=rnd()*s;x.moveTo(0,y);x.bezierCurveTo(s*.3,y+8*rnd(),s*.6,y-8*rnd(),s,y);x.stroke()}x.globalAlpha=1});
    const WOOD=woodCv('#c88a52','#6a3a1a'),WOOD2=woodCv('#9a5a32','#4a2410'),WOOD3=woodCv('#e0a868','#9a6030');
    const woodM=(w,d,c=WOOD)=>texM(c,Math.max(1,w/6),Math.max(1,d/6));
    const checkCv=(a,b)=>cv((x,s)=>{for(let i=0;i<8;i++)for(let k=0;k<8;k++){x.fillStyle=(i+k)%2?a:b;x.fillRect(i*s/8,k*s/8,s/8,s/8)}x.globalAlpha=.22;x.fillStyle=a;for(let i=0;i<8;i++)x.fillRect(i*s/8,0,s/16,s);x.globalAlpha=1});
    const steel=mat('#cfd2dc',{metalness:0.85,roughness:0.28}),steelD=mat('#6a6e7a',{metalness:0.8,roughness:0.35}),black=mat('#24242c',{metalness:0.4,roughness:0.35});
    const cheese=mat('#eab230',{roughness:0.6}),cheeseH=mat('#e0a420',{roughness:0.7}),tomato=mat('#e8322a',{roughness:0.3}),leafM=mat('#3cae2a',{roughness:0.5}),cream=mat('#f6f0e6',{roughness:0.35});
    // vodorovný valec s kolíziou kvádra (h = výška vrchu)
    const cylBox=(r,h,m,x,z,o={})=>{cyl(r,h,null,x,(o.y||0)+h/2,z,null,m,o.seg||24);if(!o.noCol)boxes.push({x0:x-r*0.8,x1:x+r*0.8,y0:o.y||0,y1:(o.y||0)+h,z0:z-r*0.8,z1:z+r*0.8,walk:o.walk!==false,kind:o.kind||'box'})};
    // pevná rampa (klin až po zem) s vlastným materiálom – ako syr
    function wedge(x1,y1,z1,x2,y2,z2,w,m,holes){
      const hl=Math.hypot(x2-x1,z2-z1),dx=(x2-x1)/hl,dz=(z2-z1)/hl;
      const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(hl,0);s.lineTo(hl,y2);s.lineTo(0,y1);s.lineTo(0,0);
      const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);
      const o=new THREE.Mesh(g,m);o.position.set(x1,0,z1);o.rotation.y=-Math.atan2(dz,dx);o.castShadow=o.receiveShadow=true;scene.add(o);
      if(holes)for(let i=0;i<holes;i++){const t=0.15+rnd()*0.7,yy=0.4+rnd()*(y1+(y2-y1)*t-0.8),sd=rnd()<0.5?-1:1;const hm=new THREE.Mesh(new THREE.SphereGeometry(0.25+rnd()*0.3,10,8),cheeseH);hm.scale.set(1,1,0.25);hm.position.set(x1+dx*hl*t-dz*sd*w/2,yy,z1+dz*hl*t+dx*sd*w/2);hm.lookAt(hm.position.x-dz*sd,yy,hm.position.z+dx*sd);scene.add(hm)}
      ramps.push({ax:x1,ay:y1,az:z1,bx:x2,by:y2,bz:z2,w,dx,dz,hl,rails:false});
    }
    // šikmá doska (obrúsok, varecha) bez zábradlia
    function slab(x1,y1,z1,x2,y2,z2,w,m){
      const len=Math.hypot(x2-x1,y2-y1,z2-z1),hl=Math.hypot(x2-x1,z2-z1);
      const o=new THREE.Mesh(new THREE.BoxGeometry(w,0.2,len),m);o.position.set((x1+x2)/2,(y1+y2)/2-0.1,(z1+z2)/2);o.lookAt(x2,y2-0.1,z2);o.castShadow=o.receiveShadow=true;scene.add(o);
      ramps.push({ax:x1,ay:y1,az:z1,bx:x2,by:y2,bz:z2,w,dx:(x2-x1)/hl,dz:(z2-z1)/hl,hl,rails:false});
    }
    // ---- pracovná doska (podlaha ihriska) ----
    {const c=cv((x,s)=>{x.fillStyle='#a898bd';x.fillRect(0,0,s,s);for(let i=0;i<2;i++)for(let k=0;k<2;k++){const col=new THREE.Color((i+k)%2?'#ddd0e8':'#cbbcd9').lerp(new THREE.Color('#e6dcef'),rnd()*0.3);x.fillStyle=col.getStyle();x.fillRect(i*s/2+3,k*s/2+3,s/2-6,s/2-6)}x.globalAlpha=0.08;x.fillStyle='#fff';x.fillRect(10,10,s/2-30,8);x.globalAlpha=1});
      const W=B.x1-B.x0+8,D=B.z1-B.z0+8,g=new THREE.Mesh(new THREE.BoxGeometry(W,1,D),texM(c,W/6,D/6,{roughness:0.3,metalness:0.05}));g.position.set(0,-0.5,0);g.receiveShadow=true;scene.add(g)}
    // predná hrana dosky + skrinky pod ňou, dlážka kuchyne hlboko dole
    vbox(B.x1-B.x0+9,1.2,1.2,null,0,-0.3,B.z1+4.4,null,woodM(80,1,WOOD2));
    for(let x=B.x0-2;x<B.x1+2;x+=9.5){vbox(9.2,12,0.6,null,x+4.75,-7,B.z1+4.3,null,woodM(9,12,WOOD));vbox(1.6,0.4,0.5,'#d8c8a0',x+4.75,-2.2,B.z1+4.7,null,mat('#e0d0a8',{metalness:0.6,roughness:0.3}))}
    {const fl=new THREE.Mesh(new THREE.PlaneGeometry(200,120),texM(checkCv('#d8d0e0','#7a6a8a'),20,12,{roughness:0.6}));fl.rotation.x=-Math.PI/2;fl.position.set(0,-13,60);scene.add(fl)}
    // nízky okraj dosky (drevená lišta) – nedá sa zísť z dosky
    for(let x=B.x0;x<B.x1;x+=4){box(4,1.0,0.7,null,x+2,0.5,B.z1,{walk:false,kind:'fence',m:woodM(4,1,WOOD2)});box(4,1.0,0.7,null,x+2,0.5,B.z0,{walk:false,kind:'fence',m:woodM(4,1,WOOD2)})}
    for(let z=B.z0;z<B.z1;z+=4){box(0.7,1.0,4,null,B.x0,0.5,z+2,{walk:false,kind:'fence',m:woodM(1,4,WOOD2)});box(0.7,1.0,4,null,B.x1,0.5,z+2,{walk:false,kind:'fence',m:woodM(1,4,WOOD2)})}
    // ---- zadná stena: kachličky, okno, police, kvetiny, digestor ----
    {const c=cv((x,s)=>{x.fillStyle='#5e4f7c';x.fillRect(0,0,s,s);for(let i=0;i<4;i++)for(let k=0;k<4;k++){x.fillStyle=new THREE.Color('#8a7aa8').lerp(new THREE.Color('#9a8ab8'),rnd()).getStyle();x.fillRect(i*64+3,k*64+3,58,58)}});
      vbox(130,34,1,null,0,16,B.z0-6,null,texM(c,26,7,{roughness:0.35}));
      for(const sx of [-1,1]){const w=vbox(1,34,60,null,sx*62,16,B.z0+20,null,texM(c,12,7,{roughness:0.35}));}}
    vbox(130,1.2,5,null,0,-0.4,B.z0-3.2,null,woodM(130,5,WOOD2));
    // okno so západom slnka
    vbox(16,10,0.3,'#ffcf8a',-14,12,B.z0-5.4,null,neon('#ffb860',0.9));for(const o of [-8.2,0,8.2])vbox(0.6,10.6,0.6,'#e8d8c0',-14+o,12,B.z0-5.2);vbox(17,0.6,0.6,'#e8d8c0',-14,17.1,B.z0-5.2);vbox(17.6,0.6,1.6,'#e8d8c0',-14,6.8,B.z0-4.8);
    for(let i=0;i<3;i++){cyl(0.8,1.1,'#d0703a',-19+i*5,7.7,B.z0-4.8);for(let k=0;k<6;k++){const l=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),leafM);l.scale.set(0.3,1.1,0.12);l.position.set(-19+i*5+Math.cos(k)*0.4,9.2,B.z0-4.8+Math.sin(k)*0.3);l.rotation.z=(k-2.5)*0.4;scene.add(l)}}
    for(const [sx,y] of [[10,13],[24,9]]){vbox(12,0.5,2.4,null,sx,y,B.z0-4.6,null,woodM(12,2,WOOD2));for(let i=0;i<4;i++){cyl(0.8,1.8,null,sx-4.2+i*2.8,y+1.15,B.z0-4.6,null,new THREE.MeshStandardMaterial({color:'#d8eef4',transparent:true,opacity:0.55,roughness:0.08}));cyl(0.84,0.45,null,sx-4.2+i*2.8,y+2.25,B.z0-4.6,null,mat(['#e05a3a','#f0b030','#5ab04a','#a04ad8'][i]))}}
    // visiace náradie
    vbox(24,0.25,0.25,'#c8c8d4',8,17,B.z0-4.9,null,steel);for(let i=0;i<6;i++){const x=-2+i*4;vbox(0.12,1.6,0.12,'#c8c8d4',x,16.1,B.z0-4.8,null,steel);if(i%2)cyl(1.1,0.3,null,x,14.2,B.z0-4.7,null,black).rotation.x=Math.PI/2;else{vbox(0.4,3,0.2,'#c88a52',x,14,B.z0-4.7,null,woodM(1,3,WOOD3));const sp=new THREE.Mesh(new THREE.SphereGeometry(0.7,12,8),woodM(1,1,WOOD3));sp.scale.set(1,1.3,0.3);sp.position.set(x,12.2,B.z0-4.7);scene.add(sp)}}
    // chladnička a skrinky po bokoch (mimo poľa)
    vbox(11,26,9,'#8f9ad8',B.x1+9,13,B.z0+4,null,mat('#8f9ad8',{metalness:0.25,roughness:0.3}));vbox(11.05,0.3,9.05,'#6a74b8',B.x1+9,16,B.z0+4);vbox(0.4,5,0.5,'#ddd',B.x1+3.4,19,B.z0+7.5,null,steel);vbox(0.4,5,0.5,'#ddd',B.x1+3.4,11,B.z0+7.5,null,steel);
    for(const sx of [-1,1]){const xx=sx>0?B.x1+7:B.x0-7;vbox(12,1,B.z1-B.z0+8,null,xx,-0.5,4,null,mat('#d4c6e0',{roughness:0.35}));vbox(0.6,12,B.z1-B.z0+8,null,xx+sx*5.7,-7,4,null,woodM(1,12,WOOD));
      for(let z=B.z0+12;z<B.z1;z+=9)vbox(7,8,8.4,null,xx+sx*2.5,18,z+4.2,null,woodM(7,8,WOOD))}
    vbox(8,30,9,null,B.x0-8,15,B.z0+4,null,woodM(8,30,WOOD));
    // závesné lampy nad doskou
    for(const x of [-18,0,18]){vbox(0.1,10,0.1,'#222',x,30,2);const sh=new THREE.Mesh(new THREE.ConeGeometry(2.4,2.2,20,1,true),mat('#3a2a5a',{side:THREE.DoubleSide}));sh.position.set(x,24,2);scene.add(sh);const bl=new THREE.Mesh(new THREE.SphereGeometry(0.8,12,10),neon('#ffe0a0',2.4));bl.position.set(x,23.2,2);scene.add(bl)}

    // ================= PREKÁŽKY NA DOSKE =================
    // ---- sporák vľavo vpredu: platňa, horák (páli = spomaľuje), hrniec s pokrievkou, panvica ----
    box(14,0.6,10,null,-24,0.3,11,{kind:'box',m:black});
    for(const [bx,bz] of [[-28,8],[-20,8],[-28,14],[-20,14]]){const r=new THREE.Mesh(new THREE.TorusGeometry(1.5,0.18,8,28),mat('#111',{metalness:0.6}));r.rotation.x=Math.PI/2;r.position.set(bx,0.66,bz);scene.add(r);const r2=new THREE.Mesh(new THREE.TorusGeometry(0.8,0.12,6,20),mat('#111',{metalness:0.6}));r2.rotation.x=Math.PI/2;r2.position.set(bx,0.66,bz);scene.add(r2)}
    {const f=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.22,8,28),neon('#4aa8ff',3));f.rotation.x=Math.PI/2;f.position.set(-28,0.72,14);scene.add(f);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const c=new THREE.Mesh(new THREE.ConeGeometry(0.14,0.5,6),neon('#7ac8ff',3));c.position.set(-28+Math.cos(a)*1.1,0.95,14+Math.sin(a)*1.1);scene.add(c)}
      hazards.push({type:'tox',x0:-29.4,x1:-26.6,z0:12.6,z1:15.4,y:0.6})}
    for(let i=0;i<4;i++)cyl(0.45,0.5,null,-29+i*3,0.5,16.6,null,mat('#e0e0e8',{metalness:0.7,roughness:0.3}),16);
    // hrniec (dá sa naň vyliezť – pokrievka je plošina)
    cyl(3.0,4.2,null,-27.5,0.6+2.1,7.6,null,steel,32);cyl(3.15,0.3,null,-27.5,4.95,7.6,null,steel,32);cyl(3.05,0.35,null,-27.5,5.2,7.6,null,mat('#b8bcc8',{metalness:0.9,roughness:0.2}),32);cyl(0.5,0.6,null,-27.5,5.6,7.6,null,mat('#1a1a1a'),16);
    for(const s of [-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.18,8,16,Math.PI),steelD);h.position.set(-27.5+s*3.1,4.0,7.6);h.rotation.set(0,s>0?Math.PI/2:-Math.PI/2,Math.PI/2);scene.add(h)}
    boxes.push({x0:-30.1,x1:-24.9,y0:0.6,y1:5.35,z0:5.0,z1:10.8,walk:true,kind:'slab'});
    // panvica s volským okom
    cyl(2.2,0.7,null,-20,0.95,8,null,black,28);cyl(1.9,0.05,null,-20,1.31,8,null,mat('#2a2a2e',{metalness:0.5,roughness:0.25}),28);boxes.push({x0:-21.8,x1:-18.2,y0:0.6,y1:1.3,z0:6.2,z1:9.8,walk:true,kind:'box'});
    vbox(4,0.35,0.6,'#1a1a1a',-15.8,1.05,8,null,black);
    {const eg=new THREE.Mesh(new THREE.CircleGeometry(1.2,20),cream);eg.rotation.x=-Math.PI/2;eg.position.set(-20.3,1.35,8.2);scene.add(eg);const yo=new THREE.Mesh(new THREE.SphereGeometry(0.5,14,10),mat('#ffb020',{roughness:0.2}));yo.scale.y=0.5;yo.position.set(-20.2,1.42,8.1);scene.add(yo)}
    // ---- syrová rampa → syrový blok → valček (mostík vo výške) → plechovka ----
    wedge(-14,0,3.5,-14,3,-3,4.2,cheese,10);
    box(4.4,3,4.4,null,-14,1.5,-5.2,{kind:'box',m:cheese});for(let i=0;i<6;i++){const h=new THREE.Mesh(new THREE.SphereGeometry(0.3+rnd()*0.25,10,8),cheeseH);h.scale.z=0.25;h.position.set(-15.6+rnd()*3.2,0.5+rnd()*2,-2.98);scene.add(h)}
    cylBox(1.6,3,steel,0,-5.2);cyl(1.62,0.25,null,0,3.0,-5.2,null,steelD,24);cyl(1.62,1.4,null,0,1.6,-5.2,null,mat('#e8503a',{roughness:0.45}),24);
    {const rp=cyl(0.95,13,null,-7,2.1,-5.2,null,woodM(2,6,WOOD3),20);rp.rotation.z=Math.PI/2;boxes.push({x0:-11.8,x1:-1.6,y0:1.2,y1:3.0,z0:-5.95,z1:-4.45,walk:true,kind:'walk'});
      for(const s of [-1,1]){const h=cyl(0.45,2.4,null,-7+s*7.7,2.1,-5.2,null,mat('#b06a30'),12);h.rotation.z=Math.PI/2}}
    // kockový cukor ako schodík k plechovke
    for(const [x,z,h] of [[3.2,-2.6,1.4],[3.4,-0.6,0.7]]){box(1.6,h,1.6,null,x,h/2,z,{kind:'box',m:mat('#ffffff',{roughness:0.9})})}
    // ---- varecha ako skokanský mostík z plechovky na stoh kuchárok ----
    slab(1.6,3,-5.2,6.2,4.2,-5.2,2.4,woodM(1,3,WOOD3));for(const s of [-1,1])vbox(0.16,3.9,0.16,'#6a3a1a',6.0,1.95,-5.2+s*1.0);
    // stoh kuchárok (plošina vo výške 3)
    {const cols=['#3a6ad8','#d84a5a','#f0b030','#5ab04a','#a04ad8'];for(let i=0;i<5;i++){const w=8-rnd()*0.6,d=5.6-rnd()*0.5;vbox(w,0.6,d,cols[i],15+(rnd()-0.5)*0.5,0.3+i*0.6,-5.4+(rnd()-0.5)*0.4);vbox(w-0.3,0.5,0.1,'#f6f0e0',15,0.3+i*0.6,-5.4+d/2+0.02)}
      boxes.push({x0:11,x1:19,y0:0,y1:3.0,z0:-8.2,z1:-2.6,walk:true,kind:'slab'})}
    // ---- kockovaný obrúsok: rampa z kuchárok na policu ----
    slab(17.5,3,-8.2,17.5,6.4,-14.6,4,texM(checkCv('#e8506a','#ffffff'),2,3,{roughness:0.8}));
    // ---- polica pri stene (výška 6.4) s pohármi a korením ----
    const shelf=platform(-6,-18.4,44,5,6.4,{tex:(w,d)=>woodM(w,d,WOOD2),trim:false,legs:false,kind:'slab'});
    for(let x=-26;x<=14;x+=10){vbox(0.6,6.2,4.4,null,x,3.1,-19.6,null,woodM(1,6,WOOD2));boxes.push({x0:x-0.3,x1:x+0.3,y0:0,y1:6.2,z0:-21.8,z1:-17.4,walk:false,kind:'col'})}
    for(const [x,c,h] of [[-24,'#e05a3a',2.2],[-3,'#5ab04a',2.4],[14,'#a04ad8',1.6]]){cylBox(1.0,h,new THREE.MeshStandardMaterial({color:'#d8eef4',transparent:true,opacity:0.6,roughness:0.08}),x,-19.4,{y:6.4});cyl(1.05,0.5,null,x,6.4+h+0.2,-19.4,null,mat(c),20);cyl(0.85,h*0.6,null,x,6.4+h*0.3,-19.4,null,mat(c,{roughness:0.8}),16)}
    for(let i=0;i<5;i++)cyl(0.4,1.0,null,-27+i*0.9,6.9,-20.6,null,mat(['#c84a2a','#e8c040','#6a8a3a','#8a4a2a','#d8d0c0'][i]),12);
    // poschodia nad policou na skákanie: dve dosky (9.8) a navrchu malá doska (13.0), schodíky z krabičiek
    const board=(x,w,y)=>{const b=box(w,0.4,3.6,null,x,y-0.2,-19.8,{kind:'box',m:woodM(w,4,WOOD2)});for(const sx of [-1,1]){const br=vbox(0.3,1.6,1.4,null,x+sx*(w/2-0.8),y-1.2,-21.3,null,woodM(1,2,WOOD2));}vbox(w,0.14,0.14,'#ffb860',x,y+0.02,-18.0,null,neon('#ffb860',1.2));return b};
    board(-13,14,9.8);board(6,12,9.8);board(-3,5,13.0);
    // krabičky: čaj (na polici → doska vľavo), kakao (na doske → vrch), sušienky (vpravo → vrch)
    const tin=(x,y,h,c,lbl)=>{box(2,h,2,null,x,y+h/2,-19.4,{kind:'box',m:mat(c,{roughness:0.4})});vbox(1.6,h*0.45,0.05,'#fff6e0',x,y+h*0.5,-18.38,null,mat(lbl||'#fff6e0'))};
    tin(-21,6.4,1.7,'#3a8ad8');tin(-9.2,9.8,1.6,'#c84a6a');tin(2.4,9.8,1.6,'#e8a030');tin(12.4,6.4,1.7,'#5ab04a');
    // ---- toster vzadu vľavo (vysoký blok) ----
    box(7,4.6,4,null,-27,2.3,-9,{kind:'slab',m:mat('#d8dde8',{metalness:0.75,roughness:0.25})});for(const s of [-1,1]){vbox(2.6,0.12,0.6,'#222',-27+s*1.8,4.62,-9);vbox(2.2,1.6,0.25,'#d8a060',-27+s*1.8,5.2,-9,null,woodM(1,1,WOOD3))}vbox(0.5,1.4,0.6,'#222',-23.3,2.6,-9);
    // ---- chlieb ----
    {const lo=new THREE.Mesh(new THREE.CapsuleGeometry(1.4,4.2,8,16),mat('#c8783a',{roughness:0.7}));lo.rotation.z=Math.PI/2;lo.scale.set(1,1,1.15);lo.position.set(-25,1.3,-1);lo.castShadow=true;scene.add(lo);for(let i=0;i<4;i++){const c=vbox(0.15,0.1,2.6,'#e8b070',-26.6+i*1.1,2.72,-1);c.rotation.y=0.4}
      boxes.push({x0:-28,x1:-22,y0:0,y1:2.6,z0:-2.4,z1:0.4,walk:true,kind:'box'})}
    // ---- drez vpravo (voda spomaľuje) a kohútik ----
    box(11,1.4,9,null,26.5,0.7,-3,{kind:'box',m:steel});{const w=new THREE.Mesh(new THREE.PlaneGeometry(8.4,6.4),new THREE.MeshStandardMaterial({color:'#6ac8e8',emissive:'#2a8ab0',emissiveIntensity:0.4,roughness:0.05,transparent:true,opacity:0.85}));w.rotation.x=-Math.PI/2;w.position.set(26.5,1.43,-3);scene.add(w);
      for(let i=0;i<5;i++){const bb=new THREE.Mesh(new THREE.SphereGeometry(0.25+rnd()*0.3,10,8),new THREE.MeshStandardMaterial({color:'#ffffff',transparent:true,opacity:0.7,roughness:0.05}));bb.position.set(24+rnd()*5,1.6,-5+rnd()*4);scene.add(bb)}
      hazards.push({type:'tox',x0:22.3,x1:30.7,z0:-6.2,z1:0.2,y:1.4})}
    cylBox(0.5,6,steel,26.5,-7.6,{y:1.4,walk:false,kind:'col'});{const a=new THREE.Mesh(new THREE.TorusGeometry(1.6,0.4,10,20,Math.PI),steel);a.position.set(26.5,7.4,-6);a.rotation.y=Math.PI/2;scene.add(a);cyl(0.45,0.6,null,26.5,6.9,-4.4,null,steel,12)}
    // ---- taniere a prepravka s paradajkami vpravo vpredu ----
    for(let i=0;i<7;i++)cyl(2.4-(i%2)*0.1,0.3,null,27,0.17+i*0.32,13,null,mat('#f4f0f6',{roughness:0.2}),28);boxes.push({x0:25,x1:29,y0:0,y1:2.2,z0:11,z1:15,walk:true,kind:'box'});
    box(7,2.4,4.6,null,19,1.2,16,{kind:'box',m:woodM(7,2,WOOD)});for(let i=0;i<6;i++){const t=new THREE.Mesh(new THREE.SphereGeometry(0.95,16,12),tomato);t.scale.y=0.82;t.position.set(16.8+(i%3)*2.2,2.95,15+Math.floor(i/3)*2);scene.add(t);const l=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),leafM);l.scale.y=0.3;l.position.set(t.position.x,3.7,t.position.z);scene.add(l)}
    // ---- doska na krájanie s nožom a plátkami paradajky ----
    box(12,0.5,6,null,4,0.25,15.5,{kind:'box',m:woodM(12,6,WOOD3)});
    vbox(7,0.14,1.5,null,3,0.6,16.2,null,mat('#e4e8f0',{metalness:0.95,roughness:0.12})).rotation.y=0.15;vbox(3,0.55,0.9,null,7.9,0.72,15.5,null,mat('#2a1810',{roughness:0.5})).rotation.y=0.15;
    for(const [x,z] of [[-0.5,14],[0.6,16.6],[-0.2,18]]){cyl(1.0,0.3,null,x,0.65,z,null,tomato,20);const in2=new THREE.Mesh(new THREE.CircleGeometry(0.8,16),mat('#ff7a6a'));in2.rotation.x=-Math.PI/2;in2.position.set(x,0.81,z);scene.add(in2)}
    // ---- hrnčeky a mixér ako stĺpy ----
    cylBox(1.3,2.4,mat('#5ab0e0',{roughness:0.3}),-4,-12);{const h=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.2,8,16),mat('#5ab0e0'));h.position.set(-2.5,1.3,-12);h.rotation.y=Math.PI/2;scene.add(h)}
    cylBox(1.1,1.8,mat('#f08aa0',{roughness:0.3}),10,8);{const h=new THREE.Mesh(new THREE.TorusGeometry(0.6,0.18,8,16),mat('#f08aa0'));h.position.set(11.3,1,8);h.rotation.y=Math.PI/2;scene.add(h)}
    cylBox(1.5,1.2,mat('#40404a',{metalness:0.5}),22,6,{kind:'box'});cyl(1.4,4.2,null,22,3.3,6,null,new THREE.MeshStandardMaterial({color:'#c8e8f4',transparent:true,opacity:0.45,roughness:0.05}),20);boxes.push({x0:20.8,x1:23.2,y0:1.2,y1:5.4,z0:4.8,z1:7.2,walk:false,kind:'col'});
    // ---- krabica od vajec ----
    box(7,1.1,3.4,null,-12,0.55,16,{kind:'box',m:mat('#c8b090',{roughness:0.9})});for(let i=0;i<6;i++){const e=new THREE.Mesh(new THREE.SphereGeometry(0.6,12,10),cream);e.scale.y=1.25;e.position.set(-14.5+(i%3)*2.5,1.5,15.2+Math.floor(i/3)*1.6);scene.add(e)}
    // ---- otočný tanier s varechami (zhodí) ----
    {const x=4,z=4,len=4.2,g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
      cyl(2.0,0.4,null,0,0.2,0,g,woodM(2,2,WOOD2),24);cyl(0.5,1.4,null,0,0.9,0,g,mat('#e8506a'),16);
      const rot=new THREE.Group();rot.position.y=1.2;g.add(rot);
      for(const s of [-1,1]){const st=vbox(len,0.35,0.5,null,s*(0.6+len/2),0,0,rot,woodM(2,1,WOOD3));const sp=new THREE.Mesh(new THREE.SphereGeometry(0.75,12,8),woodM(1,1,WOOD3));sp.scale.set(1.3,0.35,1);sp.position.set(s*(0.9+len),0,0);rot.add(sp)}
      box(1.6,1.8,1.6,'#000',x,0.9,z,{hidden:true,walk:false,kind:'col'});rot.userData.dyn=true;hazards.push({type:'hammer',x,z,len:1.0+len,ang:0,spin:1.4,obj:rot})}
    // ---- rozliate maslo (šmýka) ----
    for(const [x,z,dx,dz] of [[-6,10,1,0],[14,2,-1,0]]){boostPad(x,z,dx,dz);const b=new THREE.Mesh(new THREE.CircleGeometry(2.2,20),mat('#ffe680',{roughness:0.1,transparent:true,opacity:0.55}));b.rotation.x=-Math.PI/2;b.scale.y=0.7;b.position.set(x,0.02,z);scene.add(b);vbox(1.6,0.8,1.0,'#fff0a0',x-dx*2.6,0.4,z-1.8,null,mat('#fff0a0',{roughness:0.4}))}
    // ---- hnilé fľaky (len dekor) a príbor na doske ----
    for(const [x,z,s] of [[-8,-1,1.6],[18,10,1.2],[-30,-16,1.4],[30,18,1.1]]){const p=new THREE.Mesh(new THREE.CircleGeometry(s,18),neon('#8fe02a',0.4));p.rotation.x=-Math.PI/2;p.scale.y=0.7;p.position.set(x,0.02,z);scene.add(p)}
    {const f=vbox(5,0.12,0.4,null,-2,0.06,19.5,null,steel);f.rotation.y=0.3;const s=new THREE.Mesh(new THREE.SphereGeometry(0.8,12,8),steel);s.scale.set(1,0.15,0.7);s.position.set(0.8,0.1,20.3);scene.add(s)}
    spawns=[[-8,6],[0,9],[8,11],[14,9],[-16,9],[2,0],[20,10],[-4,18]];
  }
  else if(mapId==='strecha'){
    B={x0:-34,x1:34,z0:-22,z1:22};
    theme={sky:['#0a0820','#2a1660','#7a2c8a'],fog:['#261a52',110,280],hemi:['#c3a8ff','#2b2140',0.95],sun:['#d6c8ff',2.0],exposure:1.1};
    Object.assign(T,{deck:'#6d6b7e',step:'#55536a',rail:'#ffb81c',trim:'#ffb81c',pillar:'#3a3550',strip:'#ff3fc8'});
    tiles('#3a3850','#45425c','#26243a',0.25);puddles(22,'#1a1830');
    const wallM=mat('#6b6880',{roughness:0.6});
    function bldg(x,z,w,d,h,rails=''){
      const b=box(w,h,d,'#6b6880',x,h/2,z,{kind:'box',m:wallM});
      vbox(w+0.3,0.35,d+0.3,'#55536a',x,h-0.17,z);
      for(const [a,bb,ww,dd] of [[0,-d/2-0.02,w*0.8,0.06],[0,d/2+0.02,w*0.8,0.06],[-w/2-0.02,0,0.06,d*0.8],[w/2+0.02,0,0.06,d*0.8]])nbox(ww,0.25,dd,rnd()<0.5?'#ff3fc8':'#6fd6ff',x+a,Math.min(h-1,2.2+rnd()*0.5),z+bb,null,2.4);
      if(h>4)for(let i=0;i<3;i++){const s=rnd()<0.5;nbox(s?0.06:1.4,1.8,s?1.4:0.06,'#ffd27a',x+(s?w/2+0.03:(rnd()-0.5)*w*0.7),1+rnd()*(h-3),z+(s?(rnd()-0.5)*d*0.7:d/2+0.03),null,0.9)}
      if(rails.includes('n'))rail(x-w/2,z-d/2+0.1,x+w/2,z-d/2+0.1,h);if(rails.includes('s'))rail(x-w/2,z+d/2-0.1,x+w/2,z+d/2-0.1,h);
      if(rails.includes('w'))rail(x-w/2+0.1,z-d/2,x-w/2+0.1,z+d/2,h);if(rails.includes('e'))rail(x+w/2-0.1,z-d/2,x+w/2-0.1,z+d/2,h);
      b.rails=rails;return b;
    }
    function ac(x,y,z,r=0){const w=r?1.8:2.6,d=r?2.6:1.8;box(w,1.5,d,'#a7a9b8',x,y+0.75,z,{kind:'box'});
      for(const o of [-0.6,0.6]){const f=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.05,16),mat('#2a2a33'));f.position.set(x+(r?0:o),y+1.53,z+(r?o:0));scene.add(f);
        const bl=vbox(0.9,0.04,0.12,'#111',x+(r?0:o),y+1.56,z+(r?o:0));bl.rotation.y=rnd()*3}}
    const A=bldg(-24,-12,16,12,6,'nw');
    const Bb=bldg(-4,-14,12,10,9,'n');
    const C=bldg(14,-12,12,12,6,'n');
    const D=bldg(28,-2,10,14,3,'e');
    const E=bldg(-26,10,14,10,3,'sw');
    const F=bldg(2,8,14,10,3,'s');
    const G=bldg(22,14,10,8,6,'se');
    ramp(-24,3,7,-24,6,-7);                 // E -> A
    ramp(-18,6,-14,-10,9,-14);                // A -> B
    ramp(2,9,-12,8,6,-12,3.1);                // B -> C
    ramp(14,0,2,14,6,-7);                   // zem -> C
    ramp(25,3,3,25,6,11);                     // D -> G
    ramp(-4,3,9,-19.5,3,9,2.6,{col:'#4d4b60'}); // F -> E lávka
    crate(-17,0.6,1.6,2.4,'concrete');crate(-17,-2,3.2,2.4,'concrete');
    crate(5,-2,1.4,2.4,'concrete');crate(5,0.6,2.8,2.2,'concrete');
    crate(-31,-3,1.5,2.2,'concrete');crate(20,-21,1.4,2.2,'concrete');crate(31,8,1.5,2.2,'concrete');
    for(const [x,y,z] of [[-22,6,-14],[12,6,-16],[-2,9,-11],[-30,3,8],[8,3,5]]){box(1.4,1.1,1.4,'#55536a',x,y+0.55,z,{kind:'box'});vbox(1.6,0.1,1.6,'#2a2733',x,y+1.12,z)}
    barrier(-4,-1.5,6,true,'#ff3fc8');barrier(20,-3,6,false,'#ff3fc8');
    ac(-8,0,-3,1);ac(16,0,3);ac(-30,0,-10,1);
    ac(-28,6,-15);ac(-20,6,-8,1);ac(16,6,-15);ac(10,6,-9,1);ac(26,6,16);ac(-28,3,12,1);ac(6,3,10);ac(30,3,-6,1);
    // vodná veža na budove B
    const wt=new THREE.Group();wt.position.set(-6,9,-16);scene.add(wt);
    for(const [a,b2] of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])vbox(0.2,3,0.2,'#2a2a33',a,1.5,b2,wt);
    cyl(2,3.2,'#8a8d99',0,4.6,0,wt,mat('#8a8d99',{metalness:0.6,roughness:0.35}),20);const roof=new THREE.Mesh(new THREE.ConeGeometry(2.2,1.2,20),mat('#6e717d',{metalness:0.6}));roof.position.y=6.8;wt.add(roof);
    box(3.6,3.2,3.6,'#000',-6,9+4.6,-16,{hidden:true,kind:'box'});
    // neónový nápis s korunou
    const crown=signTex((x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='#ff6ef0';x.lineWidth=12;x.lineJoin='round';x.beginPath();x.moveTo(40,170);x.lineTo(40,60);x.lineTo(95,120);x.lineTo(128,40);x.lineTo(161,120);x.lineTo(216,60);x.lineTo(216,170);x.closePath();x.stroke()},256,200);
    const fr=new THREE.Group();fr.position.set(-26,6,-18.5);scene.add(fr);for(const a of [-3.5,3.5])vbox(0.25,7,0.25,'#2a2733',a,3.5,0,fr);vbox(8,5,0.3,'#1b1726',0,5,0,fr);
    sign(crown,-26,11,-18.3,7,5.4,0,'#ff3fc8');point('#ff3fc8',-26,11,-15,300,30);
    const arr=signTex((x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='#ff6ef0';x.lineWidth=14;for(const o of [40,100,160]){x.beginPath();x.moveTo(o,30);x.lineTo(o+45,64);x.lineTo(o,98);x.stroke()}},256,128);
    sign(arr,7.95,3.6,-12,6,3,-Math.PI/2,'#ff3fc8');
    crane(31,-18,16,18,Math.PI,0,'#f2a900');
    container(-12,0,20,0,'#d8324a',8);container(-30,0,-21+1.3,0,'#2457c9',8);container(12,0,19,0,'#e8a21a',8);container(31.5,0,15,1,'#2457c9',8);
    // kužele
    for(const [x,z] of [[-14,16],[-13,17],[20,2],[-31,0]]){const k=new THREE.Mesh(new THREE.ConeGeometry(0.35,0.9,12),neon('#ff7a1a',0.4));k.position.set(x,0.45,z);scene.add(k)}
    city(['#ff3fc8','#6fd6ff','#ffd27a','#a03cff','#ff3fc8'],90);
    for(const [x,z] of [[-36,-24],[36,-24],[36,24],[-36,24]]){const lp=new THREE.Group();lp.position.set(x,0,z);scene.add(lp);vbox(0.25,9,0.25,'#222',0,4.5,0,lp);nbox(1.8,0.9,0.4,'#fff3d0',0,9.2,0,lp,1.1);point('#fff0c8',x*0.9,9,z*0.9,180,40)}
    point('#6fd6ff',10,8,6,250,40);point('#a03cff',-10,8,0,250,40);
    // nízky okraj strechy
    for(let x=B.x0;x<B.x1;x+=4){box(4,1.0,0.6,'#55536a',x+2,0.5,B.z0,{walk:false,kind:'fence'});box(4,1.0,0.6,'#55536a',x+2,0.5,B.z1,{walk:false,kind:'fence'})}
    for(let z=B.z0;z<B.z1;z+=4){box(0.6,1.0,4,'#55536a',B.x0,0.5,z+2,{walk:false,kind:'fence'});box(0.6,1.0,4,'#55536a',B.x1,0.5,z+2,{walk:false,kind:'fence'})}
    spawns=[[-8,18],[0,18],[8,17],[16,6],[-14,0],[-4,0],[20,-1],[-30,18]];
  }
  // =====================================================================
  else { // stavba
    B={x0:-66,x1:44,z0:-46,z1:22};
    theme={sky:['#0d0b22','#2a1d5c','#6a2f7a'],fog:['#2a1d4a',150,330],hemi:['#a9a4ff','#3a2c4a',0.9],sun:['#e4e2ff',2.2],exposure:1};
    tiles('#3a3d4a','#454856','#2a2c36',0.55);puddles(26);
    perimeter({});
    function building(ox,oz,nx,nz,floors,force){
      const bay=6,F=new Set(force.map(a=>a.join(',')));
      box(nx*bay,0.35,nz*bay,'#3e4352',ox+nx*bay/2,0.175,oz+nz*bay/2,{kind:'slab'});
      for(let f=1;f<=floors;f++)for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
        const forced=F.has([f,i,k].join(','));const r=rnd(),glass=rnd()<0.7;
        if(!forced){if(r>=0.3)continue;if(glass&&rnd()>=0.3)continue}
        platform(ox+i*bay+bay/2,oz+k*bay+bay/2,bay-0.1,bay-0.1,f*FH+0.35,{legs:false,th:0.35});
      }
      for(const i of [0,nx])for(const k of [0,nz]){box(0.5,floors*FH,0.5,'#3b4050',ox+i*bay,floors*FH/2,oz+k*bay,{walk:false,kind:'col'});nbox(0.08,floors*FH-1,0.52,'#36e0ff',ox+i*bay,floors*FH/2,oz+k*bay)}
    }
    function landing(x,y,z,w=3,d=3){w+=0.9;d+=0.9;box(w,0.25,d,T.deck,x,y-0.125,z,{kind:'land'});cyl(0.14,y,'#2a2e3c',x,y/2,z);nbox(w-0.3,0.06,0.1,'#36e0ff',x,y-0.28,z+d/2)}
    building(-34,-30,6,4,6,[[1,2,3],[1,3,3],[2,5,3],[3,5,1],[3,5,2],[4,5,0],[5,3,0],[6,0,0],[3,0,1],[2,2,3],[4,5,3],[4,5,2]]);
    ramp(-31,0,-3.4,-18.5,Y(1),-3.4);landing(-16.5,Y(1),-4.2,3,3.6);
    ramp(-14.5,Y(1),-3.4,-1.5,Y(2),-3.4);landing(0.8,Y(2),-3.8,4,3);
    ramp(4.4,Y(2),-6.5,4.4,Y(3),-19);landing(4.0,Y(3),-21,3.6,3);
    ramp(4.4,Y(3),-22.8,4.4,Y(4),-31);landing(3.6,Y(4),-32.8,4,3.6);
    ramp(1,Y(4),-32.6,-11,Y(5),-32.6);landing(-13,Y(5),-32.2,3,3.6);
    ramp(-15,Y(5),-32.6,-27.5,Y(6),-32.6);landing(-29.5,Y(6),-32.2,3,3.6);
    building(6,4,3,2,3,[[1,2,1],[2,2,0],[3,0,0],[3,1,0]]);
    ramp(7,0,18.4,19.5,Y(1),18.4);landing(21.5,Y(1),17.6,3,3.6);
    ramp(26.4,Y(1),15,26.4,Y(2),3.5);landing(25.8,Y(2),1.6,3.6,3);
    ramp(23,Y(2),1.6,11,Y(3),1.6);landing(9,Y(3),2.2,3,3.6);
    ramp(2,Y(4),-6,9,Y(3),4.6);
    ramp(-38.4,10.4,-24,-32.2,Y(3),-24);
    for(const [x,z,r,n] of [[-20,18.5,0,3],[-58,-40,0,1],[-22,-41,0,2],[-6,-41,0,1],[8,-41,0,3],[24,-41,0,1],[38,-34,1,2],[-52,10,1,2],[-36,10,0,1],[-48,18.5,0,1],
      [-44,-24,0,4],[-44,-21,0,3],[-44,-18,0,2],[-44,-15,0,1],[-58,-28,1,2],[-61,-12,1,3],[-52,-2,0,1],[-42,-5.6,0,2],[-56,-37,0,1],[22,-30,1,1]])
      for(let k=0;k<n;k++){const sh=(x===-44)?0:k*4.5;container(r?x:x+sh,k,r?z+sh:z,r,CC[(ci++)%5])}
    ramp(8,0,-33.6,8,7.8,-40);
    crane(36,-24,26,24,-Math.PI/2,12);crane(36,13,24,24,Math.PI/2,10);crane(10,-5,28,28,0,14);
    city(['#ff3fc8','#6fd6ff','#ffd60a','#a03cff'],150);
    for(const [c,x,z] of [['#ff3fc8',-50,-40],['#36e0ff',30,15],['#a03cff',-10,10],['#36e0ff',-40,0]])point(c,x,14,z,260,60);
    for(let i=0;i<8;i++)spawns.push([-14+i*5,12+(i%2)*3]);
  }
  // ---------- pohyblivé prvky mapy (v strieľačke nie sú) ----------
  if(!shooter&&NEW)moves.push(...({
    kuchyna:()=>[glide('doska',[-20,-13.2],[10,-13.2],4.4,{sp:3.6}),wheel(-7.5,8.5),wheel(17,10,{om:-0.3,off:0.5})],
    lab:()=>[glide('hover',[-8,3.3],[1.4,3.3],4.2,{w:4.6,d:3.6,h:0.8}),lift('hover',19.4,-10.5,0.9,8.6,{w:4,d:4,mw:4,md:4}),wheel(7.5,7.5),wheel(-15.5,9.5,{om:-0.3,off:0.5})],
    lava:()=>[glide('retaz',[-17,3.9],[17,3.9],4,{sp:3.8}),lift('vytah',15.6,-7.6,0.8,7.8,{w:3.4,d:3.4,mw:3.4,md:3.4}),wheel(-4.5,-5.5),wheel(4,12,{om:-0.3,off:0.5})],
    sklenik:()=>[glide('hojdacka',[-12,10.5],[17,10.5],4,{sp:3.4}),lift('lekno',17.3,-12.6,0.8,9.1,{w:3.4,d:3.4}),wheel(2,1.5),wheel(-7,15,{om:-0.3,off:0.5})],
    strecha:()=>[glide('gondola',[-13.2,-4],[9.8,-4],6.1,{d:3.2,h:0.7,sp:3.2}),lift('vytah',13.5,12,0.8,6.2),wheel(-11,4.5),wheel(2,15.5,{om:-0.3,off:0.5})],
    stavba:()=>[lift('vytah',3.6,10,0.8,13.1),wheel(-12,1),wheel(-28,-9.5,{om:-0.3,off:0.5})]}[mapId]||(()=>[]))());
  const rise=[];
  // ---------- doplnky podľa módu: kryty pre strieľačku, plošiny na skákanie pre lávu ----------
  if(NEW)dressMap();
  {const kit_=mapId==='kuchyna';
    const freeAt=(x,z,r)=>{if(x-r<B.x0+2||x+r>B.x1-2||z-r<B.z0+2||z+r>B.z1-2)return false;
      if(boxes.some(b=>b.y0<4&&x+r>b.x0-1.0&&x-r<b.x1+1.0&&z+r>b.z0-1.0&&z-r<b.z1+1.0))return false;
      for(const p of ramps)for(const [a,c] of [[0,0],[r,r],[-r,r],[r,-r],[-r,-r],[r+1.2,0],[-r-1.2,0],[0,r+1.2],[0,-r-1.2]])if(rampY(p,x+a,z+c)!==null)return false;
      if(ladders.some(l=>Math.hypot(l.bx-x,l.bz-z)<r+2.2))return false;
      for(const h of hazards){if(h.type==='tox'&&x+r>h.x0-1&&x-r<h.x1+1&&z+r>h.z0-1&&z-r<h.z1+1)return false;if((h.type==='boost'||h.type==='hammer')&&Math.hypot(h.x-x,h.z-z)<r+(h.len||h.r)+1.5)return false}
      if(spawns.some(([a,c])=>Math.hypot(a-x,c-z)<r+1.5))return false;
      if(!shooter&&moves.some(m=>{const [a,b,q]=m.sweep,vx=b[0]-a[0],vz=b[1]-a[1],l=vx*vx+vz*vz,k=l?Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/l)):0;return Math.hypot(x-a[0]-vx*k,z-a[1]-vz*k)<q+r+0.6}))return false;
      return true};
    // miesta, kde sa môže vysunúť kus zeme: voľná podlaha a nad ňou nič do výšky troch poschodí a postavičky
    if(mode==='nakaza'&&NEW)for(let x=B.x0+5;x<B.x1-4;x+=1.5)for(let z=B.z0+5;z<B.z1-4;z+=1.5)if(freeAt(x,z,1.9)&&!boxes.some(b=>b.y0<17&&x+3>b.x0&&x-3<b.x1&&z+3>b.z0&&z-3<b.z1)&&!cranes.some(c=>(c.turn||[]).some(b=>b.y0<17&&Math.hypot(x-c.x,z-c.z)<3.6+Math.hypot(Math.max(Math.abs(b.x0-c.x),Math.abs(b.x1-c.x)),Math.max(Math.abs(b.z0-c.z),Math.abs(b.z1-c.z))))))rise.push([x,z]);
    const spots=[];for(let x=B.x0+4;x<B.x1-3;x+=3.2)for(let z=B.z0+4;z<B.z1-3;z+=3.2)spots.push([x+(rnd()-0.5)*1.2,z+(rnd()-0.5)*1.2]);
    for(let i=spots.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]]}
    const wood=(w,h,d,x,y,z)=>{box(w,h,d,'#a8703c',x,y+h/2,z,{kind:'box'});if(NEW){root.add(prop(h<1.6?'bednaS':h>w?'bednaV':'bedna',w,h,d,x,y,z));return}const e='#6e4524';for(const o of [-1,1]){vbox(w+0.06,0.18,0.18,e,x,y+h/2+o*(h/2-0.09),z+d/2);vbox(w+0.06,0.18,0.18,e,x,y+h/2+o*(h/2-0.09),z-d/2);vbox(0.18,0.18,d+0.06,e,x+w/2,y+h/2+o*(h/2-0.09),z);vbox(0.18,0.18,d+0.06,e,x-w/2,y+h/2+o*(h/2-0.09),z)}
      for(const sz of [-1,1]){const k=vbox(0.16,Math.hypot(w,h)*0.9,0.06,e,x,y+h/2,z+sz*(d/2+0.03));k.rotation.z=Math.atan2(w,h)*(sz>0?1:-1)}};
    if(mode==='ffa'||mode==='tim'){
      // kryty: bedne, steny, kuchynské krabice; vysoké tak, aby sa za ne dalo schovať, a stále sa na ne dá vyskočiť
      const want=Math.min(26,Math.round((B.x1-B.x0)*(B.z1-B.z0)/130));let n=0,ci=0;const used=[];
      const CER=['#ffb020','#ff5a8a','#4ab0ff','#7ad04a'];
      for(const [x,z] of spots){if(n>=want)break;const type=n%4;if(used.some(([a,c])=>Math.hypot(a-x,c-z)<5.5))continue;
        if(type===0){if(!freeAt(x,z,1.6))continue;wood(2.6,2.5,2.6,x,0,z);if(rnd()<0.5){wood(1.6,1.4,1.6,x+0.2,2.5,z-0.2)}}
        else if(type===1){const ax=rnd()<0.5;if(!freeAt(x,z,ax?3.2:1.2)&&!freeAt(x,z,3.2))continue;const w=ax?5.6:1.2,d=ax?1.2:5.6;
          if(NEW){box(w,2.3,d,'#000',x,1.15,z,{kind:'box',hidden:true});root.add(prop(kit_?'spongia':'zabrana',5.6,2.3,1.2,x,0,z,ax?0:Math.PI/2))}
          else if(kit_){box(w,2.3,d,'#f4f0ea',x,1.15,z,{kind:'box'});vbox(w+0.08,0.2,d+0.08,'#ff6a5a',x,2.2,z);vbox(w+0.08,0.2,d+0.08,'#ff6a5a',x,0.4,z)}
          else{box(w,2.3,d,'#8a8698',x,1.15,z,{kind:'box'});for(let i=-2;i<=2;i++)vbox(ax?0.9:1.25,0.34,ax?1.25:0.9,i%2?'#ffc61a':'#1c1c22',x+(ax?i*1.1:0),2.05,z+(ax?0:i*1.1))}}
        else if(type===2){if(!freeAt(x,z,1.5))continue;
          if(NEW&&kit_){box(2.4,3.4,1.2,'#000',x,1.7,z,{kind:'box',hidden:true});root.add(prop('obilie'+(ci++%4),2.4,3.4,1.2,x,0,z))}
          else if(NEW){box(3,2.4,3,'#000',x,1.2,z,{hidden:true,kind:'box'});root.add(prop('sudy',3,2.4,3,x,0,z))}
          else if(kit_){const c=CER[ci++%4];box(2.4,3.4,1.2,c,x,1.7,z,{kind:'box'});vbox(1.6,1.4,0.04,'#fff6e0',x,2.0,z+0.62);vbox(0.9,0.9,0.05,'#e8402a',x,1.9,z+0.64)}
          else{for(const [a,c] of [[-0.75,-0.75],[0.75,-0.75],[-0.75,0.75],[0.75,0.75]]){cyl(0.7,2.4,'#3a6ad8',x+a,1.2,z+c);vbox(1.0,0.12,0.12,'#ffc61a',x+a,1.6,z+c+0.7)}box(3,2.4,3,'#000',x,1.2,z,{hidden:true,kind:'box'})}}
        else{if(!freeAt(x,z,2.2))continue;wood(2.2,2.0,2.2,x-1.2,0,z);wood(2.2,2.8,2.2,x+1.2,0,z+0.3)}
        used.push([x,z]);n++}
    }
    if(mode==='lava'){
      // výbava lávy (stĺpy, stupienky, plte…) dostane miesto prvá, nízke kamene na skákanie idú okolo nej
      kit=lavaKit({boxes,ramps,hazards,B,rnd,rampY,wheels:moves.filter(m=>m.wheel),busy:moves.map(m=>m.sweep)});
      const stoneC=kit_?['#ffd27a','#ff9a7a','#9ad0ff']:['#8a8698','#a08a7a','#7a8aa0'];let n=0;
      const used=[...kit.pil,...kit.ped,...kit.pop].map(q=>[q[0],q[1]]);for(const r of kit.raft)for(let q=-r.L;q<=r.L;q+=3)used.push([r.x+r.dx*q,r.z+r.dz*q]);
      for(const [x,z] of spots){if(n>=6)break;if(!freeAt(x,z,1.6)||used.some(([a,c])=>Math.hypot(a-x,c-z)<4.6))continue;const h=n%2?1.3:2.1;
        if(NEW)root.add(prop(h<1.6?'kamen':'kamenV',2.6,h,2.6,x,0,z));box(2.6,h,2.6,stoneC[n%3],x,h/2,z,{kind:'box',m:mat(stoneC[n%3],{roughness:0.5})});vbox(2.7,0.14,2.7,'#ffffff',x,h-0.05,z,null,mat('#fff4e0',{emissive:'#ffb040',emissiveIntensity:0.25}));used.push([x,z]);n++}
      // zamknuté prekážky: od začiatku stoja, ale vyskočiť sa na ne dá až vo fáze 2 (lock 1) alebo 3 (lock 2)
      let m=0;for(const [x,z] of spots){if(m>=10)break;if(!freeAt(x,z,1.6)||used.some(([a,c])=>Math.hypot(a-x,c-z)<4.6))continue;const lk=m%3===2?2:1,h=lk===2?3.4:m%2?1.7:2.5;
        const b=box(2.6,h,2.6,'#5a4a6a',x,h/2,z,{kind:'box',m:mat(lk===2?'#6a3a5a':'#5a3a3a',{roughness:0.5})});b.lock=lk;if(NEW){b.on=prop('zamok'+lk,2.6,h,2.6,x,0,z);b.off=prop('volny'+lk,2.6,h,2.6,x,0,z);b.off.visible=false;root.add(b.on,b.off)}
        vbox(2.7,0.14,2.7,'#ffffff',x,h-0.05,z,null,mat('#ffe0e0',{emissive:lk===2?'#ff3aa0':'#ff3a3a',emissiveIntensity:0.5}));used.push([x,z]);m++}
    }
  }
  // podklad mimo poľa
  if(!NEW){const og=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),mat(mapId==='sklenik'?'#1c2a22':mapId==='kuchyna'?'#3a2a4a':'#121019'));og.rotation.x=-Math.PI/2;og.position.y=mapId==='kuchyna'?-13.1:-0.06;scene.add(og)}

  // ---------- rebríky na plochy, kam sa nedá dostať + navigácia ----------
  let nav=buildNav(boxes,ramps,ladders,B);
  for(let pass=0;pass<6;pass++){
    const reach=new Set(),q=[];nav.forEach((n,i)=>{if(n.tag==='ground'){reach.add(i);q.push(i)}});
    while(q.length){const i=q.pop();for(const [j] of nav[i].e)if(!reach.has(j)){reach.add(j);q.push(j)}}
    const okBox=new Set(),all=new Set();nav.forEach((n,i)=>{if(!n.box)return;all.add(n.box);if(reach.has(i))okBox.add(n.box)});
    const nearAccess=b=>ladders.some(l=>Math.abs(l.top-0.05-b.y1)<0.1&&l.bx>b.x0-1&&l.bx<b.x1+1&&l.bz>b.z0-1&&l.bz<b.z1+1)||ramps.some(r=>[[r.ax,r.ay,r.az],[r.bx,r.by,r.bz]].some(([x,y,z])=>Math.abs(y-b.y1)<0.3&&x>b.x0-3&&x<b.x1+3&&z>b.z0-3&&z<b.z1+3))||boxes.some(o=>o!==b&&o.kind==='land'&&Math.abs(o.y1-b.y1)<0.3&&o.x0<b.x1+2.5&&o.x1>b.x0-2.5&&o.z0<b.z1+2.5&&o.z1>b.z0-2.5);
    const todo=[...all].filter(b=>(!okBox.has(b)||(b.kind==='slab'&&b.y1>3.5&&!nearAccess(b)))&&['slab','cont','land','box'].includes(b.kind)).sort((a,b)=>a.y1-b.y1);
    let added=0;
    for(const b of todo){
      const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;const rs=b.rails||'';
      const sides=[['x0',b.x0+0.3,cz,'w'],['x1',b.x1-0.3,cz,'e'],['z0',cx,b.z0+0.3,'n'],['z1',cx,b.z1-0.3,'s']].filter(s=>!rs.includes(s[3])).sort((a,c)=>{const sc=s=>(s[0]==='z1'?0:s[0]==='z0'?40:12)+Math.hypot(s[1],s[2]-6)*0.3;return sc(a)-sc(c)});
      for(const [side,px,pz] of sides){
        if(px<B.x0+1.5||px>B.x1-1.5||pz<B.z0+1.5||pz>B.z1-1.5)continue;
        const bot=groundAt({boxes,ramps:[]},px,pz,b.y0-0.05,0.1);
        if(b.y1-bot<2.5)continue;
        if(boxes.some(o=>!o.walk&&px>o.x0-0.7&&px<o.x1+0.7&&pz>o.z0-0.7&&pz<o.z1+0.7&&o.y1>bot+0.1&&o.y0<b.y1+1.2))continue;
        if(bot>0.01){const under=[...okBox].some(o=>Math.abs(o.y1-bot)<0.02&&px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1);if(!under)continue}
        addLadder(b,side,bot);added++;break;
      }
    }
    if(!added)break;
    nav=buildNav(boxes,ramps,ladders,B);
  }
  {const reach=new Set(),q=[];nav.forEach((n,i)=>{if(n.tag==='ground'){reach.add(i);q.push(i)}});while(q.length){const i=q.pop();for(const [j] of nav[i].e)if(!reach.has(j)){reach.add(j);q.push(j)}}nav.forEach((n,i)=>n.reach=reach.has(i))}
  // pohyblivé diely sa pridajú až po rebríkoch a navigácii; boti obchádzajú miesta, kde diel stojí na zemi
  const movers=[];
  if(!shooter&&NEW){
    const wall=moves.filter(m=>m.floor).map(m=>({x0:m.sweep[0][0]-m.sweep[2],x1:m.sweep[1][0]+m.sweep[2],y0:-1,y1:4,z0:m.z-m.sweep[2],z1:m.z+m.sweep[2],walk:false,kind:'col'}));
    if(wall.length){const rs=new Map(nav.map(n=>[n.x.toFixed(2)+','+n.y.toFixed(2)+','+n.z.toFixed(2),n.reach]));nav=buildNav([...boxes,...wall],ramps,ladders,B);for(const n of nav)n.reach=rs.get(n.x.toFixed(2)+','+n.y.toFixed(2)+','+n.z.toFixed(2))??true}
    cranes.forEach((c,i)=>{if(!c.g)return;const parts=c.turn.map(b=>({lx:(b.x0+b.x1)/2-c.x,lz:(b.z0+b.z1)/2-c.z,hw:(b.x1-b.x0)/2,hd:(b.z1-b.z0)/2,y0:b.y0,y1:b.y1,b}));
      const m=mover({part:'žeriav',x:c.x,z:c.z,y:0,parts,g:c.g,path:slew([0.5,-0.5,0.55][i]*(mapId==='strecha'?0.7:1),i*7+2)});m.crane=true;movers.push(m)});
    for(const o of [...moves.flatMap(m=>m.wheel?wheelMovers(Object.assign(m,{lava:mode==='lava'})):[m]),...(kit?kitMovers(kit,boxes):[]),...(rise.length?[{part:'zem',k:'rise',x:rise[0][0],z:rise[0][1],y:-3,ty:-3,parts:[{lx:0,lz:0,hw:2.5,hd:2.5,y0:-12.6,y1:0}]}]:[])]){const m=mover(o);m.g=o.part==='box'?new THREE.Group().add(Object.assign(prop('volny2',2.6,3.4,2.6,0,-3.4,0,0,false))):model(o.part,o.mw,o.md);m.g.userData.dyn=true;m.g.position.set(m.x,m.y,m.z);m.g.visible=m.y>-1.5;root.add(m.g);movers.push(m);boxes.push(...m.bs)}
  }
  if(!NEW)mergeStatic(scene);
  return {boxes,ramps,ladders,cranes,hazards,movers,kit:movers.filter(m=>m.k),rise,wheels:shooter?[]:moves.filter(m=>m.wheel),cap:kit?kit.cap:0,nav,spawns:spawns.map(([x,z])=>({x,z})),B,theme,map:mapId,mode,baked:NEW};
}

// výška povrchu pod bodom (x,z), ktorý nie je vyššie než maxY
export function groundAt(L,x,z,maxY,r=0.3){
  let g=0;
  for(const b of L.boxes){if(!b.walk)continue;if(b.y1>maxY)continue;if(x+r<b.x0||x-r>b.x1||z+r<b.z0||z-r>b.z1||(b.o&&!over(b,x,z,r)))continue;if(b.y1>g)g=b.y1}
  for(const p of L.ramps){const h=rampY(p,x,z);if(h!==null&&h<=maxY+0.05&&h>g)g=h}
  return g;
}
export function rampY(p,x,z){
  const rx=x-p.ax,rz=z-p.az,t=(rx*p.dx+rz*p.dz)/p.hl,lat=-rx*p.dz+rz*p.dx;
  if(t<-0.02||t>1.02||Math.abs(lat)>p.w/2+0.1)return null;
  return p.ay+(p.by-p.ay)*Math.max(0,Math.min(1,t));
}

function buildNav(boxes,ramps,ladders,B){
  const nodes=[];
  const blockedAt=(x,y,z,railOnly)=>{for(const b of boxes){if(railOnly&&b.kind!=='rail')continue;if(x>b.x0-0.3&&x<b.x1+0.3&&z>b.z0-0.3&&z<b.z1+0.3&&y>b.y0&&y<b.y1)return true}return false};
  const coveredAbove=(x,z,y)=>boxes.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y0>y-0.01&&b.y0<y+3.2);
  const add=(x,y,z,tag)=>{nodes.push({x,y,z,tag,e:[]});return nodes.length-1};
  for(const b of boxes){
    if(!b.walk||b.kind==='fence')continue;
    const w=b.x1-b.x0,d=b.z1-b.z0;if(w<0.9||d<0.9)continue;
    const nx=w<4?1:Math.ceil((w-1.4)/4.5)+1,nz=d<4?1:Math.ceil((d-1.4)/4.5)+1;
    for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
      const x=nx===1?(b.x0+b.x1)/2:b.x0+0.7+(w-1.4)*i/(nx-1),z=nz===1?(b.z0+b.z1)/2:b.z0+0.7+(d-1.4)*k/(nz-1);
      if(coveredAbove(x,z,b.y1))continue;nodes[add(x,b.y1,z,b.kind)].box=b;
    }
  }
  for(let x=B.x0+2;x<=B.x1-2;x+=4.5)for(let z=B.z0+2;z<=B.z1-2;z+=4.5){if(boxes.some(b=>x>b.x0-0.8&&x<b.x1+0.8&&z>b.z0-0.8&&z<b.z1+0.8&&b.y0<3))continue;add(x,0,z,'ground')}
  const special=[];
  for(const p of ramps){
    const a=add(p.ax+p.dx*0.9,p.ay+(p.by-p.ay)*0.9/p.hl,p.az+p.dz*0.9,'ramp'),m=add((p.ax+p.bx)/2,(p.ay+p.by)/2,(p.az+p.bz)/2,'ramp'),b=add(p.bx-p.dx*0.9,p.by-(p.by-p.ay)*0.9/p.hl,p.bz-p.dz*0.9,'ramp');
    special.push([a,m],[m,b]);
  }
  for(const l of ladders){
    const cx=(l.x0+l.x1)/2,cz=(l.z0+l.z1)/2,ox=cx-l.bx,oz=cz-l.bz;
    const a=add(cx+ox*0.2,l.bot||0,cz+oz*0.2,'ladder'),b=add(l.bx,l.top,l.bz,'ladtop');nodes[a].lad=l;special.push([a,b]);
  }
  const cell=7,grid=new Map(),key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
  nodes.forEach((n,i)=>{const k=key(n.x,n.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i)});
  const link=(a,b,c)=>{if(!nodes[a].e.some(e=>e[0]===b))nodes[a].e.push([b,c])};
  nodes.forEach(n=>{n.bad=n.tag!=='ladder'&&n.tag!=='ladtop'&&blockedAt(n.x,n.y+1.6,n.z)});
  nodes.forEach((n,i)=>{
    if(n.bad)return;const gx=Math.floor(n.x/cell),gz=Math.floor(n.z/cell);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const j of grid.get((gx+dx)+','+(gz+dz))||[]){
      if(j===i)continue;const m=nodes[j];if(m.bad)continue;const h=Math.hypot(m.x-n.x,m.z-n.z),dy=m.y-n.y;
      if(h>6.2||h<0.2)continue;if(dy>2.8||dy<-13)continue;
      let ok=true;
      for(let s=1;s<8;s++){const t=s/8,px=n.x+(m.x-n.x)*t,pz=n.z+(m.z-n.z)*t,base=n.y+dy*t;
        if(blockedAt(px,base+(dy>0?0.6:0)+1.6,pz)||blockedAt(px,base+0.45,pz,true)||blockedAt(px,base+0.95,pz,true)){ok=false;break}}
      if(!ok)continue;
      link(i,j,h+Math.max(0,dy)*1.5+(dy<-0.5?1:0));
    }
  });
  for(const [a,b] of special){const d=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y,nodes[a].z-nodes[b].z);link(a,b,d);link(b,a,d)}
  const map=new Map(),out=[];nodes.forEach((n,i)=>{if(!n.bad&&n.e.length){map.set(i,out.length);out.push(n)}});
  for(const n of out)n.e=n.e.filter(([j])=>map.has(j)).map(([j,c])=>[map.get(j),c]);
  return out;
}

// zlúčenie malých statických dielov (zábradlia, priečky, nohy…) podľa materiálu = oveľa menej kreslení za snímku.
// Veľké diely ostávajú samostatné, aby sa mohli spriehľadniť, keď zakrývajú panáka.
const _bb=new THREE.Box3();
function mergeStatic(root){
  root.updateMatrixWorld(true);
  const groups=new Map(),victims=[];
  root.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return;
    for(let a=o;a;a=a.parent)if(a.userData&&a.userData.dyn)return;
    const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
    const sc=o.matrixWorld.getMaxScaleOnAxis(),r=g.boundingSphere.radius*sc;
    if(!g.boundingBox)g.computeBoundingBox();_bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    const big=r>2.4&&!o.material.transparent&&_bb.max.y>2&&_bb.max.y-_bb.min.y<30&&Math.min(_bb.max.x-_bb.min.x,_bb.max.z-_bb.min.z)>1.5;if(big)return;
    const key=o.material.uuid+'|'+(g.index?'i':'n')+'|'+Object.keys(g.attributes).sort().join(',')+'|'+o.castShadow;
    if(!groups.has(key))groups.set(key,{m:o.material,cast:o.castShadow,list:[]});
    groups.get(key).list.push(o);victims.push(o);
  });
  for(const {m,cast,list} of groups.values()){
    if(list.length<2)continue;
    const geos=list.map(o=>{const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);for(const k of Object.keys(g.morphAttributes||{}))delete g.morphAttributes[k];return g});
    const mg=mergeGeometries(geos,false);if(!mg)continue;
    const mm=new THREE.Mesh(mg,m);mm.castShadow=cast;mm.receiveShadow=true;mm.userData.merged=true;root.add(mm);
    for(const o of list)o.parent.remove(o);
    for(const g of geos)g.dispose();
  }
}
