import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import WebSocket from 'ws';
import { shiftVents,shiftVentRange } from '../src/night-shift-vents.js';

const port=Number(process.env.CHECK_PORT)||5276;
const server=spawn(process.execPath,['tools/serve.js'],{env:{...process.env,PORT:String(port)}});
const address='http://127.0.0.1:'+port;
const videoDir=process.env.SHIFT_VIDEO_DIR;
const remotes=[];
let browser;

function remote(name){
  const socket=new WebSocket(address.replace('http','ws')+'/night-shift-room',{origin:address});
  const player={socket,name,send:(...packet)=>socket.send(JSON.stringify(packet))};
  const packets=[];
  socket.on('message',data=>{
    const [kind,...parts]=JSON.parse(data);
    packets.push([kind,...parts]);
    if(kind==='hello')player.id=parts[0];
    if(kind==='room')player.state=parts;
  });
  player.wait=async (predicate,after=0)=>{
    for(let attempt=0;attempt<200;attempt++){
      const match=packets.slice(after).find(predicate);
      if(match)return match;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    throw Error(name+' did not receive the expected packet');
  };
  player.cursor=()=>packets.length;
  player.has=predicate=>packets.some(predicate);
  remotes.push(player);
  return player;
}

try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Server exited '+code);})]);
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BUNDLED?undefined:'chrome',
    args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  const viewport={width:1120,height:720};
  const context=await browser.newContext({
    viewport,...(videoDir?{recordVideo:{dir:videoDir,size:viewport}}:{}),
  });
  const page=await context.newPage();
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('purdue-quality','Low'));
  await page.goto(address);
  assert.equal(await page.getByRole('button',{name:'Campus Night Shift',exact:true}).count(),0);
  await page.getByRole('button',{name:'Night Shift Beta',exact:true}).click({timeout:120000});
  const lobby=page.getByRole('dialog',{name:'Night Shift lobby'});
  await expectVisible(lobby.getByRole('region',{name:'How to play'}).getByText(/start a discussion and vote/));
  await expectVisible(lobby.getByRole('region',{name:'How to play'}).getByText(/Fake assignments/));
  await lobby.getByLabel('Player name').fill('Morgan');
  const roomCodeInput=lobby.getByLabel('Room code');
  assert.ok((await roomCodeInput.boundingBox()).height>=44);
  const testHost=remote('Room code check');
  await testHost.wait(packet=>packet[0]==='hello');
  testHost.send('create','',testHost.name);
  const [,joinCode]=await testHost.wait(packet=>packet[0]==='room');
  await roomCodeInput.fill(joinCode.toLowerCase());
  await roomCodeInput.press('Enter');
  await expectVisible(lobby.getByText('Code '+joinCode+' · 2 / 8 players'));
  const thirdPlayer=remote('Minimum player check');
  await thirdPlayer.wait(packet=>packet[0]==='hello');
  thirdPlayer.send('join',joinCode,thirdPlayer.name);
  await expectVisible(lobby.getByText('Code '+joinCode+' · 3 / 8 players'));
  testHost.send('start');
  await testHost.wait(packet=>packet[0]==='notice'&&packet[1]==='At least 4 players are needed.');
  assert.equal(testHost.state[1],'lobby');
  thirdPlayer.socket.close();
  await lobby.getByRole('button',{name:'Leave room'}).click();
  await expectVisible(lobby.getByRole('button',{name:'Create room'}));
  testHost.socket.close();
  await lobby.getByRole('button',{name:'Create room'}).click();
  await expectVisible(lobby.getByText(/Code .+ · 1 \/ 8 players/));
  const code=await page.locator('#shift-share-code').textContent();
  assert.equal(await lobby.getByRole('button',{name:'Start round'}).isDisabled(),true);
  const guests=[remote('Avery'),remote('Riley'),remote('Jordan')];
  for(const guest of guests){
    await guest.wait(packet=>packet[0]==='hello');
    guest.send('join',code,guest.name);
    await expectVisible(lobby.getByText(guest.name,{exact:true}));
    if(guest===guests[1]){
      await expectVisible(lobby.getByText('Waiting for at least 4 players.'));
      assert.equal(await lobby.getByRole('button',{name:'Start round'}).isDisabled(),true);
    }
  }
  assert.equal(await page.evaluate(()=>campusDebug.nightShift().active),false);
  assert.equal(await page.evaluate(()=>campusDebug.walcTest().inside),false);
  if(videoDir)await page.waitForTimeout(1700);
  await lobby.getByRole('button',{name:'Start round'}).click();
  await page.waitForFunction(()=>campusDebug.nightShift().match?.phase==='playing'&&campusDebug.walcTest().inside);
  await Promise.all(guests.map(guest=>guest.wait(packet=>packet[0]==='room'&&packet[2]==='playing')));
  const host=await page.evaluate(()=>campusDebug.nightShift().match);
  const hostId=host.members.find(member=>member[1]==='Morgan')[0];
  const hostIsImpostor=host.role==='killer';
  const killer=guests.find(guest=>guest.state[5]==='killer');
  const victim=guests.find(guest=>guest!==killer);
  const witnesses=guests.filter(guest=>guest!==victim&&guest!==killer);
  const impostor=hostIsImpostor?{id:hostId,name:'Morgan'}:killer;

  await page.evaluate(()=>{
    campusDebug.setPosition(28.5,135,-61.7);
    campusDebug.nightShiftAim(35,135);
  });
  await page.evaluate(()=>campusDebug.setPosition(34,138,-61.7));
  assert.equal(await page.getByRole('button',{name:'Use vent'}).isVisible(),false);
  const [walcX,walcZ]=shiftVents[0].at;
  await page.evaluate(([x,z])=>campusDebug.setPosition(x,z,-61.7),[walcX,walcZ]);
  if(hostIsImpostor){
    for(const {zone,label,at:[vx,vz],inward:[dx,dz]} of [...shiftVents.slice(1),shiftVents[0]]){
      await expectVisible(page.getByRole('button',{name:'Use vent'}));
      await page.keyboard.press('KeyV');
      await page.getByRole('dialog',{name:'Vent network'}).getByRole('button',{name:label,exact:true}).click();
      await page.waitForFunction(zone=>campusDebug.nightShift().zone===zone&&!campusDebug.nightShift().crossing,zone==='main'?'walc':zone);
      const exit=await page.evaluate(()=>{
        const [x,y,z]=campusDebug.position();
        return {x,z,blocked:campusDebug.nightShiftBlocked(x,z,y)};
      });
      assert.equal(exit.blocked,false,label+' vent exit must be walkable');
      assert.ok(Math.hypot(exit.x-vx,exit.z-vz)<shiftVentRange,label+' exit stays near the grate');
      assert.ok((exit.x-vx)*dx+(exit.z-vz)*dz>1,label+' exit faces into the room');
      await page.waitForTimeout(1100);
    }
  }else{
    await page.keyboard.press('KeyV');
    assert.equal(await page.getByRole('dialog',{name:'Vent network'}).isVisible(),false);
    victim.send('pose','main',walcX,-61.7,walcZ,0);
    victim.send('vent','mechanical');
    killer.send('pose','main',walcX,-61.7,walcZ,0);
    killer.send('vent','mechanical');
    await killer.wait(packet=>packet[0]==='vent'&&packet[1]==='mechanical');
    assert.equal(victim.has(packet=>packet[0]==='vent'),false);
  }
  console.log('Impostor vent access verified · '+(hostIsImpostor?'browser transit':'server transit and crew denial'));
  const positions=new Map(guests.map(guest=>[guest,34]));
  if(killer)positions.set(killer,32);
  positions.set(victim,36);
  const poseTimer=setInterval(()=>{
    for(const [guest,x] of positions)guest.send('pose','main',x,-61.7,135,0);
  },150);
  try{
    await page.waitForFunction(()=>campusDebug.nightShift().match.peers===3);
    await page.evaluate(()=>campusDebug.setPosition(28,141.1,-61.7));
    await page.getByRole('button',{name:'Calibrate the classroom projector',exact:true}).click();
    const task=page.getByRole('dialog',{name:'Calibrate the classroom projector'});
    await expectVisible(task);
    if(hostIsImpostor)await expectVisible(task.getByRole('button',{name:'Stop pretending'}));
    else await expectVisible(task.getByRole('button',{name:'Save calibration'}));
    await witnesses[0].wait(packet=>packet[0]==='pose'&&packet[1]===hostId&&packet[7]===true);
    const afterWork=witnesses[0].cursor();
    if(hostIsImpostor)await task.getByRole('button',{name:'Stop pretending'}).click();
    else await task.getByRole('button',{name:'Close',exact:true}).click();
    await witnesses[0].wait(packet=>packet[0]==='pose'&&packet[1]===hostId&&packet[4]===141.1&&packet[7]===false,afterWork);
    assert.deepEqual(await page.evaluate(()=>campusDebug.nightShift().completed),[]);
    console.log('Visible work animation signal verified for '+(hostIsImpostor?'impostor cover':'crew work'));
    await page.evaluate(()=>{
      campusDebug.setPosition(28.5,135,-61.7);
      campusDebug.nightShiftAim(35,135);
    });

    if(hostIsImpostor){
      await page.keyboard.press('KeyX');
      await expectVisible(page.getByText('Move closer to a crew member.'));
    }else{
      killer.send('hammer',victim.id);
      await new Promise(resolve=>setTimeout(resolve,300));
      assert.equal(await page.evaluate(()=>campusDebug.nightShift().match.phase),'playing');
      assert.equal(await page.getByRole('button',{name:'Swing hammer'}).isVisible(),false);
    }
    positions.set(victim,hostIsImpostor?30.1:33.3);
    await page.waitForTimeout(videoDir?1500:480);
    if(hostIsImpostor)await page.getByRole('button',{name:'Swing hammer'}).click();
    else killer.send('hammer',victim.id);
    await page.waitForFunction(()=>campusDebug.nightShift().match.bodies===1);
    assert.equal(await page.evaluate(()=>campusDebug.nightShift().match.phase),'playing');
    const meeting=page.getByRole('dialog',{name:'Elimination meeting'});
    assert.equal(await meeting.isVisible(),false);
    const witness=witnesses[0];
    positions.set(witness,39);
    await page.evaluate(()=>campusDebug.setPosition(27,135,-61.7));
    await page.locator('#shift-report-body').waitFor({state:'hidden'});
    await page.waitForTimeout(280);
    victim.send('report',victim.id);
    witness.send('report',victim.id);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(()=>campusDebug.nightShift().match.phase),'playing');
    assert.equal(await meeting.isVisible(),false);
    const bodyX=positions.get(victim);
    await page.evaluate(x=>campusDebug.setPosition(x-1.1,135,-61.7),bodyX);
    await expectVisible(page.getByRole('button',{name:'Report body'}));
    await page.keyboard.press('KeyR');
    await expectVisible(meeting.getByText(new RegExp(victim.name+' was eliminated.*Morgan reported the body')));
    assert.equal(await page.evaluate(()=>campusDebug.nightShift().match.bodies),0);
    await victim.wait(packet=>packet[0]==='room'&&packet[2]==='meeting'&&packet[7]===false);
    victim.send('vote',impostor.id);
    victim.send('chat','Spectator-only test');
    witness.send('chat','I saw the hammer by the WALC stairs.');
    await expectVisible(meeting.getByRole('log').getByText(/I saw the hammer/));
    assert.equal(await meeting.getByRole('log').getByText(/Spectator-only test/).count(),0);
    await meeting.locator('#shift-room-draft').fill('Let’s vote before the timer runs out.');
    await meeting.getByRole('button',{name:'Send',exact:true}).click();
    await witness.wait(packet=>packet[0]==='chat'&&packet[2].includes('before the timer'));
    if(videoDir)await page.waitForTimeout(1300);
    await meeting.getByRole('button',{name:hostIsImpostor?'Skip vote':impostor.name,exact:true}).click();
    await expectVisible(meeting.getByText(/Your vote is locked/));
    await expectVisible(meeting.getByText(/1 \/ 3 votes/));
    if(videoDir)await page.waitForTimeout(1100);
    for(const witness of witnesses)witness.send('vote',impostor.id);
    if(killer)killer.send('vote','skip');
    await expectVisible(meeting.getByText(impostor.name+' was voted out. The impostor was caught.'));
    await page.waitForFunction(()=>campusDebug.nightShift().match.winner==='crew');
  }finally{
    clearInterval(poseTimer);
  }
  await page.locator('#shift-room-chat').getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Private room',exact:true}).click();
  const restartCursors=guests.map(guest=>guest.cursor());
  await lobby.getByRole('button',{name:'Start round'}).click();
  await page.waitForFunction(()=>campusDebug.nightShift().match?.phase==='playing');
  await Promise.all(guests.map((guest,i)=>guest.wait(packet=>packet[0]==='room'&&packet[2]==='playing',restartCursors[i])));
  const lastKiller=guests.find(guest=>guest.state[5]==='killer');
  const departure=guests.findIndex(guest=>guest!==lastKiller);
  const [departed]=guests.splice(departure,1);
  departed.send('leave');
  await page.waitForFunction(()=>campusDebug.nightShift().match.count===3);
  const lastVictim=guests.find(guest=>guest!==lastKiller);
  const resetCounts=guests.map(guest=>guest.cursor());
  await page.evaluate(()=>{
    campusDebug.setPosition(28.5,135,-61.7);
    campusDebug.nightShiftAim(35,135);
  });
  const lastPose=setInterval(()=>{
    lastVictim.send('pose','main',30,-61.7,135,0);
    lastKiller?.send('pose','main',31.5,-61.7,135,0);
  },150);
  try{
    await page.waitForFunction(()=>campusDebug.nightShift().match.peers>=1);
    if(lastKiller)lastKiller.send('hammer',lastVictim.id);
    else await page.getByRole('button',{name:'Swing hammer'}).click();
    await Promise.all(guests.map((guest,i)=>guest.wait(packet=>packet[0]==='return-to-lobby',resetCounts[i])));
    await expectVisible(lobby.getByText('Impostor wins. Create or join a room to play again.'));
    await expectVisible(lobby.getByRole('button',{name:'Create room'}));
    assert.equal(await page.evaluate(()=>campusDebug.nightShift().active),false);
    assert.equal(await page.getByRole('dialog',{name:'Elimination meeting'}).isVisible(),false);
  }finally{
    clearInterval(lastPose);
  }
  assert.deepEqual(errors,[]);
  if(videoDir){
    await page.waitForTimeout(1300);
    const recording=page.video();
    await context.close();
    await recording.saveAs(videoDir+'/night-shift-beta-full.webm');
  }
  console.log('Four-player minimum, pre-spawn lobby, room code, range check, discoverable body, report rules, text chat, private ballot, crew victory, parity win and lobby return passed');
}finally{
  for(const {socket} of remotes)socket.terminate();
  server.kill();
  await browser?.close();
}

async function expectVisible(locator){
  await locator.waitFor({state:'visible'});
}
