import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const port=Number(process.env.CHECK_PORT)||5275;
const server=spawn(process.execPath,['tools/serve.js'],{env:{...process.env,PORT:String(port)}});
let browser;
try{
  const [address]=await Promise.race([
    once(server.stdout,'data'),
    once(server,'exit').then(([code])=>{throw Error('Preview server exited with code '+code);}),
  ]);
  assert.match(address.toString(),new RegExp(String(port)));
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BUNDLED?undefined:'chrome',
    args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1100,height:780}});
  page.setDefaultTimeout(25000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('purdue-quality','Low'));
  await page.goto('http://127.0.0.1:'+port);
  await page.waitForFunction(()=>typeof window.campusDebug?.startNightShift==='function',null,{timeout:120000});
  await page.evaluate(()=>campusDebug.startNightShift());
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().inside),true);
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().ambientVisible),false);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().administratorPresent),false);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().couchActorPresent),false);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().studyingStudents),0);
  const panel=page.locator('#night-shift');
  const interaction=panel.locator('#shift-interact');
  const dialog=page.locator('#shift-work');
  await panel.getByText('0 / 13 done').waitFor();
  await page.waitForFunction(()=>campusDebug.nightShift().projectorVisible);
  const parkedCart=await page.evaluate(()=>campusDebug.nightShift().cartPosition);

  async function approach(id){
    const station=await page.evaluate(id=>{
      const {at:[floor,x,z]}=campusDebug.nightShift().stations.find(station=>station.id===id);
      const y={main:-61.7,upper:-56.6,third:-49.85,mechanical:-79.7,brown:-79.7,stewart:-79.7,union:-79.7}[floor];
      campusDebug.setPosition(x,z,y);
      campusDebug.step(12);
      return {floor,actual:campusDebug.walcTest().level,x,z};
    },id);
    if(['main','upper','third'].includes(station.floor))assert.equal(station.actual,station.floor);
    else assert.equal(await page.evaluate(()=>campusDebug.nightShift().zone),station.floor);
    assert.equal(await page.evaluate(()=>campusDebug.nightShift().recording),false);
  }

  async function answer(id,title,...options){
    await approach(id);
    await interaction.getByText(title,{exact:true}).click();
    for(const option of options)await dialog.getByRole('button',{name:option,exact:true}).click();
    await dialog.waitFor({state:'hidden'});
  }

  await approach('report');
  await page.waitForFunction(()=>campusDebug.walcTest().shiftCouchPresent);
  assert.equal(await page.locator('#walc-couch-actions').isVisible(),false);
  await interaction.getByText('Report the couch incident').click();
  await dialog.getByRole('button',{name:'Record video'}).click();
  await panel.getByText(/Recording video/).waitFor();
  await page.waitForFunction(()=>campusDebug.walcTest().shiftCouchPresent);
  await page.waitForFunction(()=>campusDebug.nightShift().hasClip);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().shiftCouchPresent),true);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().couchReported),false);
  assert.equal(await interaction.isVisible(),false);
  await approach('report');
  await interaction.getByText('Show video to admin').click();
  await page.waitForFunction(()=>{
    const video=document.querySelector('#shift-work video');
    return video.readyState>=2&&video.videoWidth>0;
  });
  await page.locator('#shift-work video').evaluate(async video=>{
    await video.play();
    await new Promise(resolve=>video.requestVideoFrameCallback(resolve));
    video.pause();
  });
  await mkdir('labs',{recursive:true});
  await page.screenshot({path:'labs/night-shift-incident-report.png'});
  await dialog.getByRole('button',{name:'Submit video to admin'}).click();
  await panel.getByText(/1 \/ 13 done/).waitFor();
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().couchReported),true);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().shiftCouchPresent),false);
  await page.evaluate(()=>{campusDebug.setPosition(57.7,137.1,-49.85);campusDebug.step(10);});
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().shiftCouchPresent),false);

  await approach('check-in');
  await interaction.getByText('Check in for the shift').click();
  await dialog.getByRole('button',{name:'Morning Crew'}).click();
  await dialog.getByText(/doesn’t match/).waitFor();
  await dialog.getByRole('button',{name:'Night Shift',exact:true}).click();
  const afterCheckIn=await page.evaluate(()=>campusDebug.nightShift());
  assert.equal(afterCheckIn.carrying,false);
  assert.deepEqual(afterCheckIn.cartPosition,parkedCart);
  await answer('lost-found','Reconcile lost and found','Blue bottle · 2F quiet room');
  await approach('projector');
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().projectorVisible),true);
  const projectorTitle='Calibrate the classroom projector';
  await interaction.getByText(projectorTitle,{exact:true}).click();
  const saveCalibration=dialog.getByRole('button',{name:'Save calibration'});
  await saveCalibration.click();
  await dialog.getByText(/needs both alignment and focus/).waitFor();
  async function tune(name,value){
    await dialog.getByRole('slider',{name,exact:true}).evaluate((input,value)=>{
      input.value=String(value);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    },value);
  }
  await tune('Horizontal alignment',0);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await interaction.getByText(projectorTitle,{exact:true}).click();
  assert.equal(await dialog.getByRole('slider',{name:'Horizontal alignment'}).inputValue(),'0');
  await tune('Vertical alignment',0);
  await tune('Focus',9);
  await dialog.getByText('Alignment in range · Image sharp',{exact:true}).waitFor();
  await page.screenshot({path:'labs/night-shift-projector-calibration.png'});
  await saveCalibration.click();
  await dialog.waitFor({state:'hidden'});
  await answer('room-reset','Reset the classroom layout','12 seats','Center');
  await answer('restart','Restart a study computer','Station 04','Restart verified');
  await answer('printing','Clear the print queue','Failed job 42');
  await answer('noise','Check the quiet room','38 dB · within limit');
  await answer('cart','Return the book cart','Pick up cart');
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().carrying),true);
  await approach('cart');
  assert.notDeepEqual(await page.evaluate(()=>campusDebug.nightShift().cartPosition),parkedCart);
  await answer('cart','Return the book cart','Return cart');
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().carrying),false);
  async function positionAt(x,z,y){
    await page.evaluate(([x,z,y])=>{campusDebug.setPosition(x,z,y);campusDebug.step(14);},[x,z,y]);
  }
  async function walkAhead(x,z,zone){
    await page.evaluate(([x,z])=>campusDebug.nightShiftAim(x,z),[x,z]);
    await page.keyboard.down('KeyW');
    try{
      await page.waitForFunction(()=>campusDebug.nightShift().crossing&&
        !document.querySelector('#walc-crossing').hidden,{},{timeout:10000});
    }finally{
      await page.keyboard.up('KeyW');
    }
    await page.waitForFunction(zone=>campusDebug.nightShift().zone===zone&&!campusDebug.nightShift().crossing,zone);
    await page.locator('#walc-crossing').waitFor({state:'hidden'});
  }
  async function walkDoor(label,zone,side=0){
    const {door,source}=await page.evaluate(label=>{
      const district=campusDebug.nightShift();
      return {door:district.doors.find(door=>door.label===label),source:district.zone};
    },label);
    assert.ok(door, label+' at '+source);
    const [x,z]=door.at,[dx,dz]=door.direction;
    const y=source==='outdoors'?undefined:source==='passage'?-84.7:source==='walc'?-61.7:-79.7;
    await positionAt(x-dx*2.4+dz*side,z-dz*2.4-dx*side,y);
    assert.equal(await page.evaluate(()=>campusDebug.nightShift().crossing),false);
    await walkAhead(x,z,zone);
  }
  await positionAt(48,124.9,-61.7);
  assert.equal(await page.evaluate(()=>campusDebug.nightShiftBlocked(48,124.9,-61.7)),true);
  await positionAt(25,135,-61.7);
  await walkAhead(21,135,'outdoors');
  await positionAt(18.6,135);
  await walkAhead(24,135,'walc');
  await positionAt(25,135,-61.7);
  await walkAhead(21,135,'outdoors');

  await page.evaluate(()=>{
    const fountain=campusDebug.fountainRun().fountains.find(entry=>entry.id==='engineering');
    campusDebug.setPosition(fountain.x,fountain.z);
    campusDebug.step(24);
  });
  assert.equal(await page.evaluate(()=>campusDebug.fountainRun().active),false);
  assert.equal(await page.evaluate(()=>campusDebug.fountainRun().currentFountain),null);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  assert.equal(await page.locator('#pete-toggle').isVisible(),false);
  assert.equal(await page.getByLabel('Purdue Pete encounters').isVisible(),false);
  assert.equal(await page.getByLabel('Purdue Pete difficulty').isVisible(),false);
  assert.equal(await page.evaluate(()=>Boolean(campusDebug.threat().position)),false);
  await page.locator('#settings').getByRole('button',{name:'Close',exact:true}).click();

  for(const [name,zone] of [['WALC','walc'],['Mechanical Engineering','mechanical'],['Brown Family Hall','brown'],
    ['Stewart Center','stewart'],['Purdue Memorial Union','union']]){
    console.log('Walking alternate entrance and exit for '+name);
    await walkDoor('Alternate entrance · '+name,zone);
    await walkDoor(zone==='walc'?'Exit to campus · west doors':'Alternate exit to campus','outdoors');
  }

  const walkable=await page.evaluate(()=>{
    const block=(x,z)=>campusDebug.nightShiftBlocked(x,z);
    const step=3, start=[0,10], visited=new Map([[start.join(','),0]]), queue=[start];
    for(let i=0;i<queue.length;i++){
      const [x,z]=queue[i],distance=visited.get(queue[i].join(','));
      for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
        const next=[x+dx,z+dz],key=next.join(',');
        if(!visited.has(key)&&!block(...next)&&!block(x+dx/2,z+dz/2)){
          visited.set(key,distance+step);queue.push(next);
        }
      }
    }
    return {
      wall:[[-66,20],[241,20],[268,400],[214,486],[-24,255],[42,241],[71,375],[203,380],[247,459],[57,125],[111,48],[157,109]].every(([x,z])=>block(x,z)),
      buildings:campusDebug.nightShift().buildings.flatMap(({name,outside,alternate})=>[outside,alternate.outside].map(([x,z])=>({
        name,door:[x,z],doorUnblocked:!block(x,z),
        nearRoute:queue.some(([px,pz])=>{
          const distance=Math.hypot(x-px,z-pz);
          if(distance>=6)return false;
          return [.25,.5,.75].every(t=>!block(x+(px-x)*t,z+(pz-z)*t));
        }),
      }))),
      toUnion:Math.min(...queue.filter(([x,z])=>Math.hypot(214-x,470-z)<8).map(point=>visited.get(point.join(',')))),
    };
  });
  await page.waitForFunction(()=>campusDebug.nightShift().squirrelsVisible>0);
  assert.equal(walkable.wall,true);
  assert.ok(walkable.buildings.every(door=>door.doorUnblocked&&door.nearRoute),JSON.stringify(walkable.buildings));
  assert.ok(walkable.toUnion>400&&walkable.toUnion<720,JSON.stringify(walkable));
  console.log('Walkable fountain–Union route',walkable.toUnion,'m on 3 m grid');
  // The normal title and map travel hooks cannot bypass the district bounds.
  await page.keyboard.press('KeyM');
  const districtMap=page.getByRole('dialog',{name:'Night Shift district'});
  await districtMap.getByText('Outdoor campus',{exact:true}).waitFor();
  await page.screenshot({path:'labs/night-shift-district-map.png'});
  await districtMap.getByRole('button',{name:'Close'}).click();
  const beforeTravel=await page.evaluate(()=>campusDebug.position());
  await page.evaluate(()=>campusDebug.travel('Mackey Arena'));
  assert.deepEqual(await page.evaluate(()=>campusDebug.position()),beforeTravel);

  await positionAt(22,47);
  await walkDoor('Enter Mechanical Engineering','mechanical');
  const benchTitle='Diagnose the training bench';
  await approach('bench');
  await interaction.getByText(benchTitle,{exact:true}).click();
  await dialog.getByRole('button',{name:'Run diagnostic'}).click();
  await dialog.getByRole('progressbar',{name:'Diagnostic progress'}).waitFor();
  await dialog.getByRole('button',{name:'Step away'}).click();
  await positionAt(765,121,-79.7);
  assert.equal(await interaction.isVisible(),false);
  await page.waitForFunction(()=>campusDebug.nightShift().workOrders.bench==='diagnosed');
  await approach('bench');
  await interaction.getByText(benchTitle,{exact:true}).click();
  const readings=await dialog.locator('.shift-bench-row').evaluateAll(rows=>rows.map(row=>{
    const reading=parseFloat(row.querySelector('.shift-bench-value').textContent);
    const [min,max]=row.querySelector('small').textContent.match(/\d+(?:\.\d+)?/g).map(Number);
    return {label:row.querySelector('button').textContent,outside:reading<min||reading>max};
  }));
  assert.equal(readings.filter(reading=>reading.outside).length,1);
  await dialog.getByRole('button',{name:readings.find(reading=>!reading.outside).label}).click();
  await dialog.getByText(/within its reference range/).waitFor();
  await page.screenshot({path:'labs/night-shift-training-bench.png'});
  await dialog.getByRole('button',{name:readings.find(reading=>reading.outside).label}).click();
  await dialog.getByRole('button',{name:'File bench report'}).click();
  await dialog.waitFor({state:'hidden'});
  await positionAt(765,124.5,-79.7);
  await walkDoor('Exit to campus','outdoors');
  await positionAt(209,63);
  await walkDoor('Enter Brown Family Hall','brown',1.6);
  await answer('lab-kit','Return a lab kit','Blue sensor kit','Shelf 2');
  await positionAt(800,124.5,-79.7);
  await walkDoor('Exit to campus','outdoors');
  await positionAt(10.1,395.6);
  await walkDoor('Enter Stewart Center','stewart');
  const deliveryTitle='Deliver the signed event packet';
  await approach('events');
  await interaction.getByText(deliveryTitle,{exact:true}).click();
  const packet=await dialog.locator('.shift-manifest span').textContent();
  const code=packet.replace('Packet ','');
  const wrongPacket=dialog.getByRole('button',{name:/Pick up ST-/}).filter({hasNotText:code}).first();
  await wrongPacket.click();
  await dialog.getByText(/different event/).waitFor();
  await dialog.getByRole('button',{name:'Pick up '+code,exact:true}).click();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().workOrders.delivery.stage),'carrying');
  await positionAt(835,106.6,-79.7);
  await walkDoor('Take the lower passage','passage');
  await page.screenshot({path:'labs/night-shift-lower-passage.png'});
  // Walk the length of the lower level through the actual first-person controls.
  await page.keyboard.down('KeyW');
  await page.waitForFunction(()=>campusDebug.nightShift().crossing,{},{timeout:20000});
  await page.keyboard.up('KeyW');
  await page.waitForFunction(()=>campusDebug.nightShift().zone==='union'&&!campusDebug.nightShift().crossing);
  await approach('events');
  await interaction.getByText(deliveryTitle,{exact:true}).click();
  await dialog.getByText('Packet '+code,{exact:true}).waitFor();
  await page.screenshot({path:'labs/night-shift-packet-delivery.png'});
  await dialog.getByRole('button',{name:'Scan packet at the Union desk'}).click();
  await panel.getByText(/Stewart pickup.*PMU received/).waitFor({state:'attached'});
  await answer('inventory','Close out Union inventory','Missing radio');
  await walkDoor('Take the lower passage','passage');
  await walkDoor('Up to Stewart Center','stewart');
  await walkDoor('Take the lower passage','passage');
  await walkDoor('Up to Purdue Memorial Union','union');
  await positionAt(870,124.5,-79.7);
  await walkDoor('Exit to campus','outdoors');
  assert.ok(Math.abs((await page.evaluate(()=>campusDebug.position()))[0]-214)<.1);
  await panel.getByText('Shift complete · All work orders filed').waitFor();
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().completed.length),13);
  // A new shift can complete the same two-desk job using the outdoor route.
  await page.reload();
  await page.waitForFunction(()=>typeof window.campusDebug?.startNightShift==='function',null,{timeout:120000});
  await page.evaluate(()=>campusDebug.startNightShift());
  await positionAt(25,135,-61.7);
  await walkAhead(21,135,'outdoors');
  await positionAt(10.1,395.6);
  await walkDoor('Enter Stewart Center','stewart');
  await approach('events');
  await interaction.getByText(deliveryTitle,{exact:true}).click();
  const surfaceCode=(await dialog.locator('.shift-manifest span').textContent()).replace('Packet ','');
  await dialog.getByRole('button',{name:'Pick up '+surfaceCode,exact:true}).click();
  await positionAt(835,124.5,-79.7);
  await walkDoor('Exit to campus','outdoors');
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().workOrders.delivery.stage),'carrying');
  await positionAt(214,470);
  await walkDoor('Enter Purdue Memorial Union','union');
  await answer('events',deliveryTitle,'Scan packet at the Union desk');
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().workOrders.delivery.stage),'delivered');
  assert.deepEqual(errors,[]);
  console.log('Night Shift automatic doors, missions, both delivery routes, and evidence passed');
}finally{
  await browser?.close();
  server.kill();
}
