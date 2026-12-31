// Every car there is. Bullets, people and the things on the ground ask here, and cars that meet each other are sorted out here.
import * as THREE from 'three';
import { Car } from './car.js';
import { Moto } from './moto.js';
import { TRUCK } from './spec.js';
import { Driver } from './driver.js';
import { Entry } from './entry.js';
import { clamp } from '../core/spring.js';
import { settings, onSetting } from '../core/settings.js';

const V = new THREE.Vector3(), W = new THREE.Vector3();
export class Garage {
  constructor(game, lot) {
    this.game = game; this.lot = lot; this.home = new Car(game, lot); this.rival = new Car(game, lot, { paint: '#24303f', name: 'MERIDIAN', at: { x: .4, z: 12.6, yaw: Math.PI } }); this.truck = new Car(game, lot, { paint: '#6f7f86', name: 'HOLLIS', at: { x: -2.75, z: 12.5, yaw: Math.PI } }, TRUCK); this.bike = new Moto(game, lot, { paint: '#15181c', at: { x: -5.9, z: 12.2, yaw: Math.PI - .12 } }); const E = Math.PI / 2; this.street = [['#7a2f28', 'SOLANO', -34.5, 109.6, -E], ['#b9b09a', 'MERIDIAN', 33, 99.62, E], ['#2f4a66', 'SOLANO', -21, 99.62, E], ['#3f5147', 'MERIDIAN', 46.5, 109.6, -E], ['#5b4a63', 'SOLANO', 67.3, 58, Math.PI], ['#8c8f8b', 'MERIDIAN', 78.8, 136.5, 0], ['#6b7a58', 'SOLANO', 13, 193, -E], ['#c2b48a', 'MERIDIAN', -44, 183, E], ['#7d3b3f', 'SOLANO', -63, 150, 0]].map(([paint, name, x, z, yaw]) => new Car(game, lot, { paint, name, at: { x, z, yaw } })); this.list = [this.home, this.rival, this.truck, this.bike, ...this.street]; this.near = this.home; this.crashT = 0; this.empty = 0; new Driver(this.rival, this); new Driver(this.truck, this); this.entry = new Entry(game, this);
    onSetting(k => { if (k === 'rivals') this.staff(); });
  }
  /** the car you sit in, or else the one next to you */
  get mine() { return this.near; }
  pick() { const H = this.game.body.head; let best = this.list.find(c => c.seated || c.seat.job); if (!best) { best = this.near; let d = best.root.position.distanceTo(H) - 1; for (const c of this.list) { const e = c.root.position.distanceTo(H); if (e < d) { d = e; best = c; } } } this.near = best; }
  // ---------- who sits in the other car
  staff() { const P = this.game.people, was = this.manned; P.count(settings.people); this.manned = settings.rivals !== 'off'; if (this.manned && !was) this.board(); }
  /** the crew arrives, with their car where it is parked. Not in front of your eyes, and never in a car you drive */
  board() { const c = this.rival; if (c.seated) return; c.home(); for (const p of this.game.people.crew) { p.reset(); p.aboard.sit(c, p.place.seat); } c.pilot.reset(); this.empty = 0; }
  reset() { for (const c of this.list) if (!c.yours) c.home(); if (this.manned) this.board(); }
  // ---------- a frame
  drive(dt, real) { this.pick(); for (const c of this.list) c.drive(dt, real); if (dt > 0) this.meet(dt); }
  update(dt, real) {
    this.pick(); this.entry.update(real); for (const c of this.list) c.update(dt, real); const c = this.rival, H = this.game.body.head; this.empty = this.manned && !c.seated && !c.crew[0] && !c.crew[1] && this.game.people.crew.every(p => p.state === 'gone' || p.hp <= 0 || p.up && !p.foe.on && !p.nerve.mode && !p.grips.length) ? this.empty + dt : 0; if (this.empty > 25 && H.distanceTo(c.root.position) > 14) this.board(); this.run(dt);
  }
  /** a car that does not stop for you */
  run(dt) { this.hurtT = (this.hurtT ?? 0) - dt; if (this.hurtT > 0 || this.list.some(c => c.yours)) return; const H = this.game.body.head; for (const c of this.list) { if (c.speed < 2.4 || c.net && !c.net.cop && (this.game.rank?.peace || c.net.now?.peace)) continue; V.copy(H).setY(.5).applyMatrix4(c.inv); if (Math.abs(V.x) > c.half[0] + .3 || Math.abs(V.z) > c.half[1] + .35) continue; this.hurtT = 1.2; this.game.health.hurt(10 + c.speed * 4.2, c.root.position, 'punch'); this.game.sound.play('car-knock', W.copy(H).setY(1), clamp(.3 + c.speed * .06), 1, 2); for (const h of Object.values(this.game.hands)) h.input.buzz(1, 120); c.move.u *= .85; } }
  /** a car is in somebody's way: p is pushed out */
  block(p, moving) { this.game.curb?.block(p); for (const c of this.list) c.block(p, moving); }
  round(p, w, not) { for (const c of this.list) if (c !== not) c.round(p, w); }
  /** the truck you stand in the back of */
  get deck() { return this.truck.bed.you ? this.truck.bed : null; }
  /** the first metal a shot meets; not = a car the shot starts in */
  cast(from, dir, far, not) { let best = null; for (const c of this.list) { if (c === not) continue; const h = c.cast(from, dir, best?.t ?? far); if (h) best = h; } return best; }
  pierce(from, dir, far, not) { for (const c of this.list) if (c !== not) c.pierce(from, dir, far); }
  rock(p, clear) { for (const c of this.list) { const d = c.root.position.distanceTo(p); if (d > 6.5) continue; const k = clamp(1 - (d - 1.2) / 5); if (d < 5.2 && c.panes) for (const s of ['L', 'R']) if (clear(c.panes[s].node.getWorldPosition(W)) || Math.random() < k * .5) c.shatter(s); c.rock(p, k); } }
  // ---------- metal on metal
  meet(dt) {
    this.crashT -= dt; const L = this.list; this.game.curb?.meet(L); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], h = overlap(a.move, b.move, a.half, b.half); if (!h) continue; const A = a.move, B = b.move, va = speed(A, V), vb = speed(B, W), vn = (va.x - vb.x) * h.nx + (va.z - vb.z) * h.nz, all = a.spec.mass + b.spec.mass, ka = b.spec.mass / all, kb = 1 - ka, d = h.d + .002; A.x += h.nx * d * ka; A.z += h.nz * d * ka; B.x -= h.nx * d * kb; B.z -= h.nz * d * kb; b.settle = a.settle = 1;
      if (vn < 0) { const J = -vn * 1.24; A.knock(h.nx * J * ka, h.nz * J * ka, h.px, h.pz); B.knock(-h.nx * J * kb, -h.nz * J * kb, h.px, h.pz); const hit = -vn; if (hit > .6 && this.crashT < 0) { this.crashT = .22; const at = V.set(h.px, .6 + A.y, h.pz).clone(); this.game.sound.play('car-crash', at, clamp(hit * .1, .14, 1), 1.1 - clamp(hit / 60, 0, .2), 2.5); for (const c of [a, b]) { c.shake(clamp(hit * .12, .2, 1), 90); if (!c.pilot?.on || c.bed) c.crewJolt(hit); } a.wrecked(hit * 2 * ka, h); b.wrecked(hit * 2 * kb, { nx: -h.nx, nz: -h.nz }); if (hit > 2) for (let k = 0; k < 4; k++) this.game.fx.impact({ point: at.clone().setY(at.y - .2 + k * .12), normal: W.set(h.nx * (k % 2 ? 1 : -1), .3, h.nz * (k % 2 ? 1 : -1)).normalize().clone() }, 'steel'); for (const c of [a, b]) c.pilot?.rammed(hit, c === a ? b : a); } }
      a.place(0); b.place(0);
    }
  }
}
const speed = (m, o) => o.set(-Math.sin(m.way) * m.u + m.px, 0, -Math.cos(m.way) * m.u + m.pz);
/** two cars as boxes: the shallowest way out for the first, and where they touch */
export function overlap(a, b, ha, hb) {
  const dx = a.x - b.x, dz = a.z - b.z; if (dx * dx + dz * dz > ((ha.r ??= Math.hypot(ha[0], ha[1])) + (hb.r ??= Math.hypot(hb[0], hb[1]))) ** 2) return null; const ax = m => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw); return [[c, -s], [s, c]]; }, A = ax(a), B = ax(b); let d = 1e9, nx = 0, nz = 0;
  for (const [ux, uz] of [...A, ...B]) { const p = dx * ux + dz * uz, r = (X, h) => h[0] * Math.abs(ux * X[0][0] + uz * X[0][1]) + h[1] * Math.abs(ux * X[1][0] + uz * X[1][1]), o = r(A, ha) + r(B, hb) - Math.abs(p); if (o <= 0) return null; if (o < d) { d = o; const g = Math.sign(p) || 1; nx = ux * g; nz = uz * g; } }
  const corner = (m, X, h, g) => { let x = m.x, z = m.z; for (let i = 0; i < 2; i++) { const k = (X[i][0] * nx + X[i][1] * nz) * g, s = Math.abs(k) < .08 ? 0 : Math.sign(k); x += X[i][0] * h[i] * s; z += X[i][1] * h[i] * s; } return [x, z]; }, p = corner(a, A, ha, -1), q = corner(b, B, hb, 1); return { d, nx, nz, px: (p[0] + q[0]) / 2, pz: (p[1] + q[1]) / 2 };
}
