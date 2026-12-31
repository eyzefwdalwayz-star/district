// The police that are after somebody else. Whoever is wanted works out what their own police do; everybody near sees the same cars and officers, can be hit by their bullets, and gets in trouble for hitting them.
import * as THREE from 'three';
import { Patrol } from '../law/patrol.js';
import { WEAPONS } from '../weapons/defs.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), A = v(), Q = new THREE.Quaternion(), r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000, num = x => typeof x === 'number' && isFinite(x), all = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(num), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), FAR = 170, LOST = 2500;
export class Watch {
  constructor(online) { this.o = online; this.game = online.game; this.men = []; this.cars = []; this.t = 0; this.over = 0; this.src = 0; this.last = 0; this.heard = 0; this.told = []; this.near = []; }
  get squad() { return this.game.law?.cars.flatMap(c => c.crew) ?? []; }
  // ---------- yours, told to the others
  tell() {
    const L = this.game.law, on = L.cars.some(c => c.duty); if (!on && this.over <= 0) return; this.over = on ? 4 : this.over - 1; const H = this.game.body.head, T = this.o.turf; this.near = [...this.o.players.values()].filter(p => p.who && Math.hypot(p.who.now.h.x - H.x, p.who.now.h.z - H.z) < FAR).map(p => p.id); if (!this.near.length) return;
    const cars = L.cars.flatMap((c, i) => { if (!c.duty || c.car.yours || c.car.net) return []; const s = c.car.move; return [[i, r3(s.x), r3(s.y), r3(s.z), r3(s.yaw), r3(s.pitch), r3(s.roll), r2(s.u), r3(s.turn ?? 0), Math.round(s.rpm ?? 0), s.gear ?? 0, r2(c.car.steer ?? 0), L.heat > 0 ? L.stars >= 2 && !c.there && c.man && c.car.speed > 1.5 ? 2 : L.stars >= 2 || c.there ? 1 : 0 : 0]]; });
    const m = ['v', Math.round(performance.now()), L.stars, cars, this.squad.flatMap((p, i) => p.duty ? [T.one(p, i)] : [])], left = this.o.voice.fast(JSON.stringify(m), this.near); if (left.length && ((this.odd = !this.odd) || !on)) for (const id of left) this.o.send(m, id);
  }
  /** one of yours fired: the bullet is there for them too */
  shot(p, m) { const i = this.squad.indexOf(p); if (i >= 0) for (const id of this.near) this.o.send(['vf', i, ...m], id); }
  /** somebody hit one of yours */
  struck(p, L) { if (!Array.isArray(L)) return; const S = this.squad; for (const x of L.slice(0, 24)) { const q = S[x?.[0]]; if (!q?.duty) continue; this.o.turf.hit(q, p, x); q.prey = null; } }
  // ---------- somebody else's
  /** four officers and two cars, made the first time they are needed, one a frame */
  build() {
    const g = this.game, P = g.people; if (this.men.length < 4) { const i = this.men.length, f = P.force[i], p = P.add({ ...f.place, zone: 'net' }, f.look); p.squad = true; p.duty = false; p.guest = i; p.aboard.mind = () => { p.aboard.hands = 0; p.aboard.arms(); }; this.men.push(p); return false; }
    if (this.cars.length < 2) { const i = this.cars.length, law = { game: g, heat: 0, stars: 0, know: (...a) => g.law.know(...a), officers: [] }, c = new Patrol(law, i, this.men.slice(i * 2, i * 2 + 2)); this.cars.push(Object.assign(c, { on_: false, now_: null })); return false; } return true;
  }
  news(id, m) {
    const g = this.game, now = performance.now(), who = this.o.players.get(id)?.who; if (!who || !num(m[1]) || !Array.isArray(m[3]) || !Array.isArray(m[4]) || g.range.hall) return;
    if (this.src && this.src !== id && now - this.heard < LOST) { const s = this.o.players.get(this.src)?.who, H = g.body.head; if (s && s.now.h.distanceTo(H) < who.now.h.distanceTo(H) + 12) return; } if (this.src !== id) { if (!m[4].length && !m[3].length) return; this.clear(); this.src = id; this.last = 0; } if (m[1] <= this.last) return; if (!this.ready) { this.heard = now; this.want = true; return; }
    const dt = this.last ? clamp((m[1] - this.last) / 1000, .02, 1) : 0; this.last = m[1]; this.heard = now; const here = new Set(), T = this.o.turf;
    for (const x of m[3].slice(0, 2)) { if (!all(x, 13) || !this.cars[x[0]] || Math.abs(x[1]) > 400 || Math.abs(x[3]) > 400) continue; const c = this.cars[x[0]], o = c.now_; here.add(c); c.lit = x[12]; if (!c.on_) { this.show(c, x); continue; } if (dt) { o.vx += ((x[1] - o.s[1]) / dt - o.vx) * .6; o.vz += ((x[3] - o.s[3]) / dt - o.vz) * .6; } o.s = x; o.at = now; } for (const c of this.cars) if (c.on_ && !here.has(c)) this.hide(c);
    const men = new Set(); for (const x of m[4].slice(0, 4)) { const p = this.men[x?.[0]]; if (!p || !all(x, 6)) continue; men.add(p); if (!p.duty) { if (x[4] & 64) continue; p.duty = true; g.people.count(); p.fadeIn = 0; p.fig.U.uFade.value = 1; T.bind(p); } T.feed(p, x, dt, now); } for (const p of this.men) if (p.duty && !men.has(p)) this.off(p);
  }
  show(c, x) { const g = this.game, k = c.car; c.on_ = true; c.now_ = { s: x, vx: 0, vz: 0, at: performance.now() }; const a = x.slice(0, 12); k.net = { cop: true, id: -1, name: '', now: { car: a }, car_: k }; k.root.visible = k.blob.visible = true; if (!g.garage.list.includes(k)) g.garage.list.push(k); k.move.put(x[1], x[3], x[4]); k.place(0); }
  hide(c) { if (!c.on_) return; c.on_ = false; c.car.net = null; for (const p of c.crew) if (p.state === 'ride') { p.aboard.reset(); p.state = 'up'; if (p.far) p.far.first = true; } c.shine(1, 0, false); c.hide(); }
  off(p) { this.o.turf.free(p); if (p.state === 'ride') { p.aboard.reset(); p.state = 'up'; } p.duty = false; this.game.people.count(); }
  clear() { for (const p of this.men) if (p.duty) this.off(p); for (const c of this.cars) this.hide(c); this.src = 0; }
  fired(id, m) { if (id === this.src) this.o.turf.flash(this.men[m[1]], m[2], m[3]); }
  /** in the car or out of it */
  seat(p, on) { const c = this.cars[p.guest >> 1]; if (on && p.state !== 'ride') { if (c?.on_ && p.state === 'up') p.aboard.sit(c.car, p.guest & 1); } else if (!on && p.state === 'ride') { p.aboard.reset(); p.state = 'up'; p.far.first = true; } }
  // ---------- a frame
  update(real) {
    if (this.want && !this.ready && this.build()) { this.ready = true; this.last = 0; } if (this.told.length && this.src) this.o.send(['vh', this.told.splice(0).slice(0, 24)], this.src); else this.told.length = 0;
    if ((this.t -= real) <= 0) { this.t = .1; this.tell(); } const now = performance.now(); if (this.src && now - this.heard > LOST) this.clear();
    for (const c of this.cars) { if (!c.on_) continue; const o = c.now_, s = o.s, a = c.car.net.now.car, age = clamp((now - o.at) / 1000, 0, .3), e = ease(11, real), x = s[1] + o.vx * age, z = s[3] + o.vz * age, far = Math.hypot(x - a[1], z - a[3]) > 9; const k = far ? 1 : e; a[1] += (x - a[1]) * k; a[2] += (s[2] - a[2]) * k; a[3] += (z - a[3]) * k; a[4] += wrap(s[4] - a[4]) * k; for (const i of [5, 6, 7, 8, 9, 11]) a[i] += (s[i] - a[i]) * k; a[10] = s[10]; c.shine(real, c.lit > 0 ? 1 : 0, c.lit === 2); const d = c.car.root.position.distanceTo(this.game.body.head); for (const m of c.signs) m.visible = d < 34; }
  }
}
