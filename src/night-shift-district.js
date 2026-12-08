import * as T from 'three';
import { shiftVents,shiftVentRange } from './night-shift-vents.js';

// Campus coordinates are retained outdoors. Indoor sets use separate elevations
// and room IDs so the passage cannot be reached by walking through a façade.
export const shiftDistrictOutline=[
  [-48,-43],[42,-43],[42,33],[28,37],[28,66],[89,75],[144,49],[154,46],
  [166,22],[170,8],[189,-7],[210,7],[232,24],[232,74],[152,74],[93,95],[27,94],[27,167],[22,190],
  [22,287],[73,287],[84,294],[102,326],[137,325],
  [137,359],[124,359],[124,339],[92,345],[73,307],[68,302],[22,302],
  [22,432],[159,432],[159,441],[242,441],[242,479],[-13,479],[-13,190],[-39,174],[-39,137],
  [-19,119],[-20,95],[-36,79],[-34,53],[-43,36],
];
export const shiftBuildings=[
  {id:'mechanical',name:'Mechanical Engineering',outside:[22,47],direction:[1,0],base:[765,116],alternate:{outside:[36,76.7],direction:[0,-1]},
    station:'bench',taskRoom:'Training bench',sideRoom:'Workshop',wall:'#405364',floor:'#a6a49b'},
  {id:'brown',name:'Brown Family Hall',outside:[209,63],direction:[-.61,-.79],base:[800,116],alternate:{outside:[178.75,17.9],direction:[-.77,.64]},
    station:'lab-kit',taskRoom:'Lab kit checkout',sideRoom:'Teaching lab',wall:'#515970',floor:'#a2a5a7'},
  {id:'stewart',name:'Stewart Center',outside:[10.1,395.6],direction:[1,0],base:[835,116],alternate:{outside:[130.8,353.3],direction:[0,1]},
    station:'events',taskRoom:'Event services',sideRoom:'Meeting room',wall:'#6a5150',floor:'#ae9881',tunnel:true},
  {id:'union',name:'Purdue Memorial Union',outside:[214,470],direction:[0,-1],base:[870,116],alternate:{outside:[228.3,450.5],direction:[0,-1]},
    station:'inventory',taskRoom:'Closing inventory',sideRoom:'Union lounge',wall:'#705349',floor:'#b4a28a',tunnel:true},
];
const walcAlternate={outside:[20.95,120.3],direction:[1,0]};
const walcAlternateExit={label:'Exit to campus · west doors',at:[23.9,120.3],direction:[-1,0],out:walcAlternate};
export const shiftRoomFloor=-80;
export const shiftStations=Object.fromEntries(shiftBuildings.map(({station,id,base:[x,z],name})=>
  [station,{at:[id,x-3.6,z-5.2],name}]));

export function insideShiftDistrict(x,z){
  let inside=false;
  for(let i=0,j=shiftDistrictOutline.length-1;i<shiftDistrictOutline.length;j=i++){
    const [ax,az]=shiftDistrictOutline[i], [bx,bz]=shiftDistrictOutline[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}

const roomMaterials=new Map();
function material(color){
  if(!roomMaterials.has(color))roomMaterials.set(color,new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.24}));
  return roomMaterials.get(color);
}
const boxGeometry=new T.BoxGeometry();
function box(group,color,w,h,d,x,y,z){
  const mesh=new T.Mesh(boxGeometry,material(color));
  mesh.scale.set(w,h,d);
  mesh.position.set(x,y,z);
  group.add(mesh);
  return mesh;
}
function label(group,text,x,y,z,width=4){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#162029';ctx.fillRect(0,0,512,128);
  ctx.strokeStyle='#cdb07a';ctx.lineWidth=8;ctx.strokeRect(4,4,504,120);
  ctx.fillStyle='#fff1ce';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 37px system-ui';
  ctx.fillText(text,256,64,472);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width/4),
    new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
  mesh.position.set(x,y,z);
  group.add(mesh);
  return mesh;
}

function doorFace(model,z){
  box(model,'#353941',2.16,2.30,.10,0,1.15,z);
  for(const side of [-1,1]){
    box(model,'#535f65',.99,2.14,.12,side*.515,1.085,z);
    box(model,'#99adba',.65,.57,.135,side*.515,1.62,z);
    box(model,'#c5a574',.28,.075,.16,side*.29,.94,z);
  }
}

const thresholdHalfWidth=1.48,thresholdHalfDepth=.88;
function markThreshold(group,x,y,z,[dx,dz]){
  const angle=Math.atan2(dx,dz);
  const mat=box(group,'#302e2d',thresholdHalfWidth*2,.035,thresholdHalfDepth*2,x,y+.025,z);
  mat.rotation.y=angle;
  const edge=box(group,'#d7ac60',thresholdHalfWidth*2,.045,.16,x-dx*.79,y+.038,z-dz*.79);
  edge.rotation.y=angle;
}

function buildHall(scene,building){
  const {id,name,base:[x,z],taskRoom,sideRoom,wall,floor,tunnel,alternate}=building;
  const model=new T.Group();
  model.name='Night Shift · '+name;
  model.position.set(x,shiftRoomFloor,z);
  model.visible=false;scene.add(model);
  const collisions=[];
  function wallBox(w,d,px,pz,color=wall,height=3.1){
    box(model,color,w,height,d,px,height/2,pz);
    collisions.push([px-w/2,pz-d/2,px+w/2,pz+d/2]);
  }
  box(model,floor,18,.18,22,0,-.09,0);
  box(model,'#e4dcc6',18,.16,22,0,3.16,0);
  wallBox(.30,22,-8.85,0);wallBox(.30,22,8.85,0);
  wallBox(18,.30,0,-10.85);wallBox(18,.30,0,10.85);
  // Two rooms open onto a straight public hallway. Both have open doorways.
  for(const edge of [-2.2,2.2]){
    wallBox(.18,3.4,edge,-9.2);wallBox(.18,3.4,edge,-3.8);
    wallBox(.18,7.8,edge,5.9);
    const sign=label(model,edge<0?taskRoom:sideRoom,edge,2.47,-6.35,3.0);
    sign.rotation.y=edge<0?Math.PI/2:-Math.PI/2;
  }
  for(const px of [-5.5,5.5])wallBox(6.55,.18,px,-1.15);
  label(model,name,0,2.42,-10.68,4.6);
  doorFace(model,10.64);
  const exitSign=label(model,'Exit to campus',0,2.65,10.55,3.2);
  exitSign.rotation.y=Math.PI;
  for(const pz of [-8.9,-3.5,2.9,8.1]){
    box(model,'#f9e6bd',1.15,.08,.58,0,2.99,pz);
  }
  const decorColors={mechanical:'#617484',brown:'#6b8070',stewart:'#90715b',union:'#7c6650'};
  const accent=decorColors[id];
  wallBox(2.60,.72,-5.2,-6.2,accent,.94);
  for(const dx of [-.75,0,.75])box(model,'#353a42',.35,.28,.28,-5.2+dx,1.1,-6.21);
  wallBox(3.75,.66,6.65,-8.7,accent,.91);
  wallBox(.77,2.36,7.15,5.3,accent,.82);
  box(model,'#c39e59',2.8,.025,18.7,0,.018,0);
  const light=new T.PointLight('#ffe8ca',34,24,.85);
  light.position.set(0,2.72,0);
  model.add(light);
  const portals=[{label:'Exit to campus',at:[x,z+9.7],direction:[0,1],out:building}];
  markThreshold(model,0,0,9.7,[0,1]);
  const sideExit=new T.Group();
  sideExit.position.set(8.72,0,7.6);
  sideExit.rotation.y=-Math.PI/2;
  model.add(sideExit);
  doorFace(sideExit,0);
  label(sideExit,'Alternate exit',0,2.64,.09,2.45);
  portals.push({label:'Alternate exit to campus',at:[x+7.8,z+7.6],direction:[1,0],out:alternate});
  markThreshold(model,7.8,0,7.6,[1,0]);
  if(tunnel){
    doorFace(model,-10.64);
    label(model,'Lower passage',-.16,2.67,-10.55,3.25);
    portals.push({label:'Take the lower passage',at:[x,z-9.4],direction:[0,-1],to:'passage',end:id});
    markThreshold(model,0,0,-9.4,[0,-1]);
  }
  return {id,name,model,floor:shiftRoomFloor,alternateSpawn:[x+6.55,z+7.6],alternateLook:[x,z+7.6],spawn:[x,z+7.2],lookAt:[x,z],portals,
    blocked(px,pz){const lx=px-x,lz=pz-z;return Math.abs(lx)>8.55||Math.abs(lz)>10.55||
      collisions.some(([l,t,r,b])=>lx>l-.23&&lx<r+.23&&lz>t-.23&&lz<b+.23);}};
}

function buildPassage(scene){
  const x=906,z=145,floor=shiftRoomFloor-5;
  const model=new T.Group();
  model.name='Night Shift · Stewart–PMU lower passage';
  model.position.set(x,floor,z);model.visible=false;scene.add(model);
  box(model,'#b9a797',7,.18,40,0,-.09,0);
  box(model,'#ded6c7',7,.15,40,0,3,0);
  for(const side of [-1,1]){
    box(model,'#a08f81',.28,3.02,40,side*3.4,1.49,0);
    box(model,'#89705d',.09,.47,40,side*3.24,1.32,0);
    box(model,'#9c8e7a',7,3.02,.29,0,1.49,side*19.86);
  }
  for(const pz of [-15,-8,0,8,15]){
    box(model,'#f4eacb',1.3,.08,.51,0,2.9,pz);
    const light=new T.PointLight('#fce7cc',7.8,10);
    light.position.set(0,2.55,pz);
    model.add(light);
  }
  doorFace(model,-19.62);
  doorFace(model,19.62);
  markThreshold(model,0,0,-18,[0,-1]);
  markThreshold(model,0,0,18,[0,1]);
  label(model,'Stewart Center',0,2.64,-19.57,3.9);
  label(model,'Purdue Memorial Union',0,2.64,19.57,4.6).rotation.y=Math.PI;
  const sign=label(model,'Stewart  ←     →  Union',3.23,2.08,0,3.8);
  sign.rotation.y=-Math.PI/2;
  return {id:'passage',name:'Stewart–PMU lower passage',model,floor,
    endpoints:{stewart:{spawn:[x,z-15.8],lookAt:[x,z+4]},union:{spawn:[x,z+15.8],lookAt:[x,z-4]}},
    portals:[{label:'Up to Stewart Center',at:[x,z-18.0],direction:[0,-1],to:'stewart',fromTunnel:true},
      {label:'Up to Purdue Memorial Union',at:[x,z+18.0],direction:[0,1],to:'union',fromTunnel:true}],
    blocked(px,pz){return Math.abs(px-x)>3.10||Math.abs(pz-z)>19.49;}};
}

function buildBarriers(scene,ground){
  const group=new T.Group();group.name='Night Shift district gates';group.visible=false;scene.add(group);
  const geometry=new T.BoxGeometry();
  const colors=['#d5aa62','#343741','#ad7943'];
  const posts=[], rails=[], stripes=[];
  for(let i=0;i<shiftDistrictOutline.length;i++){
    const [x,z]=shiftDistrictOutline[i],[nx,nz]=shiftDistrictOutline[(i+1)%shiftDistrictOutline.length];
    const length=Math.hypot(nx-x,nz-z), count=Math.ceil(length/3.0);
    const yaw=Math.atan2(z-nz,nx-x);
    for(let k=0;k<count;k++){
      const t=(k+.5)/count, px=x+(nx-x)*t,pz=z+(nz-z)*t, y=ground(px,pz);
      rails.push([px,y+.92,pz,length/count+.05,.28,.19,yaw]);
      posts.push([px,y+.52,pz,.19,1.05,.24,yaw]);
      stripes.push([px,y+.48,pz,length/count+.05,.10,.15,yaw]);
    }
  }
  const dummy=new T.Object3D();
  for(const [index,parts] of [rails,posts,stripes].entries()){
    const mesh=new T.InstancedMesh(geometry,material(colors[index]),parts.length);
    parts.forEach(([x,y,z,w,h,d,yaw],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.y=yaw;dummy.scale.set(w,h,d);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    group.add(mesh);
  }
  return group;
}

function drawDistrictMap(canvas,here,position){
  const ctx=canvas.getContext('2d');
  const {width,height}=canvas;
  const point=([x,z])=>[153+(x+64)*.87,36+(z+48)*.87];
  function line(path,color,width,pattern=[]){
    ctx.beginPath();
    for(const [i,p] of path.entries())ctx[i?'lineTo':'moveTo'](...point(p));
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(pattern);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.fillStyle='#131b23';ctx.fillRect(0,0,width,height);
  ctx.beginPath();
  for(const [i,p] of shiftDistrictOutline.entries())ctx[i?'lineTo':'moveTo'](...point(p));
  ctx.closePath();ctx.fillStyle='#24363d';ctx.fill();ctx.strokeStyle='#d3ad67';ctx.lineWidth=2.8;ctx.stroke();
  line([[20.75,135],[13.6,120.3],[13.1,79.5],[13,44],[22,47]],'#729295',4);
  line([[13.1,79.5],[29.1,79.1],[56.3,83.5],[90.1,84],[124.5,68.4],
    [152,56.6],[159.1,58.1],[188.6,58.2],[209,63]],'#729295',4);
  // Follow the mapped walks and Memorial Mall Drive, with a side approach to Stewart.
  line([[20.75,135],[4.8,176.5],[5,254.9],[.5,291.4],[3.1,339.5],
    [9.7,357],[9.9,395.7],[10.2,413.6],[4.1,428.8],[4.2,453.3],
    [25,460],[169.7,460.7],[218,460.6],[214,470]],'#729295',4);
  line([[.5,291.4],[14.2,295.4],[66.3,294.3],[77,298.5],[87.7,322.7],
    [95.3,337.8],[109.5,332.3],[130.4,332],[130.8,353.3]],'#729295',4);
  line([[218,460.6],[228.3,460.6],[228.3,450.5]],'#729295',4);
  const stewart=shiftBuildings.find(b=>b.id==='stewart').outside;
  const union=shiftBuildings.find(b=>b.id==='union').outside;
  line([stewart,union],'#79d9cc',3,[8,6]);
  const nodes=[
    {name:'Engineering Fountain',at:[0,10],left:true},
    {name:'Mechanical Engineering',at:shiftBuildings[0].outside,left:true},
    {name:'Brown Family Hall',at:shiftBuildings[1].outside},
    {name:'WALC',at:[20.75,135]},
    {name:'Purdue Bell Tower',at:[-22,146],left:true},
    {name:'Stewart Center',at:stewart,left:true},
    {name:'Purdue Memorial Union',at:union,left:true},
  ];
  ctx.font='600 14px system-ui';
  ctx.textBaseline='middle';
  for(const {name,at,left} of nodes){
    const [x,y]=point(at);
    ctx.beginPath();ctx.arc(x,y,3.9,0,Math.PI*2);ctx.fillStyle='#f5d590';ctx.fill();
    ctx.textAlign=left?'right':'left';ctx.fillStyle='#eedfbf';ctx.fillText(name,x+(left?-9:9),y);
  }
  for(const {outside} of [walcAlternate,...shiftBuildings.map(b=>b.alternate)]){
    const [x,y]=point(outside);
    ctx.strokeStyle='#f5d590';ctx.lineWidth=1.25;ctx.strokeRect(x-2.5,y-2.5,5,5);
  }
  const loc=here?.id==='walc'?[20.75,135]:here?.id==='passage'?
    [T.MathUtils.lerp(stewart[0],union[0],T.MathUtils.clamp((position.z-127)/36,0,1)),
      T.MathUtils.lerp(stewart[1],union[1],T.MathUtils.clamp((position.z-127)/36,0,1))]:
    shiftBuildings.find(b=>b.id===here?.id)?.outside??[position.x,position.z];
  const [x,y]=point(loc);
  ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.strokeStyle='#8debf7';ctx.lineWidth=2.5;ctx.stroke();
  ctx.textAlign='left';ctx.fillStyle='#8debf7';ctx.fillText('○  You',18,25);
}

export function createShiftDistrict({scene,ground,position,room,cross,canCross,open,walc,ventAllowed,requestVent}){
  const rooms=new Map();
  const barriers=buildBarriers(scene,ground);
  const entrances=new T.Group();entrances.name='Night Shift building entrances';entrances.visible=false;scene.add(entrances);
  const exteriorDoors=shiftBuildings.flatMap(building=>[
    {label:'Enter '+building.name,at:building.outside,direction:building.direction,to:building.id,name:building.name},
    {label:'Alternate entrance · '+building.name,at:building.alternate.outside,direction:building.alternate.direction,
      to:building.id,name:building.name,alternate:true},
  ]);
  exteriorDoors.push({label:'Alternate entrance · WALC',at:walcAlternate.outside,direction:walcAlternate.direction,
    to:'walc',name:'WALC',alternate:true});
  for(const building of exteriorDoors){
    const [x,z]=building.at;
    const [dx,dz]=building.direction;
    const y=ground(x,z);
    const face=Math.atan2(-dx,-dz);
    markThreshold(entrances,x,y,z,building.direction);
    for(const side of [-1,1]){
      box(entrances,'#97713f',.17,2.3,.18,x+side*1.55*dz,y+1.16,z-side*1.55*dx);
    }
    box(entrances,'#9d773f',3.28,.16,.22,x,y+2.32,z).rotation.y=face;
    for(const side of [-1,1]){
      const header=label(entrances,building.name,x+side*dx*.14,y+2.50,z+side*dz*.14,2.96);
      header.rotation.y=face+(side===1?Math.PI:0);
    }
  }
  const walcGate=new T.Group();walcGate.visible=false;scene.add(walcGate);
  box(walcGate,'#bd9450',3.7,.25,.22,48,-61.1,124.95);
  for(const x of [46.3,49.7])box(walcGate,'#3d414b',.15,1,.24,x,-61.5,124.95);
  label(walcGate,'Basement closed',48,-60.75,124.82,2);
  const vents=shiftVents.map(vent=>{
    const [x,z]=vent.at,[dx,dz]=vent.inward,y=vent.zone==='main'?-62:shiftRoomFloor;
    const model=new T.Group();
    model.name=vent.label+' fictional vent';
    model.position.set(x,y,z);
    model.rotation.y=Math.atan2(dx,dz);
    box(model,'#454749',1.28,.030,.76,0,.015,0);
    box(model,'#25282b',1.13,.012,.63,0,.036,0);
    for(let blade=-3;blade<=3;blade++)box(model,'#565a5d',1.04,.013,.038,0,.048,blade*.078);
    model.visible=false;
    scene.add(model);
    return {...vent,model};
  });
  const ventButton=document.querySelector('#shift-vent');
  const ventDialog=document.querySelector('#shift-vent-dialog');
  const ventDestinations=document.querySelector('#shift-vent-destinations');
  function currentVent(){
    const here=room();
    const current=here?.id==='walc'?here.level:here?.id;
    return vents.find(vent=>vent.zone===current);
  }
  function nearbyVent(){
    if(!ventAllowed()||!canCross())return null;
    const vent=currentVent();
    return vent&&Math.hypot(position.x-vent.at[0],position.z-vent.at[1])<=shiftVentRange?vent:null;
  }
  function openVent(){
    const from=nearbyVent();
    if(!from)return;
    ventDestinations.replaceChildren(...vents.filter(vent=>vent!==from).map(vent=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=vent.label;
      button.onclick=()=>{
        ventDialog.close();
        requestVent(vent.zone);
      };
      return button;
    }));
    open(ventDialog);
  }
  function crossVent(destination){
    const from=nearbyVent(),to=vents.find(vent=>vent.zone===destination);
    if(!from||!to||from===to)return false;
    const [x,z]=to.at,[dx,dz]=to.inward;
    const next=to.zone==='main'?walc:getRoom(to.zone);
    return cross({at:from.at,direction:from.inward.map(value=>-value)},next,
      [x+dx*.65,z+dz*.65],[x+dx*3.65,z+dz*3.65]);
  }
  ventButton.onclick=openVent;
  const door=document.querySelector('#shift-door');
  const zoneLabel=document.querySelector('#shift-zone');
  const districtMap=document.querySelector('#shift-map');
  const mapCanvas=document.querySelector('#shift-map-canvas');
  function getRoom(id){
    if(!rooms.has(id))rooms.set(id,id==='passage'?buildPassage(scene):buildHall(scene,shiftBuildings.find(b=>b.id===id)));
    return rooms.get(id);
  }
  function nearest(ports,range){
    let result=null;
    for(const port of ports){
      const distance=Math.hypot(position.x-port.at[0],position.z-port.at[1]);
      if(distance>=range)continue;
      range=distance;
      result=port;
    }
    return result;
  }
  function currentDoors(){
    const here=room();
    if(here?.id==='walc')return here.level==='main'?[walcAlternateExit]:[];
    return here?.portals??exteriorDoors;
  }
  function portal(){return nearest(currentDoors(),room()?2.15:4.0);}
  function useDoor(target=portal()){
    if(!target||!canCross())return false;
    if(target.out){
      const {outside:[x,z],direction:[dx,dz]}=target.out;
      return cross(target,null,[x,z],[x-dx*5,z-dz*5]);
    }
    if(target.to==='walc')return cross(target,walc,[25.1,120.3],[38,120.3]);
    const next=getRoom(target.to);
    if(target.alternate)return cross(target,next,next.alternateSpawn,next.alternateLook);
    if(target.end){
      const end=next.endpoints[target.end];
      return cross(target,next,end.spawn,end.lookAt);
    }
    if(target.fromTunnel){
      const [x,z]=next.portals.find(p=>p.to==='passage').at;
      return cross(target,next,[x,z+1.9],[x,z+8]);
    }
    return cross(target,next,next.spawn,next.lookAt);
  }
  function walkThrough(fromX,fromZ,nextX,nextZ){
    const stepX=nextX-fromX,stepZ=nextZ-fromZ;
    if(Math.hypot(stepX,stepZ)<.002)return false;
    for(const target of currentDoors()){
      const [x,z]=target.at,[dx,dz]=target.direction;
      const nx=nextX-x,nz=nextZ-z;
      if(Math.abs(nx*dz-nz*dx)>thresholdHalfWidth||Math.abs(nx*dx+nz*dz)>thresholdHalfDepth)continue;
      const closer=Math.hypot(nx,nz)<Math.hypot(fromX-x,fromZ-z)-.001;
      const forward=stepX*dx+stepZ*dz>.002;
      if(closer||forward)return useDoor(target);
    }
    return false;
  }
  door.onclick=()=>useDoor();
  return {
    activate(){barriers.visible=entrances.visible=true;},
    useDoor,walkThrough,openVent,crossVent,
    get mapOpen(){return districtMap.open;},
    showMap(){
      const here=room();
      document.querySelector('#shift-map-location').textContent=here?.name??'Outdoor campus';
      drawDistrictMap(mapCanvas,here,position);
      open(districtMap);
    },
    closeMap(){districtMap.close();},
    blocked(x,z,y,here){
      if(here?.id==='walc')return y>-62.45&&y<-60.8&&x>46.10&&x<49.90&&z>124.44&&z<125.30;
      return !here&&!insideShiftDistrict(x,z);
    },
    update(){
      const here=room();
      for(const item of rooms.values())item.model.visible=item===here;
      const ventHere=currentVent();
      for(const vent of vents)vent.model.visible=vent===ventHere;
      ventButton.hidden=!nearbyVent();
      walcGate.visible=here?.id==='walc'&&here.level==='main';
      const visibleDoor=canCross()?portal():null;
      door.hidden=!visibleDoor;
      if(visibleDoor&&door.firstChild.textContent!==visibleDoor.label+' ')door.firstChild.textContent=visibleDoor.label+' ';
      const text=here?.name??'Outdoor campus · Engineering Fountain to PMU';
      if(zoneLabel.textContent!==text)zoneLabel.textContent=text;
    },
    debug:()=>({zone:room()?.id??'outdoors',boundary:shiftDistrictOutline,buildings:shiftBuildings,
      doors:currentDoors(),vents:vents.map(({zone,label,at})=>({zone,label,at}))}),
  };
}
