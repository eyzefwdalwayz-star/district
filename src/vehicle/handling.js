// How the car moves: grip that runs out, weight that leans and dives, wheels that follow the ground and leave it. No drawing, no input: numbers in, numbers out.
import { clamp, ease, smooth } from '../core/spring.js';

export const CAR = { base: 2.96, front: -1.5, back: 1.46, track: .82, half: [.95, 2.4], top: 25, grip: 9.4, lock: 3.05, ratio: 4.3, wheel: .365 };
const K = 24, C = 2.0, SAG = 9.81 / (4 * K), IP = 1.9, IR = .6, AT = [[-1, CAR.front], [1, CAR.front], [-1, CAR.back], [1, CAR.back]];
const RATIO = [0, 610, 372, 268, 208, 170];                               // engine turns per m/s in each gear
export class Handling {
  constructor(ground) { this.ground = ground; this.drop = [0, 0, 0, 0]; this.flat = [0, 0, 0, 0]; /* 0 = full of air, 1 = on the rim */ this.put(0, 0, 0); }
  put(x, z, yaw) { Object.assign(this, { x, z, yaw, way: yaw, u: 0, r: 0, slide: 0, y: this.ground(x, z), vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, gear: 1, shift: 0, rpm: 760, squeal: 0, spin: 0, stop: 0, back: false, air: 0, landed: 0, a: 0, on: 4, px: 0, pz: 0, kick: 0 }); this.drop.fill(0); }
  /** gas and brake 0..1, wheel in radians (left is positive) */
  step(dt, gas, brake, wheel) {
    const u0 = this.u, sp = Math.abs(this.u), hold = this.on / 4, F = this.flat, ff = (F[0] + F[1]) / 2, rf = (F[2] + F[3]) / 2, bad = F[0] + F[1] + F[2] + F[3]; let a = 0; if (bad) wheel += ((F[0] - F[1]) * .5 + (F[2] - F[3]) * .22) * smooth(1, 8, sp);
    // the brake is also reverse, once the car stands still
    if (brake > .1 && sp < .25 && !gas) { this.stop += dt; if (this.stop > .22) this.back = true; } else if (gas > .05 || sp < .25 && brake < .05) { if (this.u > -.3) this.back = false; this.stop = 0; }
    if (this.shift > 0) this.shift -= dt;
    if (this.back && brake > .05 && this.u < .3) a = -3.6 * brake * clamp(1 + this.u / 6.5);
    else { a += 6.6 * gas * (this.shift > 0 ? .15 : 1) * clamp(1 - (this.u / CAR.top) ** 2) * (this.u < 0 ? 1.5 : 1) * (1.12 - .1 * this.gear); a -= Math.sign(this.u) * 10.5 * (this.u > 0 ? brake : 0); if (this.u < 0 && gas) a += 6 * gas; }
    a -= Math.sign(this.u) * (.28 + (sp > .1 ? bad * (.35 + .06 * sp) : 0) + .0035 * sp * sp + 3.4 * Math.abs(this.slide)) + (gas < .02 && !(this.back && brake > .05) ? this.u * .1 + Math.sign(this.u) * .35 : 0); a *= hold; a -= 9.81 * clamp((this.drop[4] ?? 0), -.4, .4); if (!gas && !(this.back && brake) && sp < .12 && Math.abs(a) < 1.5) { a = 0; this.u = 0; } const n = this.u + a * dt; this.u = !gas && this.u && n * this.u < 0 && !this.back ? 0 : n;
    // turning: as much as the front wheels ask for, up to what the tyres can give
    const turn = wheel / CAR.ratio, want = this.u * Math.tan(turn) / CAR.base, most = CAR.grip * (1 - .12 * brake) * (1 - .34 * ff - .16 * rf) / Math.max(2, sp), over = Math.abs(want) / most; this.r += (clamp(want, -most, most) * hold + this.r * (1 - hold) - this.r) * ease(10, dt);
    const go = Math.sign(want) * clamp((over - .92 + .3 * rf) * 1.3) * (1 + rf) * (.18 + .82 * Math.max(gas, brake * .8)) * .44 * smooth(4, 8, sp) * hold; this.slide += (go - this.slide) * ease(Math.abs(go) > Math.abs(this.slide) ? 2.6 : 4.2, dt); this.way += (this.r + this.kick) * dt; this.yaw = this.way + this.slide; { const e = Math.exp(-3.4 * dt); this.x += this.px * dt; this.z += this.pz * dt; this.px *= e; this.pz *= e; this.kick *= e; }
    this.squeal += (hold * clamp(Math.max(clamp(over - .9) * 1.4 * smooth(3, 6, sp), Math.abs(this.slide) * 2.6, brake > .8 ? smooth(3, 9, sp) * .7 : 0, gas > .9 && sp < 4 && sp > .2 && this.gear === 1 && !this.back ? .5 : 0)) - this.squeal) * ease(12, dt);
    this.x -= Math.sin(this.way) * this.u * dt; this.z -= Math.cos(this.way) * this.u * dt; this.spin += this.u / CAR.wheel * dt; this.turn = turn; this.a += ((this.u - u0) / dt - this.a) * ease(9, dt); this.ride(dt); this.engine(dt, this.back ? brake : gas);
  }
  /** four springs on four wheels */
  ride(dt) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw); let up = -9.81, tp = this.a * .2 / IP, tr = -this.u * this.r * .16 / IR, on = 0; const G = [];
    AT.forEach(([sd, lz], i) => { const lx = sd * CAR.track, x = this.x + lx * c + lz * s, z = this.z - lx * s + lz * c, g = G[i] = this.ground(x, z), y = this.y - lz * this.pitch + lx * this.roll, v = this.vy - lz * this.vp + lx * this.vr, vg = (g - (this.was?.[i] ?? g)) / dt, p = g + SAG - .085 * this.flat[i] - y; let f = p > 0 ? K * p + C * (vg - v) : 0; if (p > .2) f += K * 7 * (p - .2); f = Math.max(0, f); if (f > 0) on++; up += f; tp -= f * lz / IP; tr += f * lx / IR; this.drop[i] = clamp(g - y, -.13, .1) - .052 * this.flat[i]; });
    this.was = G; this.drop[4] = ((G[0] + G[1]) - (G[2] + G[3])) / 2 / CAR.base; const flying = on === 0; if (flying) this.air += dt; else { this.landed = this.air > .12 ? Math.min(1, this.air * 1.6) : 0; this.air = 0; } this.on = on; this.vy += up * dt; this.vp += tp * dt; this.vr += tr * dt; this.vp *= 1 - .8 * dt; this.vr *= 1 - .8 * dt; this.y += this.vy * dt; this.pitch += this.vp * dt; this.roll += this.vr * dt;
  }
  engine(dt, gas) {
    const sp = Math.abs(this.u), free = 760 + gas * 900; if (this.back) this.gear = 1; else if (this.shift <= 0) { if (this.rpmAt(this.gear) > 4300 + 1000 * gas && this.gear < 5) { this.gear++; this.shift = .26; this.shifted = true; } else if (this.gear > 1 && this.rpmAt(this.gear) < 1500 + 900 * gas) { this.gear--; this.shift = .16; } }
    const want = Math.max(free, sp * RATIO[this.gear] + (this.gear === 1 ? gas * 700 * clamp(1 - sp / 5) : 0)); this.rpm += (Math.min(5900, want) - this.rpm) * ease(this.shift > 0 ? 14 : 9, dt); this.load = (this.load ?? 0) + (gas - (this.load ?? 0)) * ease(9, dt);
  }
  rpmAt(g) { return Math.abs(this.u) * RATIO[g]; }
  /** knocked by another car: a change of speed (ix, iz) at the place (px, pz). Along the car it rolls, across it the tyres scrape */
  knock(ix, iz, px, pz) { const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), du = ix * fx + iz * fz, t = (pz - this.z) * ix - (px - this.x) * iz; this.u += du; this.px += ix - fx * du; this.pz += iz - fz * du; this.kick = clamp(this.kick + t * .16, -2.2, 2.2); this.vr += clamp((ix * -fz + iz * fx) * -.12, -.6, .6); }
  /** pushed out of a wall: normal and depth. Gives back how hard it hit */
  bump(nx, nz, d, px, pz) {
    this.x += nx * d; this.z += nz * d; const vx = -Math.sin(this.way) * this.u, vz = -Math.cos(this.way) * this.u, vn = vx * nx + vz * nz; if (vn >= 0) return 0; const hit = -vn, k = 1.18, wx = vx - nx * vn * k, wz = vz - nz * vn * k; this.u = (-Math.sin(this.yaw) * wx - Math.cos(this.yaw) * wz) * .97; const t = ((pz - this.z) * nx - (px - this.x) * nz); this.yaw += clamp(t * hit * .012, -.05, .05); this.way = this.yaw; this.slide = 0; this.px = this.pz = 0; if (hit > 1) { this.r = clamp(t * hit * .12, -1.2, 1.2); this.vp -= Math.sign(this.u || 1) * 0; } return hit;
  }
}
