// From one player to another: a thing from hand to hand, what lies on the ground, money over the phone, a trade both have to agree to, and a handshake.
// A thing is in one place only. It leaves you, waits in `out` until the other headset says it has it, and comes back to you if that never happens.
import * as THREE from 'three';
import { GOODS } from '../shop/goods.js';
import { Good } from '../shop/good.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), [V, W, D, A, C] = [v(), v(), v(), v(), v()], Q = new THREE.Quaternion(), S = v(), M = new THREE.Matrix4(), SIDES = ['left', 'right'], num = x => typeof x === 'number' && isFinite(x), all = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(num), r3 = x => Math.round(x * 1000) / 1000, cents = n => Math.round(n * 100) / 100, dollars = n => '$' + n.toLocaleString('en-US');
export const TOP = 100000, LOT = 6;
/** what a remembered thing is called */
const called = r => r.k === 'cash' ? 'the money' : r.k === 'good' ? GOODS[r.id]?.name ?? 'it' : 'it';

export class Give {
  constructor(online) { this.online = online; this.game = online.game; this.n = Math.random() * 1e6 | 0; this.out = new Map(); this.done = new Map(); this.ask_ = {}; this.asks = {}; this.lain = new Map(); this.ghosts = new Map(); this.trade = null; this.meets = {}; this.scan = 0; }
  send(id, ...m) { this.online.send(['g', ...m], id); }
  who(id) { return this.online.players.get(id); }
  // ---------- sending, so that nothing is ever there twice or nowhere
  /** what: 'item', 'pay' or 'swap'. back: how you get it back */
  away(id, what, load, back, more) { const n = ++this.n; this.out.set(n, { id, back, t: 0 }); this.send(id, what, n, load, more); return n; }
  /** a parcel from id: take() says whether it can be taken. Asked twice, it is answered the same and not taken twice */
  parcel(id, n, take) { const key = id + ':' + n, was = this.done.get(key), ok = was ?? !!take(); if (was === undefined) { this.done.set(key, ok); if (this.done.size > 200) this.done.delete(this.done.keys().next().value); } this.send(id, ok ? 'got' : 'back', n); }
  settle(n, id, ok) { const o = this.out.get(n); if (!o || o.id !== id) return; this.out.delete(n); if (!ok) o.back(); }
  /** they are gone: what was still on its way comes back, and what they left lying goes with them */
  gone(id) { for (const [n, o] of [...this.out]) if (o.id === id) { this.out.delete(n); o.back(); } for (const [k, g] of [...this.ghosts]) if (g.by === id) this.lift(k); if (this.trade?.id === id) this.close('They left'); for (const s of SIDES) { if (this.ask_[s]?.id === id) this.ask_[s] = null; if (this.asks[s]?.id === id) this.asks[s] = null; if (this.meets[s]?.id === id) this.part(s); } }
  // ---------- what comes in
  got(p, m) {
    const [, k, a, b, c] = m, id = p.id; if (k === 'got' || k === 'back') return this.settle(a, id, k === 'got');
    if (k === 'want') this.wanted(p, a); else if (k === 'wantno') { if (this.wants?.delete(id) && !a) this.note(`${p.name}: not right now`); } else if (k === 'met') this.felt(p, a, b); else if (k === 'ask') this.asked(p, a, b); else if (k === 'off') { for (const s of SIDES) if (this.asks[s]?.id === id && this.asks[s].n === a) this.asks[s] = null; } else if (k === 'no') { for (const s of SIDES) if (this.ask_[s]?.n === a) { this.ask_[s] = null; if (b) this.note(String(b) === 'hot' ? 'That has not been paid for' : 'They need that themselves'); } }
    else if (k === 'item') this.parcel(id, a, () => this.receive(p, b, c)); else if (k === 'pay') this.parcel(id, a, () => { if (!num(b) || b <= 0 || b > TOP) return false; const n = cents(b), g = this.game; g.wallet.deposit(n, `From ${p.name}`); g.sound.play('phone-in', g.body.head, .5, 1.1, 1.3); g.hud.note(`${p.name} sent you ${dollars(n)}`); return true; });
    else if (k === 'lay') this.laid(p, a, b, c); else if (k === 'up') { const g = this.ghosts.get(id + ':' + a); if (g) this.lift(id + ':' + a); } else if (k[0] === 't') this.talk(p, k, a, b, c); else if (k === 'swap') this.parcel(id, a, () => this.swapped(p, b));
  }
  note(s) { this.game.hud.note(s); }
  // ---------- from hand to hand: one pulls, the other lets go
  /** what a hand holds, in words the other headset understands. A string says why it stays */
  load(it) { if (!it || it.car || it.gone) return 'own'; if (it.of) return 'hot'; const r = this.game.locker?.record(it); return r && this.game.locker ? r : 'own'; }
  palm(m, out) { return out.set(0, 0, -.07).applyQuaternion(Q.setFromRotationMatrix(m)).add(V.setFromMatrixPosition(m)); }
  /** another player's hand, in the world */
  hand(p, i, out) { const w = p.who; if (!w || p.hid || !w.shown || w.state !== 'up' || !w.now.hand[i].on) return null; return out.set(0, 0, -.07).applyQuaternion(w.now.hand[i].q).add(w.fig.wp[9 + i - 1]); }
  /** your empty hand closes: is there something of theirs under it? */
  reach(h) {
    const o = this.online; if (!o.on || h.held || this.ask_[h.side]) return false; let best = null, d = .17; for (const p of o.players.values()) for (const i of [0, 1]) { const t = p.who?.things[i]; if (!t || t.none || !this.hand(p, i, W)) continue; const e = Math.min(W.distanceTo(h.palm), V.setFromMatrixPosition(t.m.root.matrixWorld).distanceTo(h.palm)); if (e < d) { d = e; best = { id: p.id, i }; } }
    for (const [key, g] of this.ghosts) { const e = g.at.distanceTo(h.palm); if (e < Math.min(d, .2) && !this.who(g.by)?.hid) { d = e; best = { id: g.by, key: g.key, ghost: key }; } } if (!best) return false; const n = ++this.n; this.ask_[h.side] = { ...best, n, t: 0 }; this.send(best.id, 'ask', n, best.key !== undefined ? { key: best.key } : { i: best.i }); h.input.buzz(.3, 18); this.game.sound.play('grab', h.palm, .3); return true;
  }
  asked(p, n, w) {
    if (!num(n) || !w) return; if (w.key !== undefined) { for (const [it, l] of this.lain) if (l.key === w.key) { const r = this.load(it); if (typeof r === 'string' || it.held || it.gone) break; this.lain.delete(it); this.online.send(['g', 'up', l.key]); return this.pass(it, r, p, n, true); } return this.send(p.id, 'no', n); }
    const s = SIDES[w.i], it = this.game.hands[s]?.held, r = this.load(it); if (typeof r === 'string') return this.send(p.id, 'no', n, it ? r : 0); this.asks[s] = { id: p.id, n, t: 0 }; this.game.hands[s].input.buzz(.55, 45); this.note(`${p.name} wants ${called(r)}. Let go to hand it over`);
  }
  /** you opened your hand. True if somebody was waiting for what was in it */
  letGo(it, side) { const a = this.asks[side]; if (!a) return false; this.asks[side] = null; const p = this.who(a.id), r = this.load(it); if (!p?.who || typeof r === 'string' || p.who.now.h.distanceTo(this.game.body.head) > 2.6) return false; this.pass(it, r, p, a.n); return true; }
  pass(it, r, p, n, far) { const g = this.game, at = it.root.position.clone(), name = p.name; if (!far && r.k === 'cash') g.sound.play('bills', at, .6, 1.05, 1.1); it.remove(); this.away(p.id, 'item', r, () => { const q = g.locker.build(r); if (!q) return; const e = g.headM.elements, b = far ? at : g.body.head.clone().add(V.set(-e[8], 0, -e[10]).normalize().multiplyScalar(.45)).setY(g.body.head.y - .4); q.root.position.copy(b); q.root.updateMatrixWorld(true); q.mine = true; g.physics.put(q.body); if (!far) this.note(`${name} did not take it`); }, n); }
  /** it is yours now, in the hand that reached for it */
  receive(p, r, n) {
    const g = this.game, s = SIDES.find(s => this.ask_[s]?.n === n && this.ask_[s].id === p.id); if (!s || !r || typeof r !== 'object') return false; const a = this.ask_[s], h = g.hands[s]; this.ask_[s] = null; if (h.held || !h.input.on) return false; const it = g.locker.build(r); if (!it?.handles.main) { it?.remove(); return false; } it.root.position.copy(h.palm); it.root.updateMatrixWorld(true); h.take(it.handles.main); it.mine = true; h.input.buzz(.5, 35); if (r.k === 'cash') g.sound.play('bills', h.palm, .7, 1, 1.1); if (r.k === 'cash') this.note(`${dollars(it.worth)} from ${p.name}`); return true;
  }
  // ---------- on the ground: everybody sees what you dropped, and can pick it up
  lie(dt) {
    if ((this.scan -= dt) > 0) return; this.scan = .2; const g = this.game; for (const [it, l] of this.lain) if (it.gone || it.held || it.parked || it.into || it.root.position.distanceTo(l.p) > .06) { this.lain.delete(it); this.online.send(['g', 'up', l.key]); } if (this.lain.size >= 16) return;
    for (const it of g.items) { if (!it.mine || it.held || it.parked || it.gone || it.into || this.lain.has(it)) continue; const p = it.root.position; if ((it.was_ ??= v().setScalar(1e3)).distanceTo(p) > .01) { it.was_.copy(p); continue; } const r = this.load(it); if (typeof r === 'string') { it.mine = false; continue; } const l = { key: ++this.n, p: p.clone(), it }; this.lain.set(it, l); this.online.send(this.word(l)); if (this.lain.size >= 16) return; }
  }
  word(l) { const it = l.it, on = {}; for (const k in it.on ?? {}) if (it.on[k]) on[k] = it.on[k].kind; return ['g', 'lay', l.key, [it.id ?? '', on], [...it.root.position.toArray(), ...it.root.quaternion.toArray()].map(r3)]; }
  hello(id) { for (const l of this.lain.values()) this.online.send(this.word(l), id); }
  laid(p, key, what, at) {
    if (!num(key) || !Array.isArray(what) || typeof what[0] !== 'string' || !all(at, 7)) return; const id = p.id + ':' + key; if (this.ghosts.has(id) || [...this.ghosts.values()].filter(g => g.by === p.id).length >= 16) return; const m = p.who.make(what[0], what[1] && typeof what[1] === 'object' ? what[1] : null); if (!m) return; const o = m.m.root; o.position.fromArray(at); o.quaternion.fromArray(at, 3).normalize(); o.updateMatrix(); o.updateMatrixWorld(true); this.ghosts.set(id, { by: p.id, key, o, at: o.position.clone() });
    for (const t of this.online.toss) if (t.by === p.id && t.o.position.distanceTo(o.position) < 2.5) t.t = 99;
  }
  lift(k) { this.ghosts.get(k)?.o.removeFromParent(); this.ghosts.delete(k); }
  // ---------- money over the phone
  /** ask p for money. One question at a time */
  want(p, n) { const W = this.wants ??= new Map(), t = performance.now(); if (t - (W.get(p.id) ?? -1e9) < 60000) return false; W.set(p.id, t); this.send(p.id, 'want', cents(n)); return true; }
  wanted(p, n) {
    if (!num(n) || n <= 0 || n > 10000) return; const W = this.wanting ??= new Map(), t = performance.now(), id = p.id; n = cents(n); if (t - (W.get(id) ?? -1e9) < 15000) return; W.set(id, t); const here = () => this.who(id) === p, g = this.game;
    g.phone.message(p.name, `Can you send me ${dollars(n)}?`, { net: 1, open: here, acts: [[`Send ${dollars(n)}`, () => { if (!here()) return `${p.name} is not here any more`; if (!g.wallet.pay(n, `To ${p.name}`, true)) return 'You don’t have that much'; this.pay(p, n); this.send(id, 'wantno', 1); return `Sent ${dollars(n)}`; }], ['Not now', () => { if (here()) this.send(id, 'wantno', 0); return 'You said no'; }]] });
  }
  pay(p, n) { this.away(p.id, 'pay', n, () => { this.game.wallet.deposit(n, `Back from ${p.name}`); this.note(`${dollars(n)} came back: ${p.name} is gone`); }); }
  // ---------- a trade: each puts something in, both agree to exactly the same, and only then it changes hands
  begin(p) { this.trade = { id: p.id, name: p.name, look: p.who.tone, mine: { c: 0, i: [] }, his: { c: 0, i: [] }, v: 0, hv: 0, ok: false, hok: false, live: false, t: 0, end: '' }; this.send(p.id, 'tq'); this.draw(); }
  open(p) { this.trade = { id: p.id, name: p.name, look: p.who.tone, mine: { c: 0, i: [] }, his: { c: 0, i: [] }, v: 0, hv: 0, ok: false, hok: false, live: true, t: 0, end: '' }; this.send(p.id, 'ty'); this.draw(); }
  draw() { this.online.redraw(); }
  close(why, quiet) { const t = this.trade; if (!t || t.gave && !t.took && !t.end && this.who(t.id)) return; /* halfway through nobody walks off */ if (!quiet && !t.end) this.send(t.id, 'tn'); if (why && !t.end) { t.end = why; t.live = false; t.ok = false; } else this.trade = null; this.draw(); }
  /** something about your side is different: nobody has agreed to that yet */
  change(f) { const t = this.trade; if (!t?.live || t.gave) return; f(t.mine); t.v++; t.ok = t.hok = false; this.send(t.id, 'ts', t.v, t.mine); this.draw(); }
  agree() { const t = this.trade; if (!t?.live || t.gave) return; if (!t.mine.c && !t.mine.i.length && !t.his.c && !t.his.i.length) return; t.ok = true; this.send(t.id, 'to', t.v, t.hv); this.both(); this.draw(); }
  talk(p, k, a, b) {
    const t = this.trade, g = this.game, mine = t?.id === p.id && !t.end ? t : null; if (k === 'tq') { if (t && !t.end || g.health.down) return this.send(p.id, 'tn', 'busy'); if (g.time < (p.trT ?? 0)) return this.send(p.id, 'tn'); p.trT = g.time + 15; const until = g.time + 45; g.phone?.message(p.name, 'Want to trade? You see what I offer before you say yes.', { open: () => g.time < until && this.who(p.id) === p && (!this.trade || !!this.trade.end), acts: [['Trade', () => { this.open(p); g.phone.go('linkup'); return 'You traded'; }], ['Not now', () => { this.send(p.id, 'tn'); return 'You said no'; }]] }); return; }
    if (!mine) return; if (k === 'ty') { t.live = true; g.sound.play('phone-in', g.body.head, .4, 1.2); } else if (k === 'tn') { if (t.gave) return; t.live = false; t.ok = false; t.end = a === 'busy' ? `${p.name} is busy` : `${p.name} said no`; } else if (k === 'ts' && num(a) && b && num(b.c) && b.c >= 0 && b.c <= TOP && Array.isArray(b.i) && b.i.length <= LOT && b.i.every(i => GOODS[i])) { t.hv = a; t.his = { c: cents(b.c), i: b.i.slice() }; t.ok = t.hok = false; } else if (k === 'to') { t.hok = a === t.hv && b === t.v; this.both(); } this.draw();
  }
  /** both have said yes to the same thing: yours goes over */
  both() {
    const t = this.trade, g = this.game, bag = g.shops.bag; if (!t.ok || !t.hok || t.gave) return; const take = []; let ok = g.wallet.cash + 1e-6 >= t.mine.c; for (const id of t.mine.i) { const s = bag.list.find(s => s.id === id && !s.hot); if (!s) { ok = false; break; } bag.take(s); take.push(id); } if (!ok) { for (const id of take) bag.add(id); return this.close('You do not have all of that any more'); }
    t.gave = true; if (t.mine.c) g.wallet.add(-t.mine.c, true, `Trade with ${t.name}`); const load = { c: t.mine.c, i: take }; this.away(t.id, 'swap', load, () => { this.put(load, `Trade with ${t.name}`); if (this.trade === t) { t.end = 'It did not work. You have your things back'; t.live = false; } this.note('The trade did not work. You have your things back'); this.draw(); }); this.finish();
  }
  swapped(p, r) { const t = this.trade; if (!t || t.id !== p.id || !t.gave || t.took || !r || r.c !== t.his.c || JSON.stringify(r.i) !== JSON.stringify(t.his.i)) return false; t.took = true; this.put(t.his, `Trade with ${t.name}`); this.finish(); return true; }
  /** into your pocket and your bag, or in front of you if the bag is full */
  put(load, why) { const g = this.game, e = g.headM.elements; if (load.c) g.wallet.add(load.c, true, why); let full = 0; for (const id of load.i) if (!g.shops.bag.add(id)) { const it = new Good(g, id); it.root.position.copy(g.body.head).add(V.set(-e[8], 0, -e[10]).normalize().multiplyScalar(.5)); it.root.position.y -= .3 - .08 * full++; it.root.updateMatrixWorld(true); it.mine = true; g.physics.put(it.body); } if (full) this.note('Your bag is full. The rest is in front of you'); }
  finish() { const t = this.trade; if (!t.gave || !t.took) return; const g = this.game; t.live = false; t.end = 'Done'; g.sound.play('job-done', g.body.head, .45); this.draw(); }
  // ---------- hands that meet: a handshake, a fist bump, a high five. Only what you both do yourselves; nobody's body is moved
  part(s) { this.meets[s] = null; const h = this.game.hands[s]; h.clasp = 0; }
  /** it happened. Whoever noticed first tells the other, so both feel it */
  met(p, s, kind, at, k, tell) { const g = this.game, m = this.meets[s], i = g.hands[s].input; if (kind === 'bump') { m.wait = .8; g.sound.play('punch-body', at, .28, 1.35, 1); i.buzz(.7, 40); } else if (kind === 'five') { m.wait = .6; g.sound.play('slap', at, k, 1.08, 1.6); i.buzz(.9, 45); } else { m.shake = 1; m.age = 0; g.sound.play('handful', at, .45, 1.1, 1); i.buzz(.45, 40); } this.last = kind; if (tell) this.send(p.id, 'met', kind, r3(k)); }
  felt(p, kind, k) { const g = this.game; if (!/^(bump|five|shake)$/.test(kind) || !num(k)) return; let best = null, d = .36; for (const s of SIDES) { const h = g.hands[s], m = this.meets[s]; if (!m || h.held || !h.input.on || m.shake || m.wait > 0 || kind === 'shake' && h.input.grip.v < .35) continue; for (const j of [0, 1]) if (this.hand(p, j, W) && W.distanceTo(h.palm) < d) { d = W.distanceTo(h.palm); best = s; } } if (best) this.met(p, best, kind, g.hands[best].palm.clone(), clamp(k, .2, 1)); }
  greet(dt) {
    const g = this.game; for (const s of SIDES) {
      const h = g.hands[s], i = h.input, m = this.meets[s] ??= { shake: 0, wait: 0, fistT: 0, openT: 0, d: 9 }, out = h.meet ??= v(); m.wait -= dt; if (!i.on || h.held || h.body || g.car.seated || this.ask_[s]) { m.shake = 0; m.d = 9; h.clasp = 0; out.multiplyScalar(1 - ease(14, dt)); continue; }
      const fist = i.grip.v > .7, open = i.grip.v < .3 && i.trigger.v < .4; m.fistT = fist ? m.fistT + dt : 0; m.openT = open ? m.openT + dt : 0; A.copy(h.palm); /* your own hand, not the one that is held back by theirs */ let best = null, d = .4, his = null; for (const p of this.online.players.values()) for (const k of [0, 1]) { if (!this.hand(p, k, W) || p.who.things[k]) continue; const e = W.distanceTo(A); if (e < d) { d = e; best = p; his = p.who.now.hand[k]; C.copy(W); } } if (!best) { m.shake = 0; m.d = 9; h.clasp = 0; out.multiplyScalar(1 - ease(14, dt)); continue; }
      const close = m.d < 8 ? (m.d - d) / dt : 0; m.close = Math.max((m.close ?? 0) * Math.exp(-14 * dt), close); m.d = d; m.hisFist = his.fist > .7 ? (m.hisFist ?? 0) + dt : 0; if (his.fist < .35) m.hisOpen = .5; else m.hisOpen = Math.max(0, (m.hisOpen ?? 0) - dt);
      if (m.shake) { m.age = (m.age ?? 0) + dt; if (i.grip.v < .4 || his.fist < .3 && m.age > .5 /* you see their hand a moment late */ || d > .32) { m.shake = 0; h.clasp = 0; m.wait = .4; } else { out.lerp(D.subVectors(C, A).multiplyScalar(.5).clampLength(0, .07), ease(10, dt)); h.clasp = Math.min(1, (h.clasp ?? 0) + dt * 8); g.people.touch.sides[s].ghost = .15; const sp = Math.abs(i.velocity(V).y); if (sp > .35 && (m.tick = (m.tick ?? 0) - dt) < 0) { m.tick = .09; i.buzz(Math.min(.6, sp * .5), 25); } continue; } }
      out.multiplyScalar(1 - ease(14, dt)); if (m.wait > 0) continue; const at = V.addVectors(A, C).multiplyScalar(.5).clone();
      if (d < .21 && m.fistT > .25 && m.hisFist > .25 && m.close > .25) this.met(best, s, 'bump', at, 1, true);
      else if (d < .21 && open && his.fist < .35 && m.close > 1) this.met(best, s, 'five', at, clamp(.3 + m.close * .12, .3, .85), true);
      else if (d < .21 && i.grip.v > .5 && m.fistT < .5 && his.fist > .45 && m.hisOpen > 0 && m.close < 1.5) this.met(best, s, 'shake', at, 1, true);
    }
  }
  // ---------- a frame
  update(dt) {
    for (const s of SIDES) { const a = this.ask_[s], h = this.game.hands[s], b = this.asks[s]; if (a) { a.t += dt; const up = a.key === undefined && (!h.input.grip.down || h.input.pos.distanceTo(this.who(a.id)?.who?.now.h ?? h.input.pos) > 1.6); if (up || a.end || a.t > (a.key === undefined ? 12 : 3)) { if (!a.end) this.send(a.id, 'off', a.n); /* it may be on its way already */ if ((a.end = (a.end ?? 0) + dt + 1e-6) > .5) this.ask_[s] = null; } } if (b && ((b.t += dt) > 13 || !this.game.hands[s].held)) this.asks[s] = null; }
    for (const [n, o] of [...this.out]) if ((o.t += dt) > 20) { this.out.delete(n); o.back(); } const t = this.trade; if (t && !t.live && !t.end && (t.t += dt) > 45) this.close('Nobody answered'); this.lie(dt); this.greet(dt);
  }
  /** the line is closed */
  end() { for (const l of this.lain.keys()) l.mine = true; this.lain.clear(); for (const o of this.out.values()) o.back(); this.out.clear(); for (const k of [...this.ghosts.keys()]) this.lift(k); this.trade = null; this.ask_ = {}; this.asks = {}; for (const s of SIDES) this.part(s); }
}
