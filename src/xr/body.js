// Where the rest of you is, guessed from the headset: shoulders for the arms, a belt with pouches and holsters, and slots on your back.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { rounded } from '../range/range.js';
import { ease } from '../core/spring.js';
import { settings, onSetting } from '../core/settings.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), F = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
export class Body {
  constructor(game) {
    this.game = game; this.head = new THREE.Vector3(0, 1.65, 0); this.yaw = 0; this.fwd = new THREE.Vector3(0, 0, -1); this.belt = new THREE.Group(); this.back = new THREE.Group(); game.scene.add(this.belt, this.back); this.belt.add(beltMesh(0)); this.pockets = [1, -1].map(s => { const m = beltMesh(s); this.belt.add(m); return m; });
    const hip = (x, s) => ({ kind: 'hip', at: this.belt, x: new THREE.Vector3(x, .03, .03), tilt: new THREE.Euler(-Math.PI / 2 + .12, 0, 0), reach: .26, s }), rear = (x, s) => ({ kind: 'back', at: this.back, x: new THREE.Vector3(x, 0, .15), tilt: new THREE.Euler(-Math.PI / 2 - .1, 0, s * .22, 'ZXY'), reach: .32, s });
    const clip = (x, s) => ({ kind: 'clip', at: this.belt, x: new THREE.Vector3(x, .012, -.075), tilt: new THREE.Euler(0, -s * .9, 0), reach: .11, s }); this.spots = [hip(.205, 1), hip(-.205, -1), rear(.2, 1), rear(-.2, -1), clip(.172, 1), clip(-.172, -1)]; this.pouches = [-.085, .085].map(x => ({ pouch: true, reach: .12, x: new THREE.Vector3(x, .02, -.15), item: null, point(o) { return o.copy(this.x).applyMatrix4(self.belt.matrixWorld); }, ok: h => !!self.ammoFor(h), take: h => self.ammoFor(h)?.() })); const self = this; this.fit(); onSetting(k => { if (/^(hip|back)[xyz]$/.test(k)) this.fit(); });
  }
  /** the holsters and the straps on your back go where you said they should be */
  fit() { const S = settings; for (const s of this.spots) if (s.kind === 'hip') { s.x.set(s.s * S.hipx, S.hipy, S.hipz); this.pockets[s.s > 0 ? 0 : 1].position.set(s.s * (S.hipx - .205), S.hipy - .03, S.hipz - .03); } else if (s.kind === 'back') s.x.set(s.s * S.backx, S.backy, S.backz); for (const s of this.spots) if (s.item && (s.kind === 'hip' || s.kind === 'back')) this.hang(s.item, s); }
  /** what the pouch gives: whatever the weapon in your other hand eats */
  ammoFor(hand) { const g = this.game, w = hand.other.held; if (w?.kind !== 'weapon' || w.of) return null; const a = w.def.action; return a === 'pump' ? () => g.newShell() : a === 'revolver' ? () => g.newLoader() : () => g.newMag(w.id); }
  update(head, dt) {
    const e = head.elements; this.head.set(e[12], e[13], e[14]); V.set(-e[8], 0, -e[10]); if (V.lengthSq() < .06) V.set(e[4], 0, e[6]).multiplyScalar(e[9] > 0 ? 1 : -1); const y = Math.atan2(-V.x, -V.z); let d = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); const over = Math.abs(d) - .35; if (over > 0) this.yaw += Math.sign(d) * over * ease(9, dt); this.yaw += d * ease(.6, dt); this.fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    Q.setFromAxisAngle(Y, this.yaw); const h = Math.max(.5, this.head.y * .6 - .02); this.belt.position.set(this.head.x, h, this.head.z).addScaledVector(this.fwd, -.06); this.belt.quaternion.copy(Q); this.back.position.set(this.head.x, this.head.y - .2, this.head.z).addScaledVector(this.fwd, -.05); this.back.quaternion.copy(Q); /* once there is a body to see: where it had them, moved along with you. What you reach for is what you see */ if (this.worn > 0) { this.worn--; F.compose(this.head, Q, ONE); for (const [o, r] of [[this.belt, this.beltR], [this.back, this.backR]]) M.multiplyMatrices(F, r).decompose(o.position, o.quaternion, V); } this.belt.updateMatrixWorld(true); this.back.updateMatrixWorld(true);
  }
  /** the belt sits on the hips of the body you can see */
  wear(m) { this.belt.position.set(0, .075, -.03).applyMatrix4(m); this.belt.quaternion.setFromRotationMatrix(M.extractRotation(m)); this.belt.updateMatrixWorld(true); this.back.position.set(0, .56, .01).applyMatrix4(m); this.back.quaternion.copy(this.belt.quaternion); this.back.updateMatrixWorld(true); F.compose(this.head, Q.setFromAxisAngle(Y, this.yaw), ONE).invert(); (this.beltR ??= new THREE.Matrix4()).multiplyMatrices(F, this.belt.matrixWorld); (this.backR ??= new THREE.Matrix4()).multiplyMatrices(F, this.back.matrixWorld); this.worn = 3; }
  shoulder(side, out) { const s = side === 'left' ? -1 : 1; return out.set(s * .175, -.225, .05).applyAxisAngle(Y, this.yaw).add(this.head); }
  pole(side, out) { return out.set(side === 'left' ? -.55 : .55, -1, .25).applyAxisAngle(Y, this.yaw); }
  shoulderDistance(p) { let d = 9; for (const s of [-1, 1]) d = Math.min(d, V.set(s * .13, -.2, -.03).applyAxisAngle(Y, this.yaw).add(this.head).distanceTo(p)); return d; }
  /** a free place on the body for this weapon. You need not hit a point: anywhere at your hip, or anywhere behind your shoulders */
  spotFor(w, palm) {
    let best = null, bd = 9; for (const s of this.spots) {
      if (s.item || s.kind !== w.def?.holster) continue; const p = V.copy(palm); s.at.worldToLocal(p); const x = p.x * s.s, d = p.distanceTo(s.x);
      if (s.kind === 'hip' ? x < .07 || Math.abs(p.x) > .46 || Math.abs(p.y - s.x.y) > .23 || Math.abs(p.z - s.x.z) > .25 : s.kind === 'back' ? p.z < -.05 || p.z > .5 || p.y < -.24 || p.y > .42 || Math.abs(p.x) > .46 : d > .17) continue; if (d < bd) { bd = d; best = s; }
    } return best;
  }
  hang(w, s) { const g = w.at.grip; s.pose = new THREE.Matrix4().makeTranslation(s.x.x, s.x.y, s.x.z).multiply(M.makeRotationFromEuler(w.def.tilt?.(s.s) ?? s.tilt)).multiply(new THREE.Matrix4().makeTranslation(-g.x, -g.y, -g.z)); w.park(s); }
}
/** which: 0 the belt, 1 and -1 the holster on that side */
function beltMesh(which) {
  const G = [], add = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); G.push(g); };
  const box = (w, h, d, x, y, z, c, ry = 0, rx2 = 0, r = .006) => { const g = rounded(w, h, d, r); if (rx2) g.rotateX(rx2); if (ry) g.rotateY(ry); g.translate(x, y, z); add(g, c); };
  if (which) { const s = which; const hx = s * .205; for (const k of [-1, 1]) { box(.006, .15, .07, hx + k * .029, -.125, .012, '#26231f', 0, .12, .003); box(.064, .15, .006, hx, -.125 - k * .004, .012 + k * .036, '#2d2a25', 0, .12, .003); } box(.008, .07, .05, hx - s * .035, -.03, .01, '#26231f', 0, 0, .003); } else {
  const N = 48, rx = .168, rz = .128, P = [], I = [], prof = [[0, -.021], [.0035, -.0195], [.0045, 0], [.0035, .0195], [0, .021], [-.002, 0]]; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; prof.forEach(([r, y]) => P.push(Math.cos(a) * (rx + r), y, Math.sin(a) * (rz + r))); } for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6, c = a + 6, d = b + 6; I.push(a, b, c, b, d, c); } const strap = new THREE.BufferGeometry(); strap.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); strap.setIndex(I); strap.computeVertexNormals(); add(strap, '#26231f');
  box(.04, .046, .008, 0, 0, -.123, '#8d8f92', 0, 0, .004); box(.022, .026, .01, 0, 0, -.1245, '#1c1c1d', 0, 0, .003);
  /* the holder for the phone */ box(.086, .05, .02, 0, -.092, -.133, '#26231f', 0, .13, .005); for (const s of [-1, 1]) box(.006, .09, .02, s * .0415, -.07, -.1355, '#2d2a25', 0, .13, .0025); box(.05, .03, .012, 0, -.05, -.126, '#1c1c1d', 0, 0, .003);
  for (const s of [-1, 1]) { const z = -.108, x = s * .085, a = -s * .5; box(.082, .092, .034, x, -.012, z - .008, '#4a4b3c', a); box(.086, .034, .04, x, .03, z - .009, '#3c3d31', a); box(.014, .03, .042, x, .016, z - .011, '#26231f', a, 0, .003); }
  }
  const m = new THREE.Mesh(mergeGeometries(G), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 })); m.castShadow = false; m.frustumCulled = false; return m;
}
