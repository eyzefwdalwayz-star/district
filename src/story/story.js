// The story as you play it: rings you up, keeps the next step in view, puts the people and the papers where they belong, and pays.
// What it is about stands in script.js; here is only how it runs. Everybody plays their own.
import * as THREE from 'three';
import { Look } from '../people/figure.js';
import { settings } from '../core/settings.js';
import { CAST, CHAPTERS, STEPS, has } from './script.js';

const KEY = 'district.story', V = new THREE.Vector3(), GARAGE = [10.4, 35.6, 254.4, 275.6], NAME = { pickup: 'pickup', coupe: 'convertible' }, any = l => l[Math.random() * l.length | 0], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const line = s => 1.7 + s.length * .062;
export class Story {
  constructor(game) {
    this.game = game; this.who = {}; this.looks = {}; this.t = 0; this.auto = !globalThis.testing; this.load(); this.wait = 6; for (const c of ['dee', 'fitch']) if (this.met.includes(c)) game.phone.know(this.contact(c));
  }
  // ---------- kept between visits
  load() { let k = {}; try { k = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* a private window has no storage */ } this.n = Number.isInteger(k.n) ? Math.min(STEPS.length, Math.max(0, k.n)) : 0; this.rung = !!k.rung; this.since = +k.since || 0; this.met = Array.isArray(k.met) ? k.met.filter(i => CAST[i]) : []; this.order = NAME[k.order] ? k.order : null; this.orders = k.orders | 0; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ n: this.n, rung: this.rung, since: this.since, met: this.met, order: this.order, orders: this.orders })); } catch { /* full */ } }
  reset() { this.drop(); this.game.phone.inc = null; this.n = 0; this.rung = false; this.since = 0; this.met = []; this.order = null; this.orders = 0; this.wait = 6; this.titled = null; this.game.phone.forget(); this.save(); }
  get step() { return this.on ? STEPS[this.n] ?? null : null; }
  /** a headset is on, and the story is not switched off */
  get on() { return settings.story && this.auto; }
  get over() { return this.n >= STEPS.length; }
  // ---------- what the rest of the game shows
  /** the line on your view and on the first page of the phone */
  get goal() {
    const s = this.step, g = this.game; if (g.phone.inc && this.on) return { top: 'Incoming call', text: `${g.phone.inc.from} is calling`, hint: 'Grab the phone on the front of your belt', at: null }; if (s && this.rung) return { top: `${s.ch + 1}  ${CHAPTERS[s.ch]}`, text: s.goal, hint: s.hint ?? '', at: this.at };
    if (this.order && this.on) return { top: 'Fitch', text: `Bring Fitch a ${NAME[this.order]}`, hint: 'Any parked one. Lose the police first', at: this.carAt(this.order) }; return null;
  }
  get at() { const s = this.step, a = s?.at; return !a ? null : typeof a === 'string' ? this.who[a]?.shown ? this.who[a].pos : CAST[a] : a(this.game, this); }
  marks() { const a = this.goal?.at; return a ? [[25, a.x, a.z, .021, true]] : []; }
  get card() { const o = this.goal; return o && !this.game.phone.inc ? [o.top, o.text, o.hint, 'map', 25] : null; }
  // ---------- papers lying in the places of the crews
  /** what this place has to hold for you right now */
  wants(id) { const s = this.step; return s?.den === id && this.rung && !has(this.game, s.item) ? 'good:' + s.item : null; }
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
  contact(id) { const c = CAST[id]; return { n: c.name, what: id === 'dee' ? 'What she hears' : 'Cars nobody sells', talk: (g, ph, say) => id === 'dee' ? this.dee(ph, say) : this.fitch(ph, say) }; }
  dee(ph, say) {
    const g = this.game, s = this.step; if (s) { const a = this.at, L = [['Got it', () => ph.hang()]]; if (a) L.unshift(['Show me where', () => { ph.mark(a.x, a.z, null); ph.marker.n = null; ph.call = null; ph.go('map'); }]); return say(`${s.goal}. ${s.hint ?? 'I’ll be waiting'}. You can do this.`, L); }
    const { best, d } = this.tip(); if (!best) return say('Nothing worth your while tonight. They all moved their things. Try me again in an hour.', [['All right', () => ph.hang()]]); say(`People talk. ${best} is ${d > 1500 ? 'full to the roof' : d > 600 ? 'worth a visit' : 'nearly empty, but not quite'} right now. You didn’t hear it from me.`, [['Show me where', () => { const p = this.tip(); ph.mark(p.at.x, p.at.z, null); ph.marker.n = p.best; ph.call = null; ph.go('map'); }], ['Not tonight', () => ph.hang()]]); void g;
  }
  /** which crew has the most lying about today */
  tip() { let best = null, d = 0, at = null; for (const o of this.game.raid.dens) { const q = this.game.raid.left(o); if (q.sum > d) { d = q.sum; best = o.name; at = q.at; } } return { best, d, at }; }
  fitch(ph, say) {
    if (this.step?.id === 'truck') return say('A pickup. Four wheels and a bed. How hard can it be?', [['On my way', () => ph.hang()]]); if (this.order) return say(`Still waiting for that ${NAME[this.order]}.`, [['It’s coming', () => ph.hang()], ['Forget it', () => { this.order = null; this.save(); ph.hang(); }]]);
    const k = Math.random() < .5 ? 'pickup' : 'coupe', pay = this.price(k); say(`I could use a ${NAME[k]}. $${pay} if it still looks like one. Into the garage, no police behind you.`, [['I’ll get you one', () => { this.order = k; this.save(); ph.hang(); this.game.hud.note(`Bring Fitch a ${NAME[k]}`); }], ['Not now', () => ph.hang()]]);
  }
  price(k) { return (k === 'pickup' ? 150 : 120) + Math.min(100, this.orders * 10); }
  meet(id) { if (this.met.includes(id)) return; this.met.push(id); this.game.phone.know(this.contact(id)); }
  // ---------- the people
  /** who has to stand there now, close enough to you to matter */
  people(dt) {
    const g = this.game, H = g.body.head, s = this.step, want = new Set(this.met.filter(i => i !== 'theo' || this.over)); if (s?.meet && this.rung) { want.add(s.at); for (const w of s.with ?? []) want.add(w); } if (!this.on) want.clear();
    for (const id in CAST) {
      const c = CAST[id], d = Math.hypot(c.x - H.x, c.z - H.z), p = this.who[id]; if (p?.duty) { const away = flat(p.pos, H); if (!want.has(id) && away > 24 || d > 86 && away > 40 || p.state === 'gone' || !p.up && away > 45) { p.duty = false; p.reset(); g.people.count(); } continue; }
      if (!want.has(id) || d > 74) continue; if (p) { p.duty = true; g.people.count(); p.reset(); p.fadeIn = 1; continue; } if (this.looks[id] === undefined) { this.looks[id] = null; Look.load(g.base ?? 'assets/', id).then(l => { this.looks[id] = l; }).catch(e => { console.warn('look', id, e.message); setTimeout(() => { this.looks[id] = undefined; }, 8000); }); }
      if (!this.looks[id]) continue; const q = this.who[id] = g.people.add({ x: c.x, z: c.z, yaw: c.yaw, zone: 'story', stay: true }, this.looks[id]); q.story = id; q.duty = true; g.people.count();
    }
    void dt;
  }
  calm(p) { return p?.shown && p.up && !p.grips.length && !p.nerve.scared && !p.foe.on && p.hp > 35; }
  face(p) { const H = this.game.body.head; p.wait = Math.max(p.wait, .6); p.turnTo = Math.atan2(p.pos.x - H.x, p.pos.z - H.z); }
  speak(p, s) { this.game.talk.say(p, s, line(s) + .3); if (Math.random() < .6) p.arm(p.arms[Math.random() * 2 | 0], 'reach', .55, 4); (p.reachAt ??= new THREE.Vector3()).copy(p.pos).setY(p.gy + 1.15).addScaledVector(V.subVectors(this.game.body.head, p.pos).setY(0).normalize(), .42); for (const a of p.arms) if (a.kind === 'reach') a.until = this.game.time + 1.2; }
  /** face to face: one line after the other, as long as you stay */
  talking(dt, s) {
    const H = this.game.body.head, lead = this.who[s.at]; if (!this.calm(lead) || (s.with ?? []).some(w => !this.calm(this.who[w]))) return false; const d = flat(lead.pos, H); if (d > 9) { this.k = this.k ?? 0; return false; } for (const w of [s.at, ...s.with ?? []]) this.face(this.who[w]); if (d > 4.6 || Math.abs(H.y - 1.4) > 1.6) return false;
    if ((this.next = (this.next ?? .5) - dt) > 0) return false; const k = this.k ?? 0; if (k >= s.meet.length) return true; const [w, l] = s.meet[k]; this.speak(this.who[w], l); this.k = k + 1; this.next = line(l); return false;
  }
  /** you just come by */
  greet() { const g = this.game, H = g.body.head; for (const id of this.met) { const p = this.who[id]; if (!this.calm(p) || this.step?.meet && this.step.at === id) continue; const d = flat(p.pos, H); if (d < 3.4) { this.face(p); if (g.time > (p.hiT ?? 0) && !g.talk.busy(p)) this.speak(p, any(CAST[id].hi)); p.hiT = g.time + 40; } } }
  // ---------- every frame
  /** nothing left lying about when it stops */
  drop() { for (const id in this.who) { const p = this.who[id]; if (p.duty) { p.duty = false; p.reset(); } } this.game.people.count(); this.k = this.next = undefined; }
  update(dt, there) {
    const g = this.game; if (!(dt > 0)) return; if (!this.on) { if (Object.values(this.who).some(p => p.duty)) this.drop(); g.phone.inc = null; return; } this.t -= dt; if (this.t < 0) { this.t = .5; this.people(.5); this.sweep(); this.greet(); if (this.order && !this.step?.id?.startsWith('truck') && this.brought(this.order)) this.paidFor(); }
    const s = this.step; if (!s || !there || g.fit.on || g.health.down) return; if (!this.rung) return this.ring(dt, s); if (this.titled !== s.ch) { this.titled = s.ch; g.hud.title(`Chapter ${s.ch + 1}`, CHAPTERS[s.ch]); }
    if (s.meet) { if (this.talking(dt, s)) this.finish(s); return; } if ((this.look = (this.look ?? 0) - dt) > 0) return; this.look = .3; if (s.item ? has(g, s.item) : s.done(g, this)) this.finish(s);
  }
  /** first somebody rings. Not while you are busy staying alive, and not for something you did long ago */
  ring(dt, s) {
    const g = this.game, go = () => { this.rung = true; this.since = Date.now(); this.k = this.next = undefined; if (s.call) this.meet(s.call[0]); this.save(); g.raid.plant(); if (s.at) { const a = this.at; void a; } }; if (g.phone.inc || g.phone.call?.story) return; if (!s.call) return go();
    if ((this.wait -= dt) > 0 || g.law?.stars || g.chat.call || g.phone.call) return; const [who, ...L] = s.call; g.phone.callIn(CAST[who].name, L, go);
  }
  finish(s) {
    const g = this.game; if (s.meet) this.meet(s.at); for (const w of s.with ?? []) this.meet(w); this.n++; this.rung = false; this.wait = 9; this.k = this.next = undefined; this.save(); if (s.pay) { g.wallet.add(s.pay[0], false, s.pay[1]); g.sound.play('bills', g.body.head, .7); } g.sound.play('job-done', g.body.head, .6); for (const h of Object.values(g.hands)) h.input.buzz(.4, 90); g.hud.note(s.pay ? `${s.pay[1]}: +$${s.pay[0].toLocaleString('en-US')}` : 'Done'); if (s.after) { this.meet(s.after[0]); g.phone.message(CAST[s.after[0]].name, s.after[1]); } if (this.over) { setTimeout(() => g.hud.title('The End', 'Lake City is home'), 5000); setTimeout(() => g.phone.message('Dee Marlow', 'Call me any time you want to know which crew is worth a visit. Fitch always needs cars. And come by the park!'), 14000); }
  }
  paidFor() { const g = this.game, n = Math.max(40, this.price(this.order) - this.dents * 8); this.order = null; this.orders++; this.save(); g.wallet.add(n, false, 'Fitch'); g.sound.play('bills', g.body.head, .7); g.sound.play('job-done', g.body.head, .5); g.hud.note(`Fitch: +$${n}`); }
}
