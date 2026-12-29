// Getting in and out: a short blink, and from then on your seat goes where the car goes.
import * as THREE from 'three';
import { ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
export const EYE = new THREE.Vector3(-.38, 1.25, .2), HIP = new THREE.Vector3(-.38, .56, .27);
export class Seat {
  constructor(car) { this.car = car; this.game = car.game; this.in = false; this.rel = new THREE.Matrix4(); this.job = null; this.off = 0; const m = this.lid = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 8), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); m.renderOrder = 99; m.frustumCulled = false; m.visible = false; this.game.scene.add(m); }
  blink(f) { if (!this.job) this.job = { t: 0, f }; }
  sit() { if (!this.in) this.blink(() => { this.in = true; this.align(); this.car.sat(true); }); }
  /** your head, wherever it is, comes to the driver's place, looking ahead */
  align(only) {
    const L = this.game.headL, e = L.elements; if (!only) { const y = Math.atan2(e[8], e[10]); this.rel.makeRotationAxis(Y, -y); } V.set(e[12], e[13], e[14]).applyMatrix4(N.extractRotation(this.rel)); this.rel.setPosition(W.copy(EYE).sub(V)); for (const h of Object.values(this.game.hands)) h.input.forgetMotion(); this.off = 0;
  }
  /** where there is room to stand: beside this door, the other one, or else in front and behind */
  way(side = -1) { for (const [x, z] of [[side * 1.75, .35], [-side * 1.75, .35], [side * 1.6, 1.4], [-side * 1.6, 1.4], [side * 1.45, .2], [-side * 1.45, .2], [0, 3.1], [0, -3.1]]) { const p = W.set(x, 0, z).applyMatrix4(this.car.root.matrixWorld).setY(0); if (this.game.range.free(p, .3) && !this.game.garage.list.some(c => c !== this.car && c.over(p))) return { p: p.clone(), s: Math.sign(x) || side }; } return null; }
  /** out of the door and onto your feet */
  leave(side = -1) {
    if (!this.in) return; this.blink(() => { const c = this.car, spot = this.way(side)?.p; if (!spot) return; const { rig, headL } = this.game; this.in = false; V.set(0, 0, -1).transformDirection(rig.matrixWorld); const y = Math.atan2(-V.x, -V.z); rig.position.set(0, 0, 0); rig.rotation.set(0, y, 0); rig.updateMatrixWorld(true); V.setFromMatrixPosition(M.multiplyMatrices(rig.matrixWorld, headL)); rig.position.set(spot.x - V.x, 0, spot.z - V.z); rig.updateMatrixWorld(true); for (const h of Object.values(this.game.hands)) { if (h.held?.car) h.drop(); h.input.forgetMotion(); } c.sat(false); });
  }
  /** put somewhere outside, standing, looking at something */
  stand(p, look) { this.blink(() => { const { rig, headL } = this.game, e = headL.elements; if (this.in) { this.in = false; for (const h of Object.values(this.game.hands)) if (h.held?.car) h.drop(); this.car.sat(false); } const y = Math.atan2(-(look.x - p.x), -(look.z - p.z)) - Math.atan2(e[8], e[10]); rig.rotation.set(0, y, 0); rig.position.set(0, 0, 0); rig.updateMatrixWorld(true); V.setFromMatrixPosition(M.multiplyMatrices(rig.matrixWorld, headL)); rig.position.set(p.x - V.x, 0, p.z - V.z); rig.updateMatrixWorld(true); this.game.body.yaw = y + Math.atan2(e[8], e[10]); for (const h of Object.values(this.game.hands)) h.input.forgetMotion(); }); }
  /** before the hands are read: the seat carries you */
  carry(dt) {
    const g = this.game; M.multiplyMatrices(this.car.root.matrixWorld, this.rel).decompose(g.rig.position, g.rig.quaternion, S); g.rig.updateMatrixWorld(true); g.headM.multiplyMatrices(g.rig.matrixWorld, g.headL); g.body.head.setFromMatrixPosition(g.headM);
    // somebody who sits down for real, or shifts for good, ends up in the seat again
    V.copy(g.body.head).applyMatrix4(this.car.inv).sub(EYE); const far = Math.abs(V.y) > .2 || Math.hypot(V.x, V.z) > .5; this.off = far ? this.off + dt : 0; if (this.off > 1.1) this.slip = 1; if (this.slip) { const k = ease(6, dt); this.rel.elements[12] -= V.x * k; this.rel.elements[13] -= V.y * k; this.rel.elements[14] -= V.z * k; if (V.length() < .03) this.slip = 0; }
  }
  update(dt) {
    const j = this.job, m = this.lid; if (!j) { m.visible = false; return; } j.t += dt; if (j.f && j.t > .13) { j.f(); j.f = null; } m.visible = true; m.position.copy(this.game.body.head); m.material.opacity = j.f ? Math.min(1, j.t / .11) : Math.max(0, 1 - (j.t - .17) / .16); if (j.t > .34) this.job = null;
  }
}
