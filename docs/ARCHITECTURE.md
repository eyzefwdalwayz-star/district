# How it is built

Plain ES modules and three.js, no build step. `src/main.js` makes everything and runs the frame.

| Folder | Holds |
| --- | --- |
| `src/core` | settings, time, springs, physics (Rapier), loading models |
| `src/xr` | controllers, hands, the body behind the headset, grip frames, how hurt you are (`health.js`) |
| `src/weapons` | what every weapon is (`defs.js`), how they work (`weapon.js`), ammo, attachments, things to throw (`throwables.js`: grenade, smoke, petrol bottle, lighter, and the table that refills), the shared material |
| `src/range` | what every place shares and the weapon wall (`range.js`), the lot behind the street (`lot.js`), and a test hall that only automated tests open (`hall.js`, `?room=hall`) |
| `src/city` | the street, its shops and what is in them |
| `src/shop` | things for sale, shelves, checkout, shopkeepers |
| `src/fx` | smoke, sparks and light (`fx.js`), flames and burning people (`fire.js`), explosions and smoke clouds (`blast.js`) |
| `src/audio`, `src/ui` | sound, the menu (`panel.js`), the displays in the corners of your sight (`hud.js`) |
| `tools` | model scripts (Blender), grip fitting, sound baking, tests |

## A frame
1. Read both controllers. Move and turn.
2. Hands decide what to pick up or let go.
3. Physics moves loose things.
4. Weapons follow the hands, then magazines, shells and attachments, which depend on them.
5. Effects, then the visible hands go where the held thing says, then the menu and the picture.

## Holding things
The body you see (`src/xr/avatar.js`) stands under the head, and its arms reach whatever the hands are doing. The hand carries its own piece of wrist, so the join with the arm lies where nothing bends. After changing `tools/source/body.*`, run `tools/bake-body.mjs` first and `tools/bake-hands.py` second.

Grips are fitted offline and stored in `assets/grips.json`: for each model and grip, where the hand goes and how each finger bends. A weapon's main grip points exactly where the controller points. With a second hand on it, the line between the hands aims and the main hand decides the roll. The visible hand is always placed from the weapon, so it can't float off it.

`node tools/check-grips.mjs` fails if a finger passes through what it holds.

## Speed
One material for all weapons, fixed pools for effects and cases, one shadow light near the player. The scope draws the room again only while an eye is behind it.

## People
`src/people`, one job per file:

| File | Job |
| --- | --- |
| `people.js` | Everybody: who is near enough for detail, who has a barrel pointed at them, which bullet met whom, steps and thumps |
| `person.js` | One person: what they do, the pose, a hit, a fall, getting up, the face |
| `nerve.js` | Fear: hands up, running for cover, crouching, calming down |
| `nav.js` | Where one can walk, routes, places to run to |
| `flow.js` | Momentum between movements: every joint keeps its speed and eases into the new wish, so no animation cuts into another |
| `gait.js` | Feet. Walking is single steps, running is a rhythm; a planted foot never slides |
| `ragdoll.js` | The physical body: joints with limits, muscles that fade, limbs that push each other away |
| `figure.js` | The model: skeleton, three levels of detail, marks |
| `touch.js` | The player's hands on a body: keeps the visible hand on the skin, tells a blow from a push, holding on and letting go |
| `blow.js` | What a blow, a push or a pull does, by weight: jolt, daze, lost breath, balance. Head hits add up and wear off slowly; a knock-out takes several solid ones, never a single punch |
| `clash.js` | Bat, crowbar and knife against bodies and the room: small steps, stops at the skin, blows, cuts, a blade that stays in |
| `fight.js` | People who fight back: when they start, fists, knife or gun, cover, reloading, missing, giving up, dropping or losing the weapon |
| `grapple.js` | What a hold turns into: held from behind, choked out, swung round, a weapon twisted loose, thrown into walls and the car |
| `fist.js` | Folds the fingers of every person into a fist or round a grip |
| `voice.js` | Cries and body sounds |
| `impact.js` | Blood: stains that soak and run, exit wounds, spatter on what is behind, drips, a pool under somebody down. The Blood setting (Off, Light, Realistic) scales it |

States: `up` (standing, moving, hurt) to `kneel` to `down` (physics), after a leg wound `sit` (both hands on the knee), then `rise` and back to `up`, or `gone`. Poses are worked out every frame, not played back: springs for the jolt, hands sent to where they are needed, and the last pose blended into the next, so nothing snaps. `Person.hit` turns bone, direction and power into jolt, lost balance, pain and a choice of reaction, never the same one twice running.

Hands: `Figure.near` gives the closest point of the moving skin. The visible hand follows the real one in small steps, each one resolved outside the body, with friction, so it stays where it lands. A blow counts once per swing, by the speed of the hand against the body. Blows never kill. A held body gets a spring force at the point the hand holds, capped, so a heavy person is slow to move and nobody is flung.

Models: `tools/bake-people.mjs` makes `assets/people` in three steps. `tools/people-cast.mjs` says who everybody is: which head, top, arms and legs, what colours, what they wear. `tools/people-wear.mjs` sews coats, aprons, vests, hats, hair and glasses to the size of the body under them. `tools/bake-people-shirts.py` prints the shirts. `tools/people-build.mjs` holds everybody's build (shoulders, waist, arms, legs) and is the place to change a body shape. Voices: `tools/bake-voices.py`, one file per person, cut up by `assets/sounds/list.json`; their license is in `assets/sounds/LICENSE.md`.

To look closely without a headset: `tools/test/people-rig.mjs` steps the hall by exact frames and takes pictures.

Two surfaces closer than about 4 mm flicker from across the street: keep layers a centimetre apart, never on the same plane, and run `node tools/test/overlap.mjs` after building something. `clearly()` in `main.js` moves the near limit of the picture out when nothing is close to your eyes, which triples the depth precision.

`src/city/aged.js` dresses the blank sides and backs of houses last of all (drains, windows, bricked up openings, meters, stains) wherever nothing else is on the wall; call `side(S, {...})` for a wall that is not made by `house()`. `src/city/settle.js` runs once before the meshes are made and lifts faces that lie on top of each other. `node tools/test/holes.mjs` walks the streets and lists walls you can see the back of: lines with VOID are openings into nothing. A `house` with `ground: true` has no wall on the ground floor, so give it a `shop`. Doors and shop glass hang in `street.hang`, which is never switched off with the rooms.

## Releasing

Run `npm run stamp` before pushing. It raises the version shown on the start page and puts it on every file address, so a browser never mixes an old file with a new one.

`node tools/test/flow.mjs [seed]` plays every change of movement and fails if any joint jumps. `node tools/test/touch.mjs [fists|push|hold] [seed]` checks the hands.

## Cars, the pickup and the motorcycle
`src/vehicle/handling.js` is the driving itself (gas, brake, steering, slide, four springs), with no graphics in it. `fixtures.js` has the steering wheel and the doors, which are held like any other item. `seat.js` puts you in the seat and back on your feet. `dash.js` draws the two screens. `spec.js` has the numbers of each vehicle. `vehicle.js` is what they all share: bullets, tyres, walls, people in the way, sounds, and a light model for when it is far away. `car.js` adds doors, glass and seats. `moto.js` is the bike: bars you hold, leaning, falling over and picking it up; the horizon stays level for the rider. `bed.js` is the back of the pickup: who is asked to come along, where they climb in, and what keeps you on it. `src/range/lot.js` is the lot: ground height, walls the car can hit, cones, ramp, the gateway, and what the wall hides from view.

`garage.js` keeps every car: which one is nearest (`game.car` is that one), what a bullet or a blast meets, cars running into each other or into you. `entry.js` gets you in and out with one button and shows the sign at the door. `driver.js` is somebody else at the wheel: ten times a second it drives eleven possible turns a second ahead in its head and takes the best. `src/people/aboard.js` is a person in a seat: how they sit, hold the wheel, shoot out of the window, slump, climb out, or get pulled out.

Order in a frame: the car moves first and carries you along, then the hands are read, then everything they hold. `tools/bake-car.mjs` builds the car model, `tools/blender/wheel.py` and `pull.py` the wheel and the door pulls, `ride.py`, `pickup.py`, `moto.py` and `bar.py` the pickup and the motorcycle (made lighter by `tools/lighten.mjs`), `tools/bake-car-sounds.py` the sounds.

## The street
`src/city/` is the first block. `kit.js` collects walls, boxes and pipes and melts them into one mesh per material and stretch of street; `paint.js` draws every texture and all signs on canvases; `grime.js` makes rooms look used: stains, cracks, peeling paint, scuffs, filler and worn floors, laid over whatever `room()` builds (`old: 0..1.6` sets how much, `old: 0` turns it off); `facade.js` has windows, cornices, shop fronts and fire escapes; `street.js` puts the street together and knows what is solid, how high the ground is and which panes can break; `rooms.js` furnishes the grocery and the diner, `home.js` the flat with the pieces in `furnish.js` (cushions, lamps, books, curtains, soft shadows); `door.js` and `train.js` move. Rooms are drawn only when they can be seen, and people across the street use a much lighter shape.

Streets are filled by three modules. `vehicle/curbside.js` keeps the parked cars: each is a slot drawn as a light shape in one go with all others of its kind (`assets/models/parked.bin`, made by `tools/bake-parked.mjs`); within ten metres a real `Car` from a small pool takes its place, and goes back when you are gone. Online a slot is number 300 and up. `people/strollers.js` moves nine people along the pavements near you, in and out where you are not looking. `city/strewn.js` places bins, bags and litter, the same for everybody, and draws only what is near.

`src/shop/deals.js`: Big Moe and Vince, who buy stolen goods (`st` on a bag slot, `stolen` on a thing in the world); their rooms are in `src/city/buyers.js`, tested by `tools/test/deals.mjs`.

`src/people/contacts.js`: the people you can ring for work (Dee, Fitch, Big Moe, Vince). Their order shows through `contacts.goal` (HUD, phone, map star) and is saved in `district.contacts`. There is no story: everybody in the city lives in the same world, at the same moment.

`src/net/turf.js`: the crews in the hidden places, shared. Whoever is in a place first runs its crew and sends their positions and moods ten times a second to the others who are there; the others show the same people (`person.far`) and report their hits. When the runner leaves, the lowest number among those present takes over. `turf.as(p, fn)` lets a crew member think about another player as if that player were you. Loot (`took`) is told to everybody in the room.

`src/core/rank.js`: points and rank (`rank.add(n, what)`), what a rank opens (`NEED` in `src/shop/prices.js`, asked with `rank.lock(id)`), and peace (`rank.peace`). Rank and peace travel with a player's state; the one who is hit decides, so peace holds even against an older or changed copy of the game.

`src/net/watch.js`: the police that are after somebody else. Each wanted player runs their own police (`src/law`) and tells players within 170 m where the cars and officers are, ten times a second (`v`). The others show them with a second set of four officers and two cars, made the first time it is needed. Hits go back to the runner (`vh`) and make the one who hit wanted as well; bullets the officers fire are sent on (`vf`) and can hurt anybody.

`orchard.js` is the third, west and south: Orchard Avenue, Vine Street and Orchard Park. `homes.js` builds houses, fences, trees and what stands in a garden, `park.js` the park, `church.js` a church that is a closed building on purpose: it has no inside, and none may be added. `Put` in `homes.js` lets one house face any way. The parts are hidden when buildings are in between (`update`). `src/vehicle/roads.js` knows the roads as lines that meet (`way`, `along`, `far`) and the two lanes of the big round; `src/vehicle/traffic.js` is the people who drive there, each a `Driver` with a car, who come and go where you are not looking and stay away while the police need the room.

`hideouts.js` builds the hidden places; the cold store has a file of its own, `coldstore.js`, and what guards it (cameras, screen, bell, sliding door with a keypad) is `src/shop/secure.js`, which borrows the camera from `guard.js`. While you are inside with the doors shut (`sealed`) the city is not drawn, and what lies in the cold room is only made once its door opens. Traffic: a commuter near a crew’s `curb` may get an `errand`, stop there and drive on. Each is a kit of its own, drawn only from where it can be seen; `FREE` says where you may walk on top of what the streets allow (`widen`), `DECKS` how high the ground is there. What there is to find in them, and the tram tokens, is in `src/shop/finds.js`, kept under `district.finds`. Test: `tools/test/finds.mjs`.

`gangs.js` says who holds each of them: colours, wall mark, posts, what they shout, how well guarded it is (1 to 3), and dresses the place with benches, cabinets and crates. Every spot where something can lie is a line in `loot` with a pool. `src/shop/raid.js` runs it: `stock(id, turn)` works out from the real time what lies there and how many are in, so it is the same for everybody and changes every 90 minutes; people and things are only made when you come near (`near`) and put away when you leave. A crew goes through quiet, warning, last warning and fight (`d.s` 0 to 3). What you took and who went down is kept in `district.raids`. Crew members carry `p.den`: they never call the police and passers-by’s rules (`witness.js`) do not apply to them. Their looks are baked like everybody’s but fetched one by one through `Look.load`. `src/shop/fence.js` is the pawn broker’s buying screen; prices drift a little every day. To add a place: build it in `hideouts.js`, give it an entry and a dressing in `gangs.js`, then run `node tools/test/raid.mjs <id>`.

`basin.js` is the second district, east of x = 62: the avenue, the river, the court and the houses, with `gas.js` (gas station), `bodyshop.js` and `hall.js` (the truck plant) for the buildings you can enter. `turn.js` lets everything that builds a house along Lake Street build it along the avenue. Its parts are shown and hidden by where you stand (`Basin.update`). What happens there: `src/shop/workshop.js` repairs and paints cars, `src/shop/crates.js` has the crates that break, `src/range/hoop.js` the ball and the ring.

What is solid is one list for people on foot (`solidAreas`), one for cars (`rects`) and one for bullets (physics). `Street.solid()` fills all three.

`src/people/witness.js` is what people do about something they saw happen to somebody else. Whatever happens calls `people.witness.report(kind, who, at)`; everybody who had a clear view reacts in their own way (steps in, backs off, runs, freezes, shouts), remembers it for a while, and later somebody goes to help whoever is on the ground.

People belong to a zone (hall, lot, city). Only the zones near you are awake. The hall and the street each have their own walking grid (`people.navAt`).

Budget, both eyes together: under 580 thousand triangles and 280 draws anywhere; `street.mjs cost` measures it.

## Shops and the bag

`src/shop/goods.js` lists everything that can be bought (name, form, price, what it does, how its label is drawn); `shapes.js` has the forms, each once for the shelf and once for the hand. All labels share one texture. A shop puts racks into `street.racks`; `shelves.js` fills them, untidily, and draws each form of a shop as one instanced mesh. A thing on a shelf is only an entry there; it becomes a real `Good` when a hand closes on it (`Hand.find` asks `shops.offer`).

`shops.js` runs the counters. A thing remembers which shop it still belongs to (`of`), in the hand, on the counter or in the bag, and the bill is the sum of those. Leaving with some of it clears the mark, adds it to what you owe and calls `game.law?.report('theft', ...)`. `keeper.js` is the person behind the counter. `src/core/bag.js` is what you carry, saved in the browser; `src/ui/bag-tab.js` is its page in the menu. `src/ui/touch.js` is any screen or card a finger can press.

Robbing: `src/city/backs.js` builds the back rooms and leaves the places of the alarm, screen, safe and cameras in `street.secure[shop]`. `src/shop/guard.js` is the alarm, cameras, tape and closing of one shop, `holdup.js` the cashier at gunpoint and the register drawer, `safe.js` the keypad (every back room must have a safe and at least two `hide` places for its code; `Guard.hide` picks the computer or one of them), `money.js` bank notes as things you hold. Crimes go to `game.law?.report(...)`, which nothing listens to yet. `Door` in `src/city/door.js` can be locked, pried, rammed and broken, which rings the alarm; opened with a pick (`src/city/pick.js`, the pin game) it is `quiet` and the alarm sleeps. Picks are ordinary goods in the bag (`pick` in `goods.js`), sold on the pawn broker's counter.

Bank job: `src/shop/heist.js`. The crew, the open vault, taken bags and bags on the tarp are shared with the `j` message; the split is paid on each headset.

To add a product: one line in `goods.js`, and its id in a rack in `src/city/rooms.js`. A new form also needs a grip (`tools/grips.config.mjs`, `npm run grips`).

## Police

`src/law/law.js` keeps the level (`heat`), whether they see you (`chase`) or look for you (`search`, a circle of `r` metres round `last`), the phone call, and what you stole since it began. Everything that is a crime calls `game.law.did(kind, who, at)`; the table at the top of the file says what each is worth. Only an officer who sees it, a finished phone call, an alarm or a camera tape (after 45 s) makes it count.

`officer.js` is the officer as a person: an order, walking up, cuffs; it extends the fighting in `src/people/fight.js`. `patrol.js` is a police car with its two people; it extends the driver in `src/vehicle/driver.js` and only exists for the physics while it is on duty. The four officers of the cars are `people.force`, shown only while `p.duty`. With officers about, fewer people are drawn in full detail.

`node tools/test/law.mjs [arrest|call|hide|shoot|chase|lot|east|shop|cost]` plays each of these; the clock of the page runs as fast as the computer can.

## Phone, events and daily life

`src/ui/phone.js` is the phone: an item that lives in a holder on the belt and always goes back there. Each app is a file of its own in `src/ui/apps` and draws on a `Screen` (`src/ui/touch.js`): `home`, `map`, `messages`, `calls`, `money`, with what they share in `kit.js`. An app exports `ink` (the colour of the clock and signal over it) and is listed in `APPS` in `phone.js`. Every app has its own colours, layout and buttons on purpose, and every button does something; do not make them match. The bright street map is `hud.plan()` with other colours. `message(from, text, { acts })` sends you a message with buttons, `mark(x, z, place)` sets the marker the map and the display show. `src/city/places.js` is the one list of places with the spot where a cab lets you out; closed buildings do not belong in it.

`src/city/events.js` starts what happens in the street, one thing at a time and only near you, and runs the deliveries. Somebody who has a part in it carries `task_`, so nothing else gives them something to do. `src/people/day.js` is what people do on their own (shop, chat, call). `src/people/carry.js` puts a thing into a person's hand and lets it fall when they do. A hand that holds goods or the phone never counts as a punch.

Money: `Wallet` in `src/core/player.js` holds cash and bank, the list and the totals per day. To charge somebody use `wallet.can(n)` and `wallet.pay(n, what)`, never `cash` directly; `seize` is for fines, `add` for cash that comes in. `src/ui/apps/money.js` only draws it and calls those.

Clothes: `src/shop/clothes.js` lists them, each with `w`: where it goes (`top`, `legs`, `feet`), its colours, pattern, sleeve and print. `src/core/outfit.js` keeps what you have on and swaps a piece for the one you wear. `src/xr/clothes-shader.js` colours the body by zones, so a new piece needs no new model: a line in the list and a cell in the picture of `src/shop/goods.js` is enough.

The Wendell: `src/city/tower.js` is the building, the elevator, the doors and buying; `src/city/flat.js` furnishes one apartment in four styles, in coordinates of its own (u from the end of the building, v from the windows), and the four homes of a floor are that apartment mirrored. Only the floor you are on is drawn: `set(level)` moves the corridor, the doors, the homes and what stops your feet to its height. Collision for bullets and things stands on every floor. `src/shop/locker.js` is the safe: `keep(item)` is asked by `Item.drop`, `record` and `build` turn things into plain data and back, kept in the browser under `district.safe`.

Cooking: `src/shop/food.js` shapes every kind of food and colours it by how done each side is. `src/shop/cook.js` is a kitchen: surfaces that may be hot, tools (turner, pan, basket, plate), trays to take from, food resting on a surface, a tool or other food, and stacks that close into a burger. `src/shop/grill.js` is the diner’s kitchen with tickets and pay, `src/shop/stove.js` the one at home, which moves to the apartment you are in. Tools hold themselves level within a comfortable range of the wrist (`steady`).

Work: `src/core/work.js` is one level for every job. A job asks `work.pay(base)` for the wage at your level and calls `work.done(kind, points)` when it is finished. `src/shop/sweep.js` is the first one: the dirt, the broom and the notice on the wall. `src/shop/haul.js` is the truck route: stops, the painted spots, what counts as delivered, pay. Its boxes are in `src/shop/parcel.js` (shape, picture, how one or two hands hold them, dents). The truck's bed knows how many boxes lie in it (`bed.load`) and takes no riders meanwhile. `src/ui/apps/jobs.js` lists every job; add a new one to `list()`. Only one of the truck route and a bag delivery runs at a time.

`src/city/hollis.js` builds Hollis Street, Canal Street and the inside of the boxing club, with its own sign atlas; it only exists in town, and `lot.js` keeps its ramp, cones and painted track for the test hall. `src/shop/gym.js` runs the club: each bag is a pendulum that takes its push from the knuckle points in `people/touch.js`, and finished rounds raise `stamina.fit`. Checked by `tools/test/hollis.mjs` (`round`, `roads`).

Playing together: `src/net/link.js` finds a room and carries small messages; it knows nothing of the game (`?net=local` joins two tabs of one browser instead). `src/net/online.js` decides what is sent and checks what comes in: about fifteen times a second your head, hands, what you hold and the car you drive, and once each shot, hit, throw and explosion. Whoever is hit decides what it does to them, and there is no host: any player can leave. `src/net/other.js` is another player's body: a `Person` with `net` set, so bullets, fists and blades find it like anybody else, but nothing thinks for it. Code that picks a person to do something with must skip `p.net`, and nothing may move another player's body. `src/net/voice.js` is a straight line between two headsets for voices and faster movement; without it the room carries the movement. A car has the same number for everybody (`online.number`); the one another player drives has `car.net`. Raise `VERSION` in `link.js` when messages change so that old and new builds do not meet. `online.drift` joins the city by itself and retries quietly; tests set `window.testing` so that they never do.

`src/net/give.js` is everything that goes from one player to another. A thing leaves the giver, waits in `out` until the other headset answers `got`, and comes back on `back`, on a time-out or when they leave; a parcel that arrives twice is answered twice and taken once. Things on the ground belong to whoever dropped them: the others see a copy and ask for it. A trade carries a number on each side, and a yes only counts for the two numbers it was given for. `Seat.side` 1 is the seat beside the driver: `seated` means in the car, `steers` means at the wheel. `tools/test/online.mjs give|trade|greet|ride` plays all of it with two players, `tools/test/remote.mjs` measures how smoothly another player moves over a bad line.

Loading and speed: `npm run stamp` numbers a release and packs it into `pack/` (`tools/pack.mjs`): one script and a few files that hold every model, person and sound, named after what is in them. `src/core/fresh.js` fetches them, tries each again when the line drops, and keeps them in the browser's cache, so a new release only downloads what changed. The sources are used on their own with `?src` and in the tests. `src/core/pace.js` keeps the frame light: only what can be seen is put in place before drawing (`settle`), boxes on the ground are found by place (`Near`), and `Pace` watches the real frame rate and takes a little away when a headset cannot keep up. `tools/test/load.mjs good|bad|again` plays a first visit, one with dropped downloads and a second one.

Homes: `src/city/nest.js` keeps what makes an apartment yours (`district.home` in the browser's storage): furniture (`src/city/pieces.js`), things left lying about, lights, lock, wardrobe. Everything is stored in the apartment's own measures, so it fits into the next one that is bought; what has no room goes into storage. The living room that comes with an apartment is a part of its own (`live0..3` in tower.js) and can be taken out. Other players get the furniture, the lock and the lights as one message (`['n', 'homes', …]`), never what is in the safe. `tools/bake-pieces.mjs` draws the pictures for the panel; `tools/test/nest.mjs` and `online.mjs home` check all of it.

What opens at home: `src/city/fronts.js` describes doors and drawers, `src/city/fittings.js` moves them. All fronts of a home are a few meshes; only the corners of a moving front are written again. A drawer has its own colliders and carries what lies in it; `nest.js` saves things as they would lie with everything shut (`Fittings.shut`), and things behind a shut front have `it.shut` (not drawn, not in reach). Pieces of furniture name their fronts (`fronts`) and, where they are hollow, their solid parts (`cols`) in `pieces.js`. Test: `tools/test/fronts.mjs`.

Your body: `src/xr/avatar.js` hangs the body from a point on the neck, so nodding moves the eyes and not the body. `src/ui/fit.js` measures height, arm length and holster places into the settings (`eye`, `lift`, `arm`, `hip*`, `back*`); `lift` raises the headset's floor for playing in a chair. `tools/test/fit.mjs` checks it, `fit.mjs look` takes pictures looking down.

Cash machines: `src/shop/atm.js`, at the places in `ATMS` (`src/city/places.js`). One instanced body, one instanced lit part, and a single live screen that moves to the machine you stand at. `wallet.out()` and `wallet.back()` keep the books: moving your own money is neither earned nor spent. Asking a player for money is `give.want()`; the answer is an ordinary phone message with two buttons. Test: `node tools/test/atm.mjs`, `node tools/test/online.mjs ask`.

The phone between players: `src/net/chat.js` (message `'p'`: `dm`, `gm`, `ring`, `take`, `end`, `post`, `pic`, `like`, `com`). Everything that comes in is cleaned, cut and slowed down there. Photos travel as a jpeg of at most 42 KB in pieces. `src/net/voice.js` puts whoever you are on a call with at your ear. `src/ui/typing.js` is the keyboard in front of you, `src/ui/lens.js` the camera (a 320 x 240 picture, six times a second, only while the camera is open), `src/ui/apps/{line,stoop,camera}.js` the pages.

Cars with an owner: `src/vehicle/stock.js` has the models, prices, colors and spots, `src/vehicle/fleet.js` keeps the show cars (in the world only while you are near the lot), your own (`localStorage` `district.cars`: model, color, place, lock, trunk) and those of other players. A show car has `sale`, one of yours has `mine`, somebody else's has `of`; `fleet.why(car)` says why you can't get in, and `entry.js`, the doors and the motorcycle grips ask it. `game.garage.own` is the car the garage, the tow truck and the map mean. `src/vehicle/trunk.js` is the lid and what lies under it; things are saved the way `locker.js` does. `src/shop/dealer.js` draws the counter screen and the garage machine, `src/ui/apps/keys.js` the phone app. Online, everybody tells the others about the car they used last (`['o', [model, color, x, z, yaw, shared]]`); it has the number 1000 + the player's. `src/city/south.js`, `motors.js` and `deck.js` build Mercer Street; its shop fittings live in `street.inner2`, so Lake Street can sleep while you are there. Test: `node tools/test/cars.mjs`, `node tools/test/online.mjs own`.

Guns for sale and guns of your own: `src/city/arms.js` builds the store around the weapon wall of `range.js` (`ARMS` in `street.js`; you begin at `START`). `src/shop/prices.js` has the prices and where things hang. `src/shop/armory.js` marks what belongs to the store (`it.of === 'arms'`, empty), hands it over on paying (`own`), refills gaps, writes down what you own (`district.arms`, in the format of `locker.record`) and brings dropped things back to your body. Whatever checks for an armed player ignores guns that are not paid for. What hangs on you goes to other players as the last entry of the movement state; `other.js` draws it in `sling()`. Test: `tools/test/arms.mjs buy|steal`.

## Light, night and weather

- `src/core/clock.js`: the hour and the weather, worked out from the real time, so every player gets the same without a message. `fixed` pins them in tests.
- `src/city/nightfall.js`: one addition to the standard material. Lamps and shop fronts are painted once into a picture of the city from above (`LAMPS`, filled by `kit.js`, and `FRONTS`), and every surface looks itself up in it, so eighty lamps cost as much as one. Must be loaded before any material is made.
- `src/city/sky.js`: how strong the light is outside and in, the sky, fog, wet ground, rain, headlights, thunder. Rain stops at the first roof: a small picture of heights round the player is drawn again after every eight metres walked.
- What is indoors (`M.in`) keeps its own light at any hour.
- Test: `node tools/test/sky.mjs`.

Hair: `tools/bake-people.mjs` (with `HAIR=<dir>`) and `tools/bake-hair.py` mark which points of each head are hair (`assets/people/hair.bin`); `src/people/hair.js` takes the old hair off a look and puts one of 16 styles on, as a new look with its own shapes. `src/shop/barber.js` is the chair, the screen and the mirror (a picture of the room taken when you sit down, with you drawn over it about twenty times a second); `src/xr/perch.js` is sitting on anything that is not a car. The cut travels with your name in the `hi` message as `c` and is checked with `good()`. Test: `tools/test/salon.mjs`.

Laundry: `src/city/wash.js` is the building and hands the places of the machines, the table, the cart and the sign to `src/shop/wash.js` (`street.washing`), which has the doors, drums, the four `Load` items and the job. A load is dirty, wet, dry or folded. While a machine runs, the load in it is `busy` and cannot be taken. Test: `tools/test/wash.mjs`.

Car wash: `src/city/carwash.js` is the building (`street.suds`), `src/shop/suds.js` the hose, the water, the paid bay and the job. The dirt is `src/vehicle/dirt.js`: a small one-channel map wrapped round a car, read by the car paint in `src/weapons/material.js`. How dirty your own cars are is kept in `district.dirt`. Test: `tools/test/suds.mjs`.

Bus: `src/vehicle/busline.js` is the road, the stops and the timetable, worked out from the real time so every player sees the same bus. `src/city/bus.js` builds the bus and the shelters, `src/vehicle/bus.js` runs the two of them: waiting for what is in the way and catching up, doors, fares, seats (a `Perch` for you, `Aboard` for everybody else) and the signs. Riders are sent as car 900 and up. Test: `tools/test/bus.mjs`, `online.mjs bus`.

Weights: `src/shop/weights.js`, made by the gym (`src/shop/gym.js`). Strength is kept in `district.weights` and multiplies a punch in `src/people/touch.js`. Both ball courts are built by `src/city/court.js`; the clock is in `src/range/hoop.js`. Test: `tools/test/iron.mjs`.

Depot Street: `src/city/depot.js` (ground, houses, freight yard, what you may walk and drive on), `src/city/public.js` (the station and the hospital; `WAKE` says where `src/xr/health.js` puts you). Both are built with the kits and signs of `src/city/south.js`, which also decides what is drawn from where.

Eastbank: `src/city/east.js` (bridge, streets, blocks, green; `inEast`, `eastAt` and `eastHold` answer for the ground there, before South and Downtown) and `src/city/market.js` (the market, `inside: 'market'`). From there the west of town, the tower and Founders Square are not drawn.

Downtown: `src/city/downtown.js` (ground, bridge, towers, blocks, square, what you may walk on; its groups are shown by where you stand, and `feet` stands in for the streets from far away) and `src/city/gems.js` (the jeweller, `inside: 'gems'`). `near` in `src/vehicle/roads.js` gives the closest piece of road; the police use it everywhere outside the first blocks.
- `src/city/country.js`: everything west of x -96 (ground, crops, farm, woods, pond; `hidden()` tells the police who is in the corn). `src/city/general.js`: the store on County Road

## What is drawn

`src/core/cull.js` decides it. `Kit.meshes()` sorts the faces of every city mesh by cell (12 m, a lower and an upper half) and keeps the runs in `userData.runs`. When the game starts, `gather()` joins everything that stands outdoors and never moves into one mesh for each material. Rays over a grid of roof heights (`block()`, fed by `street.solid`) find how high something must stand in each cell to be seen, a quarter of them each frame while you move; every frame the cells are held against the view of both eyes. A mesh then draws only its visible runs in one order (`WEBGL_multi_draw`). Cars and people behind buildings are left out the same way. Interiors, doors and moving parts still follow the rules of their own district. `node tools/test/cull.mjs` draws the same moment with and without all this and compares the pictures.

Inside a cell the faces are sorted once more by the width of the thing they belong to (`STEP`). A step is left out when it would be thinner than about half a dot on the screen (`DOT`; `cull.fine` stretches or shrinks that reach, a slow headset shrinks it by itself through `load.lod`). `Kit.wide()` tells a face that it is part of something wider, so round things are never taken apart. People have three levels of their own (`Figure.detail`), cars on the curb three (`parked.bin`), cars in traffic the real one, the `far` shape and `Vehicle.tiny()`.

## What is loaded

`src/core/stream.js`. The large shapes of the whole city stay on the graphics chip. The small parts of the streets (steps 3 to 5 of `cull.js`) are cut into squares of 36 m and share one buffer; a square is fetched before you reach the distance at which its step can be seen, counting where you will be in 1.6 seconds, so nothing can pop up. The meshes of every room are fetched at 80 m or as soon as the room is shown, and leave again. `REACH` holds all distances. What is not loaded waits as gzip (about 8 MB for everything), is unpacked by the browser beside the game and sent on in bites of 220 kB a frame. Only shapes are streamed: walls you can bump into, people, cars, doors and everything shared between players exist everywhere, always.

## How things come and go

`src/core/sight.js` holds the table `SIGHT`: how far each kind of thing is drawn and how long it takes to come and go; the setting "View distance" stretches or shrinks all of it. `through()` says whether you stand in front of a shop window, near enough to see in. `fading(material)` gives the same material with a pattern of fine dots that fills up from nothing (nothing is see-through, so there is nothing to sort and no ghost images); `Fades` uses it for rooms, `Vehicle.seen` for a car and its lighter shapes, `dotted()` for the cars at the curb, each with its own share. When a shape changes, the lighter one always comes or goes on top of the other. `node tools/test/pop.mjs x0,z0,x1,z1` goes along a line and reports everything of the city that appears or disappears at once.

## No long frames

Work that used to happen the first time something came near is done beforehand: the light shapes of people are baked into `assets/people/far.bin` (`node tools/bake-far-people.mjs`, again after every `bake-people.mjs`; without it they are worked out while loading), the surface a hand can feel is made while loading, the shaders of the dotted materials are made ready one at a time, and people who come later (`Look.later`) load one after the other.
