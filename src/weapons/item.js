// Anything a hand can pick up: it knows where it can be held, follows the hand, and falls when let go.
import * as THREE from 'three';
import { frameIn, gripMatrix, palmPoint } from '../xr/frames.js';
import { slabs } from '../core/physics.js';

const M = new THREE.Matrix4(), N = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3();
export class Item {
  constructor(game, kind, model) { this.game = game; this.kind = kind; const m = game.assets.make(model); this.model = model; this.root = m.root; this.parts = m.parts; this.at = m.at; this.holds = {}; this.handles = {}; this.parked = null; this.idle = 0; this.root.traverse(o => { o.frustumCulled = false; }); game.scene.add(this.root); game.items.add(this); }
  /** a place to hold: id, the baked grip, the moving part it sits on, and when it can be used */
  handle(id, grips, o = {}) { const h = { id, grips, part: o.part ?? null, ok: o.ok ?? (() => true), reach: o.reach ?? .1, bias: o.bias ?? 0, item: this, m: {}, palm: {}, frame: {} }; for (const s of ['left', 'right']) { h.m[s] = gripMatrix(grips, s); h.palm[s] = palmPoint(h.m[s], s, new THREE.Vector3()); h.frame[s] = frameIn(grips, s); } return this.handles[id] = h; }
  loose(mass, o = {}) { this.body = this.game.physics.body(this.root, o.shapes ?? slabs(this.root, o.slices ?? 1), { mass, ...o, what: this.what = { kind: 'thing', item: this, hit: (h, dir, p) => { this.game.sound.play('hit-steel', h.point, .4, 1.4); this.game.fx.impact(h, 'steel'); h.body?.applyImpulseAtPoint({ x: dir.x * p * .6, y: dir.y * p * .6 + .1, z: dir.z * p * .6 }, h.point, true); } } }); this.body.item = this; }
  get held() { return !!(this.holds.left || this.holds.right); }
  hand(id) { for (const s of ['right', 'left']) if (this.holds[s]?.id === id) return this.game.hands[s]; return null; }
  /** how a moving part has shifted from where it was baked */
  partShift(h, out) { const p = h.part; if (!p) return out.identity(); out.copy(this.matrixOf(p)); return out.multiply(this.restInv(p)); }
  matrixOf(p) { M.identity(); for (let o = p; o && o !== this.root; o = o.parent) { o.updateMatrix(); M.premultiply(o.matrix); } return M; }
  restInv(p) { return p.userData.inv ??= (() => { const m = new THREE.Matrix4(); for (let o = p; o && o !== this.root; o = o.parent) m.premultiply(N.compose(o.userData.p0 ?? o.position, o.userData.q0 ?? o.quaternion, o.scale)); return m.invert(); })(); }
  /** where a hand's palm would be, in the world */
  palmAt(h, side, out) { return out.copy(h.palm[side]).applyMatrix4(this.partShift(h, HM)).applyMatrix4(this.root.matrixWorld); }
  /** where the visible hand goes, in the world */
  handMatrix(h, side, out) { return out.copy(this.root.matrixWorld).multiply(this.partShift(h, HM)).multiply(h.m[side]); }
  grab(hand, h) { this.unpark(); if (!this.held && this.body) this.game.physics.take(this.body); this.holds[hand.side] = h; this.idle = 0; this.shadow(true); this.onGrab?.(hand, h); }
  letGo(hand) {
    const h = this.holds[hand.side]; delete this.holds[hand.side]; this.onLetGo?.(hand, h); if (!this.held && !this.parked && !this.gone) { this.mine = true; /* the others may see where it ends up */ if (this.game.online?.give.letGo(this, hand.side)) return; this.game.online?.threw(this, hand.input.velocity(V), hand.input.spin(W)); this.drop(hand.input.velocity(V), hand.input.spin(W)); }
  }
  drop(v, w) { if (this.game.car?.keep(this) || this.game.locker?.keep(this) || this.game.fleet?.keep(this)) return; this.loosen(); if (!this.body) return; this.game.physics.put(this.body, v, w); this.shadow(true); }
  loosen() { if (this.root.parent !== this.game.scene) this.game.scene.attach(this.root); }
  /** hang it somewhere: { matrix } in the world, or on a parent object */
  park(spot) { this.parked = spot; spot.item = this; if (this.body) this.game.physics.take(this.body); spot.at.add(this.root); spot.pose.decompose(this.root.position, this.root.quaternion, S); this.shadow(false); this.root.updateMatrixWorld(true); }
  unpark() { if (this.parked) { this.parked.item = null; this.parked = null; this.loosen(); this.root.updateMatrixWorld(true); } }
  shadow(on) { this.root.traverse(o => { if (o.isMesh) o.castShadow = on; }); }
  /** follow one hand exactly */
  follow(hand) { const h = this.holds[hand.side]; M.copy(hand.input.matrix).multiply(N.copy(h.frame[hand.side]).invert()); this.place(M); }
  place(m) { m.decompose(this.root.position, this.root.quaternion, S); this.root.updateMatrixWorld(true); }
  update() { for (const s of ['right', 'left']) if (this.holds[s]) { this.follow(this.game.hands[s]); return; } }
  remove() { this.gone = true; for (const s of ['left', 'right']) if (this.holds[s]) this.game.hands[s].drop(true); this.unpark(); if (this.body) { this.game.physics.take(this.body); this.game.physics.loose.delete(this.body); this.game.physics.world.removeRigidBody(this.body.body); } this.root.removeFromParent(); this.game.items.delete(this); }
}
const HM = new THREE.Matrix4();
