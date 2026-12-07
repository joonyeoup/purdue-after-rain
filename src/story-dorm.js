import * as T from 'three';
import { landmarkBuilder } from './landmark-builder.js';
import { person } from './people.js';
import { dormBoxIds, neighborRoomIds, roommateIsFollowing } from './story-chapter-one.js';
import { storyDormProfile } from './story-dorm-floors.js';
import { bgrGroupmate } from './story-orientation.js';
import { storyCompanion } from './story-companion.js';
import { buildStoryDormWing } from './story-dorm-wing.js';

const ownRoom={left:-4.2,right:4.2,front:-5.5,back:1.8};
const hall={left:-8.1,right:8.1,front:1.8,back:4.75};
const neighbors=[
  {id:neighborRoomIds[0],x:-6.15,accent:'#4b8485',title:'The music room',
    resident:'Jordan',jacket:'#526b9a',skin:'#b57b59',style:11,
    details:'A guitar case leans against the desk. Someone has taped a flyer for an open mic to the wall.',
    topics:[
      ['Ask about the guitar','My brother gave me that guitar case before I left. I’m practicing three songs for the open mic. One of them is almost ready.'],
      ['Ask how move-in is going','The person across the hall helped me get my amp upstairs. I promised I’d help them find a practice room after lunch.'],
    ]},
  {id:neighborRoomIds[1],x:6.15,accent:'#885d84',title:'The game room',
    resident:'Casey',jacket:'#937043',skin:'#795540',style:18,
    details:'There’s a controller on the rug and a whiteboard already covered with Mario Kart scores.',
    topics:[
      ['Ask about the scoreboard','The Mario Kart scores are from my last night at home. My little sister still texts me to ask if I’ve beaten her time.'],
      ['Ask how move-in is going','I unpacked the controllers before the sheets. It got people to stop by, but now I need to make the bed.'],
    ]},
];
const boxSpecs=[
  {id:dormBoxIds[0],title:'Books',x:-1.23,z:-.54,color:'#c8a66f',tape:'#867158'},
  {id:dormBoxIds[1],title:'Bedding',x:.32,z:-1.59,color:'#b68e61',tape:'#8399a6'},
  {id:dormBoxIds[2],title:'Supplies',x:1.12,z:.03,color:'#c89967',tape:'#a76a54'},
];
const bay={x:0,z:-4.45};
const roomDoor={x:0,z:1.76};
const lobbyDoor={x:0,z:4.36};
const floorPanel={x:-3.1,z:4.36};
const accents=['#ad8259','#62838c','#9b6b65','#7d8769','#837385'];
const within=(x,z,r,pad=.20)=>x>r.left+pad&&x<r.right-pad&&z>r.front+pad&&z<r.back-pad;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

export function createStoryDorm({dorm,avatar,roommates,moveIn,open,leave,clear}){
  const profile=storyDormProfile(dorm);
  const homeSection=profile.sections[0];
  const homeFloor=3;
  const roommate=roommates[0];
  const triple=roommates.length===2;
  let currentSection=homeSection,currentFloor=homeFloor;
  const atHome=()=>currentSection===homeSection&&currentFloor===homeFloor;
  const floorLabel=()=>currentSection.name===dorm?'Floor '+currentFloor:currentSection.name+' · Floor '+currentFloor;
  const doorNumber=(room,floor=currentFloor)=>String(floor)+room.id.slice(1);
  const interior=new T.Scene();
  interior.background=new T.Color('#131a22');
  const camera=new T.OrthographicCamera(-7,7,5,-5,.1,65);
  const light=new T.DirectionalLight('#fff0cc',2.15);
  light.position.set(-4,10,6);
  interior.add(light,new T.HemisphereLight('#f3f6ff','#83716a',2.0));
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const structure=landmarkBuilder(interior,{x:0,y:0,z:0},material);
  const corridor=landmarkBuilder(interior,{x:0,y:0,z:0},material);
  const solids=[];
  const accent=accents[[...dorm].reduce((sum,c)=>sum+c.charCodeAt(0),0)%accents.length];
  const player={x:0,z:.91,yaw:Math.PI};
  const target=new T.Vector3(0,0,-1.95);
  const openedByFloor=new Map();
  function opened(){
    const key=currentSection.name+'/'+currentFloor;
    if(!openedByFloor.has(key))openedByFloor.set(key,new Set());
    return openedByFloor.get(key);
  }
  let active=false,held=null,walk=0,notice='',noticeLeft=0,action=null,nearRoom=null,furnishedWingRoom=null;

  const panel=document.getElementById('story-dorm-panel');
  const entrance=document.getElementById('story-dorm-entrance');
  const name=document.getElementById('story-dorm-name');
  const floorName=document.getElementById('story-dorm-floor');
  const task=document.getElementById('story-dorm-task');
  const progress=document.getElementById('story-dorm-progress');
  const message=document.getElementById('story-dorm-message');
  const button=document.getElementById('story-dorm-interact');
  const buttonText=document.getElementById('story-dorm-interact-text');
  const dialog=document.getElementById('story-scene');
  const dialogTitle=document.getElementById('story-scene-title');
  const dialogWhen=document.getElementById('story-scene-when');
  const dialogLine=document.getElementById('story-scene-line');
  const choices=document.getElementById('story-scene-choices');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};

  function floor(builder,x,z,w,d,color){
    builder.box(w,.20,d,x,-.10,z,color);
  }
  function solid(builder,w,h,d,x,y,z,color){
    solids.push({left:x-w/2,right:x+w/2,front:z-d/2,back:z+d/2});
    builder.box(w,h,d,x,y,z,color);
  }
  function bed(builder,x,z,color,upperColor){
    solid(builder,1.52,.37,2.53,x,.20,z,'#745949');
    builder.box(1.49,.21,2.48,x,.48,z,'#e7e2cb');
    builder.box(1.49,.11,1.70,x,.64,z+.32,color);
    builder.box(1.36,.11,.42,x,.65,z-.91,'#f6efe7');
    builder.box(1.52,.86,.12,x,.42,z-1.29,'#664d42');
    builder.box(1.52,.13,.14,x,.77,z-1.29,'#8e6d55');
    if(upperColor){
      for(const dx of [-.70,.70])for(const dz of [-1.19,1.19]){
        builder.box(.085,1.56,.085,x+dx,.80,z+dz,'#775a45');
      }
      builder.box(1.52,.12,2.53,x,1.37,z,'#88634c');
      builder.box(1.45,.15,2.43,x,1.50,z,'#eee7d5');
      builder.box(1.45,.09,1.68,x,1.61,z+.32,upperColor);
      builder.box(1.39,.10,.41,x,1.62,z-.91,'#f4eddf');
      builder.box(.06,.22,1.29,x-.70,1.70,z+.36,'#775a45');
      for(const dx of [-.69,-.32])builder.box(.05,1.34,.08,x+dx,.69,z+1.27,'#775a45');
      for(const y of [.26,.51,.76,1.01,1.26])builder.box(.42,.047,.08,x-.51,y,z+1.27,'#a38263');
    }
  }
  function desk(builder,x,z,wood){
    solid(builder,1.48,.76,.68,x,.39,z,wood);
    builder.box(1.55,.085,.72,x,.81,z,'#b6855f');
  }
  function deskBelongings(builder,x,z){
    builder.box(.48,.32,.06,x-.29,1.04,z-.19,'#37414b');
    builder.box(.41,.25,.015,x-.29,1.04,z-.153,'#648f9b');
    builder.box(.22,.08,.24,x+.49,.90,z+.01,'#d5a463');
    builder.box(.10,.32,.10,x+.50,1.06,z-.16,'#4e4f52');
    builder.box(.30,.16,.26,x+.50,1.25,z-.10,'#f1c47e');
  }
  function edgeWalls(builder,x,z,w,d){
    for(const side of [-1,1])builder.box(.13,1.20,d,x+side*w/2,.57,z,'#9c8878');
    builder.box(w,1.58,.16,x,.77,z-d/2,'#cebda7');
    builder.box(w,.075,.19,x,1.56,z-d/2,'#8c7b70');
  }
  function gate(builder,x,z){
    for(const side of [-1,1]){
      builder.box(.12,.80,.19,x+side*.70,.38,z,'#8f6d53');
      builder.box(.18,.045,.26,x+side*.70,.79,z,'#e8bf7d');
    }
    builder.box(1.26,.025,.50,x,.014,z,'#a78152');
  }
  function sign(text,x,y,z,width,height,colors=['#243440','#ffe4aa'],resolution=384){
    const canvas=document.createElement('canvas');
    canvas.width=resolution;canvas.height=resolution/4;
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
    mesh.position.set(x,y,z);
    writeSign(mesh,text,colors);
    return mesh;
  }
  function writeSign(mesh,text,colors=['#243440','#ffe4aa']){
    const texture=mesh.material.map,canvas=texture.image;
    const ctx=canvas.getContext('2d');
    ctx.setTransform(canvas.width/384,0,0,canvas.height/96,0,0);
    ctx.fillStyle=colors[0];ctx.fillRect(0,0,384,96);
    ctx.strokeStyle=colors[1];ctx.lineWidth=3;ctx.strokeRect(5,5,374,86);
    ctx.fillStyle=colors[1];ctx.font='700 41px system-ui, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,192,49,350);
    texture.needsUpdate=true;
  }

  floor(structure,0,-1.85,8.4,7.3,'#ad896d');
  for(let i=0;i<14;i++)structure.box(8.4,.008,.016,0,.006,-5.28+i*.50,'#98755f');
  edgeWalls(structure,0,-1.85,8.4,7.3);
  for(const side of [-1,1]){
    structure.box(3.54,.42,.13,side*2.43,.19,1.8,'#aa9180');
    structure.box(3.48,.038,.15,side*2.43,.41,1.8,'#806c61');
  }
  gate(structure,0,1.8);
  structure.box(2.95,1.12,.045,0,1.49,-5.39,'#6b8ea4');
  structure.box(3.08,.11,.14,0,1.03,-5.37,'#eee1c9');
  for(const x of [-1.48,0,1.48])structure.box(.08,1.13,.10,x,1.50,-5.37,'#eee1c9');
  for(const x of [-1.55,1.55])structure.box(.37,1.24,.10,x,1.52,-5.31,accent);
  structure.box(1.01,.70,.038,-2.58,1.55,-5.38,'#c6a766');
  structure.box(.36,.47,.045,-2.76,1.55,-5.35,'#eee6d7');
  structure.box(.45,.25,.05,-2.39,1.47,-5.35,'#7d9691');
  bed(structure,-3,-3.58,accent);
  bed(structure,3,-3.58,'#6e8292',triple?'#b78467':undefined);
  const homeDesks=[[-3.03,.45],[3.03,.45]];
  if(triple)homeDesks.push([3.32,-1.61]);
  else solid(structure,.78,.98,.65,3.53,.49,-1.66,'#8b7159');
  for(const [x,z] of homeDesks){
    desk(structure,x,z,'#956e52');
    deskBelongings(structure,x,z);
  }
  structure.box(1.52,.027,1.16,-1.94,.026,.63,'#677c78');
  structure.box(.43,.09,.34,-1.89,.10,.47,'#877083',0,.28);
  structure.box(.30,.08,.17,-1.57,.09,.80,'#b5aba0',0,-.24);
  structure.box(.24,.10,.49,2.45,.095,-1.12,'#655748',0,.33);
  structure.box(.36,.08,.27,1.93,.087,-1.31,'#9d837c',0,-.44);
  structure.box(.76,.25,.52,-3.28,.15,-1.65,'#535966',0,-.08);
  structure.box(2.84,.034,1.17,bay.x,.022,bay.z,'#7c8a66');
  structure.box(2.65,.038,.025,bay.x,.044,bay.z+.46,'#e1bf78');
  for(const x of [-.92,0,.92])structure.box(.55,.038,.025,x,.047,bay.z-.47,'#dfc182');
  const roomModel=structure.finish(dorm+(triple?' triple room':' double room'));
  const baySign=sign('BOX STORAGE',0,.77,-5.27,1.58,.39);
  roomModel.add(baySign);

  floor(corridor,0,3.26,16.2,2.92,'#65717a');
  corridor.box(15.94,.023,1.30,0,.021,3.29,'#90866d');
  corridor.box(16.18,.18,.13,0,.073,4.74,'#776c62');
  gate(corridor,0,4.65);
  corridor.box(1.28,.73,.14,0,.38,4.72,'#526c6d');
  corridor.box(1.2,.58,.14,floorPanel.x,.32,4.72,'#586d78');
  const neighborScenes=neighbors.map(room=>{
    const {x,accent:color,id}=room;
    floor(corridor,x,-.80,3.9,5.20,'#9d7e6c');
    edgeWalls(corridor,x,-.80,3.90,5.20);
    for(const side of [-1,1])corridor.box(1.25,.46,.15,x+side*1.33,.22,1.8,'#ae9480');
    gate(corridor,x,1.8);
    bed(corridor,x+(x<0?-.9:.9),-1.90,'#858687');
    const deskX=x+(x<0?.97:-.97);
    desk(corridor,deskX,-.88,'#8b684f');

    const belongings=landmarkBuilder(interior,{x:0,y:0,z:0},material);
    deskBelongings(belongings,deskX,-.88);
    belongings.box(1.52,.028,.97,x,.028,.64,color);
    if(id==='312'){
      belongings.box(.30,.75,.17,x+.92,.48,-2.41,'#633f37',0,.25);
      belongings.box(.11,.41,.12,x+.92,.91,-2.40,'#54443d',0,.25);
      belongings.box(.75,.54,.045,x+.77,1.18,-3.28,'#d6a06e');
    }else{
      belongings.box(1.10,.56,.044,x-.72,1.20,-3.28,'#d5dbd8');
      for(const offset of [.02,.19,.36])belongings.box(.59,.025,.048,x-.74,1.03+offset,-3.25,color);
      belongings.box(.39,.07,.22,x+.23,.084,.61,'#4c444b',0,.43);
    }
    const actor=person(room.jacket,room.skin,room.style);
    actor.model.name=room.resident;
    actor.model.position.set(x,.02,-1.64);
    actor.model.rotation.y=x<0?.28:-.28;
    actor.pose(0,false);
    const model=belongings.finish(room.title+' belongings');
    model.add(actor.model);
    return {room,model,sign:sign('',x,.72,1.83,1.44,.26)};
  });
  const hallModel=corridor.finish(dorm+' hall and neighbors');
  for(const scene of neighborScenes)hallModel.add(scene.model,scene.sign);
  const wing=buildStoryDormWing(interior,material,profile,{dorm,hall,sign,writeSign});
  hallModel.add(wing.model);
  const chris=person(bgrGroupmate.jacket,bgrGroupmate.skin,bgrGroupmate.style);
  chris.model.name=bgrGroupmate.name;
  chris.model.position.set(1.95,.02,4.12);
  chris.model.rotation.y=-2.45;
  chris.pose(0,false);
  hallModel.add(chris.model);
  let occupiedNeighbor=neighbors[0];
  function syncNeighborRooms(){
    const sectionIndex=profile.sections.indexOf(currentSection);
    occupiedNeighbor=neighbors[(currentFloor-1+sectionIndex)%neighbors.length];
    wing.refresh(currentFloor,sectionIndex);
    for(const {room,model,sign:plaque} of neighborScenes){
      const occupied=room===occupiedNeighbor;
      model.visible=occupied;
      writeSign(plaque,doorNumber(room)+(occupied?' · OCCUPIED':' · VACANT'),
        occupied?['#294743','#e3e7bc']:['#37414a','#e2e2e2']);
    }
  }
  hallModel.add(sign('LOBBY / OUTSIDE',0,.61,4.60,1.51,.33));
  hallModel.add(sign('FLOORS',floorPanel.x,.54,4.60,1.10,.28));
  const hallWallBuilder=landmarkBuilder(interior,{x:0,y:0,z:0},material);
  hallWallBuilder.box(8.36,.52,.14,0,.25,1.8,'#aa9180');
  hallWallBuilder.box(8.36,.045,.18,0,.51,1.8,'#806c61');
  const hallWall=hallWallBuilder.finish('Corridor partition');

  const cartonModels=boxSpecs.map(spec=>{
    const b=landmarkBuilder(interior,{x:spec.x,y:0,z:spec.z},material);
    b.box(.62,.52,.52,0,.27,0,spec.color);
    b.box(.10,.011,.53,0,.535,0,spec.tape);
    b.box(.10,.40,.012,0,.34,.262,spec.tape);
    b.box(.21,.104,.018,.16,.29,.263,'#f4e5c2');
    b.box(.40,.016,.018,0,.075,.262,'#866342');
    return {...spec,model:b.finish(spec.title+' carton')};
  });
  const roommateActors=roommates.map((resident,i)=>{
    const actor=person(resident.jacket,resident.skin,resident.style);
    actor.model.name=resident.name;
    actor.model.position.set(i===0?1.99:-1.99,.02,-4.55);
    actor.model.rotation.y=i===0?-.52:.52;
    actor.pose(0,false);
    interior.add(actor.model);
    return actor;
  });

  const follower=storyCompanion(roommateActors[0],()=>.025,.90);
  let wasFollowing=false;

  function clearBoxes(){return moveIn.progress().boxes.length===dormBoxIds.length;}
  function canTour(){return moveIn.progress().hallChoice==='explore';}
  function hallIsOpen(){return moveIn.progress().hallChoice!==null;}
  function say(text){notice=text;noticeLeft=4.5;}
  function syncCartons(){
    const {boxes}=moveIn.progress();
    for(const [i,carton] of cartonModels.entries()){
      carton.model.rotation.y=0;
      if(boxes.includes(carton.id))carton.model.position.set(bay.x+(i-1)*.87,.018,bay.z);
      else carton.model.position.set(carton.x,0,carton.z);
    }
  }
  function enter(fromOutside=false){
    active=true;held=null;action=null;nearRoom=null;
    currentSection=homeSection;currentFloor=homeFloor;
    for(const id of moveIn.progress().visited)opened().add(id);
    syncNeighborRooms();
    syncCartons();
    const atLobby=fromOutside&&hallIsOpen();
    player.x=0;player.z=atLobby?3.81:.91;player.yaw=Math.PI;
    target.set(0,0,atLobby?2.34:-1.96);
    follower.reset(player.x,player.z,player.yaw);
    wasFollowing=roommateIsFollowing(moveIn.progress());
    avatar.model.rotation.set(0,Math.PI,0);
    avatar.model.position.set(player.x,.035,player.z);avatar.model.visible=true;
    interior.add(avatar.model);
    document.body.classList.add('story-dorm');
    panel.hidden=false;
    entrance.hidden=true;
    name.textContent=dorm;
    say(clearBoxes()?'Your boxes are stored.':roommates.map(resident=>resident.name).join(' and ')+
      ': Let’s put these boxes on the mat by the window.');
    updateHud();
  }
  function exit(){
    active=false;
    panel.hidden=true;
    document.body.classList.remove('story-dorm');
  }
  function hasPassage(x,z,center){return Math.abs(x-center)<.56&&Math.abs(z-roomDoor.z)<.36;}
  function blocked(x,z){
    const inMain=atHome()&&(within(x,z,ownRoom)||(hallIsOpen()&&hasPassage(x,z,0)));
    const doors=opened();
    const inNeighbor=neighbors.some(room=>doors.has(room.id)&&(hasPassage(x,z,room.x)||
      within(x,z,{left:room.x-1.95,right:room.x+1.95,front:-3.4,back:1.8})));
    const extendedRoom=wing.rooms.find(room=>!room.locked&&doors.has(room.id)&&(
      (Math.abs(x-room.x)<.45&&Math.abs(z-room.z)<.32)||within(x,z,room.bounds)));
    if(!inMain&&!inNeighbor&&!extendedRoom&&!(hallIsOpen()&&within(x,z,wing.ends)))return true;
    if(extendedRoom&&wing.blockedByFurniture(extendedRoom,x,z))return true;
    if(solids.some(r=>x>=r.left-.17&&x<=r.right+.17&&z>=r.front-.17&&z<=r.back+.17))return true;
    return atHome()&&cartonModels.some(carton=>carton!==held&&Math.abs(carton.model.position.x-x)<.43&&Math.abs(carton.model.position.z-z)<.39);
  }
  function showChoice(){
    if(!clearBoxes()||hallIsOpen())return;
    dialogTitle.textContent=roommate.name;
    dialogWhen.textContent=dorm+' · Move-in day';
    dialogLine.textContent='That’s the last box. Someone down the hall is getting settled, and there’s a vacant room you can look around. Want to go explore?';
    choices.classList.remove('story-floor-options');
    choices.replaceChildren();
    for(const [value,label] of [['explore','Explore the hall'],['stay','Stay in your room']]){
      const option=document.createElement('button');
      option.type='button';option.textContent=label;
      if(value==='explore')option.className='primary';
      option.onclick=()=>{
        moveIn.choose(value);
        dialog.close();
        clear();
        say(value==='explore'?'The door is open. Walk into the hall to visit a neighbor or look inside the vacant room.':'Take your time. Walk through your doorway when you’re ready to explore.');
        updateHud();
      };
      choices.append(option);
    }
    if(moveIn.progress().lunch===null){
      const talk=document.createElement('button');
      talk.type='button';
      talk.textContent='Talk to '+roommate.name;
      talk.onclick=()=>moveIn.introduce();
      choices.append(talk);
    }
    clear();
    open(dialog);
  }
  function showFloorPicker(){
    dialogTitle.textContent='Choose a floor';
    dialogWhen.textContent=dorm+' · '+floorLabel();
    dialogLine.textContent=(profile.note??'The floor ranges follow the published building sections.')+' Room counts are estimates, and door numbers are for the game.';
    choices.classList.add('story-floor-options');
    choices.replaceChildren();
    for(const section of profile.sections){
      const group=document.createElement('fieldset'),label=document.createElement('legend');
      label.textContent=section.name;
      group.append(label);
      for(const floor of section.floors){
        const option=document.createElement('button');
        option.type='button';
        const numbers=neighbors.map(room=>doorNumber(room,floor));
        const heading=document.createElement('span'),roomNumbers=document.createElement('small');
        heading.textContent='Floor '+floor;
        roomNumbers.textContent=numbers.join(' / ');
        heading.textContent+=' · '+(wing.rooms.length+neighbors.length)+' neighbor doors';
        option.append(heading,roomNumbers);
        option.setAttribute('aria-label',section.name+' · Floor '+floor+' · Rooms '+numbers.join(' and '));
        if(section===currentSection&&floor===currentFloor)option.setAttribute('aria-current','true');
        option.onclick=()=>{
          currentSection=section;currentFloor=floor;
          nearRoom=null;
          player.x=floorPanel.x;player.z=3.82;
          syncNeighborRooms();
          dialog.close();
          say(floorLabel()+(atHome()?' · Your room is on this floor.':' · Explore the occupied and vacant rooms on this floor.'));
          updateHud();
        };
        group.append(option);
      }
      choices.append(group);
    }
    const reference=document.createElement('a');
    reference.href=profile.source;reference.target='_blank';reference.rel='noopener noreferrer';
    reference.className='story-note';
    reference.textContent='Residence reference';
    choices.append(reference);
    clear();
    open(dialog);
  }
  function showNeighbor(room){
    const {name,title,line,question,reply}=room.neighbor;
    dialogTitle.textContent=name;
    dialogWhen.textContent=title+' · Room '+wing.number(room,currentFloor);
    dialogLine.textContent=line;
    choices.classList.remove('story-floor-options');
    const followUp=document.createElement('button'),leaveChat=document.createElement('button');
    followUp.type=leaveChat.type='button';
    followUp.className='primary';
    followUp.textContent=question;
    leaveChat.textContent='Say goodbye';
    followUp.onclick=()=>{
      dialogLine.textContent=reply;
      leaveChat.focus();
      followUp.remove();
    };
    leaveChat.onclick=()=>dialog.close();
    choices.replaceChildren(followUp,leaveChat);
    clear();
    open(dialog);
  }

  function showTourNeighbor(room){
    dialogTitle.textContent=room.resident;
    dialogWhen.textContent=room.title+' · Room '+doorNumber(room);
    dialogLine.textContent='Hey, welcome to the floor. '+room.details;
    choices.classList.remove('story-floor-options');
    choices.replaceChildren();
    function topic(label,reply,saveTip=false){
      const option=document.createElement('button');
      option.type='button';
      option.textContent=label;
      option.onclick=()=>{
        dialogLine.textContent=reply;
        if(saveTip)moveIn.rememberFordTip();
      };
      choices.append(option);
    }
    for(const [label,reply] of room.topics)topic(label,reply);
    topic('Ask where to get lunch','Try Ford Dining Court on West Stadium Avenue, near Cary Quad. I’d ask your roommate if they want to meet you there.',true);
    const goodbye=document.createElement('button');
    goodbye.type='button';
    goodbye.textContent='Say goodbye';
    goodbye.onclick=()=>dialog.close();
    choices.append(goodbye);
    clear();
    open(dialog);
  }

  function findAction(){
    if(held)return distance(player,bay)<1.55?{type:'store',label:'Set down '+held.title.toLowerCase()}:null;
    if(!clearBoxes()){
      let nearest=null,best=1.29;
      for(const carton of cartonModels){
        if(moveIn.progress().boxes.includes(carton.id))continue;
        const d=distance(player,carton.model.position);
        if(d<best){best=d;nearest=carton;}
      }
      return nearest?{type:'pickup',label:'Pick up '+nearest.title.toLowerCase(),carton:nearest}:null;
    }
    const week=moveIn.progress();
    if(atHome()&&week.bgr==='nap'&&!week.bgrDone&&distance(player,{x:-1.58,z:-3.36})<1.45){
      return {type:'nap',label:'Take a nap'};
    }
    if(atHome()&&week.lunch===null&&distance(player,roommateActors[0].model.position)<1.60){
      return {type:'talk-to-roommate',label:'Talk to '+roommate.name};
    }
    if(!hallIsOpen())return distance(player,roomDoor)<1.38?{type:'decide',label:'Talk about exploring the hall'}:null;
    if(distance(player,lobbyDoor)<1.02)return {type:'exit',label:'Go outside'};
    if(distance(player,floorPanel)<1.15)return {type:'floor',label:'Choose a floor'};
    if(atHome()&&player.z>2&&distance(player,chris.model.position)<1.24)return {type:'talk-to-chris',label:'Talk to Chris'};
    const doors=opened();
    for(const room of neighbors){
      if(player.z>2&&distance(player,{x:room.x,z:roomDoor.z})<1.38&&!doors.has(room.id)){
        return {type:'open-room',label:(room===occupiedNeighbor?'Knock on room ':'Open vacant room ')+doorNumber(room),room};
      }
    }
    if(nearRoom&&nearRoom===occupiedNeighbor){
      return {type:'talk-to-tour-neighbor',label:'Talk to '+nearRoom.resident,room:nearRoom};
    }
    const insideWingRoom=wing.rooms.find(room=>!room.locked&&doors.has(room.id)&&within(player.x,player.z,room.bounds));
    if(insideWingRoom?.neighbor&&wing.nearResident(insideWingRoom,player.x,player.z)){
      return {type:'talk-to-neighbor',label:'Talk to '+insideWingRoom.neighbor.name,room:insideWingRoom};
    }
    if(within(player.x,player.z,wing.ends,0)){
      for(const room of wing.rooms){
        if(distance(player,room)>=1.34||doors.has(room.id))continue;
        const number=wing.number(room,currentFloor);
        if(room.locked)return {type:'closed-wing-room',label:'Check closed door '+number,room};
        return {type:'open-wing-room',label:(room.occupied?'Knock on room ':'Open vacant room ')+number,room};
      }
    }
    return null;
  }
  function interact(){
    if(!active||dialog.open)return;
    const current=findAction();
    if(!current)return;
    switch(current.type){
      case 'pickup':
        held=current.carton;
        say('Carry it to the striped storage mat by the window.');
        break;
      case 'store':
        moveIn.deliver(held.id);
        say(held.title+' stored.');
        held=null;
        syncCartons();
        if(clearBoxes())showChoice();
        break;
      case 'decide':showChoice();break;
      case 'floor':showFloorPicker();break;
      case 'open-room':
        opened().add(current.room.id);
        say(current.room===occupiedNeighbor?current.room.resident+': Come in!':'Room '+doorNumber(current.room)+' is vacant. Go on in.');
        break;
      case 'closed-wing-room':
        say('Room '+wing.number(current.room,currentFloor)+' is closed.');
        break;
      case 'open-wing-room':
        opened().add(current.room.id);
        say(current.room.neighbor?current.room.neighbor.name+': Come in!':'The room is vacant. Go on in.');
        break;
      case 'talk-to-neighbor':showNeighbor(current.room);break;
      case 'talk-to-tour-neighbor':showTourNeighbor(current.room);break;
      case 'talk-to-chris':moveIn.meetChris();break;
      case 'talk-to-roommate':moveIn.introduce();break;
      case 'nap':moveIn.nap();break;
      case 'exit':leave();break;
    }
    if(active)updateHud();
  }
  function move(dt,strafe,forward){
    const length=Math.hypot(strafe,forward);
    if(length>.025){
      const scale=dt*(held?2.1:3.65)/Math.max(1,length);
      const dx=strafe*scale,dz=-forward*scale;
      if(!blocked(player.x+dx,player.z))player.x+=dx;
      if(!blocked(player.x,player.z+dz))player.z+=dz;
      player.yaw=Math.atan2(dx,dz);
      walk+=Math.hypot(dx,dz);
      if(moveIn.progress().hallChoice==='stay'&&within(player.x,player.z,wing.ends)){
        moveIn.choose('explore');
        say('Explore the hall, or use the lobby door to go outside.');
      }
    }
    avatar.model.rotation.y=player.yaw;
    avatar.model.position.set(player.x,.035,player.z);
    avatar.pose(walk,length>.025);
    if(held){
      avatar.gesture(-1.05,-1.05,.05,-.05);
      held.model.position.set(player.x+Math.sin(player.yaw)*.48,.79,player.z+Math.cos(player.yaw)*.48);
      held.model.rotation.y=player.yaw;
    }
    const doors=opened();
    const room=neighbors.find(room=>doors.has(room.id)&&Math.abs(player.x-room.x)<1.8&&player.z<1.42);
    if(room&&room!==nearRoom){
      if(atHome()&&!moveIn.progress().visited.includes(room.id))moveIn.visit(room.id);
      say(room===occupiedNeighbor?room.resident+' · '+room.title+'. '+room.details:
        'Vacant room '+doorNumber(room)+' · A bed and a bare desk are ready for move-in.');
    }
    nearRoom=room;
  }
  function updateHud(){
    const {boxes,visited}=moveIn.progress();
    action=findAction();
    const touring=canTour();
    const where=floorLabel()+(atHome()?' · '+(triple?'2 roommates':'1 roommate'):'');
    write(floorName,where);
    write(task,clearBoxes()?(touring?(visited.length===neighbors.length?'Move-in preview complete':'Explore the neighboring rooms'):'Boxes stored'):'Move the boxes');
    write(progress,touring?visited.length+' / '+neighbors.length+' rooms visited':boxes.length+' / '+dormBoxIds.length+' boxes stored');
    const hint=held?'Carrying '+held.title.toLowerCase()+' · walk to the striped mat.':
      touring?(visited.length===neighbors.length?'Move-in preview complete. The lobby door leads outside.':'Knock at the occupied room or open the vacant one.'):
        clearBoxes()?'Walk through your doorway when you’re ready to explore.':'Walk up to a box, then pick it up.';
    write(message,noticeLeft>0?notice:hint);
    button.hidden=!action;
    if(action)write(buttonText,action.label);
  }
  function draw(renderer,dt,strafe,forward,paused=false){
    if(!paused)move(dt,strafe,forward);
    noticeLeft=Math.max(0,noticeLeft-dt);
    hallModel.visible=hallIsOpen();
    chris.model.visible=atHome();
    const doors=opened();
    furnishedWingRoom=null;
    let nearest=6;
    for(const room of wing.rooms){
      if(room.locked||!doors.has(room.id)||Math.abs(player.x-room.x)>2.1)continue;
      if(within(player.x,player.z,room.bounds,0)){
        furnishedWingRoom=room;
        break;
      }
      const d=distance(player,room);
      if(d<nearest){
        nearest=d;
        furnishedWingRoom=room;
      }
    }
    wing.showRoom(furnishedWingRoom);
    const home=atHome();
    roomModel.visible=home;hallWall.visible=!home;
    const following=roommateIsFollowing(moveIn.progress());
    for(const [index,actor] of roommateActors.entries())actor.model.visible=home||(index===0&&following);
    if(following){
      if(!wasFollowing)follower.reset(player.x,player.z,player.yaw);
      follower.update(player.x,player.z,player.yaw,dt);
    }
    else{
      const actor=roommateActors[0].model;
      actor.position.set(1.99,.02,-4.55);
      actor.rotation.y=-.52;
    }
    wasFollowing=following;
    for(const carton of cartonModels)carton.model.visible=home;
    updateHud();
    const aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height);
    const height=Math.max(8.5,9.6/aspect);
    if(camera.top!==height/2||camera.right!==height*aspect/2){
      camera.left=-height*aspect/2;camera.right=-camera.left;
      camera.top=height/2;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    }
    const extended=Math.abs(player.x)>hall.right-.45;
    const follow=hallIsOpen()?T.MathUtils.lerp(Math.abs(player.x)>3.1?.75:.28,1,
      T.MathUtils.smoothstep(Math.abs(player.x),5.8,9.2)):0;
    const targetZ=extended?player.z:player.z>1.65?2.75:Math.abs(player.x)>4.15?-.60:-1.96;
    const smooth=1-Math.exp(-dt*7);
    target.x=T.MathUtils.lerp(target.x,player.x*follow,smooth);
    target.z=T.MathUtils.lerp(target.z,targetZ,smooth);
    camera.position.set(target.x,13,target.z+8.9);
    camera.lookAt(target);
    renderer.render(interior,camera);
  }
  button.addEventListener('click',interact);
  return {enter,exit,interact,draw,entrance,get active(){return active;},get inOwnRoom(){
    return active&&atHome()&&within(player.x,player.z,ownRoom);
  },
    snapshot:()=>({x:player.x,z:player.z,held:held?.id??null,action:action?.type??null,opened:[...opened()],
      furnished:furnishedWingRoom?wing.number(furnishedWingRoom,currentFloor):null,
      floor:currentFloor,section:currentSection.name,neighbors:neighbors.map(room=>({number:doorNumber(room),occupied:room===occupiedNeighbor})),
      wingRooms:wing.rooms.map(room=>({number:wing.number(room,currentFloor),occupied:room.occupied,
        locked:room.locked,story:room.neighbor?.title??null})),
      companion:followingPosition(),roommates:roommates.map(resident=>resident.name),beds:profile.beds})};

  function followingPosition(){
    const {x,z}=roommateActors[0].model.position;
    return roommateIsFollowing(moveIn.progress())?[x,z]:null;
  }
}
