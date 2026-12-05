const range=(count)=>Array.from({length:count},(_,index)=>index+1);
const section=(name,count)=>({name,floors:range(count)});

// Bed totals are from Purdue's AY 2022–23 housing inventory, not room totals.
// Floor ranges describe the listed building sections, not their door inventories.
const profiles={
  'Shreve Hall':{
    beds:931,roommateCount:1,sections:[section('East Tower',8),section('West Tower',8)],
    source:'https://www.purdue.edu/treasurer/finance/wp-content/uploads/2023/04/University-Residences-Bathroom-Renovation-Phase-IX-Shreve-Residence-Hall-B-1-20-2-06.pdf#page=3',
  },
  'Earhart Hall':{
    beds:838,roommateCount:1,sections:[section('East Tower',8),section('West Tower',8)],
    source:'https://housing.purdue.edu/move-in/west-lafayette/move-in/directions/earhart.html',
  },
  'McCutcheon Hall':{
    beds:857,roommateCount:1,sections:[section('North Tower',8),section('South Tower',8)],
    source:'https://collections.lib.purdue.edu/oral-history/storage/transcripts/MSO1i200910086_01_ed_jackson.pdf#page=11',
  },
  'Cary Quadrangle':{
    beds:1046,roommateCount:2,sections:[section('Cary South',4),section('Cary Southwest',4)],
    note:'The preview models floors 1–4 in Cary South and Cary Southwest. The other Cary buildings are outside this preview.',
    source:'https://www.reddit.com/r/Purdue/comments/lny6hq/',
  },
  'Tarkington Hall':{
    beds:810,roommateCount:2,sections:[section('East Wing',4),section('West Wing',4)],
    source:'https://www.purdue.edu/operations/emergency-preparedness/tark/',
  },
  'Meredith Hall':{
    beds:557,roommateCount:2,sections:[section('Meredith Hall',3)],
    source:'https://www.purdue.edu/operations/emergency-preparedness/mrdh/',
  },
  'Meredith South':{
    beds:781,roommateCount:2,sections:[section('Section A',8),section('Section B',6),section('Section C',6)],
    note:'The picker shows building levels. Sections B and C also have offices or dining on Floor 1.',
    source:'https://www.purdue.edu/operations/emergency-preparedness/mrds/',
  },
  'Windsor Halls':{
    beds:696,roommateCount:2,sections:[
      section('Duhme Hall',3),section('Shealy Hall',4),section('Wood Hall',3),section('Warren Hall',3),section('Vawter Hall',3),
    ],
    source:'https://www.purdue.edu/operations/emergency-preparedness/shly/',
  },
};

export function storyDormProfile(dorm){
  return Object.hasOwn(profiles,dorm)?profiles[dorm]:null;
}
