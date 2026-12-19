// NAKAZENÍ – schopnosti a ich ikony (spoločné pre obrazovku aj mobil)
(function(){
const AB={
  sprint:{col:'#ffc21a',name:'ŠPRINT',sub:'krátke zrýchlenie',team:'h'},
  shield:{col:'#2fa8ff',name:'ŠTÍT',sub:'ochrana pred infekciou',team:'h'},
  djump:{col:'#2fd8ff',name:'DVOJITÝ SKOK',sub:'vyššia mobilita',team:'h'},
  ice:{col:'#7fe3ff',name:'ĽAD',sub:'zmrazí nakazených',team:'h'},
  bomb:{col:'#ff5a4a',name:'BOMBA',sub:'spomalí súperov',team:'a'},
  lunge:{col:'#ff2a3a',name:'VÝPAD',sub:'rýchly útok vpred',team:'i'},
  pulse:{col:'#ff3a2a',name:'INFEKČNÝ PULZ',sub:'nakazí blízkych',team:'i'},
  smoke:{col:'#ff6a5a',name:'DYMOVÁ CLONA',sub:'zhorší viditeľnosť',team:'i'},
  pull:{col:'#ff3a7a',name:'PRITIAHNUTIE',sub:'pritiahne hráča',team:'i'}
};
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
// nakreslí ikonu do štvorca S×S; tile=false → len symbol
function draw(x,kind,S,tile=true){
  const a=AB[kind]||AB.sprint,c=a.col,k=S/64;x.save();x.scale(k,k);x.lineJoin='round';x.lineCap='round';
  if(tile){const inf=a.team==='i';const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,inf?'#5a0c14':'#0d2a44');g.addColorStop(1,inf?'#2a0408':'#06121f');
    rr(x,3,3,58,58,12);x.fillStyle=g;x.fill();x.lineWidth=3;x.strokeStyle=c;x.stroke()}
  x.fillStyle=c;x.strokeStyle=c;x.shadowColor=c;x.shadowBlur=6;
  const P=(pts)=>{x.beginPath();x.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)x.lineTo(pts[i],pts[i+1]);x.closePath()};
  if(kind==='sprint'){P([36,10,18,36,30,36,26,54,46,26,34,26,40,10]);x.fill()}
  else if(kind==='shield'){x.beginPath();x.moveTo(32,10);x.lineTo(50,17);x.quadraticCurveTo(50,44,32,54);x.quadraticCurveTo(14,44,14,17);x.closePath();x.lineWidth=5;x.stroke();x.beginPath();x.moveTo(32,18);x.lineTo(43,22);x.quadraticCurveTo(43,40,32,46);x.closePath();x.globalAlpha=.6;x.fill();x.globalAlpha=1}
  else if(kind==='djump'){x.lineWidth=7;for(const y of [26,42]){x.beginPath();x.moveTo(18,y+6);x.lineTo(32,y-8);x.lineTo(46,y+6);x.stroke()}}
  else if(kind==='ice'){x.lineWidth=4.5;for(let i=0;i<6;i++){const an=i*Math.PI/3,cc=Math.cos(an),s=Math.sin(an);x.beginPath();x.moveTo(32,32);x.lineTo(32+cc*20,32+s*20);x.stroke();
    for(const t of [10,15]){const bx=32+cc*t,by=32+s*t;for(const d of [-1,1]){const a2=an+d*0.9;x.beginPath();x.moveTo(bx,by);x.lineTo(bx+Math.cos(a2)*6,by+Math.sin(a2)*6);x.stroke()}}}}
  else if(kind==='bomb'){x.beginPath();x.arc(30,37,15,0,7);x.fill();x.fillRect(34,16,9,9);x.lineWidth=3;x.beginPath();x.moveTo(40,17);x.quadraticCurveTo(46,8,52,12);x.stroke();x.fillStyle='#ffe27a';x.beginPath();x.arc(52,12,3.5,0,7);x.fill();x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.arc(24,31,4,0,7);x.fill()}
  else if(kind==='lunge'){x.lineWidth=6;for(const o of [-11,0,11]){x.beginPath();x.moveTo(22+o,50);x.quadraticCurveTo(30+o,30,44+o,12);x.stroke()}}
  else if(kind==='pulse'){x.beginPath();for(let i=0;i<16;i++){const an=i*Math.PI/8,r=i%2?11:22;x.lineTo(32+Math.cos(an)*r,32+Math.sin(an)*r)}x.closePath();x.fill();x.fillStyle='#fff';x.beginPath();x.arc(32,32,5,0,7);x.fill()}
  else if(kind==='smoke'){for(const [cx,cy,r] of [[22,38,10],[34,30,13],[44,40,9],[30,44,9]]){x.beginPath();x.arc(cx,cy,r,0,7);x.fill()}}
  else if(kind==='pull'){x.lineWidth=10;x.lineCap='butt';x.beginPath();x.arc(32,30,13,Math.PI,0,true);x.stroke();x.beginPath();x.moveTo(19,30);x.lineTo(19,48);x.moveTo(45,30);x.lineTo(45,48);x.stroke();x.fillStyle='#fff';x.fillRect(14,44,10,7);x.fillRect(40,44,10,7)}
  x.restore();
}
function url(kind,S=96,tile=true){const c=document.createElement('canvas');c.width=c.height=S;draw(c.getContext('2d'),kind,S,tile);return c.toDataURL()}
window.NakIcons={AB,draw,url};
})();
