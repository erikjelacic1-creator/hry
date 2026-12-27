// OVOCNÁ NÁKAZA – postavičky (modely z Blenderu v gfx/c_*.bin): jedna sieť s kosťami, farby vo vrcholoch, žiadne tiene
import * as THREE from './vendor/three.module.min.js';
import {unzip} from './gfx.js';

// poradie zodpovedá window.NAK_COLS (farba menovky, názov, emoji)
export const KINDS=['banan','mrkva','sparga','baklazan','fazula','uhorka','por','petrzlen'];
const DATA={},SIZE=0.93;
const lin=new Uint16Array(256);for(let i=0;i<256;i++){const s=i/255;lin[i]=Math.round(65535*(s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4))}

async function loadKind(k){
  const buf=await unzip('c_'+k),hl=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));
  let o=4+hl;const n=h.n,take=(T,c)=>{const a=new T(buf,o,c);o+=a.byteLength;return a};
  const P=take(Uint16Array,n*4),N=take(Int8Array,n*4),C=take(Uint8Array,n*4),I=take(Uint8Array,n*4),W=take(Uint8Array,n*4),T=take(Uint16Array,h.t*3);
  const pos=new Float32Array(n*3),col=new Uint16Array(n*4),id=new Float32Array(n);
  for(let i=0;i<n;i++){for(let j=0;j<3;j++){pos[i*3+j]=h.min[j]+(h.max[j]-h.min[j])*P[i*4+j]/65535;col[i*4+j]=lin[C[i*4+j]]}col[i*4+3]=65535;id[i]=Math.round(C[i*4+3]/255*4)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));
  g.setAttribute('color',new THREE.BufferAttribute(col,4,true));g.setAttribute('aId',new THREE.BufferAttribute(id,1));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setIndex(new THREE.BufferAttribute(T,1));
  DATA[k]={h,g};
}
export const loadFruits=()=>Promise.all(KINDS.map(loadKind));

// teplý okrajový lem + zhnitá verzia (škvrny, pleseň, žiariace oči) – všetko v jednom shaderi
export const RIM={col:{value:new THREE.Color('#ffd6a0')},k:{value:0.85}};
function material(){
  const rot={value:0},hit={value:0},m=new THREE.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:0.38});
  m.onBeforeCompile=s=>{s.uniforms.uRot=rot;s.uniforms.uHit=hit;s.uniforms.uRim=RIM.col;s.uniforms.uRK=RIM.k;
    s.vertexShader='attribute float aId;varying float vId;varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvId=aId;vR=position;');
    s.fragmentShader=`uniform float uRot,uHit,uRK;uniform vec3 uRim;varying float vId;varying vec3 vR;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 glow=vec3(0.);
    if(uRot>.5){vec3 c=diffuseColor.rgb;float g=dot(c,vec3(.3,.59,.11));
      if(vId<2.5){c=mix(c,g*vec3(1.15,1.0,.42),.5)*.62;if(vId>.5&&vId<1.5)c=vec3(.34,.42,.14)*(.35+g*.7);
        float a=n3(vR*4.6)*.65+n3(vR*10.)*.35,b=n3(vR*3.1+9.)*.7+n3(vR*8.+4.)*.3;
        c=mix(c,vec3(.040,.022,.010),smoothstep(.56,.63,a)*.86);float q=smoothstep(.60,.64,b);c=mix(c,vec3(.23,.52,.03),q*.9);glow=vec3(.05,.14,.0)*q;}
      else if(g>.4){c=vec3(.75,.95,.05);glow=vec3(.55,.70,.0);}
      diffuseColor.rgb=c;}
    else if(vId>3.5)glow=vec3(1.);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vId<.5?.38:vId<1.5?.6:vId<2.5?.34:.12;')
    .replace('#include <opaque_fragment>',`
    float fr=pow(1.0-saturate(dot(normalize(vViewPosition),normal)),2.6);vec3 wn=inverseTransformDirection(normal,viewMatrix);
    outgoingLight+=uRim*fr*uRK*(.35+.65*smoothstep(-.35,.7,wn.x*.6+wn.y*.6))*(.35+diffuseColor.rgb)+glow;outgoingLight=mix(outgoingLight,vec3(1.,.22,.12),uHit);
    #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'nakchar';return {m,rot,hit};
}

const Q=()=>new THREE.Quaternion(),V=(a,b,c)=>Array.isArray(a)?new THREE.Vector3(...a):new THREE.Vector3(a,b,c);
const X=V(1,0,0),YY=V(0,1,0),Z=V(0,0,1),DOWN=V(0,-1,0);
const qx=a=>Q().setFromAxisAngle(X,a),qz=a=>Q().setFromAxisAngle(Z,a);
// bojový postoj z predlohy → natočenie kostí
function stance(h){
  const st={arm:[],elb:[],hip:[],foot:[]};
  ['L','R'].forEach((k,i)=>{const s=i?1:-1,[e,w]=h.stance[k].map(a=>V(a)),u=e.clone().normalize(),l=w.clone().sub(e).normalize();
    const B=z=>{const x=V(s,0,0).addScaledVector(z,-s*z.x).normalize();return new THREE.Matrix4().makeBasis(x,z.clone().cross(x),z)};
    const low=Q().setFromRotationMatrix(B(l).multiply(B(DOWN).invert())),up=Q().setFromUnitVectors(l,u).multiply(low);
    st.arm.push(up);st.elb.push(up.clone().invert().multiply(low))});
  ['l','r'].forEach((k,i)=>{const d=V(h.stance[k]).add(V(0,0.27,0)).sub(V(h.hip[k])).normalize(),q=Q().setFromUnitVectors(DOWN,d);st.hip.push(q);
    st.foot.push(q.clone().invert().multiply(Q().setFromAxisAngle(YY,h.yaw[i])))});
  return st;
}
export function buildFruit(kind){
  const D=DATA[kind]||DATA[KINDS[0]],h=D.h,root=new THREE.Group(),inner=new THREE.Group();inner.scale.setScalar(SIZE);root.add(inner);
  const B={},bone=(n,p,x,y,z)=>{const b=new THREE.Bone();b.position.set(x,y,z);p.add(b);return B[n]=b};
  const py=0.52,spine=bone('spine',inner,0,py,0);bone('eyes',spine,h.face[0],h.face[1]-py,h.face[2]);
  for(const k of ['L','R']){const [a,b,c]=h.sh[k],[l1]=h.arm[k];bone('arm'+k,spine,a,b-py,c);bone('arm'+k+'m',B['arm'+k],0,-l1,0);bone('elb'+k,B['arm'+k],0,-l1,0)}
  for(const k of ['l','r']){const [a,b,c]=h.hip[k],L=h.leg[k];bone('hip'+k,inner,a,b,c);bone('hip'+k+'m',B['hip'+k],0,-L/2,0);bone('knee'+k,B['hip'+k],0,-L/2,0);bone('foot'+k,B['knee'+k],0,-L/2,0)}
  const {m,rot,hit}=material(),mesh=new THREE.SkinnedMesh(D.g,m);mesh.frustumCulled=false;inner.add(mesh);inner.updateMatrixWorld(true);
  const sk=new THREE.Skeleton(h.bones.map(n=>B[n]));mesh.bind(sk,mesh.matrixWorld);
  // obrys, keď je postavička za prekážkou
  const xm=new THREE.MeshBasicMaterial({color:'#fff',depthFunc:THREE.GreaterDepth,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ConstantAlphaFactor,blendDst:THREE.OneMinusConstantAlphaFactor,blendAlpha:0.42});
  const xr=new THREE.SkinnedMesh(D.g,xm);xr.frustumCulled=false;xr.renderOrder=-1;xr.userData.xray=true;inner.add(xr);xr.bind(sk,mesh.matrixWorld);
  const hand=new THREE.Group();hand.position.y=-h.arm.R[1]-0.16;B.elbR.add(hand);
  const st=stance(h),arm=[B.armL,B.armR],am=[B.armLm,B.armRm],elb=[B.elbL,B.elbR],hip=[B.hipl,B.hipr],hm=[B.hiplm,B.hiprm],knee=[B.kneel,B.kneer],foot=[B.footl,B.footr],ID=Q(),e=new THREE.Euler();
  const LG=[h.leg.l/2,h.leg.r/2],HY=[h.hip.l[1],h.hip.r[1]],v=V(0,0,0),v2=V(0,0,0),q=Q(),q2=Q(),q3=Q();let blink=1+Math.random()*4,mood='';
  return {root,spine,hand,elb,sh:arm,hip,knee,height:2.9,kind,xray:xr,
    setFace(f){mood=f},setRotten(r){rot.value=r?1:0},setHit(x){hit.value=x},setColor(c){xm.color.set(c)},
    // T: cieľové uhly, k: rýchlosť prelínania, g: podiel bojového postoja (0–1), ground: nohy držať na zemi
    pose(T,k,g,ground,t,dt){
      for(const i of [0,1]){const s=i?1:-1;
        q.copy(qz(s*0.32)).multiply(qx(i?T.s1:T.s0)).multiply(qz(s*T.sz));q2.setFromEuler(e.set(i?T.e1:T.e0,0,s*(T.ez||0)));
        if(g>0){q.slerp(st.arm[i],g);q2.slerp(st.elb[i],g)}
        arm[i].quaternion.slerp(q,k);elb[i].quaternion.slerp(q2,k);am[i].quaternion.copy(ID).slerp(elb[i].quaternion,0.5);
        const hh=i?T.h1:T.h0,kk=i?T.k1:T.k0;q.copy(qz(s*(T.spread??0.10))).multiply(qx(hh));q2.copy(qx(kk));
        q3.copy(q).multiply(q2).invert().multiply(qx((hh+kk)*0.6));
        if(g>0){q.slerp(st.hip[i],g);q2.slerp(ID,g);q3.slerp(st.foot[i],g)}
        hip[i].quaternion.slerp(q,k);knee[i].quaternion.slerp(q2,k);foot[i].quaternion.slerp(q3,k);hm[i].quaternion.copy(ID).slerp(knee[i].quaternion,0.5)}
      q.setFromEuler(e.set(T.lean+(h.tilt||0)*g,0,-(h.lean||0)*g+Math.sin(t*2.3)*0.02*g));spine.quaternion.slerp(q,k);
      // telo sa zdvihne tak, aby nižšia noha stála na zemi
      let lift=0;if(ground){let lo=1e9;for(const i of [0,1]){v.set(0,-LG[i],0).applyQuaternion(q2.copy(hip[i].quaternion).multiply(knee[i].quaternion));v2.set(0,-LG[i],0).applyQuaternion(hip[i].quaternion);lo=Math.min(lo,HY[i]+v.y+v2.y-0.27)}lift=-lo}
      inner.position.y+=((lift+Math.sin(t*2.3)*0.012*g)*SIZE-inner.position.y)*Math.min(1,k*1.5);
      blink-=dt;if(blink<-0.13)blink=1.5+Math.random()*4;const by=mood==='ko'?0.12:mood==='hit'?1.12:blink<0?0.12:1;B.eyes.scale.y+=(by-B.eyes.scale.y)*Math.min(1,dt*30);
    },
    dispose(){m.dispose();xm.dispose();sk.dispose()}};
}
