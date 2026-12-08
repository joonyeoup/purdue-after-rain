import { chatInterval,chatText,roomPayloadLimit } from '../src/chat-rules.js';
import { shiftVents,shiftVentRange } from '../src/night-shift-vents.js';
import { nightShiftMinPlayers,nightShiftMaxPlayers } from '../src/night-shift-room-rules.js';

const attackRange=2.4,reportRange=2,roundTime=8*60*1000,meetingTime=45_000;
const zones=new Set(['outdoors','transition','main','upper','third','basement','mechanical','brown','stewart','union','passage']);

function cleanName(name){
  return typeof name==='string'?name.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,22):'';
}

function randomInt(max){
  const sample=new Uint32Array(1),limit=2**32-(2**32%max);
  do{crypto.getRandomValues(sample);}while(sample[0]>=limit);
  return sample[0]%max;
}

export function createNightShiftRooms(now=Date.now){
  const rooms=new Map(), clients=new Set();
  function send(peer,packet){
    if(peer.socket.readyState!==1||(peer.socket.bufferedAmount??0)>=16000)return;
    try{peer.socket.send(JSON.stringify(packet));}catch{peer.socket.close(1011,'Connection lost');}
  }
  function broadcast(room,packet){
    for(const peer of room.members.values())send(peer,packet);
  }
  function roster(room){
    const members=[...room.members.values()].map(p=>[p.id,p.name]);
    for(const peer of room.members.values()){
      send(peer,['room',room.code,room.phase,peer.id===room.host,room.members.size,
        room.winner,peer.role,peer.alive,members]);
    }
  }
  function finish(room,winner){
    room.phase='ended';room.winner=winner;room.meeting=null;
    clearBodies(room);
    clearTimeout(room.timer);
    roster(room);
  }
  function checkParity(room){
    const living=[...room.members.values()].filter(p=>p.alive);
    if(living.length>2||!living.some(p=>p.role==='killer'))return false;
    finish(room,'killer');
    broadcast(room,['return-to-lobby','Impostor wins · At most two players remained.']);
    for(const member of room.members.values())member.room=null;
    room.members.clear();
    rooms.delete(room.code);
    return true;
  }
  function resume(room){
    room.phase='playing';
    room.deadline=now()+room.remaining;
    room.timer=setTimeout(()=>finish(room,'crew'),room.remaining);
    room.timer.unref?.();
    roster(room);
  }
  function sendBody(peer,body){
    const {id,x,y,z,heading,color}=body;
    send(peer,['body',id,x,y,z,heading,color]);
  }
  function clearBodies(room){
    if(!room.bodies.size)return;
    room.bodies.clear();
    broadcast(room,['clear-bodies']);
  }
  function reportBody(peer,bodyId,time){
    const room=peer.room,body=room.bodies.get(bodyId),pose=peer.pose;
    if(room.phase!=='playing'||!peer.alive||!body||!pose||pose.zone!==body.zone||
      time-peer.poseAt>1200||Math.abs(pose.y-body.y)>.9||Math.hypot(pose.x-body.x,pose.z-body.z)>reportRange)return;
    beginMeeting(room,body,peer);
  }
  function beginMeeting(room,target,reporter){
    clearTimeout(room.timer);
    room.remaining=Math.max(0,room.deadline-now());
    room.phase='meeting';
    clearBodies(room);
    room.meeting={victim:target.name,reporter:reporter.name,deadline:now()+meetingTime,votes:new Map()};
    room.timer=setTimeout(()=>resolveMeeting(room),meetingTime);
    room.timer.unref?.();
    roster(room);
    updateMeeting(room);
  }
  function updateMeeting(room){
    const {victim,reporter,deadline,votes}=room.meeting;
    const candidates=[...room.members.values()].filter(p=>p.alive).map(p=>[p.id,p.name]);
    if(votes.size>=candidates.length){resolveMeeting(room);return;}
    for(const peer of room.members.values()){
      send(peer,['meeting',victim,Math.max(0,deadline-now()),candidates,votes.size,votes.get(peer.id)??null,reporter]);
    }
  }
  function resolveMeeting(room){
    if(!room.meeting)return;
    clearTimeout(room.timer);
    const counts=new Map();
    for(const vote of room.meeting.votes.values())counts.set(vote,(counts.get(vote)??0)+1);
    const ranked=[...counts].sort((a,b)=>b[1]-a[1]);
    const [choice,top]=ranked[0]??['skip',0];
    const ejected=top>(ranked[1]?.[1]??0)&&choice!=='skip'?room.members.get(choice):null;
    if(ejected)ejected.alive=false;
    room.meeting=null;
    broadcast(room,['verdict',ejected?.name??null,ejected?.role==='killer']);
    if(ejected)broadcast(room,['left',ejected.id]);
    if(ejected?.role==='killer')finish(room,'crew');
    else if(!checkParity(room))resume(room);
  }
  function vote(peer,choice){
    const room=peer.room;
    if(!room.meeting||!peer.alive||room.meeting.votes.has(peer.id)||choice===peer.id)return;
    if(choice!=='skip'&&!room.members.get(choice)?.alive)return;
    room.meeting.votes.set(peer.id,choice);
    updateMeeting(room);
  }
  function leave(peer){
    const room=peer.room;
    if(!room)return;
    room.members.delete(peer.id);peer.room=null;
    if(!room.members.size){clearTimeout(room.timer);rooms.delete(room.code);return;}
    if(peer.id===room.host)room.host=room.members.keys().next().value;
    broadcast(room,['left',peer.id]);
    if(room.phase==='playing'||room.phase==='meeting'){
      if(peer.role==='killer'){finish(room,'crew');return;}
      if(checkParity(room))return;
    }
    roster(room);
    if(room.meeting){
      for(const [voter,choice] of room.meeting.votes){
        if(voter===peer.id||choice===peer.id)room.meeting.votes.delete(voter);
      }
      updateMeeting(room);
    }
  }
  function join(peer,request,name){
    if(peer.room){send(peer,['notice','Leave your current room first.']);return;}
    let room;
    if(request==='create'){
      if(rooms.size>=24){send(peer,['notice','All test rooms are in use.']);return;}
      let code;
      do{code=randomInt(0,36**5).toString(36).toUpperCase().padStart(5,'0');}while(rooms.has(code));
      room={code,host:peer.id,members:new Map(),bodies:new Map(),phase:'lobby',winner:null};
      rooms.set(code,room);
    }else if(typeof request==='string'&&/^[A-Z0-9]{5}$/.test(request)){
      room=rooms.get(request);
    }
    if(!room||!['lobby','ended'].includes(room.phase)||room.members.size>=nightShiftMaxPlayers){
      send(peer,['notice','That room is unavailable. Check the code or wait for the next round.']);return;
    }
    const base=cleanName(name)||'Boiler';
    peer.name=base;
    for(let suffix=2;[...room.members.values()].some(p=>p.name.toLowerCase()===peer.name.toLowerCase());suffix++){
      peer.name=base+' '+suffix;
    }
    peer.room=room;peer.pose=null;peer.role=null;peer.alive=true;peer.lastSwing=0;
    room.members.set(peer.id,peer);
    roster(room);
  }
  function start(peer){
    const room=peer.room;
    if(!room||peer.id!==room.host||!['lobby','ended'].includes(room.phase))return;
    if(room.members.size<nightShiftMinPlayers){send(peer,['notice','At least '+nightShiftMinPlayers+' players are needed.']);return;}
    const players=[...room.members.values()],killer=players[randomInt(players.length)];
    for(const player of players){
      player.role=player===killer?'killer':'crew';player.alive=true;player.lastSwing=-Infinity;player.lastVent=-Infinity;player.pose=null;
    }
    room.winner=null;room.remaining=roundTime;
    resume(room);
  }
  function pose(peer,packet,time){
    const [,zone,x,y,z,heading,working=false]=packet;
    if(peer.room.phase!=='playing'||(packet.length!==6&&packet.length!==7)||typeof working!=='boolean'||!zones.has(zone)||![x,y,z,heading].every(Number.isFinite)||
      Math.abs(x)>1200||y< -90||y>100||Math.abs(z)>600||Math.abs(heading)>Math.PI||time-peer.poseAt<90)return;
    const room=peer.room;
    const previousZone=peer.pose?.zone;
    peer.poseAt=time;
    peer.pose={zone,x,y,z,heading};
    if(zone!==previousZone){
      for(const body of room.bodies.values())if(body.zone===zone)sendBody(peer,body);
    }
    for(const other of room.members.values()){
      if(other===peer)continue;
      if(zone!=='transition'&&other.pose?.zone===zone&&peer.alive){
        send(other,['pose',peer.id,x,y,z,heading,peer.color,working]);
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
    if(checkParity(room))return;
    const body={...to,id:target.id,name:target.name,color:target.color};
    room.bodies.set(body.id,body);
    for(const player of room.members.values())if(player.pose?.zone===body.zone)sendBody(player,body);
    roster(room);
  }
  function useVent(peer,destination,time){
    const room=peer.room,pose=peer.pose;
    if(room.phase!=='playing'||peer.role!=='killer'||!peer.alive||!pose||
      time-peer.poseAt>1200||time-peer.lastVent<1800)return;
    const origin=shiftVents.find(vent=>vent.zone===pose.zone);
    if(!origin||origin.zone===destination||!shiftVents.some(vent=>vent.zone===destination))return;
    if(Math.hypot(pose.x-origin.at[0],pose.z-origin.at[1])>shiftVentRange)return;
    peer.lastVent=time;
    peer.pose=null;
    broadcast(room,['left',peer.id]);
    send(peer,['vent',destination]);
  }
  function receive(peer,data){
    if(typeof data!=='string'||data.length>roomPayloadLimit)return;
    const time=now();
    if(time-peer.windowAt>=1000){peer.windowAt=time;peer.messages=0;}
    if(++peer.messages>24){peer.socket.close(1008,'Rate limit');return;}
    let packet;
    try{packet=JSON.parse(data);}catch{return;}
    if(!Array.isArray(packet))return;
    const [kind,value,name]=packet;
    if(kind==='create'||kind==='join'){join(peer,kind==='create'?'create':value,name);return;}
    if(kind==='leave'){leave(peer);return;}
    if(!peer.room)return;
    if(kind==='start'){start(peer);return;}
    if(kind==='vent'&&typeof value==='string'){useVent(peer,value,time);return;}
    if(kind==='report'&&typeof value==='string'){reportBody(peer,value,time);return;}
    if(kind==='vote'&&typeof value==='string'){vote(peer,value);return;}
    if(kind==='pose'){pose(peer,packet,time);return;}
    if(kind==='hammer'&&typeof value==='string'){strike(peer,value,time);return;}
    if(kind==='chat'&&time-peer.chatAt>=chatInterval){
      const line=chatText(value);
      if(!line)return;
      peer.chatAt=time;
      for(const member of peer.room.members.values()){
        if(!['playing','meeting'].includes(peer.room.phase)||peer.alive===member.alive)send(member,['chat',peer.name,line]);
      }
    }
  }
  function connect(socket){
    socket.addEventListener('error',()=>socket.close(1011,'Connection lost'));
    if(clients.size>=64){socket.close(1013,'Test server full');return;}
    const peer={socket,id:crypto.randomUUID(),room:null,pose:null,poseAt:0,windowAt:0,messages:0,chatAt:-Infinity,color:randomInt(6)};
    clients.add(peer);
    send(peer,['hello',peer.id]);
    socket.addEventListener('message',event=>receive(peer,event.data));
    socket.addEventListener('close',()=>{leave(peer);clients.delete(peer);});
  }
  return {connect};
}
