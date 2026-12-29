// Things you hit people with: a bat, a crowbar, a knife. They have weight in the hand, stop on what they meet, and a blade goes in and has to come out again.
import * as THREE from 'three';
import { Item } from './item.js';
import { clamp, ease } from '../core/spring.js';
import { clash } from '../people/clash.js';
import { freeze, thaw } from './still.js';
import { shards } from './throwables.js';

const v3 = () => new THREE.Vector3(), V = v3(), W = v3(), U = v3(), S = v3(), A = v3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), I = new THREE.Quaternion(), ONE = v3().set(1, 1, 1), UP = v3().set(0, 1, 0);
// height up the thing, how thick it is there, what that part does; [height, radius, part, forward]
const row = (a, b, n, r0, r1, part = 'body') => Array.from({ length: n }, (_, i) => [a + (b - a) * i / (n - 1), r0 + (r1 - r0) * i / (n - 1), part]);
/** follow, swing = how quickly it goes along with the hand (heavy things lag); mass in kg; hard = how much of a blow it gives */
export const MELEE = {
  bat: { name: 'Bat', kind: 'bat', mass: .95, follow: 44, swing: 21, hard: 1.22, sound: 'bat', holster: 'back', tilt: s => new THREE.Euler(Math.PI - .12, 0, s * .2, 'ZXY'), points: [[-.14, .024, 'butt'], ...row(.17, .4, 3, .016, .026), ...row(.48, .68, 4, .031, .032)], shapes: [{ radius: .015, half: .16, pos: [0, .01, 0] }, { radius: .022, half: .11, pos: [0, .28, 0] }, { radius: .033, half: .152, pos: [0, .542, 0] }], second: 'low' },
  crowbar: { name: 'Crowbar', kind: 'bar', mass: 1.5, follow: 40, swing: 17, hard: 1.3, sound: 'bar', holster: 'back', tilt: s => new THREE.Euler(Math.PI - .12, 0, s * .2, 'ZXY'), points: [[-.205, .01, 'butt'], ...row(.1, .37, 4, .011, .011), [.42, .012, 'body', .03], [.41, .011, 'body', .08], [.38, .01, 'body', .108]], shapes: [{ radius: .012, half: .31, pos: [0, .1, 0] }, { size: [.03, .06, .12], pos: [0, .405, -.055] }], second: 'fore' },
  knife: { name: 'Knife', kind: 'knife', mass: .28, follow: 70, swing: 55, hard: .6, sound: 'knife', holster: 'hip', tilt: () => new THREE.Euler(.1, 0, Math.PI, 'ZXY'), points: [[-.066, .012, 'butt'], ...row(.085, .19, 4, .009, .006, 'edge'), [.222, .003, 'tip', -.005]], shapes: [{ size: [.026, .14, .036], pos: [0, 0, 0] }, { size: [.006, .16, .03], pos: [0, .145, 0] }], tip: [0, .222, .005], blade: .15 },
  bottle: { name: 'Bottle', kind: 'bottle', mass: .42, follow: 60, swing: 44, hard: .85, sound: 'bottle', whoosh: 'knife', holster: null, loose: true, points: [[-.082, .026, 'body'], [-.04, .029, 'body'], [.01, .029, 'body'], [.055, .022, 'body'], [.146, .012, 'butt']], shapes: [{ radius: .0305, half: .05, pos: [0, -.035, 0] }, { radius: .015, half: .065, pos: [0, .085, 0] }], second: 'low' },
  brick: { name: 'Brick', kind: 'brick', mass: 2.1, follow: 46, swing: 26, hard: 1.3, sound: 'brick', whoosh: 'bar', holster: null, loose: true, points: [...row(-.075, .075, 3, .031, .031), [-.075, .031, 'body', .02], [.075, .031, 'body', .02], [-.075, .031, 'body', -.02], [.075, .031, 'body', -.02]], shapes: [{ size: [.064, .208, .1] }] },
};
export class Melee extends Item {
  constructor(game, id) {
    super(game, 'melee', id); this.id = id; const d = this.def = MELEE[id], G = game.assets.grips[id]; this.handle('main', G.main, { reach: .11, bias: .02 }); if (d.second) this.handle(d.second, G[d.second], { reach: .11 }); if (G.flip) this.handle('flip', G.flip, { ok: () => false });
    this.loose(d.mass, { shapes: d.shapes, friction: .6, bounce: id === 'knife' ? .2 : .32 }); this.body.kind = 'melee'; this.pts = d.points.map(([y, r, part, f = 0]) => ({ l: v3().set(0, y, -f), r, part, w: v3(), was: v3(), vel: v3() })); this.end = this.pts.at(-1); this.pos = v3(); this.quat = new THREE.Quaternion(); this.dpos = v3(); this.dquat = new THREE.Quaternion(); this.age = 0; this.inn = null; this.stuckAt = null; this.cool = 0; this.touching = 0; this.stop = 0; this.ghost = 0; this.swingT = 0; this.air = 0; this.lead = v3();
  }
  /** the hand that decides, and the one that helps */
  lead_() { const H = ['main', 'flip', 'low', 'fore'].map(k => this.hand(k)).filter(Boolean); return H; }
  unpark() { thaw(this); super.unpark?.(); }
  onGrab(hand, h) { thaw(this); if (this.inn && !this.wasHeld) this.inn.t = 0; if (!this.wasHeld) { this.root.matrixWorld.decompose(this.pos, this.quat, S); this.dpos.copy(this.pos); this.dquat.copy(this.quat); this.fresh = true; } if (this.def.kind === 'knife' && !this.wasHeld && this.wasParked) this.game.sound.play('draw', hand.palm, .5, 1, 1); this.wasParked = false; this.wasHeld = true; this.stuckAt = null; this.age = 0; this.air = 0; }
  onLetGo() { this.age = 0; if (!this.held) this.wasHeld = false; }
  park(s) { super.park(s); this.hung = 0; this.wasParked = true; this.inn = null; this.stuckAt = null; this.air = 0; }
  letGo(hand) {
    const h = this.holds[hand.side], last = Object.keys(this.holds).length === 1; if (h && last && !this.inn) { const g = this.game, s = g.body.spotFor(this, hand.palm); if (s || g.shelve(this, hand.palm, true)) { delete this.holds[hand.side]; this.onLetGo(hand, h); if (s) g.body.hang(this, s); else g.shelve(this, hand.palm); g.sound.play('holster', hand.palm, .5, 1); hand.input.buzz(.35, 20); return; } } super.letGo(hand);
  }
  drop(v, w) { this.loosen(); if (this.inn) return; super.drop(v, w); this.air = v && v.length() > 2.4 ? 2 : 0; if (this.air && this.def.loose) { const l = this.body.body.linvel(), k = 1.18; this.body.body.setLinvel({ x: l.x * k, y: l.y * k, z: l.z * k }, true); } if (this.air) { this.lead.copy(this.end.l).applyMatrix4(this.root.matrixWorld); if (this.id === 'knife' && w) { /* a thrown blade is steadier than the wrist that threw it */ this.body.body.setAngvel({ x: w.x * .5, y: w.y * .5, z: w.z * .5 }, true); } } }
  /** where the hands want it */
  target(p, q) {
    const H = this.lead_(), a = H[0]; if (!a) return false; M.copy(a.input.matrix).multiply(N.copy(this.holds[a.side].frame[a.side]).invert()).decompose(p, q, S); const b = H[1]; if (!b) return true;
    M.copy(b.input.matrix).multiply(N.copy(this.holds[b.side].frame[b.side]).invert()).decompose(V, Q, S); q.slerp(Q, .5); V.copy(this.holds[a.side].palm[a.side]); W.copy(this.holds[b.side].palm[b.side]); a.input && U.copy(b.palmOf()).sub(A.copy(a.palmOf())); const far = U.length(); S.copy(W).sub(V).normalize().applyQuaternion(q); U.normalize(); if (S.dot(U) > .2) { R.setFromUnitVectors(S, U); q.premultiply(Q.copy(I).slerp(R, clamp((far - .05) / .14))); }
    p.copy(V).applyQuaternion(q).negate().add(A); return true;
  }
  update(dt) {
    if (this.broken) { this.smash(); return; } this.cool -= this.game.realDt; if (this.held) {
      this.age += dt; const main = this.lead_()[0], two = Object.keys(this.holds).length > 1, d = this.def, real = this.game.realDt; if (this.id === 'knife' && main.input.a.hit && !this.inn) { const h = this.holds[main.side]; main.regrip(this.handles[h.id === 'main' ? 'flip' : 'main']); this.age = 0; this.turning = .22; this.game.sound.play('flip', main.palm, .4, 1, 1); main.input.buzz(.25, 14); }
      this.turning = Math.max(0, (this.turning ?? 0) - real); if (this.target(TP, TQ)) { const soft = clamp(this.age / .22), r = 14 + (d.follow - 14) * soft, s = (this.turning ? 17 : 14 + (d.swing - 14) * soft) * (two ? 1.75 : 1); if (this.pos.distanceToSquared(TP) > 4) { this.pos.copy(TP); this.quat.copy(TQ); this.fresh = true; } this.pos.lerp(TP, ease(r * (two ? 1.2 : 1), real)); this.quat.slerp(TQ, ease(s, real)); }
      if (!this.game.people?.touch) { this.show(this.pos, this.quat); } return;
    }
    if (this.parked) { if (!this.still && (this.hung += dt) > .4) freeze(this, .1); return; }
    if (this.inn) return; if (this.air > 0) this.fly(dt);
  }
  show(p, q) { this.place(M.compose(p, q, ONE)); }
  /** in the air after a throw: whatever it meets gets what the hand gave it */
  fly(dt) {
    const b = this.body.body; if ((this.air -= dt) <= 0) return; V.copy(b.linvel()); const sp = V.length(); if (sp < 1.6) { this.air = 0; return; } W.copy(this.root.position); U.copy(V).divideScalar(sp); const len = sp * Math.max(dt, .011) + .1, g = this.game, back = A.copy(W).addScaledVector(U, -.02); let h = g.people.cast(back, U, len + .15);
    const axis = S.copy(UP).applyQuaternion(this.root.quaternion), knife = this.id === 'knife', point = axis.dot(U);
    if (h && h.t < len + (knife ? .12 : 0)) { this.air = 0; const k = clamp((sp - 1.5) / 7, .1, 1), p = h.who; if (knife && sp > 3.2 && point > -.25) { this.root.quaternion.premultiply(R.setFromUnitVectors(axis, U)); clash.stab(this, p, h, U.clone(), clamp(sp / 8, .4, 1), null, .085); return; } clash.land(this, p, h, U.clone(), k * this.def.hard * .85, null, this.def.loose ? 'body' : 'butt'); if (this.id === 'bottle' && sp > 3) { this.smash(h.point); return; } this.bounce(b, V, h.normal); return; }
    if (!knife || sp < 3) return; h = g.physics.cast(back, U, len + .16, this.what); if (h && (h.what?.kind === 'wood' || h.what?.kind === 'paper') && !h.body?.isDynamic?.() && point > -.1) { this.air = 0; g.physics.take(this.body); this.root.quaternion.premultiply(R.setFromUnitVectors(axis, U)); V.set(...this.def.tip).applyQuaternion(this.root.quaternion); this.root.position.copy(h.point).addScaledVector(U, .028).sub(V); this.root.updateMatrixWorld(true); this.stuckAt = h; this.game.sound.play('stick', h.point, .8, 1, 2); g.fx.impact(h, 'wood'); }
  }
  /** glass gives up when it is hit hard enough */
  smash(at) { if (this.gone || this.id !== 'bottle') return; const g = this.game, p = v3().copy(at ?? this.root.position); shards(g, p, [.1, .38, .12]); g.sound.play('glass', p, .95, 1.05, 2.4); for (const s of ['left', 'right']) if (this.holds[s]) g.hands[s].input.buzz(.7, 45); this.remove(); }
  knock(sp) { if (this.id === 'bottle' && !this.held && sp > 3) this.broken = true; return this.broken; }
  shock() { this.broken = true; }
  bounce(b, v, n) { const d = v.dot(n); b.setLinvel({ x: (v.x - 1.35 * d * n.x) * .35, y: (v.y - 1.35 * d * n.y) * .35 + .4, z: (v.z - 1.35 * d * n.z) * .35 }, true); }
  remove() { this.inn = null; super.remove(); }
}
const TP = v3(), TQ = new THREE.Quaternion();
