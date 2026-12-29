// How the car moves: grip that runs out, weight that leans and dives, wheels that follow the ground and leave it. No drawing, no input: numbers in, numbers out.
import { COUPE } from './spec.js';
import { clamp, ease, smooth } from '../core/spring.js';

const K = 96, C = 8, IP = 1.9, IR = .6; // springs and dampers of all wheels together
export class Handling {
  constructor(ground, spec = COUPE) { this.ground = ground; this.spec = spec; this.n = spec.wheels; this.at = this.n === 2 ? [[0, spec.front], [0, spec.back]] : [[-1, spec.front], [1, spec.front], [-1, spec.back], [1, spec.back]]; this.drop = [0, 0, 0, 0]; this.flat = [0, 0, 0, 0]; /* 0 = full of air, 1 = on the rim */ this.put(0, 0, 0); }
  put(x, z, yaw) { Object.assign(this, { x, z, yaw, way: yaw, u: 0, r: 0, slide: 0, y: this.ground(x, z), vy: 0, pitch: 0, vp: 0, roll: 0, vr: 0, gear: 1, shift: 0, rpm: this.spec.idle, squeal: 0, spin: 0, stop: 0, back: false, air: 0, landed: 0, a: 0, on: 4, px: 0, pz: 0, kick: 0 }); this.drop.fill(0); }
  /** gas and brake 0..1, wheel in radians (left is positive) */
  step(dt, gas, brake, wheel) {
    const S = this.spec, u0 = this.u, sp = Math.abs(this.u), hold = this.on / 4, F = this.flat, ff = (F[0] + F[1]) / 2, rf = (F[2] + F[3]) / 2, bad = F[0] + F[1] + F[2] + F[3]; if (bad) wheel += ((F[0] - F[1]) * .5 + (F[2] - F[3]) * .22) * smooth(1, 8, sp);
    this.along(dt, gas, brake, bad, hold);
    // turning: as much as the front wheels ask for, up to what the tyres can give
    const turn = wheel / S.ratio, want = this.u * Math.tan(turn) / S.base, most = S.grip * (1 - .12 * brake) * (1 - .34 * ff - .16 * rf) / Math.max(2, sp), over = Math.abs(want) / most; this.r += (clamp(want, -most, most) * hold + this.r * (1 - hold) - this.r) * ease(10, dt);
    const go = Math.sign(want) * clamp((over - .92 + .3 * rf) * 1.3) * (1 + rf) * (.18 + .82 * Math.max(gas, brake * .8)) * .44 * smooth(4, 8, sp) * hold; this.slide += (go - this.slide) * ease(Math.abs(go) > Math.abs(this.slide) ? 2.6 : 4.2, dt); this.way += (this.r + this.kick) * dt; this.yaw = this.way + this.slide; { const e = Math.exp(-3.4 * dt); this.x += this.px * dt; this.z += this.pz * dt; this.px *= e; this.pz *= e; this.kick *= e; }
    this.squeal += (hold * clamp(Math.max(clamp(over - .9) * 1.4 * smooth(3, 6, sp), Math.abs(this.slide) * 2.6, brake > .8 ? smooth(3, 9, sp) * .7 : 0, gas > .9 && sp < 4 && sp > .2 && this.gear === 1 && !this.back ? .5 : 0)) - this.squeal) * ease(12, dt);
    this.x -= Math.sin(this.way) * this.u * dt; this.z -= Math.cos(this.way) * this.u * dt; this.spin += this.u / S.wheel * dt; this.turn = turn; this.a += ((this.u - u0) / dt - this.a) * ease(9, dt); this.ride(dt); this.engine(dt, this.back ? brake : gas);
  }
  /** faster and slower. The brake is also reverse, once it stands still */
  along(dt, gas, brake, bad, hold) {
    const S = this.spec, sp = Math.abs(this.u); let a = 0;
    if (brake > .1 && sp < .25 && !gas) { this.stop += dt; if (this.stop > .22) this.back = true; } else if (gas > .05 || sp < .25 && brake < .05) { if (this.u > -.3) this.back = false; this.stop = 0; }
    if (this.shift > 0) this.shift -= dt;
    if (this.back && brake > .05 && this.u < .3) a = -(S.wheels > 2 ? 3.6 : 1.4) * brake * clamp(1 + this.u / (S.wheels > 2 ? 6.5 : 1.3));
    else { a += S.pull * gas * (this.shift > 0 ? .15 : 1) * clamp(1 - (this.u / S.top) ** 2) * (this.u < 0 ? 1.5 : 1) * (1.12 - .1 * this.gear); a -= Math.sign(this.u) * 10.5 * (this.u > 0 ? brake : 0); if (this.u < 0 && gas) a += 6 * gas; }
    a -= Math.sign(this.u) * (.28 + (sp > .1 ? bad * (.35 + .06 * sp) : 0) + .0035 * sp * sp + 3.4 * Math.abs(this.slide)) + (gas < .02 && !(this.back && brake > .05) ? this.u * .1 + Math.sign(this.u) * .35 : 0); a *= hold; a -= 9.81 * clamp((this.drop[4] ?? 0), -.4, .4); if (!gas && !(this.back && brake) && sp < .12 && Math.abs(a) < 1.5) { a = 0; this.u = 0; } const n = this.u + a * dt; this.u = !gas && this.u && n * this.u < 0 && !this.back ? 0 : n;
  }
  /** a spring on every wheel */
  ride(dt) {
    const n = this.n, k = K / n, d = C / n, sag = 9.81 / K, S = this.spec, c = Math.cos(this.yaw), s = Math.sin(this.yaw); let up = -9.81, tp = this.a * .2 / IP, tr = -this.u * this.r * .16 / IR, on = 0; const G = [];
    this.at.forEach(([sd, lz], i) => { const lx = sd * S.track, x = this.x + lx * c + lz * s, z = this.z - lx * s + lz * c, g = G[i] = this.ground(x, z), y = this.y - lz * this.pitch + lx * this.roll, v = this.vy - lz * this.vp + lx * this.vr, vg = (g - (this.was?.[i] ?? g)) / dt, p = g + sag - .085 * this.flat[i] - y; let f = p > 0 ? k * p + d * (vg - v) : 0; if (p > .2) f += k * 7 * (p - .2); f = Math.max(0, f); if (f > 0) on++; up += f; tp -= f * lz / IP; tr += f * lx / IR; this.drop[i] = clamp(g - y, -.13, .1) - .052 * this.flat[i]; });
    this.was = G; this.drop[4] = (n === 2 ? G[0] - G[1] : ((G[0] + G[1]) - (G[2] + G[3])) / 2) / S.base; const flying = on === 0; if (flying) this.air += dt; else { this.landed = this.air > .12 ? Math.min(1, this.air * 1.6) : 0; this.air = 0; } this.on = on; this.vy += up * dt; this.vp += tp * dt; this.vr += tr * dt; this.vp *= 1 - .8 * dt; this.vr *= 1 - .8 * dt; this.y += this.vy * dt; this.pitch += this.vp * dt; this.roll += this.vr * dt;
  }
  engine(dt, gas) {
    const S = this.spec, sp = Math.abs(this.u), free = S.idle + gas * 900; if (this.back) this.gear = 1; else if (this.shift <= 0) { if (this.rpmAt(this.gear) > S.up + S.up * .23 * gas && this.gear < 5) { this.gear++; this.shift = .26; this.shifted = true; } else if (this.gear > 1 && this.rpmAt(this.gear) < S.up * (.35 + .21 * gas)) { this.gear--; this.shift = .16; } }
    const want = Math.max(free, sp * S.gears[this.gear] + (this.gear === 1 ? gas * 700 * clamp(1 - sp / 5) : 0)); this.rpm += (Math.min(S.red, want) - this.rpm) * ease(this.shift > 0 ? 14 : 9, dt); this.load = (this.load ?? 0) + (gas - (this.load ?? 0)) * ease(9, dt);
  }
  rpmAt(g) { return Math.abs(this.u) * this.spec.gears[g]; }
  /** knocked by another car: a change of speed (ix, iz) at the place (px, pz). Along the car it rolls, across it the tyres scrape */
  knock(ix, iz, px, pz) { const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), du = ix * fx + iz * fz, t = (pz - this.z) * ix - (px - this.x) * iz; this.u += du; this.px += ix - fx * du; this.pz += iz - fz * du; this.kick = clamp(this.kick + t * .16, -2.2, 2.2); this.vr += clamp((ix * -fz + iz * fx) * -.12, -.6, .6); }
  /** pushed out of a wall: normal and depth. Gives back how hard it hit */
  bump(nx, nz, d, px, pz) {
    this.x += nx * d; this.z += nz * d; const vx = -Math.sin(this.way) * this.u, vz = -Math.cos(this.way) * this.u, vn = vx * nx + vz * nz; if (vn >= 0) return 0; const hit = -vn, k = 1.18, wx = vx - nx * vn * k, wz = vz - nz * vn * k; this.u = (-Math.sin(this.yaw) * wx - Math.cos(this.yaw) * wz) * .97; const t = ((pz - this.z) * nx - (px - this.x) * nz); this.yaw += clamp(t * hit * .012, -.05, .05); this.way = this.yaw; this.slide = 0; this.px = this.pz = 0; if (hit > 1) { this.r = clamp(t * hit * .12, -1.2, 1.2); this.vp -= Math.sign(this.u || 1) * 0; } return hit;
  }
}
/** Two wheels: you lean, it leans, and how far it leans is how hard it turns. Walking pace belongs to the handlebar */
export class Bike extends Handling {
  put(x, z, yaw) { super.put(x, z, yaw); Object.assign(this, { lean: 0, vl: 0, turn: 0, fallen: 0, sink: 0 }); }
  /** by: { lean -1..1 and bar in radians, both positive to the left, ridden } */
  step(dt, gas, brake, by) {
    const S = this.spec, u0 = this.u, F = this.flat, bad = (F[0] + F[1]) * 2, hold = this.on / 2, e = Math.exp(-3.4 * dt); if (this.fallen) return this.slide_(dt);
    this.along(dt, gas, brake, bad, hold); const sp = Math.abs(this.u), fast = smooth(2, 6, sp), lean = clamp(by.lean, -1, 1), wob = bad * Math.sin(this.spin * 1.3) * .05 * smooth(1, 6, sp);
    const want = by.ridden ? (lean * .8 + by.bar * .85) * (1 - .22 * bad / 2) * fast + lean * .05 * (1 - fast) + wob : S.stand * (1 - smooth(.2, 1.5, sp)), w = by.ridden ? 5.6 : 7; this.vl += ((want - this.lean) * w * w - this.vl * 2 * w) * dt; this.lean += this.vl * dt;
    const slow = clamp(by.bar + lean * .75, -S.lock, S.lock), rs = this.u * Math.tan(slow) / S.base, rf = 9.81 * Math.tan(clamp(this.lean, -.9, .9)) / Math.max(3, sp), r = (rs + (rf - rs) * fast) * hold + this.r * (1 - hold); this.r += (clamp(r, -2.3, 2.3) - this.r) * ease(14, dt);
    this.turn = this.turn + (clamp(slow * (1 - fast) + (sp > .5 ? Math.atan(this.r * S.base / Math.max(1, sp)) * 1.5 * fast : 0), -S.lock, S.lock) - this.turn) * ease(12, dt); if (!by.ridden && sp < .3) this.turn += (.42 - this.turn) * ease(4, dt);
    this.way += (this.r + this.kick) * dt; this.yaw = this.way; this.slide = 0; this.squeal += (hold * (brake > .85 ? smooth(4, 10, sp) * .8 : 0) - this.squeal) * ease(12, dt); this.go(dt, e); this.a += ((this.u - u0) / dt - this.a) * ease(9, dt); this.ride(dt); this.roll = this.lean; this.vr = 0; this.engine(dt, this.back ? 0 : gas);
  }
  go(dt, e) { this.x += (this.px - Math.sin(this.way) * this.u) * dt; this.z += (this.pz - Math.cos(this.way) * this.u) * dt; this.px *= e; this.pz *= e; this.kick *= e; this.spin += this.u / this.spec.wheel * dt; }
  /** on its side: metal on tarmac until it stops */
  slide_(dt) {
    const f = Math.exp(-1.3 * dt), sp = Math.abs(this.u), d = this.fallen; this.u -= Math.sign(this.u) * Math.min(sp, 6.4 * dt); this.r *= f; this.kick *= f; this.way += (this.r + this.kick) * dt; this.yaw += (this.r * 1.6 + this.kick) * dt; this.go(dt, Math.exp(-2.6 * dt)); if (Math.abs(this.u) < .02) { this.u = 0; this.yaw = this.way = this.yaw; }
    if (!this.held) { this.vl += d * 9.81 * 1.3 * Math.max(.12, Math.sin(Math.abs(this.lean))) * dt; this.lean += this.vl * dt; if (this.lean * d > this.spec.rest) { this.lean = d * this.spec.rest; this.fell = Math.max(this.fell ?? 0, Math.abs(this.vl)); this.vl *= -.22; if (Math.abs(this.vl) < .3) this.vl = 0; } }
    this.squeal += (0 - this.squeal) * ease(8, dt); this.a = 0; this.ride(dt); this.roll = this.lean; this.vr = 0; this.rpm += (0 - this.rpm) * ease(3, dt);
  }
}
