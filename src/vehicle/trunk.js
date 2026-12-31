// The trunk: a lid you lift by hand, and room for what you want to take along. What you put in is still there the next time you play.
import * as THREE from 'three';
import { Fixture } from './fixtures.js';
import { clamp } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), B = new THREE.Box3(), C = new THREE.Box3(), ONE = new THREE.Vector3(1, 1, 1), H = Math.PI / 2;
/** ways a long thing can lie down */
const LAY = [[0, H, H], [0, -H, H], [0, H, 0], [0, 0, H], [H, 0, H], [H, 0, 0], [0, 0, 0]].map(e => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e, 'YXZ')));
class Lid extends Fixture {
  constructor(trunk, node, at) { super(trunk.game, 'gate', 'pull', node, .13); this.trunk = trunk; this.car = trunk.car; this.node = node; this.root.position.set(...at); this.root.rotation.y = H; this.handle('out', trunk.game.assets.grips.pull.main, { ok: () => !this.car.seated && !this.car.net && this.car.speed < .5 }); }
  onGrab(hand) { this.trunk.car.unlock?.(); this.held_ = hand; this.grip = this.angle(hand.palmOf()) - this.trunk.a; }
  onLetGo() { this.held_ = null; }
  angle(p) { V.copy(p).applyMatrix4(this.car.inv).sub(this.trunk.hinge); return Math.atan2(V.y, V.z); }
}
export class Trunk {
  /** saved: what was in it. keep: called when that changes */
  constructor(car, saved, keep) {
    this.car = car; this.game = car.game; this.keep_ = keep; this.saved = saved?.length ? saved : null; this.a = this.v = 0; this.open = false; this.shelf = new THREE.Group(); car.root.add(this.shelf); this.shelf.visible = false; const box = !!car.spec.bed;
    if (box) { this.box = { x: .74, y: .765, z0: .78, z1: 1.2, top: 1.13 }; this.build(); } else { this.box = { x: .56, y: .478, z0: 1.55, z1: 2.24, top: 1 }; this.node = car.parts.lid; }
    this.hinge = this.node.position.clone(); this.max = box ? 1.35 : 1.15; this.lid = new Lid(this, this.node, box ? [0, .012, .45] : [0, -.05, .675]); this.far = null; const b = this.box, zs = box ? [.88, 1.08] : [1.64, 1.79, 1.95, 2.13], L = this.spots = [];
    if (!box) L.push({ long: true, x: 0, z: zs[0] }, { long: true, x: 0, z: zs[1] }); else L.push({ long: true, x: 0, z: zs[0] }); for (const z of box ? [zs[1]] : zs.slice(2)) for (let i = 0; i < (box ? 6 : 5); i++) L.push({ x: (i - (box ? 2.5 : 2)) * (box ? .235 : .215), z }); /* money bags lie across all of it */ for (const x of box ? [-.36, .36] : [-.37, 0, .37]) L.push({ loot: true, x, z: box ? .99 : 1.9 }); L.forEach((s, i) => Object.assign(s, { i, y: b.y, at: this.shelf, pose: new THREE.Matrix4(), item: null, rec: null }));
  }
  /** the pickup has a steel box behind the cab */
  build() {
    const m = new THREE.MeshStandardMaterial({ color: '#2b2f32', roughness: .45, metalness: .55 }), e = new THREE.MeshStandardMaterial({ color: '#8f9698', roughness: .35, metalness: .8 }), g = new THREE.Group(), add = (p, x0, x1, y0, y1, z0, z1, k = m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), k); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.receiveShadow = true; p.add(q); }; const { x, z0, z1 } = this.box, y0 = .708, y1 = 1.13;
    add(g, -x - .03, x + .03, y0, .76, z0 - .03, z1 + .03); add(g, -x - .03, -x, .76, y1, z0 - .03, z1 + .03); add(g, x, x + .03, .76, y1, z0 - .03, z1 + .03); add(g, -x, x, .76, y1, z0 - .03, z0); add(g, -x, x, .76, y1, z1, z1 + .03); for (const s of [-.45, .45]) add(g, s - .035, s + .035, .95, 1.08, z1 + .03, z1 + .037, e);
    const lid = this.node = new THREE.Group(); lid.position.set(0, y1, z0 - .03); add(lid, -x - .04, x + .04, 0, .025, -.005, z1 - z0 + .075); add(lid, -x + .06, x - .06, .025, .031, .05, z1 - z0 + .01, e); g.add(lid); this.car.root.add(g); this.body = g; this.car.fine.push(g);
  }
  get busy() { return !!this.lid.held_ || this.open; }
  /** things lie flat, the long ones across */
  fit(it, s) {
    const root = it.root, size = q => { root.position.set(0, 0, 0); root.quaternion.copy(q); root.updateMatrixWorld(true); B.makeEmpty(); root.traverseVisible(o => { if (o.isMesh && o.geometry.attributes.position) { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); B.union(C.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return B.getSize(W); }; it.loosen(); let best = null, top = 1e9;
    if (it.kind === 'weapon' || it.kind === 'melee') for (const q of LAY) { const d = size(q), n = d.y * 3 + (s.long ? d.z : Math.max(d.x, d.z) * .1 + d.x); if (n < top - 1e-4) { top = n; best = q; } } else best = it.kind === 'cash' ? Q.setFromEuler(E.set(-H, 0, 0)).clone() : LAY[6];
    size(best); B.getCenter(V); const b = this.box, r = W.x / 2, x = clamp(s.x, -b.x + r, b.x - r), z = clamp(s.z, b.z0 + W.z / 2, b.z1 - W.z / 2); s.pose.compose(S.set(x - V.x, s.y - B.min.y + .002, z - V.z), best, ONE);
  }
  put(it, s, quiet) { s.rec = this.game.locker.record(it); this.fit(it, s); it.vault = true; it.home = undefined; it.flying = false; it.keep = 1e9; it.park(s); if (!quiet) { this.game.sound.play(s.long ? 'drop-rifle' : 'holster', it.root.getWorldPosition(V), .5, .9, 1.2); this.save(); } }
  /** let go of over the open trunk: it stays in there */
  keep(it) {
    if (this.a < .5 || it.vault || it.car || this.car.speed > .3) return false; V.setFromMatrixPosition(it.root.matrixWorld).applyMatrix4(this.car.inv); const b = this.box, m = .12; if (Math.abs(V.x) > b.x + m || V.z < b.z0 - m || V.z > b.z1 + m || V.y < b.y - .1 || V.y > b.top + .22) return false; const at = V.clone(), r = this.game.locker?.record(it); if (!r) return false; const long = this.game.locker.long(it), free = this.spots.filter(s => !s.item && !!s.long === long && !!s.loot === (it.what_ === 'loot')).sort((p, q) => Math.hypot(p.x - at.x, p.z - at.z) - Math.hypot(q.x - at.x, q.z - at.z))[0]; if (!free) { this.game.hud.note(long ? 'No room for another long one' : 'The trunk is full'); return false; } this.put(it, free); return true;
  }
  fill() { if (!this.saved) return; const L = this.saved, K = this.game.locker; this.saved = null; for (const r of L) { const it = K.build(r); if (!it) continue; const long = K.long(it), w = this.spots[r.at], s = w && !w.item && !!w.long === long && !!w.loot === (it.what_ === 'loot') ? w : this.spots.find(q => !q.item && !!q.long === long && !!q.loot === (it.what_ === 'loot')); if (s) this.put(it, s, true); else it.remove(); } }
  get items() { return this.saved ?? this.spots.filter(s => s.item && s.rec).map(s => ({ ...s.rec, at: s.i })); }
  save() { this.keep_(this.items); }
  clear() { this.saved = null; for (const s of this.spots) { s.item?.remove(); s.item = null; s.rec = null; } }
  /** the lid by itself, up or down */
  swing(up) { if (up) this.car.unlock?.(); this.want = up ? this.max : 0; if (up && !this.open) this.start(); }
  start() { this.fill(); this.open = true; this.shelf.visible = true; for (const s of this.spots) if (s.item) this.game.items.add(s.item); this.sound('trunk-open', .8); }
  sound(n, k) { this.game.sound.play(n, V.set(0, this.hinge.y, this.hinge.z + .3).applyMatrix4(this.car.root.matrixWorld), k, 1, 1.8); }
  shut() { this.open = false; this.a = this.v = 0; this.want = 0; this.shelf.visible = false; for (const s of this.spots) if (s.item) this.game.items.delete(s.item); this.sound('trunk-shut', .85); this.save(); }
  update(dt, near) {
    this.lid.root.visible = near && !this.car.isFar; if (!this.open && !this.lid.held_) return; const h = this.lid.held_; for (const q of Object.values(this.game.hands)) if (q.held?.vault && !q.held.parked) { q.held.vault = false; q.held.keep = 400; } let left = false; for (const s of this.spots) if (s.rec && !s.item) { s.rec = null; left = true; } if (left) this.save();
    if (h) { const a = clamp(this.lid.angle(h.palmOf()) - this.lid.grip, 0, this.max); this.v = (a - this.a) / Math.max(dt, .004); this.a = a; if (a > .04 && !this.open) this.start(); this.want = this.a > .45 && this.v > -1.5 ? this.max : 0; if (h.palmOf().distanceTo(this.lid.root.getWorldPosition(V)) > .4) h.drop(); }
    else { if (this.car.speed > 1.4) this.want = 0; this.v += ((this.want - this.a) * (this.want ? 26 : 38) - this.v * (this.want ? 7 : 6)) * dt; this.a = clamp(this.a + this.v * dt, 0, this.max); if (this.open && !this.want && this.a < .012) this.shut(); } this.node.rotation.x = -this.a;
  }
}
