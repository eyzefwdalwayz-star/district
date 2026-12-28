// Feet. A planted foot never slides: the body moves over it, and when it is left behind it takes a step to where it will be needed.
// Walking, turning on the spot, backing away and catching your balance after a hit are all the same thing.
import * as THREE from 'three';
import { clamp, smooth } from '../core/spring.js';

const v = () => new THREE.Vector3(), [H, A, D] = [v(), v(), v()], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Gait {
  constructor(width, leg) { this.width = width; this.leg = leg; this.feet = [-1, 1].map(s => ({ s, p: v(), from: v(), to: v(), yaw: 0, y0: 0, y1: 0, t: 1, dur: .4, up: 0, roll: 0, since: 9, lag: 0 })); this.last = 1; this.ground = () => 0; this.onStep = null; }
  place(pos, yaw) { for (const f of this.feet) { this.home(f, pos, yaw, H, .02 * f.s); f.p.copy(H); f.p.y = this.ground(f.p); f.yaw = yaw; f.t = 1; f.roll = 0; f.up = 0; } }
  home(f, pos, yaw, out, fore = 0, wide = 1) { const c = Math.cos(yaw), s = Math.sin(yaw), x = f.s * this.width * wide, z = -fore; return out.set(pos.x + x * c + z * s, 0, pos.z - x * s + z * c); }
  /** pos, vel: the body. limp: -1 or 1 = which leg hurts, how much */
  update(dt, pos, vel, yaw, { hurry = 0, wide = 1, limp = 0, hold = false } = {}) {
    const sp = Math.hypot(vel.x, vel.z), dur = clamp(.46 - .075 * sp - .13 * hurry, .2, .5), F = this.feet, air = F.filter(f => f.t < 1).length;
    for (const f of F) {
      f.since += dt; const lame = limp * f.s > 0 ? Math.abs(limp) : 0; if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.dur); const left = (1 - f.t) * f.dur; this.home(f, pos, yaw, H, 0, wide); H.addScaledVector(vel, left + f.dur * .5 * (1 - lame * .5)); H.y = this.ground(H); f.to.lerp(H, 1 - Math.exp(-(f.t < .75 ? 16 : 3) * dt)); f.y1 = yaw; const k = smooth(0, 1, f.t); A.lerpVectors(f.from, f.to, k); f.p.x = A.x; f.p.z = A.z; const lift = (.045 + .05 * Math.min(sp, 3) + .03 * hurry) * (1 - lame * .6) + Math.max(0, f.to.y - f.from.y) * .5; f.p.y = f.from.y + (f.to.y - f.from.y) * smooth(0, .7, f.t) + lift * Math.sin(Math.PI * Math.min(1, f.t * 1.04)) ** 1; f.yaw = f.y0 + wrap(f.y1 - f.y0) * k;
        // toes drop as it leaves, heel comes first as it lands
        const fwd = -(vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / Math.max(sp, .4), a = clamp(fwd * sp / 1.4, -.5, 1); f.roll = (f.t < .5 ? f.r0 * (1 - smooth(0, .5, f.t)) : 0) - .3 * a * smooth(.45, .9, f.t) * (1 - lame); if (f.t >= 1) { f.p.copy(f.to); f.since = 0; this.last = f.s; this.onStep?.(f, sp); }
      } else {
        if (f.roll < 0) f.roll = Math.min(0, f.roll + dt * 4.5); this.home(f, pos, yaw, H); D.subVectors(H, f.p); D.y = 0; const c = Math.cos(yaw), s = Math.sin(yaw), ahead = -(D.x * s + D.z * c); f.lag = ahead; if (f.roll >= 0) f.roll = smooth(.1, .5, ahead) * .75;
      }
    }
    if (hold || air > (sp > 2.3 ? 1 : 0)) return; let pick = null, worst = 0; for (const f of F) { if (f.t < 1) continue; this.home(f, pos, yaw, H, 0, wide); D.subVectors(H, f.p); D.y = 0; const other = F.find(o => o !== f); let e = D.length() + Math.abs(wrap(yaw - f.yaw)) * .16; if (sp > .15) e = D.dot(vel) / sp + .3 * e; if (this.last === f.s) e -= .06 + Math.min(.1, sp * .08); if (air && other.t < .55) e = 0; if (e > worst) { worst = e; pick = f; } }
    const need = sp > .15 ? .07 + .05 * Math.min(sp, 1.5) : .085; if (pick && worst > need && (pick.since > .06 || hurry > .3)) { const f = pick, lame = limp * -f.s > 0 ? Math.abs(limp) : 0; f.t = 0; f.dur = dur * (1 - lame * .3); f.from.copy(f.p); f.y0 = f.yaw; f.y1 = yaw; f.r0 = Math.max(0, f.roll); this.home(f, pos, yaw, H, 0, wide); f.to.copy(H).addScaledVector(vel, dur * 1.5); f.to.y = this.ground(f.to); }
  }
  /** how the hips should ride: lowest foot to stand on, and which side carries the weight (-1..1) */
  weight() { const [l, r] = this.feet, a = l.t < 1 ? Math.sin(Math.PI * l.t) : 0, b = r.t < 1 ? Math.sin(Math.PI * r.t) : 0; return a - b; }
}
