// Sitting on something that is not a car: a barber's chair, a bench, a seat in the bus. Your eyes come to the height of somebody who sits, wherever you really are, and pushing the stick gets you up.
import * as THREE from 'three';
import { ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Matrix4(), M = new THREE.Matrix4(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
export class Perch {
  constructor(game) { this.game = game; this.on = null; this.rel = new THREE.Matrix4(); this.off_ = 0; }
  /** o = { frame: where the seat is and which way it looks (-z), hip: height of the seat, eye, up: where you stand afterwards, gone() } */
  sit(o) { const g = this.game, s = g.garage.home.seat; if (this.on || s.job || g.car.seated || g.health.down || g.garage.deck) return false; s.blink(() => { this.on = o; this.off_ = 0; this.slip = 0; this.hold = true; /* the avatar sits in it like in a car */ o.spec = { hip: V.set(0, o.hip ?? .52, .06).clone(), wheels: 4 }; o.eye ??= new THREE.Vector3(0, (o.hip ?? .52) + .72, -.03); o.root = { matrixWorld: o.frame }; o.seat = { side: 1 }; const e = g.headL.elements; this.rel.makeRotationAxis(Y, -Math.atan2(e[8], e[10])); V.set(e[12], e[13], e[14]).applyMatrix4(N.extractRotation(this.rel)); this.rel.setPosition(W.copy(o.eye).sub(V)); for (const h of Object.values(g.hands)) h.input.forgetMotion(); o.sat?.(); }); return true; }
  up() { const o = this.on, g = this.game; if (!o || g.garage.home.seat.job) return; const at = o.up(); g.garage.home.seat.stand(at.p, at.look); }
  /** put somewhere else by something else: a cab, the police, waking up at home */
  left() { const o = this.on; if (!o) return; this.on = null; o.gone?.(); }
  get yaw() { const e = this.on.frame.elements; return Math.atan2(e[8], e[10]); }
  carry(dt) {
    const g = this.game, o = this.on, inv = N.copy(o.frame).invert(); M.multiplyMatrices(o.frame, this.rel).decompose(g.rig.position, g.rig.quaternion, S); g.rig.updateMatrixWorld(true); g.headM.multiplyMatrices(g.rig.matrixWorld, g.headL); g.body.head.setFromMatrixPosition(g.headM);
    V.copy(g.body.head).applyMatrix4(inv).sub(o.eye); const far = Math.abs(V.y) > .2 || Math.hypot(V.x, V.z) > .45; this.off_ = far ? this.off_ + dt : 0; if (this.off_ > 1.1) this.slip = 1; if (this.slip) { const k = ease(6, dt), e = this.rel.elements; e[12] -= V.x * k; e[13] -= V.y * k; e[14] -= V.z * k; if (V.length() < .03) this.slip = 0; }
    const L = g.hands.left.input, push = L.on ? Math.hypot(L.x, L.y) : 0; if (push < .3) this.hold = false; if (push > .75 && !this.hold && !o.stay?.()) this.up();
  }
}
