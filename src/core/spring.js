// A damped spring that stays steady at any frame rate (solved exactly, not stepped).
export class Spring {
  constructor(freq = 8, damp = .6) { this.x = 0; this.v = 0; this.w = freq * Math.PI * 2; this.z = damp; this.fast = 1; }
  /** struck: out as quick as a blow, back at its own pace */
  hit(v, k = 2.4) { if (v * this.v < 0) this.v *= .3; this.v += v * k; this.fast = k; this.way = Math.sign(this.v); }
  step(dt, goal = 0) {
    const x = this.x - goal, v = this.v, z = this.z; if (this.fast > 1 && v * this.way <= 0) this.fast = 1; const w = this.w * this.fast;
    if (z < 1) { const e = Math.exp(-z * w * dt), d = w * Math.sqrt(1 - z * z), c = Math.cos(d * dt), s = Math.sin(d * dt), b = (v + z * w * x) / d; this.x = goal + e * (x * c + b * s); this.v = e * (v * c - (z * w * b + d * x) * s); }
    else { const e = Math.exp(-w * dt), b = v + w * x; this.x = goal + (x + b * dt) * e; this.v = (v - w * b * dt) * e; }
    return this.x;
  }
}
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
