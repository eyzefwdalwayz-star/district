// Momentum between movements. The pose code may change its mind at any moment; a body can not. Whenever what is asked of a joint
// jumps, or changes speed faster than muscle could, the difference is kept as an offset that carries the old motion on and fades out.
// Steady movement passes through untouched, so nothing lags behind.
import * as THREE from 'three';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [W, X, E] = [v(), v(), v()], [Q, Q2] = [q(), q()];
export const log = (a, out) => { const k = a.w < 0 ? -1 : 1, s = Math.hypot(a.x, a.y, a.z); return s < 1e-6 ? out.set(a.x * 2 * k, a.y * 2 * k, a.z * 2 * k) : out.set(a.x, a.y, a.z).multiplyScalar(k * 2 * Math.atan2(s, a.w * k) / s); };
export const exp = (r, out) => { const a = r.length(); if (a < 1e-6) return out.set(r.x / 2, r.y / 2, r.z / 2, 1).normalize(); const s = Math.sin(a / 2) / a; return out.set(r.x * s, r.y * s, r.z * s, Math.cos(a / 2)); };
/** fades an offset x with speed s to nothing, without overshoot */
const fade = (x, s, w, dt) => { const e = Math.exp(-w * dt); X.copy(s).addScaledVector(x, w); x.addScaledVector(X, dt).multiplyScalar(e); s.addScaledVector(X, -w * dt).multiplyScalar(e); };

/** a turn */
export class FlowQ {
  constructor(rate = 13, limit = 150) { this.rate = rate; this.limit = limit; this.raw = q(); this.speed = v(); this.x = v(); this.s = v(); this.on = false; }
  /** changes target (this frame's wish) into what the body does. free = just remember, do not hold back */
  step(target, dt, free) {
    if (dt <= 0) return target; if (!this.on) { this.on = true; this.raw.copy(target); this.speed.set(0, 0, 0); this.x.set(0, 0, 0); this.s.set(0, 0, 0); return target; }
    log(Q.copy(this.raw).invert().premultiply(target), W); const jump = W.length() > Math.max(.32, 26 * dt);
    if (jump) { exp(this.x, Q).multiply(this.raw).multiply(Q2.copy(target).invert()); log(Q, this.x); } else { W.divideScalar(dt); E.subVectors(W, this.speed); const l = E.length(), most = this.limit * dt; if (l > most) this.s.addScaledVector(E, -(l - most) / l); this.speed.copy(W); }
    this.raw.copy(target); if (free) { this.x.set(0, 0, 0); this.s.set(0, 0, 0); return target; } fade(this.x, this.s, this.rate, dt); return this.x.lengthSq() < 1e-10 ? target : target.premultiply(exp(this.x, Q));
  }
}
/** a place */
export class FlowV {
  constructor(rate = 13, limit = 30, far = .12) { this.rate = rate; this.limit = limit; this.far = far; this.raw = v(); this.speed = v(); this.x = v(); this.s = v(); this.on = false; }
  step(target, dt, free) {
    if (dt <= 0) return target; if (!this.on) { this.on = true; this.raw.copy(target); this.speed.set(0, 0, 0); this.x.set(0, 0, 0); this.s.set(0, 0, 0); return target; }
    W.subVectors(target, this.raw); if (W.length() > Math.max(this.far, 8 * dt)) this.x.sub(W); else { W.divideScalar(dt); E.subVectors(W, this.speed); const l = E.length(), most = this.limit * dt; if (l > most) this.s.addScaledVector(E, -(l - most) / l); this.speed.copy(W); }
    this.raw.copy(target); if (free) { this.x.set(0, 0, 0); this.s.set(0, 0, 0); return target; } fade(this.x, this.s, this.rate, dt); return target.add(this.x);
  }
}
/** a number */
export class Flow1 {
  constructor(rate = 13, limit = 100, far = .4) { this.rate = rate; this.limit = limit; this.far = far; this.reset(); }
  reset(x) { this.raw = x; this.speed = this.x = this.s = 0; return x; }
  step(t, dt) {
    if (dt <= 0) return t; if (this.raw === undefined) return this.reset(t); let d = t - this.raw; if (Math.abs(d) > this.far) this.x -= d; else { d /= dt; const e = d - this.speed, most = this.limit * dt; if (Math.abs(e) > most) this.s -= e - Math.sign(e) * most; this.speed = d; }
    this.raw = t; const w = this.rate, k = Math.exp(-w * dt), b = this.s + w * this.x; this.x = (this.x + b * dt) * k; this.s = (this.s - w * b * dt) * k; return t + this.x;
  }
}
