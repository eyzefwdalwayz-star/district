// Rapier, wrapped: static boxes, loose things that can be dropped and thrown, and one ray for bullets.
import * as THREE from 'three';
import RAPIER from '../../vendor/rapier/rapier.mjs';

const NP = { x: 0, y: 0, z: 0 }, P = new THREE.Vector3(), Q = new THREE.Quaternion();
export class Physics {
  static async create() { const say = console.warn; console.warn = (...a) => /deprecated parameters/.test(a[0]) || say(...a); try { await RAPIER.init(); } finally { console.warn = say; } return new Physics(); }
  constructor() { this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = 1 / 90; this.loose = new Set(); this.acc = 0; this.owner = new Map(); this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); this.events = new RAPIER.EventQueue(true); this.onImpact = null; this.onBody = null; this.hooks = new Set(); this.limbs = new Map(); /* parts of one body push each other apart, except where they are joined or not clear of each other yet */ this.filter = { filterContactPair: (a, b) => { const p = this.limbs.get(a), q = this.limbs.get(b); if (p?.body.through && this.owner.get(b) === p.body.through || q?.body.through && this.owner.get(a) === q.body.through) return null; /* on the way out of a car */ return p && q && p.body === q.body && !p.body.apart(p.i, q.i) ? null : RAPIER.SolverFlags.COMPUTE_IMPULSE; }, filterIntersectionPair: () => true }; }
  /** a box that never moves. what = anything the bullet code wants to know about it */
  box(pos, size, what, quat) { const d = RAPIER.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2).setTranslation(...pos).setFriction(.8).setRestitution(.15); if (quat) d.setRotation(quat); const c = this.world.createCollider(d); this.owner.set(c.handle, what); return c; }
  /** something that is moved by the game, not by the world (a swinging plate) */
  mover(size, what) { const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), c = this.world.createCollider(RAPIER.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2), b); this.owner.set(c.handle, what); return b; }
  /** loose thing: shapes = [{ size, pos }] or [{ radius, half, pos }] in the object's own space */
  body(obj, shapes, { mass = 1, friction = .7, bounce = .15, what = null, on = false } = {}) {
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setLinearDamping(.12).setAngularDamping(.6).setCanSleep(true)); let vol = 0; const v = shapes.map(s => s.ball ? 4.19 * s.ball ** 3 : s.size ? s.size[0] * s.size[1] * s.size[2] : Math.PI * s.radius ** 2 * s.half * 2); v.forEach(x => vol += x);
    for (const s of shapes) { const d = s.ball ? RAPIER.ColliderDesc.ball(s.ball) : s.size ? RAPIER.ColliderDesc.cuboid(...s.size.map(x => Math.max(.002, x / 2))) : RAPIER.ColliderDesc.cylinder(s.half, s.radius); d.setTranslation(...(s.pos ?? [0, 0, 0])).setDensity(mass / vol).setFriction(friction).setRestitution(bounce).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS); if (s.quat) d.setRotation(s.quat); this.owner.set(this.world.createCollider(d, b).handle, what); }
    const L = { obj, body: b, p0: new THREE.Vector3(), q0: new THREE.Quaternion(), p1: new THREE.Vector3(), q1: new THREE.Quaternion(), hush: 0 }; b.userData = L; this.loose.add(L); if (!on) b.setEnabled(false); else this.put(L); return L;
  }
  /** start simulating from where the object is now */
  put(L, vel, spin) { L.obj.updateWorldMatrix(true, false); L.obj.matrixWorld.decompose(L.p1, L.q1, new THREE.Vector3()); L.p0.copy(L.p1); L.q0.copy(L.q1); const b = L.body; b.setEnabled(true); b.setTranslation(L.p1, true); b.setRotation(L.q1, true); b.setLinvel(vel ?? { x: 0, y: 0, z: 0 }, true); b.setAngvel(spin ?? { x: 0, y: 0, z: 0 }, true); L.on = true; }
  /** one step of the world. The library's own step goes through every wall in the city each time to look for new ones; nothing is ever made during a step here */
  go() { const w = this.world; w.physicsPipeline.step(w.gravity, w.integrationParameters, w.islands, w.broadPhase, w.narrowPhase, w.bodies, w.colliders, w.softBodies, w.impulseJoints, w.multibodyJoints, w.ccdSolver, this.events, this.filter); }
  take(L) { L.body.setEnabled(false); L.on = false; }
  step(dt) {
    this.acc = Math.min(this.acc + dt, .05); const h = this.world.timestep;
    while (this.acc >= h) {
      this.acc -= h; for (const L of this.loose) if (L.on) { L.p0.copy(L.p1); L.q0.copy(L.q1); L.speed = L.body.isSleeping() ? 0 : Math.hypot(...Object.values(L.body.linvel())); }
      for (const k of this.hooks) k.pre(h); this.go(); for (const k of this.hooks) k.post(); for (const L of this.loose) if (L.on) { L.p1.copy(L.body.translation()); L.q1.copy(L.body.rotation()); }
      this.events.drainCollisionEvents((a, b, start) => { if (!start || !this.onImpact) return; for (const h of [a, b]) { const L = this.world.getCollider(h)?.parent()?.userData; if (L?.person) { if (L.on && L.speed > .9) this.onBody?.(L, L.speed); } else if (L?.on && L.speed > .5) this.onImpact(L, L.speed); } });
    }
    const a = this.acc / h; for (const L of this.loose) if (L.on) { L.obj.position.lerpVectors(L.p0, L.p1, a); L.obj.quaternion.slerpQuaternions(L.q0, L.q1, a); } for (const k of this.hooks) k.blend(a);
  }
  /** the nearest solid surface within far of a point: { d (below zero inside), n (away from it), what, body }. People are not in it */
  near(p, far, skip) { Object.assign(NP, { x: p.x, y: p.y, z: p.z }); const h = this.world.projectPoint(NP, false, undefined, undefined, undefined, undefined, c => { const w = this.owner.get(c.handle); return w !== skip && w?.kind !== 'body'; }); if (!h) return null; const o = this.found ??= { n: new THREE.Vector3() }, q = h.point; o.n.set(p.x - q.x, p.y - q.y, p.z - q.z); const l = o.n.length(); o.d = h.isInside ? -l : l; if (o.d > far) return null; if (l > 1e-6) o.n.multiplyScalar((h.isInside ? -1 : 1) / l); else o.n.set(0, 1, 0); o.what = this.owner.get(h.collider.handle); o.body = h.collider.parent(); return o; }
  /** the first thing a bullet meets */
  cast(from, dir, far, skip) { Object.assign(this.ray.origin, { x: from.x, y: from.y, z: from.z }); Object.assign(this.ray.dir, { x: dir.x, y: dir.y, z: dir.z }); const h = this.world.castRayAndGetNormal(this.ray, far, true, undefined, undefined, undefined, undefined, c => { const w = this.owner.get(c.handle); return w !== skip && w?.kind !== 'body' && !w?.shell; }); if (!h) return null; return { t: h.timeOfImpact, point: from.clone().addScaledVector(dir, h.timeOfImpact), normal: new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z), what: this.owner.get(h.collider.handle), body: h.collider.parent() }; }
}
/** boxes that roughly fill a model: cut into n slices along its length */
export function slabs(root, n = 5, skip = () => false) {
  const bb = Array.from({ length: n }, () => new THREE.Box3()), all = new THREE.Box3(), pts = []; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  root.traverse(o => { if (!o.isMesh || skip(o)) return; const a = o.geometry.attributes.position; m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < a.count; i += 3) { P.fromBufferAttribute(a, i).applyMatrix4(m); all.expandByPoint(P); pts.push(P.x, P.y, P.z); } });
  const L = all.max.z - all.min.z || 1; for (let i = 0; i < pts.length; i += 3) bb[Math.min(n - 1, (pts[i + 2] - all.min.z) / L * n | 0)].expandByPoint(P.set(pts[i], pts[i + 1], pts[i + 2]));
  return bb.filter(b => !b.isEmpty()).map(b => ({ size: b.getSize(new THREE.Vector3()).toArray(), pos: b.getCenter(new THREE.Vector3()).toArray() }));
}
