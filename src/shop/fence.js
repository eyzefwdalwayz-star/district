// The scales on the pawn broker's counter: what they give you for a watch, a ring, a silver cup. And, a page further on, for things nobody asks about. Prices move a little every day.
import * as THREE from 'three';
import { Screen } from '../ui/touch.js';
import { GOODS } from './goods.js';

const UP = .12, V = new THREE.Vector3(), usd = n => '$' + n.toLocaleString('en-US'), SERIF = 'Georgia, serif', INK = '#1d1a17', RED = '#a8322a', DAY = 20 * 3600e3, ROWS = 4, COUNTER = [24.6, 31.75, 122.38, 123.02];
/** what they pay today, out of the real time, so it is the same for everybody */
export function offer(id, now = Date.now()) { const q = GOODS[id]; if (!q?.sell) return 0; const n = Math.floor(now / DAY); let h = 7; for (const c of id + n) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995) >>> 0; h = (h ^ h >>> 13) >>> 0; const drift = .85 + (h % 1000) / 1000 * .3; return Math.max(5, Math.round(q.price * (q.sell === 'gem' ? .8 : .58) * drift / 5) * 5); }
export class Fence {
  constructor(game, st) {
    this.game = game; this.s = game.shops.list.pawn; this.page = 0; this.kind = 'gem'; const c = this.screen = new Screen(game, .46, .36, 720, q => this.draw(q), { reach: 1.6, round: .01 }); c.mesh.position.set(29.45, UP + 1.165, 122.62); c.mesh.rotation.set(-.42, Math.PI, 0, 'YXZ'); st.inner.add(c.mesh); const m = new THREE.MeshStandardMaterial({ color: '#5a4028', roughness: .6 }), b = new THREE.Mesh(new THREE.BoxGeometry(.5, .4, .022), m), foot = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, .2), m); b.position.z = -.0125; foot.position.set(0, -.155, -.06); foot.rotation.x = -.42; c.mesh.add(b, foot); c.mesh.updateMatrixWorld(true);
  }
  /** what you could sell: out of the bag, and what lies on the counter */
  list() {
    const g = this.game, L = [], add = (id, k) => { const o = L.find(o => o.id === id) ?? (L.push({ id, n: 0, on: [] }), L[L.length - 1]); if (k) o.on.push(k); else o.n++; }; for (const s of g.shops.bag.list) if (GOODS[s.id].sell && !s.hot) for (let i = 0; i < s.n; i++) add(s.id);
    const [a, b, c, d] = COUNTER; for (const it of g.items) { if (it.kind !== 'good' || !it.good.sell || it.of || it.held || it.parked) continue; const p = it.root.position; if (p.x > a - .05 && p.x < b + .05 && p.z > c - .05 && p.z < d + .05 && p.y > UP + .9) add(it.what_, it); } return L.sort((a, b) => GOODS[b.id].price - GOODS[a.id].price);
  }
  one(o) { const g = this.game; if (o.on.length) o.on.pop().remove(); else { const s = g.shops.bag.list.find(s => s.id === o.id && !s.hot); if (!s) return 0; g.shops.bag.take(s); o.n--; } return offer(o.id); }
  sell(L) {
    const g = this.game, at = this.screen.mesh.getWorldPosition(V).clone(), k = this.s.keeper; if (!k?.up) { g.hud.note('Nobody is serving'); g.sound.play('nope', at, .4); return; } let sum = 0, n = 0; for (const [o, m] of L) for (let i = 0; i < m; i++) { const v = this.one(o); if (v) { sum += v; n++; } } if (!sum) return;
    g.wallet.add(sum, false, n > 1 ? `Sold ${n} things` : 'Sold: ' + GOODS[L[0][0].id].name); g.sound.play('till', at, .7, 1, 1.4); g.sound.play('bills', at, .7); g.hud.note(`+${usd(sum)}`); k.say(this.kind === 'gem' ? 'buys' : 'quiet', { soft: true }); this.screen.dirty = true;
  }
  draw(q) {
    const { W, H } = q, all = this.list(), L = all.filter(o => GOODS[o.id].sell === this.kind), x = q.x; q.rect(0, 0, W, H, 0, '#efe7d2'); q.rect(0, 0, W, 84, 0, '#23312c'); q.text('WE BUY', 24, 44, 40, '#e8c768', 'left', 900, SERIF);
    ['gem', 'hot'].forEach((k, i) => { const on = this.kind === k, X = 226 + i * 238, w = 230, hot = q.btn('k' + k, X, 10, w, 64, () => { this.kind = k; this.page = 0; }); q.rect(X, 10, w, 64, 32, on ? '#e8c768' : hot ? '#3c5148' : '#304239'); q.text(i ? 'No questions' : 'Over the counter', X + w / 2, 43, 26, on ? INK : '#efe7d2', 'center', 700, undefined, w - 24); });
    if (!L.length) { q.text(this.kind === 'gem' ? 'Watches, rings, silver, gold' : 'Packets. Marked bills', W / 2, 236, 38, INK, 'center', 700, SERIF); q.text('Put it on the counter, or keep it in your bag', W / 2, 296, 27, '#6a5a4a', 'center', 500); return; }
    const pages = Math.ceil(L.length / ROWS); this.page = Math.min(this.page, pages - 1); L.slice(this.page * ROWS, this.page * ROWS + ROWS).forEach((o, i) => { const y = 96 + i * 88, g = GOODS[o.id], n = o.n + o.on.length, p = offer(o.id), up = p / g.price / (this.kind === 'gem' ? .8 : .58), hot = q.btn('s' + o.id, W - 214, y + 6, 194, 72, () => this.sell([[o, 1]])); q.rect(16, y, W - 32, 82, 10, i % 2 ? '#e6dcc2' : '#f7f1e0'); q.rect(28, y + 19, 44, 44, 22, g.c[1]); q.rect(37, y + 28, 26, 26, 13, g.c[0]); q.text(g.name, 86, y + 30, 30, INK, 'left', 700, SERIF, 330); q.text(n > 1 ? `You have ${n}` : 'You have one', 86, y + 61, 22, '#6a5a4a', 'left', 500); if (Math.abs(up - 1) > .06) { const X = 440, Y = y + 42, s = up > 1 ? -1 : 1; x.fillStyle = up > 1 ? '#2f7a3c' : RED; x.beginPath(); x.moveTo(X - 13, Y - s * 9); x.lineTo(X + 13, Y - s * 9); x.lineTo(X, Y + s * 11); x.fill(); } q.rect(W - 214, y + 6, 194, 70, 14, hot ? '#3f8a52' : '#2f6a3c'); q.text(usd(p), W - 117, y + 43, 36, '#fff', 'center', 800); });
    const sum = L.reduce((t, o) => t + (o.n + o.on.length) * offer(o.id), 0), y = H - 104, hot = q.btn('all', 16, y, pages > 1 ? W - 220 : W - 32, 90, () => this.sell(L.map(o => [o, o.n + o.on.length]))); q.rect(16, y, pages > 1 ? W - 220 : W - 32, 90, 14, hot ? '#c8402f' : RED); q.text(`Sell all of it  ·  ${usd(sum)}`, (pages > 1 ? W - 188 : W) / 2, y + 47, 36, '#fff6e2', 'center', 800, undefined, W - 260); if (pages > 1) { const h2 = q.btn('next', W - 192, y, 176, 90, () => { this.page = (this.page + 1) % pages; }); q.rect(W - 192, y, 176, 90, 14, h2 ? '#3c5148' : '#304239'); q.text(`${this.page + 1} / ${pages}  ›`, W - 104, y + 47, 34, '#efe7d2', 'center', 700); }
  }
  update() { const g = this.game, H = g.body.head, m = this.screen.mesh.position; if (Math.hypot(H.x - m.x, H.z - m.z) > 7) return; const n = g.shops.bag.seen + this.list().reduce((t, o) => t + o.on.length * 1000, 0); if (n !== this.was) { this.was = n; this.screen.dirty = true; } this.screen.update(); }
}
