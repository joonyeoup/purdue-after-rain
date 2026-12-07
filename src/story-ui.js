import { bgrGroupmate, bgrLeader, breakfastFriends, clubActivities, openHouses, orientationSchedule, orientationSources } from './story-orientation.js';
import { fordMenuSource } from './story-ford-menu.js';
import { majors, majorById } from './majors.js';
import { chapterCount, completeObjective, creditsToGraduate, curriculum, genders, legacySemesters, newStory,
  objective, readStory, report, storyKey } from './story.js';
import { dormBoxIds, dormsFor, fordDining, fordMeals, housingSource, krachLawn, neighborRoomIds, nextMorningPlans, partyAura, reasonsForPurdue, roommateIsFollowing, roommatesFor }
  from './story-chapter-one.js';

export function campusStory({open,start,near,route,travel,clearRoute,isInDorm,isInDining,inOwnRoom,inFountain,nearBgrLeader,setStoryHour,returnToDorm,enterFord,climbPartyTree,startPartyDrink,playPickup}){
  const get=id=>document.getElementById('story-'+id);
  const setup=get('setup'),journal=get('journal'),profile=get('profile'),quiz=get('quiz');
  const resume=get('resume'), resumeGender=resume.elements.gender;
  const lecture=get('lecture'), lectureForm=get('lecture-form');
  const scene=get('scene'), chapters=get('chapter-track');
  const fields=profile.elements, launch=get('start'), hint=get('hint');
  let save=readStory(localStorage), story=null, schedule=null, next=null, feedback='', saved=true, roommates=[];

  let chrisGreeted=false;
  let partyPhoto=null;
  const partyRepliesHeard=new Map();
  const photoKey=storyKey+'-third-street-photo';
  const gpaLabel=gpa=>gpa===null?'—':gpa.toFixed(2);

  function persist(){
    try{
      localStorage.setItem(storyKey,JSON.stringify(story));
      save=story;
    }catch{saved=false;}
  }
  function updateTitle(){
    launch.textContent=save?'Continue Story':'Story Mode';
  }
  function showSetup(){
    resume.hidden=!save;
    const needsGender=!!save&&!genders.includes(save.gender);
    get('resume-gender').hidden=resumeGender.disabled=!needsGender;
    profile.hidden=!!save;
    get('back').hidden=!save;
    get('replace').hidden=!save;
    if(save){
      const status=save.firstWeek?(save.firstWeek.nextMorning?'Chapter 1 · Boiler Gold Rush':'Chapter 1 · Move-in day'):
        (save.graduated?'Graduated':'Semester '+report(save).semester);
      get('resume-summary').textContent=[save.name,majorById(save.major).name,status].join(' · ');
    }
  }
  function begin(record){
    story=record;
    chrisGreeted=false;
    partyRepliesHeard.clear();
    partyPhoto=null;
    if(story.firstWeek?.partyTree){
      try{partyPhoto=localStorage.getItem(photoKey);}catch{}
      if(!partyPhoto?.startsWith('data:image/jpeg;base64,'))partyPhoto=null;
    }
    get('character-stats').hidden=false;
    schedule=curriculum(story.major);
    persist();
    setup.close();
    get('button').hidden=hint.hidden=false;
    roommates=story.firstWeek?roommatesFor(story.gender,story.dorm):[];
    start(story.dorm,story.major,roommates,story.firstWeek?moveIn:null);
    const task=objective(story,schedule);
    if(task?.kind==='tacos'||task?.kind==='canes')setStoryHour(22);
    else if(task?.kind==='party')setStoryHour(21);
    else if(task?.id==='breakfast'&&story.firstWeek.partyDone)setStoryHour(8);
    else if(task?.kind==='pickup')setStoryHour(13);
    syncHint();
  }
  function changeMoveIn(change){
    if(!story?.firstWeek)return;
    change(story.firstWeek);
    persist();
    syncHint();
  }
  const sceneChoices=get('scene-choices');
  function storyButton(label,handler,primary=false){
    const option=document.createElement('button');
    option.type='button';
    option.textContent=label;
    option.classList.toggle('primary',primary);
    option.onclick=handler;
    return option;
  }

  function showScene(name,context,line,options){
    get('scene-title').textContent=name;
    get('scene-when').textContent=context;
    get('scene-line').textContent=line;
    sceneChoices.classList.remove('story-floor-options');
    sceneChoices.replaceChildren(...options);
    if(journal.open)journal.close();
    if(!scene.open)open(scene);
    sceneChoices.querySelector('input, button')?.focus();
  }

  function roommateScene(line,options,where=story.dorm){
    showScene(roommates[0].name,roommates[0].major+' · '+where,line,options);
  }

  function awaitingBgrIntroduction(){
    const week=story?.firstWeek;
    return week?.bgr==='bgr'&&!week.bgrDone;
  }

  function introduceKylie(){
    showScene(bgrGroupmate.name,'Boiler Gold Rush · '+krachLawn,
      'Hey! It’s Chris from '+story.dorm+'. Kylie, this is '+story.name+' from my dorm. She’s leading our BGR group. I’ll let her tell you about breakfast.',[
        storyButton('Say hi to Kylie',bookBgrBreakfast,true),
      ]);
    chrisGreeted=scene.open;
  }

  function talkToBgrStudent({name,conversation,role}){
    if((role==='leader'||role==='groupmate')&&awaitingBgrIntroduction()){
      introduceKylie();
      return;
    }
    if(role==='leader'){
      const event=objective(story,schedule);
      if(event?.leader&&attendOrientation(event))return;
      showScene(name,'Boiler Gold Rush · '+krachLawn,'Look for the unicorn again whenever it’s time to meet up.',
        [storyButton('See you around',()=>scene.close(),true)]);
      return;
    }
    if(role==='groupmate'){
      if(!inviteToParty())talkToChrisAtKrach();
      return;
    }
    const [opener,option,reply]=conversation;
    const finish=()=>scene.close();
    const context='Boiler Gold Rush · '+krachLawn;
    showScene(name,context,opener,[
      storyButton(option,()=>showScene(name,context,reply,[storyButton('See you around',finish,true)]),true),
      storyButton('Keep walking',finish),
    ]);
  }

  function inviteToLunch(){
    const reply={
      'The program':'Same here. I wanted to start meeting people outside my major too.',
      'A fresh start':'I get that. It’s easier to start fresh when you know a few people.',
      'The campus':'There’s a lot to see here. I’ve barely made it past the dorm.',
    }[story.firstWeek.roommateIntro.reason];
    roommateScene(reply+' Want to walk to Ford Dining Court together?',[
      storyButton('Grab lunch at Ford',()=>{
        changeMoveIn(week=>{
          week.hallChoice??='stay';
          week.lunch='accepted';
        });
        roommateScene('I’ll walk with you. Take the lobby door out to campus. Your journal has directions if you need them.',[
          storyButton('See you there',()=>scene.close(),true),
        ]);
      },true),
      storyButton('Maybe later',()=>scene.close()),
    ]);
  }

  function showRoommateIntro(){
    const week=story.firstWeek;
    if(!week||week.boxes.length!==dormBoxIds.length||week.lunch!==null)return;
    if(week.roommateIntro){inviteToLunch();return;}
    const {name,major}=roommates[0];
    const majorName=majorById(story.major).name;
    roommateScene('I’m '+name+'. I’m studying '+major+'. What’s your major?',[
      storyButton('I’m studying '+majorName,()=>{
        const form=document.createElement('form');
        form.className='story-fields roommate-hometown';
        const label=document.createElement('label');
        label.textContent='Character’s hometown';
        const input=document.createElement('input');
        input.maxLength=48;
        input.required=true;
        input.autocomplete='off';
        label.append(input);
        const submit=document.createElement('button');
        submit.type='submit';
        submit.textContent='Tell your roommate';
        submit.className='primary';
        form.append(label,submit);
        input.oninput=()=>input.setCustomValidity('');
        form.onsubmit=event=>{
          event.preventDefault();
          const hometown=input.value.trim();
          if(hometown)askWhyPurdue(hometown);
          else{
            input.setCustomValidity('Enter a hometown or skip this question.');
            input.reportValidity();
          }
        };
        roommateScene(majorName+' sounds interesting. Where are you from?',[
          form,storyButton('Skip this question',()=>askWhyPurdue('')),
        ]);
      },true),
    ]);
  }

  function askWhyPurdue(hometown){
    roommateScene(hometown?'So you’re from '+hometown+'. What brought you to Purdue?':'What brought you to Purdue?',reasonsForPurdue.map(reason=>
      storyButton(reason,()=>{
        changeMoveIn(week=>{week.roommateIntro={hometown,reason};});
        inviteToLunch();
      })
    ));
  }

  function canMeetAtFord(){
    return story?.firstWeek?.lunch==='accepted'&&!isInDorm()&&near(fordDining);
  }

  function chooseFordFood(station,choose,breakfast=false){
    const source=document.createElement('a');
    source.href=fordMenuSource;
    source.target='_blank';
    source.rel='noopener noreferrer';
    source.textContent='Purdue’s daily lunch menu';
    const prompt=breakfast?'Pick something from '+station.name+'. You can change your tray before we sit down.':
      'Pick something from '+station.name+'. It’s ready to grab right here.';
    roommateScene(prompt,[
      ...station.items.map(meal=>storyButton(meal,()=>{choose(meal);scene.close();})),
      ...(breakfast?[]:[source]),
    ],fordDining);
  }

  function meetAtFord(){
    if(!canMeetAtFord())return false;
    if(journal.open)journal.close();
    enterFord(roommates[0],chooseFordFood,meal=>{
      if(!meal)return;
      changeMoveIn(week=>{week.lunch=meal;});
      clearRoute();
      afterLunch();
    });
    return true;
  }

  function afterLunch(){
    if(story.firstWeek.bgr!==null)return;
    roommateScene('Kylie is somewhere on Krach Lawn holding a unicorn sign. Want to find her, or head back for a nap?',[
      storyButton('Go to Krach Lawn',()=>chooseAfternoon('bgr'),true),
      storyButton('Head back for a nap',()=>chooseAfternoon('nap')),
    ],fordDining);
  }

  function chooseAfternoon(choice){
    changeMoveIn(week=>{week.bgr=choice;});
    scene.close();
    if(!isInDorm())feedback=route(choice==='bgr'?krachLawn:story.dorm);
  }

  function talkToChrisAtKrach(){
    showScene(bgrGroupmate.name,krachLawn,
      'Hey, we’re in the same BGR group. I live in '+story.dorm+' too. Kylie’s the one with the unicorn sign.',
      [storyButton('See you around',()=>scene.close(),true)]);
  }

  function bookBgrBreakfast(){
    changeMoveIn(week=>{
      week.bgrDone=true;
      week.nextMorning=nextMorningPlans.bgr;
    });
    clearRoute();
    showScene(bgrLeader.name,'Boiler Gold Rush · '+krachLawn,
      'Nice to meet you, '+story.name+'! I’ve put you down for breakfast at Ford tomorrow.',[
        storyButton('Talk to Chris',inviteToParty,true),
      ]);
  }

  function partyReady(kind){
    if(!story?.firstWeek||isInDorm()||isInDining())return false;
    const task=objective(story,schedule);
    return task?.kind===kind&&near(task.place)&&(kind!=='party-invite'||nearBgrLeader());
  }

  function inviteToParty(){
    if(!partyReady('party-invite'))return false;
    showScene(bgrGroupmate.name,krachLawn,
      'I heard something about a party on Third Street tonight. Want to check it out? I’m staying here with the group.',[
        storyButton('Yes, I’ll check it out',()=>{
          changeMoveIn(week=>{week.partyChoice='yes';});
          setStoryHour(21);
          scene.close();
          const {place}=objective(story,schedule);
          feedback=route(place);
        },true),
        storyButton('No, I’m heading back',()=>{
          showScene(story.name,'That evening',
            'You call your parents, tell them about move-in, and head to bed.',[
              storyButton('Skip to morning',()=>finishParty('no'),true),
            ]);
        }),
      ]);
    return true;
  }

  function attendParty(){
    if(!partyReady('party'))return false;
    showScene(story.name,'Third Street · That evening',
      'The whole block is packed. You can meet a few people or call it a night whenever you’re ready.',[
        storyButton('Look around',()=>scene.close(),true),
        storyButton('Head to bed',()=>finishParty('yes')),
      ]);
    return true;
  }

  function talkToPartyGuest(guest){
    const {name,role,conversation,tree}=guest;
    const context='Third Street · Party';
    const leave=()=>scene.close();
    const later=()=>storyButton('Keep walking',leave);
    const say=(line,choices)=>showScene(name,context,line,choices);
    const back=()=>storyButton('Ask something else',()=>talkToPartyGuest(guest));
    if(role==='climb'){
      say(story.firstWeek.partyTree?'Back for another look at the bikes?':'See the bikes up there? Think you can get a closer look?',[
        storyButton('Climb the tree',()=>{leave();climbPartyTree(tree,saveTreePhoto);},true),
        storyButton('Who’s taking the photo?',()=>say('I’ll take it from down here. You’ll find it in your journal afterward.',[back(),later()])),
        storyButton('Stay on the ground',leave),
      ]);
    }else if(role==='drinks'){
      say(guest.line,[
        storyButton('Take a soda',()=>{
          const earned=awardDrinkAura();
          say(earned?'Here you go. +'+partyAura.drink+' Aura.':'Here you go. Come hang with us if you want.',[later()]);
        }),
        storyButton('Take a beer',()=>{
          awardDrinkAura();
          leave();
          startPartyDrink(()=>finishParty('yes'));
        }),
        storyButton(guest.question,()=>say(guest.reply,[back(),later()])),
        storyButton('No thanks',leave),
      ]);
    }else if(role==='pickup'){
      const booked=story.firstWeek.pickup==='accepted';
      const details='West Wood Football Lot after breakfast. There’s no team to sign up for. Just walk over and join us.';
      say(booked?'See you at the West Wood Football Lot after breakfast.':guest.invitation,[
        ...(booked?[]:[storyButton('Join tomorrow’s pickup football',()=>{
          changeMoveIn(week=>{week.pickup='accepted';});
          talkToPartyGuest(guest);
        },true)]),
        storyButton('Where are you playing?',()=>say(details,[back(),later()])),
        storyButton('What if I’ve never played?',()=>say('You’re fine. It’s a casual game and we’ll show you how to join in.',[back(),later()])),
        storyButton(booked?'See you tomorrow':'Maybe another time',leave),
      ]);
    }else{
      const heard=partyRepliesHeard.get(guest)??new Set();
      const choices=conversation.replies.filter(([label])=>!heard.has(label)).map(([label,reply])=>
        storyButton(label,()=>{
          heard.add(label);
          partyRepliesHeard.set(guest,heard);
          const line=typeof reply==='function'?reply(story.dorm,majorById(story.major).name):reply;
          say(line,heard.size<conversation.replies.length?[back(),later()]:[later()]);
        }));
      const opening=heard.size===0?conversation.line:choices.length?'Hey, you’re back. What else were you wondering?':'Good talking to you. See you around campus.';
      say(opening,[...choices,later()]);
    }
  }

  function awardDrinkAura(){
    if(story.firstWeek.partyDrink)return false;
    changeMoveIn(week=>{week.partyDrink=true;});
    return true;
  }

  function saveTreePhoto(data){
    const earned=!story.firstWeek.partyTree;
    if(data){
      partyPhoto=data;
      try{localStorage.setItem(photoKey,data);}catch{}
    }
    if(earned)changeMoveIn(week=>{week.partyTree=true;});
    return (data?'Climb photo added to your journal.':'You reached the branches.')+
      (earned?' +'+partyAura.tree+' Aura.':'');
  }

  function pickupReady(task){
    return task?.kind==='pickup'&&!isInDorm()&&!isInDining()&&near(task.place);
  }

  function finishPickup(result){
    changeMoveIn(week=>{week.pickup=result;});
    scene.close();
    clearRoute();
    feedback=result==='played'?'Pickup football completed.':'You skipped pickup football.';
    if(journal.open)render();
  }

  function attendPickup(){
    const task=objective(story,schedule);
    if(!pickupReady(task))return false;
    showScene('West Wood football crew','Orientation day 2 · '+task.place,
      'Ready to play football? We’ll send you a pass first. Catch it, then aim at one of us and pass it back.',[
        storyButton('Play football',()=>{
          scene.close();
          if(!playPickup())showScene('West Wood football crew',task.place,
            'Walk farther into the parking lot and choose Play football.',[
              storyButton('Back to the lot',()=>scene.close(),true),
            ]);
        },true),
        storyButton('Skip pickup',()=>finishPickup('skipped')),
      ]);
    return true;
  }

  function finishParty(choice){
    changeMoveIn(week=>{week.partyChoice=choice;week.partyDone=true;});
    scene.close();
    clearRoute();
    returnToDorm(story.dorm);
    setStoryHour(8);
    show();
  }

  function nap(){
    const week=story.firstWeek;
    if(week.bgr!=='nap'||week.bgrDone||!inOwnRoom())return;
    roommateScene('Rest for a bit. We can head out again when you wake up.',[
      storyButton('Take a nap',()=>{
        roommateScene('You wake up at 10:00 p.m. You slept through dinner, and you’re hungry. Cane’s sounds good right now. Head toward State Street.',[
          storyButton('Wake up',()=>{
            changeMoveIn(record=>{record.bgrDone=true;});
            clearRoute();
            setStoryHour(22);
            scene.close();
            show();
          },true),
        ]);
      },true),
    ]);
  }

  function discoverTacos(){
    if(!story?.firstWeek||objective(story,schedule)?.kind!=='canes')return;
    changeMoveIn(week=>{week.tacoSpotted=true;});
    clearRoute();
    showScene(story.name,'State Street · Outside Harry’s',
      'On the way to Cane’s, you catch the smell of tacos. Marisol’s truck is open right here.',[
        storyButton('Check out the taco truck',()=>scene.close(),true),
      ]);
  }

  function serveTacos(meal){
    if(!story||objective(story,schedule)?.kind!=='tacos')return;
    changeMoveIn(week=>{week.tacoDinner=meal;});
    clearRoute();
    planTomorrow();
  }

  function planTomorrow(){
    const week=story.firstWeek;
    if(week.bgr!=='nap'||!week.bgrDone||week.nextMorning)return;
    roommateScene('You look more rested. Want to plan an early walk before breakfast? We can see campus while it’s quiet.',[
      storyButton('Plan the early walk',()=>{
        changeMoveIn(record=>{record.nextMorning=nextMorningPlans.nap;});
        scene.close();
        show();
      },true),
      storyButton('Decide tomorrow',()=>scene.close()),
    ]);
  }

  function orientationReady(event){
    return event?.kind==='orientation'&&!isInDorm()&&!isInDining()&&
      (!event.place||near(event.place))&&(!event.wet||inFountain())&&(!event.leader||nearBgrLeader());
  }

  function finishOrientation(update,notice=''){
    changeMoveIn(week=>{
      update?.(week);
      week.orientationStep++;
    });
    if(scene.open)scene.close();
    clearRoute();
    feedback=notice;
    if(journal.open)render();
  }

  function breakfastIntroductions(){
    showScene('Kylie','Orientation day 2 · Ford Dining Court',
      'You’ve got a seat with us. Imani is putting together a study group and Jamie wants to check out student clubs. Who do you want to catch up with later?',
      breakfastFriends.map(name=>storyButton('Make plans with '+name,()=>{
        finishOrientation(week=>{week.breakfastFriend=name;});
        if(story.firstWeek.pickup==='accepted')setStoryHour(13);
      })));
  }

  function attendOrientation(event=objective(story,schedule)){
    if(!orientationReady(event))return false;
    const week=story.firstWeek;
    const major=majorById(story.major).name;
    const firstCourse=schedule[0][1];
    const where='Orientation day '+event.day+' · '+(event.place??'Boiler Gold Rush');
    const dialog=(speaker,line,buttons)=>showScene(speaker,where,line,buttons);
    const done=(speaker,line,label)=>dialog(speaker,line,[storyButton(label,()=>finishOrientation(),true)]);
    switch(event.id){
      case 'breakfast':
        if(week.breakfastMeal){breakfastIntroductions();break;}
        if(journal.open)journal.close();
        enterFord(roommates[0],(station,choose)=>chooseFordFood(station,choose,true),meal=>{
          if(!meal)return;
          changeMoveIn(record=>{record.breakfastMeal=meal;});
          breakfastIntroductions();
        },true);
        break;
      case 'early-walk':
        done(roommates[0].name,'It’s quiet enough to hear the water. I’m glad we came out before the crowds. Want to see the Bell Tower while we’re here?','Head to the Bell Tower');
        break;
      case 'early-tower':
        done(roommates[0].name,'I can use this tower to find my way back now. Let’s swing by CoRec and catch up with the BGR group.','Head to CoRec');
        break;
      case 'credentials':
        done('BGR check-in','Here’s your name tag and gold wristband. Your team leader is Kylie. You can meet her again out on Krach Lawn.','Collect your name tag and wristband');
        break;
      case 'team':
        done('Kylie',week.bgr==='nap'?'Glad you made it. You can join our Traditions Tour tomorrow. We’ll start at the Bell Tower.':
          'Good to see you again. Tell '+week.breakfastFriend+' we’re starting tomorrow’s Traditions Tour at the Bell Tower.','Join Kylie’s team');
        break;
      case 'traditions-tower':
        done('Kylie','If you hear the chimes and can see this tower, you have a good reference point. Our next stop is Memorial Mall.','Continue to Memorial Mall');
        break;
      case 'traditions-mall':
        done('Kylie','This is Memorial Mall. Look for the markers honoring John Purdue nearby. Before you head off, take a practice walk to your first class building.','Find your classroom');
        break;
      case 'classroom':
        done('Lecture Locator','This is your preview location for '+firstCourse.title+'. Save the building now so you can find it again when classes start.','Save classroom to your journal');
        break;
      case 'choose-open-house':
        dialog('Kylie','There are two open houses this afternoon. Which one would you like to visit?',
          Object.entries(openHouses).map(([id,house])=>storyButton(house.label,()=>finishOrientation(record=>{record.openHouse=id;}))));
        break;
      case 'open-house': {
        const house=openHouses[week.openHouse];
        done(house.speaker,house.line,house.action);
        break;
      }
      case 'fountain':
        finishOrientation(null,'First splash recorded. Head to Loeb Fountain to finish.');
        break;
      case 'loeb':
        finishOrientation(null,'Fountain Fest complete. Your next stop is College Welcome.');
        break;
      case 'college':
        dialog('College Welcome mentor','Welcome to '+major+'! What would you like to ask about before you start the semester?',
          [
            ['Ask about the first course','Your preview is '+firstCourse.title+'. You’ve already found '+firstCourse.place+', so you know where to start.'],
            ['Ask how to meet other students','Try the B-Involved Fair. Find one table you’d actually go back to and ask when the club meets.'],
          ].map(([label,line])=>storyButton(label,()=>done('College Welcome mentor',line,'Finish College Welcome'))));
        break;
      case 'fair':
        dialog(week.breakfastFriend??'Student activities volunteer',
          week.breakfastFriend?'Hey, I saved you a spot. Which table do you want to go back to after the fair?':
            'Look around the club tables. Which group would you like to try after the fair?',
          Object.entries(clubActivities).map(([id,club])=>storyButton(club.label,()=>finishOrientation(record=>{record.club=id;}))));
        break;
      case 'club':
        done('Club organizer',clubActivities[week.club].line,'Save the club meetup');
        break;
      case 'sendoff':
        done('Kylie','You made it through orientation, '+story.name+'. You know where your first class is, and you’ve got a club meetup in your journal. See you around campus!','Complete orientation');
        break;
    }
    return true;
  }

  const itineraryPanel=get('orientation');
  function renderOrientation(){
    itineraryPanel.hidden=!story.firstWeek?.nextMorning;
    if(itineraryPanel.hidden)return;
    const week=story.firstWeek;
    const events=orientationSchedule(week,schedule[0][1].place);
    get('orientation-count').textContent=week.orientationStep+' / '+events.length;
    get('orientation-list').replaceChildren(...events.map((event,index)=>{
      const row=document.createElement('li');
      row.textContent='Day '+event.day+' · '+event.label;
      if(index<week.orientationStep)row.textContent+=' ✓';
      if(index<week.orientationStep)row.dataset.status='done';
      if(index===week.orientationStep)row.setAttribute('aria-current','step');
      return row;
    }));
    const sourceList=get('orientation-sources');
    if(!sourceList.childElementCount){
      sourceList.replaceChildren(...orientationSources.map(([title,url])=>{
        const link=document.createElement('a');
        link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=title;
        return link;
      }));
    }
  }

  const moveIn={
    progress:()=>story.firstWeek,
    introduce:showRoommateIntro,
    nap,
    rememberFordTip(){
      if(!story.firstWeek.fordTip)changeMoveIn(week=>{week.fordTip=true;});
    },
    deliver(id){
      if(!dormBoxIds.includes(id)||story.firstWeek.boxes.includes(id))return;
      changeMoveIn(record=>record.boxes.push(id));
    },
    choose(choice){
      if(!['explore','stay'].includes(choice)||story.firstWeek.boxes.length!==dormBoxIds.length)return;
      if(story.firstWeek.visited.length&&choice==='stay')return;
      changeMoveIn(record=>{record.hallChoice=choice;});
    },
    visit(id){
      if(story.firstWeek.hallChoice!=='explore'||!neighborRoomIds.includes(id)||story.firstWeek.visited.includes(id))return;
      changeMoveIn(record=>record.visited.push(id));
    },
  };
  for(const select of [fields.gender,resumeGender]){

    const prompt=new Option('Select gender','');
    prompt.disabled=prompt.hidden=true;
    select.add(prompt);
    for(const gender of genders)select.add(new Option(gender,gender));
    select.value='';
  }
  for(const major of majors)fields.major.add(new Option(major.name,major.id));
  get('housing-source').href=housingSource;
  function syncDorms(){
    const previous=fields.dorm.value;
    const options=dormsFor(fields.gender.value);
    const prompt=new Option(options.length?'Select residence hall':'Choose your gender first','');
    prompt.disabled=true;
    fields.dorm.replaceChildren(prompt,...options.map(dorm=>new Option(dorm,dorm)));
    fields.dorm.value=options.includes(previous)?previous:'';
    fields.dorm.disabled=!options.length;
  }
  fields.gender.addEventListener('change',syncDorms);
  syncDorms();
  updateTitle();
  launch.onclick=()=>{
    showSetup();
    const previous=document.getElementById('title-major').value;
    if(majorById(previous)&&previous!=='undecided')fields.major.value=previous;
    open(setup);
  };
  resume.onsubmit=event=>{
    event.preventDefault();
    if(save)begin({...save,gender:resumeGender.disabled?save.gender:resumeGender.value});
  };
  get('new').onclick=()=>{
    resume.hidden=true;
    profile.hidden=false;
    fields.name.focus();
  };
  get('back').onclick=showSetup;
  fields.name.oninput=()=>fields.name.setCustomValidity('');
  profile.onsubmit=event=>{
    event.preventDefault();
    if(!fields.name.value.trim()){
      fields.name.setCustomValidity('Enter a name with at least one character.');
      fields.name.reportValidity();
      return;
    }
    if(dormsFor(fields.gender.value).includes(fields.dorm.value)){
      begin(newStory(Object.fromEntries(new FormData(profile))));
    }
  };

  function syncHint(){
    if(!story)return;
    const task=objective(story,schedule);
    const {semester,aura,gpa}=report(story);
    get('character-stats').textContent='Aura '+aura+' · GPA '+gpaLabel(gpa);
    const status=story.firstWeek?'Chapter 1':'Semester '+semester;
    const label=task?status+' · '+task.label:'Graduated · Open journal';
    if(hint.textContent!==label)hint.textContent=label;
  }
  function renderClasses(){
    const list=get('classes');
    list.replaceChildren();
    for(const [i,term] of schedule.entries()){
      for(const [j,lesson] of term.entries()){
        const index=i*2+j;
        const row=document.createElement('li');
        if(j===0)row.classList.add('story-course-term');
        const grade=story.grades[index];
        row.textContent=(j===0?'Semester '+(i+1)+' · ':'')+lesson.title+(grade?' · '+grade:index===story.grades.length?' · In progress':'');
        list.append(row);
      }
    }
  }
  function renderChapters(){
    chapters.hidden=!story.firstWeek;
    if(chapters.hidden)return;
    const entries=Array.from({length:chapterCount},(_,i)=>{
      const item=document.createElement('li');
      item.textContent=String(i+1);
      item.setAttribute('aria-label',`Chapter ${i+1}, semester ${i+1}, ${i===0?'in progress':'locked'}`);
      if(i===0)item.dataset.status='current';
      return item;
    });
    chapters.replaceChildren(...entries);
  }
  function renderQuestion(form,question,heading,answers){
    form.reset();
    heading.textContent=question[0];
    const labels=question.slice(1).map((answer,index)=>{
      const radio=document.createElement('input');
      radio.name='answer';radio.type='radio';radio.required=true;
      radio.value=String(index);
      const label=document.createElement('label');
      label.append(radio,answer);
      return label;
    });
    // Vary where the correct option appears between courses and tasks.
    const shift=(story.grades.length+story.step)%labels.length;
    answers.replaceChildren(...labels.slice(shift),...labels.slice(0,shift));
  }
  function render(){
    const {semester,credits,gpa,aura}=report(story);
    next=objective(story,schedule);
    get('identity').textContent=[story.name,story.gender,majorById(story.major).name,story.dorm].join(' · ');
    const creditGoal=creditsToGraduate;
    journal.classList.toggle('move-in-preview',!!story.firstWeek);
    get('term').textContent=semester+' / '+(story.firstWeek?chapterCount:legacySemesters);
    get('credits').textContent=credits+' / '+creditGoal;
    get('progress').max=creditGoal;get('progress').value=credits;
    get('gpa').textContent=gpaLabel(gpa);
    get('aura').textContent=aura;
    const photo=get('party-photo-image'),download=get('party-photo-download');
    get('party-photo').hidden=!partyPhoto;
    if(partyPhoto&&photo.getAttribute('src')!==partyPhoto){
      photo.src=partyPhoto;
      download.href=partyPhoto;
    }
    get('feedback').textContent=[feedback,saved?'':'This browser could not save progress. Keep this tab open to continue.'].filter(Boolean).join(' ');
    renderOrientation();
    if(story.firstWeek){
      const {boxes,visited}=story.firstWeek;
      get('objective').textContent=next.label;
      const inDorm=isInDorm();
      const inside=inDorm||isInDining();
      const isOrientation=next.kind==='orientation'||next.kind==='pickup';
      const lunch=next.kind==='lunch';
      const bgr=next.kind==='bgr';
      const wantsNap=next.kind==='nap';
      const atFord=canMeetAtFord();
      const canNap=wantsNap&&inOwnRoom();
      const intro=story.firstWeek.lunch===null&&boxes.length===dormBoxIds.length&&inDorm;
      get('destination').textContent=isOrientation?
        'Orientation day '+next.day+(next.place?' · '+next.place:''):(next.place??'Chapter 1 · Move-in and orientation');
      get('notes').hidden=false;
      let note;
      if(lunch){
        note=inDorm?'Leave through the lobby and walk to Ford together.':
          atFord?'Enter Ford with '+roommates[0].name+'.':
            story.firstWeek.fordTip?'Your neighbor’s tip: Ford is on West Stadium Avenue, near Cary Quad. Follow the walking directions.':
              'Follow the walking directions to Ford with '+roommates[0].name+'.';
      }else if(bgr){
        note='Find Kylie on Krach Lawn. Look for the unicorn sign above the crowd. Chris will introduce you to Kylie so she can reserve breakfast.';
      }else if(wantsNap){
        note=inDorm?'Head to your own room and rest by the bed.':'Return to your dorm to take a nap.';
      }else if(next.kind==='canes'){
        note='You slept through dinner. Head toward Cane’s by way of State Street.';
      }else if(next.kind==='tacos'){
        note='You found Marisol’s taco truck outside Harry’s. Order dinner at the window before 2 a.m.';
      }else if(next.kind==='party-invite'){
        note='Breakfast is booked. Talk to Chris near Kylie’s unicorn sign before you go.';
      }else if(next.kind==='party'){
        note=story.firstWeek.pickup==='accepted'?'You’re playing football at West Wood tomorrow after breakfast.':'Explore the party and talk to people around the trees.';
      }else if(next.kind==='plan'){
        note='You rested and can plan a quiet early walk with your roommate.';
      }else if(isOrientation){
        note=next.note;
      }else if(next.kind==='orientation-done'){
        note='You finished Boiler Gold Rush. Your first classroom and '+clubActivities[story.firstWeek.club].label.toLowerCase()+' meetup are saved. The semester continues in a future preview.';
      }else if(next.kind==='after-lunch'){
        note='You picked up '+story.firstWeek.lunch.toLowerCase()+' at Ford. Talk with your roommate about the afternoon.';
      }else if(boxes.length<dormBoxIds.length){
        note=`${boxes.length} of ${dormBoxIds.length} boxes stored. Carry them to the marked mat by the window.`;
      }else{
        note=(inDorm?'Talk with ':'Return to your dorm to talk with ')+roommates[0].name+' about lunch. '+visited.length+' of '+neighborRoomIds.length+' rooms visited.';
      }
      get('notes').textContent=note;
      const orientReady=orientationReady(next)||pickupReady(next);
      const eveningAction=partyReady('party-invite')?'Talk to Chris':partyReady('party')?'Hang out on Third Street':null;
      const canTravel=['bgr','canes','tacos','party-invite','party','orientation','pickup'].includes(next.kind);
      const needsTravel=canTravel?!near(next.place):(lunch&&!atFord)||wantsNap;
      const showTravel=Boolean(next.place)&&!inside&&needsTravel;
      get('travel').hidden=!showTravel;
      get('warp').hidden=false;
      quiz.hidden=true;
      const action=get('action');
      action.hidden=!(eveningAction||orientReady||intro||atFord||canNap||next.kind==='plan'||next.kind==='after-lunch');
      action.textContent=eveningAction??(orientReady?next.action:atFord?'Enter Ford with '+roommates[0].name:
        canNap?'Take a nap':next.kind==='plan'?'Plan tomorrow':'Talk to '+roommates[0].name);
      renderChapters();
      syncHint();
      return;
    }
    get('objective').textContent=next?(next.lesson?.title||'Commencement'):'Graduated';
    get('destination').textContent=next?next.label+' · '+next.place:'You earned your degree. Keep exploring campus.';
    const ready=next&&(!next.place||near(next.place));
    const isLecture=next?.lesson&&story.step===0;
    const notes=next?.lesson&&story.step>0?next.lesson.topic:'';
    get('notes').hidden=!notes;get('notes').textContent=notes;
    get('travel').hidden=!next||!!ready;
    get('warp').hidden=!!isLecture;
    quiz.hidden=!ready||!next?.question;
    if(!quiz.hidden)renderQuestion(quiz,next.question,get('question'),get('answers'));
    const action=get('action');
    action.hidden=!isLecture&&(!ready||!!next?.question);
    action.textContent=next?.label??'';
    const affiliation=get('affiliation');
    affiliation.hidden=!story.affiliation;
    affiliation.textContent=story.affiliation?'Chapter · '+story.affiliation:'';
    renderClasses();renderChapters();syncHint();
  }
  function show(){
    if(!story)return;
    if(journal.open){journal.close();return;}
    render();
    open(journal);
  }
  function finish(correct){
    if(!next||!near(next.place))return;
    feedback=completeObjective(story,correct);
    clearRoute();persist();render();
    get('objective').tabIndex=-1;
    get('objective').focus();
  }
  quiz.onsubmit=event=>{
    event.preventDefault();
    const choice=new FormData(quiz).get('answer');
    if(choice!==null)finish(choice==='0');
  };
  function enterLecture(){
    const lesson=next.lesson;
    const {briefing,question,source}=lesson.lecture;
    get('lecture-title').textContent=lesson.title;
    get('lecture-place').textContent=lesson.place;
    get('lecture-brief').textContent=briefing;
    get('lecture-result').textContent='';
    const link=get('lecture-source');
    link.hidden=!source;
    if(source)link.href=source;
    renderQuestion(lectureForm,question,get('lecture-question'),get('lecture-answers'));
    journal.close();
    open(lecture);
  }
  lectureForm.onsubmit=event=>{
    event.preventDefault();
    if(!lecture.open||story.step!==0)return;
    const choice=new FormData(lectureForm).get('answer');
    if(choice===null)return;
    const correct=choice==='0';
    feedback=completeObjective(story,correct);
    if(!correct){
      get('lecture-result').textContent=feedback;
      lectureForm.querySelector('input:checked').focus();
      return;
    }
    const place=next.place;
    persist();
    lecture.close();
    travel(place);
    show();
  };
  get('action').onclick=()=>{
    if(story?.firstWeek){
      const actions={lunch:meetAtFord,'after-lunch':afterLunch,nap,plan:planTomorrow,party:attendParty,pickup:attendPickup,'party-invite':inviteToParty,orientation:()=>attendOrientation(next),'move-in':showRoommateIntro};
      actions[next?.kind]?.();
      return;
    }
    if(next?.lesson&&story.step===0)enterLecture();
    else finish();
  };
  get('button').onclick=hint.onclick=()=>show();
  function startRoute(place){
    if(!place)return;
    const error=route(place);
    if(error){feedback=error;render();}
    else journal.close();
  }
  get('route').onclick=()=>startRoute(next?.place);
  get('warp').onclick=()=>{if(next){travel(next.place);journal.close();}};
  return {
    talkToBgrStudent,
    talkToPartyGuest,
    get pickupDue(){return story?.firstWeek?.pickup==='accepted'&&objective(story,schedule)?.kind==='pickup';},
    recordPickup(status){
      if(status.joined&&status.streak>=2){
        finishPickup('played');
        return true;
      }
      return false;
    },
    get partyActive(){return !!story&&objective(story,schedule)?.kind==='party';},
    serveTacos,
    discoverTacos,
    get lookingForCanes(){return !!story?.firstWeek&&objective(story,schedule)?.kind==='canes';},
    introduceKylie,
    get needsChrisGreeting(){return !chrisGreeted&&awaitingBgrIntroduction();},
    get showBgrCrowd(){return fordMeals.includes(story?.firstWeek?.lunch);},
    get showBgrTeam(){return story?.firstWeek?.bgr==='bgr'||Boolean(story?.firstWeek?.nextMorning);},
    get outingRoommate(){return roommateIsFollowing(story?.firstWeek)?roommates[0]:null;},
    get outingAction(){
      if(canMeetAtFord())return {label:'Enter Ford with '+roommates[0].name,run:meetAtFord};
      if(partyReady('party-invite'))return {label:'Talk to Chris',run:inviteToParty};
      if(partyReady('party'))return {label:'Hang out on Third Street',run:attendParty};
      if(!story?.firstWeek?.nextMorning)return null;
      const event=objective(story,schedule);
      if(pickupReady(event))return {label:event.action,run:attendPickup};
      return orientationReady(event)?{label:event.action,run:()=>attendOrientation(event)}:null;
    },
    onDormExit(){
      const week=story?.firstWeek;
      if(week?.lunch==='accepted')feedback=route(fordDining);
      else if(week?.bgr==='bgr'&&!week.bgrDone)feedback=route(krachLawn);
      else if(week?.nextMorning||(week?.bgr==='nap'&&week.bgrDone&&!week.tacoDinner)){
        const event=objective(story,schedule);
        if(event.place)feedback=route(event.place);
      }
    },
    get active(){return !!story;},
    get modal(){return setup.open||journal.open||lecture.open||scene.open;},
    get lesson(){return lecture.open?next.lesson:null;},
    close(){if(journal.open)journal.close();if(lecture.open)lecture.close();if(scene.open)scene.close();},
    show,
  };
}
