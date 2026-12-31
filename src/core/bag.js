// What you carry that is not in your hands: kept between visits, with room for so many different things and so many of each.
const KEY = 'district.bag', SLOTS = 24;
export class Bag {
  constructor(goods) { this.goods = goods; this.list = []; this.seen = 0; try { const l = JSON.parse(localStorage.getItem(KEY) ?? '[]'); if (Array.isArray(l)) this.list = l.filter(s => goods[s?.id] && s.n > 0).slice(0, SLOTS).map(s => ({ id: s.id, n: Math.min(this.most(s.id), s.n | 0), ...(s.hot ? { hot: s.hot } : {}), ...(s.st ? { st: 1 } : {}) })); } catch { /* a private window has no storage */ } this.gift(); }
  /** three lock picks to begin with, once */
  gift() { try { if (localStorage.getItem('district.picks')) return; localStorage.setItem('district.picks', '1'); } catch { /* same */ } if (this.goods.pick) for (let i = 0; i < 3; i++) this.add('pick'); }
  reset() { this.list = []; try { localStorage.removeItem('district.picks'); } catch { /* same */ } this.gift(); this.save(); }
  /** how many of one thing go in one place */
  most(id) { const m = { bar: 8, fruit: 6, banana: 6, can: 6, pop: 6 }[this.goods[id].form]; return this.goods[id].stack ?? m ?? 3; }
  get slots() { return SLOTS; }
  room(id, hot = null, st = false) { return this.list.length < SLOTS || this.list.some(s => s.id === id && (s.hot ?? null) === (hot ?? null) && !!s.st === !!st && s.n < this.most(id)); }
  /** hot: the shop it was never paid for in, while you are still there. st: you got away with it */
  add(id, hot = null, st = false) { if (!this.room(id, hot, st)) return false; const s = this.list.find(q => q.id === id && (q.hot ?? null) === hot && !!q.st === !!st && q.n < this.most(id)); if (s) s.n++; else this.list.push({ id, n: 1, ...(hot ? { hot } : {}), ...(st ? { st: 1 } : {}) }); this.save(); return true; }
  take(slot) { const i = this.list.indexOf(slot); if (i < 0) return false; if (--slot.n <= 0) this.list.splice(i, 1); this.save(); return true; }
  /** everything that was not paid for becomes yours, or is taken off you */
  settle(shop, drop, stolen = false) { if (drop) this.list = this.list.filter(s => s.hot !== shop); else for (const s of this.list) if (s.hot === shop) { delete s.hot; if (stolen) s.st = 1; } this.save(); }
  hot(shop) { return this.list.filter(s => s.hot === shop); }
  save() { this.seen++; try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch { /* same */ } }
}
