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
  await page.goto('http://127.0.0.1:'+port);
  await page.getByRole('button',{name:'Campus Night Shift',exact:true}).click({timeout:60000});
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().inside),true);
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
  assert.equal(await page.locator('#walc-couch-actions').isVisible(),false);
  await interaction.getByText('Report the couch incident').click();
  await dialog.getByRole('button',{name:'Record video'}).click();
  await panel.getByText(/Recording video/).waitFor();
  await page.waitForFunction(()=>campusDebug.nightShift().hasClip);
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
  await answer('projector','Test a classroom projector','HDMI','Picture verified');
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
  async function useDoor(label,zone){
    await panel.getByRole('button',{name:label}).click();
    await page.waitForFunction(zone=>campusDebug.nightShift().zone===zone,zone);
  }
  await positionAt(48,124.9,-61.7);
  assert.equal(await page.evaluate(()=>campusDebug.nightShiftBlocked(48,124.9,-61.7)),true);
  await positionAt(24.5,135,-61.7);
  await page.getByRole('button',{name:'Leave WALC'}).click();
  await page.waitForFunction(()=>campusDebug.nightShift().zone==='outdoors',{},{timeout:15000});
  await page.locator('#walc-crossing').waitFor({state:'hidden'});

  const walkable=await page.evaluate(()=>{
    const block=(x,z)=>campusDebug.nightShiftBlocked(x,z);
    const step=5, start=[0,10], visited=new Map([[start.join(','),0]]), queue=[start];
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
      wall:[[-66,20],[241,20],[268,400],[214,486]].every(([x,z])=>block(x,z)),
      buildings:campusDebug.nightShift().buildings.map(({name,outside:[x,z]})=>({
        name,doorUnblocked:!block(x,z),
        nearRoute:queue.some(([px,pz])=>Math.hypot(x-px,z-pz)<8),
      })),
      toUnion:Math.min(...queue.filter(([x,z])=>Math.hypot(214-x,470-z)<8).map(point=>visited.get(point.join(',')))),
    };
  });
  assert.equal(walkable.wall,true);
  assert.ok(walkable.buildings.every(door=>door.doorUnblocked&&door.nearRoute),JSON.stringify(walkable.buildings));
  assert.ok(walkable.toUnion>400&&walkable.toUnion<720,JSON.stringify(walkable));
  console.log('Walkable fountain–Union route',walkable.toUnion,'m on 5 m grid');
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
  await useDoor('Enter Mechanical Engineering','mechanical');
  await answer('bench','Check the training bench','Meter B');
  await page.screenshot({path:'labs/night-shift-mechanical.png'});
  await positionAt(765,124.5,-79.7);
  await useDoor('Exit to campus','outdoors');
  await positionAt(209,63);
  await useDoor('Enter Brown Family Hall','brown');
  await answer('lab-kit','Return a lab kit','Blue sensor kit','Shelf 2');
  await positionAt(800,124.5,-79.7);
  await useDoor('Exit to campus','outdoors');
  await positionAt(10.1,395.6);
  await useDoor('Enter Stewart Center','stewart');
  await answer('events','Verify the event booking','S-104');
  await positionAt(835,106.6,-79.7);
  await useDoor('Take the lower passage','passage');
  await page.screenshot({path:'labs/night-shift-lower-passage.png'});
  // Walk the length of the lower level through the actual first-person controls.
  await page.keyboard.down('KeyW');
  await page.evaluate(()=>campusDebug.step(518));
  await page.keyboard.up('KeyW');
  await useDoor('Up to Purdue Memorial Union','union');
  await answer('inventory','Close out Union inventory','Missing radio');
  await positionAt(870,124.5,-79.7);
  await useDoor('Exit to campus','outdoors');
  assert.ok(Math.abs((await page.evaluate(()=>campusDebug.position()))[0]-214)<.1);
  await panel.getByText('Shift complete · All work orders filed').waitFor();
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().completed.length),13);
  assert.deepEqual(errors,[]);
  console.log('Night Shift missions and recorded evidence passed');
}finally{
  await browser?.close();
  server.kill();
}
