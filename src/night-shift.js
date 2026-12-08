import * as T from 'three';
import { shiftWorkOrders } from './night-shift-workorders.js';
import { shiftRoomFloor,shiftStations } from './night-shift-district.js';

const floorNames={main:'First floor',upper:'Second floor',third:'Third floor'};
const heights={main:-62,upper:-56.90,third:-50.15};
const desk=['upper',48,121.4];
const cartStart=['main',35.4,121.7];
const cartEnd=['upper',51.7,121.8];
const projectorStation=['main',28,141.1];
const couch=['third',57.7,137.1];
const packetPickup=shiftStations.events.at;
const packetDrop=['union',864.75,111.6];
const jobs=[
  {id:'check-in',title:'Check in for the shift',station:desk,
    brief:'The administrator has a job sheet ready. Confirm the name of today’s crew.',
    steps:[['Which shift are you starting?','Night Shift','Morning Crew','Campus Tour']]},
  {id:'lost-found',title:'Reconcile lost and found',station:desk,
    brief:'Match the property tag to its log entry. The tag says “Blue bottle · 2F quiet room”.',
    steps:[['Select the matching entry.','Blue bottle · 2F quiet room','Blue bottle · 1F classroom','Green bottle · 2F quiet room']]},
  {id:'projector',title:'Calibrate the classroom projector',station:projectorStation},
  {id:'room-reset',title:'Reset the classroom layout',station:['main',67.7,141.2],
    brief:'Use the diagram posted beside the classroom door. It shows four rows of three seats and an open center aisle.',
    steps:[['Which seat count matches the diagram?','12 seats','8 seats','16 seats'],
      ['Where should the aisle be left clear?','Center','Front wall','Window side']]},
  {id:'restart',title:'Restart a study computer',station:['upper',35.7,121.5],
    brief:'A desk tag reads “Frozen login · station 04”.',
    steps:[['Select the station from the tag.','Station 04','Station 02','Station 14'],
      ['The login prompt is back. What should you log?','Restart verified','Monitor missing','Send to printing']]},
  {id:'printing',title:'Clear the print queue',station:['upper',57.5,120.8],
    brief:'Job 42 has failed. The other two jobs are waiting for paper.',
    steps:[['Which job should you clear?','Failed job 42','Waiting job 40','Waiting job 41']]},
  {id:'noise',title:'Check the quiet room',station:['upper',39.12,129.55],
    brief:'The display reads 38 dB. The shift sheet marks readings below 45 dB as acceptable.',
    steps:[['Log the reading.','38 dB · within limit','38 dB · above limit','45 dB · within limit']]},
  {id:'cart',title:'Return the book cart',station:cartStart},
  {id:'bench',title:'Diagnose the training bench',station:shiftStations.bench.at},
  {id:'lab-kit',title:'Return a lab kit',station:shiftStations['lab-kit'].at,
    brief:'The checkout slip says “Blue sensor kit · Shelf 2”.',
    steps:[['Select the kit on the slip.','Blue sensor kit','Green jumper kit','Red battery kit'],
      ['Choose its return shelf.','Shelf 2','Shelf 1','Shelf 3']]},
  {id:'events',title:'Deliver the signed event packet',station:packetPickup},
  {id:'inventory',title:'Close out Union inventory',station:shiftStations.inventory.at,
    brief:'The closing count is twelve table signs, six trays, and one missing radio.',
    steps:[['Which line needs a follow-up?','Missing radio','Twelve table signs','Six trays']]},
  {id:'report',title:'Report the couch incident',station:couch},
];

function projectorRig(){
  const model=new T.Group();
  model.name='Night Shift projector and color-bar test screen';
  const dark=new T.MeshLambertMaterial({color:'#282f38'});
  const silver=new T.MeshLambertMaterial({color:'#b3c0c8'});
  function box(w,h,d,x,y,z,material){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    model.add(mesh);
  }
  // Screen faces down the hall. The portable projector sits alongside the doorway.
  box(1.35,.84,.065,.38,1.58,0,dark);
  box(.075,1.28,.07,-.23,.69,.014,silver);
  box(.075,1.28,.07,.99,.69,.014,silver);
  box(.19,.045,.41,-.23,.025,-.10,dark);
  box(.19,.045,.41,.99,.025,-.10,dark);
  const bars=['#f5ecdc','#e9cb57','#52b8de','#65c778','#d46181','#586dd7'];
  bars.forEach((color,index)=>box(.198,.67,.021,-.121+index*.20,1.58,-.043,new T.MeshBasicMaterial({color})));
  box(.62,.065,.42,-.80,.94,-.04,silver);
  box(.12,.9,.12,-.80,.47,-.04,dark);
  box(.58,.065,.38,-.80,.07,-.04,dark);
  box(.43,.15,.30,-.80,1.045,-.045,dark);
  box(.105,.077,.025,-.89,1.045,-.207,new T.MeshBasicMaterial({color:'#a8ddf5'}));
  return model;
}

export function createNightShift({scene,canvas,position,headingForCart,zone,open,coverMode,prepareRecording,submitReport,onStart}){
  const panel=document.querySelector('#night-shift');
  const modal=document.querySelector('#shift-work');
  const list=panel.querySelector('ul');
  const nearbyButton=panel.querySelector('#shift-interact');
  const recordStatus=panel.querySelector('#shift-rec');
  const summary=panel.querySelector('#shift-summary');
  const heading=modal.querySelector('h2');
  const detail=modal.querySelector('#shift-detail');
  const choices=modal.querySelector('#shift-choices');
  const surface=modal.querySelector('#shift-surface');
  const feedback=modal.querySelector('#shift-feedback');
  const video=modal.querySelector('video');
  const marker=new T.Mesh(new T.RingGeometry(.38,.54,24).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffca73,side:T.DoubleSide,depthWrite:false}));
  marker.name='Night Shift work order';
  marker.visible=false;
  scene.add(marker);
  const cart=new T.Group();
  cart.name='Night Shift book cart';
  const metal=new T.MeshLambertMaterial({color:'#56666b'});
  const shelves=new T.MeshLambertMaterial({color:'#8f7359'});
  for(const [width,height,depth,x,y,z,material] of [
    [.70,.065,.43,0,.19,0,shelves],[.70,.065,.43,0,.67,0,shelves],
    [.055,.81,.055,-.32,.47,-.19,metal],[.055,.81,.055,.32,.47,-.19,metal],
    [.055,.81,.055,-.32,.47,.19,metal],[.055,.81,.055,.32,.47,.19,metal],
    [.70,.055,.055,0,.88,.19,metal],
  ]){
    const part=new T.Mesh(new T.BoxGeometry(width,height,depth),material);
    part.position.set(x,y,z);
    cart.add(part);
  }
  cart.visible=false;
  scene.add(cart);
  const projector=projectorRig();
  projector.position.set(projectorStation[1],heights.main,projectorStation[2]+1.04);
  projector.visible=false;
  scene.add(projector);
  const receipts=new Map();
  let active=false,carrying=false,clip=null,recording=null,note='',startedAt=0;
  let cover=false;
  function stamp(){
    const seconds=Math.floor((performance.now()-startedAt)/1000);
    const pad=value=>String(value).padStart(2,'0');
    return '+'+pad(Math.floor(seconds/60))+':'+pad(seconds%60);
  }
  const work=shiftWorkOrders({show,button,finish,canWork:nearby,isOpen:()=>modal.open,stamp,
    fail:line=>{feedback.textContent=line;},
    leave:()=>modal.close(),
    updateNote:line=>{note=line;updateList();},
  });
  function stationFor(job){
    if(cover)return job.station;
    if(job.id==='report'&&clip)return desk;
    if(job.id==='cart'&&carrying)return cartEnd;
    if(job.id==='events'&&work.packetCarried)return packetDrop;
    return job.station;
  }
  function nearby(job){
    const [floor,x,z]=stationFor(job);
    return zone()===floor&&Math.hypot(position.x-x,position.z-z)<1.65;
  }
  function pendingAtPlayer(){
    if(cover)return jobs.find(nearby);
    const incident=jobs.at(-1);
    if(clip&&!receipts.has(incident.id)&&nearby(incident))return incident;
    return jobs.find(job=>!receipts.has(job.id)&&nearby(job));
  }
  function location(job){
    if(job.id==='report')return clip?'Second floor · admin desk':'Third floor · couches';
    if(job.id==='cart')return carrying?'Second floor · cart return':'First floor · book cart';
    if(job.id==='projector')return 'First floor · west classroom door';
    if(job.id==='events')return work.packetCarried?'PMU · Union desk':'Stewart Center · Event services';
    if(shiftStations[job.id])return shiftStations[job.id].name;
    return floorNames[job.station[0]];
  }
  function updateList(){
    summary.textContent=cover?'Fake work orders · Use them as cover':receipts.size===jobs.length?'Shift complete · All work orders filed':
      receipts.size+' / '+jobs.length+' done'+(note?' · '+note:'');
    list.replaceChildren(...jobs.map(job=>{
      const li=document.createElement('li'), receipt=cover?null:receipts.get(job.id);
      li.textContent=receipt?'✓ '+job.title+' · '+receipt:job.title+' · '+location(job);
      return li;
    }));
  }
  function button(label,action){
    const node=document.createElement('button');
    node.type='button';
    node.textContent=label;
    node.onclick=action;
    return node;
  }
  function show(title,line,buttons,instrument){
    heading.textContent=title;
    detail.textContent=line;
    feedback.textContent='';
    video.hidden=true;
    surface.replaceChildren(...(instrument?[instrument]:[]));
    choices.replaceChildren(...buttons);
    if(!modal.open)open(modal);
    (choices.firstElementChild??surface.querySelector('button,input'))?.focus();
  }
  function finish(job,receipt){
    receipts.set(job.id,receipt??location(job)+' · '+stamp());
    note=job.title+' filed';
    updateList();
    modal.close();
  }
  function quiz(job,step=0){
    const [question,correct,...wrong]=job.steps[step];
    const options=[...wrong];
    options.splice((jobs.indexOf(job)+step)%3,0,correct);
    show(job.title,(step===0?job.brief+' ':'')+question,options.map(option=>button(option,()=>{
      if(option!==correct){feedback.textContent='That entry doesn’t match the shift sheet. Try again.';return;}
      if(step+1<job.steps.length)quiz(job,step+1);
      else finish(job);
    })));
  }
  function startVideo(){
    if(typeof MediaRecorder!=='function'||typeof canvas.captureStream!=='function'){
      feedback.textContent='This browser cannot record the game canvas. Try Chrome for this mission.';
      return;
    }
    let stream;
    try{
      stream=canvas.captureStream(20);
      const recorder=new MediaRecorder(stream);
      const chunks=[];
      recorder.addEventListener('dataavailable',event=>{if(event.data.size)chunks.push(event.data);});
      recorder.addEventListener('stop',()=>{
        stream.getTracks().forEach(track=>track.stop());
        const session=recording;
        if(session?.recorder!==recorder)return;
        recording=null;
        recordStatus.hidden=true;
        if(!session.failed&&chunks.length){
          clip=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType||chunks[0].type}));
          note='Clip ready. Take it to the second-floor admin desk.';
        }else note='Recording interrupted. Try again by the couches.';
        updateList();
      });
      recorder.addEventListener('error',()=>{
        if(recording?.recorder===recorder){recording.failed=true;stopVideo();}
      });
      prepareRecording();
      recorder.start();
      recording={recorder,remaining:3,failed:false};
      recordStatus.hidden=false;
      modal.close();
    }catch{
      stream?.getTracks().forEach(track=>track.stop());
      feedback.textContent='Recording could not start. Check browser support and try again.';
    }
  }
  function stopVideo(){
    if(recording?.recorder.state!=='inactive')recording?.recorder.stop();
  }
  function report(job){
    if(!clip){
      show(job.title,'Record three seconds of the incident by the couches. Take it to the second-floor admin desk.',[
        button('Record video',startVideo),
      ]);
      return;
    }
    show('File incident report','Review the clip and submit it at the second-floor admin desk.',[
      button('Submit video to admin',()=>{
        if(!nearby(job))return;
        submitReport();
        finish(job);
      }),
    ]);
    video.src=clip;
    video.hidden=false;
  }
  function interact(){
    const job=pendingAtPlayer();
    if(!job||recording||modal.open)return;
    if(cover){
      show(job.title,'Pretend to work here while the others are nearby.',[
        button('Stop pretending',()=>modal.close()),
      ]);
    }else if(job.id==='report')report(job);
    else if(job.id==='cart'){
      show(job.title,carrying?'This is the marked return spot next to the admin desk.':'Pick up the cart here and return it to the marked spot by the second-floor desk.',[
        button(carrying?'Return cart':'Pick up cart',()=>{
          if(carrying){finish(job);carrying=false;}
          else{carrying=true;note='Take the cart to the second-floor return spot.';updateList();modal.close();}
        }),
      ]);
    }else if(job.id==='projector')work.projector(job);
    else if(job.id==='bench')work.trainingBench(job);
    else if(job.id==='events')work.eventDelivery(job);
    else quiz(job);
  }
  nearbyButton.onclick=interact;
  modal.addEventListener('close',()=>{video.pause();work.close();});
  function start(){
    if(active)return;
    active=true;
    startedAt=performance.now();
    panel.hidden=false;
    updateList();
    onStart();
  }
  document.querySelector('#shift-start').onclick=start;
  return {
    start,
    resetIncident(){
      const previous=recording;
      recording=null;
      if(previous&&previous.recorder.state!=='inactive')previous.recorder.stop();
      recordStatus.hidden=true;
      video.removeAttribute('src');
      if(clip)URL.revokeObjectURL(clip);
      clip=null;
      receipts.delete('report');
      note='';
      updateList();
    },
    get active(){return active;},
    get busy(){return Boolean(recording)||modal.open;},
    get recording(){return Boolean(recording);},
    interact,
    recordingTarget:[59.99,137.1],
    update(dt){
      if(!active)return;
      const nextCover=coverMode();
      if(nextCover!==cover){
        cover=nextCover;
        modal.close();
        updateList();
      }
      work.pollBench();
      if(recording){
        if(zone()!=='third')recording.failed=true;
        recording.remaining-=dt;
        if(recording.failed||recording.remaining<=0)stopVideo();
      }
      const currentZone=zone();
      const job=!recording?pendingAtPlayer():null;
      nearbyButton.hidden=!job;
      if(job)nearbyButton.textContent=!cover&&job.id==='report'&&clip?'Show video to admin':job.title;
      // Highlight the nearest unfinished station on the current floor.
      let closest=null,distance=Infinity;
      for(const work of jobs){
        const [floor,x,z]=stationFor(work);
        if(floor!==currentZone||(!cover&&receipts.has(work.id)))continue;
        const d=Math.hypot(position.x-x,position.z-z);
        if(d<distance){distance=d;closest=[floor,x,z];}
      }
      marker.visible=Boolean(closest)&&!recording;
      if(closest)marker.position.set(closest[1],(heights[closest[0]]??shiftRoomFloor)+.045,closest[2]);
      const cartStation=receipts.has('cart')?cartEnd:cartStart;
      cart.visible=carrying||currentZone===cartStation[0];
      if(carrying){
        const heading=headingForCart();
        cart.rotation.y=heading;
        cart.position.set(position.x-Math.sin(heading)*.87,position.y-.30,position.z-Math.cos(heading)*.87);
      }else{
        cart.rotation.y=0;
        cart.position.set(cartStation[1]+.65,heights[cartStation[0]],cartStation[2]+.25);
      }
      projector.visible=currentZone==='main';
    },
    debug:()=>({active,cover,carrying,hasClip:Boolean(clip),recording:Boolean(recording),
      cartPosition:cart.position.toArray(),projectorVisible:projector.visible,
      workOrders:work.debug(),
      completed:[...receipts.keys()],stations:jobs.map(job=>({id:job.id,at:stationFor(job)}))}),
  };
}
