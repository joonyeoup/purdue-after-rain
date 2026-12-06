import { fordMenuSource } from './story-ford-menu.js';
import { majors, majorById } from './majors.js';
import { chapterCount, completeObjective, creditsToGraduate, curriculum, genders, legacySemesters, newStory,
  objective, readStory, report, storyKey } from './story.js';
import { dormBoxIds, dormsFor, fordDining, fordMeals, housingSource, krachLawn, neighborRoomIds, nextMorningPlans, reasonsForPurdue, roommateIsFollowing, roommatesFor }
  from './story-chapter-one.js';

export function campusStory({open,start,near,route,travel,clearRoute,isInDorm,inOwnRoom,enterFord}){
  const get=id=>document.getElementById('story-'+id);
  const setup=get('setup'),journal=get('journal'),profile=get('profile'),quiz=get('quiz');
  const resume=get('resume'), resumeGender=resume.elements.gender;
  const lecture=get('lecture'), lectureForm=get('lecture-form');
  const scene=get('scene'), chapters=get('chapter-track');
  const fields=profile.elements, launch=get('start'), hint=get('hint');
  let save=readStory(localStorage), story=null, schedule=null, next=null, feedback='', saved=true, roommates=[];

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
      const status=save.firstWeek?'Chapter 1 · Move-in day':
        (save.graduated?'Graduated':'Semester '+report(save).semester);
      get('resume-summary').textContent=[save.name,majorById(save.major).name,status].join(' · ');
    }
  }
  function begin(record){
    story=record;
    schedule=curriculum(story.major);
    persist();
    setup.close();
    get('button').hidden=hint.hidden=false;
    roommates=story.firstWeek?roommatesFor(story.gender,story.dorm):[];
    start(story.dorm,story.major,roommates,story.firstWeek?moveIn:null);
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

  function talkToBgrStudent({name,conversation}){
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

  function chooseFordFood(station,choose){
    const source=document.createElement('a');
    source.href=fordMenuSource;
    source.target='_blank';
    source.rel='noopener noreferrer';
    source.textContent='Purdue’s daily lunch menu';
    roommateScene('Pick something from '+station.name+'. You can change your tray before we sit down.',[
      ...station.items.map(meal=>storyButton(meal,()=>{choose(meal);scene.close();})),
      source,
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
    roommateScene('The Boiler Gold Rush crowd is getting together on Krach Lawn. Want to go check it out, or head back for a nap?',[
      storyButton('Go to Krach Lawn',()=>chooseAfternoon('bgr'),true),
      storyButton('Head back for a nap',()=>chooseAfternoon('nap')),
    ],fordDining);
  }

  function chooseAfternoon(choice){
    changeMoveIn(week=>{week.bgr=choice;});
    scene.close();
    if(!isInDorm())feedback=route(choice==='bgr'?krachLawn:story.dorm);
  }

  function canCheckIn(){
    const week=story?.firstWeek;
    return week?.bgr==='bgr'&&!week.bgrDone&&!isInDorm()&&near(krachLawn);
  }

  function checkInAtKrach(){
    if(!canCheckIn())return false;
    roommateScene('Our team lead Taylor is over there. They’re introducing people and asking who wants to get breakfast together tomorrow.',[
      storyButton('Meet the BGR group',()=>{
        changeMoveIn(week=>{week.bgrDone=true;});
        clearRoute();
        planTomorrow();
      },true),
    ],krachLawn);
    return true;
  }

  function nap(){
    const week=story.firstWeek;
    if(week.bgr!=='nap'||week.bgrDone||!inOwnRoom())return;
    roommateScene('Get some rest. We can do a quiet walk tomorrow before campus gets busy.',[
      storyButton('Take a nap',()=>{
        roommateScene('A little later, you wake up rested. Your roommate has an idea for tomorrow morning.',[
          storyButton('Wake up',()=>{
            changeMoveIn(record=>{record.bgrDone=true;});
            clearRoute();
            planTomorrow();
          },true),
        ]);
      },true),
    ]);
  }

  function planTomorrow(){
    const week=story.firstWeek;
    if(!week.bgrDone||week.nextMorning)return;
    const joined=week.bgr==='bgr';
    roommateScene(joined?
      'Taylor added us to the group breakfast plan. You can confirm a spot and meet more of the group tomorrow.':
      'You look more rested. Want to plan an early walk before breakfast? We can see campus while it’s quiet.',[
      storyButton(joined?'Confirm group breakfast':'Plan the early walk',()=>{
        changeMoveIn(record=>{record.nextMorning=nextMorningPlans[record.bgr];});
        scene.close();
        show();
      },true),
      storyButton('Decide tomorrow',()=>scene.close()),
    ],joined?krachLawn:story.dorm);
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
    const status=story.firstWeek?'Chapter 1':'Semester '+report(story).semester;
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
    const {semester,credits,gpa}=report(story);
    next=objective(story,schedule);
    get('identity').textContent=[story.name,story.gender,majorById(story.major).name,story.dorm].join(' · ');
    const creditGoal=creditsToGraduate;
    journal.classList.toggle('move-in-preview',!!story.firstWeek);
    get('term').textContent=semester+' / '+(story.firstWeek?chapterCount:legacySemesters);
    get('credits').textContent=credits+' / '+creditGoal;
    get('progress').max=creditGoal;get('progress').value=credits;
    get('gpa').textContent=gpa===null?'—':gpa.toFixed(2);
    get('feedback').textContent=[feedback,saved?'':'This browser could not save progress. Keep this tab open to continue.'].filter(Boolean).join(' ');
    if(story.firstWeek){
      const {boxes,visited}=story.firstWeek;
      get('objective').textContent=next.label;
      const inDorm=isInDorm();
      const lunch=next.kind==='lunch';
      const bgr=next.kind==='bgr';
      const wantsNap=next.kind==='nap';
      const atFord=canMeetAtFord();
      const atBgr=canCheckIn();
      const canNap=wantsNap&&inOwnRoom();
      const intro=story.firstWeek.lunch===null&&boxes.length===dormBoxIds.length&&inDorm;
      get('destination').textContent=next.place;
      get('notes').hidden=false;
      let note;
      if(lunch){
        note=inDorm?'Leave through the lobby and walk to Ford together.':
          atFord?'Enter Ford with '+roommates[0].name+'.':
            story.firstWeek.fordTip?'Your neighbor’s tip: Ford is on West Stadium Avenue, near Cary Quad. Follow the walking directions.':
              'Follow the walking directions to Ford with '+roommates[0].name+'.';
      }else if(bgr){
        note=atBgr?'Check in with your BGR group.':'Walk to Krach Lawn to meet your orientation group.';
      }else if(wantsNap){
        note=inDorm?'Head to your own room and rest by the bed.':'Return to your dorm to take a nap.';
      }else if(next.kind==='plan'){
        note=story.firstWeek.bgr==='bgr'?'You met Taylor and can join the BGR group for breakfast.':'You rested and can plan a quiet early walk with your roommate.';
      }else if(next.kind==='morning'){
        note=story.firstWeek.bgr==='bgr'?'Taylor is expecting you at group breakfast tomorrow.':'You and your roommate are planning an early walk tomorrow.';
      }else if(next.kind==='after-lunch'){
        note='You had '+story.firstWeek.lunch.toLowerCase()+' at Ford. Talk with your roommate about the afternoon.';
      }else if(boxes.length<dormBoxIds.length){
        note=`${boxes.length} of ${dormBoxIds.length} boxes stored. Carry them to the marked mat by the window.`;
      }else{
        note=(inDorm?'Talk with ':'Return to your dorm to talk with ')+roommates[0].name+' about lunch. '+visited.length+' of '+neighborRoomIds.length+' rooms visited.';
      }
      get('notes').textContent=note;
      get('travel').hidden=inDorm||!((lunch&&!atFord)||(bgr&&!atBgr)||wantsNap);
      get('warp').hidden=false;
      quiz.hidden=true;
      const action=get('action');
      action.hidden=!(intro||atFord||atBgr||canNap||next.kind==='plan'||next.kind==='after-lunch');
      action.textContent=atFord?'Enter Ford with '+roommates[0].name:atBgr?'Check in at Krach Lawn':
        canNap?'Take a nap':next.kind==='plan'?'Plan tomorrow':'Talk to '+roommates[0].name;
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
      const actions={lunch:meetAtFord,'after-lunch':afterLunch,bgr:checkInAtKrach,nap,plan:planTomorrow,'move-in':showRoommateIntro};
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
    get showBgrCrowd(){return fordMeals.includes(story?.firstWeek?.lunch);},
    get outingRoommate(){return roommateIsFollowing(story?.firstWeek)?roommates[0]:null;},
    get outingAction(){
      if(canMeetAtFord())return {label:'Enter Ford with '+roommates[0].name,run:meetAtFord};
      if(canCheckIn())return {label:'Check in at Krach Lawn',run:checkInAtKrach};
      return null;
    },
    onDormExit(){
      const week=story?.firstWeek;
      if(week?.lunch==='accepted')feedback=route(fordDining);
      else if(week?.bgr==='bgr'&&!week.bgrDone)feedback=route(krachLawn);
    },
    get active(){return !!story;},
    get modal(){return setup.open||journal.open||lecture.open||scene.open;},
    get lesson(){return lecture.open?next.lesson:null;},
    close(){if(journal.open)journal.close();if(lecture.open)lecture.close();if(scene.open)scene.close();},
    show,
  };
}
