import { supportedDorms } from './story-chapter-one.js';

// Each conversation has a move-in problem, a question the player can ask, and a reply.
const conversations=[
  ['The missing cart','I returned the move-in cart and forgot which pile my lamp was on.','Did you find the lamp?','The desk clerk had it. They stuck a label on it that just said “light.”'],
  ['Rain route','My first campus walk ended with wet socks. I’ve been drawing a dry route back through the academic buildings.','What’s your best shortcut?','I’ve got the Union down. The part by the Bell Tower still needs work.'],
  ['Borrowed socket','My whole side of the room is running off one wall socket until I can find where my other outlet is.','What needs power first?','The fan. I can finish unpacking by daylight.'],
  ['Dining court review','I told my roommate I could rank every dining court during the first week. Then I saw the lines.','Who’s winning so far?','Whichever line moves fast enough to get me fed before my next thing.'],
  ['Sound check','I brought a guitar, but the only song I know all the way through is the one my roommate already hates.','Where will you practice?','I found a music room downstairs. I owe my roommate that much.'],
  ['Rainy welcome','Someone left a welcome note under my door. It was so wet I can only read the word “bring.”','What do you think they meant?','I’m bringing an umbrella. At least that helps if I’m wrong.'],
  ['Desk assembly','One of my drawers only shuts if I open the other one first. It’s already my most complicated engineering project.','Can you fix it?','Maybe. I’m labeling the screws before I touch anything else.'],
  ['The wrong stop','I got on a campus bus to see where it went. I had to text my roommate a photo of the stop to get back.','Was the detour worth it?','I found a grocery store and a much better seat than the one by the wheel well.'],
  ['Open gym','I came here to meet people at open gym, but I left my shoes in the car that’s already back home.','What are you going to play?','Basketball, as soon as I can find a pair that won’t slide across the floor.'],
  ['Two versions of home','My roommate and I both brought pictures for the same patch of wall. We’re making a map out of them.','Where does the map start?','With our two hometowns. Campus goes in the middle once we have a good photo.'],
  ['Plant rescue','The little plant on my desk survived the drive. It might be the only thing in this room that likes the window.','What kind is it?','A pothos. My sister said if I kill it I have to tell her in person.'],
  ['The lift line','I walked past the elevator line carrying exactly one pillow. I still got stuck halfway upstairs with somebody’s mini-fridge.','Did you get it upstairs?','We made it. Now we know two more people on the floor.'],
  ['Practice alarm','I’m setting an alarm for my first early class and a backup alarm to make sure I actually leave.','How far is the walk?','I’m timing it tomorrow. The map can’t tell me how slow I am before breakfast.'],
  ['Stickers and schedules','I bought a planner, then added so many stickers that I ran out of space to write my schedule.','What goes on the first week?','Find my classroom, remember laundry, and leave a whole evening open.'],
  ['Laundry experiment','I’m doing one small load now before the laundry room gets crowded. I just hope I remember which washer I picked.','Will you go back in time?','I took a photo of the number. That’s my system until I learn everyone’s routine.'],
  ['Cardboard architecture','I was going to throw away all this cardboard, but my roommate wants to build a divider for our desks.','How will you hold it up?','Binder clips and an honest assessment of how much tape we have.'],
  ['Finding the fountain','My family wants a photo at the Engineering Fountain. I’ve sent them three pictures of other fountains so far.','How will you find it?','I’m meeting someone from my major. We can be lost together.'],
  ['The campus paper','I signed up to take photos during welcome week. I have fifteen pictures of the same campus squirrel.','What will you shoot next?','The dorm after everybody moves in. The hallway feels different every hour.'],
  ['Cooking without a kitchen','I brought a cutting board and forgot the knife. Right now it’s a very nice tray for crackers.','What were you going to cook?','Something other than instant noodles. I’m open to suggestions with exactly one pan.'],
  ['Room for a team','My first study group agreed to meet at WALC. We forgot to choose a floor.','How will you find them?','I’ll send a picture of the stairs, then all of us can point at different staircases.'],
  ['Borrowed charger','I labeled every packing box except the one with my chargers. My laptop is at twelve percent.','Do you have a backup?','The person across the hall has the same laptop. I offered to help them carry a box.'],
  ['The spare blanket','My family packed a spare blanket in every bag. There’s a small mountain of fleece in here.','What will you do with them?','I’m keeping one by the desk and putting the rest in a box for friends who get cold.'],
  ['Club fair notebook','My plan was to join two clubs. So far I’ve written down nine to look up after the fair.','What’s at the top?','The one that meets on the night I don’t have anything scheduled yet.'],
  ['Window seat','I asked for the desk by the window, then discovered it’s exactly where everyone puts their stuff when they walk in.','Are you swapping desks?','I’m adding a little shelf by the door. We can both have a place to drop our keys.'],
  ['Bike adjustment','I brought my bike and learned very quickly that the seat was set for my taller cousin.','You getting it fixed?','I found a wrench I can borrow. My first ride around campus taught me more than the map.'],
  ['Care package','My first package arrived before I did. It’s mostly snacks I’m trying to trade for a roll of tape.','What snacks are you trading?','Pretzels and dried mango. I’m keeping the cookies for the first bad day.'],
  ['A quiet corner','I tried studying at my desk and heard the hall door slam about a dozen times. I’m scouting quieter spots.','Have you found one?','There’s a library seat I like. I’m trying to figure out when it actually stays free.'],
  ['First impression','I’ve introduced myself so many times that I’m starting to say the wrong major by accident.','How do you remember people?','I remember what they carried in. Someone had a sewing machine, and I absolutely remember them.'],
  ['The club poster','A poster fell off the board while I was reading it. I brought it back so I can return it later.','What was it for?','A volunteer build this weekend. I might go. It seems like a good way to learn people’s names.'],
  ['Tentative plans','I promised myself I’d try one thing I never did at home. I put a sticky note on my mirror so I don’t forget.','What’s your first idea?','A climbing session. I’m more nervous about walking in alone than I am about the wall.'],
];

const names=['Avery','Sam','Morgan','Jamie','Quinn','Drew','Robin','Cameron','Reese','Jules','Rowan','Ari',
  'Kai','Emerson','Noel','Rory','Toby','Skyler','Dylan','Micah','Aubrey','Dakota','Frankie','Taylor',
  'Marley','Sidney','Sage','Finley','Kendall','Parker'];
const backgrounds=[
  'Move-in took longer than I expected, so I’m trying to do one thing at a time.',
  'I’m the first one in my family to move into a dorm. They’ve already asked for photos twice.',
  'My roommate gets here tomorrow. I’m trying to take up exactly half the space until then.',
  'I got here early and volunteered to point people toward the elevators.',
  'I keep almost calling my roommate by my sibling’s name.',
  'I’m learning campus one building at a time. This morning I was still mixing up the libraries.',
  'It’s my first night away from home in a while, so getting settled feels good.',
  'I still have a family group chat waiting for a picture that doesn’t include a cardboard box.',
  'My high school was small enough that everybody knew everyone. I’m trying to say hi to people here.',
  'I came in from out of state and I’m still getting used to the names people use for everything.',
];

const plans=[
  'checking out the campus rec center', 'walking to the Union', 'finding a good place to study',
  'trying a different dining court', 'going to the next club fair', 'looking for a place to print my schedule',
  'visiting the library', 'taking a longer walk around campus',
];
const reasons=[
  'I’m taking my roommate if they’re done unpacking.',
  'It’ll be nice to get out of the room for a bit.',
  'Someone on the floor said they might come with me.',
  'I promised myself I’d try to find it without taking a bus.',
];

export function roomNeighbor(index,floor,section,dorm){
  const wingFloor=(supportedDorms.indexOf(dorm)*5+section)*8+floor-1;
  const [title,line,question,reply]=conversations[(index+wingFloor*7)%conversations.length];
  const name=names[(index*7+wingFloor*11)%names.length];
  const background=backgrounds[wingFloor%backgrounds.length];
  const plan=Math.floor(wingFloor/backgrounds.length);
  const next=' Later I’m '+plans[plan%plans.length]+'. '+reasons[Math.floor(plan/plans.length)];
  return {name,title,line:line+' '+background,question,reply:reply+next};
}
