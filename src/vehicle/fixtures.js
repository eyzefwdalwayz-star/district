// What your hands do in a car: the steering wheel, and doors on hinges. They are held like anything else, but stay where they are fixed.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { clamp, ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Fixture extends Item {
  constructor(game, kind, model, parent, reach) { super(game, kind, model); parent.add(this.root); this.parked = { fixed: true, reach }; this.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
  grab(hand, h) { this.holds[hand.side] = h; this.onGrab?.(hand, h); }
  letGo(hand) { delete this.holds[hand.side]; this.onLetGo?.(hand); }
  unpark() {} drop() {} place() {}
}
// ---------- the wheel
const SPOKES = [0, PI, -PI / 2], KEEP = .315;                            // a hand sits beside a spoke, not on it
export class Wheel extends Fixture {
  constructor(car, at) {
    super(car.game, 'wheel', 'wheel', car.root, .13); this.car = car; this.helm = true; this.root.position.copy(at); this.root.rotation.x = -.36; this.turn = 0; this.phi = {}; this.off = {}; this.tick = 0; const g = car.game.assets.grips.wheel.main; this.handle('left', g, { ok: s => s === 'left' && car.steers }); this.handle('right', g, { ok: s => s === 'right' && car.steers }); this.spin = Object.values(this.parts);
  }
  /** a hand's palm in the wheel's own frame */
  local(hand, out) { return out.copy(hand.palmOf()).applyMatrix4(M.copy(this.root.matrixWorld).invert()); }
  shift(side, phi) { let off = 0; for (const s of SPOKES) { const a = wrap(phi - this.turn - s); if (Math.abs(a) < KEEP) off = (Math.sign(a) || 1) * KEEP - a; } return off; }
  around(side, phi, out) { return out.makeRotationAxis(Z, phi - (side === 'left' ? PI : 0)); }
  palmAt(h, side, out) { this.local(this.game.hands[side], V); const phi = Math.atan2(V.y, V.x); return out.copy(h.palm[side]).applyMatrix4(this.around(side, phi, N)).applyMatrix4(this.root.matrixWorld); }
  handMatrix(h, side, out) { return out.copy(this.root.matrixWorld).multiply(this.around(side, this.phi[side] + this.off[side], N)).multiply(h.m[side]); }
  onGrab(hand) { this.local(hand, V); this.phi[hand.side] = Math.atan2(V.y, V.x); this.off[hand.side] = this.shift(hand.side, this.phi[hand.side]); }
  update(dt) {
    if (this.car.driven) { this.turn = this.car.pilot.wheel; for (const p of this.spin) p.rotation.z = this.turn; return; } let sum = 0, n = 0; for (const s in this.holds) { const hand = this.game.hands[s]; this.local(hand, V); const r = Math.hypot(V.x, V.y); if (Math.hypot(r - .185, V.z) > .34) { hand.drop(); continue; } if (r > .07) { const p = Math.atan2(V.y, V.x), d = wrap(p - this.phi[s]); this.phi[s] = p; sum += d; } n++; }
    const was = this.turn; if (n) this.turn += sum / n; else this.turn -= this.turn * ease(1.1 * Math.min(6, Math.abs(this.car.move.u)), dt); const free = this.turn; this.turn = clamp(this.turn, -this.car.spec.lock, this.car.spec.lock);
    for (const s in this.holds) { const h = this.game.hands[s]; this.off[s] += (this.shift(s, this.phi[s]) - this.off[s]) * ease(9, dt); if (free !== this.turn && Math.abs(was) < this.car.spec.lock) h.input.buzz(.5, 40); }
    const t = Math.round(this.turn / .24); if (n && t !== this.tick) for (const s in this.holds) this.game.hands[s].input.buzz(.07, 7); this.tick = t; for (const p of this.spin) p.rotation.z = this.turn; this.horn(dt);
  }
  horn() {
    let on = false; for (const h of Object.values(this.game.hands)) { if (h.held || !h.input.on || !this.car.steers) continue; const p = this.local(h, V), palm = Math.hypot(p.x, p.y) < .062 && p.z < .062 && p.z > -.03, t = W.copy(h.model.jointWorld('index-finger-tip', W)).applyMatrix4(M.copy(this.root.matrixWorld).invert()), tip = Math.hypot(t.x, t.y) < .054 && t.z < .026 && t.z > -.06; if (tip || palm) { on = true; if (!this.honk) h.input.buzz(.4, 25); } if (Math.hypot(t.x, t.y) < .07 && t.z < .12 && t.z > -.06) h.busy = true; }
    this.honk = on; this.parts.horn.position.z = on ? -.004 : 0;
  }
}
// ---------- a door
const MAX = 1.16;
export class Door extends Fixture {
  constructor(car, side, node) {
    super(car.game, 'door', 'pull', node, .11); this.car = car; this.s = side === 'L' ? -1 : 1; this.node = node; this.a = 0; this.v = 0; this.shut = true; this.zone = {}; const g = car.game.assets.grips.pull.main, inner = this.game.assets.make('pull').root; node.add(inner); inner.traverse(o => { if (o.isMesh) { o.castShadow = false; } }); this.nodes = { out: this.root, in: inner };
    this.handle('out', g, { ok: () => !car.seated && !this.game.fleet?.why(car) }); this.handle('in', g, { ok: () => true });
  }
  /** the outer pull stands out from the door, the inner one into the cabin */
  mount(out, inn) { this.root.position.copy(out); this.root.rotation.y = this.s < 0 ? PI : 0; this.nodes.in.position.copy(inn); this.nodes.in.rotation.y = this.s < 0 ? 0 : PI; }
  palmAt(h, side, out) { return out.copy(h.palm[side]).applyMatrix4(this.nodes[h.id].matrixWorld); }
  handMatrix(h, side, out) { return out.copy(this.nodes[h.id].matrixWorld).multiply(h.m[side]); }
  /** where a point is, seen from the hinge: how far round, how far out */
  polar(p, o) { V.copy(p).applyMatrix4(this.car.inv).sub(this.node.position); o.y = V.y; o.a = Math.atan2(this.s * V.x, V.z); o.r = Math.hypot(V.x, V.z); return o; }
  onGrab(hand) { if (!this.car.seated) this.car.unlock?.(); this.held_ = hand; this.grip = this.polar(hand.palmOf(), {}).a - this.a; }
  onLetGo() { this.off = this.held_?.side; this.offAt = this.game.time; this.held_ = null; } /* the hand that just let go does not push */
  open() { if (this.shut) { this.shut = false; this.game.sound.play('car-latch', this.node.getWorldPosition(W), .7); } }
  slam(v) { this.a = 0; this.v = 0; this.shut = true; this.wide = false; this.auto = null; this.game.sound.play('car-door', this.root.getWorldPosition(W), Math.min(1, .3 + v * .24), 1.06 - Math.min(.14, v * .03)); this.held_?.input.buzz(.7, 40); if (this.car.seated) for (const h of Object.values(this.game.hands)) h.input.buzz(.25, 30); }
  /** opens (1) or shuts (0) by itself */
  swing(to) { if (this.held_ || !to && this.shut) return; this.auto = to; if (to && this.shut) { this.open(); this.a = .02; } }
  update(dt) {
    const h = this.held_, P = PO; if (h) this.auto = null; dt = Math.min(dt, .03); if (h) { let want = clamp(this.polar(h.palmOf(), P).a - this.grip, -.1, MAX); if (this.wide && this.a < .14 && want < .11) want = -.06; /* the last bit falls into the lock */ if (this.shut) { if (want > .035) { this.open(); h.input.buzz(.4, 20); } } if (!this.shut) { this.v += ((want - this.a) * 190 - this.v * 26) * dt; } if (this.game.hands[h.side].palmOf().distanceTo(this.nodes[h.h.id].getWorldPosition(W)) > .34) h.drop(); }
    else if (this.auto != null) { this.v += (((this.auto ? 1.02 : -.08) - this.a) * 95 - this.v * 17) * dt; if (this.auto && this.a > .97) { this.auto = null; this.v = 0; } }
    else if (!this.shut) { this.v *= Math.exp(-1.7 * dt); this.v -= Math.max(0, this.car.move.u) * .22 * dt * (this.a > .05 ? 1 : 3); if (this.a > MAX - .16) this.v += (MAX - .03 - this.a) * 9 * dt; }
    if (this.a > .24) this.wide = true; if (!h && this.wide && this.a < .16 && !this.shut) this.v -= 7 * dt;
    if (!this.shut) { if (this.auto == null) this.lean(dt); this.a += this.v * dt; if (this.a > MAX) { this.a = MAX; if (this.v > 1) this.game.sound.play('car-latch', this.root.getWorldPosition(W), .3, .7); this.v *= -.18; } if (this.a <= .004) { if (this.v < -.02 || h) this.slam(-this.v); else { this.a = .004; this.v = 0; } } }
    this.node.rotation.y = this.s * this.a;
  }
  /** a flat hand against an open door pushes it, from either side */
  lean(dt) {
    for (const h of Object.values(this.game.hands)) { const P = PO; if (!h.input.on || h.held) { this.zone[h.side] = 0; continue; } this.polar(h.palmOf(), P); const q = P.r * Math.sin(P.a - this.a), out = .075, inn = this.a < .3 ? -.3 : -.2; if (P.r < .22 || P.r > 1.32 || P.y < .28 + this.car.spec.lift || P.y > 1.02 + this.car.spec.lift || Math.cos(P.a - this.a) < 0) { this.zone[h.side] = 0; continue; } const z = this.zone[h.side] || (this.zone[h.side] = q > (out + inn) / 2 ? 1 : -1), edge = z > 0 ? out + .015 : inn - .015, deep = (edge - q) * z; if (this.off === h.side && this.game.time - this.offAt < .8) continue; if (deep <= 0 || deep > .16) continue; const to = P.a - Math.asin(clamp(edge / P.r, -.9, .9)), d = clamp(to, 0, MAX) - this.a; this.v = d / dt * .6; this.v = clamp(this.v, -5, 5); if (Math.abs(this.v) > .3) h.input.buzz(.12, 10); }
  }
}
const PO = {};
