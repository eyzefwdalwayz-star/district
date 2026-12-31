// The crews in the hidden places, for everybody who is there at once. Whoever was there first works out what the crew does and says so ten times a second; the others see the same people
// in the same spots, and tell that one what they hit. When that one goes, the next takes over where it stopped. What one of you takes is gone for all of you.
import * as THREE from 'three';
import { ZONE, jolt, strike } from '../people/blow.js';
import { B } from '../people/figure.js';
import { WEAPONS } from '../weapons/defs.js';
import { clamp, ease } from '../core/spring.js';
import { settings } from '../core/settings.js';
import { stock } from '../shop/raid.js';
import { Health } from '../xr/health.js';

const v = () => new THREE.Vector3(), [A, D, K, F] = [v(), v(), v(), v()], Q = new THREE.Quaternion(), r2 = x => Math.round(x * 100) / 100, num = x => typeof x === 'number' && isFinite(x), all = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(num), list = (a, n) => Array.isArray(a) && a.length <= n && a.every(x => Number.isInteger(x) && x >= 0 && x < n), no = () => {};
/** how somebody is, in one number */
const ON = 1, ARMED = 2, LOW = 4, UP = 8, COWER = 16, DOWN = 32, GONE = 64, BEATEN = 128, AIM = 256, FLEE = 512, DEAD = 1024, RIDE = 2048, KINDS = ['fists', 'knife', 'pistol'], BLOWS = ['fist', 'slap', 'blade', 'bat', 'bar', 'gun', 'brick', 'bottle', 'butt'];
const ASK = .9, LOST = 2500;

export class Turf {
  constructor(online) { this.o = online; this.game = online.game; this.deep = null; this.after = []; this.told = []; this.t = 0; }
  get dens() { return this.game.raid?.dens ?? []; }
  at(id) { const p = this.o.players.get(id); return p?.who?.shown && !p.who.first ? p.who : null; }
  say(d, ...m) { if (this.o.on && this.o.players.size) this.o.send(['d', this.dens.indexOf(d), ...m]); }
  tell(id, d, ...m) { this.o.send(['d', this.dens.indexOf(d), ...m], id); }
  // ---------- who runs the place
  /** you came near one of them */
  enter(d) { d.boss = 0; d.who = new Map(); d.heard = 0; d.ask = this.o.on && this.o.players.size ? ASK : 0; d.call = 0; this.call(d); }
  leave(d) { if (!d.who) return; for (const p of d.men) if (p?.far) this.free(p); this.say(d, 'bye'); d.boss = 0; d.who = null; d.ask = 0; }
  call(d) { d.call = 1.5; this.say(d, 'in', d.ask > 0 ? 1 : 0, d.boss, settings.foes === 'off' ? 1 : 0); }
  /** the one who ran it is gone: the lowest number of those who are there goes on with it */
  lost(d) { const id = d.boss; d.boss = 0; d.who.delete(id); const first = [...d.who.keys()].every(k => k > this.o.line.me); d.ask = first ? 0 : ASK; if (first) this.lead(d); this.call(d); }
  lead(d) { d.ask = 0; for (const p of d.men) if (p?.far) this.free(p); d.want = d.G.posts.map((_, i) => !!d.want[i] && !d.men[i]?.duty); d.t = 0; d.next = .3; d.hot = 0; }
  gone(id) { for (const d of this.dens) if (d.who) { if (d.boss === id) this.lost(d); else d.who.delete(id); } }
  // ---------- being somebody else for a moment: what a crew does looks at "you"; for another player that is them
  as(p, fn) {
    const o = p.prey; if (!o || this.deep || p.grips.length || !o.shown) return fn(); const g = this.game, H = g.body.head, h = g.health, hands = g.hands; K.copy(H); H.copy(o.now.h); const S = o.shade ??= this.shade(o); S.who = p; S.health.down = o.now.flags & 1; S.health.speed = o.speed ?? 0; S.put(); g.health = S.health; g.hands = S.hands; this.deep = o;
    try { return fn(); } finally { H.copy(K); g.health = h; g.hands = hands; this.deep = null; for (const f of this.after.splice(0)) f(); }
  }
  shade(o) {
    const hand = i => ({ input: { on: false, pos: v(), buzz: no }, palm: v(), held: null, drop: no, i }), hands = { left: hand(0), right: hand(1) }, S = { who: null, hands, put: () => { for (const h of Object.values(hands)) { const q = o.now.hand[h.i]; h.input.on = q.on; h.palm.copy(q.p).add(o.now.h); h.input.pos.copy(h.palm); } }, health: { down: 0, speed: 0, hp: 100, cast: () => null, near: () => 9, touch: (p, r) => Health.prototype.touch.call({ game: this.game }, p, r), hurt: (n, from, kind) => { const p = S.who; if (p?.den) this.after.push(() => this.tell(o.id, p.den, 'b', p.berth, Math.round(n), kind === 'cut' ? 1 : 0)); } } }; return S;
  }
  /** a bullet of theirs. true: it is looked at a moment later, when you are yourself again */
  shot(from, dir, power, who, skip) { if (who?.squad && !who.far && this.o.on) this.o.watch.shot(who, [from.toArray().map(r2), dir.toArray().map(x => Math.round(x * 1e3) / 1e3)]); if (who?.den?.who && !who.far) { const m = [who.berth, from.toArray().map(r2), dir.toArray().map(x => Math.round(x * 1e3) / 1e3)]; for (const id of who.den.who.keys()) this.tell(id, who.den, 'f', ...m); } if (!this.deep) return false; const a = from.clone(), b = dir.clone(); this.after.push(() => this.game.incoming(a, b, power, who, skip)); return true; }
  /** everybody they could turn to: null is you */
  prey(d) {
    const g = this.game, L = [], [a, b, c, e] = d.G.zone[0]; if (!g.health.down) L.push(null); if (d.who) for (const [id, peace] of d.who) { const o = this.at(id); if (o && !peace && !(o.now.flags & 1) && Math.hypot(Math.max(a - o.now.h.x, 0, o.now.h.x - b), Math.max(c - o.now.h.z, 0, o.now.h.z - e)) < d.G.near + 25) L.push(o); } return L;
  }
  head(o) { return o ? o.now.h : this.game.body.head; }
  /** each of them picks somebody and stays with them for a while */
  choose(d, men, L) {
    const now = this.game.time; for (const p of men) { if (p.prey && !L.includes(p.prey)) { p.prey = null; p.preyT = 0; } if (L.length < 2 && !L[0]) { p.prey = null; continue; } if (now < (p.preyT ?? 0)) continue; p.preyT = now + 1.2 + Math.random(); let best = 1e9, who = null; for (const o of L) { const H = this.head(o), l = p.pos.distanceTo(A.copy(H).setY(0)) - (o === p.prey ? 2 : 0) - (p.by === o && now - (p.byT ?? -9) < 6 ? 6 : 0) + (this.game.people.witness.sees(p, H, 6) ? 0 : 7); if (l < best) { best = l; who = o; } } p.prey = who; }
  }
  /** what the others point at people */
  guns(L, n) { if (!this.dens.some(d => d.who?.size && !d.boss)) return n; for (const p of this.o.players.values()) { const o = p.who; if (!o?.shown || o.state !== 'up') continue; for (const t of o.things) { if (!t?.m?.at?.muzzle || !WEAPONS[t.id]) continue; const g = L[n] ??= { from: v(), dir: v() }; n++; g.who = o; g.from.copy(t.m.at.muzzle).applyMatrix4(t.m.root.matrix); t.m.root.matrix.decompose(A, Q, D); g.dir.set(0, 0, -1).applyQuaternion(Q); } } return n; }
  // ---------- what comes in
  got(p, m) {
    const d = this.dens[m[1]], k = m[2], id = p.id; if (!d) return;
    if (k === 't') return this.took(d, p, m[3], m[4]); if (!d.on || !d.who) return;
    if (k === 'in') { const known = d.who.has(id); d.who.set(id, m[5] ? 1 : 0); if (!d.boss && !(d.ask > 0) && (!known || m[4] !== this.o.line.me) && (m[3] || this.o.line.me < id)) this.whole(d, id); }
    else if (k === 'bye') { if (d.boss === id) this.lost(d); else d.who.delete(id); }
    else if (k === 'w') this.adopt(d, id, m);
    else if (k === 'h') { if (!d.boss && Array.isArray(m[3])) for (const x of m[3].slice(0, 24)) this.hurt(d, p, x); }
    else if (k === 'c') this.house(d, m);
    else if (id !== d.boss) return;
    else if (k === 'y') { const q = d.men[m[3]], s = d.G.says[m[4]]?.[m[5]]; if (q?.shown && typeof s === 'string') this.game.talk.say(q, s); }
    else if (k === 'f') this.flash(d.men[m[3]], m[4], m[5]);
    else if (k === 'b') { const q = d.men[m[3]], g = this.game; if (!q?.shown || !num(m[4]) || g.health.down || q.fig.wp[2].distanceTo(g.body.head) > 3) return; g.health.hurt(clamp(m[4], 0, 32), q.fig.wp[2], m[5] ? 'cut' : 'punch'); g.sound.play(m[5] ? 'stab' : 'punch-body', A.copy(g.body.head).setY(g.body.head.y - .2).clone(), .9, 1, 1); }
  }
  /** one of them fires, as somebody else saw it */
  flash(q, at, to) { if (!q?.shown || !all(at, 3) || !all(to, 3)) return; const from = v().fromArray(at), dir = v().fromArray(to).normalize(), g = this.game, i = q.foe.item; if (from.distanceTo(q.fig.wp[2]) > 3) return; g.incoming(from, dir, .55, q, i?.what); g.sound.shot(WEAPONS.pistol.sound, from, false, false); g.fx.flash(from, dir, i?.root.quaternion ?? Q.identity(), WEAPONS.pistol.blast, false, false); q.sp.tx.v += .7; q.sp.aR.v += 1.6; q.sp.eR.v += 1.2; q.foe.kick = 1; }
  /** everything about the place, for somebody who comes in */
  whole(d, id) { const G = d.got; this.tell(id, d, 'w', G.turn, G.took, G.out); if (d.id === 'cold') this.tell(id, d, 'c', ...this.locks()); }
  adopt(d, id, [, , , turn, took, out]) {
    if (!Number.isInteger(turn) || Math.abs(turn - this.game.raid.turn(d)) > 2 || !list(took, d.G.loot.length) || !list(out, d.G.posts.length)) return; if (d.boss ? id > d.boss : !(d.ask > 0) && id > this.o.line.me) return; const R = this.game.raid, same = turn === d.got.turn && took.length === d.got.took.length && took.every(i => d.got.took.includes(i)); d.boss = id; d.ask = 0; d.heard = performance.now(); d.last = 0; d.want = d.G.posts.map(() => false); for (const p of d.men) if (p?.duty) this.bind(p);
    d.got.out = out.slice(); if (same && d.items.length) return; for (const o of d.items) if (o.it && !o.gone && !o.it.held && !o.it.parked && !o.it.gone) o.it.remove(); d.got.turn = turn; d.got.took = took.slice(); d.stock = stock(d.id, turn); d.items = d.stock.list.flatMap((q, i) => q && !took.includes(i) ? [{ i, q }] : []); R.save();
  }
  /** somebody else took it */
  took(d, p, turn, i) {
    const R = this.game.raid; if (!d.on) R.today(d); if (turn !== d.got.turn || !Number.isInteger(i) || i < 0 || i >= d.G.loot.length) return; const o = d.items.find(q => q.i === i); /* both at the same moment: the lower number has it */ if (o?.gone && performance.now() - (o.when ?? -1e9) < 1200 && p.id < this.o.line.me && o.it && !o.it.gone) o.it.remove(); if (!d.got.took.includes(i)) { d.got.took.push(i); R.save(); }
    if (!o || o.gone) return; o.gone = true; if (o.it && !o.it.gone) o.it.remove(); if (d.on && !d.boss && d.s < 3) { const w = this.at(p.id); if (w) for (const q of R.men(d)) if (!q.nerve.scared && this.game.people.witness.sees(q, w.now.h, 1.5)) { q.prey = w; q.preyT = this.game.time + 3; R.alarm(d, q, 'loot'); break; } }
  }
  /** you took it */
  take(d, o) { o.when = performance.now(); this.say(d, 't', d.got.turn, o.i); }
  // ---------- hitting them
  /** one of yours met one of them: seen at once, worked out by whoever runs the place */
  hurt(d, p, x) { const q = d.men[x?.[0]]; if (this.hit(q, p, x) && d.s < 3 && q.hp > 0) this.game.raid.alarm(d, null, 'fight'); }
  hit(q, p, x) {
    if (!Array.isArray(x)) return false; const [, kind, bone, k, dir, at] = x, o = this.at(p.id); if (!q?.duty || q.far || !o || !num(k) || !all(dir, 3) || !Number.isInteger(bone) || !ZONE[bone]) return false; const l = q.fig.wp[2].distanceTo(o.now.h), w = v().fromArray(dir).normalize(), n = clamp(k, 0, 1.6), rest = q.look.rest[bone].clone(); if (all(at, 3) && A.fromArray(at).distanceTo(rest) < .6) rest.copy(A); if (l > (kind === 'shot' ? 140 : 5)) return false; const h = { bone, point: q.fig.wp[bone].clone().addScaledVector(w, -.09), normal: w.clone().negate(), rest }; if (kind === 'cut') h.blade = { k: n };
    q.by = q.prey = o; q.byT = this.game.time; q.preyT = this.game.time + 2.5; if (kind === 'shot' || kind === 'cut') this.as(q, () => q.hit(h, w, n, o.now.h.clone())); else if (BLOWS.includes(kind)) this.as(q, () => strike(q, h, w, n, kind, o.now.h.clone())); return true;
  }
  /** shots in there wake everybody up */
  bang(p, from, quiet) { if (quiet) return; for (const d of this.dens) if (d.on && !d.boss && d.who?.has(p.id) && d.s < 3) { const [a, b, c, e] = d.G.zone[0]; if (from.x > a - 6 && from.x < b + 6 && from.z > c - 6 && from.z < e + 6 && this.game.raid.men(d).length) this.game.raid.alarm(d, null, 'gun'); } }
  // ---------- the ones somebody else runs
  bind(p) {
    if (p.far) return; const T = this, f = p.foe; f.stop(0); p.nerve.reset(); p.prey = null; p.net = true; p.called = true; p.far = { x: p.pos.x, z: p.pos.z, yaw: p.yaw, vx: 0, vz: 0, f: 0, kind: 0, aim: v(), at: 0, first: true }; f.rose = f.provoke = no; if (p.grips.length) for (const g of [...p.grips]) p.people.touch.release(g.o);
    const send = (kind, h, k, dir) => { const x = [p.den ? p.berth : p.guest, kind, h.bone, r2(k), [r2(dir.x), r2(dir.y), r2(dir.z)], h.rest ? [r2(h.rest.x), r2(h.rest.y), r2(h.rest.z)] : 0]; if (p.den) T.told.push([p.den, x]); else { T.o.watch.told.push(x); p.mine_ = T.game.time; T.game.law.know('officer', T.game.body.head, true); } };
    p.hit = (h, dir, power, from) => { if (p.state === 'gone') return; const z = ZONE[h.bone], fx = p.people.fx; fx.wound(p, h, dir, power, z); fx.hit(p, h, dir, power, z); if (!h.blade) p.people.voice.thud(h.point, power, z); if (p.state === 'up') jolt(p, h, dir, power * .5); else if (p.state === 'down') p.rag.push(h.bone, h.point, dir, power * 9); void from; if (h.blade || T.game.byMe) send(h.blade ? 'cut' : 'shot', h, h.blade ? h.blade.k : power, dir); };
    p.struck = (h, dir, k, kind) => { if (p.state === 'up') jolt(p, h, dir, k * .8, true); send(kind, h, k, dir); }; p.startle = no;
  }
  free(p) { p.far = null; p.net = false; delete p.hit; delete p.struck; delete p.startle; const f = p.foe; delete f.rose; delete f.provoke; f.on = false; f.hit = null; f.low = false; f.hide(); p.nerve.reset(); for (const a of p.arms) a.until = 0; if (p.state === 'down') { p.asleep = Math.min(p.asleep, 1.5); p.floorT = p.t + 1; } p.prey = null; p.preyT = 0; }
  /** the news about them */
  news(id, m) {
    const d = this.dens[m[1]]; if (!d?.on || d.boss !== id || !num(m[2]) || m[2] <= d.last || !Array.isArray(m[5])) return; const now = performance.now(), dt = d.last ? clamp((m[2] - d.last) / 1000, .02, 1) : 0; d.last = m[2]; d.heard = now; const g = this.game;
    if (m[3] !== d.s && [0, 1, 2, 3].includes(m[3])) { d.s = m[3]; if (d.s === 3) g.sound.play('gang-whistle', g.raid.men(d)[0]?.fig.wp[3] ?? g.body.head, .55, 1, 2.4); } if (m[4] && !d.beat) g.raid.won(d); d.beat = !!m[4]; const here = new Set();
    for (const x of m[5].slice(0, 16)) { if (!all(x, 6) || !d.G.posts[x[0]]) continue; const [b, px, pz, yaw, f, kind] = x, p = d.men[b]; here.add(b); if (!p?.duty) { if (!(f & (GONE | DEAD))) d.want[b] = true; continue; } if (!p.far) this.bind(p); this.feed(p, x, dt, now); }
    for (const p of d.men) if (p?.duty && !here.has(p.berth)) { p.duty = false; g.people.count(); }
  }
  feed(p, x, dt, now) {
    const o = p.far, [, px, pz, yaw, f, kind] = x; if (o.first) { o.vx = o.vz = 0; } else if (dt) { const k = .6; o.vx += ((px - o.x) / dt - o.vx) * k; o.vz += ((pz - o.z) / dt - o.vz) * k; const l = Math.hypot(o.vx, o.vz); if (l > 6) { o.vx *= 6 / l; o.vz *= 6 / l; } } o.x = px; o.z = pz; o.yaw = yaw; o.f = f; o.kind = kind | 0; o.at = now; p.beaten = !!(f & BEATEN); if (all(x[6], 3)) o.aim.fromArray(x[6]); if (all(x[7], 5) && x[7][0] !== o.blow) { o.blow = x[7][0]; const [, s, wind, go, how] = x[7]; if (p.foe.on) { p.foe.hit = { s: s > 0 ? 1 : -1, t: 0, wind: clamp(wind, .1, .6), go: clamp(go, .1, .4), low: !!(how & 1), wide: !!(how & 2), done: true }; p.sp.ty.v += s * 2.2; } }
  }
  /** they go where they are said to be, on their own legs */
  steer(p, dt) {
    const o = p.far, f = p.foe, g = this.game, now = performance.now(), age = clamp((now - o.at) / 1000, 0, .3), x = o.x + o.vx * age, z = o.z + o.vz * age, w = p.want.set(x - p.pos.x, 0, z - p.pos.z); p.balance = 0; p.free = true; p.wait = 1; p.away = null;
    if (o.first || w.length() > 2.4) { o.first = false; p.pos.set(x, 0, z); p.yaw = p.turnTo = o.yaw; p.gy = p.people.ground(p.pos); p.gait.place(p.pos, p.yaw); w.set(0, 0, 0); } if (w.length() < .07 && Math.hypot(o.vx, o.vz) < .15) w.set(0, 0, 0); else { w.multiplyScalar(3.2); w.x += o.vx; w.z += o.vz; w.clampLength(0, 5); } p.fast = w.length() > .4 ? 1 : 0; p.turnTo = o.yaw;
    const mode = o.f & UP ? 'up' : o.f & COWER ? 'cower' : o.f & FLEE ? 'flee' : null; if (mode !== p.nerve.mode) { p.nerve.drop(); p.nerve.mode = mode; p.nerve.route = null; } if (mode === 'up' || mode === 'cower') { p.fear = 1; for (const a of p.arms) { const k = mode === 'up' ? 'up' : 'guard'; if (a.kind !== k || !a.goal) p.arm(a, k, 1, 7, Math.random() * .1); a.until = g.time + .3; } }
    const on = !!(o.f & ON); if (on && !f.on) { f.on = true; f.t = 0; } else if (!on && f.on) { f.on = false; f.hit = null; f.low = false; for (const a of p.arms) if (/fist|swing|aim|aid|low|draw|box/.test(a.kind)) a.until = g.time + .2; } f.kind = KINDS[o.kind] ?? 'fists'; if (o.f & ARMED && !f.item && f.kind !== 'fists') f.take(); else if (!(o.f & ARMED) && f.item) f.hide();
    if (on) { f.t += dt; f.seenAt.copy(o.aim); f.sees = true; (p.threatV ??= v()).copy(o.aim); p.threat = p.threatV; p.lookT = Math.min(p.lookT, 0); f.d = Math.hypot(o.aim.x - p.pos.x, o.aim.z - p.pos.z); f.low = !!(o.f & LOW); f.s = f.kind === 'pistol' ? o.f & AIM ? 'peek' : 'cover' : 'near'; const h = f.hit; if (h) { h.t += dt; if (h.t > h.wind && !h.sent) { h.sent = true; p.sp.ty.v -= h.s * 6.2; p.sp.tx.v -= 1.5; g.sound.play(f.kind === 'knife' ? 'whoosh-knife' : 'swing', p.fig.wp[B.haL + (h.s > 0 ? 1 : 0)], .5, 1, 1.2); } if (h.t > h.wind + h.go + .1) f.hit = null; } f.arms(); } f.duck += ((on && f.low ? 1 : 0) - f.duck) * ease(7, dt);
  }
  /** before anything else of theirs: on their feet, on the ground, or gone */
  state(p) {
    const f = p.far.f; if (p.guest !== undefined) { this.o.watch.seat(p, !!(f & RIDE)); if (f & DEAD && !p.was_ && this.game.time - (p.mine_ ?? -9) < 3) this.game.law.know('cop', this.game.body.head, true); p.was_ = !!(f & DEAD); if (p.state === 'ride') { p.hp = f & DEAD ? 0 : 60; p.aboard.quit = 9; return; } } if (f & GONE) { if (p.state !== 'gone') { p.fade = 1; p.vanish(); } return; } if (f & DOWN) { if (p.state === 'up' || p.state === 'rise') { p.hp = 60; p.hurtAt = null; p.fall('crumple'); } if (f & DEAD) p.hp = 0; else p.hp = Math.max(p.hp, 30); p.asleep = 9; p.floorT = 1e9; p.hurtAt = null; p.t = Math.min(p.t, 8); } else { p.hp = 60; if (p.state === 'down' && p.t > .5) { p.asleep = 0; p.getUp(); } }
  }
  /** all of them, in as few numbers as it takes */
  pack(d) {
    return d.men.flatMap(p => p?.duty ? [this.one(p, p.berth)] : []);
  }
  one(p, i) {
    const f = p.foe, n = p.nerve, low = p.state === 'down' || p.state === 'sit', b = (f.on && !(p.cop && !f.item && f.kind === 'pistol') ? ON : 0) | (p.state === 'ride' ? RIDE : 0) | (f.item ? ARMED : 0) | (f.low ? LOW : 0) | (n.mode === 'up' ? UP : 0) | (n.mode === 'cower' ? COWER : 0) | (n.mode === 'flee' ? FLEE : 0) | (low ? DOWN : 0) | (p.state === 'gone' ? GONE : 0) | (p.beaten ? BEATEN : 0) | (p.hp <= 0 ? DEAD : 0) | (p.arms[1].kind === 'aim' && p.arms[1].goal ? AIM : 0), x = [i, r2(p.pos.x), r2(p.pos.z), r2(p.yaw), b, Math.max(0, KINDS.indexOf(f.kind))]; if (f.on) { x.push([r2(f.seenAt.x), r2(f.seenAt.y), r2(f.seenAt.z)]); const h = f.hit; if (h) { h.no ??= this.n = (this.n ?? 0) + 1; x.push([h.no, h.s, r2(h.wind), r2(h.go), (h.low ? 1 : 0) | (h.wide ? 2 : 0)]); } } return x;
  }
  // ---------- the doors and cameras of the big one
  locks() { const s = this.game.secure; return [s.open ? 1 : 0, s.rec ? 1 : 0, s.bell > 0 ? 1 : 0]; }
  house(d, m) { const s = this.game.secure; if (d.id !== 'cold' || !s?.g) return; if (m[3] && !s.open) { s.open = true; s.pad.dirty = true; this.game.sound.play('vault-open', s.slab.position, .95, 1, 2); } if (!m[4] && s.rec) { s.rec = false; s.tv.dirty = true; for (const c of s.cams) c.led.visible = false; } if (m[5] && !(s.bell > 0)) s.ring('cam'); this.was = this.locks().join(); }
  // ---------- a frame
  update(real) {
    if (this.told.length) { const by = new Map(); for (const [d, x] of this.told.splice(0)) if (d.boss) { if (!by.has(d)) by.set(d, []); by.get(d).push(x); } for (const [d, L] of by) this.tell(d.boss, d, 'h', L.slice(0, 24)); }
    this.t -= real; const send = this.t <= 0; if (send) this.t = .1; const now = performance.now(); for (const d of this.dens) {
      if (!d.on || !d.who) continue; if (d.ask > 0) d.ask -= real; if ((d.call -= real) <= 0) this.call(d); if (d.boss) { if (now - d.heard > LOST) this.lost(d); } else if (send && d.who.size && !(d.ask > 0)) { const m = ['m', this.dens.indexOf(d), Math.round(now), d.s, d.beat ? 1 : 0, this.pack(d)], left = this.o.voice.fast(JSON.stringify(m), [...d.who.keys()]); if (left.length && (d.odd = !d.odd)) for (const id of left) this.o.send(m, id); }
      if (d.id === 'cold' && this.game.secure?.g) { const s = this.locks().join(); if (this.was !== undefined && s !== this.was && s !== '0,1,0') this.say(d, 'c', ...this.locks()); this.was = s; }
    }
  }
  /** alone again: whoever is left is yours */
  end() { for (const d of this.dens) if (d.who) { if (d.boss) { d.boss = 0; this.lead(d); } d.who.clear(); d.ask = 0; } this.told = []; }
}
