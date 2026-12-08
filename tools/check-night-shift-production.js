import assert from 'node:assert/strict';
import {once} from 'node:events';
import {chromium} from 'playwright';
import WebSocket from 'ws';

const origin=new URL(process.env.CHECK_ORIGIN??'http://localhost:5280');
const guestOrigin=new URL(process.env.CHECK_GUEST_ORIGIN??origin);
const socketUrl=new URL('/night-shift-room',guestOrigin);
socketUrl.protocol=socketUrl.protocol==='https:'?'wss:':'ws:';
const sockets=[];
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BUNDLED?undefined:'chrome',
  args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1100,height:780}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('purdue-quality','Low'));
  await page.goto(origin.href);
  await page.getByRole('button',{name:'Night Shift Beta',exact:true}).click({timeout:120000});
  assert.equal(await page.locator('#story-start').count(),0);
  const lobby=page.getByRole('dialog',{name:'Night Shift lobby'});
  await lobby.getByLabel('Player name').fill('Release check');
  await lobby.getByRole('button',{name:'Create room'}).click();
  await lobby.getByText(/Code [A-Z0-9]{5} · 1 \/ 8 players/).waitFor();
  const code=await lobby.locator('#shift-share-code').textContent();
  const start=lobby.getByRole('button',{name:'Start round'});
  for(let i=2;i<=4;i++){
    const guest=new WebSocket(socketUrl,{origin:guestOrigin.origin,handshakeTimeout:10000});
    sockets.push(guest);
    const [data]=await once(guest,'message',{signal:AbortSignal.timeout(10000)});
    assert.equal(JSON.parse(data.toString())[0],'hello');
    guest.send(JSON.stringify(['join',code,'Release guest '+i]));
    await lobby.getByText('Code '+code+' · '+i+' / 8 players').waitFor();
    assert.equal(await start.isDisabled(),i<4);
  }
  await start.click();
  await lobby.waitFor({state:'hidden'});
  await page.locator('#shift-zone').getByText('WALC · First floor',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Production Night Shift Beta joins a hosted room and spawns only after four players join.');
}finally{
  for(const socket of sockets)socket.terminate();
  await browser.close();
}
