// What each controller is doing. A hand's own frame sits in the middle of the fist and points where the controller points.
import * as THREE from 'three';
import { settings } from '../core/settings.js';

const M = new THREE.Matrix4(), S = new THREE.Vector3(), dq = new THREE.Quaternion(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), junk = new THREE.Vector3();
const BTN = { trigger: 0, grip: 1, stick: 3, a: 4, b: 5 };
export class HandInput {
  constructor(side) {
    this.side = side; this.on = false; this.pos = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.matrix = new THREE.Matrix4(); this.x = 0; this.y = 0; this.src = null;
    for (const k in BTN) this[k] = { v: 0, down: false, hit: false, up: false, touch: false }; this.trail = [];
  }
  read(frame, ref, src, rig) {
    this.src = src; const g = src?.gripSpace && frame.getPose(src.gripSpace, ref), r = src && frame.getPose(src.targetRaySpace, ref), pad = src?.gamepad;
    if (g && r && pad) {
      const lost = !this.on; this.on = true; const p = g.transform.position, q = r.transform.orientation; this.pos.set(p.x, p.y, p.z).applyMatrix4(rig.matrixWorld);
      this.quat.set(q.x, q.y, q.z, q.w).multiply(tilt.setFromAxisAngle(X, settings.gripAngle * Math.PI / 180)).premultiply(dq.setFromRotationMatrix(rig.matrixWorld)); this.matrix.compose(this.pos, this.quat, S.set(1, 1, 1));
      const T = this.trail; if (lost) T.length = 0; T.push({ t: frame.predictedDisplayTime ?? performance.now(), p: this.pos.clone(), q: this.quat.clone() }); if (T.length > 7) T.shift();
    } else this.on = false;
    for (const k in BTN) { const b = this[k], s = this.on ? pad.buttons[BTN[k]] : null, was = b.down; b.v = s?.value ?? 0; b.touch = !!s?.touched; b.down = k === 'grip' ? b.v > (was ? .3 : .55) : k === 'trigger' ? b.v > (was ? .35 : .55) : !!s?.pressed; b.hit = b.down && !was; b.up = was && !b.down; }
    const dead = v => Math.abs(v) < .15 ? 0 : (v - Math.sign(v) * .15) / .85; this.x = this.on ? dead(pad.axes[2] ?? 0) : 0; this.y = this.on ? dead(pad.axes[3] ?? 0) : 0;
  }
  /** how fast the hand is moving, for throwing (m/s) */
  velocity(out) { const T = this.trail; if (T.length < 3) return out.set(0, 0, 0); const a = T[0], b = T.at(-1), dt = Math.max(.008, (b.t - a.t) / 1000); return out.copy(b.p).sub(a.p).divideScalar(dt); }
  /** how fast it is turning (rad/s) */
  spin(out) { const T = this.trail; if (T.length < 3) return out.set(0, 0, 0); const a = T[0], b = T.at(-1), dt = Math.max(.008, (b.t - a.t) / 1000); dq.copy(b.q).multiply(junkQ.copy(a.q).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const k = 2 * Math.acos(Math.min(1, dq.w)), s = Math.sqrt(Math.max(1e-9, 1 - dq.w * dq.w)); return out.set(dq.x, dq.y, dq.z).multiplyScalar(k / s / dt); }
  forgetMotion() { this.trail.length = 0; }
  /** a blow landing: one hard knock, then it rings on a little */
  thump(power, ms) { this.buzz(power, ms); setTimeout(() => this.buzz(power * .38, ms * 1.3), ms + 12); }
  buzz(power, ms) { const p = Math.min(1, power * settings.haptics); if (p > .01) { const h = this.src?.gamepad?.hapticActuators?.[0]; try { h?.pulse?.(p, ms)?.catch?.(() => {}); } catch { /* some controllers can't */ } } }
}
const junkQ = new THREE.Quaternion();
