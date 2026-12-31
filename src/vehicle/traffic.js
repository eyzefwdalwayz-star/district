// People on their way somewhere: cars that keep to their lane, stop at the signs, wait for each other and for you, and drive off fast when there is trouble. They come and go where you are not looking.
import { reach } from '../core/sight.js';
import * as THREE from 'three';
import { Car } from './car.js';
import { Driver } from './driver.js';
import { TRUCK } from './spec.js';
import { load } from '../core/pace.js';
import { LANES } from './roads.js';
import { settings } from '../core/settings.js';
import { clamp } from '../core/spring.js';
import { GANGS } from '../city/gangs.js';

const G = new THREE.Vector3(), V = new THREE.Vector3(), AWAY = { x: 40, z: -240, yaw: 0 }, rnd = (a, b) => a + Math.random() * (b - a), PAINT = [['#8c2f2a', 'SOLANO'], ['#d6d2c4', 'MERIDIAN'], ['#38546b', 'SOLANO'], ['#4d5a48', 'HOLLIS', TRUCK], ['#26282d', 'MERIDIAN'], ['#a58a52', 'SOLANO']];
class Commuter extends Driver {
  constructor(traffic, i, p) { const g = traffic.game, car = new Car(g, g.range.lot, { paint: PAINT[i % PAINT.length][0], name: PAINT[i % PAINT.length][1], at: { ...AWAY, x: AWAY.x + i * 8 } }, PAINT[i % PAINT.length][2]); super(car, g.garage); car.light = .7; if (g.parked) car.tiny(g.parked[car.spec === TRUCK || PAINT[i % PAINT.length][2] === TRUCK ? 'pickup' : 'coupe'][2]); this.i = i; this.p = p; this.lane = LANES[i % LANES.length]; this.duty = false; this.late = rnd(1, 3) + i * 2; this.hide(); }
  reset() { super.reset(); this.k = 0; this.waitT = 0; this.past = -1; this.patience = 0; this.stuck = 0; this.gone = 0; }
  get hunting() { return false; }
  get over() { return super.over; }
  // ---------- there or not
  hide() { const c = this.car, L = this.garage.list, i = L.indexOf(c); this.duty = false; c.root.visible = c.blob.visible = false; if (i >= 0) L.splice(i, 1); c.crew[0] = null; c.parking = { ...AWAY, x: AWAY.x + this.i * 8 }; c.home(); for (const k in c.loops ?? {}) { c.loops[k]?.stop(); c.loops[k] = null; } this.p.duty = false; if (this.p.shown) this.p.reset(); this.reset(); this.late = rnd(3, 9); }
  /** nobody sees it from where you are: far off, or something in between */
  secret(x, z, far = 34) { const g = this.game, H = g.body.head, e = g.headM.elements, dx = x - H.x, dz = z - H.z, d = Math.hypot(dx, dz); if (d < far) return false; if (d > reach('car')) return true; V.set(dx, .9 - H.y, dz); const l = V.length(); if (g.physics.cast(H.clone(), V.divideScalar(l).clone(), l - 3)) return true; return d > 60 && -(dx * e[8] + dz * e[10]) < .1 * d; }
  arrive() {
    const g = this.game, H = g.body.head, by = LANES.filter(l => l.P.some((p, i) => i % 8 === 0 && Math.hypot(p[0] - H.x, p[1] - H.z) < 110)); this.lane = by[Math.random() * by.length | 0] ?? LANES[0]; const P = this.lane.P, c = this.car; for (let n = 0; n < 14; n++) { const k = Math.random() * P.length | 0, [x, z] = P[k], d = Math.hypot(x - H.x, z - H.z); if (d > 125 || !this.secret(x, z, 42) || g.garage.list.some(o => Math.hypot(o.move.x - x, o.move.z - z) < 13)) continue; const q = P[(k + 2) % P.length];
      this.reset(); this.duty = true; this.k = k; c.parking = { x, z, yaw: Math.atan2(-(q[0] - x), -(q[1] - z)) }; c.home(); c.root.visible = c.blob.visible = true; g.garage.list.push(c); this.p.duty = true; this.p.hp = 100; g.people.count(); this.p.reset(); this.p.aboard.sit(c, 0); this.p.fadeIn = 0; this.p.fig.U.uFade.value = 1; this.mode = 'round'; c.move.u = 6; this.errand(); return true; } return false;
  }
  /** some of them have business with one of the crews: they pull up at the curb, wait for somebody, and go */
  errand(sure) { this.visit = null; const H = this.game.body.head; for (const id in GANGS) { const q = GANGS[id].curb; if (!q || Math.hypot(q[0] - H.x, q[1] - H.z) > 75 || !sure && Math.random() > .6) continue; let k = -1, b = 6; this.lane.P.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < b) { b = d; k = i; } }); if (k >= 0) { this.visit = { id, k, t: rnd(12, 24) }; return; } } }
  tick(dt, wanted) {
    if (this.loan) return; /* another player took it */
    if (!this.duty) { if (wanted && (this.late -= dt) < 0 && !this.arrive()) this.late = .7; return; } const c = this.car, s = c.move, H = this.game.body.head, p = this.p, d = Math.hypot(s.x - H.x, s.z - H.z); if (c.yours) { this.gone = 0; return; }
    if (p.state !== 'ride' && p.shown && p.state !== 'gone' && !p.grips.length && this.secret(p.pos.x, p.pos.z, 26)) p.vanish(); const left = this.man ? !wanted || d > 135 : p.state === 'gone' && d > 45; this.gone = left && this.secret(s.x, s.z) ? this.gone + dt : 0; if (this.gone > 1.5) this.hide();
  }
  // ---------- how they drive
  anger() { if (this.mode === 'flee' || !this.man) return; this.set('flee'); this.rest = rnd(14, 22); this.p.people.voice.say(this.p, 'effort', .6); }
  halt() {}
  want(dt) {
    const c = this.car, s = c.move, { P, stops } = this.lane, n = P.length; if (this.mode === 'wait' || this.mode === 'halt') this.mode = 'round'; const flee = this.mode === 'flee'; if (flee && this.t > this.rest) { this.set('round'); this.angry = 0; }
    /* where along the lane it is: only ever forward */ let b = 1e9, at = this.k; for (let j = -3; j < 26; j++) { const i = (this.k + j + n) % n, d = Math.hypot(P[i][0] - s.x, P[i][1] - s.z) + Math.abs(j) * .02; if (d < b) { b = d; at = i; } } if (b > 14) { b = 1e9; P.forEach((q, i) => { const d = Math.hypot(q[0] - s.x, q[1] - s.z); if (d < b) { b = d; at = i; } }); } this.k = at;
    let speed = flee ? Math.max(6.4, P[at][2] * 1.65) : P[at][2]; if (!flee) for (const q of stops) { const l = (q - at + n) % n; if (l > 26 || q === this.past) continue; speed = Math.min(speed, Math.sqrt(2 * 1.7 * Math.max(0, l - .3))); if (l < 1.6 && c.speed < .5 && (this.waitT += dt) > 1.3 && (this.waitT > 9 || this.clear(q))) { this.past = q; this.waitT = 0; } } if (this.past >= 0 && (at - this.past + n) % n > 12 && (at - this.past + n) % n < 60) this.past = -1;
    if (this.visit && !flee) { const o = this.visit, l = (o.k - at + n) % n; if (l < 30) speed = Math.min(speed, Math.sqrt(2 * 1.7 * Math.max(0, l - .3))); if (l < 1.8 && c.speed < .5) { if (!o.there) { o.there = true; c.honk = .18; } speed = 0; if ((o.t -= dt) < 0) this.visit = null; } }
    /* the car in front */ let gap = 99, them = null; for (const o of [...this.garage.list, ...this.game.bus?.bodies() ?? []]) { if (o === c) continue; const m = o.move, d = Math.hypot(m.x - s.x, m.z - s.z); if (d > 20) continue; for (let j = 2; j < 18; j++) { const q = P[(at + j) % n]; if (Math.hypot(q[0] - m.x, q[1] - m.z) < 1.55) { if (j < gap) { gap = j; them = o; } break; } } } if (them) { const v = Math.max(0, -(Math.sin(s.yaw) * them.vel.x + Math.cos(s.yaw) * them.vel.z)), room = gap - 5.9; if (v < .4 && c.speed < .5) this.patience += dt; else if (v > 1) this.patience = Math.max(0, this.patience - dt); /* somebody who does not move on: a horn, and then round them */ if (this.patience > 3 && !this.told) { this.told = true; c.honk = rnd(.25, .6); } if (this.patience < 6) speed = Math.min(speed, Math.max(0, room) * .8 + v); else speed = Math.min(speed, 3); } else { this.patience = Math.max(0, this.patience - dt * .4); this.told = false; }
    const far = 3.4 + c.speed * .5, g = P[(at + Math.round(far)) % n]; return [speed < .05 ? null : G.set(g[0], 0, g[1]), speed];
  }
  bounds() { return 99; }
  /** nobody coming across */
  clear(q) { const [x, z] = this.lane.P[(q + 9) % this.lane.P.length]; return !this.garage.list.some(o => o !== this.car && o.speed > 1 && Math.hypot(o.move.x - x, o.move.z - z) < 13 && (o.vel.x * (x - o.move.x) + o.vel.z * (z - o.move.z)) > 0); }
}
export class Traffic {
  constructor(game) { this.game = game; this.cars = game.people.motor.map((p, i) => new Commuter(this, i, p)); }
  update(dt) { if (dt <= 0) return; const g = this.game, H = g.body.head, out = H.z > 84 || H.x > 43 || H.x < -31, busy = g.law?.cars.filter(c => c.duty).length ?? 0, n = settings.traffic && !g.range.hall ? Math.max(2, Math.round(this.cars.length * load.people)) - busy : 0; this.cars.forEach((c, i) => c.tick(dt, out && i < n)); }
  reset() { for (const c of this.cars) if (c.duty && !c.car.yours) c.hide(); }
}
