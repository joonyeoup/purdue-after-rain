const range=(count)=>Array.from({length:count},(_,index)=>index+1);
const section=(name,count)=>({name,floors:range(count)});

// Bed totals are from Purdue's AY 2022–23 housing inventory, not room totals.
// Floor ranges describe the listed building sections, not their door inventories.
const profiles={
  'Shreve Hall':{
    beds:931,roomSize:[3.51,4.88],roommateCount:1,sections:[section('East Tower',8),section('West Tower',8)],
    source:'https://www.purdue.edu/treasurer/finance/wp-content/uploads/2023/04/University-Residences-Bathroom-Renovation-Phase-IX-Shreve-Residence-Hall-B-1-20-2-06.pdf#page=3',
  },
  'Earhart Hall':{
    beds:838,roomSize:[3.52,4.98],roommateCount:1,sections:[section('East Tower',8),section('West Tower',8)],
    source:'https://housing.purdue.edu/move-in/west-lafayette/move-in/directions/earhart.html',
  },
  'McCutcheon Hall':{
    beds:857,roomSize:[3.51,4.93],roommateCount:1,sections:[section('North Tower',8),section('South Tower',8)],
    source:'https://collections.lib.purdue.edu/oral-history/storage/transcripts/MSO1i200910086_01_ed_jackson.pdf#page=11',
  },
  'Cary Quadrangle':{
    beds:1046,roomSize:[3.5,4.9],wingDoorEstimate:24,roommateCount:2,sections:[section('Cary South',4),section('Cary Southwest',4)],
    note:'The preview models floors 1–4 in Cary South and Cary Southwest. The other Cary buildings are outside this preview.',
    source:'https://www.reddit.com/r/Purdue/comments/lny6hq/',
  },
  'Tarkington Hall':{
    beds:810,roomSize:[3.53,4.93],roommateCount:2,sections:[section('East Wing',4),section('West Wing',4)],
    source:'https://www.purdue.edu/operations/emergency-preparedness/tark/',
  },
  'Meredith Hall':{
    beds:557,roomSize:[2.95,4.9],roommateCount:2,sections:[section('Wing A',3),section('Wing B',3),section('Wing C',3),section('Wing D',3)],
    source:'https://www.purdue.edu/operations/emergency-preparedness/mrdh/',
  },
  'Meredith South':{
    beds:781,roomSize:[3.45,4.98],roommateCount:2,sections:[section('Section A',8),section('Section B',6),section('Section C',6)],
    note:'The picker shows building levels. Sections B and C also have offices or dining on Floor 1.',
    source:'https://www.purdue.edu/operations/emergency-preparedness/mrds/',
  },
  'Windsor Halls':{
    beds:696,roomSize:[4.27,4.88],roommateCount:2,sections:[
      section('Duhme Hall',3),section('Shealy Hall',4),section('Wood Hall',3),section('Warren Hall',3),section('Vawter Hall',3),
    ],
    source:'https://www.purdue.edu/operations/emergency-preparedness/shly/',
  },
};

export function storyDormProfile(dorm){
  return Object.hasOwn(profiles,dorm)?profiles[dorm]:null;
}


// Double rooms are Purdue's most common room type. Treat bed capacity as a
// scale estimate across the modeled wing-floors, never as an actual door count.
// Cary covers only part of the complex, so its preview uses a separate estimate.
export function estimatedDormDoors(profile){
  const wingFloors=profile.sections.reduce((total,section)=>total+section.floors.length,0);
  return profile.wingDoorEstimate??Math.round(profile.beds/(2*wingFloors));
}
