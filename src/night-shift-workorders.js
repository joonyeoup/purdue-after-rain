const readouts=[
  {id:'A',name:'Power rail',expected:'11.8–12.2 V',good:'12.0 V',bad:'9.4 V'},
  {id:'B',name:'Clock module',expected:'59.5–60.5 Hz',good:'60.1 Hz',bad:'48.2 Hz'},
  {id:'C',name:'Load resistor',expected:'95–105 Ω',good:'101 Ω',bad:'143 Ω'},
];
const packets=[
  {code:'ST-104',event:'Student showcase'},
  {code:'ST-208',event:'Film screening'},
  {code:'ST-312',event:'Student org fair'},
];
const pick=list=>list[Math.floor(Math.random()*list.length)];
function node(tag,text,className){
  const element=document.createElement(tag);
  if(text)element.textContent=text;
  if(className)element.className=className;
  return element;
}

export function shiftWorkOrders({show,button,fail,finish,leave,updateNote,canWork,isOpen,stamp}){
  const settings={x:pick([-8,-6,6,8]),y:pick([-7,-5,5,7]),focus:pick([1,2,3])};
  const assignment=pick(packets);
  const bench={phase:'idle',fault:pick(readouts),due:0,replaced:false,watch:null};
  const delivery={stage:'pickup',pickedUp:null,delivered:null};

  function projector(job){
    const surface=node('div',null,'shift-projector');
    const screen=node('div',null,'shift-projector-screen');
    screen.setAttribute('aria-hidden','true');
    const frame=node('div',null,'shift-projector-target');
    const pattern=node('div',null,'shift-projector-pattern');
    for(const [index,glyph] of ['+','×','○','△','□','+'].entries()){
      const bar=node('span',glyph);
      bar.dataset.bar=String(index);
      pattern.append(bar);
    }
    screen.append(frame,pattern);
    const status=node('div',null,'shift-instrument-status');
    status.setAttribute('role','status');
    function refresh(){
      const centered=Math.abs(settings.x)<=1&&Math.abs(settings.y)<=1;
      const sharp=settings.focus>=8;
      pattern.style.transform='translate('+settings.x*2.7+'%, '+settings.y*3.9+'%)';
      pattern.style.filter='blur('+Math.max(0,8-settings.focus)*.72+'px)';
      status.textContent=(centered?'Alignment in range':'Alignment off center')+' · '+(sharp?'Image sharp':'Image blurred');
    }
    surface.append(screen,status);
    for(const [key,title,min,max] of [
      ['x','Horizontal alignment',-10,10],['y','Vertical alignment',-10,10],['focus','Focus',0,10],
    ]){
      const label=node('label',null,'shift-range');
      const input=node('input');
      const value=node('output');
      input.type='range';input.min=min;input.max=max;input.value=settings[key];
      input.setAttribute('aria-label',title);
      value.value=input.value;
      input.oninput=()=>{
        settings[key]=Number(input.value);
        value.value=input.value;refresh();
      };
      label.append(node('span',title),input,value);
      surface.append(label);
    }
    refresh();
    show(job.title,'Center the pattern inside the dashed frame, then adjust focus until the symbols are sharp. Your settings stay put if you step away.',[
      button('Save calibration',()=>{
        if(!canWork(job))return;
        if(Math.abs(settings.x)>1||Math.abs(settings.y)>1||settings.focus<8){
          fail('The image needs both alignment and focus before you can save.');
          return;
        }
        finish(job);
      }),
    ],surface);
  }

  function pollBench(){
    if((bench.phase==='running'||bench.phase==='retesting')&&performance.now()>=bench.due){
      bench.phase=bench.replaced?'verified':'diagnosed';
      const watch=bench.watch;
      bench.watch=null;
      updateNote(bench.replaced?'Bench retest passed.':'Training bench readings are ready.');
      if(isOpen())watch?.render();
    }else if(bench.watch){
      bench.watch.progress.value=bench.watch.duration-Math.max(0,(bench.due-performance.now())/1000);
    }
  }

  function trainingBench(job,notice=''){
    bench.watch=null;
    if(bench.phase==='idle'){
      show(job.title,'Run a diagnostic to unlock the three meter readings. You can leave the bench while it runs.',[
        button('Run diagnostic',()=>{
          if(!canWork(job))return;
          bench.phase='running';bench.due=performance.now()+6000;
          updateNote('Training bench diagnostic is running.');
          trainingBench(job);
        }),
      ]);
      return;
    }
    if(bench.phase==='running'||bench.phase==='retesting'){
      const duration=bench.phase==='running'?6:2;
      const surface=node('div',null,'shift-bench-progress');
      const progress=node('progress');
      progress.max=duration;
      progress.value=duration-Math.max(0,(bench.due-performance.now())/1000);
      progress.setAttribute('aria-label','Diagnostic progress');
      surface.append(progress);
      bench.watch={progress,duration,render:()=>trainingBench(job)};
      show(job.title,bench.replaced?'Checking the replacement module.':'Measuring the power rail, clock module, and load resistor.',[
        button('Step away',leave),
      ],surface);
      return;
    }
    const surface=node('div',null,'shift-bench');
    for(const module of readouts){
      const row=node('div',null,'shift-bench-row');
      const faulty=!bench.replaced&&module===bench.fault;
      row.append(node('strong','Meter '+module.id+' · '+module.name),node('span',faulty?module.bad:module.good,'shift-bench-value'),
        node('small','Reference '+module.expected));
      if(bench.phase==='diagnosed'){
        row.append(button('Replace module '+module.id,()=>{
          if(!canWork(job))return;
          if(!faulty){
            trainingBench(job,'Meter '+module.id+' is within its reference range. Check the other readings.');
            return;
          }
          bench.replaced=true;bench.phase='retesting';bench.due=performance.now()+2000;
          updateNote('Replacement installed. Retest running.');
          trainingBench(job);
        }));
      }
      surface.append(row);
    }
    show(job.title,bench.phase==='verified'?'All three meters are in range. File the completed work order.':
      'Compare the live readings with their reference ranges. Replace the module that is out of range.',
    bench.phase==='verified'?[button('File bench report',()=>{if(canWork(job))finish(job);})]:[],surface);
    if(notice)fail(notice);
  }

  function eventDelivery(job){
    const surface=node('div',null,'shift-manifest');
    surface.append(node('strong',assignment.event),node('span','Packet '+assignment.code));
    if(delivery.stage==='pickup'){
      show(job.title,'Select the signed packet on the work order. Bring it to the Union desk via campus paths or the lower passage.',
        packets.map(packet=>button('Pick up '+packet.code,()=>{
          if(!canWork(job))return;
          if(packet!==assignment){fail('That packet is for a different event. Check the work order.');return;}
          delivery.stage='carrying';delivery.pickedUp=stamp();
          updateNote('Packet '+assignment.code+' collected. Deliver it at PMU.');
          leave();
        })),surface);
      return;
    }
    surface.append(node('small','Stewart pickup · '+delivery.pickedUp));
    show(job.title,'Hand the signed packet to the Union desk. The receipt records your pickup and delivery times.',[
      button('Scan packet at the Union desk',()=>{
        if(!canWork(job))return;
        delivery.stage='delivered';delivery.delivered=stamp();
        finish(job,'Stewart pickup '+delivery.pickedUp+' → PMU received '+delivery.delivered);
      }),
    ],surface);
  }

  return {projector,trainingBench,eventDelivery,
    get packetCarried(){return delivery.stage==='carrying';},
    pollBench,
    close(){bench.watch=null;},
    debug:()=>({bench:bench.phase,delivery:{...delivery}}),
  };
}
