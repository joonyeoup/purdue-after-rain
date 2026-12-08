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
  await panel.getByText('0 / 9 done').waitFor();
  await page.waitForFunction(()=>campusDebug.nightShift().projectorVisible);
  const parkedCart=await page.evaluate(()=>campusDebug.nightShift().cartPosition);

  async function approach(id){
    const station=await page.evaluate(id=>{
      const {at:[floor,x,z]}=campusDebug.nightShift().stations.find(station=>station.id===id);
      const y={main:-61.7,upper:-56.6,third:-49.85}[floor];
      campusDebug.setPosition(x,z,y);
      campusDebug.step(12);
      return {floor,actual:campusDebug.walcTest().level,x,z};
    },id);
    assert.equal(station.actual,station.floor);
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
  await panel.getByText(/1 \/ 9 done/).waitFor();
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
  await panel.getByText('Shift complete · All work orders filed').waitFor();
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().completed.length),9);
  assert.deepEqual(errors,[]);
  console.log('Night Shift missions and recorded evidence passed');
}finally{
  await browser?.close();
  server.kill();
}
