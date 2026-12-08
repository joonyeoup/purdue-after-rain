import * as T from 'three';
import { person } from './people.js';

const jackets=['#957069','#7a97a3','#6e8169','#be9b68','#77648e','#a27458'];
const hammerMat=new T.MeshLambertMaterial({color:'#373f49'});
const gripMat=new T.MeshLambertMaterial({color:'#b07342'});
const handleGeometry=new T.CylinderGeometry(.028,.034,.61,8);
const headGeometry=new T.BoxGeometry(.28,.14,.15);

export function createNightShiftMatch({scene,avatar,position,zone,open,clear,blocked}){
  const get=id=>document.getElementById(id);
  const lobby=get('shift-lobby'),chat=get('shift-room-chat');
  const roomCode=get('shift-room-code'),nameInput=get('shift-room-name');
  const message=get('shift-room-message'),log=get('shift-room-log');
  const status=get('shift-match-status'),feedback=get('shift-match-feedback');
  const start=get('shift-room-start'),leave=get('shift-room-leave'),hammer=get('shift-hammer');
  const chatButton=get('shift-room-chat-button');
  const peers=new Map(),swings=new Map();
  let socket,id,room,previousZone,lastPose=0,lastFeedback=0,lastStrike=-Infinity,localHitAt=0;

  function send(...packet){
    if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(packet));
  }
  function removePeer(peerId){
    const peer=peers.get(peerId);
    if(!peer)return;
    removeSwing(peerId);
    peer.actor.model.removeFromParent();
    peer.actor.dispose();
    peers.delete(peerId);
  }
  function removeSwing(peerId){
    const swing=swings.get(peerId);
    if(!swing)return;
    swing.prop.removeFromParent();
    swings.delete(peerId);
  }
  function clearPeers(){
    for(const peerId of peers.keys())removePeer(peerId);
  }
  function sync(){
    const {code,count,phase,host,role,alive,winner}=room??{};
    message.textContent=room?'Code '+code+' · '+count+' / 8 players':'Create a local test room or join with a code.';
    document.body.classList.toggle('shift-eliminated',Boolean(room&&!alive));
    status.hidden=!room;
    status.textContent=phase==='playing'?(alive?(role==='killer'?'Impostor · Hammer equipped':'Crew · Survive the shift'):'You were eliminated'):
      phase==='ended'?(alive?'':'Eliminated · ')+(winner==='killer'?'Impostor won':'Crew survived'):room?'Room '+code+' · Waiting for players':'';
    start.hidden=!host||phase==='playing';
    start.disabled=count<2;
    leave.hidden=!room;
    chatButton.hidden=!room;
    hammer.hidden=phase!=='playing'||role!=='killer'||!alive;
    get('shift-room-create').disabled=Boolean(room);
    get('shift-room-join').disabled=Boolean(room);
  }
  function note(line){
    feedback.textContent=line;
    lastFeedback=performance.now();
  }
  function beginSwing(peerId){
    const actor=peerId===id?avatar:peers.get(peerId)?.actor;
    if(!actor)return;
    removeSwing(peerId);
    const prop=new T.Group();
    const handle=new T.Mesh(handleGeometry,gripMat);
    handle.position.y=.24;
    const head=new T.Mesh(headGeometry,hammerMat);
    head.position.y=.58;
    prop.add(handle,head);
    prop.position.set(.29,1.2,.13);
    actor.model.add(prop);
    swings.set(peerId,{prop,actor,started:performance.now()});
  }
  function handle(packet){
    const [event,...args]=packet;
    if(event==='hello')id=args[0];
    if(event==='room'){
      const [code,phase,host,count,winner,role,alive]=args;
      if(phase==='playing'&&room?.phase!=='playing'){
        lobby.close();
        lastStrike=-Infinity;
        feedback.textContent='';
      }
      if(!alive&&room?.alive)clear();
      room={code,phase,host,count,winner,role,alive};
      sync();
    }
    if(event==='pose'){
      const [peerId,x,y,z,heading,color]=args;
      if(!peers.has(peerId)){
        const actor=person(jackets[color],'#bc8663',color);
        actor.model.position.set(x,y,z);
        scene.add(actor.model);
        peers.set(peerId,{actor,target:new T.Vector3(),heading,downAt:0});
      }
      const peer=peers.get(peerId);
      peer.downAt=0;
      peer.target.set(x,y,z);
      peer.heading=heading;
    }
    if(event==='left'){
      const peer=peers.get(args[0]);
      if(!peer?.downAt)removePeer(args[0]);
    }
    if(event==='hammer'){
      const [attacker,target]=args;
      beginSwing(attacker);
      if(target===id){localHitAt=performance.now();note('You were eliminated.');}
      else if(peers.has(target))peers.get(target).downAt=performance.now();
      if(attacker===id){lastStrike=performance.now();note('Crew member eliminated.');}
    }
    if(event==='chat'){
      const row=document.createElement('li');
      row.textContent=args[0]+': '+args[1];
      log.append(row);
      if(log.children.length>25)log.firstElementChild.remove();
      log.scrollTop=log.scrollHeight;
      if(!chat.open)note(row.textContent);
    }
    if(event==='notice')message.textContent=args[0];
  }
  function connect(kind){
    const request=[kind,roomCode.value.trim().toUpperCase(),nameInput.value];
    if(kind==='join'&&!/^[A-Z0-9]{5}$/.test(request[1])){
      message.textContent='Enter the five-character room code.';
      return;
    }
    if(socket?.readyState===WebSocket.OPEN){send(...request);return;}
    if(socket?.readyState===WebSocket.CONNECTING)return;
    const endpoint=new URL('/night-shift-room',location.href);
    endpoint.protocol=location.protocol==='https:'?'wss:':'ws:';
    const connection=new WebSocket(endpoint);
    socket=connection;
    message.textContent='Connecting…';
    connection.addEventListener('open',()=>send(...request));
    connection.addEventListener('message',event=>handle(JSON.parse(event.data)));
    connection.addEventListener('close',()=>{
      socket=null;room=null;clearPeers();removeSwing(id);sync();
      chat.close();log.replaceChildren();
      message.textContent='Disconnected. Create or join a room to reconnect.';
    });
  }
  function strike(){
    if(hammer.hidden||performance.now()-lastStrike<2200)return;
    let target,best=2.4;
    for(const [peerId,{actor,downAt}] of peers){
      if(downAt)continue;
      const other=actor.model.position;
      const distance=Math.hypot(position.x-other.x,position.z-other.z);
      if(distance>=best||Math.abs(position.y-other.y)>.9)continue;
      const clearPath=[.25,.5,.75].every(t=>!blocked(
        T.MathUtils.lerp(position.x,other.x,t),T.MathUtils.lerp(position.z,other.z,t),position.y));
      if(clearPath){target=peerId;best=distance;}
    }
    if(target)send('hammer',target);
    else note('Move closer to a crew member.');
  }
  function update(dt){
    if(!room)return;
    const time=performance.now(),here=zone();
    if(here!==previousZone){clearPeers();previousZone=here;lastPose=0;}
    if(time-lastPose>135){
      const heading=avatar.model.rotation.y;
      send('pose',here,position.x,position.y,position.z,Math.atan2(Math.sin(heading),Math.cos(heading)));
      lastPose=time;
    }
    if(feedback.textContent&&time-lastFeedback>5000)feedback.textContent='';
    for(const [peerId,{actor,target,heading,downAt}] of peers){
      if(downAt&&time-downAt>730){removePeer(peerId);continue;}
      const moving=actor.model.position.distanceToSquared(target)>.01;
      actor.model.position.lerp(target,Math.min(1,dt*11));
      actor.model.rotation.y=heading;
      actor.model.rotation.z=downAt?Math.min(1,(time-downAt)/520)*1.37:0;
      actor.pose(time/1000,moving&&!downAt);
    }
    for(const [peerId,{prop,actor,started}] of swings){
      const t=(time-started)/520;
      if(t>=1){removeSwing(peerId);continue;}
      prop.rotation.x=-.85+Math.sin(t*Math.PI)*2.25;
      actor.gesture(0,-1.85+Math.sin(t*Math.PI)*1.2,0,-.14);
    }
    avatar.model.rotation.z=localHitAt&&time-localHitAt<730?Math.sin((time-localHitAt)/730*Math.PI)*.24:0;
  }
  get('shift-room-button').onclick=()=>open(lobby);
  get('shift-room-create').onclick=()=>connect('create');
  get('shift-room-join').onclick=()=>connect('join');
  start.onclick=()=>send('start');
  leave.onclick=()=>socket?.close();
  hammer.onclick=strike;
  function showChat(){if(room)open(chat);}
  chatButton.onclick=showChat;
  get('shift-room-form').onsubmit=event=>{
    event.preventDefault();
    if(!get('shift-room-draft').value.trim())return;
    send('chat',get('shift-room-draft').value);
    get('shift-room-draft').value='';
  };
  sync();
  return {update,strike,showChat,get busy(){return lobby.open||chat.open;},
    get eliminated(){return Boolean(room&&!room.alive);},
    debug:()=>room?{...room,peers:peers.size}:null};
}
