// Your phone. It sits in a holder on the front of your belt: take it out with one hand, tap it with the other, let go and it is back in the holder.
// Six apps, and all of them do something: the map, messages, calls, your money, jobs and playing with others.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { known } from '../shop/good.js';
import { Screen } from './touch.js';
import { MoneyApp } from './apps/money.js';
import { W, clock, dollars, frame } from './apps/kit.js';
import * as Home from './apps/home.js';
import * as Map_ from './apps/map.js';
import * as Messages from './apps/messages.js';
import * as Calls from './apps/calls.js';
import * as Jobs from './apps/jobs.js';
import * as Linkup from './apps/linkup.js';
import * as Line from './apps/line.js';
import * as Stoop from './apps/stoop.js';
import * as Camera from './apps/camera.js';
import * as Keys from './apps/keys.js';
import { PLACES } from '../city/places.js';
import { far } from '../vehicle/roads.js';
import { smooth } from '../core/spring.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), KEY = 'district.phone', CALLS = 'district.calls';

const FIRST = 'district.first', KEEP = 60;
/** which talk a message belongs to: a player who calls himself like a shop still is not the shop */
export const talk = m => m.gid ?? (m.net ? '@' : '') + m.from;
export class Phone extends Item {
  constructor(game) {
    super(game, 'phone', known(game, 'phone')); this.id = 'good-phone'; this.def = {}; this.handle('main', game.assets.grips['good-phone'].main, { reach: .1, bias: -.03, ok: () => !this.held }); this.screen = new Screen(game, .0724, .1564, W, q => this.draw(q), { reach: .8, round: .01 }); this.screen.tick = 'phone-tap'; this.screen.mesh.position.z = .0049; this.H = this.screen.H; this.root.add(this.screen.mesh);
    // the screen is against you, the top leans out so you see it when you look down
    this.pocket = { at: game.body.belt, pose: new THREE.Matrix4().makeTranslation(0, -.03, -.141).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.13, Math.PI, 0, 'YXZ'))), reach: .1, zone: p => this.reachFor(p) }; this.app = 'home'; this.zoom = 1.9; this.marker = null; this.msgs = []; this.calls = []; try { this.calls = JSON.parse(localStorage.getItem(CALLS) ?? '[]').filter(c => c[0] && c[1]).slice(0, 12); this.msgs = JSON.parse(localStorage.getItem(KEY) ?? '[]').filter(m => m.from && m.text).slice(0, KEEP); } catch { /* a private window has no storage */ } this.t = 0; this.ringT = 0; this.bank = new MoneyApp(this); this.park(this.pocket);
  }
  /** in the holder: anywhere at the front of your belt will do, you need not find it. How near that is, or nothing */
  reachFor(palm) { const p = V.copy(palm); this.pocket.at.worldToLocal(p); const x = Math.abs(p.x), y = Math.abs(p.y + .05), z = Math.max(0, -.3 - p.z, p.z - .02); return x > .14 || y > .22 || p.z < -.46 || p.z > .14 ? 9 : Math.max(0, x - .03) * .9 + Math.max(0, y - .05) * .5 + z * .5 + .02; }
  get unread() { return this.msgs.filter(m => !m.read).length; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.msgs.map(({ from, text, at, read, mine, done, net, gid, who, out }) => ({ from, text, at, read, mine, done, net, gid, who, out })))); } catch { /* same */ } }
  /** a message arrives. o.acts: [[label, what it does], ...], o.open(): is that still possible */
  message(from, text, o = {}) { const m = { from, text, at: Date.now(), read: false, ...o }; this.msgs.unshift(m); this.msgs.length = Math.min(this.msgs.length, KEEP); if (this.held && this.app === 'letter' && this.open && talk(this.open) === talk(m)) m.read = true; this.save(); this.fresh = m; this.freshT = 9; const g = this.game; g.sound.play('phone-in', g.body.belt.getWorldPosition(V), .75, 1, 1); g.sound.play('phone-buzz', V, .35, 1, 1); for (const h of Object.values(g.hands)) h.input.buzz(.35, 60); this.count = (this.count ?? 0) + 1; g.hud.note(this.count < 3 ? 'Message. The phone is on your belt' : `Message from ${from}`); this.screen.dirty = true; return m; }
  /** something you wrote yourself */
  mine(o) { this.msgs.unshift({ at: Date.now(), read: true, out: 1, ...o }); this.msgs.length = Math.min(this.msgs.length, KEEP); this.save(); this.game.sound.play('phone-out', this.root.position, .4); this.screen.dirty = true; }
  logged(c) { this.calls.unshift(c); this.calls.length = Math.min(this.calls.length, 12); try { localStorage.setItem(CALLS, JSON.stringify(this.calls)); } catch { /* same */ } }
  reset() { this.msgs = []; this.calls = []; this.fresh = null; this.freshT = 0; this.count = 0; this.marker = null; this.call = null; this.app = 'home'; this.save(); try { localStorage.setItem(CALLS, '[]'); localStorage.setItem(FIRST, ''); } catch { /* same */ } this.screen.dirty = true; }
  /** somebody with no money hears about work, once */
  first() {
    try { if (localStorage.getItem(FIRST)) return; } catch { /* same */ } clearTimeout(this.told); this.told = setTimeout(() => {
      try { localStorage.setItem(FIRST, '1'); } catch { /* same */ } const p = PLACES.find(q => q[3] === 'Second Shift'); this.message('Second Shift', `Mira here, from the clothing store on Lake Street. My floor needs sweeping. $${this.game.work.pay(25)} cash, today. Interested?`, { acts: [['Show me', () => { this.mark(p[1], p[2], p); return 'It’s on your map'; }], ['Maybe later', () => 'You said maybe']] });
    }, 14000);
  }
  // ---------- somebody rings you
  /** the story calls: L is what they say, one screen after the other. done: you heard it, or they gave up and wrote */
  callIn(from, L, done) { this.inc = { from, L, done, t: 0, r: 0 }; if (this.held) this.answer(); else this.game.hud.note(`${from} is calling. The phone is on your belt`); }
  answer() { const i = this.inc, page = k => { const c = this.call; c.say = i.L[k]; c.opts = [k < i.L.length - 1 ? ['Go on', () => page(k + 1)] : ['On my way', () => this.hang()]]; c.page = 0; this.screen.dirty = true; }; this.inc = null; this.call = { c: { n: i.from }, t: 0, dots: 0, sec: 0, story: i }; this.logged([i.from, Date.now(), 'in']); this.app = 'talk'; this.game.sound.play('phone-tap', this.root.position, .4); page(0); }
  /** it rings until you take it. After a while they write instead */
  bell(dt) { const i = this.inc, g = this.game; if (this.held) return this.answer(); i.t += dt; if ((i.r -= dt) < 0) { i.r = 2.6; g.sound.play('phone-ring', this.root.position, .8, 1, 1.4); for (const h of Object.values(g.hands)) h.input.buzz(.3, 240); } if (i.t > 45) { this.inc = null; this.logged([i.from, Date.now(), 'missed']); this.message(i.from, i.L.join(' ')); i.done(); } }
  /** a call from the story is over, however it ended */
  heard() { const s = this.call?.story; if (s) { this.call.story = null; s.done(); } }
  /** somebody new in your contacts */
  know(c) { if (!BOOK.some(b => b.n === c.n)) { c.own = true; BOOK.push(c); this.screen.dirty = true; } }
  forget() { for (let i = BOOK.length - 1; i >= 0; i--) if (BOOK[i].own) BOOK.splice(i, 1); }
  // ---------- taking it out and putting it away
  onGrab() { this.game.sound.play('pocket', this.root.position, .5, 1.1); this.back = null; this.show(true); if (this.inc) this.answer(); else if (this.game.chat.call) this.app = 'line'; else if (this.freshT > 0 && this.fresh && !this.fresh.read) this.read(this.fresh); else if (this.app === 'call' && !this.call) this.app = 'home'; this.screen.dirty = true; }
  /** let go: it does not fall, it goes home */
  letGo(hand) { delete this.holds[hand.side]; this.loosen(); this.back = { t: 0, p: this.root.position.clone(), q: this.root.quaternion.clone() }; }
    show(on) { this.screen.mesh.visible = on; }
  update(dt) {
    super.update(); const g = this.game; this.t += dt; this.freshT = Math.max(0, (this.freshT ?? 0) - dt); if (!this.held && !this.parked && !this.back) this.letGo({ side: 'right' }); if (this.back) { const b = this.back, a = this.pocket.at; b.t += dt / .28; const k = smooth(0, 1, b.t); M.multiplyMatrices(a.matrixWorld, this.pocket.pose).decompose(V, Q, S); this.root.position.lerpVectors(b.p, V, k); this.root.position.y += Math.sin(k * Math.PI) * .03; this.root.quaternion.slerpQuaternions(b.q, Q, k); this.root.updateMatrixWorld(true); if (b.t >= 1) { this.back = null; this.show(false); this.park(this.pocket); g.sound.play('pocket', V, .4); } }
    if (this.parked && this.screen.mesh.visible) this.show(false); if (this.inc) this.bell(dt); if (this.call) this.ring(dt); if (this.bye && (this.bye.t -= dt) < 0) { this.bye = null; this.screen.dirty = true; } if (this.marker) { const H = g.body.head; if (Math.hypot(H.x - this.marker.x, H.z - this.marker.z) < 6) { g.hud.note(this.marker.n ? `You are at ${this.marker.n}` : 'You are there'); this.marker = null; } }
    if (!this.held) return; const now = clock(); if (now !== this.was || /map|jobs|linkup|keys/.test(this.app) && (this.mapT = (this.mapT ?? 0) - dt) < 0 || this.app === 'home' && this.freshT > 0 !== this.hadFresh || this.app === 'money' && this.bank.key !== this.books) { this.books = this.bank.key; this.was = now; this.mapT = .25; this.hadFresh = this.freshT > 0; this.screen.dirty = true; } this.screen.update();
  }
  remove() { /* it is yours for good */ }
  // ---------- the apps. Each one draws itself, in its own style (src/ui/apps)
  go(app) { this.app = app; if (app === 'money') this.bank.open(); if (app === 'jobs') this.gigs = {}; if (app === 'linkup' && this.link) this.link.page = 'main'; this.screen.dirty = true; }
  read(m) { for (const o of this.msgs) if (talk(o) === talk(m)) o.read = true; this.open = m; this.app = 'letter'; this.save(); this.screen.dirty = true; }
  draw(q) { const x = q.x; x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, W, this.H); const [f, ink] = APPS[this.app] ?? APPS.home; f(this, q); x.globalAlpha = 1; x.shadowColor = 'transparent'; frame(this, q, typeof ink === 'function' ? ink(this) : ink); x.restore(); }
  mark(x, z, p) { this.marker = { x: p ? p[4] : x, z: p ? p[5] : z, n: p?.[3] }; this.screen.dirty = true; }
  dial(c) { this.call = { c, t: 0, dots: 0, say: null, opts: [] }; this.logged([c.n, Date.now()]); this.app = 'talk'; this.game.sound.play('dial-tone', this.root.position, .4, 1, .6); }
  hang() { this.heard(); this.call = null; this.app = 'calls'; this.screen.dirty = true; this.game.sound.play('phone-out', this.root.position, .4, .8, .6); }
  ring(dt) { const c = this.call; if (!this.held) { this.heard(); this.call = null; if (this.app === 'talk') this.app = 'home'; return; } if (c.say) { const s = Math.floor(c.sec ?? 0); c.sec = (c.sec ?? 0) + dt; if (Math.floor(c.sec) !== s) this.screen.dirty = true; return; } c.t += dt; if ((c.dots = Math.floor(c.t * 2)) !== c.was) { c.was = c.dots; this.screen.dirty = true; } if (c.t > 2.4) { this.game.sound.play('phone-in', this.root.position, .3, .8, .6); this.screen.dirty = true; c.c.talk(this.game, this, (say, opts = []) => { c.say = say; c.opts = opts; c.page = 0; this.screen.dirty = true; }); } }
}
const APPS = { home: [Home.draw, Home.ink], map: [Map_.draw, Map_.ink], places: [Map_.places, Map_.ink], messages: [Messages.draw, Messages.ink], letter: [Messages.letter, Messages.ink], people: [Messages.people, Messages.ink], line: [Line.draw, Line.ink], stoop: [Stoop.draw, Stoop.ink], camera: [Camera.draw, Camera.ink], calls: [Calls.draw, Calls.ink], talk: [Calls.talk, Calls.ink], money: [(ph, q) => ph.bank.draw(q), ph => ph.bank.ink], jobs: [Jobs.draw, Jobs.ink], linkup: [Linkup.draw, Linkup.ink], keys: [Keys.draw, Keys.ink] };
// ---------- who you can call
const spot = (g, p) => { for (let r = 0; r < 6; r += .5) for (let a = 0; a < 8; a++) { V.set(p[4] + Math.cos(a * .785) * r, 0, p[5] + Math.sin(a * .785) * r); if (g.range.free(V, .35) && !g.garage.list.some(c => c.over(V))) return V.clone(); if (!r) break; } return V.set(p[4], 0, p[5]).clone(); };
export const BOOK = [
  { n: 'Lake City Cabs', what: 'A ride to anywhere', talk(g, ph, say) {
    if (g.law?.stars) return say('With all those sirens around you? No chance.'); if (g.car.seated) return say('Sounds like you already have a car.'); const H = g.body.head, L = PLACES.filter(p => Math.hypot(H.x - p[4], H.z - p[5]) > 26).map(p => [p, Math.round((5 + far(H, { x: p[4], z: p[5] }) * .055) * 2) / 2]).sort((a, b) => a[1] - b[1]);
    say('Lake City Cabs. Where to?', L.map(([p, n]) => [p[3], () => { if (!g.wallet.can(n)) { g.sound.play('nope', ph.root.position, .4); return say('You pay up front, friend. Call me when you have it.'); } if (g.law?.stars || g.car.seated) return ph.hang(); g.wallet.pay(n, 'Lake City Cabs'); ph.call = null; ph.app = 'home'; g.sound.play('door-shut', g.body.head, .7, 1.15, 1.5); g.health.taken(p[3], 'Lake City Cabs', () => { const at = spot(g, p); g.garage.home.seat.stand(at, new THREE.Vector3(p[1], 0, p[2])); g.sound.play('door-shut', at, .7, 1.1, 1.5); if (ph.marker?.n === p[3]) ph.marker = null; }); }, dollars(n)])); } },
  { n: 'Foundry Body', what: 'Brings you your car', talk(g, ph, say) { const c = g.garage.own; if (g.events.tow) return say('It’s on its way. Give me a minute, will you?'); if (c.yours) return say('You’re sitting in it, chief.'); if (c.root.position.distanceTo(g.body.head) < 16) return say('Look around. It’s right there next to you.'); say('Your car? I can bring it round. Tyres and glass come with it. Twenty five bucks.', [['Bring it', () => { if (!g.wallet.can(25)) { g.sound.play('nope', ph.root.position, .4); return say('Twenty five, I said. Come back when you have it.'); } g.wallet.pay(25, 'Foundry Body & Paint'); g.events.bring(); say('Give me half a minute. Look at the street.'); }, '$25.00'], ['Never mind', () => ph.hang()]]); } },
  ...[['Nora’s Diner', 'diner', 'Something to carry? '], ['Lakeshore Grocery', 'store', 'You want work? ']].map(([n, id, a]) => ({ n, what: 'Ask for a delivery', talk(g, ph, say) { const E = g.events, k = g.shops.list[id].keeper; if (E.job || g.haul.job) return say('One job at a time. Finish the one you have.'); if (!k?.up || g.shops.guard(id)?.shut) return say('Nobody picks up.'); if (g.shops.list[id].owed > 0) return say('You still owe me money. Pay that first.'); const o = E.offer(id); say(`${a}This one goes to ${o.to.n}. ${dollars(o.pay)} if it gets there in time.`, [['I’ll take it', () => { E.accept(o); say('It’s on the counter. Go!'); }], ['Not now', () => ph.hang()]]); } })),
];
