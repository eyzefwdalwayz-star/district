// People you can call who always have something for you: Dee hears which crew is worth a visit, Fitch buys cars nobody is selling.
// They stand where they say they are, know you when you come by, and are the same for everybody.
import * as THREE from 'three';
import { Look } from '../people/figure.js';
import { DEAL } from '../city/buyers.js';

const PI = Math.PI, KEY = 'district.contacts', V = new THREE.Vector3(), GARAGE = [10.4, 35.6, 254.4, 275.6], NAME = { pickup: 'pickup', coupe: 'convertible' }, any = l => l[Math.random() * l.length | 0], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const line = s => 1.7 + s.length * .062;
/** who, where they stand, and what they say when you come by */
export const CAST = {
  dee: { name: 'Dee Marlow', x: -63.2, z: 66.4, yaw: PI, hi: ['There you are. You eating?', 'Quiet night. I like them quiet.', 'Call me if you want to know what I hear.'] },
  fitch: { name: 'Fitch', x: 33.6, z: 262.4, yaw: PI / 2, hi: ['Keep your hands off the paint.', 'You need money, I need cars. Call me.', 'Never seen you before. That’s a compliment.'] },
  moe: { ...DEAL.moe, name: 'Big Moe', hi: ['Shut the door. What you got?', 'Anybody follow you? Good. Show me.', 'Watches, chains, tools. I pay for the good stuff.', 'My house, my prices.'] },
  vince: { ...DEAL.vince, name: 'Vince', hi: ['You didn’t see any of this.', 'Put it on the table. Don’t tell me where it’s from.', 'Food, clothes, whatever. Everything sells.', 'Nobody sent you. Got it?'] },
};
export class Contacts {
  constructor(game) { this.game = game; this.who = {}; this.looks = {}; this.t = 0; this.load(); for (const c in CAST) game.phone.know(this.contact(c)); }
  load() { let k = {}; try { k = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* a private window has no storage */ } this.order = NAME[k.order] ? k.order : null; this.orders = k.orders | 0; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ order: this.order, orders: this.orders })); } catch { /* full */ } }
  reset() { this.order = null; this.orders = 0; this.save(); }
  /** the line on your view and on the first page of the phone */
  get goal() { return this.order ? { top: 'Fitch', text: `Bring Fitch a ${NAME[this.order]}`, hint: 'Any parked one. Lose the police first', at: this.carAt(this.order) } : null; }
  marks() { const a = this.goal?.at; return a ? [[25, a.x, a.z, .021, true]] : []; }
  get card() { const o = this.goal; return o ? [o.top, o.text, o.hint, 'map', 25] : null; }
  // ---------- cars for Fitch
  inGarage(p) { return p.x > GARAGE[0] && p.x < GARAGE[1] && p.z > GARAGE[2] && p.z < GARAGE[3]; }
  /** where to go: the nearest one at a curb, or the garage once you sit in it */
  carAt(kind) { const g = this.game, C = g.curb, H = g.body.head; if (!C) return null; const mine = C.slots.find(q => q.car?.kind_ === kind && (q.car.yours || C.used(q) && flat(q.car.move, H) < 14)); if (mine) return { x: 23, z: 258 }; let best = null, d = 1e9; for (const q of C.slots) { if (q.kind !== kind) continue; const m = q.car?.move ?? q.move, e = flat(m, H); if (e < d) { d = e; best = m; } } return best && { x: best.x, z: best.z }; }
  /** it stands in the garage, you got out, and nobody is after you */
  brought(kind) { const g = this.game, q = g.curb?.slots.find(q => q.car?.kind_ === kind && this.inGarage(q.car.move) && !q.sold); if (!q || q.car.speed > .3) return false; if (g.law?.stars) { this.hush('Lose the police first'); return false; } if (q.car.yours || g.car.seated) { this.hush('Get out, and it is his'); return false; } this.sold(q); return true; }
  hush(s) { if (this.game.time < (this.hushT ?? 0)) return; this.hushT = this.game.time + 9; this.game.hud.note(s); }
  /** he drives it away as soon as you do not look */
  sold(q) { q.sold = true; this.gone = q; this.dents = q.car.dents.count; }
  sweep() { const q = this.gone; if (!q) return; const C = this.game.curb; if (q.car && (C.busy(q.car) || flat(q.car.move, this.game.body.head) < 22)) return; if (q.car) C.light(q); q.move = { ...q.home }; q.sold = false; C.set(q); this.gone = null; }
  // ---------- calls
  contact(id) { const c = CAST[id]; if (DEAL[id]) return { n: c.name, what: id === 'moe' ? 'Pays for the good stuff' : 'Takes anything', talk: (g, ph, say) => this.dealer(id, ph, say) }; return { n: c.name, what: id === 'dee' ? 'What she hears' : 'Cars nobody sells', talk: (g, ph, say) => id === 'dee' ? this.dee(ph, say) : this.fitch(ph, say) }; }
  dee(ph, say) {
    const { best, d } = this.tip(); if (!best) return say('Nothing worth your while tonight. They all moved their things. Try me again in an hour.', [['All right', () => ph.hang()]]); say(`People talk. ${best} is ${d > 1500 ? 'full to the roof' : d > 600 ? 'worth a visit' : 'nearly empty, but not quite'} right now. You didn’t hear it from me.`, [['Show me where', () => { const p = this.tip(); ph.mark(p.at.x, p.at.z, null); ph.marker.n = p.best; ph.call = null; ph.go('map'); }], ['Not tonight', () => ph.hang()]]);
  }
  dealer(id, ph, say) { const moe = id === 'moe'; say(moe ? 'Chains, watches, steel. Things with weight. I’m on Orchard Avenue, the tan house with the porch. Walk in like you live there.' : 'Whatever fell off a shelf, I take it. The alley behind the diner, the grey garage with the side door. Go round the shelves.', [['Show me where', () => { const d = DEAL[id]; ph.mark(moe ? -80 : -2.3, moe ? 131 : 129.6, null); ph.marker.n = CAST[id].name; ph.call = null; ph.go('map'); void d; }], ['Later', () => ph.hang()]]); }
  /** which crew has the most lying about today */
  tip() { let best = null, d = 0, at = null; for (const o of this.game.raid.dens) { const q = this.game.raid.left(o); if (q.sum > d) { d = q.sum; best = o.name; at = q.at; } } return { best, d, at }; }
  fitch(ph, say) {
    if (this.order) return say(`Still waiting for that ${NAME[this.order]}.`, [['It’s coming', () => ph.hang()], ['Forget it', () => { this.order = null; this.save(); ph.hang(); }]]);
    const k = Math.random() < .5 ? 'pickup' : 'coupe', pay = this.price(k); say(`I could use a ${NAME[k]}. $${pay} if it still looks like one. Into the garage, no police behind you.`, [['I’ll get you one', () => { this.order = k; this.save(); ph.hang(); this.game.hud.note(`Bring Fitch a ${NAME[k]}`); }], ['Not now', () => ph.hang()]]);
  }
  price(k) { return (k === 'pickup' ? 150 : 120) + Math.min(100, this.orders * 10); }
  // ---------- the people
  /** who has to stand there now, close enough to you to matter */
  people() {
    const g = this.game, H = g.body.head;
    for (const id in CAST) {
      const c = CAST[id], d = Math.hypot(c.x - H.x, c.z - H.z), p = this.who[id]; if (p?.duty) { const away = flat(p.pos, H); if (d > 86 && away > 40 || p.state === 'gone' || !p.up && away > 45) { p.duty = false; p.reset(); g.people.count(); } continue; }
      if (d > 74) continue; if (p) { p.duty = true; g.people.count(); p.reset(); p.fadeIn = 1; continue; } if (this.looks[id] === undefined) { this.looks[id] = null; Look.later(g.base ?? 'assets/', id).then(l => { this.looks[id] = l; }).catch(e => { console.warn('look', id, e.message); setTimeout(() => { this.looks[id] = undefined; }, 8000); }); }
      if (!this.looks[id]) continue; const q = this.who[id] = g.people.add({ x: c.x, z: c.z, yaw: c.yaw, zone: 'contact', stay: true }, this.looks[id]); q.duty = true; g.people.count();
    }
  }
  calm(p) { return p?.shown && p.up && !p.grips.length && !p.nerve.scared && !p.foe.on && p.hp > 35; }
  face(p) { const H = this.game.body.head; p.wait = Math.max(p.wait, .6); p.turnTo = Math.atan2(p.pos.x - H.x, p.pos.z - H.z); }
  speak(p, s) { this.game.talk.say(p, s, line(s) + .3); if (Math.random() < .6) p.arm(p.arms[Math.random() * 2 | 0], 'reach', .55, 4); (p.reachAt ??= new THREE.Vector3()).copy(p.pos).setY(p.gy + 1.15).addScaledVector(V.subVectors(this.game.body.head, p.pos).setY(0).normalize(), .42); for (const a of p.arms) if (a.kind === 'reach') a.until = this.game.time + 1.2; }
  /** you just come by */
  greet() { const g = this.game, H = g.body.head; for (const id in this.who) { const p = this.who[id]; if (!this.calm(p)) continue; const d = flat(p.pos, H); if (d < 3.4) { this.face(p); if (g.time > (p.hiT ?? 0) && !g.talk.busy(p)) this.speak(p, any(CAST[id].hi)); p.hiT = g.time + 40; } } }
  // ---------- every frame
  update(dt) { if (!(dt > 0) || (this.t -= dt) > 0) return; this.t = .5; this.people(); this.sweep(); this.greet(); if (this.order && this.brought(this.order)) this.paidFor(); }
  paidFor() { const g = this.game, n = Math.max(40, this.price(this.order) - this.dents * 8); this.order = null; this.orders++; this.save(); g.wallet.add(n, false, 'Fitch'); g.rank?.add(25, 'Fitch'); g.sound.play('bills', g.body.head, .7); g.sound.play('job-done', g.body.head, .5); g.hud.note(`Fitch: +$${n}`); }
}
