// Your own body: it stands under your head, steps when you move, and its arms always reach your hands.
import * as THREE from 'three';
import { skinMaterial } from './hand-model.js';
import { ease, clamp, smooth } from '../core/spring.js';
import { HIP } from '../vehicle/seat.js';

const v = () => new THREE.Vector3(), [S, W, D, P, E, F, U, X, Y, Z, A, H, a1, a2, a3, a4, a5, a6] = Array.from({ length: 18 }, v), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const UPPER = .30, FORE = .262, AXIS = .042;            // arm lengths, and how far the middle of the arm sits inside the shoulder joint
export class Avatar {
  constructor(game, data) {
    this.game = game; const j = data.json, nodes = this.nodes = j.nodes.map(n => { const o = new THREE.Bone(); o.position.fromArray(n.t); o.userData.p0 = o.position.clone(); return o; }); this.k = {}; j.nodes.forEach((n, i) => { if (n.k) this.k[n.k] = nodes[i]; if (n.p >= 0) nodes[n.p].add(nodes[i]); });
    const tw = [new THREE.Bone(), new THREE.Bone()], inv = j.inv.map(m => new THREE.Matrix4().fromArray(m)); inv.push(inv[j.nodes.findIndex(n => n.k === 'elL')].clone(), inv[j.nodes.findIndex(n => n.k === 'elR')].clone()); this.twist = { left: tw[0], right: tw[1] };
    this.yoke = j.yoke.map(y => ({ s: y.s, k: v().fromArray(y.k), k2: v().fromArray(y.k2), sh: nodes[y.sh], a: nodes[y.a], b: nodes[y.b] })); const m = this.mesh = new THREE.SkinnedMesh(data.geometry, skinMaterial()); m.bindMode = THREE.DetachedBindMode; m.bind(new THREE.Skeleton([...nodes, ...tw], inv), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.matrixAutoUpdate = false; m.visible = false; m.skeleton.computeBoneTexture();
    this.root = new THREE.Group(); this.root.add(this.k.root); game.scene.add(this.root, m); for (const s of ['shL', 'shR', 'elL', 'elR']) this.k[s].matrixAutoUpdate = this.k[s].matrixWorldAutoUpdate = false; this.tall = 1.62; this.drop = 0; this.phase = 0; this.walk = 0; this.vel = v(); this.last = v(); this.turn = { left: 0, right: 0 }; this.low = { left: 0, right: 0 }; this.belt = new THREE.Matrix4();
  }
  update(dt, on) {
    this.mesh.visible = on; if (!on) return; if (this.game.car?.seated) return this.sit(dt, this.game.car); const { k, root } = this, b = this.game.body, head = b.head, by = b.yaw, floor = this.game.rig.position.y; this.tall += (clamp(Math.max(this.tall, head.y - floor), 1.45, 1.95) - this.tall) * ease(3, dt); const s = this.tall / 1.752; root.scale.set(s * .92, s, s * .86); root.rotation.y = by;
    // the neck is under and just behind your eyes; looking straight down puts your head out over your chest
    const e = this.game.headM.elements, down = smooth(.45, .95, e[9]); P.set(0, -.15 * s, (.125 + .15 * down) * s).applyAxisAngle(UP, by).add(head); const fl = floor; if (dt > 0) { D.copy(P).sub(this.last).divideScalar(dt); if (D.length() < 14) this.vel.lerp(D, ease(7, dt)); this.last.copy(P); } this.vel.y = 0;
    const raw = Math.max(0, fl + 1.6018 * s - P.y); this.drop += (raw - this.drop) * ease(raw > .25 * s ? 12 : 6, dt); const q = Math.max(0, this.drop - .03), drop = q * q * q / (q * q + .008), ny = fl + 1.6018 * s - drop, hip = .98 * s, hh = clamp(hip - drop * .6, .42 * s, hip), lean = Math.acos(clamp((ny - fl - hh) / (.6218 * s), .25, 1));
    k.body.rotation.set(-lean, 0, 0); k.root.position.y = (hh - hip + clamp(P.y - ny, -.25, .12)) / s; const ha = Math.acos(clamp(1 - (hip - hh) / (.44 * s), 0, 1)); this.legs(ha, dt, by); root.position.set(P.x, fl, P.z); root.updateMatrixWorld(true);
    A.set(0, .6218, 0).applyMatrix4(k.body.matrixWorld); root.position.x += P.x - A.x; root.position.z += P.z - A.z; root.updateMatrixWorld(true); this.arm('left', -1, s, dt); this.arm('right', 1, s, dt); for (const y of this.yoke) this.shoulder(y); this.belt.copy(k.body.matrixWorld);
  }
  /** behind a wheel: hips on the seat, back against it, feet on the pedals */
  sit(dt, car) {
    const { k, root } = this, g = this.game, head = g.body.head, by = g.body.yaw, s = this.tall / 1.752, e = g.headM.elements, down = smooth(.45, .95, e[9]); root.scale.set(s * .92, s, s * .86); root.rotation.y = by; P.set(0, -.15 * s, (.125 + .12 * down) * s).applyAxisAngle(UP, by).add(head); this.last.copy(P); this.vel.set(0, 0, 0); this.drop = 0;
    H.copy(HIP).applyMatrix4(car.root.matrixWorld); D.subVectors(P, H).applyAxisAngle(UP, -by); k.body.rotation.set(Math.atan2(D.z, D.y), 0, -Math.atan2(D.x, D.y)); k.root.position.y = 0; const gas = car.gas, br = car.brake;
    for (const [i, L] of [[0, 'L'], [1, 'R']]) { const f = i ? gas * .5 + br : 0; k['hip' + L].rotation.set(1.52, 0, (i ? -.02 : -.12) + (i ? .06 * br : 0)); k['knee' + L].rotation.x = -1.02 + .06 * f; k['foot' + L].rotation.x = .12 - (i ? .2 * f : 0); }
    root.position.set(H.x, H.y - .98 * s, H.z); root.updateMatrixWorld(true); A.set(0, .6218, 0).applyMatrix4(k.body.matrixWorld); root.position.add(D.subVectors(P, A)); root.updateMatrixWorld(true); this.arm('left', -1, s, dt); this.arm('right', 1, s, dt); for (const y of this.yoke) this.shoulder(y); this.belt.copy(k.body.matrixWorld);
  }
  legs(ha, dt, by) {
    const { k } = this, sp = this.vel.length(); this.walk += ((sp > .35 ? 1 : 0) - this.walk) * ease(8, dt); const c = Math.cos(by), n = Math.sin(by), m = Math.max(sp, .3), fo = -(this.vel.x * n + this.vel.z * c) / m, la = (this.vel.x * c - this.vel.z * n) / m; this.phase = (this.phase + 6.2832 * (.85 + .16 * Math.min(sp, 6)) * dt) % 6.2832; const r = smooth(1, 6, sp), a0 = .22 + .4 * r, kn = .4 + .7 * r, w = this.walk;
    for (const [i, L] of [[0, 'L'], [1, 'R']]) { const p = this.phase + i * Math.PI, up = .5 + .5 * Math.cos(p + .25), hx = ha + fo * a0 * Math.sin(p) + .24 * kn * up * (1 - .6 * Math.abs(fo)), kx = -ha - .06 - kn * up * up, H0 = ha + .03 * (i ? -1 : 1), K0 = -ha - .06; k['hip' + L].rotation.set(H0 + (hx - H0) * w, 0, (i ? .05 : -.05) + la * .2 * Math.sin(p) * w); k['knee' + L].rotation.x = K0 + (kx - K0) * w; const flat = -(k['hip' + L].rotation.x + k['knee' + L].rotation.x); k['foot' + L].rotation.x = flat * (1 - .45 * w * up); }
  }
  /** two bones from the shoulder to the wrist, with the elbow down and out. dx is where the middle of the arm sits in its own joint */
  arm(side, sd, s, dt) {
    const hand = this.game.hands[side], sh = sd < 0 ? this.k.shL : this.k.shR, el = sd < 0 ? this.k.elL : this.k.elR, tw = this.twist[side], dx = -sd * AXIS, by = this.game.body.yaw; S.copy(sh.userData.p0); S.x += dx; S.applyMatrix4(this.k.body.matrixWorld); if (hand.input.on) { W.setFromMatrixPosition(hand.model.root.matrixWorld); hand.model.root.getWorldQuaternion(Q3); } else { W.set(sd * .03, -.52 * s, -.06).applyAxisAngle(UP, by).add(S); Q3.setFromEuler(EUL.set(-1.5, by, 0)); }
    D.subVectors(W, S); let l = D.length() || 1e-3; const full = (UPPER + FORE) * s, lead = .075 * s * smooth(.7, 1.15, l / full); S.addScaledVector(D, lead / l); D.subVectors(W, S); l = D.length(); D.divideScalar(l);                         // the shoulder rolls forward before the arm has to stretch
    const r = l / full, st = r > .86 ? Math.max(1, r / (.86 + .125 * (1 - Math.exp(-(r - .86) / .125)))) : 1, L1 = UPPER * s * st, L2 = FORE * s * st; let dn = smooth(.45, .9, (S.y - W.y) / l); dn = this.low[side] += (dn - this.low[side]) * ease(9, dt);
    P.set(sd * (.6 - .2 * dn), -1 + .9 * dn, .3 + .7 * dn).applyAxisAngle(UP, by); /* the elbow also leans the way the hand is turned */ P.addScaledVector(A.set(0, 0, 1).applyQuaternion(Q3), .55).addScaledVector(A.set(sd, 0, 0).applyQuaternion(Q3), .45); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-6) P.set(0, -1, 0); P.normalize(); const c = clamp((L1 * L1 + l * l - L2 * L2) / (2 * l), -L1, L1), h = Math.sqrt(Math.max(0, L1 * L1 - c * c)); E.copy(S).addScaledVector(D, c).addScaledVector(P, h);
    U.subVectors(E, S).normalize(); F.subVectors(W, E).normalize(); Z.copy(F).addScaledVector(U, -F.dot(U)); if (Z.lengthSq() < 1e-6) Z.copy(P).negate(); Z.normalize().negate(); Y.copy(U).negate(); X.crossVectors(Y, Z).normalize(); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); const w = 1.02, ln = s * st;
    const put = (o, at, q) => { o.matrixWorld.compose(H.set(dx * w, 0, 0).applyQuaternion(q).negate().add(at), q, a1.set(w, ln, w)); }; put(sh, S, Q); Q2.copy(Q).multiply(Q3b.setFromAxisAngle(a2.set(1, 0, 0), Math.acos(clamp(U.dot(F), -1, 1))));
    // how far the hand is turned round the forearm: the elbow end follows a little, the wrist end all the way
    A.copy(F).negate(); a3.set(0, 0, 1).applyQuaternion(Q2); a4.set(sd, 0, 0).applyQuaternion(Q3); a4.addScaledVector(A, -a4.dot(A)); let t = this.turn[side]; if (a4.lengthSq() > .06) { a4.normalize(); const g = Math.atan2(a5.crossVectors(a3, a4).dot(A), a3.dot(a4)); t += wrap(g - t); if (t > 3.5) t -= 6.2832; if (t < -3.5) t += 6.2832; this.turn[side] = t; }
    put(el, E, Q.setFromAxisAngle(A, t * .5).multiply(Q2)); put(tw, E, Q.setFromAxisAngle(A, t).multiply(Q2)); if (hand.input.on) { X.set(0, 0, sd).applyQuaternion(Q); Y.crossVectors(A, X); hand.model.setForearm(Q2.copy(Q3).invert().multiply(Q.setFromRotationMatrix(M.makeBasis(X, Y, A))), ln); } sh.matrix.copy(N.copy(this.k.body.matrixWorld).invert()).multiply(sh.matrixWorld);
  }
  /** two more joints inside the shoulder, so sleeve and chest stay one piece however the arm points. a: half way between chest and arm. b: the arm with half its twist */
  shoulder(y) {
    const { s, sh } = y, m = sh.matrix, e = m.elements, bd = this.k.body; a1.set(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])); D.set(-e[4], -e[5], -e[6]).divideScalar(a1.y); H.set(s * 1.02, 0, 0).add(D).normalize(); Q.setFromUnitVectors(a2.set(s * Math.SQRT1_2, -Math.SQRT1_2, 0), H);
    a3.copy(y.k).applyMatrix4(m).add(a4.copy(y.k).add(sh.userData.p0)).multiplyScalar(.5); y.a.matrixWorld.multiplyMatrices(bd.matrixWorld, M.compose(a3, Q, ONE)); a4.set(0, -1, 0).applyQuaternion(Q); Q2.setFromUnitVectors(a4, D).multiply(Q); a5.set(1, 0, 0).applyQuaternion(Q2); a6.set(e[0], e[1], e[2]).divideScalar(a1.x); const t = Math.atan2(a3.crossVectors(a5, a6).dot(D), a5.dot(a6)); Q3.setFromAxisAngle(D, t * .5).multiply(Q2); a3.copy(y.k2).applyMatrix4(m); y.b.matrixWorld.multiplyMatrices(bd.matrixWorld, M.compose(a3, Q3, a1));
  }
}
const EUL = new THREE.Euler(0, 0, 0, 'YXZ'), Q3b = new THREE.Quaternion();
