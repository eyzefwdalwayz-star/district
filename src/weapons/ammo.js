// Magazines, shells and round loaders: the things a reload puts in your other hand.
import * as THREE from 'three';
import { Item } from './item.js';
import { WEAPONS } from './defs.js';
import { slabs } from '../core/physics.js';
import { clamp, smooth } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), I = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
const only = (item, names) => { for (const k in item.parts) if (!names.includes(k)) { item.parts[k].removeFromParent(); delete item.parts[k]; } };
/** where the hand wants it, seen from the weapon */
const seen = (item, hand, w) => M.copy(w.root.matrixWorld).invert().multiply(hand.input.matrix).multiply(N.copy(item.holds[hand.side].frame[hand.side]).invert());

export class Magazine extends Item {
  constructor(game, id) {
    super(game, 'mag', id); this.for = id; this.cap = WEAPONS[id].cap; this.weapon = null; this.count = this.cap; only(this, ['mag', 'rounds']); this.axis = new THREE.Vector3(...WEAPONS[id].well.axis).normalize(); this.len = WEAPONS[id].well.length;
    this.handle('main', game.assets.grips[id].mag, { reach: .1, ok: () => !this.weapon || this.weapon.held }); this.shapes = slabs(this.root, 1); this.loose(.25, { shapes: this.shapes }); this.show();
  }
  fill() { this.count = this.cap; this.show(); }
  show() { this.parts.rounds.visible = this.count > 0; }
  /** taking hold of one that's in a weapon doesn't pull it out: it lets go after a real tug, or at once if the button was pressed */
  grab(hand, h) { if (this.weapon) { this.holds[hand.side] = h; const p = seen(this, hand, this.weapon); this.zero = V.setFromMatrixPosition(p).dot(this.axis); this.stuck = true; this.shadow(true); } else { this.zero = 0; super.grab(hand, h); } this.sliding = null; }
  letGo(hand) { if (this.weapon) { delete this.holds[hand.side]; return; } this.inWell = null; super.letGo(hand); }
  release(w) { this.weapon = null; this.root.updateMatrixWorld(true); if (this.held) { this.unpark(); this.stuck = false; this.inWell = w; this.zero = 0; this.slack = .02; } else { this.unparkQuiet(); this.sliding = { w, at: 0, v: .35 }; } }
  unparkQuiet() { if (this.parked) { this.parked.item = null; this.parked = null; this.loosen(); } }
  guide(w, along, free) { // on the rails of the well, easing to the hand's own angle at the mouth
    V.copy(this.axis).multiplyScalar(along); const k = free ? smooth(this.len - .012, this.len + .035, along) : 0; Q.identity(); if (k) { free.decompose(W, R, S); V.lerp(W, k); Q.slerp(R, k); } this.place(M.copy(w.root.matrixWorld).multiply(N.compose(V, Q, ONE)));
  }
  update(dt) {
    if (this.sliding) { const s = this.sliding, up = W.copy(this.axis).applyQuaternion(s.w.root.getWorldQuaternion(Q)).y; s.v += Math.max(1.5, -up * 9.8) * dt; s.at += s.v * dt; if (s.at > this.len) { this.sliding = null; W.copy(this.axis).applyQuaternion(Q).multiplyScalar(s.v).add(s.w.velocity(V)); this.drop(W.clone(), V.set((Math.random() - .5) * 3, (Math.random() - .5) * 2, 0)); } else this.guide(s.w, s.at); return; }
    const hand = this.holds.left ? this.game.hands.left : this.holds.right ? this.game.hands.right : null; if (!hand) return;
    if (this.weapon) { const w = this.weapon, along = V.setFromMatrixPosition(seen(this, hand, w)).dot(this.axis) - this.zero; if (along < 0) this.zero += along; if (along > .032) { w.mag = null; w.snd('magout-' + w.def.sound, .7); w.buzz(.3, 18); hand.input.buzz(.35, 20); this.weapon = null; this.unparkQuiet(); this.inWell = w; this.slack = .012; } return; }
    this.slack = Math.max(0, (this.slack ?? 0) - dt * .02); const w = this.game.lastWeapon, ok = w && w.id === this.for && !w.mag && (w.hand('main') || w.hand('fore')) && this.game.hands[hand.side === 'left' ? 'right' : 'left'].held === w;
    if (ok) {
      const F = seen(this, hand, w).clone(), p = W.setFromMatrixPosition(F), along = p.dot(this.axis) - (this.zero ?? 0), side = V.copy(p).addScaledVector(this.axis, -p.dot(this.axis)).length(), ang = I.setFromRotationMatrix(F).angleTo(Q.identity()), was = this.inWell === w;
      if (was ? along < this.len + .05 && side < .11 : along < this.len + .022 && along > -.05 && side < .06 && ang < 1) {
        if (!was) { this.inWell = w; this.slack = 0; this.zero = 0; hand.input.buzz(.18, 10); this.enter = 0; } this.enter = Math.min(1, (this.enter ?? 1) + dt * 9); const a = Math.max(this.slack, along);
        if (a < .017 && this.slack < .001) { this.zero = 0; this.inWell = null; this.stuck = true; this.zero = along; w.seat(this); hand.input.buzz(.6, 30); return; }
        if (this.enter < 1) { V.copy(this.axis).multiplyScalar(a); F.decompose(W, R, S); V.lerp(W, 1 - this.enter); Q.identity().slerp(R, 1 - this.enter); this.place(M.copy(w.root.matrixWorld).multiply(N.compose(V, Q, ONE))); } else this.guide(w, a, F); return;
      }
    }
    this.inWell = null; this.zero = 0; this.follow(hand);
  }
}

export class Shell extends Item {
  constructor(game) { super(game, 'shell', 'shell'); this.handle('main', game.assets.grips.shell.main, { reach: .07 }); this.loose(.05, { shapes: [{ radius: .0105, half: .032, quat: { x: .7071, y: 0, z: 0, w: .7071 } }] }); }
  update(dt) {
    const hand = this.holds.left ? this.game.hands.left : this.holds.right ? this.game.hands.right : null; if (this.into) { const o = this.into; o.t += dt * 7; const u = clamp(o.t); V.copy(o.from).lerp(o.to, smooth(0, 1, u)); Q.copy(o.q).slerp(R.identity(), Math.min(1, u * 2)); this.place(M.copy(o.w.root.matrixWorld).multiply(N.compose(V, Q, ONE))); if (o.t >= 1) { o.w.loadShell(); this.remove(); } return; }
    if (!hand) return; const w = this.game.lastWeapon; if (w?.def.action === 'pump' && w.held && w.tube < w.def.cap) { const F = seen(this, hand, w), p = W.setFromMatrixPosition(F); if (p.distanceTo(V.copy(w.at.well).add(S.set(0, -.012, .012))) < .058) { this.into = { w, t: 0, from: p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(F), to: w.at.well.clone().add(new THREE.Vector3(0, .006, -.045)) }; hand.drop(true); delete this.holds[hand.side]; return; } }
    this.follow(hand);
  }
}

export class Loader extends Item {
  constructor(game) { super(game, 'loader', 'loader'); this.handle('main', game.assets.grips.loader.main, { reach: .08 }); this.loose(.15, { slices: 2 }); this.full = true; }
  update(dt) {
    const hand = this.holds.left ? this.game.hands.left : this.holds.right ? this.game.hands.right : null; if (!hand) return; const w = this.game.lastWeapon;
    if (this.full && w?.def.action === 'revolver' && w.held && w.swing > .85 && w.wheelRounds.every(r => !r)) {
      const K = w.parts.cylinder; K.updateWorldMatrix(true, false); const F = N.copy(hand.input.matrix).multiply(M.copy(this.holds[hand.side].frame[hand.side]).invert()).clone(), rel = M.copy(K.matrixWorld).invert().multiply(F), p = W.setFromMatrixPosition(rel), a = V.set(0, 0, 1).transformDirection(rel).z;
      if (p.distanceTo(S.set(0, 0, .034)) < .062 && a > .62) { this.t = Math.min(1, (this.t ?? 0) + dt * 6); const u = smooth(0, 1, this.t); K.getWorldPosition(V); F.decompose(W, Q, S); V.set(0, 0, .034 - .03 * u).applyMatrix4(K.matrixWorld); W.lerp(V, Math.min(1, u * 1.6)); Q.slerp(w.root.getWorldQuaternion(R), Math.min(1, u * 1.6)); this.place(M.compose(W, Q, ONE)); if (this.t >= 1) { this.full = false; this.parts.rounds.visible = false; w.loadWheel(); hand.input.buzz(.5, 30); this.t = 0; } return; }
    }
    this.t = Math.max(0, (this.t ?? 0) - dt * 4); this.follow(hand);
  }
}
