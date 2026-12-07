import * as T from 'three';
import { landmarkBuilder } from './landmark-builder.js';
import { person } from './people.js';
import { storyCompanion } from './story-companion.js';
import { bgrGroupmate, bgrLeader, breakfastStations } from './story-orientation.js';
import { fordMenuDate, fordStations } from './story-ford-menu.js';

export function createStoryDining({avatar,roommate,chooseFood,leave,breakfast=false}){
  const interior=new T.Scene();
  interior.background=new T.Color('#17232a');
  const camera=new T.OrthographicCamera(-8,8,5,-5,.1,60);
  const light=new T.DirectionalLight('#fff1d2',2);
  light.position.set(-5,11,4);
  interior.add(light,new T.HemisphereLight('#e7f4ff','#625039',2));
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const builder=landmarkBuilder(interior,{x:0,y:0,z:0},material);
  const {box}=builder;
  box(15,.20,11.3,0,-.10,.30,'#b7a48a');
  box(15,.015,2.7,0,.01,-3.9,'#87979a');
  for(let x=-7;x<=7;x++)box(.017,.008,11.26,x,.017,.30,'#857b69');
  for(let z=-5;z<=5;z++)box(14.98,.008,.017,0,.018,z,'#857b69');
  box(15,1.55,.16,0,.72,-5.35,'#7f7069');
  for(const x of [-7.5,7.5])box(.15,1.45,10.5,x,.68,-.1,'#826951');
  for(const side of [-1,1]){
    box(6.2,1.08,.17,side*4.39,.50,4.8,'#786454');
    box(.2,2.48,.24,side*1.23,1.21,4.8,'#42474a');
  }
  box(2.58,.18,.24,0,2.40,4.8,'#42474a');
  box(2.45,.025,1.5,0,.02,4.55,'#4f575a');

  const stations=breakfast?breakfastStations:fordStations;
  const meal=breakfast?'breakfast':'lunch';
  const mealTitle=breakfast?'Breakfast':'Lunch';
  const company=breakfast?'the BGR group':roommate.name;
  const menu=stations.map((station,index)=>({...station,x:(index-(stations.length-1)/2)*2.34,z:-2.23}));
  for(const {x,color} of menu){
    box(2.24,.88,1.08,x,.44,-2.85,color);
    box(2.25,.10,1.16,x,.91,-2.85,'#e1d3b6');
    for(const offset of [-.62,0,.62]){
      box(.53,.065,.35,x+offset,.99,-2.88,'#555e60');
      box(.39,.025,.24,x+offset,1.025,-2.88,color);
    }
    box(1.85,.90,.62,x,.45,-4.48,'#626c6f');
    box(1.83,.075,.59,x,.94,-4.48,'#9ba7a6');
  }
  box(1.86,1.33,.62,3.52,.68,-4.52,'#4f5658');
  box(1.52,.45,.07,3.52,.89,-4.17,'#303638');
  const tables=[[-4.6,.05],[4.6,.05],[-4.6,2.68],[4.6,2.68]];
  for(const [x,z] of tables){
    box(2.35,.09,.90,x,.77,z,'#ab7955');
    for(const dx of [-.96,.96])box(.10,.72,.69,x+dx,.36,z,'#51433e');
    for(const dz of [-.81,.81])for(const dx of [-.68,.68]){
      box(.47,.085,.45,x+dx,.45,z+dz,'#5e7b7c');
      box(.47,.37,.067,x+dx,.65,z+dz+Math.sign(dz)*.20,'#5e7b7c');
      for(const leg of [-.16,.16])box(.05,.43,.06,x+dx+leg,.21,z+dz,'#42494a');
    }
  }
  const room=builder.finish('Ford serving kitchen and dining room');
  const doors=[-1,1].map(side=>{
    const door=new T.Mesh(new T.BoxGeometry(1.18,2.2,.12),new T.MeshLambertMaterial({color:'#79878a'}));
    door.position.set(side*.595,1.1,4.82);
    interior.add(door);
    return {side,door};
  });

  function sign(text,x,y,z,width){
    const canvas=document.createElement('canvas');
    canvas.width=320;
    canvas.height=64;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#283839';
    ctx.fillRect(0,0,320,64);
    ctx.font='bold 27px system-ui';
    ctx.fillStyle='#f4e3bd';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(text,160,32,300);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const plaque=new T.Mesh(new T.PlaneGeometry(width,.35),new T.MeshBasicMaterial({map}));
    plaque.position.set(x,y,z);
    room.add(plaque);
  }
  for(const station of menu)sign(station.name,station.x,1.65,-3.42,2.18);
  sign('FORD DINING COURT',0,2.63,4.81,2.65);

  const actor=person(roommate.jacket,roommate.skin,roommate.style);
  interior.add(actor.model,avatar.model);
  const group=breakfast?[
    [bgrLeader.jacket,bgrLeader.skin,bgrLeader.style,-5.28,.86,Math.PI],
    [bgrGroupmate.jacket,bgrGroupmate.skin,bgrGroupmate.style,-3.92,.86,Math.PI],
    ['#385b6d','#ba876c',5,-5.28,-.76,0],
  ].map(([jacket,skin,style,x,z,yaw])=>{
    const student=person(jacket,skin,style);
    student.model.position.set(x,.025,z);
    student.model.rotation.y=yaw;
    student.pose(0,false,false,.40);
    interior.add(student.model);
    return student;
  }):[];
  const follower=storyCompanion(actor,()=>.025,1.04);
  const player={x:0,z:5.77,yaw:Math.PI};
  follower.reset(player.x,player.z,player.yaw);
  const panel=document.getElementById('story-dining-panel');
  const message=document.getElementById('story-dining-message');
  const button=document.getElementById('story-dining-interact');
  const label=button.querySelector('span');
  document.getElementById('story-dining-heading').textContent=mealTitle+' at Ford';
  document.getElementById('story-dining-menu-date').textContent=breakfast?'Boiler Gold Rush · Group breakfast':'Sample lunch · '+fordMenuDate;
  panel.hidden=false;
  document.body.classList.add('story-dining');
  let active=true,phase='enter',elapsed=0,tray=null,eaten=false,walk=0,action=null;
  let exitX=0,exitZ=0;
  let done=leave;

  const readyToLeave=()=>breakfast?eaten:tray!==null;

  function nearest(){
    if(phase!=='walk')return null;
    const closeTo=(x,z,r)=>Math.hypot(player.x-x,player.z-z)<r;
    if(closeTo(0,4.50,1.40))return {kind:'exit',label:readyToLeave()?'Leave Ford together':'Step outside Ford'};
    if(breakfast&&tray&&!eaten&&closeTo(...tables[0],1.58)){
      return {kind:'eat',label:'Eat '+meal+' with '+company};
    }
    if(!readyToLeave()){
      const station=menu.find(({x,z})=>closeTo(x,z,1.10));
      if(station)return {kind:'menu',label:'See '+station.name+' menu',station};
    }
    return null;
  }

  function interact(){
    if(!active||!action)return;
    if(action.kind==='menu'){
      chooseFood(action.station,meal=>{tray=meal;});
    }else if(action.kind==='eat'){
      phase='eat';
      elapsed=0;
    }else{
      phase='exit';
      elapsed=0;
      exitX=player.x;
      exitZ=player.z;
    }
  }

  function blocked(x,z){
    return Math.abs(x)>7.19||z< -2.20||z>4.58||
      tables.some(([tx,tz])=>Math.abs(x-tx)<1.41&&Math.abs(z-tz)<.65);
  }

  function advance(dt,strafe,forward){
    elapsed+=dt;
    if(phase==='enter'){
      const t=Math.min(1,elapsed/.92);
      player.z=T.MathUtils.lerp(5.77,3.62,t);
      if(t===1)phase='walk';
    }else if(phase==='exit'){
      const t=Math.min(1,elapsed/1.03);
      player.x=T.MathUtils.lerp(exitX,0,t);
      player.z=T.MathUtils.lerp(exitZ,6.15,t);
      player.yaw=0;
      if(t===1){
        const callback=done,result=readyToLeave()?tray:null;
        dispose();
        callback(result);
      }
    }else if(phase==='eat'){
      if(elapsed>=1.25){eaten=true;phase='walk';}
    }else{
      const magnitude=Math.hypot(strafe,forward);
      if(magnitude<.02)return;
      const scale=dt*3.40/Math.max(1,magnitude), dx=strafe*scale,dz=-forward*scale;
      if(!blocked(player.x+dx,player.z))player.x+=dx;
      if(!blocked(player.x,player.z+dz))player.z+=dz;
      player.yaw=Math.atan2(dx,dz);
    }
  }

  function draw(renderer,dt,strafe,forward,paused){
    const oldX=player.x,oldZ=player.z;
    if(!paused)advance(dt,strafe,forward);
    if(!active)return;
    const opening=phase==='exit'||(phase==='enter')?Math.sin(Math.PI*Math.min(.9,elapsed+.08)):0;
    for(const {side,door} of doors)door.position.x=side*(.595+Math.max(0,opening)*1.14);
    const step=Math.hypot(player.x-oldX,player.z-oldZ);
    walk+=step;
    avatar.model.position.set(player.x,.025,player.z);
    avatar.model.rotation.set(0,player.yaw,0);
    avatar.pose(walk,step>.002);
    if(phase==='eat'){
      avatar.pose(walk,false,false,.32);
      avatar.gesture(-.85,-1.22+.20*Math.sin(elapsed*12),-.10,.10);
    }
    follower.update(player.x,player.z,player.yaw,dt);
    action=nearest();
    button.hidden=!action;
    if(action)label.textContent=action.label;
    const status=phase==='eat'?'Having '+meal+' with '+company+'…':
      eaten?'Breakfast finished. Head to the door to leave together.':
        tray?tray+' is on your tray. '+(breakfast?'Find Kylie’s table on the left.':'Head to the door to leave together.'):
          'Walk up to a serving counter to choose '+meal+'.';
    if(message.textContent!==status)message.textContent=status;
    const aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height),height=Math.max(9.2,12/aspect);
    camera.left=-height*aspect/2;camera.right=-camera.left;
    camera.top=height/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    camera.position.set(player.x*.35,15,player.z*.40+8);
    camera.lookAt(player.x*.35,0,player.z*.40);
    renderer.render(interior,camera);
  }

  function dispose(){
    active=false;
    done=null;
    panel.hidden=button.hidden=true;
    document.body.classList.remove('story-dining');
    button.removeEventListener('click',interact);
    actor.model.removeFromParent();
    actor.dispose();
    for(const student of group){
      student.model.removeFromParent();
      student.dispose();
    }
    avatar.model.removeFromParent();
    interior.traverse(node=>{
      if(!node.isMesh)return;
      node.geometry.dispose();
      if(node.material!==material){
        node.material.map?.dispose();
        node.material.dispose();
      }
    });
    material.dispose();
  }

  button.addEventListener('click',interact);
  return {get active(){return active;},draw,interact,snapshot:()=>({...player,phase,tray,eaten,
    roommate:[actor.model.position.x,actor.model.position.z]})};
}
