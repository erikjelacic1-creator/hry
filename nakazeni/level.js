// Mapa "Stavenisko": vizuál aj kolízie. Všetko sú osovo zarovnané kvádre + rampy.
import * as THREE from './vendor/three.module.min.js';

export const FH=4.2;
export const Y=f=>f*FH+0.35;
export const BOUNDS={x0:-66,x1:44,z0:-46,z1:22};

export function buildLevel(scene){
  let seed=42; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const boxes=[], ramps=[], ladders=[];
  const M={};
  const mat=(c,o={})=>M[c+JSON.stringify(o)]||=new THREE.MeshStandardMaterial({color:c,roughness:0.85,...o});
  const geoBox=new THREE.BoxGeometry(1,1,1);
  function vbox(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(geoBox,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(parent||scene).add(m);return m}
  // kváder s kolíziou (stred x,y,z)
  function box(w,h,d,c,x,y,z,o={}){
    if(!o.hidden)vbox(w,h,d,c,x,y,z);
    if(!o.noCol)boxes.push({x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2,z0:z-d/2,z1:z+d/2,walk:o.walk!==false,kind:o.kind||'box'});
  }
  function cyl(r,h,c,x,y,z,parent){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),mat(c));m.position.set(x,y,z);m.castShadow=true;(parent||scene).add(m);return m}

  const CONC='#3b4050',SLAB='#6c7384',PLANK='#5d6474',YEL='#f5b700',RED='#d8324a',RAIL='#ffc61a';
  const neon=(c,i=1.6)=>M['n'+c+i]||=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:0.4});
  function nbox(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(geoBox,neon(c));m.scale.set(w,h,d);m.position.set(x,y,z);(parent||scene).add(m);return m}
  const {x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}=BOUNDS;

  // zem
  const tc=document.createElement('canvas');tc.width=tc.height=256;const tx=tc.getContext('2d');tx.fillStyle='#3a3d4a';tx.fillRect(0,0,256,256);
  for(let i=0;i<4;i++)for(let k=0;k<4;k++){const v=50+Math.floor(rnd()*14);tx.fillStyle='rgb('+v+','+(v+2)+','+(v+12)+')';tx.fillRect(i*64+2,k*64+2,60,60)}
  const tt=new THREE.CanvasTexture(tc);tt.wrapS=tt.wrapT=THREE.RepeatWrapping;tt.repeat.set(220/8,220/8);tt.colorSpace=THREE.SRGBColorSpace;tt.anisotropy=4;
  const g=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({map:tt,roughness:0.55,metalness:0.15}));g.rotation.x=-Math.PI/2;g.position.set(-11,0,-12);g.receiveShadow=true;scene.add(g);
  const og=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),mat('#15131f'));og.rotation.x=-Math.PI/2;og.position.y=-0.05;scene.add(og);
  for(let i=0;i<26;i++){const p=new THREE.Mesh(new THREE.CircleGeometry(1.2+rnd()*3,18),new THREE.MeshStandardMaterial({color:'#1d1f2a',roughness:0.05,metalness:0.4}));p.scale.y=0.6+rnd()*0.6;p.rotation.x=-Math.PI/2;p.position.set(PX0+rnd()*(PX1-PX0),0.02,PZ0+rnd()*(PZ1-PZ0));p.receiveShadow=true;scene.add(p)}
  // mesto v pozadí
  for(let i=0;i<70;i++){const a=rnd()*Math.PI*2,r=150+rnd()*120,w=12+rnd()*20,h=25+rnd()*90;const x=-11+Math.cos(a)*r,z=-12+Math.sin(a)*r;
    vbox(w,h,w,rnd()<0.5?'#1c1a2e':'#231f38',x,h/2,z);for(let k=0;k<5;k++)nbox(1.4,1,0.2,['#ff3fc8','#6fd6ff','#ffd60a','#a03cff'][Math.floor(rnd()*4)],x+(rnd()-0.5)*w*0.7,4+rnd()*(h-6),z+(Math.sin(a)>0?-1:1)*w/2)}
  // plot
  const fence=(x,z,alongX)=>{box(alongX?4:0.2,2.2,alongX?0.2:4,'#2a2e3c',x,1.1,z,{walk:false,kind:'fence'});
    vbox(alongX?4:0.26,0.22,alongX?0.26:4,(Math.round((x+z)/4)%2)?'#ffc61a':'#16161c',x,2.25,z);
    nbox(alongX?3.2:0.24,0.12,alongX?0.24:3.2,'#36e0ff',x,0.7,z);
    vbox(0.3,2.7,0.3,'#1c1f29',x+(alongX?2:0),1.35,z+(alongX?0:2));nbox(0.26,0.26,0.26,'#ff2a3a',x+(alongX?2:0),2.8,z+(alongX?0:2))};
  for(let x=PX0;x<PX1;x+=4){fence(x+2,PZ0,true);fence(x+2,PZ1,true)}
  for(let z=PZ0;z<PZ1;z+=4){fence(PX0,z+2,false);fence(PX1,z+2,false)}

  // budovy: pár betónových plošín na poschodie, stĺpy len v rohoch
  function building(ox,oz,nx,nz,floors,force){
    const bay=6,F=new Set(force.map(a=>a.join(',')));
    box(nx*bay,0.35,nz*bay,'#3e4352',ox+nx*bay/2,0.175,oz+nz*bay/2,{kind:'slab'});
    for(let f=1;f<=floors;f++)for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
      const forced=F.has([f,i,k].join(','));const r=rnd(),glass=rnd()<0.7;
      if(!forced){if(r>=0.3)continue;if(glass&&rnd()>=0.3)continue}
      const sx=ox+i*bay+bay/2,sz=oz+k*bay+bay/2,sy=f*FH;box(bay-0.1,0.35,bay-0.1,SLAB,sx,sy+0.175,sz,{kind:'slab'});
      for(const [a,b2,w,d] of [[0,-(bay-0.1)/2,bay-0.1,0.12],[0,(bay-0.1)/2,bay-0.1,0.12],[-(bay-0.1)/2,0,0.12,bay-0.1],[(bay-0.1)/2,0,0.12,bay-0.1]])vbox(w,0.08,d,'#ffc61a',sx+a,sy+0.39,sz+b2);
      nbox(bay-0.6,0.06,0.1,'#36e0ff',sx,sy-0.03,sz+(bay-0.1)/2);
    }
    for(const i of [0,nx])for(const k of [0,nz]){box(0.5,floors*FH,0.5,CONC,ox+i*bay,floors*FH/2,oz+k*bay,{walk:false,kind:'col'});nbox(0.08,floors*FH-1,0.52,'#36e0ff',ox+i*bay,floors*FH/2,oz+k*bay)}
  }
  // drevená rampa s zábradlím; y1,y2 = výška povrchu na koncoch
  function ramp(x1,y1,z1,x2,y2,z2,w=3.1){
    const len=Math.hypot(x2-x1,y2-y1,z2-z1),hl=Math.hypot(x2-x1,z2-z1);
    const m=vbox(w,0.25,len,PLANK,(x1+x2)/2,(y1+y2)/2-0.12,(z1+z2)/2);m.lookAt(x2,y2-0.12,z2);
    const grp=new THREE.Group();grp.position.copy(m.position);grp.quaternion.copy(m.quaternion);scene.add(grp);
    for(const s of [-1,1]){vbox(0.1,0.1,len,RAIL,s*w/2,1.0,0,grp);for(let t=-len/2;t<=len/2;t+=2)vbox(0.1,1.0,0.1,RAIL,s*w/2,0.5,t,grp)}
    if(Math.abs(y2-y1)>0.5)for(let t=-len/2+0.3;t<len/2;t+=0.55)vbox(w-0.1,0.05,0.07,'#555b69',0,0.03,t,grp);
    ramps.push({ax:x1,ay:y1,az:z1,bx:x2,by:y2,bz:z2,w,dx:(x2-x1)/hl,dz:(z2-z1)/hl,hl});
  }
  function landing(x,y,z,w=3,d=3){w+=0.9;d+=0.9;box(w,0.25,d,PLANK,x,y-0.125,z,{kind:'land'});cyl(0.14,y,'#2a2e3c',x,y/2,z);nbox(w-0.3,0.06,0.1,'#36e0ff',x,y-0.28,z+d/2)}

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
  ramp(2,Y(4),-6,9,Y(3),4.6,3.1);
  ramp(-38.4,10.4,-24,-32.2,Y(3),-24,3.1);

  // kontajnery (len 0° alebo 90°)
  const CC=['#2457c9','#d8324a','#7b3fd1','#1e8fbf','#e8a21a'];
  function container(x,lvl,z,rot,c){
    const along=rot?'z':'x',w=along==='x'?12:2.45,d=along==='x'?2.45:12,y=lvl*2.6+1.3;
    box(w,2.6,d,c,x,y,z,{kind:'cont'});
    const dark=new THREE.Color(c).multiplyScalar(0.8).getStyle();
    for(let i=-5;i<=5;i++){if(along==='x')vbox(0.12,2.3,2.5,dark,x+i*1.05,y,z);else vbox(2.5,2.3,0.12,dark,x,y,z+i*1.05)}
  }
  let ci=0;
  for(const [x,z,r,n] of [[-20,18.5,0,3],[-58,-40,0,1],[-22,-41,0,2],[-6,-41,0,1],[8,-41,0,3],[24,-41,0,1],[38,-34,1,2],[-52,10,1,2],[-36,10,0,1],[-48,18.5,0,1],
    [-44,-24,0,4],[-44,-21,0,3],[-44,-18,0,2],[-44,-15,0,1],[-58,-28,1,2],[-61,-12,1,3],[-52,-2,0,1],[-42,-5.6,0,2],[-56,-37,0,1],[22,-30,1,1]])
    for(let k=0;k<n;k++){const sh=(x===-44)?0:k*4.5;container(r?x:x+sh,k,r?z+sh:z,r,CC[(ci++)%5])}
  ramp(8,0,-33.6,8,7.8,-40,3.1);

  // žeriavy: rebrík, plošinka hore a lávka po celom ramene
  const cranes=[];
  function crane(x,z,h,arm,rot,drop){
    const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=rot;scene.add(G);
    const c=Math.round(Math.cos(rot)),s=Math.round(Math.sin(rot));
    const W=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
    function lbox(w,hh,d,col,lx,ly,lz,o={}){ // lokálny kváder -> vizuál v skupine + svetová kolízia
      if(!o.hidden)vbox(w,hh,d,col,lx,ly,lz,G);
      if(o.noCol)return;
      const p=[W(lx-w/2,lz-d/2),W(lx+w/2,lz+d/2)];
      boxes.push({x0:Math.min(p[0][0],p[1][0]),x1:Math.max(p[0][0],p[1][0]),y0:ly-hh/2,y1:ly+hh/2,z0:Math.min(p[0][1],p[1][1]),z1:Math.max(p[0][1],p[1][1]),walk:o.walk!==false,kind:o.kind||'crane'});
    }
    for(let y=0;y<h;y+=3){for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])vbox(0.18,3,0.18,YEL,a*0.9,y+1.5,b*0.9,G);
      const d1=vbox(0.1,0.1,2.6,YEL,0.9,y+1.5,0,G);d1.rotation.x=0.86;const d2=vbox(0.1,0.1,2.6,YEL,-0.9,y+1.5,0,G);d2.rotation.x=-0.86}
    lbox(2,h,2,YEL,0,h/2,0,{hidden:true,walk:false,kind:'mast'});
    lbox(2.4,2.2,2.4,YEL,0,h+1.1,0);vbox(1.6,1.4,1.6,'#2f3b47',1.4,h+0.7,-1.2,G);
    lbox(arm,1.2,1.4,YEL,arm/2-6,h+2.8,0,{walk:false});
    lbox(8,1.6,2.2,'#7d7d7d',-9,h+2.6,0);
    lbox(arm,0.15,3.0,PLANK,arm/2-6,h+3.475,0,{kind:'walk'});
    vbox(arm,0.07,0.07,'#e8532b',arm/2-6,h+4.6,-0.9,G);
    lbox(0.3,5,0.3,YEL,0,h+6,0,{walk:false});
    // rebrík na lokálnej strane +z
    for(let y=0.6;y<h+3.4;y+=0.6)vbox(0.9,0.08,0.08,'#e8532b',0,y,1.6,G);
    for(const sx of [-0.45,0.45])vbox(0.08,h+3.5,0.08,'#e8532b',sx,(h+3.5)/2,1.6,G);
    for(let y=1.5;y<h;y+=3)vbox(0.08,0.08,0.75,'#e8532b',0,y,1.25,G);
    lbox(1.6,0.15,1.9,PLANK,0,h+3.475,1.85,{kind:'walk'});
    // zavesený náklad = ďalšia plošina
    const dr=drop,lx=arm*0.6,ly=h+2.2-dr;
    for(const sx of [-4,4])vbox(0.06,dr-1.3,0.06,'#222',lx+sx*0.5,ly+1.3+(dr-1.3)/2,0,G);
    const lc=CC[(ci++)%5],ld=new THREE.Color(lc).multiplyScalar(0.8).getStyle();
    lbox(12,2.6,2.6,lc,lx,ly,0,{kind:'load'});
    for(let i=-5;i<=5;i++)vbox(0.12,2.3,2.65,ld,lx+i*1.05,ly,0,G);
    const lp=W(0,2.1);
    const q0=W(-0.6,1.7),q1=W(0.6,2.6);ladders.push({x0:Math.min(q0[0],q1[0]),x1:Math.max(q0[0],q1[0]),z0:Math.min(q0[1],q1[1]),z1:Math.max(q0[1],q1[1]),top:h+3.55,bx:lp[0],bz:lp[1]});
    const tip=W(arm-6.6,0);cranes.push({x,z,h,top:h+3.55,tip,root:W(-1.2,0)});
  }
  crane(36,-24,26,24,-Math.PI/2,12);
  crane(36,13,24,24,Math.PI/2,10);
  crane(10,-5,28,28,0,14);

  // ---------- body na navigáciu botov a rozmiestnenie predmetov ----------
  // rebríky na plochy, kam sa nedá dostať
  function addLadder(b,side,bot){
    const top=b.y1;let x0,x1,z0,z1,bx,bz,rx,rz,along;
    const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
    if(side==='x0'){x0=b.x0-0.25;x1=b.x0+0.6;z0=cz-0.6;z1=cz+0.6;bx=b.x0+1.0;bz=cz;rx=b.x0-0.15;rz=cz;along='z'}
    if(side==='x1'){x0=b.x1-0.6;x1=b.x1+0.25;z0=cz-0.6;z1=cz+0.6;bx=b.x1-1.0;bz=cz;rx=b.x1+0.15;rz=cz;along='z'}
    if(side==='z0'){z0=b.z0-0.25;z1=b.z0+0.6;x0=cx-0.6;x1=cx+0.6;bz=b.z0+1.0;bx=cx;rz=b.z0-0.15;rx=cx;along='x'}
    if(side==='z1'){z0=b.z1-0.6;z1=b.z1+0.25;x0=cx-0.6;x1=cx+0.6;bz=b.z1-1.0;bx=cx;rz=b.z1+0.15;rx=cx;along='x'}
    const hgt=top-bot;
    for(const o of [-0.45,0.45])vbox(along==='x'?0.08:0.08,hgt+0.9,0.08,'#e8532b',rx+(along==='x'?o:0),bot+(hgt+0.9)/2,rz+(along==='z'?o:0));
    for(let y=bot+0.5;y<top+0.8;y+=0.6)vbox(along==='x'?0.9:0.08,0.08,along==='z'?0.9:0.08,'#e8532b',rx,y,rz);
    ladders.push({x0,x1,z0,z1,top:top+0.05,bot,bx,bz,auto:true});
  }
  let nav=buildNav(boxes,ramps,ladders);
  for(let pass=0;pass<6;pass++){
    const reach=new Set(),q=[];nav.forEach((n,i)=>{if(n.tag==='ground'){reach.add(i);q.push(i)}});
    while(q.length){const i=q.pop();for(const [j] of nav[i].e)if(!reach.has(j)){reach.add(j);q.push(j)}}
    const okBox=new Set(),all=new Set();nav.forEach((n,i)=>{if(!n.box)return;all.add(n.box);if(reach.has(i))okBox.add(n.box)});
    const nearAccess=b=>ladders.some(l=>Math.abs(l.top-0.05-b.y1)<0.1&&l.bx>b.x0-1&&l.bx<b.x1+1&&l.bz>b.z0-1&&l.bz<b.z1+1)||ramps.some(r=>[[r.ax,r.ay,r.az],[r.bx,r.by,r.bz]].some(([x,y,z])=>Math.abs(y-b.y1)<0.3&&x>b.x0-3&&x<b.x1+3&&z>b.z0-3&&z<b.z1+3))||boxes.some(o=>o!==b&&o.kind==='land'&&Math.abs(o.y1-b.y1)<0.3&&o.x0<b.x1+2.5&&o.x1>b.x0-2.5&&o.z0<b.z1+2.5&&o.z1>b.z0-2.5);
    const todo=[...all].filter(b=>(!okBox.has(b)||(b.kind==='slab'&&b.y1>3&&!nearAccess(b)))&&['slab','cont','land','box'].includes(b.kind)).sort((a,b)=>a.y1-b.y1);
    let added=0;
    for(const b of todo){
      const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
      const sides=[['x0',b.x0+0.3,cz],['x1',b.x1-0.3,cz],['z0',cx,b.z0+0.3],['z1',cx,b.z1-0.3]].sort((a,c)=>Math.hypot(a[1]+10,a[2]+10)-Math.hypot(c[1]+10,c[2]+10));
      for(const [side,px,pz] of sides){
        if(px<BOUNDS.x0+1.5||px>BOUNDS.x1-1.5||pz<BOUNDS.z0+1.5||pz>BOUNDS.z1-1.5)continue;
        const bot=groundAt({boxes,ramps:[]},px,pz,b.y0-0.05,0.1);
        if(b.y1-bot<2.5)continue;
        if(boxes.some(o=>!o.walk&&px>o.x0-0.7&&px<o.x1+0.7&&pz>o.z0-0.7&&pz<o.z1+0.7&&o.y1>bot+0.1&&o.y0<b.y1))continue;
        if(bot>0.01){const under=[...okBox].some(o=>Math.abs(o.y1-bot)<0.02&&px>o.x0&&px<o.x1&&pz>o.z0&&pz<o.z1);if(!under)continue}
        addLadder(b,side,bot);added++;break;
      }
    }
    if(!added)break;
    nav=buildNav(boxes,ramps,ladders);
  }
  const spawns=[];for(let i=0;i<8;i++)spawns.push({x:-14+i*5,z:12+(i%2)*3});
  return {boxes,ramps,ladders,cranes,nav,spawns};
}

// výška povrchu pod bodom (x,z), ktorý nie je vyššie než maxY
export function groundAt(L,x,z,maxY,r=0.3){
  let g=0;
  for(const b of L.boxes){if(!b.walk)continue;if(b.y1>maxY)continue;if(x+r<b.x0||x-r>b.x1||z+r<b.z0||z-r>b.z1)continue;if(b.y1>g)g=b.y1}
  for(const p of L.ramps){const h=rampY(p,x,z);if(h!==null&&h<=maxY+0.05&&h>g)g=h}
  return g;
}
export function rampY(p,x,z){
  const rx=x-p.ax,rz=z-p.az,t=(rx*p.dx+rz*p.dz)/p.hl,lat=-rx*p.dz+rz*p.dx;
  if(t<-0.02||t>1.02||Math.abs(lat)>p.w/2+0.1)return null;
  return p.ay+(p.by-p.ay)*Math.max(0,Math.min(1,t));
}

function buildNav(boxes,ramps,ladders){
  const nodes=[];
  const blockedAt=(x,y,z)=>{for(const b of boxes){if(x>b.x0-0.3&&x<b.x1+0.3&&z>b.z0-0.3&&z<b.z1+0.3&&y>b.y0&&y<b.y1)return true}return false};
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
  const B={x0:-64,x1:42,z0:-44,z1:20};
  for(let x=B.x0;x<=B.x1;x+=5)for(let z=B.z0;z<=B.z1;z+=5){if(boxes.some(b=>x>b.x0-0.8&&x<b.x1+0.8&&z>b.z0-0.8&&z<b.z1+0.8&&b.y0<3))continue;add(x,0,z,'ground')}
  const special=[];
  for(const p of ramps){
    const a=add(p.ax+p.dx*0.9,p.ay+(p.by-p.ay)*0.9/p.hl,p.az+p.dz*0.9,'ramp'),m=add((p.ax+p.bx)/2,(p.ay+p.by)/2,(p.az+p.bz)/2,'ramp'),b=add(p.bx-p.dx*0.9,p.by-(p.by-p.ay)*0.9/p.hl,p.bz-p.dz*0.9,'ramp');
    special.push([a,m],[m,b]);
  }
  for(const l of ladders){
    const cx=(l.x0+l.x1)/2,cz=(l.z0+l.z1)/2,ox=cx-l.bx,oz=cz-l.bz;
    const a=add(cx+ox*0.2,l.bot||0,cz+oz*0.2,'ladder'),b=add(l.bx,l.top,l.bz,'ladtop');nodes[a].lad=l;special.push([a,b]);
  }
  // automatické hrany: chôdza / skok hore do 2.4 m / zoskok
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
      for(let s=1;s<8;s++){const t=s/8,y=n.y+dy*t+(dy>0?0.6:0)+1.6;if(blockedAt(n.x+(m.x-n.x)*t,y,n.z+(m.z-n.z)*t)){ok=false;break}}
      if(!ok)continue;
      // pri skoku nadol cez prázdno nech je to vzdialenosť, ktorú bot preskočí
      link(i,j,h+Math.max(0,dy)*1.5+(dy<-0.5?1:0));
    }
  });
  for(const [a,b] of special){const d=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y,nodes[a].z-nodes[b].z);link(a,b,d);link(b,a,d)}
  const map=new Map(),out=[];nodes.forEach((n,i)=>{if(!n.bad&&n.e.length){map.set(i,out.length);out.push(n)}});
  for(const n of out)n.e=n.e.filter(([j])=>map.has(j)).map(([j,c])=>[map.get(j),c]);
  return out;
}
