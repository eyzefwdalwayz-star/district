// The open back of the pickup: a tailgate, people who climb in and ride along, and you, standing there while somebody else drives.
import * as THREE from 'three';
import { Fixture } from './fixtures.js';
import { clamp } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), DOWN = Math.PI / 2;
class Gate extends Fixture {
  constructor(bed, node) { super(bed.car.game, 'gate', 'pull', node, .12); this.bed = bed; this.car = bed.car; this.node = node; this.root.position.set(0, .3, .055); this.root.rotation.y = Math.PI / 2; this.handle('out', bed.car.game.assets.grips.pull.main, { ok: () => !bed.car.seated }); }
  onGrab(hand) { this.held_ = hand; this.grip = this.angle(hand.palmOf()) - this.bed.a; }
  onLetGo() { this.held_ = null; }
  angle(p) { V.copy(p).applyMatrix4(this.car.inv).sub(this.node.position); return Math.atan2(V.z, V.y); }
}
export class Bed {
  constructor(car) { this.car = car; this.game = car.game; this.node = car.parts.gate; this.spec = car.spec.bed; this.a = 0; this.v = 0; this.want = 0; this.rest = 0; this.gate = new Gate(this, this.node); this.gate.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); this.claim = [null, null, null, null]; this.you = false; this.rel = new THREE.Matrix4(); this.call = 0; this.t = 0; this.load = 0; this.serve = false; }
  home() { this.a = this.v = 0; this.want = 0; this.node.rotation.x = 0; }
  get riders() { return [2, 3].map(i => this.car.crew[i]).filter(Boolean); }
  /** somebody is on the way, climbing in, or climbing out */
  get coming() { return this.claim.some(Boolean); }
  get busy() { return this.you || !!this.gate.held_ || this.riders.length > 0; }
  // ---------- asking people along
  /** the nearest ones who feel like it walk over. seats: which places are to be filled */
  invite(seats) {
    const c = this.car, g = this.game, at = c.root.position; const L = g.people.on.filter(p => p.up && p.hp > 45 && !p.foe.on && !p.nerve.scared && !p.grips.length && !p.errand && !p.place.stay && !g.people.crew.includes(p) && !p.cop && Math.abs(p.limp) < .5 && p.pos.distanceTo(at) < 34).sort((a, b) => a.pos.distanceTo(at) - b.pos.distanceTo(at)); let n = 0;
    for (const i of seats) { if (c.crew[i] || this.claim[i]) continue; const p = L.shift(); if (!p) break; this.claim[i] = p; n++; const drop = () => { if (this.claim[i] === p) this.claim[i] = null; }; p.errand = { car: c, t: 0, to: () => this.spot(i), off: drop, done: () => { if (c.crew[i] || c.speed > 1) return drop(); p.aboard.board(c, i, drop); if (i === 0) c.doors.L.swing(1); } }; g.people.voice.say(p, 'breath', .5); } return n;
  }
  /** where to stand before climbing in */
  spot(i) { return (i > 1 ? W.set(this.spec.seats[i - 2][0], 0, this.car.half[1] + .62) : W.set(-this.car.half[0] - .5, 0, .55)).applyMatrix4(this.car.root.matrixWorld).setY(0).clone(); }
  /** everybody out */
  empty() { for (const p of this.riders) if (p.aboard.awake) p.aboard.out = true; for (const p of this.claim) if (p?.errand) { p.errand.off(); p.errand = null; } }
  horn() {
    const c = this.car; if (c.speed > .6) return; if (this.load) return c.dash.say('The back is full of boxes'); if (this.riders.length) { this.empty(); c.dash.say('Letting them out'); return; } const n = this.invite([2, 3]); c.dash.say(n ? (n > 1 ? 'Two are coming along' : 'Somebody is coming') : 'Nobody wants a ride');
  }
  // ---------- a frame
  update(dt) {
    const c = this.car, h = !!c.wheel.honk; if (h && c.seated) { this.call += dt; } else { if (this.call > .02 && this.call < 1.5) this.horn(); this.call = 0; }
    // the tailgate opens for whoever needs it, and shuts when you pull away
    const need = this.serve || this.claim[2] || this.claim[3] || this.way || this.riders.some(p => p.aboard.phase !== 'in' || p.aboard.out); if (need) this.want = 1;
    const G = this.gate, a0 = this.a; if (G.held_) { this.a = clamp(G.angle(G.held_.palmOf()) - G.grip, 0, DOWN); this.v = (this.a - a0) / Math.max(dt, .004); this.want = this.a > .5 ? 1 : 0; if (G.held_.palmOf().distanceTo(G.root.getWorldPosition(V)) > .4) G.held_.drop(); } else { if (c.speed > 1.2 && !need) this.want = 0; const to = this.want ? DOWN : 0; this.v += ((to - this.a) * 60 - this.v * (this.want ? 9 : 13)) * dt; this.a += this.v * dt; if (this.a > DOWN) { this.a = DOWN; if (this.v > 1) this.thud(.5); this.v *= -.2; } if (this.a < 0) { this.a = 0; if (this.v < -.6) this.thud(.7); this.v = 0; } } if (a0 === 0 && this.a > 0) this.game.sound.play('car-latch', this.node.getWorldPosition(V), .6, .9); this.node.rotation.x = this.a; this.node.updateMatrixWorld(true);
    if (this.you) this.riding(dt); else this.done = !!c.crew[0] && !c.seated;
  }
  thud(g) { this.game.sound.play('car-door', this.node.getWorldPosition(V), g, .82); }
  // ---------- you in the back
  /** can you climb in from here? p in the car's own space */
  near(p) { return !this.you && !this.load && p.z > .95 && Math.abs(p.x) < this.car.half[0] + 1 && this.car.speed < 1.2; }
  climb() { this.way = true; this.car.seat.blink(() => { const c = this.car, { rig, headL } = this.game, e = headL.elements, y = c.move.yaw; rig.rotation.set(0, y - Math.atan2(e[8], e[10]), 0); this.floor(); rig.updateMatrixWorld(true); V.setFromMatrixPosition(M.multiplyMatrices(rig.matrixWorld, headL)); W.set(0, 0, 1.75).applyMatrix4(c.root.matrixWorld); rig.position.x += W.x - V.x; rig.position.z += W.z - V.z; rig.updateMatrixWorld(true); this.game.body.yaw = y; this.you = true; this.way = false; this.t = 0; this.last = c.root.matrixWorld.clone(); this.yaw = y; this.done = false; c.seat.calm(); }); }
  /** the floor of the bed under your feet, also on the ramp */
  floor() { const r = this.game.rig, c = this.car; V.set(0, this.spec.floor, 1.7).applyMatrix4(c.root.matrixWorld); r.position.y = V.y; }
  /** the truck moves, and you with it: before you walk */
  carry() {
    const { rig, body } = this.game, c = this.car, m = c.root.matrixWorld, d = Math.atan2(Math.sin(c.move.yaw - this.yaw), Math.cos(c.move.yaw - this.yaw)); W.copy(rig.position); V.copy(rig.position).applyMatrix4(M.copy(this.last).invert()).applyMatrix4(m); rig.position.x = V.x; rig.position.z = V.z; this.floor(); rig.rotation.y += d; body.yaw += d; rig.updateMatrixWorld(true); this.last.copy(m); this.yaw = c.move.yaw; this.game.avatar.last.add(V.subVectors(rig.position, W));
  }
  /** your head stays between the sides: p (world) is pushed back in */
  hold(p) { const s = this.spec, m = this.car.root.matrixWorld; V.copy(p).applyMatrix4(this.car.inv); const x = clamp(V.x, -s.side + .16, s.side - .16), z = clamp(V.z, s.front + .22, s.back - (this.a > .8 ? -.1 : .1)); if (x === V.x && z === V.z) return; V.x = x; V.z = z; V.applyMatrix4(m); p.x = V.x; p.z = V.z; }
  riding(dt) { const c = this.car; this.t += dt; if (c.crew[0]) { this.asked = 0; if (this.leaving) { c.pilot.halt(); if (c.speed < .6) this.off(); } return; } if (this.leaving) return this.off(); if (this.t > 1 && !this.claim[0] && !c.seated && (this.asked = (this.asked ?? 0) - dt) < 0) { this.asked = 4; this.invite([0]); } }
  /** back onto the ground, behind it or beside it */
  off() { if (this.way) return; const c = this.car, s = c.seat, p = [[0, c.half[1] + .7], [-1.75, 1.6], [1.75, 1.6], [-1.75, .3], [1.75, .3]].map(q => s.room(...q)).find(Boolean); if (!p) return; this.way = true; s.blink(() => { const e = this.game.rig.matrixWorld.elements; s.put(p, Math.atan2(e[8], e[10])); this.you = false; this.way = this.leaving = false; this.done = true; }); }
}
