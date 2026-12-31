// Cars with an owner: the ones Mercer Motors has for sale, up to three of your own, and the ones other players drive around in.
import * as THREE from 'three';
import { Car } from './car.js';
import { Moto } from './moto.js';
import { Trunk } from './trunk.js';
import { overlap } from './garage.js';
import { MODELS, HANDOVER, BAYS, back } from './stock.js';
import { repaint } from '../shop/workshop.js';

const KEY = 'district.cars', V = new THREE.Vector3(), num = Number.isFinite, HEX = /^#[0-9a-f]{6}$/i, r2 = n => Math.round(n * 100) / 100;
export const MAX = 3;
export class Fleet {
  constructor(game) {
    this.game = game; this.show = []; this.others = new Map(); this.pool = []; this.going = []; this.mine = []; this.last = null; this.queue = Object.keys(MODELS); this.t = 0; let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* nothing kept, or no storage */ }
    const home = game.garage.home; home.trunk = new Trunk(home, Array.isArray(d.home) ? d.home : null, L => { this.homeBox = L; this.save(); }); this.homeBox = Array.isArray(d.home) ? d.home : []; for (const r of (Array.isArray(d.cars) ? d.cars : []).slice(0, MAX)) if (MODELS[r?.m] && HEX.test(r.c)) this.own(r); this.last = this.mine[d.last] ?? this.mine[0] ?? null; Object.defineProperty(game.garage, 'own', { get: () => this.last ?? home });
  }
  make(m, color, at) { const D = MODELS[m], K = D.moto ? Moto : Car, c = new K(this.game, this.game.range.lot, { paint: color, name: D.name, at }, D.spec); c.model = m; c.color = color; c.home(); return c; }
  /** in the world, or put away */
  put(c, on) { const L = this.game.garage.list, i = L.indexOf(c); if (on && i < 0) L.push(c); if (!on && i >= 0) L.splice(i, 1); if (!on) { c.root.visible = c.blob.visible = false; } }
  // ---------- yours
  free(p, c, m = .15) { const h = c.half; return !this.game.garage.list.some(o => o !== c && overlap({ x: p[0], z: p[1], yaw: p[2] }, o.move, [h[0] + m, h[1] + m], o.half)); }
  own(r) {
    const c = this.make(r.m, r.c, { x: 0, z: -60, yaw: 0 }); c.mine = { locked: r.lock !== false, share: !!r.share }; c.unlock = () => { if (c.mine.locked) this.lock(c, false); }; if (!MODELS[r.m].moto) c.trunk = new Trunk(c, Array.isArray(r.box) ? r.box : null, L => { c.kept = L; this.save(); }); c.kept = Array.isArray(r.box) ? r.box : []; this.mine.push(c);
    const p = Array.isArray(r.p) && r.p.length === 3 && r.p.every(num) && r.p[1] > 6 && r.p[1] < 276 && Math.abs(r.p[0]) < 112 ? r.p : null; this.place(c, p && this.free(p, c, 0) ? p : this.bay(c)); this.put(c, true); return c;
  }
  bay(c) { return BAYS.find(b => this.free(b, c)) ?? BAYS[0]; }
  place(c, [x, z, yaw]) { c.parking = { x, z, yaw }; c.move.put(x, z, yaw); c.settle = 1; c.rest_ = 0; c.place(0); c.place(0); }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ home: this.homeBox, last: this.mine.indexOf(this.last), cars: this.mine.map(c => ({ m: c.model, c: c.color, p: [r2(c.parking.x), r2(c.parking.z), r2(c.parking.yaw)], lock: c.mine.locked, share: c.mine.share, box: c.kept })) })); } catch { /* a private window */ } this.tell(); }
  /** a price on the lot, a colour, and it is yours */
  buy(m, color) {
    const g = this.game, D = MODELS[m]; if (this.mine.length >= MAX) return 'full'; if (g.rank?.lock(m)) return 'rank'; if (!g.wallet.can(D.price)) return 'poor'; const spot = HANDOVER.find(p => this.free(p, { half: D.spec.half })) ?? null; g.wallet.pay(D.price, 'Mercer Motors'); const c = this.own({ m, c: color, lock: false, p: spot }); this.last = c; this.save(); return c;
  }
  sellable(c) { if (c.yours || c.net) return 'Somebody is in it'; if (c.kept.length) return 'Empty the trunk'; if (Math.hypot(c.move.x - 36, c.move.z - 232) > 36) return 'Bring it here'; return ''; }
  sell(c) { if (this.sellable(c)) return 0; const n = back(c.model); this.drop(c); this.game.wallet.deposit(n, 'Mercer Motors'); this.save(); return n; }
  drop(c) { this.put(c, false); c.trunk?.clear(); c.root.position.set(0, -40, -60); c.move.put(0, -60, 0); c.place(0); c.mine = null; this.mine.splice(this.mine.indexOf(c), 1); if (this.last === c) this.last = this.mine[0] ?? null; }
  /** for a new start: nothing is yours any more */
  reset() { for (const c of [...this.mine]) this.drop(c); this.game.garage.home.trunk.clear(); this.homeBox = []; this.save(); }
  painted(c, color) { c.color = color; this.save(); }
  // ---------- the key
  lock(c, on, loud = true) { if (!c.mine || c.mine.locked === on) return; c.mine.locked = on; if (on && c.trunk?.open) c.trunk.swing(false); if (loud) { this.game.sound.play(on ? 'car-lock' : 'car-unlock', V.setFromMatrixPosition(c.root.matrixWorld).setY(.9), .8, 1, 2.4); c.flash = on ? .5 : 1; } this.save(); }
  /** lights and horn, so you find it */
  honk(c) { c.flash = 3; c.beeps = 3; c.beepT = 0; }
  // ---------- why you can't get in
  why(c) { if (c.sale) return `$${MODELS[c.sale].price.toLocaleString('en-US')}. Ask inside`; if (c.of && !c.share) return `${c.of}’s car. Locked`; return ''; }
  // ---------- other players
  get me() { return this.game.online?.line.me; }
  number(c) { if (c === this.last && c.mine) return 1000 + (this.me ?? 0); for (const [id, o] of this.others) if (o === c) return 1000 + id; return -1; }
  byId(i) { i -= 1000; return i === this.me ? this.last : this.others.get(i); }
  mineNow() { const c = this.last; return c ? ['o', [c.model, c.color, r2(c.move.x), r2(c.move.z), r2(c.move.yaw), c.mine.share ? 1 : 0]] : ['o', 0]; }
  tell(to) { const o = this.game.online; if (o?.on && o.players.size) o.send(this.mineNow(), to); }
  got(p, x) {
    let c = this.others.get(p.id); if (!Array.isArray(x)) { if (c) this.gone(p.id); return; } const [m, color, X, Z, yaw, share] = x; if (!Object.hasOwn(MODELS, m) || !HEX.test(color) || ![X, Z, yaw].every(num) || Math.abs(X) > 140 || Z < -10 || Z > 300) return; if (c && c.model !== m) { this.gone(p.id); c = null; }
    if (!c) { const i = this.pool.findIndex(q => q.model === m); c = i >= 0 ? this.pool.splice(i, 1)[0] : this.make(m, color, { x: X, z: Z, yaw }); this.others.set(p.id, c); this.put(c, true); c.move.put(X, Z, yaw); c.settle = 1; c.place(0); } if (c.color !== color) { repaint(c, color); c.color = color; } c.of = p.name; c.share = !!share; if (!c.net && !c.yours && Math.hypot(c.move.x - X, c.move.z - Z) > .3) { c.move.put(X, Z, yaw); c.settle = 1; c.rest_ = 0; c.place(0); }
  }
  gone(id) { const c = this.others.get(id); if (!c) return; if (c.seated) c.seat.leave(-1); if (c.net) c.net.unseat?.(); c.net = null; this.others.delete(id); c.share = false; this.going.push(c); }
  // ---------- a frame
  update(dt) {
    const g = this.game, H = g.body.head, near = H.z > 168 && H.x > -40; this.t -= dt; if (near && this.queue.length && this.t <= 0) { this.t = .12; const m = this.queue.shift(), D = MODELS[m], [x, z, yaw] = D.at, c = this.make(m, D.paint, { x, z, yaw }); c.sale = m; this.show.push(c); this.on = null; } if (near !== this.on) { this.on = near; for (const c of this.show) { if (near) c.home(); this.put(c, near); if (near) c.root.visible = c.blob.visible = true; } }
    /* you get out first, then it is gone */ for (const c of [...this.going]) if (!c.yours && !c.seated) { this.going.splice(this.going.indexOf(c), 1); this.put(c, false); this.pool.push(c); }
    for (const c of this.mine) {
      if (c.steers) { if (this.last !== c) { this.last = c; this.save(); } c.was = true; c.gap = 0; } else if (c.net) c.was = true; else if (c.was && c.speed < .1) { c.was = false; const m = c.move; c.parking = { x: m.x, z: m.z, yaw: m.yaw }; this.save(); }
      /* walk away and it locks itself */ if (!c.mine.locked && !c.yours && !c.net && !c.was && !c.crew.some(Boolean) && !(c.trunk?.lid.held_)) { const d = Math.hypot(H.x - c.move.x, H.z - c.move.z); if (d < 5) c.gap = 1; if (d > 11 && c.gap) { c.gap = 0; this.lock(c, true); } }
    }
    for (const c of [g.garage.home, ...this.mine]) { if (c.trunk) { const d = Math.hypot(H.x - c.move.x, H.z - c.move.z); c.trunk.update(dt, d < 6); if (c.trunk.open && d > 14) c.trunk.swing(false); } if (c.flash > 0) { c.flash -= dt; c.lamp.value = c.flash % .5 > .25 ? 1.9 : 0; if (c.beeps && (c.beepT -= dt) <= 0) { c.beeps--; c.beepT = .5; g.sound.play('car-horn', V.setFromMatrixPosition(c.root.matrixWorld).setY(.8), .8, 1, 5); } if (c.flash <= 0) c.lamp.value = 0; } }
  }
  /** something let go of over an open trunk */
  keep(it) { for (const c of [this.game.garage.home, ...this.mine]) if (c.trunk?.keep(it)) return true; return false; }
}
