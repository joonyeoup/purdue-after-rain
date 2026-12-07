import * as T from 'three';
import { person } from './people.js';
import { addStudentBatches } from './story-bgr-crowd.js';

const crowdRows=[
  {z:136.2,start:-683,end:-602,spacing:5.3,size:4},
  {z:141.4,start:-686,end:-592,spacing:4.7,size:5},
  {z:146.2,start:-684,end:-588,spacing:4.3,size:6},
  {z:152.7,start:-683,end:-588,spacing:4.7,size:5},
];
const firstNames=['Maya','Caleb','Riley','Nora','Jules','Devin','Sasha','Milo','Priya','Noah','Tess','Jun','Elena','Zane','Amir','Mina','Lina','Luca','Jade','Emery'];
const lastNames=['Hayes','Ortiz','Shah','Rivera','Reed','Wong','Bennett','Foster','Ali','Kim','Perez','Patel','Bell','Ross','Cole','Nguyen','Kaur','Okafor','Lee','Brooks'];
const greetings=[
  'Hey, come hang with us!',
  'Hey! Is this your first week here too?',
  'Did you see the bikes up in the trees?',
  'You just get here? Come meet everybody!',
];
const topics=[
  ['Wait, you went to the same high school too?', 'Ask where they’re from', 'A little town near Fort Wayne. I thought I was the only person from there at Purdue.'],
  ['I told my roommate I’d be back in ten minutes. That was an hour ago.', 'Ask if they’re coming out', 'They just texted me asking where the party was. Guess that answers it.'],
  ['We were debating whether we could get to class from here without looking at a map.', 'Ask who won', 'Nobody. We couldn’t even agree which direction the Bell Tower was.'],
  ['A few of us are throwing a football at the West Wood lot tomorrow. Want to join after breakfast?', 'Join tomorrow’s football catch', 'See you at the West Wood Football Lot after breakfast. We’ll throw you a pass.'],
  ['Three people have asked me how the bikes got up there. I just got here.', 'Look up at the bikes', 'At this point I’m waiting for someone to claim one of them.'],
  ['We heard this was a block party, so we just followed the noise from the dorm.', 'Ask who called it a block party', 'Our neighbor did. He’s been on campus for one day and already knows everybody.'],
];
const featured=[
  {name:'Avery',role:'climb',x:-638.3,z:150.65,yaw:.45,jacket:'#b96248',skin:'#ba8265'},
  {name:'Jordan',role:'drinks',x:-632,z:146.3,yaw:.13,jacket:'#386e76',skin:'#87533e'},
  {name:'Sofia',role:'drinks',x:-618.8,z:147.9,yaw:-1.15,jacket:'#8d5569',skin:'#d49a78'},
];
const bikeColors=['#ee5936','#63d9dc','#f2c856'];
const bikeSites=[[-639,148.6],[-645.6,147.8],[-654.4,151]];
const walkUpToTree=[-638.9,149.3];

function bicycle(parent,x,y,z,index){
  const model=new T.Group();
  model.name='Bicycle in a tree';
  model.position.set(x,y,z+.27);
  model.rotation.set(-.09,index*.29-.22,[.24,-.37,.49][index]);
  parent.add(model);
  const rubber=new T.MeshLambertMaterial({color:'#22242a'});
  const silver=new T.MeshLambertMaterial({color:'#abb2be',emissive:'#6a717c',emissiveIntensity:.27});
  const frame=new T.MeshLambertMaterial({color:bikeColors[index],emissive:bikeColors[index],emissiveIntensity:.16});
  const tire=new T.TorusGeometry(.32,.035,6,24);
  const rim=new T.TorusGeometry(.285,.013,5,24);
  const cylinder=new T.CylinderGeometry(1,1,1,6);
  const start=new T.Vector3(),end=new T.Vector3(),direction=new T.Vector3();
  const up=new T.Vector3(0,1,0);
  function tube(material,radius,from,to){
    start.set(...from);
    end.set(...to);
    direction.subVectors(end,start);
    const part=new T.Mesh(cylinder,material);
    part.position.copy(start).lerp(end,.5);
    part.scale.set(radius,direction.length(),radius);
    part.quaternion.setFromUnitVectors(up,direction.normalize());
    model.add(part);
  }
  for(const axle of [-.54,.54]){
    for(const [geometry,material] of [[tire,rubber],[rim,silver]]){
      const wheel=new T.Mesh(geometry,material);
      wheel.position.x=axle;
      model.add(wheel);
    }
    for(let i=0;i<4;i++){
      const a=i*Math.PI/4,dx=.28*Math.cos(a),dy=.28*Math.sin(a);
      tube(silver,.005,[axle-dx,-dy,0],[axle+dx,dy,0]);
    }
  }
  const rear=[-.54,0,0],front=[.54,0,0],crank=[-.09,.02,0],seat=[-.24,.39,0],steer=[.35,.39,0];
  for(const [from,to] of [[rear,crank],[rear,seat],[seat,crank],[seat,steer],[crank,steer],[steer,front]]){
    tube(frame,.024,from,to);
  }
  tube(silver,.018,seat,[-.27,.5,0]);
  tube(rubber,.034,[-.39,.5,0],[-.19,.5,0]);
  tube(silver,.018,steer,[.35,.54,0]);
  tube(silver,.015,[.35,.54,-.23],[.35,.54,.23]);
  tube(rubber,.025,[.35,.54,-.24],[.35,.54,-.14]);
  tube(rubber,.025,[.35,.54,.14],[.35,.54,.24]);
}

export function createThirdStreetParty(world){
  const model=new T.Group();
  model.name='Story Third Street party';
  const students=[];
  let group=0;
  for(const {z:rowZ,start,end,spacing,size} of crowdRows){
    for(let cx=start;cx<end;cx+=spacing){
      for(let slot=0;slot<size;slot++){
        const angle=slot*Math.PI*2/size+group*.59;
        const radius=(size===6?1.16:.96)+(group%3)*.09;
        const x=cx+Math.sin(angle)*radius,z=rowZ+Math.cos(angle)*radius+Math.sin(group*1.8)*.46;
        if(world.buildingAt(x,z)||featured.some(guest=>Math.hypot(x-guest.x,z-guest.z)<1.12)||
          bikeSites.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<.68))continue;
        const index=students.length;
        const speaking=slot===group%size;
        students.push({
          name:firstNames[index%firstNames.length]+' '+lastNames[Math.floor(index/firstNames.length)%lastNames.length],
          role:(group+slot)%topics.length===3?'pickup':'chat',conversation:topics[(group+slot)%topics.length],speaking,
          greeting:speaking?greetings[group%greetings.length]:null,
          x,y:world.ground(x,z)+.30,z,yaw:angle+Math.PI,
        });
      }
      group++;
    }
  }
  const updateConversations=addStudentBatches(model,students,{evening:true});

  const actors=featured.map((guest,index)=>{
    const {x,z,yaw,jacket,skin}=guest;
    const y=world.ground(x,z)+.30;
    const actor=person(jacket,skin,index+2);
    actor.model.position.set(x,y,z);
    actor.model.rotation.y=yaw;
    model.add(actor.model);
    return {actor,guest:{...guest,y,tree:guest.role==='climb'?walkUpToTree:null}};
  });
  const guests=[...actors.map(({guest})=>guest),...students];
  bikeSites.forEach(([x,z],index)=>bicycle(model,x,world.ground(x,z)+3.65+index*.18,z,index));

  // Small emissive bulbs mark the gathering without adding real-time lights.
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.052,8,6),new T.MeshBasicMaterial(),24);
  const bulb=new T.Matrix4(),color=new T.Color();
  for(let span=0;span<2;span++){
    const [ax,az]=bikeSites[span], [bx,bz]=bikeSites[span+1];
    const start=new T.Vector3(ax,world.ground(ax,az)+3.2,az+.31);
    const end=new T.Vector3(bx,world.ground(bx,bz)+3.2,bz+.31);
    const points=Array.from({length:12},(_,i)=>{
      const t=i/11;
      const point=start.clone().lerp(end,t);
      point.y-=.53*Math.sin(t*Math.PI);
      bulbs.setMatrixAt(span*12+i,bulb.makeTranslation(point.x,point.y,point.z));
      bulbs.setColorAt(span*12+i,color.set(['#ffd399','#ffb36e','#ffdfaa'][i%3]));
      return point;
    });
    model.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#544136'})));
  }
  model.add(bulbs);

  function nearby({x,y,z},eligible){
    if(!model.visible)return null;
    let closest=null,range=3.35**2;
    for(const guest of guests){
      const distance=(guest.x-x)**2+(guest.y-y)**2+(guest.z-z)**2;
      if(distance>=range||(eligible&&!eligible(guest)))continue;
      range=distance;
      closest=guest;
    }
    return closest;
  }
  function update(time){
    updateConversations(time);
    actors.forEach(({actor},index)=>{
      const swing=.5+.5*Math.sin(time*2.1+index*2);
      actor.pose(0,false);
      actor.gesture(-.16,-.25-.48*swing,.11,-.22);
    });
  }
  return {model,guests,nearby,update,bikes:bikeSites.length};
}
