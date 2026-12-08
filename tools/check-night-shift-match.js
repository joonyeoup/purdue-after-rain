import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';

const port=Number(process.env.CHECK_PORT)||5276;
const server=spawn(process.execPath,['tools/serve.js'],{env:{...process.env,PORT:String(port)}});
const address='http://127.0.0.1:'+port;
const videoDir=process.env.SHIFT_VIDEO_DIR;
let browser;
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Server exited '+code);})]);
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BUNDLED?undefined:'chrome',
    args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  const viewport={width:1120,height:720};
  const players=await Promise.all(['Host','Guest'].map(async name=>{
    const context=await browser.newContext({
      viewport,...(videoDir?{recordVideo:{dir:videoDir,size:viewport}}:{}),
    });
    const page=await context.newPage();
    page.setDefaultTimeout(35000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('purdue-quality','Low'));
    await page.goto(address);
    await page.getByRole('button',{name:'Campus Night Shift',exact:true}).click({timeout:90000});
    await page.getByRole('button',{name:'Private room',exact:true}).click();
    await page.getByLabel('Player name').fill(name);
    return {page,context,errors};
  }));
  const [host,guest]=players.map(player=>player.page);
  await host.getByRole('button',{name:'Create room'}).click();
  await host.waitForFunction(()=>campusDebug.nightShift().match?.code);
  const code=await host.evaluate(()=>campusDebug.nightShift().match.code);
  await guest.getByLabel('Room code').fill(code);
  await guest.getByRole('button',{name:'Join room'}).click();
  await host.getByText('Code '+code+' · 2 / 8 players').waitFor();
  await host.getByRole('button',{name:'Start round'}).click();
  await Promise.all(players.map(({page})=>page.waitForFunction(()=>campusDebug.nightShift().match?.phase==='playing')));
  const hostIsImpostor=await host.evaluate(()=>campusDebug.nightShift().match.role==='killer');
  const impostor=players[hostIsImpostor?0:1];
  const crew=players[hostIsImpostor?1:0];

  await impostor.page.keyboard.press('KeyT');
  await impostor.page.locator('#shift-room-draft').fill('Checking the WALC classroom.');
  await impostor.page.getByRole('button',{name:'Send',exact:true}).click();
  await impostor.page.getByRole('log').getByText(/Checking the WALC classroom/).waitFor();
  await impostor.page.locator('#shift-room-chat').getByRole('button',{name:'Close',exact:true}).click();
  await crew.page.keyboard.press('KeyT');
  await crew.page.getByRole('log').getByText(/Checking the WALC classroom/).waitFor();
  await crew.page.locator('#shift-room-chat').getByRole('button',{name:'Close',exact:true}).click();

  async function place(page,x,z,lookX,lookZ){
    await page.evaluate(([x,z,lookX,lookZ])=>{
      campusDebug.setPosition(x,z,-61.7);
      campusDebug.nightShiftAim(lookX,lookZ);
      campusDebug.step(8);
    },[x,z,lookX,lookZ]);
  }
  await Promise.all([
    place(impostor.page,28.5,135,35,135),
    place(crew.page,34,135,27,135),
  ]);
  await impostor.page.waitForFunction(()=>campusDebug.nightShift().match.peers===1);
  assert.equal(await crew.page.getByRole('button',{name:'Swing hammer'}).isVisible(),false);
  await impostor.page.keyboard.press('KeyX');
  await impostor.page.getByText('Move closer to a crew member.').waitFor();
  await place(crew.page,30.2,135,27,135);
  if(videoDir)await impostor.page.waitForTimeout(1500);
  await impostor.page.getByRole('button',{name:'Swing hammer'}).click();
  await crew.page.getByText('Eliminated · Impostor won').waitFor();
  await impostor.page.getByText('Crew member eliminated.').waitFor();
  await impostor.page.getByText('Impostor won',{exact:true}).waitFor();
  assert.equal(await crew.page.evaluate(()=>campusDebug.nightShift().match.alive),false);
  for(const {errors} of players)assert.deepEqual(errors,[]);
  if(videoDir){
    await impostor.page.waitForTimeout(2000);
    const recording=impostor.page.video();
    await Promise.all(players.map(({context})=>context.close()));
    await recording.saveAs(videoDir+'/impostor-full.webm');
  }
  console.log('Private room, both roles, text chat, range check, hammer attack, and elimination passed');
}finally{
  await browser?.close();
  server.kill();
}
