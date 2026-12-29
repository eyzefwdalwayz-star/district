// Somebody who works in a shop: looks up when you come in, says what it costs, hands it over, and does not like being robbed.
import * as THREE from 'three';

const V = new THREE.Vector3(), any = l => l[Math.random() * l.length | 0], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** each has their own way of saying things */
export const MANNERS = {
  store: { hello: ['Hey. Come on in.', 'Morning. Bread’s fresh.', 'Welcome. Mind the wet floor.'], again: ['Back already?', 'Good to see you again.'], idle: ['Cold out there, huh?', 'Pop’s in the back, by the milk.', 'Two for three on the bread today.', 'The train shakes my cans off the shelf.'], thanks: ['Thank you. Stay warm.', 'Thanks. See you around.', 'You have a good one.'], poor: ['You’re a little short.'], saw: ['I saw that. Put it on the counter.', 'That goes on the counter, not in your bag.'], thief: ['Hey! You didn’t pay for that!', 'Stop! Thief!'], owes: ['You owe me for last time.'], eats: ['You’re paying for that, right?'] },
  diner: { hello: ['Sit anywhere, hon.', 'Hi there. Menu’s on the counter.'], again: ['Same as last time?', 'Your stool’s free.'], idle: ['Coffee has no bottom here.', 'Pie came out at four.', 'Don’t ask for ketchup on the coney.'], thanks: ['There you go. Careful, it’s hot.', 'Enjoy, hon.', 'Eat it while it’s hot.'], order: ['Coming right up.', 'You got it.'], poor: ['That’s more than you’ve got, hon.'], thief: ['Hey! The mug stays here!'], owes: ['You still owe me.'], eats: [] },
  gas: { hello: ['Hey. Pump’s prepay, coffee’s fresh.', 'Evening. Watch the step.'], again: ['You again. Long shift, huh?', 'Hey, welcome back.'], idle: ['The river smells like that all year.', 'Trucks used to line up to the bridge.', 'Kids play ball across the road till midnight.', 'Don’t drink the blue stuff. It’s for windshields.'], thanks: ['Thanks. Drive safe.', 'Have a good one.'], poor: ['That’s not enough, sorry.'], saw: ['Uh, I can see you.', 'That goes on the counter first.'], thief: ['Hey! Hey! Pay for that!', 'I’ve got your plate number!'], owes: ['You still owe for last time.'], eats: ['You’re paying for that, right?'] },
  pawn: { hello: ['Look around. Everything’s for sale but the dog.', 'Hey. Your things are on the wall.'], again: ['Back for more?', 'Still here. So is the guitar.'], idle: ['That guitar belonged to somebody famous. Probably.', 'All sales final.', 'I don’t ask. You don’t tell.'], thanks: ['Pleasure.'], poor: ['Come back with money.'], thief: ['Hey!'], owes: [], eats: [] },
};
export class Keeper {
  constructor(shops, shop, who) { this.shops = shops; this.game = shops.game; this.shop = shop; this.p = who; this.m = MANNERS[shop.id]; this.seenAt = -999; this.inside = false; this.quiet = 0; this.wait = 12; }
  /** can talk and work */
  get up() { const p = this.p; return p.shown && p.up && !p.nerve.scared && !p.foe.on && !p.grips.length && p.hp > 40; }
  say(k, o = {}) { const g = this.game; if (!this.up || !this.m[k]?.length) return false; if (o.soft && (g.time < this.quiet || g.talk.busy(this.p))) return false; let s = any(this.m[k].filter(q => q !== this.last)) ?? this.m[k][0]; this.last = s; this.quiet = g.time + 4; if (o.add) s += ' ' + o.add; g.talk.say(this.p, s); return true; }
  tell(s) { if (this.up) { this.game.talk.say(this.p, s); this.quiet = this.game.time + 4; } }
  /** sees a point: near, not behind them, nothing in between */
  sees(at) { const p = this.p; if (!this.up || !at) return false; const h = p.fig.wp[3]; V.copy(at).sub(h); const l = V.length(); if (l > 9) return false; const yaw = Math.atan2(-V.x, -V.z); if (Math.abs(wrap(yaw - p.yaw)) > 1.75) return false; return !this.game.physics.cast(h, V.divideScalar(l).clone(), Math.max(.1, l - .35)); }
  update(dt, inside) {
    const g = this.game, p = this.p; if (inside && !this.inside) { const s = g.time - this.seenAt; if (this.up && this.shop.owed > 0) this.say('owes', { add: `$${this.shop.owed.toFixed(2)}.` }); else if (this.up && s > 45) { this.say(this.met ? 'again' : 'hello'); this.met = true; const a = p.arms[1]; if (!a.goal) p.arm(a, 'wave', 1.5, 7, .25); } this.wait = 14 + Math.random() * 12; } if (inside) this.seenAt = g.time; this.inside = inside; if (!this.up || !inside) return;
    const H = g.body.head, d = Math.hypot(H.x - p.pos.x, H.z - p.pos.z); if (!p.errand && !p.free && d < 6.5) { p.turnTo = Math.atan2(p.pos.x - H.x, p.pos.z - H.z); p.wait = Math.max(p.wait, .6); } if ((this.wait -= dt) < 0) { this.wait = 25 + Math.random() * 25; if (d < 5) this.say('idle', { soft: true }); }
  }
}
