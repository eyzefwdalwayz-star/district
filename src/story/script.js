// The story, word for word: who is in it, the chapters, and every step with what you have to do, where, and when it is done.
import { HIDEOUTS } from '../city/hideouts.js';
import { PLACES } from '../city/places.js';

const PI = Math.PI, place = n => { const p = PLACES.find(q => q[3] === n); return p && { x: p[4], z: p[5] }; }, den = id => { const h = HIDEOUTS.find(q => q.id === id); return { x: h.door[0], z: h.door[1] }; }, jobs = (g, ...k) => k.reduce((n, i) => n + (g.work.jobs[i] ?? 0), 0), has = (g, id) => g.shops.bag.list.some(s => s.id === id) || Object.values(g.hands).some(h => h.held?.what_ === id);
/** the people in it, and where they stand when you come to see them. hi: what they say when you come by later */
export const CAST = {
  dee: { name: 'Dee Marlow', x: -63.2, z: 66.4, yaw: PI, hi: ['There you are. You eating?', 'Quiet night. I like them quiet.', 'Call me if you want to know what I hear.'] },
  fitch: { name: 'Fitch', x: 33.6, z: 262.4, yaw: PI / 2, hi: ['Keep your hands off the paint.', 'You need money, I need cars. Call me.', 'Never seen you before. That’s a compliment.'] },
  theo: { name: 'Theo Marlow', x: -64.8, z: 66, yaw: PI, hi: ['Tram 9 still runs, you know. In here.', 'I owe you a house, kid.', 'Best view in the city, a park bench.'] },
};
export const CHAPTERS = ['The Last Tram', 'Wheels', 'A Door That Locks', 'What Theo Left', 'Cold Hands'];
export const PRIZE = 3000;
/** goal: the line you always see. hint: how, in a few words. at: where. done: is it. call: who rings first, and says what. meet: who to talk to. pay: what you get */
export const STEPS = [
  { id: 'floor', ch: 0, goal: 'Sweep the floor at Second Shift', hint: 'Left stick: walk. Click it: run', at: () => place('Second Shift'), done: g => jobs(g, 'sweep') > 0,
    call: ['dee', 'You made it. It’s Dee, your uncle’s friend from the tram depot. Sorry it’s like this.', 'Theo drove Tram 9 for thirty years. Three months ago he took the last one out, and never came home.', 'The police closed it in a week. I haven’t. Help me find him.', 'First you need money. Mira at Second Shift pays cash for a clean floor. It’s on your map.'] },
  { id: 'eat', ch: 0, goal: 'Get something to eat at Nora’s Diner', hint: 'Order at the counter, then pay', at: () => place('Nora’s Diner'), done: (g, s) => g.wallet.log.some(e => e[0] === 'Nora’s Diner' && e[1] < 0 && e[2] > s.since) },
  { id: 'dee', ch: 0, goal: 'Meet Dee in Orchard Park', at: 'dee', meet: [['dee', 'You have his eyes. Same worried look, too.'], ['dee', 'He owed nobody a cent. Then some people came and said he did.'], ['dee', 'They took his house. A week later he was gone.'], ['dee', 'A man named Fitch saw him that last night. He won’t talk to me.'], ['dee', 'He’ll talk to somebody useful. Here, take this. And get some work done first.']], pay: [40, 'From Dee'] },
  { id: 'haul', ch: 1, goal: 'Do one delivery', hint: 'Phone, Shift app: pick any delivery', at: () => null, done: g => jobs(g, 'bag', 'truck') > 0 },
  { id: 'fitch', ch: 1, goal: 'Find Fitch in Mercer Garage', hint: 'It’s far. Take a car, the bus or a cab', at: 'fitch', meet: [['fitch', 'Garage is full. Goodbye.'], ['fitch', 'Marlow? You’re Theo’s kin? ... Huh.'], ['fitch', 'Maybe I saw something. Maybe I forget, when I’m short a truck.'], ['fitch', 'Bring me a pickup. Any pickup. I don’t ask where it slept.']],
    call: ['dee', 'Heard you did a run. Good. Now go and see Fitch.', 'He sits in Mercer Garage, way down south. He buys cars that nobody is selling. Be polite, and don’t touch anything.'] },
  { id: 'truck', ch: 1, goal: 'Bring Fitch a pickup', hint: 'Any parked pickup. Lose the police first', at: (g, s) => s.carAt('pickup'), done: (g, s) => s.brought('pickup'), pay: [180, 'Fitch'], after: ['fitch', 'Now that’s a truck. All right. Theo got on a boat. The old tug, on the river. He walked on. I never saw him walk off.'] },
  { id: 'home', ch: 2, goal: 'Buy a room in The Wendell', hint: '$500. Take the elevator, touch a door', at: () => place('The Wendell'), done: g => g.range.lot.street.tower?.owned.size > 0,
    call: ['dee', 'A boat? That’s The Marguerite. She belongs to people you don’t walk in on.', 'Before you go near them, get a door that locks. And something to come home to.', 'The Wendell on Vine Street has rooms. Five hundred dollars, no questions. Work for it, or sell what you find.'] },
  { id: 'boat', ch: 3, goal: 'Find Theo’s notebook on The Marguerite', hint: 'They guard it. Go armed, or go quietly', at: () => den('boat'), den: 'boat', item: 'notebook', pay: [250, 'From Dee'],
    call: ['dee', 'You have a place of your own. Theo would like that.', 'Now the boat. She lies on the river, south of the bridge. A crew called the Black Tide sleeps on her.', 'Theo wrote everything down. A little blue notebook. If he was there, it still is.'] },
  { id: 'yard', ch: 3, goal: 'Find the Tram 9 logbook in The Breaker’s Yard', hint: 'Low walls, few friends. Look around first', at: () => den('yard'), den: 'yard', item: 'logbook', pay: [350, 'From Dee'],
    call: ['dee', 'It’s his. Oh, Theo ... Names, times, plates. He was watching them.', 'The last line says: they cut up Number 9 at the Breaker’s Yard. They scrapped his tram to hide something.', 'A driver never leaves his logbook. Find it. It’s big and red.'] },
  { id: 'print', ch: 3, goal: 'Find the forged deed at Dunn Bros. Printing', hint: 'The door is in the alley behind the shops', at: () => den('print'), den: 'print', item: 'deed', pay: [450, 'From Dee'],
    call: ['dee', 'The last night is torn out. But he wrote on the cover: Dunn Brothers, green ink.', 'That print shop closed years ago. So who is paying the light bill?', 'I think that’s where they made the papers for his house. Get me one, and we can prove it.'] },
  { id: 'cold', ch: 4, goal: 'Take the ledger from Basin Cold Storage', hint: 'Cameras, guards, a coded door. Bring everything', at: () => den('cold'), den: 'cold', item: 'ledger',
    call: ['dee', 'V. That’s Voss. She runs the Cold Hands out of the old cold store on Foundry Avenue.', 'She takes houses. Dozens of them. And she writes it all down in one black ledger.', 'With that book she is finished, and nobody has to hide any more. Nobody. You understand me?', 'Go in heavy or go in quiet, but come out again. Please.'] },
  { id: 'end', ch: 4, goal: 'Bring the ledger to Orchard Park', at: 'dee', with: ['theo'], meet: [['dee', 'You really have it. Every name. Every house.'], ['dee', 'I’m sorry I couldn’t tell you. If they had caught you, and you knew ...'], ['theo', 'Hello, kid.'], ['theo', 'I got off that boat in the dark and I’ve been in Dee’s attic ever since.'], ['theo', 'Three months of her cooking. You saved my life twice.'], ['dee', 'I heard that.'], ['theo', 'This was for the house. But the house is ours again. So it’s yours.']], pay: [PRIZE, 'From Theo'],
    call: ['dee', 'You have it? You have it! Don’t go to the police with that, half of them are in it.', 'Come to the park. The bench, same as before. There’s somebody who wants to thank you.'] },
];
export { has };
