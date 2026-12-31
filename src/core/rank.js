// How well known you are in the city. Everything you do counts: work, raids, hold-ups, safes. A higher rank gets you better guns, cars and clothes over the counter.
// And whether you are in the fighting between players at all: with peace on, no player can hurt you and you can hurt no player.
import { WEAPONS, ATTACHMENTS } from '../weapons/defs.js';
import { GOODS } from '../shop/goods.js';
import { MODELS } from '../vehicle/stock.js';
import { NEED } from '../shop/prices.js';

const KEY = 'district.rank', TOP = 50, COOL = 30;
/** points from rank n to the next */
const step = n => 40 + (n - 1) * 15;
const NAMES = { teemotor: 'Hollis Motor Tee' }, nameOf = id => NAMES[id] ?? WEAPONS[id]?.name ?? ATTACHMENTS[id]?.name ?? MODELS[id]?.name ?? GOODS[id]?.name ?? id[0].toUpperCase() + id.slice(1);
/** what each rank opens, lowest first */
export const OPENS = Object.entries(Object.entries(NEED).reduce((o, [id, n]) => { (o[n] ??= []).push(id); return o; }, {})).map(([n, L]) => ({ n: +n, ids: L, words: () => L.map(nameOf) })).sort((a, b) => a.n - b.n);
export class Rank {
  constructor(game) {
    this.game = game; this.xp = 0; this.peace = false; this.fight = -1e9; this.word = ''; let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch { /* a private window has no storage */ }
    if (o && o.xp >= 0) { this.xp = Math.min(1e6, +o.xp); this.peace = !!o.peace; } else { /* somebody who played before there were ranks: the work and the raids they did count */ const w = game.work; for (let i = 1; i < w.level; i++) this.xp += 30 + (i - 1) * 20; this.xp += w.xp; for (const d of game.raid?.dens ?? []) this.xp += 40 * Math.min(10, d.got.done | 0); this.xp = Math.round(this.xp); this.save(); } this.count();
  }
  count() { let n = 1, x = this.xp; while (n < TOP && x >= step(n)) x -= step(n++); this.n = n; this.left = n < TOP ? step(n) - x : 0; this.part = n < TOP ? x / step(n) : 1; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ xp: this.xp, peace: this.peace })); } catch { /* same */ } }
  /** points for something you did */
  add(n, what) {
    n = Math.round(n); if (!(n > 0)) return; const was = this.n, g = this.game; this.xp += n; this.count(); this.save(); g.hud.rep?.(this.n, this.part, `${what}  +${n}`); if (this.n === was) return; const L = OPENS.filter(o => o.n > was && o.n <= this.n).flatMap(o => o.words());
    setTimeout(() => { g.hud.title('You are now', `Rank ${this.n}`); for (const h of Object.values(g.hands)) h.input.buzz(.5, 140); if (L.length) setTimeout(() => g.hud.note(`In the shops for you: ${L.slice(0, 3).join(', ')}`), 2600); }, 1800);
  }
  /** 0 if you may buy it, otherwise the rank it takes */
  lock(id) { const n = NEED[id] ?? 0; return n > this.n ? n : 0; }
  // ---------- fighting between players
  /** something between you and another player just happened */
  clash() { this.fight = this.game.time; }
  /** why you can't switch now, or '' */
  get stuck() { const g = this.game; return g.law?.stars ? 'Not while the police want you' : g.health.down ? 'Not now' : !this.peace && g.time - this.fight < COOL ? `Not in the middle of a fight. ${Math.ceil(COOL - (g.time - this.fight))} s` : ''; }
  calm(on) { if (this.stuck) { this.game.hud.note(this.stuck); this.game.sound.play('nope', this.game.body.head, .4); return; } this.peace = on; this.save(); this.game.hud.note(on ? 'Peace is on. No player can hurt you' : 'Peace is off. Players can hurt you'); }
  say(s) { const g = this.game; if (g.time < (this.quiet ?? 0)) return; this.quiet = g.time + 4; g.hud.note(s); }
  /** a place that was held when you came in, and isn't any more. It counts for everybody who is there */
  update() { for (const d of this.game.raid?.dens ?? []) { if (!d.on) { d.held = false; continue; } if (!d.beat) d.held = true; else if (d.held) { d.held = false; if (!this.game.health.down) this.add([0, 40, 70, 110][d.G.level] ?? 40, d.name); } } }
  reset() { this.xp = 0; this.peace = false; this.count(); this.save(); }
}
