// Each opener has a greeting for passersby and two directions the player can take it.
export const partyTopics=[
  {
    greeting:'Hey, what dorm are you in?',
    line:'I met someone from my floor out here before I met anyone in the hallway.',
    replies:[
      ['Tell them your dorm',dorm=>'You’re in '+dorm+'? I’m still learning which building is which. I only know mine by the vending machine.'],
      ['Ask how they met','We had the same key lanyard. Both of us thought the other was the RA.'],
    ],
  },
  {
    greeting:'Did you unpack yet?',
    line:'I found my desk lamp in the box I labeled “snacks.” That’s about how move-in went.',
    replies:[
      ['Compare move-in stories','My roommate and I unpacked the fan first. Everything after that felt optional.'],
      ['Ask what they forgot','A towel. My first campus errand was a very specific trip to Target.'],
    ],
  },
  {
    greeting:'Help us settle a debate.',
    line:'We’re arguing over which door gets you into the right part of WALC. Neither of us has had a class there yet.',
    replies:[
      ['Ask which class they have','Chemistry. I’m going to walk the route once tomorrow so I’m not looking for it five minutes before class.'],
      ['Ask about study spots','The computers upstairs are good when you need a screen. I’d get there early during exams.'],
    ],
  },
  {
    greeting:'Where’s the late-night food?',
    line:'Everybody has a different answer when I ask what’s open after this.',
    replies:[
      ['Ask about State Street','Cane’s is the one I can find without a map. The line tells you where it is.'],
      ['Ask about the taco truck','Watch for the truck by Harry’s later. My roommate smelled it before they saw it.'],
    ],
  },
  {
    greeting:'Did you see the bikes?',
    line:'I counted three bikes in the trees. I keep waiting for somebody to look up and recognize theirs.',
    replies:[
      ['Ask who put them there','No idea. The red one was already there when I got here.'],
      ['Ask about climbing','Avery’s under the red bike. They’ll probably talk you into it if you ask.'],
    ],
  },
  {
    greeting:'You going to Ford tomorrow?',
    line:'Our group picked breakfast as the first meetup. I think the real test of friendship is who shows up on time.',
    replies:[
      ['Ask what they’re ordering','Pancakes if I have time to sit. A bagel if I’ve already hit snooze twice.'],
      ['Tell them about Kylie','The unicorn sign, right? I kept spotting it across the lawn even when I lost my own group.'],
    ],
  },
  {
    greeting:'What are you studying?',
    line:'I’ve asked six people their major and somehow gotten seven different answers.',
    replies:[
      ['Tell them your major',(_dorm,major)=>major+'? Nice. I’m still figuring out which part of my program I want to lean into.'],
      ['Ask what they study','Mechanical engineering. I liked taking things apart as a kid. Putting them back together is the part I’m here to learn.'],
    ],
  },
  {
    greeting:'Do you know when the last bus runs?',
    line:'I got on a bus this afternoon because someone on it waved at me. It was a perfectly friendly mistake.',
    replies:[
      ['Ask where they ended up','Past the stadium. I got a better look at campus than I planned on.'],
      ['Ask if they’re walking home','Yeah. I’m sticking with people from my hall. We all know at least one turn.'],
    ],
  },
  {
    greeting:'Have you heard the Bell Tower yet?',
    line:'I heard the bells while I was on the phone with my dad. He thought I’d walked into a church.',
    replies:[
      ['Ask about the superstition','Someone told me walking underneath means you won’t graduate in four years. I’m taking the long way around until finals.'],
      ['Ask if they’ve been over there','I’ve only seen it from the other side of the lawn. I’m saving the tour for daylight.'],
    ],
  },
  {
    greeting:'Did you get your BGR wristband?',
    line:'I wore my wristband to the shower and then spent five minutes trying to dry it with a paper towel.',
    replies:[
      ['Ask about check-in','CoRec. Once I found the actual desk, it took less time than finding the desk.'],
      ['Ask what they’re looking forward to','The club fair. I want to join something I’ve never tried before.'],
    ],
  },
  {
    greeting:'Can you hear the music over here?',
    line:'Someone moved the speaker three times, and somehow the best spot is still over by the trees.',
    replies:[
      ['Ask who’s picking songs','It’s a shared queue. That explains the sudden jump from house music to somebody’s marching band recording.'],
      ['Ask if they’re dancing','Only with people who also don’t know what they’re doing. That’s a surprisingly big group.'],
    ],
  },
  {
    greeting:'How far did you come for Purdue?',
    line:'I’m from Arizona. I packed for a Midwestern winter and then spent move-in carrying boxes in a T-shirt.',
    replies:[
      ['Ask what they miss','Dry air. Also my dog, but calling home helps with one of those.'],
      ['Ask about their first week','It feels like I’ve been here for days. It’s been long enough to put my keys down somewhere and lose them.'],
    ],
  },
  {
    greeting:'Who’s been to a Purdue game?',
    line:'My roommate brought three gold shirts and is already talking about game day.',
    replies:[
      ['Ask about basketball','Mackey is what I want to see first. I’ve heard you can feel the crowd in the concourse.'],
      ['Ask about football season','I want to go once with somebody who knows when to stand up and what everybody’s yelling.'],
    ],
  },
  {
    greeting:'Seen a good club table yet?',
    line:'I’m trying to pick one club before I sign up for seven mailing lists.',
    replies:[
      ['Ask about student radio','I’m tempted. I’d rather learn to run the board than talk into a mic my first week.'],
      ['Ask about volunteer groups','A cleanup or food drive sounds like a good way to meet people without making a whole introduction.'],
    ],
  },
  {
    greeting:'Are you headed to the CoRec tomorrow?',
    line:'I went into the CoRec looking for the gym and accidentally walked past more gyms.',
    replies:[
      ['Ask what they play','Volleyball when enough friends show up. If it’s just me, I lift and head out.'],
      ['Ask for directions','From here I follow Third Street west. Once you’re there, ask the front desk. I learned that the hard way.'],
    ],
  },
  {
    greeting:'Have you seen the delivery robots?',
    line:'A Starship stopped at a curb, and an entire group stopped with it like they were its crossing guards.',
    replies:[
      ['Ask what happened next','It waited, went around us, and somehow made us all feel like we were in its way.'],
      ['Ask if they’ve ordered from one','Not yet. I keep thinking I’d miss the notification and leave my dinner sitting outside.'],
    ],
  },
  {
    greeting:'What did your roommate bring?',
    line:'My roommate brought a tiny rug. We both keep stepping around it like it’s wet paint.',
    replies:[
      ['Ask what the room needs','Another lamp. The overhead light makes it feel like we’re taking a test.'],
      ['Ask how they split the room','We flipped a coin for the window. It landed under the bed, which felt about right.'],
    ],
  },
  {
    greeting:'Have you explored past campus yet?',
    line:'I walked down State Street for groceries and ended up browsing menus for twenty minutes.',
    replies:[
      ['Ask about Chauncey','I’m starting with something I can carry back to the dorm. I haven’t earned an extra trip down that hill yet.'],
      ['Ask about campus food','I tried Ford today. I went back for a second helping before my roommate got through the first line.'],
    ],
  },
  {
    greeting:'Any advice for morning classes?',
    line:'I signed up for an early class because I thought I’d be a different person in college.',
    replies:[
      ['Suggest walking the route tonight','Honestly, that’s useful. I’ve been measuring everything in map minutes instead of uphill minutes.'],
      ['Ask what class it is','Calc. I’ll set one alarm to wake up and another for when I need to be out the door.'],
    ],
  },
  {
    greeting:'Anybody else calling home tonight?',
    line:'My little brother asked if I already have homework. I told him meeting this many people should count.',
    replies:[
      ['Ask what they told their family','That I ate dinner and that my roommate seems nice. Those were the two questions they actually wanted answered.'],
      ['Ask whether they’re heading back','In a bit. I want to catch my mom before she falls asleep.'],
    ],
  },
  {
    greeting:'Want to guess what that building is?',
    line:'I thought I knew my way around until somebody gave me directions using three building acronyms in one sentence.',
    replies:[
      ['Ask which one confused them','PMU. I heard “the Union” all day and didn’t realize the letters meant the same place.'],
      ['Share a landmark that helps','That’s easier. I can remember which way the Bell Tower is, as long as I can still see it.'],
    ],
  },
  {
    greeting:'You ever been here in the rain?',
    line:'I packed an umbrella in my suitcase. It’s in the one drawer I haven’t bothered to organize.',
    replies:[
      ['Ask where they’d wait out a storm','WALC if I’m nearby. I can spend an hour there without feeling like I’ve lost an hour.'],
      ['Ask how they get back','I walk through whichever buildings are open and hope my shoes dry before morning.'],
    ],
  },
  {
    greeting:'Anybody want a quieter spot?',
    line:'I like this party. I also wouldn’t mind hearing the end of somebody’s sentence.',
    replies:[
      ['Ask where it’s quieter','Near either end of the block. You can still see the string lights without standing under the speaker.'],
      ['Ask who they came with','A friend from move-in. We split up to talk to people and keep circling back here.'],
    ],
  },
  {
    greeting:'How many names do you remember?',
    line:'I’m pretty sure I’ve introduced myself to the same person twice. They were kind enough to start over.',
    replies:[
      ['Ask how they remember names','I try to remember one thing somebody told me. “Jun who wants to join radio” works better than just “Jun.”'],
      ['Ask who they met tonight','Someone from my hall who is also looking for a study group. That’s probably the best thing I got out of coming.'],
    ],
  },
];

export const footballInvites=[
  'Some of us are playing football at West Wood after breakfast tomorrow. Want to join?',
  'We’re playing football at the West Wood lot tomorrow. It’s casual and there’s room for one more.',
  'If you’re free after breakfast, we’ll be playing football at West Wood. Come find us.',
];
