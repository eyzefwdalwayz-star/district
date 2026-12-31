// How good you are at working. Every job you finish counts, and every level pays a little more for all of them.
const KEY = 'district.work', TOP = 20, MORE = .1;
/** how many points the next level takes, from level n */
const need = n => 30 + (n - 1) * 20;
export class Work {
  constructor(game) { this.game = game; this.level = 1; this.xp = 0; this.jobs = {}; this.seen = 0; try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); if (o.level >= 1 && o.level <= TOP) this.level = o.level | 0; if (o.xp >= 0) this.xp = +o.xp; if (o.jobs && typeof o.jobs === 'object') for (const k in o.jobs) if (o.jobs[k] > 0) this.jobs[k] = o.jobs[k] | 0; } catch { /* a private window has no storage */ } }
  save() { this.seen++; try { localStorage.setItem(KEY, JSON.stringify({ level: this.level, xp: this.xp, jobs: this.jobs })); } catch { /* same */ } }
  /** what a job pays you now, in whole dollars */
  pay(base) { return Math.round(base * (1 + MORE * (this.level - 1))); }
  /** 0..1 of the way to the next level */
  get part() { return this.level >= TOP ? 1 : Math.min(1, this.xp / need(this.level)); }
  get extra() { return Math.round(MORE * 100 * (this.level - 1)); }
  get most() { return this.level >= TOP; }
  /** a job is finished. kind: what to count it as; points: 10 for a short one, 30 for a long one */
  done(kind, points) {
    this.game.rank?.add(points, 'Work');
    this.jobs[kind] = (this.jobs[kind] ?? 0) + 1; let up = false; if (this.level < TOP) { this.xp += points; while (this.level < TOP && this.xp >= need(this.level)) { this.xp -= need(this.level); this.level++; up = true; } if (this.level >= TOP) this.xp = 0; } this.save();
    if (up) { const g = this.game, l = this.level; setTimeout(() => { g.hud.note(`Job level ${l}. Every job pays ${this.extra}% more`); g.sound.play('job-done', g.body.head, .6, 1.19); for (const h of Object.values(g.hands)) h.input.buzz(.5, 120); }, 2600); } return up;
  }
  reset() { this.level = 1; this.xp = 0; this.jobs = {}; this.save(); }
}
