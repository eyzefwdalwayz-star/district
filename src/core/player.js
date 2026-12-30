// What you carry between visits and what running costs you.
import { clamp, ease } from './spring.js';

const KEY = 'district.cash';
/** your money. seen = what the counter shows while it runs up or down */
export class Wallet {
  constructor() { this.log = []; let n = 200; try { const v = localStorage.getItem(KEY); if (v !== null && Number.isFinite(+v)) n = Math.max(0, +v); } catch { /* a private window has no storage */ } this.cash = this.seen = n; }
  /** n: how much, up or down. what: a word for the list on your phone */
  add(n, quiet, what) { if (n > 0 && !quiet) this.got?.(n); if (n) { this.log.unshift([what ?? (n > 0 ? 'Cash' : 'Paid'), n, Date.now()]); this.log.length = Math.min(this.log.length, 12); } this.cash = Math.max(0, Math.round((this.cash + n) * 100) / 100); try { localStorage.setItem(KEY, String(this.cash)); } catch { /* same */ } }
  update(dt) { const d = this.cash - this.seen; this.seen = Math.abs(d) < 1 ? this.cash : this.seen + d * ease(7, dt) + Math.sign(d) * Math.min(Math.abs(d), .5); }
}
/** click the left stick to run. It lasts about ten seconds, then you need your breath back */
export class Stamina {
  constructor() { this.v = 1; this.on = false; this.rest = 0; this.k = 0; this.spent = false; this.boost = 0; /* seconds in which running takes half as much out of you */ }
  /** how much faster you go right now */
  update(dt, input, moving, walking) {
    this.boost = Math.max(0, this.boost - dt);
    if (input.stick.hit && moving > .3 && walking && !this.spent) this.on = !this.on; if (moving < .3 || !walking || this.v <= 0) this.on = false; if (this.v <= 0) { this.spent = true; this.v = 0; } if (this.spent && this.v > .25) this.spent = false;
    if (this.on) { this.v = clamp(this.v - dt / (this.boost > 0 ? 20 : 10)); this.rest = .9; } else if ((this.rest -= dt) < 0) this.v = clamp(this.v + dt / (this.spent ? 7 : 5.5)); this.k += ((this.on ? 1 : 0) - this.k) * ease(this.on ? 5 : 8, dt); return 1 + 1.55 * this.k;
  }
}
