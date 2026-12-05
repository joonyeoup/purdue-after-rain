export const housingSource='https://www.housing.purdue.edu/my-housing/options/residence-halls/index.html';
export const chapterOneCourses=2;

const sharedDorms=['Earhart Hall','Shreve Hall'];
const genderedDorms={
  Man:['Cary Quadrangle','McCutcheon Hall','Tarkington Hall'],
  Woman:['Meredith Hall','Meredith South','Windsor Halls'],
};

export const supportedDorms=[...sharedDorms,...genderedDorms.Man,...genderedDorms.Woman];
export function dormsFor(gender){
  return Object.hasOwn(genderedDorms,gender)?[...sharedDorms,...genderedDorms[gender]]:[];
}

const roommates={
  Man:{name:'Eli',major:'Computer Science',jacket:'#345c78',skin:'#b98a68',style:6},
  Woman:{name:'Maya',major:'Industrial Engineering',jacket:'#774667',skin:'#996746',style:14},
};

export function roommateFor(gender){
  return Object.hasOwn(roommates,gender)?roommates[gender]:null;
}

const introductions=[
  ['unpack','Help unpack the boxes'],
  ['major','Ask what they’re studying'],
];

const eveningPlans={
  study:{
    choice:'Join a study group at WALC',place:'WALC',label:'Meet the study group',
    speaker:'Rowan · Writing classmate',
    line:'Everyone keeps saying the Union is packed at noon. Let’s count how many people are in line and write down when we checked. That’s a claim we can actually use.',
    morning:'Rowan sent you the count from lunch. Sounds like you’ve got a starting point for that writing assignment.',
    ending:'Rowan asked if we all want to grab a table at WALC next semester.',
  },
  roommate:{
    choice:'Help your roommate settle in',label:'Help unpack at the dorm',
    line:'You found my desk lamp! I was about to spend the semester doing homework under the ceiling light. I cleared half the desk so we can both study here.',
    morning:'I put the spare charger on your side. Leave me a note if you’re staying at WALC late tonight, okay?',
    ending:'You helped make this room feel like home. Same desk by the window next semester?',
  },
  game:{
    choice:'Catch a game at Mackey Arena',place:'Mackey Arena',label:'Go to the game at Mackey',
    speaker:'Sam · The Paint Crew',
    line:'First time at Mackey? Wait until the whole student section stands up. When the line empties after the game, that crowd is going to look twice as big on State Street.',
    morning:'I heard you made it to Mackey! If you write about the crowd for class, put down what you saw and when it happened.',
    ending:'Sam says they’ll save us a spot in the student section next semester.',
  },
};

export function newFirstWeek(){
  return {intro:null,plan:null,eveningDone:false,followedUp:false,complete:false};
}

export function validFirstWeek(week){
  return !!week && (week.intro===null||introductions.some(([id])=>id===week.intro)) &&
    (week.plan===null||Object.hasOwn(eveningPlans,week.plan)) &&
    ['eveningDone','followedUp','complete'].every(key=>typeof week[key]==='boolean') &&
    (!week.plan||!!week.intro) && (!week.eveningDone||!!week.plan) &&
    (!week.followedUp||week.eveningDone) && (!week.complete||week.followedUp);
}

export function chapterOneBeat(story){
  const week=story.firstWeek;
  if(!week||week.complete)return null;
  const scene=(id,label,place)=>({id,label,place,kind:'scene'});
  if(!week.intro)return scene('meet','Meet your roommate',story.dorm);
  if(!story.grades.length&&story.step===0&&!week.followedUp)return null;
  if(!week.plan)return scene('plan','Choose how to spend your first evening',null);
  if(!week.eveningDone){
    const plan=eveningPlans[week.plan];
    return scene('evening',plan.label,plan.place??story.dorm);
  }
  if(!week.followedUp)return scene('morning','Check in with your roommate',story.dorm);
  if(story.grades.length===chapterOneCourses)return scene('wrap','Finish the semester',story.dorm);
  return null;
}

export function chapterOneScene(story,id){
  const roommate=roommateFor(story.gender);
  const plan=eveningPlans[story.firstWeek.plan];
  switch(id){
    case 'meet':
      return {when:'Move-in day',hour:12,speaker:roommate.name,text:`Hey, ${story.name}! I’m ${roommate.name}. I saved you the desk by the window. Fair warning: I thought I packed light.`,choices:introductions};
    case 'plan':
      return {when:'First evening',hour:18,speaker:'Your evening',text:'You have time for one stop before heading back. Where do you want to go?',
        choices:Object.entries(eveningPlans).map(([key,value])=>[key,value.choice])};
    case 'evening':
      return {when:'First evening',hour:18.5,speaker:plan.speaker??roommate.name,text:plan.line,choices:[['continue','Head back']]};
    case 'morning': {
      const greeting=story.firstWeek.intro==='unpack'?'Thanks again for helping on move-in day. ':'';
      return {when:'The next morning',hour:9,speaker:roommate.name,text:greeting+plan.morning,choices:[['continue','Get ready for class']]};
    }
    case 'wrap':
      return {when:'End of the semester',hour:16,speaker:roommate.name,text:'Two classes down. '+plan.ending,choices:[['continue','Close out Chapter 1']]};
    default:
      return null;
  }
}

export function completeChapterOneBeat(story,id,choice){
  if(chapterOneBeat(story)?.id!==id||!chapterOneScene(story,id)?.choices.some(([key])=>key===choice))return null;
  const week=story.firstWeek;
  switch(id){
    case 'meet':
      week.intro=choice;
      return choice==='major'?`${roommateFor(story.gender).name} is studying ${roommateFor(story.gender).major}. Next stop: your first lecture.`:'You helped unpack a box and made it to the door before your first lecture.';
    case 'plan':
      week.plan=choice;
      return 'Your evening plan is in the journal.';
    case 'evening':
      week.eveningDone=true;
      return 'Your first evening is over. Check in at the dorm the next morning.';
    case 'morning':
      week.followedUp=true;
      return 'First-week check-in complete. Your first assignment is at WALC.';
    case 'wrap':
      week.complete=true;
      return 'Chapter 1 complete. Your semester grades and choices are saved.';
    default:
      return null;
  }
}

export function firstAssignmentNote(story){
  if(story.grades.length||story.step!==1||!story.firstWeek?.followedUp)return '';
  return {
    study:'Study group note: Record a specific observation and credit its source.',
    roommate:'Your roommate left the shared desk clear and the spare charger out.',
    game:'Your Mackey notes include the time, place, and an observation you can check.',
  }[story.firstWeek.plan];
}
