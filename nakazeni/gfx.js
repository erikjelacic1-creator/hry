// Nová grafika: mapy a rekvizity vymodelované v Blenderi so svetlom zapečeným v textúre.
// Hra ich len zobrazí (žiadne svetlá ani tieňové mapy), preto beží plynulo aj na slabšom počítači.
import * as THREE from './vendor/three.module.min.js';
const VER='16',cache=new Map(),TL=new THREE.TextureLoader();

// stiahnuté súbory ostávajú uložené v prehliadači, druhýkrát sa už neťahajú; pri zmene grafiky treba zvýšiť VER
const CN='nak-gfx-'+VER,shelf=window.caches?caches.open(CN).catch(()=>null):Promise.resolve(null);
if(window.caches)caches.keys().then(k=>k.forEach(n=>{if(n.startsWith('nak-gfx-')&&n!==CN)caches.delete(n)})).catch(()=>{});
const geoUrl=n=>'gfx/'+n+'.geo?v='+VER,texUrl=n=>'gfx/'+n+'.webp?v='+VER;
async function get(u){const c=await shelf,h=c&&await c.match(u).catch(()=>null);if(h)return h;const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);if(c)c.put(u,r.clone()).catch(()=>{});return r}
// v menu sa na pozadí po jednom dosťahujú aj ostatné mapy, aby sa pri výbere už nečakalo
export async function warm(idle){const c=await shelf;if(!c)return;for(const b of Object.values(BAKED))for(const n of b.packs)for(const u of [geoUrl(n),texUrl(n)]){while(!idle())await new Promise(r=>setTimeout(r,1000));try{if(!await c.match(u)){const r=await fetch(u);if(r.ok)await c.put(u,r)}}catch(e){return}}}

// súbory .geo sú zbalené gzipom (GitHub Pages binárne súbory sám nebalí)
export async function unzip(name){const r=await get(geoUrl(name));return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
async function readBin(name){
  const buf=await unzip(name),hl=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),b=new Uint8Array(buf,4+hl),n=h.n,m=h.t*3;
  // stĺpce (x, y, z, u, v) sú uložené ako rozdiely po bajtových rovinách
  const col=k=>{const o=new Uint16Array(n),s=k*n*2;let p=0;for(let i=0;i<n;i++)o[i]=p=(p+b[s+i]+(b[s+n+i]<<8))&65535;return o};
  const pos=new Float32Array(n*3),uv=new Uint16Array(n*2);
  for(let j=0;j<3;j++){const c=col(j),a=h.min[j],d=(h.max[j]-a)/65535;for(let i=0;i<n;i++)pos[i*3+j]=a+d*c[i]}
  for(let j=0;j<2;j++){const c=col(3+j);for(let i=0;i<n;i++)uv[i*2+j]=c[i]}
  const I=new (n>65535?Uint32Array:Uint16Array)(m),s=n*10;let hw=0;for(let i=0;i<m;i++){const c=b[s+i]|b[s+m+i]<<8|b[s+2*m+i]<<16|b[s+3*m+i]<<24;I[i]=hw-c;if(!c)hw++}
  return {h,I,pos:new THREE.BufferAttribute(pos,3),uv:new THREE.BufferAttribute(uv,2,true)};
}
// obrázok sa rozbalí mimo hlavného vlákna, aby pri zmene mapy nezamrzlo menu
async function readTex(name){let t;
  if(window.createImageBitmap){const r=await get(texUrl(name));t=new THREE.Texture(await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.needsUpdate=true}else t=await TL.loadAsync(texUrl(name));
  t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
// balík = geometria rozdelená na časti + jedna textúra
export function pack(name){
  if(!cache.has(name))cache.set(name,Promise.all([readBin(name),readTex(name)]).then(([b,tex])=>{
    const mat=new THREE.MeshBasicMaterial({map:tex,fog:false}),parts={};
    for(const [k,[s,c]] of Object.entries(b.h.parts)){const g=new THREE.BufferGeometry();g.setAttribute('position',b.pos);g.setAttribute('uv',b.uv);g.setIndex(new THREE.BufferAttribute(b.I.subarray(s,s+c),1));
      // obal len z použitých vrcholov, aby sa časti mimo obrazu nekreslili
      const bb=new THREE.Box3(),v=new THREE.Vector3();for(let i=s;i<s+c;i++)bb.expandByPoint(v.fromBufferAttribute(b.pos,b.I[i]));g.boundingBox=bb;g.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());g.userData.keep=true;parts[k]=g}
    mat.userData.keep=true;return PACKS[name]={mat,parts,h:b.h}}));
  return cache.get(name);
}
export const PACKS={};
// ktoré mapy majú novú grafiku a z čoho sa skladajú
export const BAKED={
  kuchyna:{packs:['kuchyna','kuchyna_o','kuchyna_s'],bg:'#3b2758',cam:44},
  lab:{packs:['lab','lab_o','lab_d'],bg:'#2f2552',cam:46,light:{sky:'#f6eeff',gnd:'#c8a8e8',back:'#a8d8ff',rim:'#d8e4ff'}},
  lava:{packs:['lava','lava_o','lava_d'],bg:'#4a1c2e',cam:47,light:{sky:'#ffeef4',gnd:'#ff8a4a',hemi:1.75,key:'#fff0e0',keyI:1.75,back:'#ffb85a',backI:1.9,rim:'#ffc070',rimK:0.95}},
  strecha:{packs:['strecha','strecha_o','strecha_d'],bg:'#5c4490',cam:46,light:{sky:'#f4e6ff',gnd:'#b890d8',back:'#ffb0d8',rim:'#ffd0e8'}},
  sklenik:{packs:['sklenik','sklenik_o','sklenik_d'],bg:'#8fcfc4',cam:46,light:{sky:'#fffbea',gnd:'#d0cc90',back:'#ffe8a8',rim:'#fff0c4'}},
  stavba:{packs:['stavba','stavba_o','stavba_d'],bg:'#b890a8',cam:46,light:{sky:'#fff0e6',gnd:'#d8a080',back:'#ffc890',rim:'#ffd8a8'}}
};
// keď sa súbor nestiahne ani na druhý pokus, mapa sa ukáže v pôvodnom vzhľade, aby sa dalo hrať
export const loadMapGfx=async id=>{for(let i=0;i<2&&BAKED[id];i++){const l=[...BAKED[id].packs,'props','pohyb'];try{await Promise.all(l.map(pack));return}catch(e){console.warn(e);const c=await shelf;l.forEach(n=>{if(!PACKS[n]){cache.delete(n);c?.delete(geoUrl(n));c?.delete(texUrl(n))}})}}delete BAKED[id]};
// uvoľní z pamäte mapy, ktoré sa práve nehrajú (pri návrate sa načítajú z cache prehliadača)
export function freeMaps(...ids){const on=['props','pohyb',...ids.flatMap(id=>BAKED[id]?.packs||[])];for(const [n,p] of Object.entries(PACKS))if(!on.includes(n)){p.mat.map.image.close?.();p.mat.map.dispose();p.mat.dispose();for(const g of Object.values(p.parts))g.dispose();delete PACKS[n];cache.delete(n)}}
export const mapReady=id=>!BAKED[id]||[...BAKED[id].packs,'props','pohyb'].every(n=>PACKS[n]);
export function meshOf(name,part){const p=PACKS[name],m=new THREE.Mesh(p.parts[part],p.mat);m.userData.merged=true;m.matrixAutoUpdate=true;return m}

// mäkký tieň pod predmetom (jedna spoločná textúra)
let _bt=null;function boxTex(){if(_bt)return _bt;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),im=x.createImageData(64,64);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){const u=Math.abs(i-31.5)/31.5,v=Math.abs(j-31.5)/31.5,k=Math.max(0,1-Math.max(0,Math.hypot(Math.max(0,u-0.66),Math.max(0,v-0.66)))/0.34);im.data.set([46,16,40,Math.round(255*k*k*(3-2*k)*0.62)],(j*64+i)*4)}
  x.putImageData(im,0,0);return _bt=new THREE.CanvasTexture(c)}
let _bm=null;export function ground(w,d){_bm||=Object.assign(new THREE.MeshBasicMaterial({map:boxTex(),transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),{});_bm.userData.keep=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(w*1.42,d*1.42),_bm);m.rotation.x=-Math.PI/2;m.userData.merged=true;return m}
// rekvizita z balíka „props“: natiahnutá na daný rozmer (w,h,d), stred dole v (x,y,z)
export function prop(part,w,h,d,x,y,z,ry=0,shadow=true){
  const p=PACKS.props,g=new THREE.Group(),s=p.h.size[part],m=meshOf('props',part);const o=p.h.org[part];
  m.position.set(-o[0]*w/s[0],-o[1]*h/s[1],-o[2]*d/s[2]);m.scale.set(w/s[0],h/s[1],d/s[2]);g.add(m);g.position.set(x,y,z);g.rotation.y=ry;
  if(shadow&&y<0.02){const q=ground(w,d);q.position.y=0.035;g.add(q)}
  return g;
}

// tekutá láva: jeden lacný shader, bez svetiel; šum je vopred vypočítaný v textúre (perióda 32), aby ho karta nepočítala v každom bode
let _nt=null;function noiseTex(){if(_nt)return _nt;const P=32,S=512,d=new Uint16Array(S*S),fr=v=>v-Math.floor(v),g=[];
  for(let j=0;j<P;j++)for(let i=0;i<P;i++)g.push([-1+2*fr(Math.sin(i*127.1+j*311.7)*43758.5453),-1+2*fr(Math.sin(i*269.5+j*183.3)*43758.5453)]);
  const G=(i,j,x,y)=>{const a=g[(j%P)*P+i%P];return a[0]*x+a[1]*y},w=f=>f*f*f*(f*(f*6-15)+10);
  for(let b=0;b<S;b++)for(let a=0;a<S;a++){const x=(a+.5)*P/S,y=(b+.5)*P/S,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,U=w(u),V=w(v),t=G(i,j,u,v)*(1-U)+G(i+1,j,u-1,v)*U,q=G(i,j+1,u,v-1)*(1-U)+G(i+1,j+1,u-1,v-1)*U;d[b*S+a]=THREE.DataUtils.toHalfFloat(t*(1-V)+q*V)}
  _nt=new THREE.DataTexture(d,S,S,THREE.RedFormat,THREE.HalfFloatType);_nt.wrapS=_nt.wrapT=THREE.RepeatWrapping;_nt.magFilter=_nt.minFilter=THREE.LinearFilter;_nt.needsUpdate=true;return _nt}
export const lavaU={t:{value:0}};
export function lavaMat(k=0.4){return new THREE.ShaderMaterial({uniforms:{t:lavaU.t,k:{value:k},top:{value:-1e6},nT:{value:noiseTex()}},vertexShader:`varying vec3 w;void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
p=modelMatrix*p;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
fragmentShader:`varying vec3 w;uniform sampler2D nT;uniform float top;uniform float t,k;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float n(vec2 p){return texture2D(nT,p*.03125).r;}
float H(vec2 p){vec2 q=vec2(n(p*.7+t*.05),n(p*.7+7.3-t*.04));p+=q*.42;return n(p*1.28)*.80+n(p*2.6+3.1)*.13;}
vec2 cell(vec2 p){float a=9.,id=0.;vec2 i=floor(p);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);vec2 o=h2(g)*.5+.5;float d=length(p-g-o);if(d<a){a=d;id=o.x;}}return vec2(a,id);}
void main(){vec2 p=w.xz*k;float dn=max(0.,top-.02-w.y);if(dn>0.)p=vec2(w.x+w.z,w.y*.55+t*.9)*k;float e=.05;float h=H(p),hx=H(p+vec2(e,0.)),hz=H(p+vec2(0.,e));
 float th=-.03;float a=smoothstep(th-.008,th+.022,h);
 float ed=exp(-pow((h-th-.03)/.035,2.));
 vec3 hot=mix(vec3(1.,.30,.01),vec3(1.,.62,.03),smoothstep(-.03,-.17,h));hot=mix(hot,vec3(1.,.80,.14),smoothstep(-.16,-.40,h));
 vec3 isl=mix(vec3(.86,.105,.012),vec3(.52,.022,.012),smoothstep(th+.02,th+.24,h));
 vec3 c=mix(hot,isl,a);
 vec3 N=normalize(vec3(-(hx-h)/e*a*1.1,1.6,-(hz-h)/e*a*1.1));
 vec3 V=normalize(cameraPosition-w),L=normalize(vec3(.35,.9,-.55));float sp=pow(max(dot(N,normalize(L+V)),0.),26.);
 float lam=dot(N,normalize(vec3(.2,.6,-.75)));c*=mix(1.,.62+.62*lam,a);c+=vec3(1.,.42,.16)*sp*a*.30;c+=vec3(1.,.25,.02)*ed*.22*a;
 vec2 b=cell(p*1.15+3.);float r=.09+.13*b.y;float ph=fract(b.y*7.+t*.12);r*=step(.72,b.y)*sin(min(ph*1.25,1.)*3.1416);if(b.x<r){float q=b.x/r;float z=sqrt(1.-q*q);c=mix(vec3(1.,.20,.01),vec3(1.,.52,.05),z);c+=vec3(1.,.8,.5)*smoothstep(.88,.97,z)*.35;c*=mix(.86,1.,smoothstep(1.,.8,q));}
 c*=1.-.55*smoothstep(0.,14.,dn);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`})}
// drevené plte: pri výstrahe sa trasú a žeravejú, potom sa potopia do lávy
let _raft=null;export function raftMat(base){if(_raft)return _raft;const m=base.clone();m.onBeforeCompile=s=>{s.uniforms.fm=fieldU.map;s.uniforms.fo=fieldU.org;s.uniforms.ft=lavaU.t;
  s.vertexShader='uniform sampler2D fm;uniform vec4 fo;uniform float ft;varying float vW,vS;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec2 fs=vec2(textureSize(fm,0));vec2 fc=(floor((position.xz-fo.xy)*fo.zw*fs)+.5)/fs;vec4 st=texture2D(fm,fc);vW=st.g;vS=st.r;float ph=fc.x*91.+fc.y*47.;
  transformed.y+=st.g*sin(ft*34.+ph)*.05-st.r*st.r*1.7;transformed.x+=st.g*sin(ft*27.+ph*2.)*.03;transformed.y+=st.r*sin(position.x*1.4+ph)*.35*(1.-st.r);`);
  s.fragmentShader='uniform float ft;varying float vW,vS;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float pu=.5+.5*sin(ft*9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.28,.03),vW*(.25+.35*pu)+vS*.6);`)};return _raft=m}
// lávové štvorce na podlahe: stav políčok v textúre (R = láva, G = výstraha), kreslí sa jedna plocha
export const fieldU={map:{value:null},org:{value:new THREE.Vector4()},t:lavaU.t};
export function lavaField(L,cell,rows){
  const B=L.B,nx=Math.ceil((B.x1-B.x0-0.1)/cell),nz=rows,data=new Uint8Array(nx*nz*4),cur=new Float32Array(nx*nz*2),tex=new THREE.DataTexture(data,nx,nz);tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
  fieldU.map.value=tex;fieldU.org.value.set(B.x0,B.z0,1/(nx*cell),1/(nz*cell));
  let tgt=[],live=false;const raft=L.map==='lava';let mesh=null;
  if(!raft){const m=lavaMat(0.4);m.uniforms.fm=fieldU.map;m.uniforms.fo=fieldU.org;m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-4;
    m.fragmentShader=m.fragmentShader.replace('uniform float t,k;','uniform float t,k;uniform sampler2D fm;uniform vec4 fo;').replace('void main(){vec2 p=w.xz*k;',`void main(){vec2 p=w.xz*k;
 vec4 st=texture2D(fm,(w.xz-fo.xy)*fo.zw);float ns=n(w.xz*.9)*.20+n(w.xz*2.3+5.)*.10,lv=st.r+ns*smoothstep(.0,.3,st.r)*smoothstep(1.,.7,st.r);
 if(lv<.38){float cr=1.-smoothstep(.0,.09,abs(n(w.xz*.8+3.)+.35*n(w.xz*2.1)));float pu=.55+.45*sin(t*9.);float g=smoothstep(.25,.75,st.g+ns*.6);if(g<.02)discard;gl_FragColor=vec4(mix(vec3(1.,.36,.06),vec3(1.,.86,.30),cr*pu),g*(.20+.25*pu+.45*cr));
 #include <colorspace_fragment>
 return;}`).replace('gl_FragColor=vec4(c,1.);\n','float rim=smoothstep(.62,.40,lv);c=mix(c,vec3(.16,.03,.02),rim*.88);c+=vec3(1.,.42,.05)*exp(-pow((lv-.60)/.045,2.))*.55;gl_FragColor=vec4(c,smoothstep(.38,.41,lv));\n');
    mesh=new THREE.Mesh(new THREE.PlaneGeometry(B.x1-B.x0,B.z1-B.z0),m);mesh.rotation.x=-Math.PI/2;mesh.position.set((B.x0+B.x1)/2,0.045,(B.z0+B.z1)/2);mesh.renderOrder=-1}
  const f={mesh,set(cells){tgt=cells;live=true},tick(dt){if(!live)return;let ch=false;for(let i=0;i<tgt.length;i++){const a=Math.floor(i/nz),b=i%nz,k=(b*nx+a),s=tgt[i].st,r=s===2?1:0,g=s===1?1:0;
      if(cur[k*2]!==r){cur[k*2]=r>cur[k*2]?Math.min(1,cur[k*2]+dt*(raft?0.8:2.2)):r;ch=true}if(cur[k*2+1]!==g){cur[k*2+1]=g>cur[k*2+1]?Math.min(1,cur[k*2+1]+dt*4):Math.max(0,cur[k*2+1]-dt*3);ch=true}
      if(ch){data[k*4]=Math.round(cur[k*2]*255);data[k*4+1]=Math.round(cur[k*2+1]*255)}}if(ch)tex.needsUpdate=true},
    reset(){cur.fill(0);data.fill(0);tex.needsUpdate=true;live=false}};
  L.field=f;return f;
}
// štítok „FÁZA 2“ so zámkom
export function phaseTag(t){const c=document.createElement('canvas');c.width=420;c.height=112;const X=c.getContext('2d');X.lineWidth=9;X.strokeStyle='#ff3f7c';X.fillStyle='#5a1030ee';X.beginPath();X.roundRect(8,8,404,96,26);X.fill();X.stroke();X.fillStyle='#ffc62a';X.beginPath();X.roundRect(48,50,44,36,8);X.fill();X.strokeStyle='#ffc62a';X.lineWidth=9;X.beginPath();X.arc(70,50,14,Math.PI,0);X.stroke();X.fillStyle='#5a1030';X.beginPath();X.arc(70,66,6,0,7);X.fill();X.fillStyle='#fff';X.font="800 54px 'Baloo 2','Fredoka',system-ui,sans-serif";X.textBaseline='middle';X.fillText(t,114,60);
  const a=new THREE.CanvasTexture(c);a.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:a,depthTest:false,fog:false})}
