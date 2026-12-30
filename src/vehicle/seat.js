// Getting in and out: a short blink, and from then on your seat goes where the car goes.
import * as THREE from 'three';
import { ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
export class Seat {
  constructor(car) { this.car = car; this.game = car.game; this.in = false; this.side = 0; /* 1: beside the driver */ this.rel = new THREE.Matrix4(); this.job = null; this.off = 0; const m = this.lid = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 8), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); m.renderOrder = 99; m.frustumCulled = false; m.visible = false; this.game.scene.add(m); }
  get eye() { const e = this.car.spec.eye; return this.side ? (this.eye_ ??= new THREE.Vector3()).copy(e).setX(-e.x) : e; }
  blink(f) { if (!this.job) this.job = { t: 0, f }; }
  sit(side = 0) { if (!this.in) this.blink(() => { this.side = side; this.in = true; this.align(); if (!side) this.car.sat(true); }); if (this.job?.f) this.side = side; }
  /** your head, wherever it is, comes to the driver's place, looking ahead */
  align() { const e = this.game.headL.elements; this.rel.makeRotationAxis(Y, -Math.atan2(e[8], e[10])); V.set(e[12], e[13], e[14]).applyMatrix4(N.extractRotation(this.rel)); this.rel.setPosition(W.copy(this.eye).sub(V)); this.calm(); this.off = 0; }
  calm() { for (const h of Object.values(this.game.hands)) h.input.forgetMotion(); }
  /** where there is room to stand: beside this door, the other one, or else in front and behind */
  way(side = -1) { const [x0, z0] = this.car.spec.out, l = this.car.half[1] + .7; for (const [x, z] of [[side * x0, z0], [-side * x0, z0], [side * (x0 - .15), 1.4], [-side * (x0 - .15), 1.4], [side * (x0 - .3), z0 - .15], [-side * (x0 - .3), z0 - .15], [0, l], [0, -l]]) if (this.room(x, z)) return { p: this.room(x, z), s: Math.sign(x) || side }; return null; }
  /** a place beside the car, on the ground, if somebody could stand there */
  room(x, z) { const p = W.set(x, 0, z).applyMatrix4(this.car.root.matrixWorld).setY(0); return this.game.range.free(p, .3) && !this.game.garage.list.some(c => c !== this.car && c.over(p)) ? p.clone() : null; }
  /** out of the door and onto your feet */
  leave(side = -1) { if (this.in) this.blink(() => { const spot = this.way(side)?.p; if (!spot) return; const e = this.game.rig.matrixWorld.elements; this.put(spot, Math.atan2(e[8], e[10])); }); }
  /** put somewhere outside, standing, looking at something */
  stand(p, look) { this.blink(() => { const e = this.game.headL.elements, y = Math.atan2(-(look.x - p.x), -(look.z - p.z)); this.put(p, y - Math.atan2(e[8], e[10])); this.game.body.yaw = y; }); }
  put(p, yaw) {
    const { rig, headL } = this.game, was = this.in; this.in = false; this.game.perch?.left(); rig.rotation.set(0, yaw, 0); rig.position.set(0, 0, 0); rig.updateMatrixWorld(true); V.setFromMatrixPosition(M.multiplyMatrices(rig.matrixWorld, headL)); rig.position.set(p.x - V.x, 0, p.z - V.z); rig.updateMatrixWorld(true);
    for (const h of Object.values(this.game.hands)) if (h.held?.car) h.drop(); this.calm(); if (was) { if (!this.side) this.car.sat(false); this.side = 0; }
  }
  /** before the hands are read: the seat carries you */
  carry(dt) {
    const g = this.game; M.multiplyMatrices(this.car.frame, this.rel).decompose(g.rig.position, g.rig.quaternion, S); g.rig.updateMatrixWorld(true); g.headM.multiplyMatrices(g.rig.matrixWorld, g.headL); g.body.head.setFromMatrixPosition(g.headM);
    // somebody who sits down for real, or shifts for good, ends up in the seat again
    V.copy(g.body.head).applyMatrix4(this.car.inner).sub(this.eye); const far = Math.abs(V.y) > .2 || Math.hypot(V.x, V.z) > .5; this.off = far ? this.off + dt : 0; if (this.off > 1.1) this.slip = 1; if (this.slip) { const k = ease(6, dt); this.rel.elements[12] -= V.x * k; this.rel.elements[13] -= V.y * k; this.rel.elements[14] -= V.z * k; if (V.length() < .03) this.slip = 0; }
  }
  update(dt) {
    const j = this.job, m = this.lid; if (!j) { m.visible = false; return; } j.t += dt; if (j.f && j.t > .13) { j.f(); j.f = null; } m.visible = true; m.position.copy(this.game.body.head); m.material.opacity = j.f ? Math.min(1, j.t / .11) : Math.max(0, 1 - (j.t - .17) / .16); if (j.t > .34) this.job = null;
  }
}
