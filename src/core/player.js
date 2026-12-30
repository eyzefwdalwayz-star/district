// What you carry between visits and what running costs you.
import { clamp, ease } from './spring.js';

const KEY = 'district.cash';
const BOOKS = 'district.money', cents = n => Math.round(n * 100) / 100, day = t => { const d = new Date(t); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
/** your money: what is in your pocket (cash), what is in the bank, and a list of where it came from and went. seen = what the counter shows while it runs up or down */
export class Wallet {
  constructor() {
    this.log = []; this.days = {}; this.bank = 0; let n = 0; try { const v = localStorage.getItem(KEY); if (v !== null && Number.isFinite(+v)) n = Math.max(0, +v); const b = JSON.parse(localStorage.getItem(BOOKS) ?? '{}'); if (Number.isFinite(b.bank)) this.bank = Math.max(0, b.bank); if (Array.isArray(b.log)) this.log = b.log.filter(e => typeof e[0] === 'string' && Number.isFinite(e[1]) && Number.isFinite(e[2])).slice(0, 40); if (b.days && typeof b.days === 'object') for (const k in b.days) if (b.days[k]?.every?.(Number.isFinite)) this.days[k] = b.days[k]; } catch { /* a private window has no storage */ } this.cash = this.seen = n;
  }
  /** the bank does not answer while the police want you. Set by the game */
  get locked() { return !!this.frozen?.(); }
  save() { try { localStorage.setItem(KEY, String(this.cash)); localStorage.setItem(BOOKS, JSON.stringify({ bank: this.bank, log: this.log, days: this.days })); } catch { /* same */ } }
  /** from nothing again */
  reset() { this.cash = this.seen = this.bank = 0; this.log = []; this.days = {}; this.save(); }
  /** a line for the list. how: 'card' from the bank, 'move' between pocket and bank */
  note(what, n, how) { const t = Date.now(); this.log.unshift(how ? [what, n, t, how] : [what, n, t]); this.log.length = Math.min(this.log.length, 40); if (how === 'move') return; const d = this.days[day(t)] ??= [0, 0]; if (n > 0) d[0] = cents(d[0] + n); else d[1] = cents(d[1] - n); const K = Object.keys(this.days).sort((a, b) => a - b); while (K.length > 8) delete this.days[K.shift()]; }
  /** cash. n: how much, up or down. what: a word for the list on your phone */
  add(n, quiet, what, how) { if (n > 0 && !quiet) this.got?.(n); if (n) this.note(what ?? (n > 0 ? 'Cash' : 'Paid'), n, how); this.cash = Math.max(0, cents(this.cash + n)); this.save(); }
  /** can you pay this, with cash or with the card */
  can(n) { return this.cash + 1e-6 >= n || !this.locked && this.bank + 1e-6 >= n; }
  /** pay it: cash if you have enough, otherwise the card (card first with `first`). Says which, or null if you can't */
  pay(n, what, first) { if (!this.can(n)) return null; const card = !this.locked && this.bank + 1e-6 >= n && (first || this.cash + 1e-6 < n); if (!card) { this.add(-n, false, what); return 'cash'; } this.bank = Math.max(0, cents(this.bank - n)); this.note(what, -n, 'card'); this.save(); return 'card'; }
  /** straight into the bank, from somebody else */
  deposit(n, what) { n = cents(n); if (!(n > 0)) return; this.bank = cents(this.bank + n); this.note(what, n, 'card'); this.save(); }
  /** taken from you, wherever you keep it */
  seize(n, what) { const c = Math.min(this.cash, n), b = Math.min(this.bank, cents(n - c)); if (c > 0) this.add(-c, true, what); if (b > 0) { this.bank = cents(this.bank - b); this.note(what, -b, 'card'); this.save(); } }
  /** bills from a machine, and back into it: yours all the time, so neither earned nor spent */
  out(n, where) { n = cents(n); if (!(n > 0) || this.locked || n > this.bank + 1e-6) return false; this.bank = Math.max(0, cents(this.bank - n)); this.note(`ATM, ${where}`, -n, 'move'); this.save(); return true; }
  back(n, where) { this.bank = cents(this.bank + n); this.note(`ATM, ${where}`, n, 'move'); this.save(); }
  /** from your pocket into the bank (n > 0) or back */
  move(n) { n = cents(n); if (!n || this.locked || n > this.cash + 1e-6 || -n > this.bank + 1e-6) return false; this.cash = Math.max(0, cents(this.cash - n)); this.bank = Math.max(0, cents(this.bank + n)); this.note(n > 0 ? 'Into the bank' : 'Out of the bank', n, 'move'); this.save(); return true; }
  /** the last seven days, today last: what came in and what went out */
  week() { return Array.from({ length: 7 }, (_, i) => { const t = new Date(); t.setHours(12); t.setDate(t.getDate() - 6 + i); const [a, b] = this.days[day(t)] ?? [0, 0]; return { d: 'SMTWTFS'[t.getDay()], i: a, o: b }; }); }
  update(dt) { const d = this.cash - this.seen; this.seen = Math.abs(d) < 1 ? this.cash : this.seen + d * ease(7, dt) + Math.sign(d) * Math.min(Math.abs(d), .5); }
}
/** click the left stick to run. It lasts about ten seconds, then you need your breath back */
export class Stamina {
  constructor() { this.v = 1; this.on = false; this.rest = 0; this.k = 0; this.spent = false; this.boost = 0; /* seconds in which running takes half as much out of you */ }
  /** how much faster you go right now */
  update(dt, input, moving, walking) {
    this.boost = Math.max(0, this.boost - dt);
    if (input.stick.hit && moving > .3 && walking && !this.spent) this.on = !this.on; if (moving < .3 || !walking || this.v <= 0) this.on = false; if (this.v <= 0) { this.spent = true; this.v = 0; } if (this.spent && this.v > .25) this.spent = false;
    if (this.on) { this.v = clamp(this.v - dt / ((this.boost > 0 ? 20 : 10) * (this.fit ?? 1))); this.rest = .9; } else if ((this.rest -= dt) < 0) this.v = clamp(this.v + dt / (this.spent ? 7 : 5.5)); this.k += ((this.on ? 1 : 0) - this.k) * ease(this.on ? 5 : 8, dt); return 1 + 1.55 * this.k;
  }
}
