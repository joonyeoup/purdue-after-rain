import { tacoMenu,tacoPlace } from './taco-truck.js';
import { orientationSchedule,validOrientation } from './story-orientation.js';
import { fordStations } from './story-ford-menu.js';
import { storyDormProfile } from './story-dorm-floors.js';

export const housingSource='https://www.housing.purdue.edu/my-housing/options/residence-halls/index.html';
export const dormBoxIds=['books','bedding','supplies'];
export const neighborRoomIds=['312','314'];
export const fordDining='Ford Dining Court';
export const krachLawn='Krach Lawn';
export const canes='Raising Cane’s';
export const thirdStreetParty='Third Street';
export const pickupFootball={
  kind:'pickup',label:'Pickup football catch',place:'West Wood Football Lot',day:2,
  action:'Meet the football crew',note:'Join the West Wood crew after breakfast. Catch a pass and throw it back to finish the meetup.',
};
export const partyAura={tree:10,drink:5};
export const fordMeals=[...fordStations.flatMap(station=>station.items),'Brick-oven pizza','Stir-fry','Salad bar'];
export const nextMorningPlans={bgr:'BGR group breakfast',nap:'Early campus walk'};
export const reasonsForPurdue=['The program','A fresh start','The campus'];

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
  Man:[
    {name:'Eli',major:'Business',jacket:'#345c78',skin:'#b98a68',style:6},
    {name:'Noah',major:'Civil Engineering',jacket:'#bd754a',skin:'#795039',style:3},
  ],
  Woman:[
    {name:'Maya',major:'Nursing',jacket:'#774667',skin:'#996746',style:14},
    {name:'Riley',major:'Psychological Sciences',jacket:'#3d7e71',skin:'#bb825c',style:9},
  ],
};

export function roommatesFor(gender,dorm){
  const profile=storyDormProfile(dorm);
  return profile&&Object.hasOwn(roommates,gender)?roommates[gender].slice(0,profile.roommateCount):[];
}

export function newFirstWeek(){
  return {boxes:[],hallChoice:null,visited:[],roommateIntro:null,fordTip:false,lunch:null,bgr:null,bgrDone:false,nextMorning:null,tacoDinner:null,tacoSpotted:false,partyChoice:null,partyDone:false,partyTree:false,partyDrink:false,pickup:null,
    orientationStep:0,openHouse:null,club:null,breakfastMeal:null,breakfastFriend:null};
}

function validIds(list,allowed){
  return Array.isArray(list)&&list.every(id=>allowed.includes(id))&&new Set(list).size===list.length;
}

export function validFirstWeek(week){
  const intro=week?.roommateIntro;
  return !!week&&validIds(week.boxes,dormBoxIds)&&validIds(week.visited,neighborRoomIds)&&
    [null,'explore','stay'].includes(week.hallChoice)&&
    (week.hallChoice===null||week.boxes.length===dormBoxIds.length)&&
    (!week.visited.length||week.hallChoice==='explore')&&typeof week.fordTip==='boolean'&&
    (intro===null||(
      typeof intro.hometown==='string'&&intro.hometown.length<=48&&
      reasonsForPurdue.includes(intro.reason)&&week.boxes.length===dormBoxIds.length
    ))&&(week.lunch===null||(
      !!intro&&week.hallChoice!==null&&(week.lunch==='accepted'||fordMeals.includes(week.lunch))
    ))&&[null,'bgr','nap'].includes(week.bgr)&&typeof week.bgrDone==='boolean'&&
    (week.bgr===null||fordMeals.includes(week.lunch))&&(!week.bgrDone||week.bgr!==null)&&
    (week.nextMorning===null||(week.bgrDone&&week.nextMorning===nextMorningPlans[week.bgr]))&&
    (week.tacoDinner===null||(week.bgr==='nap'&&week.bgrDone&&tacoMenu.includes(week.tacoDinner)))&&
    typeof week.tacoSpotted==='boolean'&&(!week.tacoSpotted||(week.bgr==='nap'&&week.bgrDone))&&
    [null,'yes','no'].includes(week.partyChoice)&&typeof week.partyDone==='boolean'&&
    typeof week.partyTree==='boolean'&&typeof week.partyDrink==='boolean'&&
    [null,'accepted','played','skipped'].includes(week.pickup)&&
    (!(week.partyTree||week.partyDrink||week.pickup)||week.partyChoice==='yes')&&
    (!['played','skipped'].includes(week.pickup)||(week.partyDone&&week.orientationStep>0))&&
    (week.partyChoice===null?(week.partyDone===false):(week.bgr==='bgr'&&week.bgrDone&&!!week.nextMorning&&
      (week.partyChoice==='yes'||week.partyDone)))&&validOrientation(week);
}

export function roommateIsFollowing(week){
  return !!week&&((!week.bgrDone&&(week.lunch==='accepted'||fordMeals.includes(week.lunch)))||
    (week.nextMorning&&(week.partyChoice!=='yes'||week.partyDone)&&week.orientationStep<(week.bgr==='nap'?2:1)));
}

export function chapterOneBeat(story,classroom){
  const week=story.firstWeek;
  if(!week)return null;
  if(week.lunch==='accepted')return {label:'Get lunch at Ford Dining Court',place:fordDining,kind:'lunch'};
  if(fordMeals.includes(week.lunch)){
    if(week.nextMorning){
      if(week.bgr==='bgr'&&!week.breakfastMeal&&week.orientationStep===0&&!week.partyDone){
        return week.partyChoice==='yes'?
          {label:'Find the party on Third Street',place:thirdStreetParty,kind:'party'}:
          {label:'Talk to Chris about tonight',place:krachLawn,kind:'party-invite'};
      }
      if(week.pickup==='accepted'&&week.partyDone&&week.orientationStep>0)return pickupFootball;
      const event=orientationSchedule(week,classroom)[week.orientationStep];
      return event?{...event,kind:'orientation'}:{label:'Orientation complete',kind:'orientation-done'};
    }
    if(week.bgr==='nap'&&week.bgrDone&&!week.tacoDinner)return week.tacoSpotted?
      {label:'Get dinner at the taco truck',place:tacoPlace.name,kind:'tacos'}:
      {label:'Head to Raising Cane’s',place:canes,kind:'canes'};
    if(week.bgrDone)return {label:'Plan tomorrow',place:story.dorm,kind:'plan'};
    if(week.bgr==='bgr')return {label:'Find Kylie on Krach Lawn',place:krachLawn,kind:'bgr'};
    if(week.bgr==='nap')return {label:'Head back to your dorm for a nap',place:story.dorm,kind:'nap'};
    return {label:'Decide what to do after lunch',place:fordDining,kind:'after-lunch'};
  }
  const label=week.boxes.length<dormBoxIds.length?'Move the boxes':
    week.roommateIntro?'Talk to your roommate about lunch':'Get to know your roommate';
  return {label,place:story.dorm,kind:'move-in'};
}
