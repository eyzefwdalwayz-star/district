// The crews in the hidden places (city/gangs.js): who is there today, what they do when you walk in, and what there is to take.
// What lies where comes out of the real time, so everybody finds the same. It changes a few times a day, and what you took stays gone until then.
import * as THREE from 'three';
import { GANGS } from '../city/gangs.js';
import { HIDEOUTS } from '../city/hideouts.js';
import { Look } from '../people/figure.js';
import { GOODS } from './goods.js';
import { SHAPES } from './shapes.js';
import { Good } from './good.js';
import { Notes } from './money.js';
import { Weapon } from '../weapons/weapon.js';
import { Melee } from '../weapons/melee.js';
import { Attachment } from '../weapons/attachment.js';
import { Nav } from '../people/nav.js';
import { dark } from '../core/clock.js';
import { settings } from '../core/settings.js';

const KEY = 'district.raids', TURN = 90 * 60e3, v = () => new THREE.Vector3(), [V, W, C] = [v(), v(), v()], Q = new THREE.Quaternion(), E = new THREE.Euler(), B = new THREE.Box3(), B2 = new THREE.Box3(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
const any = l => l[Math.random() * l.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
/** the same row of numbers for everybody who starts at the same place */
export const dice = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; }; };
const draw = (r, L) => { let n = r() * L.reduce((a, [, w]) => a + w, 0); for (const [k, w] of L) if ((n -= w) < 0) return k; return L[0][0]; };
export const LEVEL = ['', 'Low security', 'Medium security', 'High security'];
/** how full it is: next to nothing, some, a lot, and now and then more than anybody should leave lying about */
const FILL = [.3, .56, .78, .95];
/** what belongs where. k = how good a day it is, from 0 up */
const POOL = {
  cash: k => [['cash:20', 5 - k * .6], ['cash:10', 3 - k * .4], ['cash:strap', .7 + k], ['cash:gold', .06 * k * k]], marked: k => [['good:marked', 4], ['cash:20', 1.4], ['cash:strap', .2 * k]],
  case: k => [['good:watch', 4], ['good:signet', 3], ['good:chain', 1.5 + k * .5], ['good:goldwatch', .7 + k * .6], ['good:pearls', .2 + k * .4], ['good:diamond', .08 + k * .22], ['cash:20', 2]], pack: k => [['good:static', 5], ['good:glasswing', 1.3 + k], ['good:nightbloom', .1 + k * .35]],
  rare: k => [['good:goblet', 3], ['good:pearls', 1.4], ['cash:gold', .8 + k * .4], ['good:diamond', .5 + k * .3], ['good:jewelegg', .1 + k * .16], ['good:chain', 2]], part: k => [['part:flashlight', 3], ['part:laser', 2], ['part:foregrip', 2], ['part:reddot', 1.5], ['part:suppressor', .5 + k * .3], ['part:scope', .3 + k * .2], ['cash:20', 2]],
  gun: k => [['weapon:pistol', 3], ['weapon:revolver', 1.4 + k * .3], ['melee:knife', 2]], long: k => [['melee:bat', 3], ['melee:crowbar', 2], ['weapon:shotgun', .5 + k * .45], ['weapon:smg', .15 + k * .35], ['weapon:carbine', Math.max(0, k - 2) * .4], ['weapon:rifle', Math.max(0, k - 2) * .25]],
};
/** what there is in one place in one stretch of time */
export function stock(id, turn) {
  const G = GANGS[id], r = dice(id + turn), a = r(), mood = a < .27 ? 0 : a < .75 ? 1 : a < .95 ? 2 : 3, k = mood + (G.level - 1) * .8, busy = r(), L = [];
  G.loot.forEach((s, i) => { const has = r() < FILL[mood], what = draw(r, POOL[s.pool](k)); L.push(has || mood === 3 && s.pool === 'rare' ? what : null); void i; }); if (mood === 3) { const i = G.loot.findIndex(s => s.pool === 'rare'); if (i >= 0) L[i] = r() < .5 ? 'good:jewelegg' : 'good:diamond'; } if (L.every(q => !q)) L[0] = 'cash:20';
  return { mood, busy, list: L };
}
export const worth = q => { const [k, id] = q.split(':'); return k === 'good' ? GOODS[id].price : k === 'cash' ? { 10: 60, 20: 100, strap: 500, gold: 750 }[id] : 100; };
const inside = (L, p, r = 0) => L.some(([a, b, c, d]) => p.x > a - r && p.x < b + r && p.z > c - r && p.z < d + r), away = (L, p) => Math.min(...L.map(([a, b, c, d]) => Math.hypot(Math.max(a - p.x, 0, p.x - b), Math.max(c - p.z, 0, p.z - d))));

export class Raid {
  constructor(game) {
    this.game = game; const h = game.range.lot.street.hideouts; this.dens = []; if (!h) return; let k = {}; try { k = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* nothing kept */ }
    for (const id in GANGS) { const G = GANGS[id], o = k[id]; G.loot = h.at[id].loot; this.dens.push({ id, G, name: HIDEOUTS.find(q => q.id === id).name, got: { turn: o?.turn | 0, took: Array.isArray(o?.took) ? o.took : [], out: Array.isArray(o?.out) ? o.out : [], done: o?.done | 0 }, items: [], men: [], s: 0, t: 0, seen: 0, on: false }); }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(this.dens.map(d => [d.id, d.got])))); } catch { /* full */ } }
  reset() { for (const d of this.dens) { this.leave(d); d.got = { turn: 0, took: [], out: [], done: 0 }; } this.save(); }
  /** each place turns over at its own time. For tests: shift */
  turn(d) { return Math.floor((Date.now() + (this.shift ?? 0) + this.dens.indexOf(d) * TURN * .37) / TURN); }
  today(d) { const n = this.turn(d); if (n !== d.got.turn) d.got = { turn: n, took: [], out: [], done: d.got.done }; return stock(d.id, n); }
  /** what the map can say about a place you know */
  about(name) { const d = this.dens.find(q => q.name === name); if (!d) return null; const S = d.on ? d.stock : this.today(d), left = S.list.filter((q, i) => q && !d.got.took.includes(i)).length; return { crew: d.G.crew, level: LEVEL[d.G.level], state: !d.got.took.length ? 'Not touched lately' : left ? 'Something left' : 'Cleaned out' }; }
  // ---------- coming close, going away
  enter(d) {
    d.on = true; d.s = 0; d.t = d.seen = 0; d.told = 0; d.beat = false; d.stock = this.today(d); d.stock.list.forEach((q, i) => { if (q && !d.got.took.includes(i)) d.items.push({ i, q }); });
    const n = d.G.posts.length, m = Math.max(d.G.level > 1 ? 2 : 1, Math.round(n * (.35 + .75 * d.stock.busy) + dark() * .8)); d.want = d.G.posts.map((_, i) => i < Math.min(n, m) && !d.got.out.includes(i)); this.game.online?.turf.enter(d);
  }
  /** what is still there today and what it would bring, and where the way in is */
  left(d) { const S = d.on ? d.stock : this.today(d), h = HIDEOUTS.find(q => q.id === d.id); return { sum: S.list.reduce((t, q, i) => t + (q && !d.got.took.includes(i) ? worth(q) : 0), 0), at: { x: h.door[0], z: h.door[1] } }; }
  /** one thing at a time, so nothing stutters */
  fill(d) {
    if (d.ask > 0) return; /* somebody may be in there already: hear from them first */
    const o = d.items.find(o => !o.it && !o.gone && !(d.G.loot[o.i].shut && !this.game.secure?.open)); if (o) { o.it = this.make(o.q); if (!o.it) { o.gone = true; return; } lay(o.it, d.G.loot[o.i]); o.it.keep = 1e9; o.it.raid = d.id; o.at = o.it.root.position.clone(); return; }
    const i = d.want.findIndex((w, i) => w && !d.men[i]?.duty); if (i < 0) return; d.want[i] = false; const p = d.men[i], look = LOOKS[d.G.posts[i].look]; if (p) { p.duty = true; p.beaten = p.missed = p.fought = p.dead = false; this.game.people.count(); if (d.boss) this.game.online.turf.bind(p); return; } if (!look) { d.want[i] = true; fetchLook(this.game, d.G.posts[i].look); return; }
    const q = d.men[i] = this.game.people.add({ ...d.G.posts[i], look: undefined, gang: d.id, zone: 'den', area: d.G.zone.length > 1 || d.id === 'boat' ? undefined : [d.G.zone[0][0] + .4, d.G.zone[0][1] - .4, d.G.zone[0][2] + .4, d.G.zone[0][3] - .4] }, look); q.place.area ??= area(d.G.zone, q.place); q.den = d; q.berth = i; q.duty = true; this.game.people.count(); if (d.boss) this.game.online.turf.bind(q);
  }
  leave(d) { d.on = false; this.game.online?.turf.leave(d); for (const o of d.items) if (o.it && !o.gone && !o.it.gone && !o.it.held && !o.it.parked) o.it.remove(); d.items = []; for (const p of d.men) if (p) { if (p.duty && p.beaten && !d.got.out.includes(p.berth)) d.got.out.push(p.berth); p.duty = false; if (p.foe.on) p.foe.stop(0); } d.want = []; this.game.people.count(); }
  make(q) {
    const g = this.game, [k, id] = q.split(':'); try { if (k === 'good') return new Good(g, id); if (k === 'cash') { const n = new Notes(g, id); n.why = 'Not yours. It is now'; return n; } if (k === 'melee') return new Melee(g, id); if (k === 'part') return new Attachment(g, id); const w = new Weapon(g, id); w.chamber = null; return w; } catch (e) { console.warn('raid:', q, e.message); return null; }
  }
  /** the ground a crew knows, made the first time somebody has to find a way there */
  nav(p) { for (const d of this.dens) { const [a, b, c, e] = d.G.nav; if (d.on && p.x > a && p.x < b && p.z > c && p.z < e) return d.nav ??= new Nav(this.game.range, d.G.nav); } return null; }
  // ---------- what they notice
  den(p) { return this.dens.find(d => d.on && inside(d.G.zone, p)); }
  men(d) { return d.men.filter(p => p?.duty && p.shown && p.up && p.hp > 0 && !p.beaten); }
  say(p, k) { const g = this.game, S = p.den.G.says[k], L = S.filter(s => s !== this.last); if (g.talk.busy(p) || p.far) return; g.talk.say(p, this.last = any(L)); if (p.den.who?.size) g.online.turf.say(p.den, 'y', p.berth, k, S.indexOf(this.last)); }
  /** somebody in the crew saw or heard something. true: it is dealt with here, not by a passer-by */
  noticed(p, kind, who) { const d = p.den; if (d.boss) return; if (who && who.den !== d && kind !== 'shot' && kind !== 'blast') return; if (d.s < 3) this.alarm(d, p, kind === 'gun' || kind === 'aim' || kind === 'shot' || kind === 'blast' ? 'gun' : 'fight'); }
  /** a barrel on one of them. From the front they reach for their own; from behind there is nothing to do but put the hands up */
  drawn(p) { const d = p.den, H = this.game.body.head, a = Math.atan2(-(H.x - p.pos.x), -(H.z - p.pos.z)) - p.yaw, front = Math.cos(a) > -.1; const rest = this.men(d).some(q => q !== p && this.game.people.witness.sees(q, H, 3)); if (d.s < 3 && rest) this.alarm(d, null, 'gun'); if (p.beaten || !front && d.s < 3) return false; if (d.s >= 3 || Math.random() < .55) { if (d.s < 3) this.alarm(d, p, 'gun'); return p.foe.on || this.join(p); } return false; }
  alarm(d, by, line = 'fight') { if (d.s === 3 || d.boss) return; d.s = 3; d.t = 0; d.next = .25; d.hot = 0; if (by) { this.say(by, line); d.first = by; } this.game.sound.play('gang-whistle', (by ?? this.men(d)[0])?.fig.wp[3] ?? this.game.body.head, .55, rnd(.95, 1.06), 2.4); }
  join(p) { if (p.foe.on) return true; if (!p.foe.role || p.beaten || !p.up || p.grips.length || p.asleep > 0 || p.nerve.scared || this.game.time < p.foe.calmTill || this.game.health.down) return false; p.foe.start(); return true; }
  // ---------- every frame
  update(dt) {
    const g = this.game, H = g.body.head; if (this.off || !this.dens.length) return; for (const d of this.dens) {
      const far = away(d.G.zone, H) + Math.max(0, Math.abs(H.y - 2) - 4); if (!d.on) { if (far < d.G.near) this.enter(d); continue; } if (far > d.G.near + 12) { this.leave(d); continue; } if (far > d.G.near + 5 && d.got.turn !== this.turn(d)) { this.leave(d); continue; } this.fill(d); this.loot(d); this.people(d, dt, H, far);
    }
  }
  /** what has been picked up is yours, and somebody may have been looking */
  loot(d) {
    for (const o of d.items) { if (!o.it || o.gone) continue; const i = o.it; if (!i.gone && !i.held && !i.parked && i.root.position.distanceToSquared(o.at) < .04) continue; o.gone = true; i.keep = 600; if (!d.got.took.includes(o.i)) d.got.took.push(o.i); this.save(); this.game.online?.turf.take(d, o); if (d.boss) continue; if (d.s < 3) for (const p of this.men(d)) if (!p.nerve.scared && this.game.people.witness.sees(p, this.game.body.head, 1.5)) { this.alarm(d, p, 'loot'); break; } }
  }
  people(d, dt, H, far) {
    const g = this.game, now = g.time, men = this.men(d); d.t += dt;
    for (const p of d.men) { if (!p?.duty) continue; if (p.foe.on) p.fought = true; else if (p.fought) { p.fought = false; /* gave up, not just lost sight of you */ if (p.nerve.scared || p.hp < 27) p.beaten = true; } if (p.state === 'gone' || p.hp <= 0 && p.state === 'down') { if (!d.got.out.includes(p.berth)) { d.got.out.push(p.berth); this.save(); } if (p.state === 'gone' && p.fade <= -.3) { p.duty = false; p.dead = true; g.people.count(); } } }
    if (d.boss) return; /* somebody else works out the rest */
    if (d.s < 3) for (const p of men) if (p.foe.on || p.nerve.mode === 'wary' || p.grips.length && !p.helped || p.asleep > 0) { const by = men.find(q => q !== p && g.people.witness.sees(q, p.pos.clone().setY(p.gy + 1.2), 3)); if (p.foe.on || by) { this.alarm(d, by ?? p); break; } } if (d.s < 3) for (const p of d.men) if (p?.duty && !p.up && p.state !== 'ride' && !p.missed) { const by = men.find(q => q !== p && g.people.witness.sees(q, p.fig.wp[0], 2.5)); if (by) { p.missed = true; this.alarm(d, by); break; } }
    /* the one they look at: whoever of you is in there and closest to one of them */ const T = g.online?.turf, prey = T?.prey(d) ?? (g.health.down ? [] : [null]); if (!prey.length) { if (d.s) { d.s = 0; d.seen = 0; } return; } T?.choose(d, d.men.filter(p => p?.duty), prey);
    let who = prey[0]; if (prey.length > 1) { let top = 1e9; for (const o of prey) { const h = T.head(o); let l = inside(d.G.zone, h) && h.y < 6 ? 0 : 60; l += men.reduce((a, p) => Math.min(a, p.pos.distanceTo(h)), 50) - (o === d.eyes ? 2 : 0); if (l < top) { top = l; who = o; } } } d.eyes = who; if (who) { H = T.head(who); far = away(d.G.zone, H); } const inn = inside(d.G.zone, H) && H.y < 6;
    if (d.s === 3) return this.war(d, dt, men, H, prey.length > 1 ? Math.min(...prey.map(o => away(d.G.zone, T.head(o)))) : far);
    /* do they see you, and is there something in your hand */ let eye = null, best = 99; if (inn) for (const p of men) { if (p.nerve.scared || p.beaten || p.grips.length) continue; const l = p.pos.distanceTo(H); if (l < best && l < 17 && g.people.witness.sees(p, H, (who ? who.speed > 3 : g.stamina?.on) ? 7 : 2.4)) { eye = p; best = l; } } const armed = who ? who.things.some(t => t && !t.none && /^(pistol|revolver|shotgun|smg|carbine|rifle|knife|bat|crowbar)$/.test(t.id)) : ['right', 'left'].some(s => { const i = g.hands[s].held; return i && !i.of && (i.kind === 'weapon' || i.kind === 'melee' || i.kind === 'throw'); });
    if (eye) { d.seen = Math.min(3, d.seen + dt * (best < 5 ? 1.6 : 1)); for (const p of men) if (p === eye || p.pos.distanceTo(eye.pos) < 6 && !p.nerve.mode) { (p.threatV ??= v()).copy(H); if (d.s) { p.wait = Math.max(p.wait, 1.2); p.turnTo = Math.atan2(-(H.x - p.pos.x), -(H.z - p.pos.z)); p.lookT = Math.min(p.lookT, 0); } } } else d.seen = Math.max(0, d.seen - dt * .5);
    if (settings.foes === 'off') { if (eye && d.seen > .6 && !d.s) { d.s = 1; d.t = 0; this.say(eye, 'warn'); } if (!inn && d.s && d.t > 10) d.s = 0; return; }
    if (eye && armed && d.seen > .7 && (d.s || best < 9)) return this.alarm(d, eye, 'gun');
    if (d.s === 0) { if (eye && d.seen > .5) { d.s = 1; d.t = 0; this.say(eye, 'warn'); eye.arm(eye.arms[1], 'reach', .8, 5); (eye.reachAt ??= v()).copy(H).setY(H.y - .25); eye.arms[1].until = now + 1.1; } else if (inn && now > (d.chat ?? 0) && men.length) { d.chat = now + rnd(14, 30); const p = any(men); if (p.pos.distanceTo(H) < 11 && !p.nerve.mode) this.say(p, 'idle'); } return; }
    if (!inn) { if (d.t > 1.2 && d.told !== 1) { d.told = 1; const p = men.reduce((a, b) => !a || b.pos.distanceTo(H) < a.pos.distanceTo(H) ? b : a, null); if (p && p.pos.distanceTo(H) < 12 && !p.nerve.scared) this.say(p, 'go'); } if (d.t > 25) { d.s = 0; d.told = 0; d.seen = 0; } return; }
    if (d.s === 1 && eye && d.t > 5.5) { d.s = 2; d.t = 0; d.told = 0; this.say(eye, 'last'); } else if (d.s === 2 && eye && d.t > 4.5) this.alarm(d, eye);
  }
  /** as many at once as the place can muster; the rest wait their turn behind something */
  war(d, dt, men, H, far) {
    const g = this.game, now = g.time, at = men.filter(p => p.foe.on), most = [0, 2, 3, 4][d.G.level]; d.hot += dt; if (far > 15) { for (const p of at) p.foe.stop(45); if ((d.cool = (d.cool ?? 0) + dt) > 20) { d.s = 0; d.seen = 0; d.cool = 0; } return; } d.cool = 0;
    if ((d.next -= dt) < 0) { d.next = rnd(.35, .9); if (at.length < most) { const p = men.filter(p => !p.foe.on && !p.beaten && !p.nerve.scared).sort((a, b) => (a === d.first ? -1 : b === d.first ? 1 : 0) || a.pos.distanceTo(H) - b.pos.distanceTo(H))[0]; if (p && this.join(p) && Math.random() < .5) this.say(p, 'fight'); } }
    /* over: nobody left who wants to */ if (d.beat || d.hot < 2 || at.length || men.some(p => !p.beaten && !p.nerve.scared && now >= p.foe.calmTill) || d.men.some(p => p?.duty && !p.up && p.hp > 0 && p.state !== 'gone' && !p.beaten)) return; if (settings.foes === 'off') return; d.beat = true; this.won(d);
  }
  won(d) { const g = this.game; d.got.done++; this.save(); g.sound.play('job-done', g.body.head, .45); g.hud.note(`${d.name} is ${d.who?.size ? 'yours together' : 'yours'} for now`); }
}
const area = (Z, p) => { const [a, b, c, d] = Z.find(([a, b, c, d]) => p.x > a && p.x < b && p.z > c && p.z < d) ?? Z[0]; return [a + .4, b - .4, c + .4, d - .4]; };
const LOOKS = {}, busy = new Set();
/** their clothes are only fetched when you come near a place they hold */
function fetchLook(g, n) { if (busy.has(n)) return; busy.add(n); Look.later(g.base ?? 'assets/', n).then(l => { LOOKS[n] = l; }).catch(e => { console.warn('look', n, e.message); setTimeout(() => busy.delete(n), 8000); }); }
/** puts a thing down the way somebody would: guns on their side or upright in the rack, packets and bundles flat, a watch on its strap */
export function lay(it, s) {
  const form = it.good && it.good.form; if (s.rack) E.set(it.kind === 'melee' ? 0 : Math.PI / 2, 0, 0); else if (it.kind === 'weapon') E.set(0, 0, Math.PI / 2); else if (it.kind === 'melee') E.set(it.id === 'knife' ? Math.PI / 2 : 0, 0, it.id === 'knife' ? 0 : Math.PI / 2); else if (it.kind === 'cash' || /notes|neck|packet|wallet|^box/.test(form)) E.set(-Math.PI / 2, 0, 0); else E.set(0, 0, 0); Q.setFromEuler(E).premultiply(new THREE.Quaternion().setFromAxisAngle(V.set(0, 1, 0), s.yaw));
  it.place(M.compose(V.set(0, 0, 0), Q, ONE)); B.makeEmpty(); if (it.good) { const [a, b, c] = SHAPES[form].size; B.setFromCenterAndSize(V.set(0, 0, 0), W.set(a, b, c)).applyMatrix4(it.root.matrixWorld); } else it.root.traverseVisible(o => { if (o.isMesh && o.geometry.attributes.position) { o.geometry.computeBoundingBox(); B.union(B2.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } });
  B.getCenter(C); it.place(M.compose(V.set(s.p[0] - C.x, s.p[1] - B.min.y + .001, s.p[2] - C.z), Q, ONE)); it.pos?.copy(it.root.position); it.quat?.copy(it.root.quaternion); if (it.body) it.game.physics.take(it.body);
}
