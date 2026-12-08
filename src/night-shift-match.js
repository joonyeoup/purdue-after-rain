import * as T from 'three';
import { person } from './people.js';
import { nightShiftMinPlayers,nightShiftMaxPlayers } from './night-shift-room-rules.js';

const jackets=['#957069','#7a97a3','#6e8169','#be9b68','#77648e','#a27458'];
const hammerMat=new T.MeshLambertMaterial({color:'#373f49'});
const gripMat=new T.MeshLambertMaterial({color:'#b07342'});
const handleGeometry=new T.CylinderGeometry(.028,.034,.61,8);
const headGeometry=new T.BoxGeometry(.28,.14,.15);

export function createNightShiftMatch({scene,avatar,position,zone,open,clear,blocked,working,launch,crossVent}){
  const get=id=>document.getElementById(id);
  const lobby=get('shift-lobby'),chat=get('shift-room-chat');
  const roomCode=get('shift-room-code'),nameInput=get('shift-room-name');
  const message=get('shift-room-message'),log=get('shift-room-log');
  const status=get('shift-match-status'),feedback=get('shift-match-feedback');
  const start=get('shift-room-start'),leave=get('shift-room-leave'),hammer=get('shift-hammer');
  const chatButton=get('shift-room-chat-button'),reportButton=get('shift-report-body');
  const meetingPanel=get('shift-meeting'),ballot=get('shift-ballot');
  const chatTitle=get('shift-room-chat-title'),chatClose=get('shift-chat-close');
  const peers=new Map(),swings=new Map(),bodies=new Map();
  let meeting,meetingPopup,closingMeeting,returning=false,ventRequest=null,reportRequest=null;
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
  function clearBodies(){
    for(const actor of bodies.values()){
      actor.model.removeFromParent();
      actor.dispose();
    }
    bodies.clear();
    reportButton.hidden=true;
  }
  function addBody(bodyId,x,y,z,heading,color){
    if(bodies.has(bodyId))return;
    const actor=person(jackets[color],'#bc8663',color);
    actor.model.name='Night Shift body';
    actor.model.position.set(x,y+.08,z);
    actor.model.rotation.set(0,heading,-Math.PI/2,'YXZ');
    actor.model.visible=false;
    scene.add(actor.model);
    bodies.set(bodyId,actor);
  }
  function clearPath(other){
    return [.25,.5,.75].every(t=>!blocked(
      T.MathUtils.lerp(position.x,other.x,t),T.MathUtils.lerp(position.z,other.z,t),position.y));
  }
  function nearbyBody(){
    if(room?.phase!=='playing'||!room.alive||working()||zone()==='transition')return null;
    let nearest=null,best=2;
    for(const [bodyId,{model}] of bodies){
      if(!model.visible)continue;
      const distance=Math.hypot(position.x-model.position.x,position.z-model.position.z);
      if(distance>=best||Math.abs(position.y-(model.position.y-.08))>.9||!clearPath(model.position))continue;
      nearest=bodyId;best=distance;
    }
    return nearest;
  }
  function report(){
    reportRequest=nearbyBody();
  }
  function sync(){
    const {code,count,phase,host,role,alive,winner,members=[]}=room??{};
    const waiting=get('shift-lobby-waiting');
    waiting.hidden=!room;
    get('shift-lobby-setup').hidden=Boolean(room);
    message.textContent=room?'Code '+code+' · '+count+' / '+nightShiftMaxPlayers+' players':'Create a room or enter a code to join one. You need at least '+nightShiftMinPlayers+' players.';
    get('shift-share-code').textContent=code??'';
    get('shift-lobby-hint').textContent=count<nightShiftMinPlayers?'Waiting for at least '+nightShiftMinPlayers+' players.':
      host?'Start when everyone is ready.':'The host will start the round.';
    get('shift-lobby-roster').replaceChildren(...members.map(([memberId,name])=>{
      const item=document.createElement('li');
      item.textContent=name+(memberId===id?' (you)':'');
      return item;
    }));
    document.body.classList.toggle('shift-eliminated',Boolean(room&&!alive));
    document.body.classList.toggle('shift-meeting',phase==='meeting');
    status.hidden=!room;
    status.textContent=phase==='playing'?(alive?(role==='killer'?'Impostor · Hammer equipped':'Crew · Survive the shift'):'You were eliminated'):
      phase==='meeting'?(alive?'Meeting · Vote for the impostor':'Meeting · Spectating'):
      phase==='ended'?(alive?'':'Eliminated · ')+(winner==='killer'?'Impostor won':'Crew won'):room?'Room '+code+' · Waiting for players':'';
    start.hidden=!host||!['lobby','ended'].includes(phase);
    start.disabled=count<nightShiftMinPlayers;
    leave.hidden=!room;
    chatButton.hidden=!room;
    hammer.hidden=phase!=='playing'||role!=='killer'||!alive;
  }
  function updateMeetingClock(){
    if(!meeting)return;
    const seconds=Math.max(0,Math.ceil((meeting.deadline-performance.now())/1000));
    const line=seconds+'s left · '+meeting.cast+' / '+meeting.candidates.length+' votes';
    const clock=get('shift-meeting-clock');
    if(clock.textContent!==line)clock.textContent=line;
  }
  function presentMeeting(victim,remaining,candidates,cast,ownVote,reporter){
    const first=!meeting;
    meeting={deadline:performance.now()+remaining,candidates,cast};
    clearTimeout(closingMeeting);
    meetingPanel.hidden=false;
    chatTitle.textContent='Elimination meeting';
    chatClose.hidden=true;
    get('shift-meeting-summary').textContent=victim+' was eliminated. '+reporter+' reported the body. '+(room.alive?
      ownVote?'Your vote is locked.':'Discuss and vote for the impostor.':'You’re spectating. Chat is visible to eliminated players.');
    ballot.replaceChildren();
    if(room.alive){
      for(const [value,label] of [...candidates.filter(([candidate])=>candidate!==id),['skip','Skip vote']]){
        const button=document.createElement('button');
        button.textContent=label;
        button.disabled=Boolean(ownVote);
        if(value===ownVote)button.setAttribute('aria-pressed','true');
        button.onclick=()=>{
          for(const option of ballot.children)option.disabled=true;
          send('vote',value);
        };
        ballot.append(button);
      }
    }
    updateMeetingClock();
    if(first)meetingPopup=setTimeout(()=>{
      if(!meeting||chat.open)return;
      for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
      open(chat);
    },740);
  }
  function resetMeeting(){
    clearTimeout(meetingPopup);
    clearTimeout(closingMeeting);
    meeting=null;
    meetingPanel.hidden=true;
    chatTitle.textContent='Night Shift room chat';
    chatClose.hidden=false;
  }
  function verdict(name,isImpostor){
    clearTimeout(meetingPopup);
    meeting=null;
    const line=name?name+' was voted out. '+(isImpostor?'The impostor was caught.':'They were crew.'):'No one was voted out.';
    note(line);
    ballot.replaceChildren();
    get('shift-meeting-summary').textContent=line;
    get('shift-meeting-clock').textContent='';
    chatClose.hidden=false;
    closingMeeting=setTimeout(()=>{chat.close();resetMeeting();},3200);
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
      const [code,phase,host,count,winner,role,alive,members]=args;
      const previous=room?.phase;
      room={code,phase,host,count,winner,role,alive,members};
      if(phase==='playing'&&['lobby','ended'].includes(previous)){
        lobby.close();
        chat.close();
        resetMeeting();
        clearPeers();
        clearBodies();
        previousZone=null;
        lastStrike=-Infinity;
        feedback.textContent='';
        launch(previous==='ended');
      }
      if(phase!=='playing'){ventRequest=null;reportRequest=null;reportButton.hidden=true;}
      if(phase==='meeting'||!alive)clear();
      if(phase==='ended'&&meeting)verdict(null,false);
      sync();
    }
    if(event==='vent')crossVent(args[0]);
    if(event==='return-to-lobby'){
      returning=true;
      clear();
      for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
      note(args[0]);
      setTimeout(()=>{
        const url=new URL(location.href);
        url.searchParams.set('night-shift','impostor-win');
        location.replace(url);
      },1600);
    }
    if(event==='body')addBody(...args);
    if(event==='clear-bodies')clearBodies();
    if(event==='meeting')presentMeeting(...args);
    if(event==='verdict')verdict(...args);
    if(event==='pose'){
      const [peerId,x,y,z,heading,color,isWorking]=args;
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
      peer.working=isWorking;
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
    if(socket)return;
    const endpoint=new URL('/night-shift-room',location.href);
    endpoint.protocol=location.protocol==='https:'?'wss:':'ws:';
    const connection=new WebSocket(endpoint);
    socket=connection;
    message.textContent='Connecting…';
    connection.addEventListener('open',()=>send(...request));
    connection.addEventListener('message',event=>handle(JSON.parse(event.data)));
    connection.addEventListener('close',()=>{
      socket=null;room=null;ventRequest=null;reportRequest=null;clearPeers();clearBodies();removeSwing(id);sync();
      resetMeeting();chat.close();log.replaceChildren();
      message.textContent='Disconnected. Create or join a room to reconnect.';
    });
  }
  function strike(){
    if(hammer.hidden||working()||performance.now()-lastStrike<2200)return;
    let target,best=2.4;
    for(const [peerId,{actor,downAt}] of peers){
      if(downAt)continue;
      const other=actor.model.position;
      const distance=Math.hypot(position.x-other.x,position.z-other.z);
      if(distance>=best||Math.abs(position.y-other.y)>.9)continue;
      if(clearPath(other)){target=peerId;best=distance;}
    }
    if(target)send('hammer',target);
    else note('Move closer to a crew member.');
  }
  function update(dt){
    if(!room)return;
    const time=performance.now(),here=zone();
    if(here!==previousZone){clearPeers();clearBodies();previousZone=here;lastPose=0;}
    updateMeetingClock();
    const onTask=room.phase==='playing'&&room.alive&&working();
    if(room.phase==='playing'&&time-lastPose>135){
      const heading=avatar.model.rotation.y;
      send('pose',here,position.x,position.y,position.z,Math.atan2(Math.sin(heading),Math.cos(heading)),onTask);
      if(ventRequest){send('vent',ventRequest);ventRequest=null;}
      if(reportRequest){
        if(bodies.has(reportRequest))send('report',reportRequest);
        reportRequest=null;
      }
      lastPose=time;
    }
    if(feedback.textContent&&time-lastFeedback>5000)feedback.textContent='';
    const hand=Math.sin(time*.007)*.10;
    for(const [peerId,{actor,target,heading,downAt,working:isWorking}] of peers){
      if(downAt&&time-downAt>730){removePeer(peerId);continue;}
      const moving=actor.model.position.distanceToSquared(target)>.01;
      actor.model.position.lerp(target,Math.min(1,dt*11));
      actor.model.rotation.y=heading;
      actor.model.rotation.z=downAt?Math.min(1,(time-downAt)/520)*1.37:0;
      actor.pose(time/1000,moving&&!downAt);
      if(isWorking&&!downAt)actor.gesture(-.72+hand,-.84-hand,.10,-.10);
    }
    for(const [bodyId,{model}] of bodies)model.visible=!peers.get(bodyId)?.downAt;
    reportButton.hidden=!nearbyBody();
    if(onTask)avatar.gesture(-.72+hand,-.84-hand,.10,-.10);
    for(const [peerId,{prop,actor,started}] of swings){
      const t=(time-started)/520;
      if(t>=1){removeSwing(peerId);continue;}
      prop.rotation.x=-.85+Math.sin(t*Math.PI)*2.25;
      actor.gesture(0,-1.85+Math.sin(t*Math.PI)*1.2,0,-.14);
    }
    avatar.model.rotation.z=localHitAt&&time-localHitAt<730?Math.sin((time-localHitAt)/730*Math.PI)*.24:0;
  }
  get('shift-room-button').onclick=()=>open(lobby);
  get('shift-beta').onclick=()=>open(lobby);
  lobby.addEventListener('close',()=>{
    if(!document.body.classList.contains('night-shift'))socket?.close();
  });
  chat.addEventListener('cancel',event=>{if(meeting)event.preventDefault();});
  get('shift-room-create').onclick=()=>connect('create');
  get('shift-room-join-form').onsubmit=event=>{
    event.preventDefault();
    connect('join');
  };
  start.onclick=()=>send('start');
  leave.onclick=()=>socket?.close();
  hammer.onclick=strike;
  reportButton.onclick=report;
  function showChat(){if(room)open(chat);}
  chatButton.onclick=showChat;
  get('shift-room-form').onsubmit=event=>{
    event.preventDefault();
    if(!get('shift-room-draft').value.trim())return;
    send('chat',get('shift-room-draft').value);
    get('shift-room-draft').value='';
  };
  sync();
  const url=new URL(location.href);
  if(url.searchParams.get('night-shift')==='impostor-win'){
    url.searchParams.delete('night-shift');
    history.replaceState(history.state,'',url);
    open(lobby);
    message.textContent='Impostor wins. Create or join a room to play again.';
  }
  return {update,strike,report,showChat,
    requestVent:destination=>{ventRequest=destination;},
    get canVent(){return room?.phase==='playing'&&room.role==='killer'&&room.alive;},
    get busy(){return returning||room?.phase==='meeting'||lobby.open||chat.open;},
    get isImpostor(){return room?.role==='killer'&&room.phase!=='lobby';},
    get eliminated(){return Boolean(room&&!room.alive);},
    debug:()=>room?{...room,peers:peers.size,bodies:bodies.size}:null};
}
