import { roomEffects } from '../server/world-effects.js';
import { fireLifetime, paintLifetime } from '../src/world-effects-rules.js';
import * as T from 'three';
import { makePete, hammerImpactPhase } from '../src/pete-model.js';
import { chromium, devices } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { crouchFlag, punchFlag, waveFlag } from '../src/emotes.js';
import { chapterCount, completeObjective, curriculum, newStory, objective, readStory, report, storyKey } from '../src/story.js';
import { dormBoxIds, dormsFor, roommatesFor, supportedDorms } from '../src/story-chapter-one.js';
import { storyDormProfile } from '../src/story-dorm-floors.js';
import { majors, studentProfile } from '../src/majors.js';
import { roomMessage, roomPlayer } from '../server/room.js';
import { campusWeather } from '../src/climate.js';
const port=Number(process.env.CHECK_PORT)||5188;
const {model:mascot,aimStrike,strike}=makePete(new T.Scene());
const hammer=mascot.getObjectByName('Pete’s hammer');
mascot.position.set(6,.4,11);
mascot.rotation.y=1.7;
const cap=()=>hammer.localToWorld(new T.Vector3(.498,.86,.04));
for(const [height,distance] of [[.7,2.27],[1.36,1.92],[1.36,2.27],[2.78,2.27]]){
  const target=new T.Vector3(-.12,height,distance);
  aimStrike(target);
  strike(hammerImpactPhase-.05);
  const before=cap();
  strike(hammerImpactPhase);
  const contact=cap();
  const opposite=hammer.localToWorld(new T.Vector3(-.498,.86,.04));
  const normal=contact.clone().sub(opposite).normalize();
  assert.ok(contact.distanceTo(mascot.localToWorld(target.clone()))<.10,'The flat hammer cap should meet the player');
  assert.ok(contact.y<before.y&&normal.y<-.85,'The end cap should face down toward the strike');
}

const roster=Array.from({length:96},(_,i)=>studentProfile(i));
assert.equal(new Set(roster.map(student=>student.major.id)).size,majors.length);
assert.equal(roster.filter(student=>student.major.name.endsWith('Engineering')).length,68);
assert.equal(roster.filter(student=>student.major.id==='cm').length,4);
for(const major of majors){
  const schedule=curriculum(major.id);
  assert.deepEqual(schedule.map(term=>term.length),[2,2,2,2]);
  for(const lesson of schedule.flat()){
    assert.ok(lesson.place&&lesson.topic);
    assert.equal(lesson.assignment.length,4);
    assert.equal(lesson.exam.length,4);
    assert.equal(lesson.lecture.question.length,4);
    assert.notEqual(lesson.lecture.question[0],lesson.exam[0]);
  }
}
assert.equal(chapterCount,8);
for(const dorm of supportedDorms){
  const profile=storyDormProfile(dorm);
  const roommateCount=['Shreve Hall','Earhart Hall','McCutcheon Hall'].includes(dorm)?1:2;
  const gender=dormsFor('Man').includes(dorm)?'Man':'Woman';
  assert.equal(roommatesFor(gender,dorm).length,roommateCount);
  assert.ok(profile.sections.every(section=>section.floors.includes(3)));
  assert.ok(profile.beds>0);
}
assert.deepEqual(storyDormProfile('Meredith Hall').sections[0].floors,[1,2,3]);
assert.deepEqual(storyDormProfile('Meredith South').sections.map(section=>section.floors.length),[8,6,6]);
assert.deepEqual(storyDormProfile('Windsor Halls').sections.map(section=>section.floors.length),[3,4,3,3,3]);
const preview=newStory({name:'Test Sawyer',major:'cm',gender:'Woman',dorm:'Meredith South'});
const previewSchedule=curriculum(preview.major);
assert.equal(objective(preview,previewSchedule).label,'Move the boxes');
assert.equal(report(preview).aura,0);
assert.equal(report(preview).gpa,null);
assert.equal(readStory({getItem:()=>JSON.stringify({...preview,gender:'Man'})}),null);
const pastPreview={...preview,firstWeek:{intro:'unpack',plan:'study',eveningDone:true,followedUp:true,complete:true}};
assert.deepEqual(readStory({getItem:()=>JSON.stringify(pastPreview)}),preview);
preview.firstWeek.boxes=[...dormBoxIds];
assert.equal(objective(preview,previewSchedule).label,'Get to know your roommate');
preview.firstWeek.hallChoice='explore';
preview.firstWeek.visited=['312','314'];
assert.equal(objective(preview,previewSchedule).label,'Get to know your roommate');
const oldWeek={boxes:[...dormBoxIds],hallChoice:'explore',visited:['312','314']};
assert.deepEqual(readStory({getItem:()=>JSON.stringify({...preview,firstWeek:oldWeek})}),preview);
preview.firstWeek.roommateIntro={hometown:'',reason:'The program'};
preview.firstWeek.lunch='accepted';
assert.equal(objective(preview,previewSchedule).place,'Ford Dining Court');
preview.firstWeek.lunch='Salad bar';
assert.equal(objective(preview,previewSchedule).label,'Decide what to do after lunch');
preview.firstWeek.bgr='bgr';
assert.equal(objective(preview,previewSchedule).place,'Krach Lawn');
preview.firstWeek.bgrDone=true;
assert.equal(readStory({getItem:()=>JSON.stringify(preview)}).firstWeek.nextMorning,'BGR group breakfast');
preview.firstWeek.nextMorning='BGR group breakfast';
assert.equal(objective(preview,previewSchedule).label,'Talk to Chris about tonight');
preview.firstWeek.partyChoice='yes';
assert.equal(objective(preview,previewSchedule).label,'Find the party on Third Street');
preview.firstWeek.partyDone=true;
assert.equal(objective(preview,previewSchedule).label,'BGR group breakfast');
assert.deepEqual(readStory({getItem:()=>JSON.stringify(preview)}),preview);
const character=newStory({name:'  Test Sawyer  ',major:'cm',gender:'Man',dorm:dormsFor('Man')[0]});
delete character.firstWeek;
const plan=curriculum(character.major);
assert.equal(character.name,'Test Sawyer');
assert.equal(objective(character,plan).label,'Attend lecture');
assert.match(completeObjective(character,false),/Try again/);
assert.equal(objective(character,plan).label,'Attend lecture');
completeObjective(character,true);
completeObjective(character,true);
assert.match(completeObjective(character,false),/Retake/);
assert.equal(objective(character,plan).label,'Attend lecture');
for(let i=0;i<8;i++){
  completeObjective(character,true);
  completeObjective(character,i%2===0);
  completeObjective(character,true);
}
assert.deepEqual(report(character),{semester:4,credits:24,gpa:3,aura:0});
assert.equal(objective(character,plan).place,'Elliott Hall of Music');
completeObjective(character);
assert.equal(objective(character,plan),null);
assert.deepEqual(readStory({getItem:()=>JSON.stringify(character)}),character);
assert.equal(readStory({getItem:()=>JSON.stringify({...character,step:5})}),null);

const sender=roomPlayer(), broadcasts=[], echoes=[];
const send=(packet,now)=>roomMessage(JSON.stringify(packet),sender,msg=>broadcasts.push(msg),now,msg=>echoes.push(msg));
assert.equal(send(['chat',' ','me'],1000),false);
assert.equal(send(['chat','x'.repeat(161),'me'],1000),false);
assert.equal(send(['chat','hello','invalid'],1000),false);
assert.equal(send(['chat','WALC <3','me'],1000),true);
assert.deepEqual(broadcasts,[['chat',sender.id,'WALC <3','me']]);
assert.deepEqual(echoes,broadcasts);
assert.equal(send(['chat','duplicate','me'],1100),false);
assert.deepEqual(echoes.at(-1),['chat-wait']);
assert.equal(send(['chat','next','cs'],2400),true);
assert.equal(send(['pose',0,0,0,0,0,0,0,7],2600),false);
assert.equal(send(['pose',0,0,0,0,0,0,0],2600),true);
assert.equal(broadcasts.at(-1)[2].at(-1),0);
assert.equal(send(['pose',0,0,0,0,0,0,0,crouchFlag|waveFlag],2800),true);
assert.equal(broadcasts.at(-1)[2].at(-1),crouchFlag|waveFlag);
assert.equal(send(['pose',0,0,0,0,0,1,0,punchFlag],3000),true);
assert.equal(broadcasts.at(-1)[2].at(-1),0);


const owner=crypto.randomUUID(), another=crypto.randomUUID(), mark='01'+btoa('AZBQ');
const effects=roomEffects();
const example={position:[-17,0,27,0,0,0,0,0]};
const packets=[], receive=packet=>packets.push(packet);
const noBroadcast=()=>{};
const timestamp=50000;
assert.ok(effects.handle(['paint',owner,[-17,.4,29],[0,1,0],mark],example,receive,noBroadcast,timestamp));
assert.equal(packets[0][1].until-timestamp,paintLifetime);
assert.equal(packets[0][1].owner,undefined);
assert.ok(effects.handle(['clear-paint',another],example,receive,noBroadcast,timestamp));
effects.snapshot(receive,timestamp+paintLifetime-1);
assert.equal(packets.at(-1)[1].length,1);
effects.snapshot(receive,timestamp+paintLifetime);
assert.equal(packets.at(-1)[1].length,0);
assert.ok(effects.handle(['paint',owner,[-17,.4,29],[0,1,0],mark],example,receive,noBroadcast,timestamp+paintLifetime));
assert.ok(effects.handle(['clear-paint',owner],example,receive,noBroadcast,timestamp+paintLifetime));
assert.equal(packets.at(-1)[0],'paint-remove');
assert.ok(effects.handle(['ignite','engineering'],example,receive,noBroadcast,timestamp+paintLifetime));
effects.snapshot(receive,timestamp+paintLifetime+fireLifetime-1);
assert.equal(packets.at(-1)[2].length,1);
effects.snapshot(receive,timestamp+paintLifetime+fireLifetime);
assert.equal(packets.at(-1)[2].length,0);

async function createPainting(page){
  await page.keyboard.press('KeyP');
  const pad=page.locator('#paint-canvas');
  await pad.waitFor();
  const rect=await pad.boundingBox();
  await page.getByRole('button',{name:'Orange',exact:true}).click();
  await page.mouse.move(rect.x+48,rect.y+175);
  await page.mouse.down();
  await page.mouse.move(rect.x+126,rect.y+53,{steps:22});
  await page.mouse.move(rect.x+211,rect.y+175,{steps:22});
  await page.mouse.up();
  await page.getByRole('button',{name:'Spray',exact:true}).click();
  await page.locator('#paint-dialog').waitFor({state:'hidden'});
}

let snowyTime=Math.ceil(Date.now()/150000)*150000+14000;
while(campusWeather(snowyTime).kind!=='snow')snowyTime+=150000;
const server=spawn(process.execPath,['tools/serve.js',...(process.env.CHECK_DIST?['dist']:[])],{env:{...process.env,PORT:String(port),CAMPUS_TEST_TIME:String(snowyTime)},stdio:['ignore','pipe','inherit']});
let browser;
try{
  await once(server.stdout,'data');
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BUNDLED?undefined:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  await mkdir('labs',{recursive:true});
  const beaconUrl='https://static.cloudflareinsights.com/beacon.min.js';
  async function testContext(options){
    const context=await browser.newContext(options);
    if(process.env.CHECK_DIST)await context.route(beaconUrl,route=>route.fulfill({
      contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'',
    }));
    return context;
  }
  async function runViewportSuite(mobile){
    const context=await testContext(mobile?devices['iPhone 13']:{viewport:{width:1440,height:900},deviceScaleFactor:1});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
    if(!mobile&&!process.env.CHECK_DIST)await page.addInitScript(()=>{
      window.chaseTones=0;
      const create=AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator=function(){
        window.chaseTones++;
        return create.call(this);
      };
    });
    await page.goto('http://127.0.0.1:'+port);
    await page.waitForFunction(()=>!document.querySelector('#play').disabled||document.querySelector('#loading span').textContent?.includes('could not'),{},{timeout:45000});
    assert.equal(await page.locator('#loading span').textContent(),'Campus ready',errors.join('\n'));
    if(process.env.CHECK_DIST){
      assert.equal(await page.locator('[id^="story-"]').count(),0);
      assert.equal(await page.locator(`script[src="${beaconUrl}"][data-cf-beacon]`).count(),1);
      await page.keyboard.press('KeyL');
      assert.equal(await page.locator('dialog[open]').count(),0);
    }
    const mode=mobile?'phone':'desktop';
    await page.screenshot({path:`labs/${mode}-title.png`});
    await page.locator('#title-major').selectOption('cm');
    await page.reload();
    await page.locator('#play:not(:disabled)').waitFor({timeout:45000});
    assert.equal(await page.locator('#title-major').inputValue(),'cm');
    await page.locator('#play').click();
    assert.equal(await page.locator('#hud-major').textContent(),'Construction Management');
    assert.ok(await page.locator('#hud').isVisible());
    await page.locator('#emote-menu summary').click();
    await page.locator('#emote-crouch').click();
    assert.equal(await page.locator('#emote-crouch').getAttribute('aria-pressed'),'true');
    if(!process.env.CHECK_DIST){
      await page.locator('#emote-wave').click();
      assert.equal(await page.evaluate(()=>campusDebug.emotes().local),crouchFlag|waveFlag);
      await page.screenshot({path:`labs/${mode}-emotes.png`});
    }
    await page.locator('#emote-crouch').click();
    assert.equal(await page.locator('#emote-crouch').getAttribute('aria-pressed'),'false');
    await page.locator('#emote-menu summary').click();
    if(!mobile&&!process.env.CHECK_DIST){
      const initial=await page.evaluate(()=>window.campusDebug.position());
      await page.keyboard.down('KeyW');await page.waitForTimeout(750);await page.keyboard.up('KeyW');
      const after=await page.evaluate(()=>window.campusDebug.position());
      assert.ok(Math.hypot(after[0]-initial[0],after[2]-initial[2])>.5);
      const metrics=await page.evaluate(()=>{window.campusDebug.travel('Engineering Fountain');window.campusDebug.step(2);return window.campusDebug.bench();});
      assert.equal(metrics.error,0);
      console.log('Desktop ground-level GPU-synced benchmark',metrics);
      const population=await page.evaluate(()=>window.campusDebug.population());
      assert.ok(population.students>=90&&population.stops>=80&&population.signals>=50&&population.cars>=15&&population.scooters>=8);
      console.log('Campus population and traffic controls',population);
      const moving=await page.evaluate(()=>{
        const before=campusDebug.movingTraffic();
        campusDebug.step(30);
        return campusDebug.movingTraffic().some(([x,z],i)=>Math.hypot(x-before[i][0],z-before[i][1])>1);
      });
      assert.ok(moving,'Street vehicles should move along their routes');
      const places=await page.evaluate(()=>window.campusDebug.places());
      assert.ok(places.shops.length>=10);
      for(const name of ["Henni's Hair Shop",'Eclectic Massage Studio','Shen Ye @ Harrison Grill']){
        assert.ok(places.shops.find(place=>place.name===name)?.arrival,name+' should have an exterior approach');
      }
      assert.ok(places.shops.filter(place=>place.name==='Starbucks').length>=2);
      console.log('Mapped storefronts and dining destinations',places.shops.length);
      await page.screenshot({path:'labs/desktop-walk.png'});
      const student=await page.evaluate(()=>campusDebug.approachStudent());
      assert.ok(student?.major.name);
      await page.locator('#student-talk').waitFor({state:'visible'});
      await page.keyboard.press('KeyC');
      await page.locator('#student-dialog').waitFor({state:'visible'});
      assert.equal(await page.locator('#student-major').textContent(),student.major.name);
      assert.equal(await page.locator('#student-line').textContent(),student.complaint);
      await page.screenshot({path:'labs/student-dialogue.png'});
      await page.locator('#student-reply').click();
      assert.equal(await page.locator('#student-line').textContent(),student.reply);
      await page.locator('#student-dialog [data-close]').click();
      await page.evaluate(()=>window.campusDebug.travel('Purdue Bell Tower'));
      await page.waitForTimeout(320);
      const heading=await page.evaluate(()=>window.campusDebug.heading());
      await page.mouse.move(720,430);
      await page.mouse.down();
      await page.mouse.move(756,430,{steps:5});
      await page.waitForTimeout(260);
      assert.equal(await page.locator('#activity').textContent(),'');
      await page.mouse.up();
      assert.ok(Math.abs(await page.evaluate(()=>window.campusDebug.heading())-heading)>.05);
      await page.evaluate(()=>window.campusDebug.travel('Purdue Bell Tower'));
      await page.waitForTimeout(320);
      await page.keyboard.down('KeyQ');
      await page.waitForFunction(()=>document.querySelector('#activity').textContent==='Web attached');
      await page.screenshot({path:'labs/desktop-swing.png'});
      await page.keyboard.up('KeyQ');
      await page.evaluate(()=>{window.campusDebug.goToBus();window.campusDebug.step(2);});
      await page.waitForFunction(()=>document.querySelector('#bus-prompt').textContent.includes('to board'));
      await page.keyboard.press('KeyE');
      await page.waitForFunction(()=>document.querySelector('#activity').textContent.includes('Campus Loop'));
      await page.evaluate(()=>window.campusDebug.advance(17));
      await page.locator('#bus-party').waitFor({state:'visible',timeout:20000});
      await page.locator('#bus-party').click();
      await page.waitForFunction(()=>document.querySelector('#bus-prompt').textContent.includes('44-ounce cup with'));
      await page.screenshot({path:'labs/desktop-bus.png'});
    }
    if(mobile&&!process.env.CHECK_DIST){
      const mobileMem=await page.evaluate(()=>window.campusDebug.mobileMemory());
      console.log('Mobile memory profile',{tier:mobileMem.tier,totalTrackedMB:mobileMem.totalTrackedMB,geometryMB:mobileMem.geometryMB,textureGpuMB:mobileMem.textureGpuMB,canvasMB:mobileMem.canvasMB,canvases:mobileMem.canvasCount,lazy:mobileMem.lazy});
      assert.equal(mobileMem.tier,0,'Phone Auto quality should start in Low tier');
      assert.ok(mobileMem.canvasMB<=45,'Phone 2D canvas memory exceeded budget: '+mobileMem.canvasMB+' MB');
      assert.ok(mobileMem.textureGpuMB<=50,'Phone GPU texture memory exceeded budget: '+mobileMem.textureGpuMB+' MB');
      assert.ok(mobileMem.totalTrackedMB<=340,'Phone total tracked memory exceeded budget: '+mobileMem.totalTrackedMB+' MB');
      const before=await page.evaluate(()=>window.campusDebug.position());
      await page.evaluate(()=>{
        const pad=document.querySelector('#stick'), rect=pad.getBoundingClientRect();
        const capture=pad.setPointerCapture;
        pad.setPointerCapture=()=>{};
        pad.dispatchEvent(new PointerEvent('pointerdown',{pointerId:8,clientX:rect.x+rect.width/2,clientY:rect.y+8}));
        pad.setPointerCapture=capture;
      });
      await page.waitForTimeout(850);
      await page.evaluate(()=>document.querySelector('#stick').dispatchEvent(new PointerEvent('pointerup')));
      const after=await page.evaluate(()=>window.campusDebug.position());
      assert.ok(Math.hypot(after[0]-before[0],after[2]-before[2])>.5);
    }
    await page.locator('#map-button').click();
    assert.ok(await page.locator('#map').isVisible());
    for(const name of ['Ross-Ade Stadium','Rankin Track & Field','Sinninger Pond','Elliott Hall of Music','Chi Omega','Neon Cactus','Target','Harry’s Chocolate Shop','Shreve Hall','Hicks Undergraduate Library','Stewart Center','CoRec','Phi Delta Theta Basketball Court','Purdue Memorial Union Terraces','St. Thomas Aquinas Catholic Center','Red Wok','VERVE West Lafayette','Campus Edge on Pierce','RISE on Chauncey',"Henni's Hair Shop",'Eclectic Massage Studio','Neil Armstrong Statue','John Purdue Statue','John Purdue Gravesite',
      'Tommy Johnston Neighborhood Park','Wetherill Laboratory of Chemistry','Brown Laboratory of Chemistry',
      'Chaney-Hale Hall of Science','Forney Hall of Chemical Engineering','Grissom Hall','Physics Building',
      'Mechanical Engineering Building','Brown Family Hall of Electrical Engineering','AM:PM General Store','Delta Tau Delta','Kappa Sigma','Historic Alpha Tau Omega House','210 W Wood Street',
      "McDonald's · Stadium Avenue","McDonald's · State Street"]){
      assert.equal(await page.locator('#destinations').getByRole('button',{name,exact:true}).count(),1,'Map destination: '+name);
    }
    const mapSize=await page.locator('#map').boundingBox();
    assert.ok(mapSize.width>(await page.evaluate(()=>innerWidth))*.89);
    await page.getByRole('searchbox',{name:'Search places'}).fill('University Hall');
    assert.ok(await page.locator('#destinations').getByRole('button',{name:/University Hall/}).isVisible());
    await page.getByRole('button',{name:'Zoom in',exact:true}).click();
    await page.getByRole('button',{name:'My location',exact:true}).click();
    await page.getByRole('searchbox',{name:'Search places'}).fill('Neon Cactus');
    assert.equal(await page.locator('#destinations button:visible').count(),1);
    await page.locator('#destinations').getByRole('button',{name:'Neon Cactus',exact:true}).click();
    assert.match(await page.locator('#map-summary').textContent(),/walking route/);
    assert.equal(await page.locator('#map-sign').textContent(),'NEON CACTUS');
    await page.screenshot({path:`labs/${mode}-map.png`});
    await page.getByRole('button',{name:'Start directions'}).click();
    assert.equal(await page.locator('#map').isVisible(),false);
    await page.waitForFunction(()=>document.querySelector('#nav-place').textContent==='Neon Cactus');
    assert.match(await page.locator('#nav-step').textContent(),/· [\d.]+ (m|km)/);
    await page.getByRole('button',{name:'Stop directions'}).click();
    await page.locator('#nav-guide').waitFor({state:'hidden'});
    await page.locator('#map-button').click();
    await page.getByRole('searchbox',{name:'Search places'}).fill('Target');
    await page.locator('#destinations').getByRole('button',{name:'Target',exact:true}).click();
    await page.getByRole('button',{name:'Fast travel'}).click();
    assert.equal(await page.locator('#map').isVisible(),false);
    await page.waitForFunction(()=>document.querySelector('#place').textContent==='Target');
    await page.locator('#settings-button').click();
    assert.equal(await page.locator('#settings-major').inputValue(),'cm');
    await page.locator('#settings-major').selectOption('aae');
    assert.equal(await page.locator('#hud-major').textContent(),'Aeronautical and Astronautical Engineering');
    await page.locator('#time').fill('12');
    await page.locator('#settings [data-close]').click();
    await page.waitForFunction(()=>document.querySelector('#weather').textContent==='12:00');
    if(!mobile&&!process.env.CHECK_DIST){
      for(const [name,slug] of [['Hicks Undergraduate Library','hicks'],['Stewart Center','stewart'],['CoRec','corec']]){
        await page.evaluate(name=>{campusDebug.travel(name);campusDebug.step(2);},name);
        await page.waitForFunction(name=>document.querySelector('#place').textContent===name,name);
        await page.screenshot({path:'labs/'+slug+'.png'});
      }
      const movement=await page.evaluate(()=>{
        function pace(run){
          campusDebug.travel('Engineering Mall');
          campusDebug.aim(0);
          const press=type=>{
            window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}));
            if(run)window.dispatchEvent(new KeyboardEvent(type,{code:'ShiftLeft'}));
          };
          const before=campusDebug.position();
          press('keydown');campusDebug.advance(1);press('keyup');
          const after=campusDebug.position();
          return Math.hypot(after[0]-before[0],after[2]-before[2]);
        }
        return {walk:pace(false),run:pace(true)};
      });
      assert.ok(movement.run>9&&movement.run>movement.walk*2.4,JSON.stringify(movement));
      await page.evaluate(()=>{campusDebug.travel('Engineering Mall');campusDebug.aim(0);});
      await page.keyboard.press('KeyZ');
      const lowPace=await page.evaluate(()=>{
        const before=campusDebug.position();
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(1);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        const after=campusDebug.position();
        return Math.hypot(after[0]-before[0],after[2]-before[2]);
      });
      assert.ok(lowPace>1&&lowPace<movement.walk*.6,JSON.stringify({lowPace,walk:movement.walk}));
      await page.keyboard.press('KeyZ');

      assert.ok(await page.evaluate(()=>{
        campusDebug.travel('Engineering Mall');return campusDebug.encounter();
      }));
      await page.waitForFunction(()=>document.querySelector('#pete-alert').textContent==='Purdue Pete is chasing you');
      await page.evaluate(()=>campusDebug.advance(1.55));
      assert.equal(await page.evaluate(()=>window.chaseTones),10,'The proximity horn should schedule two five-tone blasts');
      await page.keyboard.press('KeyM');
      await page.getByRole('button',{name:'Center map on Purdue Pete'}).click();
      const hunter=await page.evaluate(()=>campusDebug.threat().position);
      await page.evaluate(()=>campusDebug.step(5));
      assert.deepEqual(await page.evaluate(()=>campusDebug.threat().position),hunter);
      await page.screenshot({path:'labs/pete-map.png'});
      await page.locator('#map [data-close]').click();
      await page.evaluate(()=>{campusDebug.aim(0,-.50);campusDebug.step(2);});
      await createPainting(page);
      await page.waitForFunction(()=>campusDebug.worldEffects().paintRendered===1);
      await page.screenshot({path:'labs/spray-paint.png'});
      assert.ok(await page.evaluate(()=>campusDebug.encounter(true)));
      await page.waitForFunction(()=>campusDebug.threat().phase==='caught');
      assert.equal(await page.evaluate(()=>campusDebug.worldEffects().paint),0);
      await page.evaluate(()=>campusDebug.advance(.32));
      await page.screenshot({path:'labs/pete-catch.png'});
      await page.evaluate(()=>campusDebug.advance(2.4));
      await page.locator('#pete-caught').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>window.chaseTones),16,'Three hammer strikes should schedule two impact tones each');
      await page.locator('#pete-retry').click();
      assert.equal(await page.evaluate(()=>campusDebug.threat().phase),'quiet');
      await page.locator('#pete-alert').waitFor({state:'hidden'});
      await page.waitForFunction(()=>document.querySelector('#place').textContent==='Engineering Mall');

      await page.evaluate(()=>campusDebug.setWeather('rain'));
      await page.locator('#conditions').getByText('Rain').waitFor();
      await page.screenshot({path:'labs/rain.png'});
      await page.keyboard.press('KeyX');
      assert.equal(await page.evaluate(()=>campusDebug.snowballs()),0);

      await page.evaluate(()=>campusDebug.setWeather('snow'));
      await page.locator('#throw-hint').waitFor();
      await page.keyboard.press('KeyR');
      await page.waitForFunction(()=>document.querySelector('#activity').textContent.startsWith('Scooter ·'));
      const scooterRun=await page.evaluate(()=>{
        const before=campusDebug.position();
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(1.2);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        const after=campusDebug.position();
        return Math.hypot(after[0]-before[0],after[2]-before[2]);
      });
      assert.ok(scooterRun>9);
      await page.screenshot({path:'labs/snow-scooter.png'});
      await page.keyboard.press('KeyR');
      // The player can coast into the fountain during the screenshot, so the HUD may show wading.
      await page.waitForFunction(()=>!document.body.classList.contains('riding')&&
        !document.querySelector('#activity').textContent.startsWith('Scooter ·'));
      await page.evaluate(()=>{
        campusDebug.travel('Engineering Mall');
        campusDebug.aim(0);
        if(!campusDebug.encounter())throw Error('Could not start Pete chase');
        campusDebug.advance(2.4);
      });
      for(let hit=1;hit<=3;hit++){
        await page.evaluate(()=>{
          const [x,,z]=campusDebug.position(),[tx,,tz]=campusDebug.threat().position;
          campusDebug.aim(Math.atan2(tx-x,z-tz),.14);
        });
        await page.keyboard.press('KeyX');
        await page.evaluate(()=>campusDebug.advance(1));
        const message=hit===3?'Purdue Pete backed off':'Purdue Pete staggered · '+hit+'/3';
        await page.getByText(message,{exact:true}).waitFor({timeout:4500});
        if(hit===1)await page.screenshot({path:'labs/pete-snowball.png'});
      }
      assert.equal(await page.evaluate(()=>campusDebug.threat().phase),'quiet');
    }
    if(!mobile&&!process.env.CHECK_DIST){
      await page.evaluate(()=>campusDebug.setWeather('clear'));
      for(const [name,file] of [
        ['Neil Armstrong Statue','armstrong-statue'],['John Purdue Statue','john-purdue-statue'],
        ['John Purdue Gravesite','john-purdue-gravesite'],['Stadium Avenue','stadium-mcdonalds'],
        ['Delta Tau Delta','delta-tau-delta'],['Tommy Johnston Neighborhood Park','tommy-johnston-cookout'],
        ['Phi Delta Theta Basketball Court','phi-basketball-court'],['Purdue Memorial Union Terraces','pmu-terraces'],
        ['St. Thomas Aquinas Catholic Center','saint-toms'],
        ['Wetherill Laboratory of Chemistry','wetherill'],['Brown Laboratory of Chemistry','brown-chemistry'],
        ['Chaney-Hale Hall of Science','chaney-hale'],['Forney Hall of Chemical Engineering','forney'],
        ['Grissom Hall','grissom'],['Physics Building','physics'],['Mechanical Engineering Building','mechanical-engineering'],
        ['Brown Family Hall of Electrical Engineering','electrical-engineering'],
      ]){
        await page.evaluate(name=>{campusDebug.travel(name);campusDebug.step(2);},name);
        await page.screenshot({path:'labs/'+file+'.png'});
      }
      await page.evaluate(()=>campusDebug.travel('Tommy Johnston Neighborhood Park'));
      await page.evaluate(()=>campusDebug.advance(2));
      assert.equal(await page.evaluate(()=>campusDebug.neighborhood().dancers),48);
      assert.equal(await page.locator('#ampm-offer').isVisible(),false);
      assert.equal(await page.evaluate(()=>campusDebug.neighborhood().arrest),false);
      const approachAmpm=async()=>{
        await page.evaluate(()=>{
          campusDebug.travel('AM:PM General Store');
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
          campusDebug.advance(1.36);
          window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        });
        await page.locator('#ampm-offer').waitFor({state:'visible'});
      };
      await approachAmpm();
      await page.screenshot({path:'labs/ampm-offer.png'});
      await page.keyboard.press('KeyH');
      await page.locator('#ampm-offer').waitFor({state:'hidden'});
      await page.evaluate(()=>campusDebug.advance(5));
      assert.equal(await page.locator('#ampm-arrest').isVisible(),false);
      assert.equal(await page.locator('#ampm-offer').isVisible(),false);

      await approachAmpm();
      await page.locator('#ampm-accept').click();
      await page.locator('#ampm-offer').waitFor({state:'hidden'});
      await page.evaluate(()=>campusDebug.advance(3.7));
      await page.screenshot({path:'labs/ampm-officers.png'});
      await page.evaluate(()=>campusDebug.advance(1));
      await page.getByRole('dialog',{name:'Arrested outside AM:PM'}).waitFor({state:'visible'});
      await page.getByRole('button',{name:'Run away',exact:true}).click();
      await page.locator('#police-alert').waitFor();
      await page.evaluate(()=>{
        for(const code of ['KeyW','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keydown',{code}));
        campusDebug.advance(3.3);
        for(const code of ['KeyW','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keyup',{code}));
      });
      await page.getByText('You escaped the police.',{exact:true}).waitFor();
      assert.ok(!await page.locator('#ampm-arrest').isVisible());

      await approachAmpm();
      await page.locator('#ampm-accept').click();
      await page.evaluate(()=>campusDebug.advance(4.6));
      await page.getByRole('button',{name:'Run away',exact:true}).click();
      await page.evaluate(()=>campusDebug.advance(2.2));
      await page.getByText('The officers caught up with you.',{exact:true}).waitFor();
      assert.ok(!await page.locator('#ampm-run').isVisible());
      await page.locator('#ampm-retry').click();

      await approachAmpm();
      await page.getByRole('button',{name:/Enter AM:PM/}).click();
      await page.waitForFunction(()=>campusDebug.ampm().inside);
      await page.screenshot({path:'labs/ampm-interior.png'});
      await page.evaluate(()=>{
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));
        campusDebug.advance(.55);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));
      });
      const checkout=page.getByRole('button',{name:/Checkout/});
      await checkout.click();
      await page.getByRole('button',{name:'Buy a snack',exact:true}).click();
      await page.getByText('Purchased a snack.',{exact:true}).waitFor();
      await checkout.click();
      await page.getByRole('button',{name:'Buy a beer',exact:true}).click();
      await page.getByText('Can I see your ID for the beer?',{exact:true}).waitFor();
      await page.getByRole('button',{name:'Present real ID',exact:true}).click();
      await page.getByText('Purchased a beer.',{exact:true}).waitFor();
      await checkout.click();
      await page.getByText('Bag · 1 snack · 1 beer',{exact:true}).waitFor();

      await page.getByRole('button',{name:'Buy a vape',exact:true}).click();
      await page.getByText('Can I see your ID for the vape?',{exact:true}).waitFor();
      await page.getByRole('button',{name:'Present fake ID',exact:true}).click();
      await page.getByRole('dialog',{name:'Arrested inside AM:PM'}).waitFor();
      assert.deepEqual(await page.evaluate(()=>campusDebug.ampm().purchases),{snack:1,beer:1,vape:0});
      assert.ok(!await page.locator('#ampm-run').isVisible());
      await page.locator('#ampm-retry').click();
      await page.waitForFunction(()=>document.querySelector('#place').textContent==='Engineering Mall');
      await page.evaluate(()=>campusDebug.travel('VERVE West Lafayette'));
      await page.locator('#settings-button').click();
      await page.locator('#time').fill('1');
      await page.locator('#settings [data-close]').click();
      await page.waitForFunction(()=>document.querySelector('#weather').textContent==='01:00'&&campusDebug.neighborhood().arrest);
      await page.evaluate(()=>campusDebug.advance(7));
      const night=await page.evaluate(()=>campusDebug.neighborhood());
      assert.ok(night.arrest&&night.elapsed>=7&&night.elapsed<17);
      await page.screenshot({path:'labs/verve-1am.png'});
      await page.locator('#settings-button').click();
      await page.locator('#time').fill('2');
      await page.locator('#settings [data-close]').click();
      await page.waitForFunction(()=>!campusDebug.neighborhood().arrest);
      await page.evaluate(()=>{
        campusDebug.travel('Phi Delta Theta');
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(4);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await page.locator('#phi-door').waitFor();
      await page.keyboard.press('KeyI');
      await page.locator('#phi-entry').waitFor();
      assert.ok(await page.locator('#phi-submit').isDisabled());
      await page.getByRole('radio',{name:"What's the password",exact:true}).check();
      await page.getByLabel('Your answer',{exact:true}).fill('incorrect');
      await page.getByRole('button',{name:'Enter',exact:true}).click();
      await page.locator('#phi-entry-feedback').getByText(/incorrect/).waitFor();
      assert.equal(await page.evaluate(()=>campusDebug.worldEffects().indoors),false);
      await page.getByLabel('Your answer',{exact:true}).fill('mOrRiSoN');
      await page.getByLabel('Your answer',{exact:true}).press('Enter');
      await page.waitForFunction(()=>campusDebug.worldEffects().indoors);
      await page.screenshot({path:'labs/phi-interior.png'});
      await page.evaluate(()=>{campusDebug.aim(Math.PI,-.47);campusDebug.step(2);});
      await createPainting(page);
      await page.waitForFunction(()=>campusDebug.worldEffects().paintRendered===1);
      await page.keyboard.press('KeyI');
      await page.waitForFunction(()=>!campusDebug.worldEffects().indoors&&campusDebug.worldEffects().paintRendered===0);
      await page.keyboard.press('KeyI');
      await page.getByRole('radio',{name:'Who is the 7th immortal phi',exact:true}).check();
      await page.getByLabel('Your answer',{exact:true}).fill('VaRuN   RaO');
      await page.getByRole('button',{name:'Enter',exact:true}).click();
      await page.waitForFunction(()=>campusDebug.worldEffects().indoors);
      await page.keyboard.press('KeyI');
      await page.waitForFunction(()=>!campusDebug.worldEffects().indoors);

      await page.evaluate(()=>{
        campusDebug.travel('Engineering Mall');
        campusDebug.aim(Math.atan2(-8,-9));
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(2.55);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await page.locator('#ignite-button').waitFor();
      await page.keyboard.press('KeyB');
      await page.waitForFunction(()=>campusDebug.worldEffects().health<95);
      await page.screenshot({path:'labs/campus-fire.png'});
      await page.waitForFunction(()=>campusDebug.worldEffects().health<75);

      const deliveryScene=await page.evaluate(()=>{
        const before=campusDebug.deliveryRobots();
        campusDebug.approachDeliveryRobot();
        campusDebug.step(10);
        const after=campusDebug.deliveryRobots();
        return {count:after.length,moving:after.some((point,i)=>Math.hypot(point[0]-before[i][0],point[2]-before[i][2])>.1)};
      });
      assert.deepEqual(deliveryScene,{count:9,moving:true});
      await page.screenshot({path:'labs/starship-delivery-robot.png'});

      // Stability & budget regression stress test: rapid multi-landmark travel,
      // weather cycling, quality-tier switching, and context-loss recovery.
      const stress=await page.evaluate(async()=>{
        const stops=['Engineering Fountain','Purdue Bell Tower','Purdue Memorial Union','WALC',
          'Harry’s Chocolate Shop','Mackey Arena','CoRec','210 W Wood Street','Neon Cactus'];
        const tiers=['Low','Medium','High'];
        const weathers=['clear','rain','snow'];
        const peak={Low:{calls:0,triangles:0},Medium:{calls:0,triangles:0},High:{calls:0,triangles:0}};
        let glErrors=0;
        function runTour(){
          for(let i=0;i<stops.length;i++){
            const tier=tiers[i%tiers.length];
            campusDebug.setQuality(tier);
            campusDebug.setWeather(weathers[i%weathers.length]);
            campusDebug.travel(stops[i]);
            campusDebug.step(6);
            const b=campusDebug.bench(4);
            if(b.error!==0)glErrors++;
            if(b.calls>peak[tier].calls)peak[tier].calls=b.calls;
            if(b.triangles>peak[tier].triangles)peak[tier].triangles=b.triangles;
          }
          campusDebug.setQuality('Medium');
          campusDebug.setWeather('clear');
          campusDebug.travel('Engineering Fountain');
          campusDebug.step(4);
        }
        // Pass 1 warms up lazy Three.js geometry uploads for all visited chunks;
        // Pass 2 verifies zero steady-state geometry or texture leaks.
        runTour();
        const afterPass1=campusDebug.memory();
        runTour();
        const afterPass2=campusDebug.memory();
        const canvas=document.querySelector('#scene');
        const gl=canvas.getContext('webgl2');
        const loseExt=gl?.getExtension('WEBGL_lose_context');
        let pausedWhileLost=false, hudRestored=false;
        if(loseExt){
          const lostPromise=new Promise(resolve=>canvas.addEventListener('webglcontextlost',e=>{
            setTimeout(()=>{pausedWhileLost=e.defaultPrevented&&document.querySelector('#hud').hidden;resolve();},0);
          },{once:true}));
          const restoredPromise=new Promise(resolve=>canvas.addEventListener('webglcontextrestored',()=>{
            setTimeout(()=>{hudRestored=!document.querySelector('#hud').hidden;resolve();},0);
          },{once:true}));
          loseExt.loseContext();
          await lostPromise;
          loseExt.restoreContext();
          await restoredPromise;
        }else{
          const lost=new Event('webglcontextlost',{cancelable:true});
          canvas.dispatchEvent(lost);
          pausedWhileLost=lost.defaultPrevented&&document.querySelector('#hud').hidden;
          canvas.dispatchEvent(new Event('webglcontextrestored'));
          hudRestored=!document.querySelector('#hud').hidden;
        }
        const restoreBench=campusDebug.bench(2);
        return {afterPass1,afterPass2,peak,glErrors,pausedWhileLost,hudRestored,restoreError:restoreBench.error,usedRealLoseExt:!!loseExt};
      });
      console.log('Stability stress test',stress);
      assert.equal(stress.glErrors,0,'No WebGL errors during travel/weather/quality stress test');
      assert.ok(stress.peak.Low.calls<=240&&stress.peak.Low.triangles<=520000,'Low tier exceeded budget: '+JSON.stringify(stress.peak.Low));
      assert.ok(stress.peak.Medium.calls<=320&&stress.peak.Medium.triangles<=720000,'Medium tier exceeded budget: '+JSON.stringify(stress.peak.Medium));
      assert.ok(stress.peak.High.calls<=380&&stress.peak.High.triangles<=860000,'High tier exceeded budget: '+JSON.stringify(stress.peak.High));
      assert.ok(stress.afterPass2.geometries<=stress.afterPass1.geometries+4,'Geometry leak detected: '+JSON.stringify({pass1:stress.afterPass1,pass2:stress.afterPass2}));
      assert.ok(stress.afterPass2.textures<=stress.afterPass1.textures+2,'Texture leak detected: '+JSON.stringify({pass1:stress.afterPass1,pass2:stress.afterPass2}));
      assert.ok(stress.pausedWhileLost&&stress.hudRestored&&stress.restoreError===0,'WebGL context loss/restore should pause and resume cleanly: '+JSON.stringify({pausedWhileLost:stress.pausedWhileLost,hudRestored:stress.hudRestored,restoreError:stress.restoreError}));
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(mode+' interaction checks passed');
  }

  async function runStorySuite(){
    if(process.env.CHECK_DIST)return;
    const storyContext=await browser.newContext({viewport:{width:1100,height:780}});
    const storyErrors=[];
    async function openStoryPage(){
      const page=await storyContext.newPage();
      page.on('pageerror',error=>storyErrors.push(error.message));
      await page.addInitScript(()=>localStorage.setItem('purdue-pete','off'));
      await page.goto('http://127.0.0.1:'+port);
      const start=page.locator('#story-start:not(:disabled)');
      await start.waitFor({timeout:45000});
      await start.click();
      return {page,setup:page.locator('#story-setup'),journal:page.locator('#story-journal')};
    }
    let {page:storyPage,setup,journal}=await openStoryPage();
    await setup.getByLabel('Name').fill('Harper');
    const choices=setup.locator('#story-profile select[name=gender]');
    const hall=setup.getByLabel('Residence hall');
    assert.deepEqual(await choices.locator('option:enabled').allTextContents(),['Man','Woman']);
    assert.equal(await hall.isDisabled(),true);
    await choices.selectOption('Woman');
    assert.deepEqual(await hall.locator('option:enabled').allTextContents(),['Earhart Hall','Shreve Hall','Meredith Hall','Meredith South','Windsor Halls']);
    await hall.selectOption('Windsor Halls');
    await choices.selectOption('Man');
    assert.deepEqual(await hall.locator('option:enabled').allTextContents(),['Earhart Hall','Shreve Hall','Cary Quadrangle','McCutcheon Hall','Tarkington Hall']);
    assert.equal(await hall.inputValue(),'');
    await setup.getByLabel('Major').selectOption('cm');
    await hall.selectOption('Shreve Hall');
    await storyPage.screenshot({path:`labs/story-desktop-setup.png`});
    await setup.getByRole('button',{name:'Move in'}).click();
    let panel=storyPage.locator('#story-dorm-panel');
    let action=storyPage.locator('#story-dorm-interact');
    let dialog=storyPage.locator('#story-scene');
    let progress=storyPage.locator('#story-dorm-progress');
    await panel.getByText('Shreve Hall',{exact:true}).waitFor();
    await panel.getByText('East Tower · Floor 3 · 1 roommate',{exact:true}).waitFor();
    assert.equal(await progress.textContent(),'0 / 3 boxes stored');
    assert.ok(await storyPage.locator('#map-button').isHidden());
    await storyPage.screenshot({path:'labs/story-dorm-start.png'});
    const walk=async (...points)=>storyPage.evaluate(points=>{
      const read=()=>campusDebug.storyDorm();
      for(const [x,z] of points){
        for(const [axis,destination,positive,negative] of [
          ['x',x,'KeyD','KeyA'],['z',z,'KeyS','KeyW'],
        ]){
          const delta=destination-read()[axis];
          const code=delta>0?positive:negative;
          window.dispatchEvent(new KeyboardEvent('keydown',{code}));
          for(let i=0;i<480&&Math.abs(destination-read()[axis])>.065;i++)campusDebug.step(1);
          window.dispatchEvent(new KeyboardEvent('keyup',{code}));
          if(Math.abs(destination-read()[axis])>.09)throw Error('Unreachable dorm waypoint '+JSON.stringify({x,z,at:read()}));
        }
      }
    },points);
    await walk([.62,.90]);
    await action.getByText('Pick up supplies').waitFor();
    await storyPage.keyboard.press('KeyE');
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyDorm().held),'supplies');
    assert.equal(await progress.textContent(),'0 / 3 boxes stored');
    await walk([1.78,.90],[1.78,-3.45],[.61,-3.45]);
    await action.getByText('Set down supplies').click();
    assert.equal(await progress.textContent(),'1 / 3 boxes stored');
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    panel=storyPage.locator('#story-dorm-panel');
    action=storyPage.locator('#story-dorm-interact');
    dialog=storyPage.locator('#story-scene');
    progress=storyPage.locator('#story-dorm-progress');
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.getByText('1 / 3 boxes stored',{exact:true}).waitFor();
    await walk([1.18,.91],[1.18,-1.51]);
    await action.getByText('Pick up bedding').click();
    await walk([1.18,-3.49],[.10,-3.49]);
    await action.getByText('Set down bedding').click();
    await walk([-.48,-3.49],[-.48,-1.07]);
    await action.getByText('Pick up books').click();
    await walk([-.48,-3.47]);
    await action.getByText('Set down books').click();
    await dialog.getByRole('heading',{name:'Eli',exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Stay in your room'}).click();
    assert.equal(await progress.textContent(),'3 / 3 boxes stored');
    await dialog.waitFor({state:'hidden'});
    const afterStay=await storyPage.evaluate(()=>campusDebug.storyDorm().x);
    await storyPage.keyboard.down('KeyD');
    try {
      await storyPage.waitForFunction(from=>campusDebug.storyDorm().x>from+.22,afterStay);
    } finally {
      await storyPage.keyboard.up('KeyD');
    }
    await walk([0,-3.47],[0,3.82]);
    await storyPage.getByText('0 / 2 rooms visited',{exact:true}).waitFor();
    await action.getByText('Go outside').click();
    await storyPage.getByRole('button',{name:'Enter your dorm'}).click();
    assert.ok(await storyPage.evaluate(()=>campusDebug.storyDorm().z>3));
    await walk([-3.10,3.82]);
    await action.getByText('Choose a floor').click();
    const eastFloors=dialog.getByRole('group',{name:'East Tower'}).getByRole('button');
    assert.deepEqual(await eastFloors.locator('small').allTextContents(),[
      '112 / 114','212 / 214','312 / 314','412 / 414','512 / 514','612 / 614','712 / 714','812 / 814',
    ]);
    await storyPage.screenshot({path:'labs/story-dorm-room-numbers.png'});
    await dialog.getByRole('button',{name:'East Tower · Floor 8 · Rooms 812 and 814',exact:true}).click();
    assert.deepEqual(await storyPage.evaluate(()=>campusDebug.storyDorm().neighbors),[
      {number:'812',occupied:false},{number:'814',occupied:true},
    ]);
    await action.getByText('Choose a floor').click();
    await dialog.getByRole('button',{name:'West Tower · Floor 8 · Rooms 812 and 814',exact:true}).click();
    await panel.getByText('West Tower · Floor 8',{exact:true}).waitFor();
    await walk([-6.12,2.78]);
    await action.getByText('Knock on room 812').click();
    await walk([-6.12,1.0]);
    assert.equal(await progress.textContent(),'0 / 2 rooms visited');
    await walk([-6.12,2.80],[-3.10,3.82]);
    await action.getByText('Choose a floor').click();
    await dialog.getByRole('button',{name:'East Tower · Floor 3 · Rooms 312 and 314',exact:true}).click();
    await panel.getByText('East Tower · Floor 3 · 1 roommate',{exact:true}).waitFor();
    await walk([0,2.78],[-6.12,2.78]);
    await action.getByText('Knock on room 312').click();
    await walk([-6.12,1.0]);
    await storyPage.getByText('1 / 2 rooms visited',{exact:true}).waitFor();
    await panel.getByText(/Jordan · The music room/).waitFor();
    await action.getByText('Talk to Jordan').click();
    await dialog.getByRole('button',{name:'Ask about the guitar'}).click();
    await dialog.getByText(/My brother gave me that guitar case/).waitFor();
    await dialog.getByRole('button',{name:'Ask how move-in is going'}).click();
    await dialog.getByText(/helped me get my amp upstairs/).waitFor();
    await dialog.getByRole('button',{name:'Ask where to get lunch'}).click();
    await dialog.getByText(/Try Ford Dining Court on West Stadium Avenue/).waitFor();
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek.fordTip,storyKey),true);
    await dialog.getByRole('button',{name:'Say goodbye'}).click();
    await storyPage.screenshot({path:'labs/story-dorm-occupied.png'});
    await walk([-6.12,2.79],[6.13,2.79]);
    await action.getByText('Open vacant room 314').click();
    await walk([6.13,1.0]);
    await storyPage.getByText('2 / 2 rooms visited',{exact:true}).waitFor();
    await panel.getByText(/Vacant room 314 · A bed and a bare desk/).waitFor();
    await storyPage.screenshot({path:'labs/story-dorm-vacant.png'});
    await storyPage.locator('#story-button').click();
    await journal.getByRole('heading',{name:'Get to know your roommate'}).waitFor();
    assert.equal(await journal.locator('#story-chapter-track li').count(),8);
    assert.equal(await journal.getByRole('button',{name:'Attend lecture'}).count(),0);
    await journal.getByRole('button',{name:'Close'}).click();
    const dormRender=await storyPage.evaluate(()=>campusDebug.bench(24));
    console.log('Dorm GPU-synced benchmark',dormRender);
    assert.ok(dormRender.error===0&&dormRender.calls<45&&dormRender.triangles<10000);
    await storyPage.screenshot({path:'labs/story-dorm-tour.png'});
    const wingRooms=await storyPage.evaluate(()=>campusDebug.storyDorm().wingRooms);
    assert.equal(wingRooms.length,26);
    assert.equal(wingRooms.filter(room=>room.occupied).length,23);
    assert.equal(wingRooms.filter(room=>room.locked).length,8);
    const neighborStories=wingRooms.filter(room=>room.occupied&&!room.locked).map(room=>room.story);
    assert.equal(neighborStories.length,15);
    assert.equal(new Set(neighborStories).size,15);
    assert.ok(neighborStories.every(Boolean));
    assert.ok(wingRooms.filter(room=>room.locked).every(room=>room.occupied&&!room.story));
    assert.equal(new Set(wingRooms.map(room=>room.number)).size,26);
    await walk([6.13,2.80],[-9.93,2.80]);
    await action.getByText('Open vacant room 320').click();
    await walk([-9.93,1.04]);
    assert.equal(await progress.textContent(),'2 / 2 rooms visited');
    await storyPage.screenshot({path:'labs/story-dorm-expanded-wing.png'});
    await walk([-9.93,2.80],[-17.23,2.80]);
    await action.getByText('Check closed door 328').click();
    await panel.getByText('Room 328 is closed.',{exact:true}).waitFor();
    const closedRoom=await storyPage.evaluate(()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
      campusDebug.advance(.55);
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      return campusDebug.storyDorm();
    });
    assert.ok(closedRoom.z>=2&&!closedRoom.opened.includes('wing-8'));
    const lines=[];
    for(const [x,number] of [[-9.93,'321'],[9.93,'323']]){
      await walk([x,2.80],[x,3.82]);
      await action.getByText('Knock on room '+number).click();
      await walk([x,6.72]);
      assert.equal(await storyPage.evaluate(()=>campusDebug.storyDorm().furnished),number);
      await action.getByText(/Talk to /).click();
      const line=dialog.locator('#story-scene-line');
      lines.push(await line.textContent());
      await dialog.locator('#story-scene-choices button.primary').click();
      assert.notEqual(await line.textContent(),lines.at(-1));
      if(number==='321')await storyPage.screenshot({path:'labs/story-dorm-neighbor-chat.png'});
      await dialog.getByRole('button',{name:'Say goodbye'}).click();
      await walk([x,2.80]);
    }
    assert.notEqual(lines[0],lines[1]);
    await walk([0,2.80],[0,4.06]);
    await action.getByText('Go outside').click();
    const entrance=storyPage.getByRole('button',{name:'Enter your dorm'});
    await entrance.waitFor();
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyDorm()),null);
    await entrance.click();
    await storyPage.getByText('2 / 2 rooms visited',{exact:true}).waitFor();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Talk to Eli'}).click();
    await dialog.getByText(/I’m studying Business/).waitFor();
    await dialog.getByRole('button',{name:'I’m studying Construction Management'}).click();
    await dialog.getByLabel('Character’s hometown').fill('Fort Wayne');
    await dialog.getByRole('button',{name:'Tell your roommate'}).click();
    await dialog.getByText(/So you’re from Fort Wayne/).waitFor();
    await dialog.getByRole('button',{name:'A fresh start'}).click();
    await dialog.getByText(/It’s easier to start fresh/).waitFor();
    await dialog.getByRole('button',{name:'Maybe later'}).click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Talk to Eli'}).click();
    await dialog.getByRole('button',{name:'Grab lunch at Ford'}).click();
    await dialog.getByRole('button',{name:'See you there'}).click();
    await walk([0,2.15],[0,4.06]);
    const walkingPair=await storyPage.evaluate(()=>campusDebug.storyDorm());
    assert.ok(Math.abs(walkingPair.z-walkingPair.companion[1]-.9)<.18);
    await action.getByText('Go outside').click();
    await storyPage.locator('#nav-guide').getByText('Ford Dining Court',{exact:true}).waitFor();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('heading',{name:'Get lunch at Ford Dining Court'}).waitFor();
    await journal.getByText(/Your neighbor’s tip/).waitFor();
    await journal.getByRole('button',{name:'Fast travel'}).click();
    await storyPage.getByRole('button',{name:'Enter Ford with Eli'}).click();
    await storyPage.waitForFunction(()=>campusDebug.storyDining()?.phase==='walk');
    let diningAction=storyPage.locator('#story-dining-interact');
    const diningWalk=async (...points)=>storyPage.evaluate(points=>{
      const read=()=>campusDebug.storyDining();
      for(const [x,z] of points){
        for(const [axis,destination,positive,negative] of [['x',x,'KeyD','KeyA'],['z',z,'KeyS','KeyW']]){
          const code=destination>read()[axis]?positive:negative;
          window.dispatchEvent(new KeyboardEvent('keydown',{code}));
          for(let i=0;i<540&&Math.abs(destination-read()[axis])>.065;i++)campusDebug.step(1);
          window.dispatchEvent(new KeyboardEvent('keyup',{code}));
          if(Math.abs(destination-read()[axis])>.09)throw Error('Unreachable Ford waypoint '+JSON.stringify({x,z,at:read()}));
        }
      }
    },points);
    await diningWalk([-1.17,-1.68]);
    await diningAction.getByText('See International Market menu').click();
    await dialog.getByText('Business · Ford Dining Court',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Indian Chickpea Chhole'}).click();
    await storyPage.locator('#story-dining-message').getByText('Indian Chickpea Chhole is on your tray. Head to the door to leave together.',{exact:true}).waitFor();
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyDining().eaten),false);
    await storyPage.screenshot({path:'labs/story-ford-lunch.png'});
    await diningWalk([0,-1.68],[0,4.08]);
    await diningAction.getByText('Leave Ford together').click();
    await dialog.getByRole('button',{name:'Go to Krach Lawn'}).click();
    const afterLunchSave=await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)),storyKey);
    assert.deepEqual(afterLunchSave.firstWeek.roommateIntro,{hometown:'Fort Wayne',reason:'A fresh start'});
    assert.equal(afterLunchSave.firstWeek.lunch,'Indian Chickpea Chhole');
    assert.equal(afterLunchSave.firstWeek.bgr,'bgr');
    await storyPage.locator('#story-button').click();
    await journal.getByRole('heading',{name:'Find Kylie on Krach Lawn'}).waitFor();
    await journal.getByRole('button',{name:'Fast travel'}).click();
    await storyPage.waitForFunction(()=>campusDebug.storyBgrCrowd()?.length===60);
    const crowd=await storyPage.evaluate(()=>campusDebug.storyBgrCrowd());
    assert.equal(new Set(crowd.map(student=>student.name)).size,60);
    const ride=await storyPage.evaluate(()=>{
      const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
      campusDebug.setPosition(-624,48);
      campusDebug.step(2);
      key('keydown','KeyR');
      campusDebug.step(1);
      const mounted=campusDebug.storyCompanionScooter();
      key('keydown','KeyW');
      campusDebug.step(42);
      key('keyup','KeyW');
      const moving=campusDebug.storyCompanionScooter(),roommate=campusDebug.storyCompanion();
      key('keydown','KeyR');
      campusDebug.step(1);
      return {mounted,moving,roommate,dismounted:campusDebug.storyCompanionScooter()};
    });
    assert.ok(ride.mounted&&ride.moving,'Roommate mounts a scooter outdoors');
    assert.ok(Math.hypot(ride.mounted[0]-ride.moving[0],ride.mounted[2]-ride.moving[2])>2,'Roommate follows the moving scooter');
    assert.equal(ride.roommate[0],ride.moving[0]);
    assert.equal(ride.roommate[2],ride.moving[2]);
    assert.ok(Math.abs(ride.roommate[1]-ride.moving[1]-.24)<.001);
    assert.equal(ride.dismounted,null);
    await storyPage.evaluate(()=>{
      campusDebug.setPosition(-624,48);
      campusDebug.aim(Math.atan2(12,-15),-.07);
      campusDebug.setWeather('clear');
      campusDebug.step(30);
    });
    await storyPage.locator('#place').getByText('Krach Lawn',{exact:true}).waitFor();
    await storyPage.screenshot({path:'labs/story-krach-crowd.png'});
    for(const [index,student] of [crowd[0],crowd.at(-1)].entries()){
      await storyPage.evaluate(({x,z})=>{
        campusDebug.setPosition(x,z-.30);
        campusDebug.step(12);
      },student);
      const talk=storyPage.getByRole('button',{name:'Talk to '+student.name});
      await talk.waitFor();
      if(index===0)await talk.click();
      else await storyPage.keyboard.press('c');
      await dialog.getByRole('heading',{name:student.name,exact:true}).waitFor();
      await dialog.getByText(student.conversation[0],{exact:true}).waitFor();
      await dialog.getByRole('button',{name:student.conversation[1]}).click();
      await dialog.getByText(student.conversation[2],{exact:true}).waitFor();
      if(index===0)await storyPage.screenshot({path:'labs/story-krach-conversation.png'});
      await dialog.getByRole('button',{name:'See you around'}).click();
    }
    await storyPage.evaluate(()=>{
      campusDebug.setPosition(-624,48);
      campusDebug.aim(Math.atan2(20,-17.5),.02);
      campusDebug.step(16);
    });
    const kylieTalk=storyPage.getByRole('button',{name:'Talk to Kylie',exact:false});
    assert.equal(await kylieTalk.isVisible(),false);
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek.nextMorning,storyKey),null);
    const team=await storyPage.evaluate(()=>campusDebug.storyBgrTeam());
    assert.deepEqual(team.map(member=>member.name),['Kylie','Chris']);
    await storyPage.screenshot({path:'labs/story-krach-unicorn.png'});
    async function seekKylie(){
      await storyPage.evaluate(({x,z})=>{
        campusDebug.setPosition(x-.38,z-1.1);
        campusDebug.aim(Math.atan2(.38,-1.1),.06);
        campusDebug.step(16);
      },team[0]);
    }
    await seekKylie();
    await dialog.getByRole('heading',{name:'Chris',exact:true}).waitFor();
    await dialog.getByText(/Kylie, this is Harper from my dorm/).waitFor();
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek.nextMorning,storyKey),null);
    await dialog.getByRole('button',{name:'Say hi to Kylie'}).click();
    await dialog.getByRole('heading',{name:'Kylie',exact:true}).waitFor();
    await dialog.getByText(/put you down for breakfast at Ford tomorrow/).waitFor();
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek.nextMorning,storyKey),'BGR group breakfast');
    const beforeParty=await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)),storyKey);
    await dialog.getByRole('button',{name:'Talk to Chris'}).click();
    await dialog.getByText(/party on Third Street tonight/).waitFor();
    await dialog.getByRole('button',{name:'No, I’m heading back'}).click();
    await dialog.getByText(/You call your parents/).waitFor();
    await dialog.getByRole('button',{name:'Skip to morning'}).click();
    await journal.getByRole('heading',{name:'BGR group breakfast'}).waitFor();
    const declined=await storyPage.evaluate(key=>({
      week:JSON.parse(localStorage.getItem(key)).firstWeek,
      inDorm:!!campusDebug.storyDorm(),
      hour:campusDebug.climate().clock,
    }),storyKey);
    assert.equal(declined.week.partyChoice,'no');
    assert.equal(declined.week.partyDone,true);
    assert.equal(declined.inDorm,true);
    assert.ok(declined.hour>=8&&declined.hour<8.1);
    async function arrive(title){
      const heading=journal.getByRole('heading',{name:title,exact:true});
      if(!await journal.isVisible())await storyPage.locator('#story-button').click();
      await heading.waitFor();
      const warp=journal.getByRole('button',{name:'Fast travel'});
      if(await warp.isVisible())await warp.click();
      else await journal.getByRole('button',{name:'Close'}).click();
    }
    async function act(action,reply){
      await storyPage.locator('#story-outing-action').getByText(action,{exact:true}).click();
      if(reply)await storyPage.locator('#story-scene').getByRole('button',{name:reply,exact:true}).click();
    }
    await journal.getByText('Boiler Gold Rush schedule').click();
    await journal.getByText('Day 4 · Fountain Fest · Engineering Fountain',{exact:true}).waitFor();
    await storyPage.screenshot({path:'labs/story-orientation-schedule.png'});
    await journal.getByRole('button',{name:'Close'}).click();
    await walk([0,2.80],[0,4.06]);
    await storyPage.locator('#story-dorm-interact').getByText('Go outside').click();
    await arrive('BGR group breakfast');
    await act('Enter Ford for group breakfast');
    await storyPage.getByRole('heading',{name:'Breakfast at Ford',exact:true}).waitFor();
    await storyPage.waitForFunction(()=>campusDebug.storyDining()?.phase==='walk');
    await diningWalk([-2.34,-1.68]);
    await diningAction.getByText('See Hot Breakfast menu').click();
    await dialog.getByRole('button',{name:'Pancakes and maple syrup',exact:true}).click();
    await diningWalk([-4.60,-1.68],[-4.60,-1.24]);
    await diningAction.getByText('Eat breakfast with the BGR group').click();
    await storyPage.evaluate(()=>campusDebug.advance(1.4));
    await storyPage.screenshot({path:'labs/story-orientation-breakfast.png'});
    await diningWalk([0,-1.24],[0,4.08]);
    await diningAction.getByText('Leave Ford together').click();
    await dialog.getByRole('button',{name:'Make plans with Imani'}).click();
    await arrive('Pick up your BGR credentials');
    await act('Check in at CoRec','Collect your name tag and wristband');
    await arrive('Check in with Kylie');
    await seekKylie();
    await act('Check in with Kylie','Join Kylie’s team');
    await arrive('Traditions Tour · Bell Tower');
    await act('Meet the tour at the Bell Tower','Continue to Memorial Mall');
    await arrive('Traditions Tour · Memorial Mall');
    await act('Finish the Traditions Tour','Find your classroom');
    await arrive('Find your first classroom');
    await act('Locate your classroom','Save classroom to your journal');
    await act('Choose an open house','AAARCC Open House');
    await arrive('AAARCC Open House');
    await act('Visit the open house','Join a tabletop game');

    const stepIntoFountain=async action=>{
      const prompt=storyPage.locator('#story-outing-action').getByText(action,{exact:true});
      assert.equal(await prompt.isVisible(),false,'The fountain objective must require entering the water');
      await storyPage.evaluate(()=>{
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(2.65);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await prompt.click();
    };
    await arrive('Fountain Fest · Engineering Fountain');
    await stepIntoFountain('Make a splash at Engineering Fountain');
    await arrive('Fountain Fest · Loeb Fountain');
    await stepIntoFountain('Finish the Fountain Run');
    await arrive('College Welcome');
    await act('Attend your College Welcome','Ask about the first course');
    await dialog.getByText(/Construction Estimating/).waitFor();
    await dialog.getByRole('button',{name:'Finish College Welcome'}).click();
    await arrive('B-Involved Fair');
    await act('Visit the club tables');
    await dialog.getByRole('heading',{name:'Imani',exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Student events crew'}).click();
    await arrive('Meet the student events crew');
    await act('Meet the student events crew','Save the club meetup');
    await arrive('Boiler Gold Rush send-off');
    await seekKylie();
    await act('Go to the BGR send-off','Complete orientation');
    await storyPage.locator('#story-button').click();
    await journal.getByRole('heading',{name:'Orientation complete'}).waitFor();
    const completed=await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek,storyKey);
    assert.equal(completed.breakfastMeal,'Pancakes and maple syrup');
    assert.equal(completed.breakfastFriend,'Imani');
    assert.equal(completed.openHouse,'cultural');
    assert.equal(completed.club,'events');
    assert.equal(completed.orientationStep,14);
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('heading',{name:'Orientation complete'}).waitFor();
    await storyPage.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:storyKey,save:beforeParty});
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await walk([0,2.80],[0,4.06]);
    await storyPage.locator('#story-dorm-interact').getByText('Go outside').click();
    await arrive('Talk to Chris about tonight');
    await seekKylie();
    await act('Talk to Chris','Yes, I’ll check it out');
    await arrive('Find the party on Third Street');
    await act('Hang out on Third Street','Look around');
    dialog=storyPage.locator('#story-scene');
    await storyPage.waitForFunction(()=>campusDebug.storyParty()?.guests.length>=300);
    await storyPage.screenshot({path:'labs/story-third-street-party.png'});
    const party=await storyPage.evaluate(()=>campusDebug.storyParty());
    assert.equal(party.bikes,3);
    assert.equal(new Set(party.guests.filter(guest=>guest.role==='chat').map(guest=>guest.conversation.line)).size,24);
    assert.ok(!party.guests.some(({name})=>name==='Chris'));
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyCompanion()),null);
    const greeting=storyPage.locator('#story-party-greeting');
    async function approachGreeter({x,y,z}){
      await storyPage.evaluate(([x,y,z])=>{
        campusDebug.setPosition(x,z,y);
        campusDebug.advance(3);
      },[x,y,z]);
      await greeting.waitFor({state:'visible'});
      assert.equal(await dialog.isVisible(),false);
    }
    const greeters=party.guests.filter(guest=>guest.greeting&&guest.role==='chat');
    await approachGreeter(greeters[0]);
    await greeting.getByRole('button',{name:'Ignore'}).click();
    await greeting.waitFor({state:'hidden'});
    await approachGreeter(greeters.at(-1));
    await greeting.getByRole('button',{name:'Talk',exact:true}).click();
    await dialog.getByRole('heading',{name:greeters.at(-1).name,exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Keep walking'}).click();
    async function talkToGuest(guest){
      await storyPage.evaluate(({x,z,y})=>{
        campusDebug.setPosition(x,z,y);
        campusDebug.step(12);
      },guest);
      await storyPage.locator('#student-talk').getByText(guest.name,{exact:true}).click();
      await dialog.getByRole('heading',{name:guest.name,exact:true}).waitFor();
    }
    await talkToGuest(party.guests.find(({role})=>role==='pickup'));
    await dialog.getByText(/playing football/).waitFor();
    await dialog.getByRole('button',{name:'What if I’ve never played?'}).click();
    await dialog.getByText(/It’s a casual game/).waitFor();
    await dialog.getByRole('button',{name:'Ask something else'}).click();
    await dialog.getByRole('button',{name:'Join tomorrow’s pickup football'}).click();
    await dialog.getByText(/West Wood Football Lot after breakfast/).waitFor();
    await dialog.getByRole('button',{name:'See you tomorrow'}).click();
    const guest=party.guests.find(({role,conversation})=>role==='chat'&&
      conversation.replies.every(([,reply])=>typeof reply==='string'));
    await talkToGuest(guest);
    const [[firstQuestion,firstReply],[secondQuestion,secondReply]]=guest.conversation.replies;
    await dialog.getByRole('button',{name:secondQuestion,exact:true}).waitFor();
    await dialog.getByRole('button',{name:firstQuestion,exact:true}).click();
    await dialog.getByText(firstReply,{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Ask something else'}).click();
    assert.equal(await dialog.getByRole('button',{name:firstQuestion,exact:true}).count(),0);
    await dialog.getByRole('button',{name:secondQuestion,exact:true}).click();
    await dialog.getByText(secondReply,{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Keep walking'}).click();
    await talkToGuest(guest);
    await dialog.getByText('Good talking to you. See you around campus.',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Keep walking'}).click();
    await talkToGuest(party.guests.find(({role})=>role==='drinks'));
    await dialog.getByRole('button',{name:'No thanks'}).click();
    await talkToGuest(party.guests.find(({role})=>role==='drinks'));
    await dialog.getByRole('button',{name:'Take a soda'}).click();
    await dialog.getByText(/\+5 Aura/).waitFor();
    await dialog.getByRole('button',{name:'Keep walking'}).click();
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyParty().drinking),false);
    await talkToGuest(party.guests.find(({role})=>role==='climb'));
    const beforeClimb=await storyPage.evaluate(()=>campusDebug.position());
    await dialog.getByRole('button',{name:'Climb the tree'}).click();
    const climb=await storyPage.evaluate(()=>{
      campusDebug.step(56);
      return {active:campusDebug.storyParty().climbing,height:campusDebug.position()[1]};
    });
    assert.equal(climb.active,true);
    assert.ok(climb.height>beforeClimb[1]+1.5);
    await storyPage.waitForFunction(()=>!campusDebug.storyParty()?.climbing);
    const afterClimb=await storyPage.evaluate(()=>campusDebug.position());
    assert.ok(Math.abs(afterClimb[1]-beforeClimb[1])<.06);
    await storyPage.locator('#story-character-stats').getByText('Aura 15 · GPA —',{exact:true}).waitFor();
    const photo=await storyPage.evaluate(key=>localStorage.getItem(key+'-third-street-photo'),storyKey);
    assert.ok(photo?.startsWith('data:image/jpeg;base64,'));
    await writeFile('labs/story-third-street-climb.jpg',Buffer.from(photo.split(',')[1],'base64'));
    await talkToGuest(party.guests.find(({role})=>role==='drinks'));
    await dialog.getByRole('button',{name:'Take a beer'}).click();
    await storyPage.locator('#story-party-status').waitFor();
    await storyPage.waitForFunction(()=>campusDebug.storyParty()?.dizziness>.5);
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyParty().drinking),true);
    await storyPage.screenshot({path:'labs/story-third-street-drunk.png'});
    await journal.getByRole('heading',{name:'BGR group breakfast'}).waitFor({timeout:18000});
    const acceptedParty=await storyPage.evaluate(key=>({
      week:JSON.parse(localStorage.getItem(key)).firstWeek,
      inDorm:!!campusDebug.storyDorm(),
      hour:campusDebug.climate().clock,
    }),storyKey);
    assert.equal(acceptedParty.week.partyChoice,'yes');
    assert.equal(acceptedParty.week.partyDone,true);
    assert.equal(acceptedParty.inDorm,true);
    assert.ok(acceptedParty.hour>=8&&acceptedParty.hour<8.1);
    assert.equal(await storyPage.locator('#story-party-status').isVisible(),false);
    assert.equal(await storyPage.evaluate(()=>campusDebug.storyParty()),null);
    assert.equal(acceptedParty.week.pickup,'accepted');
    diningAction=storyPage.locator('#story-dining-interact');
    await journal.locator('#story-party-photo-image').waitFor();
    assert.equal(await journal.locator('#story-aura').textContent(),'15');
    assert.equal(await journal.locator('#story-gpa').textContent(),'—');
    await journal.getByRole('button',{name:'Close'}).click();
    await walk([0,2.80],[0,4.06]);
    await storyPage.locator('#story-dorm-interact').getByText('Go outside').click();
    await arrive('BGR group breakfast');
    await act('Enter Ford for group breakfast');
    await storyPage.waitForFunction(()=>campusDebug.storyDining()?.phase==='walk');
    await diningWalk([-2.34,-1.68]);
    await diningAction.getByText('See Hot Breakfast menu').click();
    await dialog.getByRole('button',{name:'Pancakes and maple syrup',exact:true}).click();
    await diningWalk([-4.60,-1.68],[-4.60,-1.24]);
    await diningAction.getByText('Eat breakfast with the BGR group').click();
    await storyPage.evaluate(()=>campusDebug.advance(1.4));
    await diningWalk([0,-1.24],[0,4.08]);
    await diningAction.getByText('Leave Ford together').click();
    await dialog.getByRole('button',{name:'Make plans with Imani'}).click();
    await arrive('Pickup football');
    await act('Meet the football crew','Play football');
    await storyPage.locator('#football-join').getByText('Leave football').waitFor();
    await storyPage.locator('#football-throw').getByText(/Pass to|Pass football/).waitFor({timeout:28000});
    await storyPage.locator('#football-throw').click();
    await storyPage.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).firstWeek.pickup==='played',storyKey);
    await storyPage.locator('#story-hint').getByText(/Pick up your BGR credentials/).waitFor();
    await storyPage.evaluate(({key,save})=>{
      save.firstWeek.bgr=null;
      localStorage.setItem(key,JSON.stringify(save));
    },{key:storyKey,save:afterLunchSave});
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('heading',{name:'Decide what to do after lunch'}).waitFor();
    await journal.getByRole('button',{name:'Close'}).click();
    await walk([0,3.68],[1.88,3.68]);
    assert.equal(await storyPage.locator('#story-dorm-interact').getByText('Talk to Chris').isVisible(),false);
    assert.equal(await storyPage.locator('#story-scene').isVisible(),false);
    await walk([0,3.68],[0,.91]);
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Talk to Eli'}).click();
    const napScene=storyPage.locator('#story-scene');
    await napScene.getByRole('button',{name:'Head back for a nap'}).click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Take a nap'}).click();
    await napScene.getByRole('button',{name:'Take a nap'}).click();
    await napScene.getByText(/10:00 p.m. You slept through dinner/).waitFor();
    await napScene.getByRole('button',{name:'Wake up'}).click();
    await journal.getByRole('heading',{name:'Head to Raising Cane’s'}).waitFor();
    assert.equal(await journal.getByText(/taco truck/i).count(),0);
    const wakeHour=await storyPage.evaluate(()=>campusDebug.climate().clock);
    assert.ok(wakeHour>=22&&wakeHour<22.1);
    await journal.getByRole('button',{name:'Close'}).click();
    await walk([0,2.80],[0,4.06]);
    await storyPage.locator('#story-dorm-interact').getByText('Go outside').click();
    await arrive('Head to Raising Cane’s');
    await napScene.getByText(/On the way to Cane’s/).waitFor();
    await napScene.getByRole('button',{name:'Check out the taco truck'}).click();
    await storyPage.getByRole('button',{name:'Order tacos',exact:true}).click();
    await storyPage.screenshot({path:'labs/story-taco-truck.png'});
    await storyPage.getByRole('button',{name:'Al pastor tacos',exact:true}).click();
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek.tacoDinner,storyKey),'Al pastor tacos');
    await napScene.getByRole('button',{name:'Plan the early walk'}).click();
    await journal.getByRole('heading',{name:'Early campus walk'}).waitFor();
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek.nextMorning,storyKey),'Early campus walk');
    await arrive('Early campus walk');
    await act('Stop by the pond','Head to the Bell Tower');
    await arrive('Walk to the Bell Tower');
    await act('Finish the early walk','Head to CoRec');
    await arrive('Pick up your BGR credentials');
    await act('Check in at CoRec','Collect your name tag and wristband');
    const quietRoute=await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).firstWeek,storyKey);
    assert.equal(quietRoute.orientationStep,3);
    assert.equal(quietRoute.breakfastFriend,null);
    await storyPage.evaluate(key=>{
      const saved=JSON.parse(localStorage.getItem(key));
      delete saved.firstWeek;
      saved.grades=['A'];
      saved.gender='Nonbinary';
      saved.rush={status:'joined',house:'Chi Omega',contacts:1};
      localStorage.setItem(key,JSON.stringify(saved));
    },storyKey);
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    const resumeGender=setup.locator('#story-resume select[name=gender]');
    assert.deepEqual(await resumeGender.locator('option:enabled').allTextContents(),['Man','Woman']);
    await resumeGender.selectOption('Woman');
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    assert.match(await journal.locator('#story-identity').textContent(),/Harper · Woman/);
    assert.equal(await journal.locator('#story-gpa').textContent(),'4.00');
    await journal.getByText('Chapter · Chi Omega',{exact:true}).waitFor();
    await storyPage.evaluate(key=>{
      const saved=JSON.parse(localStorage.getItem(key));
      saved.grades=Array(8).fill('A');saved.step=0;saved.assignmentPassed=false;
      localStorage.setItem(key,JSON.stringify(saved));
    },storyKey);
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    await journal.locator('#story-warp').click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Attend commencement'}).click();
    await journal.getByRole('heading',{name:'Graduated'}).waitFor();
    await storyPage.evaluate(key=>localStorage.removeItem(key),storyKey);
    await storyPage.close();
    ({page:storyPage,setup}=await openStoryPage());
    await setup.getByLabel('Name').fill('Harper');
    await setup.locator('#story-profile select[name=gender]').selectOption('Woman');
    await setup.getByLabel('Residence hall').selectOption('Meredith South');
    await setup.getByLabel('Major').selectOption('cm');
    await setup.getByRole('button',{name:'Move in'}).click();
    await storyPage.getByText('Section A · Floor 3 · 2 roommates',{exact:true}).waitFor();
    assert.deepEqual(await storyPage.evaluate(()=>campusDebug.storyDorm().roommates),['Maya','Riley']);
    await storyPage.screenshot({path:'labs/story-dorm-triple.png'});
    await storyPage.evaluate(({key,boxes})=>{
      const save=JSON.parse(localStorage.getItem(key));
      save.firstWeek={boxes,hallChoice:'stay',visited:[]};
      localStorage.setItem(key,JSON.stringify(save));
    },{key:storyKey,boxes:dormBoxIds});
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Talk to Maya'}).click();
    const mayaScene=storyPage.locator('#story-scene');
    await mayaScene.getByText(/I’m studying Nursing/).waitFor();
    await mayaScene.getByRole('button',{name:'I’m studying Construction Management'}).click();
    await mayaScene.getByRole('button',{name:'Skip this question'}).click();
    await mayaScene.getByRole('button',{name:'The program'}).click();
    await mayaScene.getByRole('button',{name:'Grab lunch at Ford'}).waitFor();
    assert.deepEqual(storyErrors,[]);
    await storyContext.close();
    console.log('Story Mode checks passed');
  }

  async function runMultiplayerSuite(){
  const first=await testContext({viewport:{width:1040,height:700}});
  const second=await testContext({viewport:{width:1040,height:700}});
  const [a,b]=await Promise.all([first.newPage(),second.newPage()]);
  const errors=[];
  for(const tab of [a,b]){
    tab.on('pageerror',error=>errors.push(error.message));
    tab.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    await tab.addInitScript(time=>{
      const system=Date.now;
      const start=system();
      Date.now=()=>time+system()-start;
    },snowyTime);
  }
  try {
    await Promise.all([a.goto('http://127.0.0.1:'+port),b.goto('http://127.0.0.1:'+port)]);
    await a.locator('#title-major').selectOption('cm');
    await Promise.all([
      a.getByRole('button',{name:'Play online'}).click({timeout:45000}),
      b.getByRole('button',{name:'Play online'}).click({timeout:45000}),
    ]);
    await Promise.all([a,b].map(tab=>tab.getByText('Online · 2 players').waitFor()));
    for(const tab of [a,b]){
      await tab.getByText('Squirrels 0/100',{exact:true}).waitFor();
    }
    if(!process.env.CHECK_DIST){
      const initial=await b.evaluate(()=>campusDebug.climate().clock);
      await b.evaluate(()=>{
        campusDebug.aim(0);
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(1.35);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await b.waitForFunction(start=>campusDebug.climate().clock>start+.003,initial);
      const target=await b.evaluate(()=>campusDebug.position());
      await a.evaluate(([x,,z])=>{
        const [fromX,,fromZ]=campusDebug.position();
        campusDebug.setWeather('snow');
        campusDebug.aim(Math.atan2(x-fromX,fromZ-z),0);
      },target);
      await b.evaluate(()=>campusDebug.setWeather('snow'));
      await a.locator('#throw-hint').waitFor();
      await a.keyboard.press('KeyX');
      await b.getByText('You got hit by a snowball',{exact:true}).waitFor({timeout:10000});
      await a.getByText('Snowball hit!',{exact:true}).waitFor();
      await a.screenshot({path:'labs/snowball-multiplayer.png'});
    }
    if(!process.env.CHECK_DIST){
      await a.keyboard.press('KeyZ');
      await b.waitForFunction(flag=>campusDebug.emotes().remote[0]===flag,crouchFlag);
      await a.keyboard.press('KeyJ');
      await b.waitForFunction(flag=>campusDebug.emotes().remote[0]===flag,crouchFlag|punchFlag);
      await b.waitForFunction(flag=>campusDebug.emotes().remote[0]===flag,crouchFlag);
      await a.keyboard.press('KeyZ');
      await b.waitForFunction(()=>campusDebug.emotes().remote[0]===0);
    }
    if(!process.env.CHECK_DIST){
      await a.evaluate(()=>{campusDebug.aim(0,-.50);campusDebug.step(2);});
      await createPainting(a);
      await Promise.all([a,b].map(tab=>tab.waitForFunction(()=>campusDebug.worldEffects().paintRendered===1)));
      await a.evaluate(()=>{campusDebug.encounter(true);campusDebug.advance(.05);});
      await b.waitForFunction(()=>campusDebug.worldEffects().paint===0);
      await a.locator('#pete-retry').click();
    }
    await a.keyboard.press('KeyT');
    await b.locator('#chat-button').click();
    const sample='<b>Meet at WALC?</b>';
    await a.locator('#chat-draft').fill(sample);
    await a.locator('#chat-draft').press('Enter');
    await b.locator('#chat-log').getByText(sample,{exact:true}).waitFor();
    await a.locator('#chat-log').getByText(sample,{exact:true}).waitFor();
    assert.equal(await b.locator('#chat-log .chat-body b').count(),0);
    assert.match(await b.locator('#chat-log strong').textContent(),/Boiler [a-f0-9]+ · Construction Management/);
    await b.locator('#chat-draft').fill('At the front doors.');
    await b.getByRole('button',{name:'Send',exact:true}).click();
    await a.locator('#chat-log').getByText('At the front doors.',{exact:true}).waitFor();
    await a.screenshot({path:'labs/campus-chat.png'});
    await b.getByRole('button',{name:/Mute Boiler/}).click();
    await b.locator('#chat-log').getByText(sample,{exact:true}).waitFor({state:'hidden'});
    await b.getByRole('button',{name:'Unmute players'}).waitFor();
    await a.locator('#chat [data-close]').click();
    await b.locator('#chat [data-close]').click();
    if(!process.env.CHECK_DIST){
      const inventory=await a.evaluate(()=>campusDebug.squirrels());
      assert.deepEqual(inventory,{total:100,found:0});
      await a.evaluate(()=>campusDebug.approachSquirrel());
      await a.locator('#squirrel-collect').waitFor();
      await a.screenshot({path:'labs/campus-squirrel.png'});
      await a.keyboard.press('KeyK');
      await a.getByText('Squirrels 1/100',{exact:true}).waitFor();
      assert.equal(await b.locator('#squirrel-score').textContent(),'Squirrels 0/100');
      assert.equal(await a.evaluate(()=>{
        campusDebug.travel('Engineering Mall');
        const began=campusDebug.encounter(true);
        campusDebug.advance(.1);
        return began;
      }),true);
      assert.equal(await a.evaluate(()=>campusDebug.threat().phase),'caught');
      await a.locator('#pete-caught').waitFor();
      await a.locator('#pete-retry').click();
    }
    await second.close();
    await a.getByText('Online · waiting for players',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Two-browser multiplayer checks passed');
  } finally {
    await Promise.all([first.close(),second.close()]);
  }
  }

  // Run desktop solo first so GPU-synced benchmarks and WebGL loss/restore have zero contention,
  // then run the independent phone, Story Mode, and two-browser multiplayer suites in parallel.
  if(process.env.CHECK_STORY==='1'){
    assert.ok(!process.env.CHECK_DIST,'Story Mode tests require the development build');
    await runStorySuite();
  }else{
    await runViewportSuite(false);
    await Promise.all([runViewportSuite(true),runStorySuite(),runMultiplayerSuite()]);
  }
} finally {
  await browser?.close();
  server.kill();
}
