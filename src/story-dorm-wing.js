import * as T from 'three';
import { landmarkBuilder } from './landmark-builder.js';
import { person } from './people.js';
import { estimatedDormDoors } from './story-dorm-floors.js';
import { roomNeighbor } from './story-dorm-neighbors.js';

export function buildStoryDormWing(scene,material,profile,{dorm,hall,sign,writeSign}){
  const [width,depth]=profile.roomSize;
  const pitch=width+.14;
  const count=estimatedDormDoors(profile)-3; // The center already has the player's room and two neighbors.
  const number=(room,floor)=>String(floor)+room.suffix;
  const rooms=Array.from({length:count},(_,index)=>{
    const side=index%4<2?-1:1;
    const south=index%2===1;
    const x=side*(hall.right+pitch*(Math.floor(index/4)+.5));
    const z=south?hall.back:hall.front;
    const bounds={left:x-width/2,right:x+width/2,front:south?z:z-depth,back:south?z+depth:z};
    return {id:'wing-'+index,suffix:String(20+index),x,z,south,bounds};
  });

  const ends={...hall};
  const structure=landmarkBuilder(scene,{x:0,y:0,z:0},material);
  for(const room of rooms){
    const {x,z,south,bounds}=room;
    const direction=south?1:-1;
    ends.left=Math.min(ends.left,x-pitch/2);
    ends.right=Math.max(ends.right,x+pitch/2);
    structure.box(width,.20,depth,x,-.10,z+direction*depth/2,'#9d7e6c');
    for(const edge of [bounds.left,bounds.right]){
      structure.box(.12,.95,depth,edge,.46,z+direction*depth/2,'#b09a86');
    }
    structure.box(width,1.12,.13,x,.54,z+direction*depth,'#cabbab');
    const facade=(width-1.18)/2;
    for(const side of [-1,1]){
      structure.box(facade,.62,.13,x+side*(.59+facade/2),.30,z,'#af977f');
      structure.box(.11,.82,.15,x+side*.61,.40,z,'#816957');
    }
    structure.box(1.15,.025,.36,x,.014,z,'#a58264');
  }

  for(const [from,to] of [[ends.left,hall.left],[hall.right,ends.right]]){
    const span=to-from;
    if(span<=0)continue;
    const x=(to+from)/2;
    structure.box(span,.20,hall.back-hall.front,x,-.10,(hall.front+hall.back)/2,'#65717a');
    structure.box(span,.023,1.30,x,.021,3.29,'#90866d');
  }
  for(const x of [ends.left,ends.right]){
    structure.box(.13,.88,hall.back-hall.front,x,.42,3.25,'#9e9183');
  }
  const model=structure.finish('Dorm wing hall and room shells');
  const lockedDoors=new T.InstancedMesh(new T.BoxGeometry(1.15,.87,.11),
    new T.MeshLambertMaterial({color:'#65504b'}),rooms.length);
  lockedDoors.count=0;
  model.add(lockedDoors);
  const doorMatrix=new T.Matrix4();
  for(const room of rooms){
    room.plaque=sign('',room.x,.83,room.z,.90,.24,undefined,128);
    model.add(room.plaque);
  }

  // Move a single furnishings set to the room in view.
  const furnishings=landmarkBuilder(scene,{x:0,y:0,z:0},material);
  const bedX=-width/2+.64, bedZ=-depth+.98;
  furnishings.box(1.01,.36,1.98,bedX,.18,bedZ,'#795b44');
  furnishings.box(1,.15,1.95,bedX,.44,bedZ,'#ddd7c7');
  furnishings.box(.93,.065,1.24,bedX,.54,bedZ+.29,'#717e93');
  furnishings.box(.89,.08,.34,bedX,.53,bedZ-.68,'#f0ede4');
  const deskX=width/2-.67,deskZ=-depth+.44;
  furnishings.box(1.04,.73,.55,deskX,.38,deskZ,'#956e52');
  furnishings.box(1.08,.065,.58,deskX,.77,deskZ,'#b6855f');
  const details=furnishings.finish('Neighbor room furnishings');
  const resident=person('#48626a','#aa7958',4);
  resident.pose(0,false);
  resident.model.position.set(.52,.02,-depth*.55);
  details.add(resident.model);
  model.add(details);

  return {
    rooms,ends,model,number,
    refresh(floor,sectionIndex){
      for(const [index,room] of rooms.entries()){
        room.occupied=(index+floor+sectionIndex)%2===0;
        room.locked=false;
      }
      const vacancies=rooms.filter(room=>!room.occupied);
      const newlyOccupied=Math.round(vacancies.length*3/4);
      const newlyLocked=Math.round(newlyOccupied*3/4);
      const offset=(floor+sectionIndex*3)%vacancies.length;
      for(let index=0;index<newlyOccupied;index++){
        const room=vacancies[(offset+index)%vacancies.length];
        room.occupied=true;
        room.locked=Math.floor((index+1)*newlyLocked/newlyOccupied)>Math.floor(index*newlyLocked/newlyOccupied);
      }

      let count=0,talkable=0;
      for(const room of rooms){
        room.neighbor=room.occupied&&!room.locked?roomNeighbor(talkable++,floor,sectionIndex,dorm):null;
        if(room.locked){
          lockedDoors.setMatrixAt(count++,doorMatrix.makeTranslation(room.x,.435,room.z));
        }
        const colors=room.locked?['#61383a','#ffe5e1']:room.occupied?['#294743','#e3e7bc']:['#54463a','#fff0d8'];
        writeSign(room.plaque,number(room,floor)+(room.locked?' · CLOSED':''),colors);
      }
      lockedDoors.count=count;
      lockedDoors.instanceMatrix.needsUpdate=true;
      lockedDoors.computeBoundingSphere();
    },
    showRoom(room){
      details.visible=Boolean(room);
      if(!room)return;
      details.position.set(room.x,0,room.z);
      details.rotation.y=room.south?Math.PI:0;
      resident.model.visible=!!room.neighbor;
    },
    nearResident(room,x,z){
      const direction=room.south?-1:1;
      return Math.hypot(x-room.x-.52*direction,z-room.z+depth*.55*direction)<1.65;
    },
    blockedByFurniture(room,x,z){
      const direction=room.south?-1:1;
      const localX=(x-room.x)*direction,localZ=(z-room.z)*direction;
      return (Math.abs(localX-bedX)<.67&&Math.abs(localZ-bedZ)<1.16)||
        (Math.abs(localX-deskX)<.69&&Math.abs(localZ-deskZ)<.44);
    },
  };
}
