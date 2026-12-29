// When a person stops holding themselves up: eleven solid parts, joined like a body and bounded like one, that start exactly where the animation was and with its speed.
import * as THREE from 'three';
import RAPIER from '../../vendor/rapier/rapier.mjs';
import { B } from './figure.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [A, C, D, E, W] = Array.from({ length: 5 }, v), [Q, Q2, Q3] = [q(), q(), q()];
// part, the bone it carries, the part it hangs from, share of the weight, limits [x, y, z] from..to seen from the parent (radians, as a turn)
const PARTS = [['pelvis', B.pelvis, -1, .15], ['chest', B.chest, 0, .33, [-.55, .24], [-.4, .4], [-.3, .3]], ['head', B.head, 1, .08, [-.6, .65], [-.9, .9], [-.5, .5]], ['armL', B.shL, 1, .03, [-.8, 2.5], [-.9, .9], [-2.1, .08]], ['armR', B.shR, 1, .03, [-.8, 2.5], [-.9, .9], [-.08, 2.1]], ['foreL', B.elL, 3, .025, [.03, 2.3], [-.8, .8], [-.12, .12]], ['foreR', B.elR, 4, .025, [.03, 2.3], [-.8, .8], [-.12, .12]], ['thighL', B.hipL, 0, .11, [-.3, 1.6], [-.5, .5], [-.65, .2]], ['thighR', B.hipR, 0, .11, [-.3, 1.6], [-.5, .5], [-.2, .65]], ['shinL', B.kneeL, 7, .055, [-2.2, -.02], [-.2, .2], [-.08, .08]], ['shinR', B.kneeR, 8, .055, [-2.2, -.02], [-.2, .2], [-.08, .08]]];
export const PART_OF = [0, 1, 1, 2, 3, 4, 5, 6, 5, 6, 7, 8, 9, 10, 9, 10];
const wrapQ = o => { if (o.w < 0) { o.x = -o.x; o.y = -o.y; o.z = -o.z; o.w = -o.w; } return o; }, log = (o, out) => { wrapQ(o); const s = Math.hypot(o.x, o.y, o.z); return s < 1e-6 ? out.set(o.x * 2, o.y * 2, o.z * 2) : out.set(o.x, o.y, o.z).multiplyScalar(2 * Math.atan2(s, o.w) / s); }, exp = (r, out) => { const a = r.length(); return a < 1e-6 ? out.set(r.x / 2, r.y / 2, r.z / 2, 1).normalize() : out.setFromAxisAngle(E.copy(r).divideScalar(a), a); };

export class Ragdoll {
  /** every part is solid to the floor, to other people and to the rest of its own body */
  constructor(physics, fig, slot, kg = 80, what) {
    this.tugs = []; this.physics = physics; this.fig = fig; const L = fig.look, S = L.seg, R = L.rest, world = physics.world, pairs = this.pairs = new Uint8Array(121); this.kg = kg; this.on = false; this.muscle = 0; this.parts = PARTS.map(([name, bone, parent, share, lx, ly, lz]) => ({ name, bone, parent, share, lim: lx && [lx, ly, lz], p0: v(), q0: q(), p1: v(), q1: q(), w: v(), goal: v(), c: v() }));
    const cap = (a, b, r) => ({ a, b, r }), len = [];
    this.parts.forEach((P, i) => {
      const s = S[P.bone]; let shape; const mass = kg * P.share;
      if (i < 2) { const lo = i ? S[1].box.clone().union(S[2].box) : S[0].box.clone(); if (i) { lo.min.y = R[1].y; lo.max.y = R[3].y - .05; lo.min.x = Math.max(lo.min.x, R[4].x - .02); lo.max.x = Math.min(lo.max.x, R[5].x + .02); } else lo.min.y = Math.max(lo.min.y, R[10].y - .1); const z = lo.getSize(v()).multiplyScalar(.5), k = .05; P.c.copy(lo.getCenter(v())); shape = RAPIER.ColliderDesc.roundCuboid(Math.max(.03, z.x * .88 - k), Math.max(.03, z.y * .94 - k), Math.max(.03, z.z * .86 - k), k); len[i] = z.y * 2; }
      else { let a = s.a, b = s.b, r = s.r; if (i === 2) { r = Math.min(.125, s.r * .95); } else if (i === 5 || i === 6) { b = S[P.bone + 2].b; r *= .95; } else if (i > 8) { b = v().copy(s.b).setY(.06); r = Math.min(r, .075); } else if (i > 6) r = Math.min(r, Math.abs(R[P.bone].x) * .92); else r *= .92; const h = Math.max(.01, a.distanceTo(b) / 2 - (i === 2 ? 0 : r * .55)); P.c.addVectors(a, b).multiplyScalar(.5); shape = RAPIER.ColliderDesc.capsule(h, r); len[i] = h * 2 + r * 2; }
      P.c.sub(R[P.bone]); const b = P.b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(.05).setAngularDamping(.35).setCanSleep(true).setCcdEnabled(i < 3)); shape.setTranslation(P.c.x, P.c.y, P.c.z).setMass(mass).setFriction(i > 8 ? .6 : i < 3 ? .5 : .45).setRestitution(.02).setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS); const add = c => { const k = world.createCollider(c, b); physics.owner.set(k.handle, what); physics.limbs.set(k.handle, { body: this, i }); (P.shapes ??= []).push(k); return k; }; add(shape);
      if (i > 8) { const f = S[P.bone + 2], e = f.box, z = e.getSize(v()).multiplyScalar(.5); /* short, so that a knee can fold over the toes; write() keeps the toes out of the floor */ P.toe = e.min.z - R[P.bone + 2].z; P.heel = e.max.z - R[P.bone + 2].z; add(RAPIER.ColliderDesc.roundCuboid(Math.max(.02, z.x - .03), .02, .035, .02).setTranslation(e.getCenter(v()).x - R[P.bone].x, .04 - R[P.bone].y, R[P.bone + 2].z - .03 - R[P.bone].z).setMass(1).setFriction(.6).setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS)); }
      P.I = mass * len[i] ** 2 / 12 + mass * .004; b.userData = { person: this, part: P, get on() { return this.person.on; }, get speed() { return this.v ?? 0; }, kind: 'body' }; b.setEnabled(false);
    });
    for (const P of this.parts) if (P.parent >= 0) { const o = this.parts[P.parent], a = i => v().copy(R[P.bone]).sub(R[i]), at = a(o.bone); const j = world.createImpulseJoint(RAPIER.JointData.spherical(at, { x: 0, y: 0, z: 0 }), o.b, P.b, true); j.setContactsEnabled(false); }
    this.floor = () => 0; this.hook = { pre: h => this.hold(h), post: () => { for (const P of this.parts) { P.p0.copy(P.p1); P.q0.copy(P.q1); P.p1.copy(P.b.translation()); P.q1.copy(P.b.rotation()); } }, blend: a => this.write(a) };
  }
  /** may these two parts of this body touch? */
  apart(i, j) { return this.pairs[i * 11 + j] === 1; }
  /** pairs that overlap when the fall begins (a hand held to a wound) are eased apart, and join in once they are clear */
  clear(all) {
    this.physics.world.propagateModifiedBodyPositionsToColliders(); const L = this.parts, set = (i, j, x) => { this.pairs[i * 11 + j] = this.pairs[j * 11 + i] = x; }; for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) { if (L[j].parent === i || L[i].parent === j) { set(i, j, 0); continue; } if (this.pairs[i * 11 + j] === 1 && !all) continue; let deep = 0; if (this.t < 2) for (const a of L[i].shapes) for (const b of L[j].shapes) { const c = a.contactCollider(b, 0); if (c && -c.distance > deep) { deep = -c.distance; A.copy(c.normal1); C.copy(c.point1); } } set(i, j, deep > .004 ? 2 : 1); if (deep > .004) this.ease(L[i], L[j], deep); }
  }
  /** two parts inside each other: a slow push along the shortest way out (A), at the place where they meet (C) */
  ease(p, q, deep) { const at = (P, out) => { const c = P.b.worldCom(), w = P.b.angvel(), u = P.b.linvel(); return out.set(w.x, w.y, w.z).cross(D.copy(C).sub(c)).add(u); }, now = at(q, E).sub(at(p, W)).dot(A), want = Math.min(1.5, .25 + deep * 16) - now; if (want <= 0) return; const J = want / (1 / p.b.mass() + 1 / q.b.mass()) * .8; q.b.applyImpulseAtPoint(D.copy(A).multiplyScalar(J), C, true); p.b.applyImpulseAtPoint(D.copy(A).multiplyScalar(-J), C, true); }
  /** from the pose now; vel(bone, out) gives how fast each part was moving, spin(bone, out) how fast it turned */
  start(vel, spin) {
    const f = this.fig; this.on = true; this.t = 0; this.still = 0; for (const P of this.parts) { P.p1.copy(f.wp[P.bone]); P.q1.copy(f.wq[P.bone]); P.p0.copy(P.p1); P.q0.copy(P.q1); P.b.setEnabled(true); P.b.setTranslation(P.p1, true); P.b.setRotation(P.q1, true); P.b.setLinvel(vel(P.bone, A), true); P.b.setAngvel(spin(P.bone, C), true); } this.physics.hooks.add(this.hook); this.clear(true); this.check = .08;
  }
  stop() { this.tugs.length = 0; if (!this.on) return; this.on = false; this.physics.hooks.delete(this.hook); for (const P of this.parts) P.b.setEnabled(false); }
  /** a hand holds on to it: g = { bone, now, target, vel } */
  tug(g) { const P = this.parts[PART_OF[g.bone]]; P.b.wakeUp(); this.tugs.push({ g, P, at: v().copy(g.now).sub(P.b.translation()).applyQuaternion(q().copy(P.b.rotation()).invert()) }); }
  haul(h) {
    for (let i = this.tugs.length; i--;) { const { g, P, at } = this.tugs[i]; if (g.o.hold !== g) { this.tugs.splice(i, 1); continue; } W.copy(at).applyQuaternion(Q.copy(P.b.rotation())).add(P.b.translation()); const c = P.b.worldCom(), w = P.b.angvel(), u = P.b.linvel(); A.set(w.x, w.y, w.z).cross(D.copy(W).sub(c)).add(u); D.subVectors(g.target, W).clampLength(0, .35).multiplyScalar(2300).addScaledVector(A, -85); if (g.vel) D.addScaledVector(E.copy(g.vel).clampLength(0, 3), 75); /* one arm can only lift so much */ D.clampLength(0, 760); P.b.applyImpulseAtPoint(D.multiplyScalar(h), W, true); }
  }
  push(bone, point, dir, J) { const b = this.parts[PART_OF[bone]].b; b.applyImpulseAtPoint({ x: dir.x * J, y: dir.y * J, z: dir.z * J }, point, true); }
  /** the pose the muscles try for (each joint a turn from the parent), and how hard */
  aim(name, x, y, z) { this.parts.find(P => P.name === name).goal.set(x, y, z); }
  /** muscles and joint limits: works on turning speed directly, so it can never add wild energy */
  hold(h) {
    if (this.tugs.length) this.haul(h); this.t += h; if (this.through && this.t > 1.1) this.through = null; if (this.t > this.check && this.t < 2.2) { this.check += .04; this.clear(); } const L = this.parts; if (L.every(P => P.b.isSleeping())) return; for (const P of L) { P.w.copy(P.b.angvel()); P.q1.copy(P.b.rotation()); } const k = this.muscle;
    for (const P of L) {
      if (P.parent < 0) continue; const o = L[P.parent]; Q.copy(o.q1).invert(); Q2.copy(Q).multiply(P.q1); log(Q2, A); let out = 0; C.set(Math.min(P.lim[0][1], Math.max(P.lim[0][0], A.x)), Math.min(P.lim[1][1], Math.max(P.lim[1][0], A.y)), Math.min(P.lim[2][1], Math.max(P.lim[2][0], A.z))); out = Math.min(1, C.distanceTo(A) / .12); const own = k * (P.name === 'head' ? 1.2 : 1) * (P.give ?? 1); C.lerp(P.goal, own * (1 - out) * .999); if (out === 0 && own <= .001) { D.subVectors(P.w, o.w).multiplyScalar(-Math.min(.5, h * 2.2)); } else {
        exp(C, Q3); Q3.premultiply(o.q1); Q.copy(P.q1).invert(); Q3.multiply(Q); log(Q3, D); const f = 7 + Math.max(24 * out, 15 * own), z = 2 * .9 * f * h, n = 1 + z + f * f * h * h, e = f * f * h, s = Math.max(out, Math.min(1, own * 1.4)); D.multiplyScalar(e * s / n).addScaledVector(E.subVectors(P.w, o.w), -z * s / n); if (D.length() > 6) D.setLength(6); }
      const a = o.I / (o.I + P.I); P.w.addScaledVector(D, a); o.w.addScaledVector(D, -(1 - a));
    }
    for (const P of L) { if (P.w.length() > 22) P.w.setLength(22); P.b.setAngvel(P.w, false); }
  }
  write(a) {
    const f = this.fig, L = this.parts; let e = 0; for (const P of L) { W.copy(P.p1).sub(P.p0); e = Math.max(e, W.length() * 90); P.b.userData.v = W.length() * 90; } this.speed = e;
    const g = (i, out) => out.slerpQuaternions(L[i].q0, L[i].q1, a); f.at.lerpVectors(L[0].p0, L[0].p1, a); f.turn.identity(); g(0, f.q[0]); f.joint(0); g(1, Q); f.q[1].copy(f.wq[0]).invert().multiply(Q); f.q[1].slerp(Q2.identity(), .5); f.joint(1); f.setWorld(2, Q); f.wp[2].copy(f.off[2]).applyQuaternion(f.wq[1]).add(f.wp[1]);
    // the chest hangs where the body put it, not where a bent waist would
    C.lerpVectors(L[1].p0, L[1].p1, a); f.wp[1].addScaledVector(D.subVectors(C, f.wp[2]), .5); f.wp[2].copy(C);
    for (const P of L) if (P.parent > 0 || P.bone >= B.hipL && P.parent >= 0) { g(L.indexOf(P), Q); f.joint(P.bone); f.setWorld(P.bone, Q); if (P.bone === B.elL || P.bone === B.elR || P.bone === B.kneeL || P.bone === B.kneeR) f.joint(P.bone + 2); }
    for (const P of L) if (P.toe !== undefined) { const k = P.bone + 2; for (const z of [P.toe, P.heel]) { A.set(0, -.03, z).applyQuaternion(f.wq[k]); const low = this.floor(f.wp[k]) + .004 - (f.wp[k].y + A.y); if (low > 0) { C.set(1, 0, 0).applyQuaternion(f.wq[k]); f.setWorld(k, Q.setFromAxisAngle(C, Math.min(.9, low / Math.abs(z)) * Math.sign(-z)).multiply(f.wq[k])); } } }
  }
}
