import { storyDormProfile } from './story-dorm-floors.js';

export const housingSource='https://www.housing.purdue.edu/my-housing/options/residence-halls/index.html';
export const dormBoxIds=['books','bedding','supplies'];
export const neighborRoomIds=['312','314'];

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
    {name:'Eli',major:'Computer Science',jacket:'#345c78',skin:'#b98a68',style:6},
    {name:'Noah',major:'Civil Engineering',jacket:'#bd754a',skin:'#795039',style:3},
  ],
  Woman:[
    {name:'Maya',major:'Industrial Engineering',jacket:'#774667',skin:'#996746',style:14},
    {name:'Riley',major:'Psychological Sciences',jacket:'#3d7e71',skin:'#bb825c',style:9},
  ],
};

export function roommatesFor(gender,dorm){
  const profile=storyDormProfile(dorm);
  return profile&&Object.hasOwn(roommates,gender)?roommates[gender].slice(0,profile.roommateCount):[];
}

export function newFirstWeek(){
  return {boxes:[],hallChoice:null,visited:[]};
}

function validIds(list,allowed){
  return Array.isArray(list)&&list.every(id=>allowed.includes(id))&&new Set(list).size===list.length;
}

export function validFirstWeek(week){
  return !!week&&validIds(week.boxes,dormBoxIds)&&validIds(week.visited,neighborRoomIds)&&
    [null,'explore','stay'].includes(week.hallChoice)&&
    (week.hallChoice===null||week.boxes.length===dormBoxIds.length)&&
    (!week.visited.length||week.hallChoice==='explore');
}

export function chapterOneBeat(story){
  const week=story.firstWeek;
  if(!week)return null;
  const label=week.boxes.length<dormBoxIds.length?'Move the boxes':
    week.visited.length===neighborRoomIds.length?'Move-in preview complete':
      week.hallChoice==='explore'?'Check out the neighbors’ rooms':
        week.hallChoice==='stay'?'Explore the hall when ready':'Decide whether to explore the hall';
  return {label,place:story.dorm,kind:'move-in'};
}
