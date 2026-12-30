// The shops as places that work: goods you can pick up, a counter that adds them up, a screen you pay at, somebody who serves you, and what happens when you walk out without paying.
import * as THREE from 'three';
import { GOODS, money } from './goods.js';
import { Good, Sack, place, known } from './good.js';
import { Shelves } from './shelves.js';
import { Keeper } from './keeper.js';
import { Screen } from '../ui/touch.js';
import { Bag } from '../core/bag.js';
import { Holdup } from './holdup.js';
import { Guard } from './guard.js';
import { Picking } from '../city/pick.js';
import { Sweep } from './sweep.js';
import { Grill } from './grill.js';
import { Stove } from './stove.js';

const V = new THREE.Vector3(), M = new THREE.Matrix4(), UP = .12;
/** where each shop is: the room, its counter, who works there (which look), where the screens stand */
export const SHOPS = {
  store: { name: 'Lakeshore Grocery', room: [-17.75, -6.25, 114.4, 126.05], top: UP + 1, counter: [-9.72, -8.86, 115.85, 119.66], screen: [-9.36, UP + 1, 118.32, -Math.PI / 2], look: 6, sack: [-9.3, 116.75], brand: 'LAKESHORE', tint: '#1f4a35' },
  diner: { name: 'Nora’s Diner', room: [-5.75, 5.75, 114.4, 122.4], top: UP + 1.03, counter: [-4.1, 4.6, 119.8, 120.5], look: 2, menus: [[-2.05, -2.55], [1.72, 2.3]], pass: [-.05, UP + 1.15, 122.36], back: 120.72 },
  pawn: { name: 'Lakeside Loan & Trade', room: [20.25, 31.75, 114.4, 125.95], look: 3 },
  wear: { name: 'Second Shift', room: [-45.75, -34.25, 114.4, 126.05], top: UP + 1, counter: [-37.02, -36.16, 116.25, 120.06], screen: [-36.66, UP + 1, 119.02, -Math.PI / 2], look: 18, sack: [-36.6, 117.0], brand: 'SECOND SHIFT', tint: '#27555c' },
  gas: { name: 'Basin Gas', room: [97.25, 107.75, 114.75, 128.25], top: UP + 1, counter: [99.35, 103, 117.95, 118.6], screen: [101.35, UP + 1, 118.46, 0], look: 14, sack: [100.3, 118.3, 0], hand: [0, -.25], side: 'W', brand: 'BASIN GAS', tint: '#1f6f70' },
};
export class Shops {
  constructor(game) {
    this.game = game; this.bag = new Bag(GOODS); const st = game.range.lot.street; this.list = {}; for (const id in SHOPS) this.list[id] = { id, ...SHOPS[id], owed: 0, on: [], lines: [], total: 0, orders: [] };
    for (const id in GOODS) known(game, id); this.shelves = new Shelves(st.racks ?? [], st.group); const by = (shop, look) => game.people.list.find(p => (p.place.shop ?? '') === shop && (look === undefined || p.place.look === look)); for (const id in this.list) { const w = by(id); if (w) this.list[id].keeper = new Keeper(this, this.list[id], w); }
    this.tills = Object.values(this.list).filter(s => s.screen); for (const s of this.tills) { const [x, y, z, yaw] = s.screen, c = s.pay = new Screen(game, .2, .27, 400, q => this.drawPay(s, q)); c.mesh.position.set(x, y + .235, z); c.mesh.rotation.set(-.32, yaw, 0, 'YXZ'); st.inner.add(c.mesh); }
    const d = this.list.diner; d.cards = d.menus.map(([x, put]) => { const c = new Screen(game, .3, .38, 600, q => this.drawMenu(d, q, c), { glow: false }); c.put = put; c.mesh.position.set(x, d.top + .19, 119.99); c.mesh.rotation.set(-.3, Math.PI, 0, 'YXZ'); c.want = {}; st.inner.add(c.mesh); return c; }); for (const c of [...this.tills.map(s => s.pay), ...d.cards]) { c.mesh.updateMatrixWorld(true); }
    this.picking = new Picking(game, st); { const c = this.tag = new Screen(game, .2, .15, 400, q => this.drawTag(q), { glow: false }); c.mesh.position.set(25.35, UP + 1.082, 122.62); c.mesh.rotation.set(-.3, Math.PI, 0, 'YXZ'); st.inner.add(c.mesh); c.mesh.updateMatrixWorld(true); }
    this.guards = {}; for (const s of Object.values(this.list)) { if (st.secure?.[s.id]) this.guards[s.id] = new Guard(this, s, st, st.secure[s.id]); if (s.keeper) s.till = new Holdup(this, s, st); }
    if (st.secure?.diner) this.grill = new Grill(this, this.list.diner); if (st.tower) this.stove = new Stove(this);
    if (st.sweep) this.sweep = new Sweep(this, this.list.wear, st.sweep); this.offers = {}; for (const s of ['left', 'right']) this.offers[s] = { pouch: true, shelf: true, side: s, reach: .09, point: out => out.copy(this.offers[s].p), p: new THREE.Vector3(), ok: () => true, take: h => this.pick(h) };
  }
  inside(s, p) { const [a, b, c, d] = s.room; return p.x > a && p.x < b && p.z > c && p.z < d && p.y < 3.3; }
  guard(s) { return this.guards[s.id]; }
  /** the card on the pawn broker's counter */
  drawTag(q) { const { W, H } = q; q.rect(0, 0, W, H, 0, '#efe7d2'); q.rect(10, 10, W - 20, H - 20, 4, '#1d1a17'); q.rect(14, 14, W - 28, H - 28, 3, '#efe7d2'); q.text('LOCK PICKS', W / 2, 56, 50, '#1f3448', 'center', 900); q.text('for people who lose keys', W / 2, 98, 25, '#5a5247', 'center', 600); const hot = q.btn('pick', 40, 130, W - 80, 64, () => this.buyPick()); q.rect(40, 130, W - 80, 64, 8, hot ? '#c8402f' : '#a8322a'); q.text(`BUY  ${money(GOODS.pick.price)}`, W / 2, 164, 36, '#fff6e2', 'center', 800); q.text(`You have ${this.bag.list.reduce((n, s) => n + (s.id === 'pick' ? s.n : 0), 0)}`, W / 2, 232, 28, '#1d1a17', 'center', 700); }
  buyPick() { const g = this.game, at = this.tag.mesh.getWorldPosition(V).clone(), k = this.list.pawn.keeper; if (!k?.up) { g.hud.note('Nobody is serving'); return; } if (!g.wallet.can(GOODS.pick.price)) { g.hud.note('Not enough money'); g.sound.play('nope', at, .4); return; } if (!this.bag.add('pick')) { g.hud.note('Your bag is full'); g.sound.play('nope', at, .4); return; } g.wallet.pay(GOODS.pick.price, 'Lakeside Loan & Trade'); g.sound.play('pocket-cash', at, .7); g.hud.note('A lock pick in your bag'); }
  /** something on a shelf within reach of this hand */
  offer(hand) { const c = this.grill?.offer(hand) ?? this.stove?.offer(hand); if (c) return c; if (!this.here) return null; const n = this.shelves.near(hand.palm, .085); if (!n) return null; const o = this.offers[hand.side]; o.c = n.c; o.d = n.d; o.grips = this.game.assets.grips['good-' + n.c.form].main; return o; }
  pick(hand) { const c = this.offers[hand.side].c, m = this.shelves.take(c), g = new Good(this.game, c.id, { of: c.shop }); g.place(m); this.last = g; return g; }
  /** let go of near an empty place on the shelf it came from */
  putBack(it, hand) { if (!it.of || it.bites) return false; const c = this.shelves.gap(it.what_, hand.palm); if (!c || c.shop !== it.of) return false; delete it.holds[hand.side]; this.shelves.back(c); it.remove(); this.game.sound.play('grab', hand.palm, .3, .9); return true; }
  // ---------- the bag
  stow(it, hand) {
    const g = this.game, hot = it.of ?? null; if (it.bites) { g.hud.note('Finish it first'); g.sound.play('nope', hand.palm, .3); return; } if (!this.bag.add(it.what_, hot)) { g.hud.note('Your bag is full'); g.sound.play('nope', hand.palm, .35); return; } const at = hand.palm.clone(), s = it.of && this.list[it.of]; hand.held = null; hand.h = null; hand.start(); delete it.holds[hand.side]; it.remove(); g.sound.play('pouch', at, .8); hand.input.buzz(.3, 25); g.hud.note(`${it.good.name} in your bag`); if (hot) { it.hidden = s.id; if (s.keeper?.sees(at)) { s.keeper.say('saw'); s.warned = true; } }
  }
  unpack(sack, hand) { const g = this.game, left = []; let n = 0; for (const id of sack.list) this.bag.add(id) ? n++ : left.push(id); if (!n) { g.hud.note('Your bag is full'); g.sound.play('nope', hand.palm, .35); return; } g.sound.play('paper', hand.palm, .7); g.sound.play('pouch', hand.palm, .8); g.hud.note(`${n} thing${n > 1 ? 's' : ''} in your bag`); sack.list = left; if (!left.length) sack.remove(); }
  /** out of the bag, onto a spot you can take it from */
  bring(slot, spot) { const g = this.game; if (spot.item) return null; const it = new Good(g, slot.id, { of: slot.hot }); this.bag.take(slot); it.park(spot); return it; }
  eaten(it) { const s = this.list[it.of]; it.of = null; if (!s) return; s.owed += it.price; s.keeper?.say('eats', { soft: true }); this.stale(s); }
  stale(s) { if (s.pay) s.pay.dirty = true; for (const c of s.cards ?? []) c.dirty = true; }
  // ---------- paying
  sum(s) { const L = [], add = (n, p) => { const l = L.find(q => q.n === n); l ? (l.k++, l.p += p) : L.push({ n, k: 1, p }); }; s.on = []; const [a, b, c, d] = s.counter; for (const it of this.game.items) { if (it.kind !== 'good' || it.of !== s.id || it.held || it.parked) continue; const p = it.root.position; if (p.x > a - .03 && p.x < b + .03 && p.z > c && p.z < d && p.y > s.top - .05) { s.on.push(it); add(it.good.name, it.price); } } for (const q of this.bag.hot(s.id)) for (let i = 0; i < q.n; i++) add(GOODS[q.id].name, GOODS[q.id].price); if (s.owed > .001) add('Not paid last time', s.owed); s.lines = L; s.total = Math.round(L.reduce((t, l) => t + l.p, 0) * 100) / 100; const key = L.map(l => l.n + l.k).join() + s.total; if (key !== s.key) { s.key = key; s.since = 0; s.pay.dirty = true; if (s.on.length > (s.count ?? 0)) this.game.sound.play('scan', s.pay.mesh.position, .5, 1, 1.4); s.count = s.on.length; } }
  settle(s) {
    const g = this.game; if (!s.total) return; if (!g.wallet.can(s.total)) { g.sound.play('nope', s.pay.mesh.position, .5); s.keeper?.say('poor'); s.short = g.time + 2.5; return; } s.how = g.wallet.pay(s.total, s.name); g.sound.play('till', s.pay.mesh.position, .8, 1, 1.4); s.owed = 0; s.warned = false; if (this.game.law) this.game.law.goods = {}; this.bag.settle(s.id); s.done = g.time + 3.5; const ids = s.on.map(i => i.what_); if (ids.length > 1) { for (const it of s.on) it.remove(); const b = new Sack(g, ids); place(b, s.sack[0], s.top + .003, s.sack[1], s.sack[2] ?? -Math.PI / 2); g.sound.play('paper', b.root.position, .8, .9, 1.4); this.sack = b; } else for (const it of s.on) it.of = null; s.keeper?.say('thanks'); const p = s.keeper?.p; if (p && s.keeper.up) { (p.reachAt ??= new THREE.Vector3()).set(s.sack[0] + (s.hand?.[0] ?? .2), s.top + .25, s.sack[1] + (s.hand?.[1] ?? 0)); p.arm(p.arms[1], 'reach', .9, 6); } this.sum(s);
  }
  drawPay(s, q) {
    const g = this.game, { W, H } = q; q.x.fillStyle = '#10151a'; q.x.fillRect(0, 0, W, H); q.rect(0, 0, W, 74, 0, s.tint); q.text(s.brand, W / 2, 40, 38, '#f2e6c4', 'center', 800, 'Georgia, serif'); if (g.time < (s.done ?? 0)) { q.x.strokeStyle = '#58c26a'; q.x.lineWidth = 22; q.x.lineCap = q.x.lineJoin = 'round'; q.x.beginPath(); q.x.moveTo(130, 260); q.x.lineTo(180, 310); q.x.lineTo(275, 205); q.x.stroke(); q.text(s.how === 'card' ? 'Paid by card. Thank you!' : 'Paid. Thank you!', W / 2, 400, s.how === 'card' ? 31 : 38, '#f0f3f0', 'center'); return; }
    if (!s.lines.length) { q.text('Put your things', W / 2, 230, 38, '#c9d2d0', 'center'); q.text('on the counter', W / 2, 278, 38, '#c9d2d0', 'center'); return; } const L = s.lines.slice(-5); L.forEach((l, i) => { q.text((l.k > 1 ? l.k + ' × ' : '') + l.n, 20, 112 + i * 46, 27, '#e6ebe9', 'left', 500, undefined, 262); q.text(l.p.toFixed(2), W - 20, 112 + i * 46, 27, '#e6ebe9', 'right', 500); }); q.rect(20, 346, W - 40, 2, 0, '#3a464e'); q.text('Total', 20, 378, 32, '#c9d2d0'); q.text(money(s.total), W - 20, 378, 42, '#ffffff', 'right', 750); const no = g.time < (s.short ?? 0), hot = q.btn('pay', 20, 420, W - 40, 100, () => this.settle(s)); q.rect(20, 420, W - 40, 100, 18, no ? '#a8322a' : hot ? '#3fae5a' : '#2f8a48'); q.text(no ? 'Not enough money' : 'Touch to pay', W / 2, 472, no ? 34 : 42, '#fff', 'center', 700);
  }
  // ---------- the diner
  drawMenu(s, q, card) {
    const { W, H } = q, IDS = ['burger', 'coney', 'fries', 'pie', 'cup', 'shake']; q.x.fillStyle = '#f4ecd8'; q.x.fillRect(0, 0, W, H); q.rect(0, 0, W, 96, 0, '#a5302a'); q.text('Nora’s', W / 2, 52, 60, '#ffe9c4', 'center', 'italic 900', 'Georgia, serif'); let sum = 0; IDS.forEach((id, i) => { const g = GOODS[id], y = 110 + i * 88, n = card.want[id] ?? 0, hot = q.btn(id, 16, y, W - 32, 80, () => { card.want[id] = (n + 1) % 4; }); q.rect(16, y, W - 32, 80, 12, n ? '#f0cf8a' : hot ? '#e9dcbc' : '#fbf6ea'); q.text(g.name, 34, y + 42, 38, '#2a2320', 'left', 700, 'Georgia, serif', 330); q.text(g.price.toFixed(2), W - 100, y + 42, 34, '#6a5a4a', 'right', 600); if (n) { q.rect(W - 84, y + 16, 50, 50, 25, '#a5302a'); q.text(String(n), W - 59, y + 43, 32, '#fff', 'center', 800); } sum += n * g.price; }); sum += s.owed;
    const no = this.game.time < (card.short ?? 0), hot = q.btn('order', 16, H - 104, W - 32, 88, () => this.order(s, card)); q.rect(16, H - 104, W - 32, 88, 16, no ? '#a8322a' : sum ? hot ? '#3f7a4a' : '#2f6a3c' : '#b9ae98'); q.text(no ? 'Not enough money' : sum ? `${sum > s.owed ? 'Order' : 'Pay what you owe'} · ${money(sum)}` : 'Touch what you want', W / 2, H - 58, 40, '#fff', 'center', 700);
  }
  order(s, card) {
    const g = this.game, ids = Object.entries(card.want).flatMap(([id, n]) => Array(n).fill(id)); if (!ids.length && !s.owed) return; const sum = ids.reduce((t, id) => t + GOODS[id].price, 0) + s.owed, at = card.mesh.position; if (!s.keeper?.up) { g.hud.note('Nobody is serving'); g.sound.play('nope', at, .4); return; } if (!g.wallet.can(sum)) { card.short = g.time + 2.5; setTimeout(() => { card.dirty = true; }, 2600); g.sound.play('nope', at, .5); s.keeper.say('poor'); return; } g.wallet.pay(sum, s.name); g.sound.play('till', V.set(at.x, at.y, at.z + 2), .5, 1, 1.4); card.want = {}; s.owed = 0; this.stale(s); s.keeper.say(ids.length ? 'order' : 'thanks'); const base = s.orders.reduce((m, o) => Math.max(m, o.t), 0); ids.sort((a, b) => GOODS[a].cook - GOODS[b].cook); ids.forEach((id, i) => s.orders.push({ id, t: base + GOODS[id].cook + i * 1.2, x: card.put + (i % 3) * .19 * (card.put < 0 ? -1 : 1), z: 120.12 + (i > 2 ? .2 : 0), card }));
  }
  /** cook, ring, fetch, set it down in front of you */
  serve(s, dt) {
    const g = this.game, k = s.keeper, p = k?.p; for (const o of s.orders) if ((o.t -= dt) <= 0 && !o.it) { o.it = new Good(g, o.id); const n = s.orders.filter(q => q.it && q !== o && !q.up).length; place(o.it, s.pass[0] + n * .2, s.pass[1] + .004, s.pass[2] - .04, Math.PI); if (!s.rang || g.time - s.rang > 2) { s.rang = g.time; g.sound.play('ding', o.it.root.position, .6, 1, 1.6); } }
    for (const o of s.orders) if (o.it && (o.it.held || o.it.gone)) o.off = true; s.orders = s.orders.filter(o => !o.off); let o = s.job; if (o?.off || o && !k.up) { if (o && !o.off && o.up) { place(o.it, p.pos.x, s.top, 120.25); o.up = false; } s.job = o = null; if (p) p.errand = null; p && (p.carrying = null); }
    if (!o) { o = k?.up && s.orders.find(q => q.it); if (!o) return; s.job = o; o.up = false; o.step = 0; const x = () => o.it.root.position.x; p.errand = { t: 0, to: () => V3.set(x(), 0, 121.72).clone(), done: () => { o.step = 1; o.w = 0; }, off: () => { if (s.job === o) s.job = null; } }; return; }
    if (o.step === 1) { o.w += dt; p.turnTo = Math.PI; p.wait = 1; (p.reachAt ??= new THREE.Vector3()).copy(o.it.root.position).setY(o.it.root.position.y - .01); if (!o.r) { o.r = true; p.arm(p.arms[1], 'reach', 1.2, 9); } if (o.w > .55) { o.up = true; g.physics.take(o.it.body); p.carrying = o.it; p.arm(p.arms[1], 'carry', 30, 8); o.step = 2; p.errand = { t: 0, near: .1, to: () => V3.set(o.x, 0, s.back).clone(), done: () => { o.step = 3; o.w = 0; }, off: () => { if (s.job === o) o.lost = true; } }; } }
    if (o.lost) { place(o.it, Math.max(s.counter[0] + .2, Math.min(s.counter[1] - .2, p.pos.x)), s.top + .003, 120.3); p.carrying = null; for (const a of p.arms) if (a.kind === 'carry') a.goal = 0; o.off = true; s.job = null; return; }
    if (o.step === 3) { o.w += dt; p.turnTo = 0; p.wait = 1; if (!o.q) { o.q = true; p.reachAt.set(o.x, s.top + .05, o.z + .06); p.arm(p.arms[1], 'reach', 1, 8); } if (o.w > .6) { p.carrying = null; place(o.it, o.x, s.top + .003, o.z, Math.PI); g.sound.play('drop', o.it.root.position, .25, 1.3, 1.2); p.arms[1].goal = 0; o.off = true; s.job = null; if (!s.orders.some(q => q !== o)) k.say('thanks'); } }
  }
  /** what they carry sits on the hand, upright */
  carry() { const p = this.list.diner.keeper?.p, it = p?.carrying; if (!it || it.gone) return; const h = p.fig.wp[9], e = p.fig.wq[9]; V.set(0, -.085, 0).applyQuaternion(e).add(h); it.place(M.makeRotationY(p.yaw).setPosition(V.x, V.y + it.size[1] / 2 + .022, V.z)); }
  update(dt) {
    this.picking.update(dt); this.sweep?.update(dt); this.grill?.update(dt); this.stove?.update(dt); { const H = this.game.body.head, m = this.tag.mesh, d = Math.hypot(H.x - m.position.x, H.z - m.position.z); if (d < 9) { if (this.tagged !== this.bag.seen) { this.tagged = this.bag.seen; this.tag.dirty = true; } this.tag.update(); } }
    const g = this.game, H = g.body.head; let here = null; for (const s of Object.values(this.list)) { const inn = this.inside(s, H); if (inn) here = s; s.keeper?.update(dt, inn); } for (const s of Object.values(this.list)) { this.guards[s.id]?.update(dt); if (s.till) { const n = Math.abs(H.x - s.till.t.x) < 14 && H.z > 108 && H.z < 142; s.till.update(dt, n); s.till.late(dt); s.till.carry(); } } this.here = here; const by = s => { const [a, b, c, e] = s.room; return Math.hypot(Math.max(a - H.x, 0, H.x - b), Math.max(c - H.z, 0, H.z - e)); }; this.shelves.update(dt, H, r => H.y < 3.2 && (!this.here || r.r.shop === this.here.id) && by(this.list[r.r.shop]) < 14 && (r.r.shop !== 'gas' || g.range.lot.street.basin.look));
    for (const st of this.tills) if (by(st) < 10) { if ((st.t = (st.t ?? 0) + dt) > .15) { st.t = 0; this.sum(st); }  st.since = (st.since ?? 0) + dt; if (st.on.length && st.since > 1.1 && st.said !== st.key) { st.said = st.key; st.keeper?.tell(`That’s ${money(st.total)}.`); } if (g.time > (st.done ?? 0) && st.was) st.pay.dirty = true; st.was = g.time < (st.done ?? 0) || g.time < (st.short ?? 0); st.pay.update(); }
    if ((this.x = (this.x ?? 0) + dt) > .2) { this.x = 0; for (const s of Object.values(this.list)) this.exits(s); }
    const d = this.list.diner; if (Math.hypot(H.x, H.z - 119) < 12) for (const c of d.cards) c.update(); this.serve(d, dt); this.carry();
  }
  /** whatever leaves the shop unpaid */
  exits(s) { let lost = 0; const H = this.game.body.head; for (const it of this.game.items) if (it.kind === 'good' && it.of === s.id && !this.inside(s, it.root.position)) { it.of = null; it.stolen = true; lost += it.price; } if (!this.inside(s, H) && this.bag.hot(s.id).length) { for (const q of this.bag.hot(s.id)) { lost += q.n * GOODS[q.id].price; const T = this.game.law?.goods; if (T) T[q.id] = (T[q.id] ?? 0) + q.n; } this.bag.settle(s.id); } if (!lost) return; s.owed = Math.round((s.owed + lost) * 100) / 100; this.stale(s); const k = s.keeper; if (k?.up && k.p.dist < 16) { k.say('thief'); this.game.law?.report('theft', H, k.p); } }
}
const V3 = new THREE.Vector3();
