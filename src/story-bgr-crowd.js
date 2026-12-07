import * as T from 'three';
import { person } from './people.js';
import { bgrLeader,bgrGroupmate } from './story-orientation.js';

const centers=[
  [-640,57],[-633,73],[-624,62],[-620,81],[-609,55],
  [-604,72],[-594,82],[-590,56],[-581,68],[-570,78],
];
const firstNames=['Imani','Sam','Mateo','Lena','Dev','Avery','Mina','Jordan','Nia','Evan','Leila','Jamie'];
const lastNames=['Price','Chen','Reyes','Patel','Brooks','Flores','Kim','Diaz','Okafor','Nguyen'];
const conversations=[
  ['I’d like to get a group photo without making it look like we’re waiting in line.', 'Where should we stand?', 'The edge of the lawn has enough room for everyone. Let’s give the next group some space.'],
  ['I swear my team was right here a second ago. Every gold shirt looks the same from behind.', 'How do you find them?', 'Our team lead has a blue wristband. I’m keeping an eye out for it.'],
  ['I already walked into the wrong residence hall once today. I acted like I was looking for the water fountain.', 'Did you find your dorm?', 'Eventually. Now I use the dining court as my landmark.'],
  ['I’m trying to meet one person from a different major before dinner. What are you studying?', 'Tell them your major', 'Nice! I’m glad I came over. Almost everyone I met this morning was in my program.'],
  ['I was going to head back to my room, but somebody handed me a name tag and waved me over.', 'Glad you stayed?', 'Yeah. It was a lot easier to say hello when everyone had a name tag.'],
  ['I volunteered to lead an icebreaker and immediately forgot the rules.', 'What was the game?', 'Find somebody who has the same favorite late-night snack. That’s about as much as I remember.'],
  ['I’m collecting tips from people who survived move-in. Mine is to keep the fan out of the bottom box.', 'Share a move-in tip', 'That would have saved me a whole trip. I’ll pass it on if I see anybody still hauling boxes.'],
  ['Some of us are looking for a place to study together once classes start. I only know WALC so far.', 'Ask about a study group', 'We’re keeping it casual. Bring whatever you’re working on and grab a chair.'],
  ['I can recognize the Bell Tower from here, but the second I turn around I lose my bearings.', 'Ask how they get around', 'I pin my dorm on the map before I leave. Then at least I know how to get back.'],
  ['My phone’s almost dead, so I’ve started writing people’s names down like it’s the first day of middle school.', 'Offer to exchange names', 'Good call. If we run into each other at Ford, come sit with us.'],
  ['I signed up to help with check-in. Half the job is pointing people toward their group, and the other half is learning names.', 'Ask what happens after check-in', 'You get a chance to meet your team. Some groups are also making plans for tomorrow morning.'],
  ['My roommate and I split up to meet more people. Now I have three stories to tell them and no idea where they went.', 'Ask for their best story', 'A whole group followed someone who wasn’t a team lead. They were just walking to lunch.'],
];
const jackets=['#c3a258','#424956','#60788b','#a15e54','#677d62','#ccbaa6','#72607e','#763f4b'];
const skins=['#e5b498','#be886c','#92614d','#6d4336','#d19977','#a97757'];
const trousers=['#45474d','#455770','#877767','#33383b','#666b62'];

function unicornBeacon(){
  const sign=new T.Group();
  sign.name='Unicorn beacon';
  const pole=new T.Mesh(new T.CylinderGeometry(.031,.031,3.25,8),new T.MeshLambertMaterial({color:'#b49a62'}));
  pole.position.y=1.625;
  sign.add(pole);

  const board=document.createElement('canvas');
  board.width=board.height=256;
  const ctx=board.getContext('2d');
  ctx.lineJoin=ctx.lineCap='round';
  function cutout(fill,outline,draw){
    ctx.beginPath();
    draw(ctx);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
    ctx.strokeStyle=outline;
    ctx.lineWidth=7;
    ctx.stroke();
  }
  cutout('#ad91ee','#282036',p=>{
    p.moveTo(171,65);p.bezierCurveTo(225,63,240,116,206,151);
    p.quadraticCurveTo(224,153,215,187);p.quadraticCurveTo(214,211,227,225);
    p.bezierCurveTo(177,238,120,210,124,165);p.lineTo(145,93);
  });
  cutout('#f9f5ff','#282036',p=>{
    p.moveTo(146,80);p.quadraticCurveTo(154,30,177,33);p.lineTo(176,76);
    p.bezierCurveTo(205,103,187,148,175,168);p.lineTo(186,213);
    p.bezierCurveTo(155,219,124,208,114,186);p.lineTo(119,148);
    p.quadraticCurveTo(92,153,76,163);p.quadraticCurveTo(48,165,43,139);
    p.quadraticCurveTo(39,125,54,110);p.lineTo(106,67);p.quadraticCurveTo(128,58,146,80);
  });
  cutout('#f5c956','#282036',p=>{
    p.moveTo(102,78);p.lineTo(61,12);p.quadraticCurveTo(101,28,125,73);
  });
  ctx.strokeStyle='#bc823e';ctx.lineWidth=4;
  for(const [x,y] of [[78,34],[89,49],[99,64]]){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+10,y-9);ctx.stroke();
  }
  ctx.fillStyle='#30263a';
  for(const [x,y,r] of [[119,103,8],[58,133,4]]){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#eb9ec6';
  ctx.beginPath();ctx.ellipse(105,127,14,8,0,0,Math.PI*2);ctx.fill();
  const texture=new T.CanvasTexture(board);
  texture.colorSpace=T.SRGBColorSpace;
  const cutoutPanel=new T.Mesh(new T.PlaneGeometry(1.7,1.7),
    new T.MeshBasicMaterial({map:texture,alphaTest:.5,side:T.DoubleSide}));
  cutoutPanel.position.y=3.48;
  sign.add(cutoutPanel);
  return sign;
}

export function addStudentBatches(model,students,{evening=false}={}){
  // Each body part shares a geometry and material across the crowd.
  const material=new T.MeshLambertMaterial();
  if(evening)material.emissive.set(0x211b17);
  const box=new T.BoxGeometry();
  const head=new T.SphereGeometry(1,10,7);
  const transform=new T.Object3D(), color=new T.Color();
  function batch(geometry,parts){
    const mesh=new T.InstancedMesh(geometry,material,students.length*parts.length);
    students.forEach(({x,y,z,yaw},index)=>{
      const scale=.90+(index*11%17)*.012;
      const sin=Math.sin(yaw),cos=Math.cos(yaw);
      parts.forEach(([px,py,pz,w,h,d,palette],part)=>{
        const id=index*parts.length+part;
        transform.position.set(x+scale*(px*cos+pz*sin),y+py*scale,z+scale*(pz*cos-px*sin));
        transform.rotation.y=yaw;
        transform.scale.set(w*scale,h*scale,d*scale);
        transform.updateMatrix();
        mesh.setMatrixAt(id,transform.matrix);
        mesh.setColorAt(id,color.set(palette[(index*3+Math.floor(index/4))%palette.length]));
      });
    });
    model.add(mesh);
    return mesh;
  }
  const bodyParts=[
    [0,1.13,0,.36,.54,.24,jackets],[-.23,1.03,0,.11,.47,.13,jackets],[.23,1.03,0,.11,.47,.13,jackets],
    [0,.84,0,.34,.12,.23,trousers],[-.092,.47,0,.15,.71,.19,trousers],[.092,.47,0,.15,.71,.19,trousers],
    [-.092,.065,.035,.16,.12,.28,['#30343b','#e3e3df']],[.092,.065,.035,.16,.12,.28,['#30343b','#e3e3df']],
    [0,1.16,-.168,.28,.43,.135,['#353943','#5e4b3f','#3e4543']],
  ];
  const bodies=batch(box,bodyParts);
  batch(head,[
    [0,1.55,0,.135,.162,.132,skins],
    [0,1.64,-.029,.141,.105,.131,['#272329','#573829','#221e1c','#a38768']],
  ]);
  const speakers=students.flatMap((student,index)=>{
    if(!student.speaking)return [];
    const rightArm=2;
    const armIndex=index*bodyParts.length+rightArm;
    const rest=new T.Matrix4();
    bodies.getMatrixAt(armIndex,rest);
    return [{armIndex,rest,phase:index*.47}];
  });
  const tilt=new T.Matrix4();
  return time=>{
    for(const {armIndex,rest,phase} of speakers){
      tilt.makeRotationX((.5+.5*Math.sin(time*1.9+phase))*.8);
      transform.matrix.multiplyMatrices(rest,tilt);
      bodies.setMatrixAt(armIndex,transform.matrix);
    }
    if(speakers.length)bodies.instanceMatrix.needsUpdate=true;
  };
}

export function createStoryBgrCrowd(ground){
  const model=new T.Group();
  model.name='Story Krach Lawn BGR crowd';
  model.visible=false;
  const students=centers.flatMap(([cx,cz],group)=>Array.from({length:6},(_,slot)=>{
    const index=group*6+slot,angle=slot*Math.PI/3+group*.71;
    const radius=1.45+((index*7)%5)*.15;
    const x=cx+Math.sin(angle)*radius,z=cz+Math.cos(angle)*radius;
    return {
      name:firstNames[index%firstNames.length]+' '+lastNames[group],
      conversation:conversations[(slot*2+group)%conversations.length],
      x,y:ground(x,z)+.03,z,yaw:angle+Math.PI+(slot%3-1)*.35,
    };
  }));

  addStudentBatches(model,students);
  const team=new T.Group();
  team.visible=false;
  model.add(team);
  const groupmates=[
    {...bgrLeader,role:'leader',x:-604,z:65.5,yaw:-2.22},
    {...bgrGroupmate,role:'groupmate',x:-602.5,z:64.65,yaw:-2.32},
  ].map(profile=>{
    const {x,z,jacket,skin,style,yaw}=profile;
    const y=ground(x,z)+.04;
    const actor=person(jacket,skin,style);
    actor.model.position.set(x,y,z);
    actor.model.rotation.y=yaw;
    actor.pose(0,false);
    team.add(actor.model);
    return {...profile,y};
  });
  const leader=groupmates[0];
  const participants=[...students,...groupmates];
  const beacon=unicornBeacon();
  beacon.position.set(leader.x-.52,leader.y,leader.z+.06);
  beacon.rotation.y=leader.yaw;
  team.add(beacon);
  const distanceSquared=(student,position)=>(student.x-position.x)**2+(student.y-position.y)**2+(student.z-position.z)**2;
  function nearby(position){
    if(!model.visible)return null;
    let nearest=null,distance=3.5**2;
    const candidates=team.visible?participants:students;
    for(const student of candidates){
      const d=distanceSquared(student,position);
      if(d<distance){nearest=student;distance=d;}
    }
    return nearest;
  }
  const onLawn=({x,z})=>x>-661&&x<-561&&z>38&&z<91;
  return {model,team,nearby,onLawn,students,groupmates,
    nearLeader:position=>model.visible&&team.visible&&distanceSquared(leader,position)<3.5**2};
}
