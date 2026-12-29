// Feet. A planted foot never slides: the body moves over it, and when it is left behind it takes a step to where it will be needed.
// Walking, turning on the spot, backing away and catching your balance after a hit are all the same thing.
import * as THREE from 'three';
import { clamp, ease, smooth } from '../core/spring.js';
import { Flow1 } from './flow.js';

const v = () => new THREE.Vector3(), [H, A, D] = [v(), v(), v()], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** how high a foot is through a step: leaves the ground gently, highest early in a run, comes down softly */
const arc = (t, r) => { const u = 1 - t; return (1 - r) * 6.93 * Math.pow(t, 1.5) * Math.pow(u, 1.3) + r * 8.97 * Math.pow(t, 1.4) * Math.pow(u, 1.8); };
const mix = (a, b, k) => a + (b - a) * k;
export class Gait {
  constructor(width, leg) { this.width = width; this.leg = leg; this.feet = [-1, 1].map(s => ({ s, p: v(), from: v(), to: v(), yaw: 0, y0: 0, y1: 0, t: 1, dur: .4, up: 0, roll: 0, want: 0, load: 1, tv: v(), flow: new Flow1(20, 260, 1.5), since: 9, lag: 0 })); this.last = 1; this.ground = () => 0; this.onStep = null; }
  place(pos, yaw) { this.run = false; this.r = 0; this.bounce = 0; for (const f of this.feet) { f.want = 0; f.load = 1; f.flow.reset(0); f.tv.set(0, 0, 0); this.home(f, pos, yaw, H, .02 * f.s); f.p.copy(H); f.p.y = this.ground(f.p); f.yaw = yaw; f.t = 1; f.roll = 0; f.up = 0; } }
  home(f, pos, yaw, out, fore = 0, wide = 1) { const c = Math.cos(yaw), s = Math.sin(yaw), x = f.s * this.width * wide, z = -fore; return out.set(pos.x + x * c + z * s, 0, pos.z - x * s + z * c); }
  update(dt, pos, vel, yaw, { hurry = 0, wide = 1, limp = 0, hold = false } = {}) {
    if (dt <= 0) return; const sp = Math.hypot(vel.x, vel.z); this.run = sp > (this.run ? 1.75 : 2.15) && !(limp && Math.abs(limp) > .6); this.r += ((this.run ? 1 : 0) - this.r) * ease(7, dt); const F = this.feet;
    if (this.run) this.rhythm(dt, yaw, sp); else this.steps(dt, pos, vel, yaw, sp, hurry, wide, limp, hold);
    for (const f of F) { this.swing(f, dt, pos, vel, yaw, sp, hurry, wide, limp); f.load += ((f.t < 1 ? 0 : 1 - smooth(.42, .62, Math.abs(f.lag))) - f.load) * ease(16, dt); f.roll = f.flow.step(f.want, dt); }
    const b = this.beat == null ? 0 : ((this.beat * 2) % 1 + 1) % 1, duty = this.duty ?? .4; this.bounce += ((this.run ? Math.cos((b - (3 * duty + .5) + .25) * Math.PI * 2) * .5 * Math.min(1, sp / 3.5) : 0) - this.bounce) * ease(18, dt);
  }
  /** one foot, in the air or on the ground. The same for a slow step and a sprint, only the amounts change */
  swing(f, dt, pos, vel, yaw, sp, hurry, wide, limp) {
    const r = this.r, lame = limp * f.s > 0 ? Math.abs(limp) : 0; f.since += dt;
    if (f.t < 1) {
      f.t = Math.min(1, f.t + dt / f.dur); const t = f.t, left = (1 - t) * f.dur; this.home(f, pos, yaw, H, 0, mix(wide, .62, r)); H.addScaledVector(vel, left + mix(f.dur * .5 * (1 - lame * .5), (this.stand ?? .15) * .42, r)); H.y = this.ground(H);
      // where it will land follows the body, less and less as it gets there
      const w = mix(24, 34, r) * (1 - smooth(.55, .95, t)) + 2, e = Math.exp(-w * dt); A.subVectors(f.to, H); D.copy(f.tv).addScaledVector(A, w); f.to.copy(H).add(A.addScaledVector(D, dt).multiplyScalar(e)); f.tv.addScaledVector(D, -w * dt).multiplyScalar(e);
      f.y1 = yaw; const k = smooth(0, 1, t); f.p.x = mix(f.from.x, f.to.x, k); f.p.z = mix(f.from.z, f.to.z, k); const walk = (.05 + .045 * Math.min(sp, 3) + .03 * hurry) * (1 - lame * .6), run = (.15 + .068 * sp) * (1 - .4 * lame);
      f.p.y = mix(f.from.y, f.to.y, smooth(0, .7, t)) + (mix(walk, run, r) + Math.max(0, f.to.y - f.from.y) * .5) * arc(t, r); f.dy += wrap(f.y1 - f.y0 - f.dy); /* keeps turning the way it began */ f.yaw = f.y0 + f.dy * k;
      // toes drop as it leaves, heel comes first as it lands; in a run it folds up behind
      const fwd = -(vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / Math.max(sp, .4), a = clamp(fwd * sp / 1.4, -.5, 1), rw = f.r0 * (1 - smooth(0, .5, t)) - .3 * a * smooth(.45, .9, t) * (1 - lame), rr = f.r0 + (1.28 - f.r0) * smooth(0, .3, t) - 1.34 * smooth(.3, .85, t) + .02; f.want = mix(rw, rr, r);
      if (t >= 1) { if (this.beat != null) { /* the rhythm listens to the feet */ const u = this.beat + (f.s < 0 ? 0 : .5); this.beat -= (u - Math.round(u)) * .6; } f.p.copy(f.to); f.since = 0; f.lag = 0; this.last = f.s; this.onStep?.(f, sp); }
    } else { this.home(f, pos, yaw, H); D.subVectors(H, f.p); D.y = 0; f.lag = -(D.x * Math.sin(yaw) + D.z * Math.cos(yaw)); f.want = f.want < -.001 ? Math.min(0, f.want + dt * mix(3.6, 5, r)) : mix(smooth(.08, .55, f.lag) * .75, smooth(.02, .46, f.lag) * .9, r); }
  }
  /** pos, vel: the body. limp: -1 or 1 = which leg hurts, how much. Takes a step when a foot is left behind */
  steps(dt, pos, vel, yaw, sp, hurry, wide, limp, hold) {
    this.beat = null; const F = this.feet, air = F.filter(f => f.t < 1).length, dur = clamp(.46 - .075 * sp - .13 * hurry, .2, .5);
    if (hold || air > (sp > 2.3 || F.some(f => f.t >= 1 && f.lag > .5) ? 1 : 0)) return; let pick = null, worst = 0; for (const f of F) { if (f.t < 1) continue; this.home(f, pos, yaw, H, 0, wide); D.subVectors(H, f.p); D.y = 0; const other = F.find(o => o !== f); let e = D.length() + Math.abs(wrap(yaw - f.yaw)) * .16; if (sp > .15) e = D.dot(vel) / sp + .3 * e; if (this.last === f.s) e -= .06 + Math.min(.1, sp * .08); if (air && other.t < .55) e = 0; if (e > worst) { worst = e; pick = f; } }
    const need = sp > .15 ? .07 + .05 * Math.min(sp, 1.5) : .085; if (pick && worst > need && (pick.since > .06 || hurry > .3)) { const lame = limp * -pick.s > 0 ? Math.abs(limp) : 0; this.off(pick, yaw, dur * (1 - lame * .3)); }
  }
  /** running is a rhythm, not single steps: each foot pushes off, folds up behind, swings through high and lands under the body, and in between nobody is on the ground */
  rhythm(dt, yaw, sp) {
    const F = this.feet, rate = 1.18 + .085 * sp, duty = this.duty = clamp(.46 - .032 * sp, .3, .42); this.stand = duty / rate; if (this.beat == null) { const a = F.find(f => f.t < 1) ?? F.reduce((x, y) => (x.lag > y.lag ? x : y)), i = F.indexOf(a); this.beat = duty + (a.t < 1 ? a.t : 0) * (1 - duty) - i * .5; if (a.t >= 1) this.off(a, yaw, (1 - duty) / rate); } this.beat += dt * rate;
    F.forEach((f, i) => { const u = ((this.beat + i * .5) % 1 + 1) % 1; if (f.t < 1) return; const far = f.lag > .44; /* the leg is out of reach: push off now, and the rhythm follows */ if (far && u < duty) this.beat += duty - u; if (far || u >= duty && u < .93 && f.since > this.stand * .7 && !F.some(o => o !== f && o.t < .4)) this.off(f, yaw, Math.max((1 - u) / rate, .27)); });
  }
  off(f, yaw, dur) { f.t = 0; f.dur = Math.max(.16, dur); f.from.copy(f.p); f.y0 = f.yaw; f.y1 = yaw; f.dy = wrap(yaw - f.y0); f.r0 = Math.max(0, f.want); f.to.copy(f.p); f.tv.set(0, 0, 0); }
  /** how the hips should ride: lowest foot to stand on, and which side carries the weight (-1..1) */
  weight() { const [l, r] = this.feet, a = l.t < 1 ? Math.sin(Math.PI * l.t) ** 2 : 0, b = r.t < 1 ? Math.sin(Math.PI * r.t) ** 2 : 0; return a - b; }
}
