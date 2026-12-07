// Condensed for play. Purdue's 2025 outline and 2026 event listings inform the
// activities, while the day assignments and dialogue belong to the story.
export const orientationSources=[
  ['Purdue’s BGR event outline','https://www.purdue.edu/orientation/bgr/images/WL-Final-Revisions---2025-BGR-Sensory-Guide.pdf#page=1'],
  ['Campus traditions and event locations','https://centers.purdue.edu/fusion-studio/bgr-entertainment-challenge/'],
  ['2026 Memorial Union events','https://www.purdue.edu/operations/pmu/calendar/month/2026-08/'],
  ['2026 AAARCC events','https://purdue.edu/aaarcc/events/index.php'],
];
export const bgrLeader={name:'Kylie',jacket:'#ceaf4c',skin:'#c88d72',style:14};
export const bgrGroupmate={name:'Chris',jacket:'#368c76',skin:'#9c6851',style:11};

export const breakfastStations=[
  {name:'Hot Breakfast',items:['Scrambled eggs and potatoes','Pancakes and maple syrup'],color:'#ab6249'},
  {name:'Fruit and Yogurt',items:['Yogurt with berries','Fresh fruit bowl'],color:'#87669b'},
  {name:'Bakery',items:['Bagel and cream cheese','Oatmeal with brown sugar'],color:'#b27d56'},
];
const breakfastFoods=breakfastStations.flatMap(station=>station.items);
export const breakfastFriends=['Imani','Jamie'];
export const openHouses={
  union:{label:'Memorial Union Open House',place:'Purdue Memorial Union Terraces',speaker:'Morgan',
    line:'I’m with the Student Union Board. Downstairs there’s bowling and Boiler Game Mine. We also put on campus events throughout the semester.',
    action:'Pick up a Union events calendar'},
  cultural:{label:'AAARCC Open House',place:'Asian American and Asian Resource and Cultural Center',speaker:'Alex',
    line:'Welcome to the center! There are snacks and games today. People also drop by during the semester to meet up, do crafts, or study.',
    action:'Join a tabletop game'},
};
export const clubActivities={
  recreation:{label:'Recreation club',place:'CoRec',action:'Meet the recreation club',
    line:'Our first meetup is beginner-friendly. Pick what you want to try when you get here, and we’ll introduce you to the group.'},
  events:{label:'Student events crew',place:'Purdue Memorial Union Terraces',action:'Meet the student events crew',
    line:'Come help at the first event. We’ll show you how we set the room up and introduce you to the people on your shift.'},
  volunteering:{label:'Campus volunteer group',place:'Memorial Mall',action:'Meet the volunteer group',
    line:'We’re collecting supplies for our first service project. You can help pack the kits or help a new volunteer find the next meetup.'},
};

const morning={
  bgr:[
    {id:'breakfast',day:2,label:'BGR group breakfast',place:'Ford Dining Court',
      note:'Take your roommate to Ford, choose breakfast, and sit with Kylie’s group.',action:'Enter Ford for group breakfast'},
  ],
  nap:[
    {id:'early-walk',day:2,label:'Early campus walk',place:'Sinninger Pond',
      note:'Walk with your roommate to the pond by the Bell Tower before meeting the orientation group.',action:'Stop by the pond'},
    {id:'early-tower',day:2,label:'Walk to the Bell Tower',place:'Purdue Bell Tower',
      note:'Finish the quiet walk by the Bell Tower with your roommate.',action:'Finish the early walk'},
  ],
};
const program=[
  {id:'credentials',day:2,label:'Pick up your BGR credentials',place:'CoRec',
    note:'Visit the CoRec check-in desk for your name tag and team wristband.',action:'Check in at CoRec'},
  {id:'team',day:2,label:'Check in with Kylie',place:'Krach Lawn',leader:true,
    note:'Look for the unicorn beacon and ask Kylie where the group is headed next.',action:'Check in with Kylie'},
  {id:'traditions-tower',day:3,label:'Traditions Tour · Bell Tower',place:'Purdue Bell Tower',
    note:'Follow your team to the Bell Tower and ask Kylie about the campus tradition.',action:'Meet the tour at the Bell Tower'},
  {id:'traditions-mall',day:3,label:'Traditions Tour · Memorial Mall',place:'Memorial Mall',
    note:'Walk to Memorial Mall for the second stop on the tour.',action:'Finish the Traditions Tour'},
  {id:'classroom',day:3,label:'Find your first classroom',
    note:'Visit the building for your first major course and save it in your journal.',action:'Locate your classroom'},
  {id:'choose-open-house',day:3,label:'Choose an open house',
    note:'Pick an orientation open house to visit this afternoon.',action:'Choose an open house'},
  {id:'open-house',day:3},
  {id:'fountain',day:4,label:'Fountain Fest · Engineering Fountain',place:'Engineering Fountain',
    note:'Step into the shallow water on foot to record your first splash.',action:'Make a splash at Engineering Fountain',wet:true},
  {id:'loeb',day:4,label:'Fountain Fest · Loeb Fountain',place:'Loeb Fountain',
    note:'Finish the Fountain Fest route by stepping into Loeb Fountain at Founders Park.',action:'Finish the Fountain Run',wet:true},
  {id:'college',day:5,label:'College Welcome',
    note:'Meet a student from your academic program at the building you found on the classroom walk.',action:'Attend your College Welcome'},
  {id:'fair',day:5,label:'B-Involved Fair',place:'Memorial Mall',
    note:'Talk to the club tables and choose one follow-up meetup.',action:'Visit the club tables'},
  {id:'club',day:5},
  {id:'sendoff',day:5,label:'Boiler Gold Rush send-off',place:'Krach Lawn',leader:true,
    note:'Find Kylie by the unicorn beacon at Krach Lawn to wrap up orientation.',action:'Go to the BGR send-off'},
];

export function orientationSchedule(week,classroom){
  const choice=openHouses[week.openHouse],club=clubActivities[week.club];
  return [...morning[week.bgr],...program].map(event=>{
    if(event.id==='college'||event.id==='classroom')return {...event,place:classroom};
    if(event.id==='open-house')return {...event,label:choice?.label??'Visit an open house',place:choice?.place,
      action:'Visit the open house',note:'Meet a student host and try one activity.'};
    if(event.id==='club')return {...event,label:club?.action??'Follow up with a club',place:club?.place,
      action:club?.action,note:'Visit the group you picked at the B-Involved Fair.'};
    return event;
  });
}

export function validOrientation(week){
  if(!Number.isInteger(week.orientationStep)||week.orientationStep<0)return false;
  if(!week.nextMorning)return week.orientationStep===0&&week.openHouse===null&&week.club===null&&week.breakfastMeal===null&&week.breakfastFriend===null;
  if(!Object.hasOwn(morning,week.bgr))return false;
  const events=[...morning[week.bgr],...program];
  const passed=id=>week.orientationStep>events.findIndex(event=>event.id===id);
  return week.orientationStep<=events.length&&
    (passed('choose-open-house')?Object.hasOwn(openHouses,week.openHouse):week.openHouse===null)&&
    (passed('fair')?Object.hasOwn(clubActivities,week.club):week.club===null)&&
    (week.bgr==='bgr'?(week.breakfastMeal===null?!passed('breakfast'):breakfastFoods.includes(week.breakfastMeal)):week.breakfastMeal===null)&&
    (week.bgr==='bgr'&&passed('breakfast')?breakfastFriends.includes(week.breakfastFriend):week.breakfastFriend===null);
}
