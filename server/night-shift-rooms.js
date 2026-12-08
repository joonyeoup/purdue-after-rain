import { randomInt,randomUUID } from 'node:crypto';
import { chatInterval,chatText } from '../src/chat-rules.js';

const roomCap=8,attackRange=2.4,roundTime=8*60*1000;
const zones=new Set(['outdoors','transition','main','upper','third','basement','mechanical','brown','stewart','union','passage']);

function cleanName(name){
  return typeof name==='string'?name.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,22):'';
}

export function attachNightShiftRooms(wss,now=Date.now){
  const rooms=new Map(), clients=new Set();
  function send(peer,packet){
    if(peer.socket.readyState===1&&peer.socket.bufferedAmount<16000)peer.socket.send(JSON.stringify(packet));
  }
  function broadcast(room,packet){
    for(const peer of room.members.values())send(peer,packet);
  }
  function roster(room){
    for(const peer of room.members.values()){
      send(peer,['room',room.code,room.phase,peer.id===room.host,room.members.size,
        room.winner,peer.role,peer.alive]);
    }
  }
  function finish(room,winner){
    if(room.phase!=='playing')return;
    room.phase='ended';room.winner=winner;
    clearTimeout(room.timer);
    roster(room);
  }
  function leave(peer){
    const room=peer.room;
    if(!room)return;
    room.members.delete(peer.id);peer.room=null;
    if(!room.members.size){clearTimeout(room.timer);rooms.delete(room.code);return;}
    if(peer.id===room.host)room.host=room.members.keys().next().value;
    if(room.phase==='playing'&&peer.role==='killer')finish(room,'crew');
    if(room.phase==='playing'&&![...room.members.values()].some(p=>p.role==='crew'&&p.alive))finish(room,'killer');
    broadcast(room,['left',peer.id]);
    roster(room);
  }
  function join(peer,request,name){
    if(peer.room){send(peer,['notice','Leave your current room first.']);return;}
    let room;
    if(request==='create'){
      if(rooms.size>=24){send(peer,['notice','All test rooms are in use.']);return;}
      let code;
      do{code=randomInt(0,36**5).toString(36).toUpperCase().padStart(5,'0');}while(rooms.has(code));
      room={code,host:peer.id,members:new Map(),phase:'lobby',winner:null};
      rooms.set(code,room);
    }else if(typeof request==='string'&&/^[A-Z0-9]{5}$/.test(request)){
      room=rooms.get(request);
    }
    if(!room||room.phase==='playing'||room.members.size>=roomCap){
      send(peer,['notice','That room is unavailable. Check the code or wait for the next round.']);return;
    }
    peer.name=cleanName(name)||'Boiler '+(room.members.size+1);
    peer.room=room;peer.pose=null;peer.role=null;peer.alive=true;peer.lastSwing=0;
    room.members.set(peer.id,peer);
    roster(room);
  }
  function start(peer){
    const room=peer.room;
    if(!room||peer.id!==room.host||room.phase==='playing')return;
    if(room.members.size<2){send(peer,['notice','At least two players are needed for a hammer round.']);return;}
    const players=[...room.members.values()],killer=players[randomInt(players.length)];
    for(const player of players){
      player.role=player===killer?'killer':'crew';player.alive=true;player.lastSwing=-Infinity;
    }
    room.phase='playing';room.winner=null;
    room.timer=setTimeout(()=>finish(room,'crew'),roundTime);
    room.timer.unref();
    roster(room);
  }
  function pose(peer,packet,time){
    const [,zone,x,y,z,heading]=packet;
    if(packet.length!==6||!zones.has(zone)||![x,y,z,heading].every(Number.isFinite)||
      Math.abs(x)>1200||y< -90||y>100||Math.abs(z)>600||Math.abs(heading)>Math.PI||time-peer.poseAt<90)return;
    const room=peer.room;
    const previousZone=peer.pose?.zone;
    peer.poseAt=time;
    peer.pose={zone,x,y,z,heading};
    for(const other of room.members.values()){
      if(other===peer)continue;
      if(zone!=='transition'&&other.pose?.zone===zone&&peer.alive){
        send(other,['pose',peer.id,x,y,z,heading,peer.color]);
      }else if(other.pose?.zone===previousZone)send(other,['left',peer.id]);
    }
  }
  function strike(peer,targetId,time){
    const room=peer.room;
    if(!room||room.phase!=='playing'||peer.role!=='killer'||!peer.alive||time-peer.lastSwing<2200)return;
    const target=room.members.get(targetId),from=peer.pose,to=target?.pose;
    if(!target||target===peer||!target.alive||!from||!to||from.zone==='transition'||from.zone!==to.zone||
      time-peer.poseAt>1200||time-target.poseAt>1200||
      Math.abs(from.y-to.y)>1.4||Math.hypot(from.x-to.x,from.z-to.z)>attackRange)return;
    peer.lastSwing=time;
    target.alive=false;
    for(const player of room.members.values()){
      if(player.pose?.zone===from.zone||player===peer||player===target)send(player,['hammer',peer.id,target.id]);
    }
    roster(room);
    if(![...room.members.values()].some(p=>p.role==='crew'&&p.alive))finish(room,'killer');
  }
  function receive(peer,data,binary){
    if(binary)return;
    const time=now();
    if(time-peer.windowAt>=1000){peer.windowAt=time;peer.messages=0;}
    if(++peer.messages>24){peer.socket.close(1008,'Rate limit');return;}
    let packet;
    try{packet=JSON.parse(data.toString());}catch{return;}
    if(!Array.isArray(packet))return;
    const [kind,value,name]=packet;
    if(kind==='create'||kind==='join'){join(peer,kind==='create'?'create':value,name);return;}
    if(kind==='leave'){leave(peer);return;}
    if(!peer.room)return;
    if(kind==='start'){start(peer);return;}
    if(kind==='pose'){pose(peer,packet,time);return;}
    if(kind==='hammer'&&typeof value==='string'){strike(peer,value,time);return;}
    if(kind==='chat'&&time-peer.chatAt>=chatInterval){
      const line=chatText(value);
      if(!line)return;
      peer.chatAt=time;
      for(const member of peer.room.members.values()){
        if(peer.room.phase!=='playing'||peer.alive||!member.alive)send(member,['chat',peer.name,line]);
      }
    }
  }
  wss.on('connection',socket=>{
    socket.on('error',()=>socket.terminate());
    if(clients.size>=64){socket.close(1013,'Test server full');return;}
    const peer={socket,id:randomUUID(),room:null,pose:null,poseAt:0,windowAt:0,messages:0,chatAt:-Infinity,color:randomInt(6)};
    clients.add(peer);
    send(peer,['hello',peer.id]);
    socket.on('message',(data,binary)=>receive(peer,data,binary));
    socket.on('close',()=>{leave(peer);clients.delete(peer);});
  });
}
