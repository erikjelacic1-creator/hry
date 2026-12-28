// Sieť: rovnaké kanály ako lobby (PeerJS priamo + MQTT servery) a navyše BroadcastChannel
// (karty v tom istom prehliadači, hodí sa na skúšanie na jednom počítači).
// Každá správa ide všetkými kanálmi; príjemca si duplikáty zahodí podľa poradového čísla.
(function(){
const PREFIX='hry-lobby-sk-',TOPIC='hry-lobby-sk/';
const BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const PEER_OPTS={debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]}};
const mqttConnect=()=>typeof mqtt==='undefined'?null:(mqtt.connect||(mqtt.default&&mqtt.default.connect));
const parse=b=>{try{return JSON.parse(typeof b==='string'?b:b.toString())}catch(e){return null}};

// Obrazovka: prijíma správy z mobilov (onMsg(d, reply)), posiela stav všetkým (send).
function host(code,onMsg,onStatus,onBusy){
  const pcs=new Set(),mq=[];let peer=null,bc=null,dead=false,busy=0;
  const st={p2p:false,mqtt:0,bc:false};
  const up=()=>onStatus&&onStatus(st);
  try{bc=new BroadcastChannel('hry-'+code);bc.onmessage=e=>{if(e.data&&e.data.t==='p')onMsg(e.data)};st.bc=true}catch(e){}
  const cn=mqttConnect();
  if(cn)BROKERS.forEach((u,i)=>{try{
    const c=cn(u,{clientId:'nkh_'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:8000,reconnectPeriod:3000,keepalive:30});
    mq[i]=c;
    c.on('connect',()=>{c.subscribe(TOPIC+code+'/in',{qos:0});st.mqtt=mq.filter(x=>x&&x.connected).length;up()});
    c.on('close',()=>{st.mqtt=mq.filter(x=>x&&x.connected).length;up()});
    c.on('error',()=>{});
    c.on('message',(t,b)=>{const d=parse(b);if(d&&d.t==='p')onMsg(d)});
  }catch(e){}});
  function openPeer(){
    if(dead||typeof Peer==='undefined')return;
    peer=new Peer(PREFIX+code.toLowerCase(),PEER_OPTS);
    peer.on('open',()=>{st.p2p=true;busy=0;up()});
    peer.on('error',e=>{
      if(dead||e.type==='peer-unavailable')return;st.p2p=false;up();
      // ID ešte drží lobby, ktoré sa práve zatvára: skúsime znova o chvíľu.
      if(e.type==='unavailable-id'){if(++busy>=5&&onBusy){onBusy();return}try{peer.destroy()}catch(x){}setTimeout(openPeer,2500)}
    });
    peer.on('disconnected',()=>{if(dead)return;st.p2p=false;up();setTimeout(()=>{try{peer.reconnect()}catch(x){}},1500)});
    peer.on('connection',pc=>{pcs.add(pc);pc.on('data',d=>{if(d&&d.t==='p')onMsg(d)});pc.on('close',()=>pcs.delete(pc));pc.on('error',()=>pcs.delete(pc))});
  }
  openPeer();
  function send(m){
    for(const pc of pcs){try{if(pc.open)pc.send(m)}catch(e){}}
    const s=JSON.stringify(m);
    for(const c of mq){try{if(c&&c.connected)c.publish(TOPIC+code+'/st',s,{qos:0})}catch(e){}}
    try{bc&&bc.postMessage(m)}catch(e){}
  }
  function close(){dead=true;try{peer&&peer.destroy()}catch(e){}for(const c of mq){try{c&&c.end(true)}catch(e){}}try{bc&&bc.close()}catch(e){}}
  addEventListener('pagehide',close);
  return {send,close,status:st};
}

// Mobil: posiela vstupy (send), prijíma stav (onMsg).
function pad(code,onMsg){
  const mq=[];let peer=null,conn=null,bc=null,retry=null;
  try{bc=new BroadcastChannel('hry-'+code);bc.onmessage=e=>{if(e.data&&e.data.t==='st')onMsg(e.data)}}catch(e){}
  const cn=mqttConnect();
  if(cn)BROKERS.forEach((u,i)=>{try{
    const c=cn(u,{clientId:'nkp_'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:8000,reconnectPeriod:3000,keepalive:30});
    mq[i]=c;
    c.on('connect',()=>c.subscribe(TOPIC+code+'/st',{qos:0}));
    c.on('error',()=>{});
    c.on('message',(t,b)=>{const d=parse(b);if(d&&d.t==='st')onMsg(d)});
  }catch(e){}});
  function connect(){
    clearTimeout(retry);
    if(typeof Peer==='undefined')return;
    if(!peer||peer.destroyed){
      peer=new Peer(PEER_OPTS);
      peer.on('open',connect);
      peer.on('error',()=>{retry=setTimeout(connect,3000)});
      peer.on('disconnected',()=>{try{peer.reconnect()}catch(x){}});
      return;
    }
    if(!peer.open)return;
    const c=peer.connect(PREFIX+code.toLowerCase(),{reliable:false,serialization:'json'});
    conn=c;
    c.on('data',d=>{if(d&&d.t==='st')onMsg(d)});
    c.on('close',()=>{if(conn===c){conn=null;retry=setTimeout(connect,2000)}});
    c.on('error',()=>{});
  }
  connect();
  // Ak priame spojenie neodpovedá, po čase to skúsime znova (napr. keď sa obrazovka ešte len otvárala).
  setInterval(()=>{if(!conn||!conn.open)connect()},6000);
  function send(m,direct){
    try{if(conn&&conn.open)conn.send(m)}catch(e){}
    try{bc&&bc.postMessage(m)}catch(e){}
    // Cez MQTT posielame pohyb menej často, aby sme nezahltili verejné servery.
    if(direct&&conn&&conn.open)return;
    const s=JSON.stringify(m);
    for(const c of mq){try{if(c&&c.connected)c.publish(TOPIC+code+'/in',s,{qos:0})}catch(e){}}
  }
  return {send,p2p:()=>!!(conn&&conn.open)};
}
window.NakNet={host,pad};
})();
