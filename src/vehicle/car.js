// A car: doors, windows, a steering wheel, a dash. The coupe and the pickup are both this; what differs is in spec.js.
import * as THREE from 'three';
import { Vehicle } from './vehicle.js';
import { Handling } from './handling.js';
import { COUPE } from './spec.js';
import { Bed } from './bed.js';
import { Dash } from './dash.js';
import { Door, Wheel } from './fixtures.js';
import { LAMP } from '../weapons/material.js';
import { clamp, ease } from '../core/spring.js';

const v3 = () => new THREE.Vector3(), [V, W, A] = [v3(), v3(), v3()], E = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1);
export class Car extends Vehicle {
  constructor(game, lot, look = {}, spec = COUPE) {
    super(game, lot, spec, Handling, { name: 'SOLANO', ...look }); const P = this.parts, m = this; this.crew = [null, null, ...(spec.bed ? [null, null] : [])];
    const glass = new THREE.MeshStandardMaterial({ color: '#20262a', roughness: .04, metalness: 0, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }); for (const k of ['glass', 'windowL', 'windowR']) { P[k].material = glass; P[k].castShadow = P[k].receiveShadow = false; P[k].renderOrder = 3; }
    // four wheels from one
    this.wheels = [0, 1, 2, 3].map(i => { const g = this.roll('wheel', m.at['wheel' + i]); this.root.add(g); return g; }); P.wheel.removeFromParent(); P.wheelLo.removeFromParent();
    // doors and windows
    this.doors = {}; this.panes = {}; this.root.updateMatrixWorld(true); const ray = new THREE.Raycaster(), at = (x, y, z, dir) => { ray.set(V.set(x, y, z), W.set(dir, 0, 0)); return ray; }, { out: [oy, oz], inn: [iy, iz, ix] } = spec.pulls;
    for (const s of ['L', 'R']) { const n = P['door' + s], k = s === 'L' ? -1 : 1, d = this.doors[s] = new Door(this, s, n); d.parked.car = true; const out = at(k * 2, oy, oz, -k).intersectObject(n, false)[0]?.point, inn = at(0, iy, iz, k).intersectObject(n, false)[0]?.point; d.mount((out ?? V.set(k * .95, oy, oz)).clone().sub(n.position), (inn ?? V.set(k * ix, iy, iz)).clone().sub(n.position)); n.attach(P['window' + s]); this.panes[s] = { node: P['window' + s], y0: P['window' + s].position.y, down: 0, want: 0, gone: false }; }
    this.wheel = this.helm = new Wheel(this, m.at.steer); this.dash = new Dash(this); this.fine = [P.body, P.doorL, P.doorR, P.glass, this.wheel.root, this.dash.mesh]; if (P.lid) { this.fine.push(P.lid); this.metal.push(P.lid); } if (spec.bed) { this.bed = new Bed(this); this.fine.push(P.gate); this.metal.push(P.gate); }
    this.home();
  }
  get steer() { return this.wheel.turn; }
  get open() { return Math.max(...['L', 'R'].map(q => this.panes[q].gone ? 1 : this.panes[q].down), this.doors.L.a > .1 ? 1 : 0); }
  fresh() { this.wheel.turn = 0; for (const s in this.doors) { const d = this.doors[s]; d.a = d.v = 0; d.shut = true; d.auto = null; const w = this.panes[s]; w.gone = false; w.down = w.want = 0; w.node.visible = true; } this.bed?.home(); }
  sat(on) { super.sat(on); if (on) { this.dash.wake(); for (const s of ['left', 'right']) this.zoneOff(s); } }
  place() {
    const s = this.move, r = this.root, D = s.drop, K = this.kept ??= new Float64Array(14), k = this.now ??= new Float64Array(14); k[0] = s.x; k[1] = s.y; k[2] = s.z; k[3] = s.yaw; k[4] = s.pitch; k[5] = s.roll; k[6] = s.spin; k[7] = s.turn ?? 0; k[8] = D[0] + D[1] * 3; k[9] = D[2] + D[3] * 3; k[10] = D[4] ?? 0; k[11] = this.doors.L.a; k[12] = this.doors.R.a + s.u; k[13] = this.bed?.a ?? 0; let same = !this.seated; for (let i = 0; i < 14; i++) { if (K[i] !== k[i]) same = false; K[i] = k[i]; } this.rest_ = same ? (this.rest_ ?? 0) + 1 : 0; if (this.rest_ > 3) return; /* a parked car stays where it is */ r.position.set(s.x, s.y, s.z); r.quaternion.setFromEuler(E.set(s.pitch, s.yaw, s.roll)); this.wheels.forEach((g, i) => { g.position.y = g.userData.y + s.drop[i]; g.rotation.set(0, i < 2 ? s.turn ?? 0 : 0, 0); for (const w of g.children) w.rotation.set(g.userData.right ? s.spin : -s.spin, g.userData.right ? Math.PI : 0, 0, 'YXZ'); }); this.placed();
  }
  /** after the hands: doors, windows, people, noise */
  update(dt, real) {
    if (this.seated) this.root.updateMatrixWorld(); this.windows(dt); this.people(dt); this.noise(dt, real); this.smoke(dt); this.bed?.update(dt); if (this.seated || this.lamp === LAMP) this.dash.update(real); this.seat.update(real); this.lamp.value = this.on && this.brake > .08 ? 1.6 : 0;
    this.seen(this.crew.some(p => p?.grips.length) || Object.values(this.doors).some(d => d.held_) || this.bed?.busy || this.trunk?.busy);
  }
  zoneOff(s) { for (const d of Object.values(this.doors)) d.zone[s] = 0; }
  pedals(dt) { const g = this.feet(dt); if (g > .3 && this.speed > .5) for (const d of Object.values(this.doors)) if (d.a > .05 && !d.held_ && d.auto == null) d.swing(0); /* driving off shuts the doors */ }
  /** standing still, a door open: the left stick toward it steps out */
  getOut() { if (this.speed > .6 || this.seat.job) return; const i = this.game.hands.left.input; if (!i.on || Math.abs(i.x) < .7 || Math.abs(i.x) < Math.abs(i.y) * 1.6) { this.armed = true; return; } const sd = Math.sign(i.x), d = this.doors[sd < 0 ? 'L' : 'R']; if (d.a > .35 && this.armed) { this.armed = false; this.seat.leave(sd); } else if (this.armed) { this.armed = false; this.dash.say('Press A to get out'); } }
  // ---------- windows
  windows(dt) {
    for (const s in this.panes) { const w = this.panes[s], d = Math.sign(w.want - w.down) * Math.min(Math.abs(w.want - w.down), dt * .42); w.down += d; w.node.position.y = w.y0 - w.down * this.spec.slot; w.node.visible = !w.gone && w.down < .99; if (d && !w.gone) this.hum = .1; } this.hum = Math.max(0, (this.hum ?? 0) - dt);
    if (!this.steers) return; const n = this.doors.L.node, [kx, ky, kz] = this.spec.keys; for (const h of Object.values(this.game.hands)) { if (h.held || !h.input.on) { this.pressed[h.side] = null; continue; } const t = n.worldToLocal(h.model.jointWorld('index-finger-tip', V)).add(n.position); const x = t.x - kx, y = t.y - ky, over = Math.abs(x) < .05 && y < .09 && y > -.05 && t.z > kz - .0325 && t.z < kz + .1575; if (!over) { this.pressed[h.side] = null; continue; } h.busy = true; const k = Math.min(2, Math.max(0, Math.floor((t.z - kz) / .045))); if (y < .012 && this.pressed[h.side] == null) { this.pressed[h.side] = k; h.input.buzz(.35, 18); this.game.sound.play('switch', V.copy(h.palm), .4); const L = k === 0 ? ['L'] : k === 1 ? ['R'] : ['L', 'R'], open = L.some(q => this.panes[q].want < .5); for (const q of L) this.panes[q].want = open ? 1 : 0; } else if (y > .03) this.pressed[h.side] = null; }
  }
  shatter(s) { const w = this.panes[s]; if (w.gone) return; w.gone = true; w.node.visible = false; const n = this.doors[s].node, g = w.node.geometry.attributes.position; n.updateMatrixWorld(true); for (let i = 0; i < 46; i++) { V.fromBufferAttribute(g, Math.random() * g.count | 0).applyMatrix4(w.node.matrixWorld); this.game.fx.puff({ p: V, v: W.set(Math.random() - .5, Math.random() * .7, Math.random() - .5).multiplyScalar(2.2).add(this.vel), dir: W, life: .4 + Math.random() * .35, s0: .005 + Math.random() * .004, c: [.82, .92, .95], glow: .8, solid: .5, kind: 3, g: 9, drag: .6 }); } this.game.sound.play('car-glass', w.node.getWorldPosition(V), .95, 1, 2.2); this.shake(.4, 50); }
  /** every pane a shot goes through on its way: side windows burst, the others crack */
  pierce(from, dir, far) { const R = this.ray ??= new THREE.Raycaster(); V.setFromMatrixPosition(this.root.matrixWorld); if (V.distanceTo(from) > far + 3.5) return; R.ray.origin.copy(from); R.ray.direction.copy(dir); R.near = 0; R.far = far; const P = this.parts, L = []; for (const s of ['L', 'R']) { const w = this.panes[s]; if (!w.gone && w.down < .97) { const h = R.intersectObject(w.node, false)[0]; if (h && this.above(h.point)) this.shatter(s); } } for (const h of R.intersectObject(P.glass, false)) if (L.every(q => q.distanceTo(h.point) > .1)) { L.push(h.point); W.copy(h.normal).transformDirection(P.glass.matrixWorld); if (W.dot(dir) > 0) W.negate(); this.mark(this.cracks, h.point, W, .16 + Math.random() * .1); this.game.sound.play('car-glass', h.point, .3, 1.5, 1.4); } }
  above(p) { return W.copy(p).applyMatrix4(this.inv).y > this.spec.belt; }
  // ---------- walking around it
  /** the car is in the way; walking into an open door gets you in. p is pushed out */
  block(p, moving) {
    if (this.seated || this.bed?.you) return; const a = this.inside(p); if (!a) return; const d = this.doors[a.x < 0 ? 'L' : 'R']; if (d.a > .4 && a.z > -.95 && a.z < 1.05 && (moving || Math.abs(a.x) < .8) && !this.seat.job && !this.crew[0] && !this.net && !this.game.garage.entry.way) this.seat.sit();
    this.shove(p, this.spec.half[0] + .2, this.spec.half[1] + .2);
  }
  /** a gun you let go of in here lands on the seat next to you */
  keep(item) {
    if (!this.seated || item.car || (item.kind !== 'weapon' && item.kind !== 'melee')) return false; const S = this[this.seat.side ? 'spotsR' : 'spots'] ??= (this.seat.side ? [.02] : [.27, .49]).map(x => ({ at: this.root, pose: new THREE.Matrix4(), x, reach: .2, item: null })), free = S.find(s => !s.item); if (!free) return false; const box = new THREE.Box3(), r = item.root; r.removeFromParent(); r.position.set(0, 0, 0); r.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)); r.updateMatrixWorld(true); box.setFromObject(r).getCenter(V); free.pose.compose(W.set(free.x - V.x, this.spec.rest - box.min.y, .06 - V.z), r.quaternion, ONE); item.park(free); this.game.sound.play('drop-rifle', this.game.body.head, .25); return true;
  }
}
