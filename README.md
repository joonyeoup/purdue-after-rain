# Purdue After Rain

An unofficial 3D simulation of Purdue University's West Lafayette campus and the State Street corridor to Neon Cactus. Walk through Engineering Mall, swing between buildings, ride a scooter, or catch a campus bus to the Levee. The map includes modeled landmarks and mapped businesses along the corridor.

[Play Purdue After Rain](https://purdue-after-rain.kim3649.workers.dev/)

The expanded campus features Ashwin Sreedhar’s landmark and streetscape updates, including Ross–Ade Stadium, the Dave Rankin Track & Field Complex, Greek and cooperative houses, Sinninger Pond, and redesigned walkways. [Contributor’s fork](https://github.com/ashwinsreedhar28/purdue-after-rain)

## Run locally

Requires Node.js 22 or newer and a browser with WebGL 2. The browser renders the world on the Mac's integrated GPU. Map and elevation data are included in the repository.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/**.

| Desktop | Action |
| --- | --- |
| WASD or arrows | Move |
| Drag to look, or click the scene for mouse look. Esc releases the pointer. | Look |
| Shift | Run |
| Space | Jump on foot or brake on a scooter |
| Hold Q when the reticle lights up | Attach and swing on a web |
| E near a stopped bus | Board or get off |
| F on the Levee-bound bus when prompted | Join the fictional toast |
| R | Mount or dismount your scooter |
| X | Throw a snowball while it is snowing |
| M | Open the searchable campus map |

Select a map destination to preview its walking route. Choose **Start directions** for a route on the minimap and a live bearing, or **Fast travel** to jump to the location. The guide favors mapped pedestrian ways and reroutes if you stray from the route.

On touch screens, use the left stick, push it to the edge to sprint, drag the world to look, and use the on-screen controls. Settings control lighting previews, quality, and jacket colour. The bus loops and student schedules are simulated. Cars and scooter riders follow mapped routes and respond to the simulated signals along their way. The full campus map labels buildings and adds more names as you zoom. Stop signs and traffic lights follow mapped OpenStreetMap control locations. Signal phases are simulated.

Purdue Pete can ambush you while you roam. Listen for the locomotive horn and watch for a red diamond on either map. Hold Shift to sprint clear. Encounters and sound effects can be toggled independently in Settings.


The campus clock completes a day every 36 real minutes. Rain and snow roll through between dry periods. In snow, aim with the camera and press X or tap **Snowball**. Walkers and online players react when hit. The toolbar cycles through day, sunset, night, and the running clock. The Settings time slider sets a local preview. **Resume running clock** restores the running clock, which uses shared time in online play.

## Starship delivery robots

The older six-wheel Starship delivery robots run simulated pickup and drop-off routes along mapped walkways near Shreve, Earhart, Windsor, Meredith, and other residence halls. They pause at pickup points and yield when a player is directly ahead. [Purdue’s Starship launch announcement](https://www.purdue.edu/uns/PurdueToday/archive/2019/09-September/190910PurdueToday.htm)

## Campus squirrels

In **Explore campus** and **Play online**, find 100 squirrels near trees and paths. Press **K** or tap **Meet squirrel** when you get close. Each player has their own squirrel counter for the current session.

## Story Mode (local preview)

Check out the [`story-preview` branch](https://github.com/joonyeoup/purdue-after-rain/tree/story-preview) and run `npm run dev` to play locally. This branch is for GitHub and local testing until the owner explicitly approves a live release. The production build excludes Story Mode.

Choose **Story Mode** to start Chapter 1 of eight semester chapters. Enter your name, choose Man or Woman, and pick a residence hall and one of 17 majors. Earhart and Shreve are available to either character. Cary, McCutcheon, and Tarkington appear for men. Meredith, Meredith South, and Windsor appear for women. The picker uses Purdue’s published West Lafayette hall categories and simplifies actual room assignments. [Purdue residence halls](https://www.housing.purdue.edu/my-housing/options/residence-halls/index.html)

Chapter 1 starts inside your chosen residence. Shreve, Earhart, and McCutcheon have one roommate. Cary, Tarkington, Meredith, Meredith South, and Windsor have two roommates and a third bed. Use **WASD**, the arrow keys, or the touch stick to move. Press **E** or tap the action button to carry each carton to the striped storage mat. After storing all three, choose whether to stay or explore. Either way, you can walk through your doorway when ready and leave for campus through the lobby. Visit rooms 312 and 314 on your move-in floor to complete the first tour. The two rooms in the move-in tour have one resident and one furnished vacancy. Knock to meet the resident or open the vacant room to look inside. The resident has several topics and can add a Ford Dining Court tip to your journal. Occupancy is fictional and alternates sides by floor and section.

After unpacking, talk to your roommate from the move-in prompt, your room, or the journal. Eli studies Business, and Maya studies Nursing. They ask about your major, your character’s hometown, and why you chose Purdue. Accept their invitation to start the first campus mission. Leave the dorm to get walking directions, or use journal fast travel outside. Your roommate keeps pace on foot and takes out their own scooter when you ride. Enter Ford together, walk up to a serving counter, and pick up your lunch as soon as you order. The kitchen uses a local sample of [Purdue’s December 6, 2026 Ford lunch menu](https://api.hfs.purdue.edu/menus/v2/locations/Ford/12-06-2026). Take your lunch and leave through the doors with your roommate. Find Kylie under her unicorn sign on Krach Lawn to reserve breakfast at Ford, or return to your room for a nap and unlock an early campus walk. You first meet your groupmate Chris on Krach Lawn. He greets you as you approach Kylie and introduces you. At Krach Lawn, walk up to a student and use the Talk button or press C to chat. The afternoon choice and next-morning plan save to your Story Mode file.

After confirming the morning plan, open the journal with **L** to see the **Boiler Gold Rush schedule**. After meeting Kylie, Chris invites you to a party on Third Street. Join him for a short visit or call your parents and skip to bedtime. In the morning, have breakfast at Ford and make plans with Imani or Jamie. On the nap branch, you wake at 10 p.m. and head toward Raising Cane’s. You find Marisol’s taco truck outside Harry’s along the way and pick up dinner before planning an early walk to Sinninger Pond and the Bell Tower. The truck opens nightly from 10 p.m. to 2 a.m. in all modes. Both lead to CoRec credentials, the Traditions Tour, a classroom locator for your major, a choice of two open houses, Fountain Fest at the Engineering and Loeb fountains, College Welcome, the B-Involved Fair, a club meetup, and a send-off. Follow the walking directions or fast travel to each location. For Fountain Fest, walk into the shallow water before recording the stop. The game saves your event progress and choices in the same browser. This is a condensed story schedule inspired by [Purdue’s archived BGR outline](https://www.purdue.edu/orientation/bgr/images/WL-Final-Revisions---2025-BGR-Sensory-Guide.pdf#page=1) and [published orientation activities](https://centers.purdue.edu/fusion-studio/bgr-entertainment-challenge/).

Use **Floors** near the lobby door to pick a wing or section and visit a floor. Only the selected floor's preview is rendered. The picker shows the modeled door count and the two story-room numbers for each floor. Rooms ending in 12 and 14 still count toward the move-in tour. Walk past those two doors to explore more enterable rooms along both sides of the wing. Each wing uses estimated room counts based on the available housing capacity and floor ranges, with game-specific door numbers. Three quarters of formerly vacant wing rooms are now occupied, and three quarters of those newly occupied rooms have closed doors. Accessible residents have scripted conversations and follow-up answers. Neighboring room footprints use published standard dimensions where available. The move-in room keeps its original game layout. Cary represents floors 1–4 in [Cary South](https://www.reddit.com/r/Purdue/comments/lny6hq/) and [Cary Southwest](https://purduealumnus.org/cary-risk-table/campus/). Meredith uses documented residential floors 1–3. The other hall sections use their documented floor ranges. The lobby door returns you to campus, and **L** opens your move-in journal.

Progress saves to this browser after each box, hallway decision, and room visit. **Continue Story** returns you to your room with that progress. Saves from the earlier Chapter 1 prototype start the new move-in mission and retain their character details. Saves from the four-semester prototype can still reach their original commencement. The dorm is rendered and simulated locally, with one interior built for the selected hall.

Run `CHECK_STORY=1 npm test` to check the local story flow in Chrome.

## Multiplayer and hosting

Choose **Play online** or turn it on in Settings to join the public 16-player campus lobby. For local testing, open the same local address in two tabs. Connected players share their avatar movements, scooter state and snowball throws. Their browsers simulate campus NPCs, buses, and Purdue Pete separately. Solo play continues if the room is unavailable.

The multiplayer server runs as a Cloudflare Worker with a SQLite-backed Durable Object. It relays positions, appearance choices, and snowball events over a same-origin WebSocket. It assigns an anonymous ID per connection, has no accounts. Spray paint and active fires are stored temporarily so other visitors in the room can see them. To deploy the public game, run from the repository root while signed in to the Cloudflare account:

```sh
npm run build
npx wrangler@4.170.0 deploy
```

The public address is `purdue-after-rain.kim3649.workers.dev`. The original Worker, `rapid-shape-820d`, owns the same multiplayer room and redirects visits to the public address. Routine game updates use `wrangler.jsonc`. To deploy changes to the redirect or room server, use `npx wrangler@4.170.0 deploy --config wrangler.legacy.jsonc`. The assets in `dist/` can still be uploaded to a static host for solo play. The Cloudflare Free plan includes a quota for the multiplayer room. [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)

## Build and check

```sh
npm run build
npm test
CHECK_DIST=1 npm test
```

Tests use local Chrome by default. To use Playwright's Chromium instead, run `npx playwright install chromium`, then `PLAYWRIGHT_BUNDLED=1 npm test`. The build produces a static directory at `dist/` and can be served with `node tools/serve.js dist`.

## Campus scenes

Search the map for the Neil Armstrong Statue, John Purdue Statue, John Purdue Gravesite, or Tommy Johnston Neighborhood Park. The park cookout runs from 10:00 to 21:00 campus time. The fictional VERVE arrest begins at 01:00. Use the time preview in Settings to see either scene. Walk up to the man outside AM:PM at 208 South St. to find the separate fictional arrest encounter. After the sidewalk arrest, choose **Run away** and sprint to escape. Press **I** by the storefront to enter, then use **Checkout** near the counter. Snacks are sold directly. Beer and vapes require an in-game ID choice, and selecting the fake ID results in immediate arrest. During snowfall, three snowball hits make Purdue Pete retreat. The first two briefly stagger him.

- Statue and grave references came from Purdue. [Neil Armstrong Statue](https://www.arboretum.purdue.edu/explorer/features/neil-armstrong-statue/) · [John Purdue statue dedication](https://engineering.purdue.edu/AAE/spotlights/2013/20130416SpotlightJohnPurdueStatue) · [John Purdue Grave](https://archives.lib.purdue.edu/agents/corporate_entities/844)
- Park location and amenities came from the city. Branch addresses came from the McDonald’s directory. [Tommy Johnston Neighborhood Park](https://www.westlafayette.in.gov/Home/Components/FacilityDirectory/FacilityDirectory/32/450?selcat=8) · [West Lafayette McDonald’s locations](https://www.mcdonalds.com/us/en-us/restaurant-directory/indiana/west-lafayette.html)
- Chapter house references came from chapter and alumni photos. [Purdue Delts](https://x.com/Purdue_Delts) · [Kappa Sigma Chi Chapter alumni](https://chikappasigma.org/) · [Purdue Alpha Tau Omega](https://www.purdueato.org/about)

## Visual review

Run `node tools/visual-check.js <label>` to capture the Engineering Fountain, Bell Tower, Memorial Union, and State Street on Medium at 12:00 and 18:45. Append `Low` or `High` to check a different tier. Captures, animation-frame counts, GPU-synchronized rendering times, draw calls, and triangle counts are written to `labs/visual-review/<label>`. Use `node scripts/bake-textures.mjs` to regenerate the original [material tiles](assets/materials/README.md).

## Geography and sources

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived geographic database in `data/world.json.gz` is available under the Open Database License (ODbL). For a refresh, run `python3 tools/fetch-osm.py`, then `python3 tools/bake.py`, or use the included Overpass query and place its response in `data/raw.osm.json`. Save the [full Wabash River relation](https://api.openstreetmap.org/api/0.6/relation/1603405/full) to `data/raw.wabash.xml` before baking the shoreline.
- Terrain comes from the [NASA SRTM elevation tile](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N40/N40W087.hgt.gz), distributed by the public AWS elevation tiles dataset. To refresh, save that file as `data/raw.hgt.gz` and run `python3 tools/terrain.py`. The 5 m render grid interpolates the coarser source imagery.
- The [Purdue campus map](https://www.purdue.edu/campus-map/graphics/campusmap.pdf), [Purdue Housing](https://housing.purdue.edu/images/_hero/shreve-exterior-640x360.jpg), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mackey_Arena_Purdue_University_2016_02.jpg), [Visit Lafayette–West Lafayette](https://www.homeofpurdue.com/blog/stories/post/purdue-basketball-check-list/), [BSA’s WALC project photos](https://www.bsadesign.com/project/active-learning-center/), [Purdue University Residences](https://www.housing.purdue.edu/my-housing/options/residence-halls/index.html), and [KJG Architecture](https://www.kjgarchitecture.com/portfolio-1/300-west-state-street) informed landmark modeling. Reference photos are not in the build.
- Most buildings use mapped footprints and procedural façades. Heights are estimated where measurements are absent. The Target footprint and Neon Cactus exterior include hand-modeled estimates. The map uses decimetre coordinates in a metre-scale local projection. Navigation distances and the map ruler account for its WGS84 scale factors. Actual heights, terrain detail, and unmapped structures can differ. The storefront directory reflects the available map data around State Street, Chauncey Village, and the Levee. Recognizable signs use original artwork informed by business identity and [local storefront references](https://www.homeofpurdue.com/downtown/). Where an exterior hasn't been documented, the storefront is an approximation. Indoor businesses are listed on exterior wayfinding boards by their host entrances. See the property references for [RISE’s gold vertical signage](https://www.riseonchauncey.com/amenities) and [Campus Edge’s upper and entry lettering](https://www.basedinlafayette.com/p/twin-sisters-killed-in-fall-from). Red Wok uses its verified [Pierce Street location](https://ricecafe.us/) with an interpreted storefront. The housing models use [WDG’s VERVE reference](https://www.wdgarch.com/projects/verve-west-lafayette) and [Campus Edge property references](https://www.americancampus.com/student-apartments/in/west-lafayette/campus-edge-on-pierce/).

- CoRec exterior references came from Purdue Recreation & Wellness and the renovation architects. [Purdue facility fact sheet](https://purdue.edu/recwell/visit/facility/fact-sheet.php) · [Moody Nolan project profile](https://moodynolan.com/projects/france-a-cordova-recreational-sports-center/)

The experience uses Three.js and system fonts. Local and solo play require no paid APIs, accounts, or subscriptions.

### Majors and campus chat

Choose your major on the title screen or in Settings. Walk up to a student and press **C** or tap **Talk** to hear about their coursework. The student roster spans 17 tracks and is weighted toward engineering. Construction Management students talk about estimating, reading drawings, and scheduling. [Purdue Polytechnic](https://polytechnic.purdue.edu/academics/construction-management) The dialogue is fictional and draws on public r/Purdue discussions about [first-year group work](https://www.reddit.com/r/Purdue/comments/1jtqj3u), [ECE lab workloads](https://www.reddit.com/r/Purdue/comments/1k7by0s), [mechanical engineering courses](https://www.reddit.com/r/Purdue/comments/1x5bgp6), [aero projects](https://www.reddit.com/r/Purdue/comments/ng3uld), [CS office hours](https://www.reddit.com/r/Purdue/comments/10hi2un), [ECON 251](https://www.reddit.com/r/Purdue/comments/1viid20/econ_251/), [nursing clinicals](https://www.reddit.com/r/Purdue/comments/1uqc7mv) and [flight training delays](https://www.reddit.com/r/Purdue/comments/127yo22).

Choose **Play online**, then open **Chat** or press **T**. Messages show an anonymous room name and the sender's selected major. Chat is rate-limited, supports muting individual players, and lives in the current session. The relay does not save message history.

### Emotes

Open **Emotes** for mouse or touch buttons. On a keyboard, **Z** toggles crouch, **J** throws a punch, and **V** waves. Crouching slows your movement. The room shows other players’ emotes, and punches are cosmetic.

### Academic buildings

Fast-travel destinations include the Wetherill and Brown chemistry laboratories, Chaney-Hale Hall of Science, Forney Hall, Grissom Hall, the Physics Building, Mechanical Engineering, and Brown Family Hall of Electrical Engineering. Their exteriors are drawn from ground-level references and existing mapped footprints. The rest of the academic campus uses building styles with different window sizes, materials and detailing for historic halls, teaching buildings and research blocks. [Wetherill Laboratory](https://www.acs.org/education/whatischemistry/landmarks/purdue-wetherill.html) · [Brown Laboratory](https://www.chem.purdue.edu/about_us/facts-history.html) · [Chaney-Hale](https://www.ennead.com/work/purdue-university-chaney-hale-hall-of-science) · [Forney Hall](https://events.purdue.edu/forney_hall_of_chemical_engineering) · [Grissom Hall](https://engineering.purdue.edu/IE/news/2024/bot-approves-name-edwardson-school)

### Union terraces and St. Thomas Aquinas

Search the campus map for **Purdue Memorial Union Terraces** to fast-travel. The Union terraces follow the university’s renovation photos. Nearby St. Thomas Aquinas has a modeled red-brick bell tower, glazed upper windows, and street entrance. [Purdue Memorial Union renovation](https://stories.purdue.edu/renovations-modernize-pmu-dining-level-while-celebrating-purdues-history/) · [St. Thomas Aquinas](https://www.homeofpurdue.com/listing/st-thomas-aquinas-center/218/)

### Paint and fire bowls

Press **P** or tap **Paint** while aiming at a nearby surface. Draw freehand, choose a color and brush, then select **Spray**. Marks last one in-game day (36 real minutes) and Purdue Pete clears your paint if he catches you. Online marks are visible to the room. Use **Show other players’ paint** in Settings to hide them.

Press **B** or tap **Ignite** at a designated fire bowl. A fire lasts two real minutes and drains health within its radius. Step clear to recover. Running out of health returns you to Engineering Mall.
