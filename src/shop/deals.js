// Selling what was never paid for: Big Moe pays well for things with weight, Vince takes anything off a shelf. Out of your bag, off their table, or straight into their hand.
import * as THREE from 'three';
import { Screen } from '../ui/touch.js';
import { GOODS } from './goods.js';
import { PRICE } from './prices.js';
import { offer } from './fence.js';
import { DEAL } from '../city/buyers.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), ROWS = 4, usd = n => '$' + (n % 1 ? n.toFixed(2) : n.toLocaleString('en-US'));
/** what they give of the price: for valuables and packets (on top of what the pawn broker offers), for shop goods, for clothes, for weapons */
const RATE = { moe: { gem: 1.18, hot: 1.25, good: .35, wear: .45, arm: .55 }, vince: { gem: .85, hot: .9, good: .7, wear: .6, arm: .35 } };
const LOOK = {
  moe: { bg: '#15111c', row: '#231b30', row2: '#1d1628', ink: '#f2ead6', dim: '#a898b8', go: '#c9a24a', goHot: '#e8c768', goInk: '#1d1410', title: 'BIG MOE', sub: 'Good stuff, good money' },
  vince: { bg: '#e9e2cc', row: '#ded5ba', row2: '#e4dcc4', ink: '#22262b', dim: '#6d6656', go: '#2f4f6a', goHot: '#3f6a8c', goInk: '#f6f1e2', title: 'VINCE', sub: 'Everything sells' },
};
const SAY = { buys: { moe: ['That’s nice. Here.', 'I know somebody for this.', 'Fair is fair. Count it.'], vince: ['Fine. Take it and go.', 'I’ll move it by tonight.', 'You were never here.'] }, police: { moe: ['Not with them on your back. Out.'], vince: ['You brought police? Get lost.'] } };
const any = l => l[Math.random() * l.length | 0], round = n => n < 20 ? Math.max(.25, Math.round(n * 4) / 4) : Math.max(1, Math.round(n));
export function worth(who, it) { const R = RATE[who]; if (it.arm) return PRICE[it.arm] ? round(PRICE[it.arm] * R.arm) : 0; const q = GOODS[it.id]; if (!q) return 0; if (q.sell) return round(offer(it.id) * R[q.sell]); if (!it.st || !(q.price > 0) || /own|job|bag/.test(q.kind)) return 0; return round(q.price * (q.w ? R.wear : R.good)); }
export class Deals {
  constructor(game, st) {
    this.game = game; this.at = {}; this.told = false; try { this.told = !!localStorage.getItem('district.deals'); } catch { /* a private window */ }
    for (const id in DEAL) { const [x, y, z, yaw] = DEAL[id].pad, o = this.at[id] = { id, page: 0, L: [], was: '' }, c = o.screen = new Screen(game, .36, .28, 720, q => this.draw(o, q), { reach: 1.5, round: .012 }); c.mesh.position.set(x, y, z); c.mesh.rotation.set(-.85, yaw, 0, 'YXZ'); st.hang.add(c.mesh); const b = new THREE.Mesh(new THREE.BoxGeometry(.384, .304, .014), new THREE.MeshStandardMaterial({ color: id === 'moe' ? '#17181b' : '#8a6a48', roughness: .5 })), leg = new THREE.Mesh(new THREE.BoxGeometry(.2, .15, .012), b.material); b.position.z = -.009; leg.position.set(0, .045, -.075); leg.rotation.x = .95; c.mesh.add(b, leg); c.mesh.updateMatrixWorld(true); }
  }
  who(id) { return this.game.contacts?.who[id]; }
  ready(id) { const p = this.who(id); return !!p && this.game.contacts.calm(p); }
  /** the first time you get away with something, somebody hears about it */
  word() { if (this.told) return; this.told = true; try { localStorage.setItem('district.deals', '1'); } catch { /* same */ } setTimeout(() => this.game.phone.message('Vince', 'Heard you came by some things without a receipt. I buy that. So does Big Moe. Call one of us.', { acts: [['Where are you?', () => { const g = this.game; g.phone.mark(-2.3, 129.6, null); g.phone.marker.n = 'Vince'; return 'Alley behind the diner. Grey garage, side door. It’s on your map'; }], ['Not me', () => 'Sure. Not you']] }), 9000); }
  /** what a thing in the world would be to them */
  thing(it) { if (it.of || it.gone || it.bites || it.weapon) return null; if (it.kind === 'good') return { id: it.what_, st: !!it.stolen }; if (!it.stolen) return null; const a = it.kind === 'weapon' || it.kind === 'melee' ? it.id : it.kind; return PRICE[a] ? { arm: a, n: it.def?.name ?? a } : null; }
  key(t) { return t.arm ? 'arm-' + t.arm : t.id + (t.st ? '*' : ''); }
  list(id) {
    const g = this.game, L = [], add = (t, it) => { const v = worth(id, t); if (!v) return; const k = this.key(t), o = L.find(o => o.k === k) ?? (L.push({ k, t, v, n: 0, on: [], name: t.arm ? t.n : GOODS[t.id].name }), L[L.length - 1]); it ? o.on.push(it) : o.n++; }; for (const s of g.shops.bag.list) if (!s.hot) for (let i = 0; i < s.n; i++) add({ id: s.id, st: !!s.st });
    const [a, b, c, d, y] = DEAL[id].top; for (const it of g.items) { if (it.held || it.parked) continue; const p = it.root.position; if (p.x < a - .04 || p.x > b + .04 || p.z < c - .04 || p.z > d + .04 || p.y < y - .08 || p.y > y + .5) continue; const t = this.thing(it); if (t) add(t, it); } return L.sort((p, q) => q.v - p.v);
  }
  one(o) { const B = this.game.shops.bag; if (o.on.length) { o.on.pop().remove(); return o.v; } const s = B.list.find(s => s.id === o.t.id && !s.hot && !!s.st === !!o.t.st); if (!s) return 0; B.take(s); o.n--; return o.v; }
  /** they do not serve anybody with the police behind them */
  no(id) { const g = this.game, p = this.who(id); if (!this.ready(id)) { g.hud.note('Nobody to sell to right now'); return true; } if (g.law?.stars) { g.contacts.speak(p, any(SAY.police[id])); g.hud.note('Lose the police first'); return true; } return false; }
  sell(id, L) { if (this.no(id)) { this.game.sound.play('nope', this.at[id].screen.mesh.position, .4); return; } let sum = 0, n = 0, name = ''; for (const [o, m] of L) for (let i = 0; i < m; i++) { const v = this.one(o); if (v) { sum += v; n++; name = o.name; } } this.pay(id, sum, n, name); }
  pay(id, sum, n, name) { if (!sum) return; const g = this.game, p = this.who(id), at = V.copy(p.pos).setY(p.gy + 1.1).clone(); g.wallet.add(sum, false, n > 1 ? `Sold ${n} things` : 'Sold: ' + name); g.sound.play('bills', at, .85, 1, 1.4); g.sound.play('pocket-cash', g.body.head, .5); g.hud.note(`+${usd(sum)}`); if (g.time > (this.sayT ?? 0)) { this.sayT = g.time + 4; g.contacts.speak(p, any(SAY.buys[id])); } if (sum >= 40) g.rank?.add(Math.min(20, Math.round(sum / 20)), DEAL[id].name); this.at[id].screen.dirty = true; }
  /** held out to them: they say what it is worth, let go and it is theirs */
  hand(id) {
    const g = this.game, p = this.who(id); for (const h of Object.values(g.hands)) { const k = 'give' + h.side, was = this[k]; if (was && h.held !== was.it) { this[k] = null; if (!h.held && !was.it.held && !was.it.gone && !was.it.parked && g.time - was.t < .4 && !this.no(id)) { const it = was.it; it.remove(); this.pay(id, was.v, 1, was.n); } continue; }
      const it = h.held, t = it && this.thing(it), v = t ? worth(id, t) : 0; V.copy(p.pos).setY(p.gy + 1.15).addScaledVector(W.copy(g.body.head).sub(p.pos).setY(0).normalize(), .55); if (!v || h.palm.distanceTo(V) > .42) { if (was) this[k] = null; continue; } if (!was) { h.input.buzz(.3, 30); g.hud.note(`Let go to sell: ${usd(v)}`); this[k] = { it, v, n: t.arm ? t.n : GOODS[t.id].name }; } this[k].t = g.time; (p.reachAt ??= new THREE.Vector3()).copy(h.palm); const a = p.arms[0]; if (a.kind !== 'reach') p.arm(a, 'reach', .5, 4); a.until = g.time + .4; }
  }
  draw(o, q) {
    const { W: w, H: h } = q, C = LOOK[o.id], L = o.L, moe = o.id === 'moe'; q.rect(0, 0, w, h, 0, C.bg); if (!moe) { for (let y = 104; y < h; y += 34) q.rect(0, y, w, 2, 0, '#c9d2d8'); q.rect(58, 0, 3, h, 0, '#d8a09a'); } const f = moe ? undefined : '"Segoe Print", "Comic Neue", cursive, sans-serif'; q.text(C.title, moe ? 26 : 78, 46, 46, C.ink, 'left', 900, f); q.text(C.sub, w - 26, 48, 24, C.dim, 'right', 600, f);
    if (!L.length) { q.text('Nothing I want yet', w / 2, 260, 40, C.ink, 'center', 800, f); q.text('Put it on the table, hold it out to me,', w / 2, 324, 27, C.dim, 'center', 600, f); q.text('or carry it in your bag', w / 2, 360, 27, C.dim, 'center', 600, f); return; }
    const pages = Math.ceil(L.length / ROWS); o.page = Math.min(o.page, pages - 1); L.slice(o.page * ROWS, o.page * ROWS + ROWS).forEach((e, i) => { const y = 92 + i * 88, n = e.n + e.on.length, hot = q.btn('s' + e.k, w - 212, y + 6, 194, 70, () => this.sell(o.id, [[e, 1]])); q.rect(14, y, w - 28, 82, 12, i % 2 ? C.row : C.row2); q.text(e.name, 32, y + 29, 30, C.ink, 'left', 700, undefined, w - 270); q.text((n > 1 ? `${n} of them` : 'One') + (e.t.st || e.t.arm ? ', stolen' : ''), 32, y + 60, 22, C.dim, 'left', 500); q.rect(w - 212, y + 6, 194, 70, 14, hot ? C.goHot : C.go); q.text(usd(e.v), w - 115, y + 42, 36, C.goInk, 'center', 800); });
    const sum = L.reduce((t, e) => t + (e.n + e.on.length) * e.v, 0), y = h - 100, wide = pages > 1 ? w - 216 : w - 28, hot = q.btn('all', 14, y, wide, 86, () => this.sell(o.id, L.map(e => [e, e.n + e.on.length]))); q.rect(14, y, wide, 86, 14, hot ? C.goHot : C.go); q.text(`All of it  ·  ${usd(sum)}`, 14 + wide / 2, y + 45, 36, C.goInk, 'center', 800, undefined, wide - 30); if (pages > 1) { const b = q.btn('next', w - 190, y, 176, 86, () => { o.page = (o.page + 1) % pages; }); q.rect(w - 190, y, 176, 86, 14, b ? C.row2 : C.row); q.text(`${o.page + 1} / ${pages}  ›`, w - 102, y + 45, 32, C.ink, 'center', 700); }
  }
  update(dt) { if (!(dt > 0)) return; const g = this.game, H = g.body.head; for (const id in this.at) { const o = this.at[id], m = o.screen.mesh, near = Math.hypot(H.x - m.position.x, H.z - m.position.z) < 8; m.visible = near; if (!near) continue; if (g.time > (o.t ?? 0)) { o.t = g.time + .25; o.L = this.list(id); const s = o.L.map(e => e.k + (e.n + e.on.length)).join(); if (s !== o.was) { o.was = s; o.screen.dirty = true; } } o.screen.update(); if (this.ready(id)) this.hand(id); else this.giveleft = this.giveright = null; } }
}
