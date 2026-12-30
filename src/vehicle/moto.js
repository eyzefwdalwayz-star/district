// The motorcycle: a leg on each side, both hands on the bars, and you lean to turn. The bike rolls under you, the horizon stays level.
import * as THREE from 'three';
import { Vehicle } from './vehicle.js';
import { Bike } from './handling.js';
import { BIKE } from './spec.js';
import { Dial } from './dash.js';
import { Fixture } from './fixtures.js';
import { clamp, ease, smooth } from '../core/spring.js';

const v3 = () => new THREE.Vector3(), [V, W, C] = [v3(), v3(), v3()], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), RAKE = 29 * Math.PI / 180, AXIS = new THREE.Vector3(0, Math.cos(RAKE), Math.sin(RAKE)), BACK = Math.PI / 6;
/** one end of the handlebar */
class Bar extends Fixture {
  constructor(car, side, parent, at) {
    super(car.game, 'bar', 'bar', parent, .15); this.car = car; this.side = side; this.helm = true; const left = side === 'left'; this.root.position.copy(at); this.root.rotation.y = left ? BACK : -BACK; if (left) this.parts.grip.scale.x = -1; this.handle(side, car.game.assets.grips.bar.main, { ok: s => s === side && (car.seated || car.free && !car.game.fleet?.why(car)) });
  }
  onGrab(hand) { this.car.took(hand, this); }
  onLetGo() { this.car.zero = null; }
}
export class Moto extends Vehicle {
  constructor(game, lot, look = {}) {
    super(game, lot, BIKE, Bike, { name: 'VESPER', ...look }); const P = this.parts, at = this.at; this.crew = [null]; this.frame = new THREE.Matrix4(); this.inner = new THREE.Matrix4(); this.place_ = new THREE.Matrix4(); this.by = { lean: 0, bar: 0, ridden: false }; this.neutral = 0; this.zero = null;
    // the front end turns as one: fork, dials, disc, wheel and both bars
    const f = this.fork = new THREE.Group(); f.position.copy(at.head); this.root.add(f); this.root.updateMatrixWorld(true); f.attach(P.fork); f.attach(P.dials);
    this.wheels = [['wheel', at.wheel0], ['wheelR', at.wheel1]].map(([k, p]) => { const g = this.roll(k, p); this.root.add(g); return g; }); for (const k of ['wheel', 'wheelR']) { P[k].removeFromParent(); P[k + 'Lo'].removeFromParent(); } this.root.updateMatrixWorld(true); this.axle = [at.wheel0.clone(), at.wheel1.clone()]; f.attach(this.wheels[0]); this.wheels[0].userData.y = this.wheels[0].position.y; P.disc.position.set(0, 0, 0); this.wheels[0].add(P.disc);
    this.bars = { left: new Bar(this, 'left', f, at.barL.clone().sub(at.head)), right: new Bar(this, 'right', f, at.barR.clone().sub(at.head)) }; this.dash = new Dial(this, f, at.dial.clone().sub(at.head)); this.fine = [P.body, P.stand, P.fork, P.dials, P.disc, this.bars.left.root, this.bars.right.root, this.dash.mesh]; this.kick = 0; this.home();
  }
  hub(i) { return this.axle[i]; }
  get steer() { return this.by; }
  get open() { return 1; }
  /** nobody is on it, and it is not rolling away */
  get free() { return !this.seated && !this.seat.job && this.speed < 1; }
  get fallen() { return !!this.move.fallen; }
  fresh() { this.by.lean = this.by.bar = 0; this.by.ridden = false; this.move.lean = this.spec.stand; this.move.vl = 0; this.move.turn = .42; this.move.fallen = 0; this.lift = 0; this.kick = 0; }
  sat(on) { super.sat(on); this.by.ridden = on; this.neutral = 0; this.zero = null; this.by.lean = this.by.bar = 0; if (on) this.dash.wake(); else this.move.turn = 0; }
  /** a hand on the bars: beside it that puts you on, and one that lies down comes up with the hand */
  took(hand) { this.zero = null; if (this.seated) return; if (!this.fallen) { this.game.garage.entry.start(this); } else hand.input.buzz(.4, 30); }
  /** stands it up again by itself */
  raise() { if (this.fallen) this.lift = 1; }
  // ---------- you
  /** where your head is and what your hands do become lean and bar */
  pedals(dt) {
    this.feet(dt); const g = this.game, e = g.headL.elements, L = this.bars.left.holds.left, R = this.bars.right.holds.right; V.copy(g.body.head).applyMatrix4(this.inner); const x = V.x - this.neutral, roll = e[1]; if (Math.abs(x) < .06 && Math.abs(this.move.lean) < .06 && this.speed > 3) this.neutral += x * ease(.06, dt);
    let lean = clamp(-(Math.abs(x) < .025 ? 0 : x - Math.sign(x) * .025) / .2 + (Math.abs(roll) < .06 ? 0 : roll - Math.sign(roll) * .06) * 1.1, -1, 1); const s = g.hands.left.input, one = g.hands.right.input; for (const i of [s, one]) if (i.on && Math.abs(i.x) > Math.abs(i.y)) lean = clamp(lean - i.x * .85, -1, 1);
    let bar = 0; if (L || R) { const p = h => W.copy(g.hands[h].palmOf()).applyMatrix4(this.inner); let a; if (L && R) { p('left'); const lx = W.x, lz = W.z; p('right'); a = Math.atan2(-(W.z - lz), W.x - lx); } else { const h = L ? 'left' : 'right', k = L ? -1 : 1; p(h); a = Math.atan2(-(W.z + .47) * k, W.x * k); } const n = L && R ? 2 : L ? 1 : 3; if (this.zero === null || this.zeroN !== n) { this.zero = a; this.zeroN = n; } if (this.speed > 5) this.zero += (a - this.zero) * ease(.12, dt); bar = clamp(Math.atan2(Math.sin(a - this.zero), Math.cos(a - this.zero)) * 1.15, -.9, .9); }
    this.by.lean += (lean - this.by.lean) * ease(14, dt); this.by.bar += (bar - this.by.bar) * ease(16, dt); for (const [k, h] of [['left', L], ['right', R]]) if (h && this.bars[k].palmAt(h, k, C).distanceTo(g.hands[k].palmOf()) > .55) g.hands[k].drop();
  }
  getOut() { if (this.speed > .6 || this.seat.job || this.game.garage.entry.way) return; const i = this.game.hands.left.input; this.armed = this.armed && i.on && Math.abs(i.x) > .7 && Math.abs(i.x) > Math.abs(i.y) * 1.6; }
  /** too hard into something: off you go, and it lies on its side */
  wrecked(hit, h) {
    const s = this.move; if (this.fallen || hit < (this.seated ? 6.2 : 1.6)) return; const c = Math.cos(s.yaw), n = Math.sin(s.yaw); s.fallen = h ? Math.sign(-(h.nx * c - h.nz * n)) || 1 : Math.random() < .5 ? 1 : -1; s.vl = s.fallen * .8; s.kick += (Math.random() - .5) * 2; this.lift = 0; this.settle = 6; this.sound('car-crash', .7, 1.2); if (!this.seated) return;
    this.game.health.hurt(Math.min(46, 6 + hit * 2.6), this.root.position, 'punch'); if (this.game.health.down) return; const f = new THREE.Vector3(-Math.sin(s.way), 0, -Math.cos(s.way)), at = [1.6, 1.1, .5].flatMap(k => [[-f.x * k - f.z * 1.1, -f.z * k + f.x * 1.1], [-f.x * k + f.z * 1.1, -f.z * k - f.x * 1.1]]).map(([x, z]) => new THREE.Vector3(s.x + x, 0, s.z + z)).find(p => this.game.range.free(p, .3)) ?? this.seat.way()?.p; for (const x of Object.values(this.game.hands)) x.input.buzz(1, 220); if (at) this.seat.stand(at, this.root.position.clone());
  }
  // ---------- a frame
  drive(dt, real) {
    if (this.net) return this.game.online.tow(this, dt);
    const s = this.move, g = this.game; s.held = false; if (this.fallen && !this.seated && dt > 0) {
      // lifted by hand, or by itself
      let to = null; for (const k of ['left', 'right']) if (this.bars[k].holds[k]) { V.copy(g.hands[k].palmOf()); const side = k === 'left' ? -1 : 1, h = Math.hypot(1.09, .4), up = clamp((V.y - s.y) / h, -1, 1), a = Math.atan2(.4, 1.09) * -side * s.fallen; to = clamp(Math.acos(up) - Math.max(0, a), 0, this.spec.rest); if (V.distanceTo(W.setFromMatrixPosition(this.bars[k].root.matrixWorld)) > .6) g.hands[k].drop(); } if (this.lift) to = 0;
      if (to !== null) { s.held = true; this.settle = 2; s.vl = 0; const l = Math.abs(s.lean), n = l + (this.lift ? -.45 - 1.1 * Math.sin(clamp((.86 - l) / .7) * Math.PI) : clamp((to - l) * 5, -2.4, 2.4)) * dt; s.lean = s.fallen * Math.max(0, n); if (Math.abs(s.lean) < .2) { s.fallen = 0; this.lift = 0; s.vl = 0; this.sound('car-latch', .7, .8); for (const h of Object.values(g.hands)) if (h.held?.car === this) h.input.buzz(.5, 40); } }
    }
    if (s.fell) { this.sound('car-knock', clamp(.3 + s.fell * .25, 0, 1), 1.15); s.fell = 0; } if (this.fallen && this.on) { this.on = false; this.offT = 0; } super.drive(dt, real);
  }
  place(dt) {
    const s = this.move, r = this.root, l = s.lean ?? 0; r.position.set(s.x, s.y + .07 * (1 - Math.cos(l)), s.z); r.quaternion.setFromEuler(E.set(s.pitch, s.yaw, l)); this.fork.quaternion.setFromAxisAngle(AXIS, s.turn ?? 0); this.wheels.forEach((g, i) => { if (i) g.position.y = g.userData.y + s.drop[1]; for (const w of g.children) w.rotation.x = -s.spin; }); this.kick += ((this.seated || this.fallen ? 1 : 0) - this.kick) * ease(7, dt || .01); this.parts.stand.rotation.set(-1.45 * this.kick, 0, 0);
    // your own frame: it goes along sideways with the lean, but never tips the horizon
    const h = .92, sx = -Math.sin(l) * h, c = Math.cos(s.yaw), n = Math.sin(s.yaw); this.frame.makeRotationY(s.yaw).setPosition(s.x + sx * c, s.y - (1 - Math.cos(l)) * h, s.z - sx * n); this.inner.copy(this.frame).invert(); this.place_.makeRotationY(s.yaw).setPosition(s.x, s.y, s.z).invert(); this.placed();
  }
  update(dt, real) {
    if (this.seated) this.root.updateMatrixWorld(); this.people(dt); this.noise(dt, real); this.smoke(dt); if (this.seated) this.dash.update(real); this.seat.update(real); this.lamp.value = this.on && this.brake > .08 ? 1.6 : 0; this.seen(this.bars.left.held || this.bars.right.held);
    if (this.fallen && this.speed > 1.5 && (this.spark = (this.spark ?? 0) - dt) < 0) { this.spark = .03; W.set(this.move.fallen * -.24, .25, .1).applyMatrix4(this.root.matrixWorld).setY(this.move.y + .03); this.game.fx.puff({ p: W, v: V.copy(this.vel).multiplyScalar(.4).add(C.set(Math.random() - .5, .5 + Math.random(), Math.random() - .5)), dir: V, life: .2 + Math.random() * .3, s0: .006, c: [1, .62, .24], glow: 3.4, solid: 0, kind: 3, g: 9, drag: 1.2 }); if (Math.random() < .2) this.sound('hit-steel', .25, .7); }
  }
  /** it is narrow: you can stand right beside it */
  block(p) { if (this.seated || !this.inside(p, .16)) return; this.shove(p, this.spec.half[0] + .16, this.spec.half[1] + .16); }
}
