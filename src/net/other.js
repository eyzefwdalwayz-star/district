// Another player, as you see them. They have the body of a person of this city, so bullets, fists, blades and cars meet them the way they meet anybody else;
// but nothing in here decides for them: where they stand, look and reach comes from their own headset, and what a hit does to them is decided there.
import * as THREE from 'three';
import { Person } from '../people/person.js';
import { B } from '../people/figure.js';
import { jolt, ZONE } from '../people/blow.js';
import { gripMatrix } from '../xr/frames.js';
import { mountPose } from '../weapons/attachment.js';
import { known } from '../shop/good.js';
import { GOODS } from '../shop/goods.js';
import { noted } from '../shop/money.js';
import { WEAPONS } from '../weapons/defs.js';
import { MELEE } from '../weapons/melee.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [A, C, D, E, F, P] = Array.from({ length: 6 }, v), [Q, Q2, Q3] = [q(), q(), q()], M = new THREE.Matrix4(), N = new THREE.Matrix4(), X = v(), Y = v().set(0, 1, 0), Z = v(), ONE = v().set(1, 1, 1), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), no = () => {};
/** the hand's root points its fingers along -z with the thumb side up; the hand of a figure hangs down along -y. s: -1 left, 1 right */
export const TURN = [-1, 1].map(s => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v().set(0, s, 0), v().set(0, 0, 1), v().set(s, 0, 0))));
/** how a gun hangs on them */
const HIP = new THREE.Euler(-Math.PI / 2 + .12, 0, 0), [BACK_R, BACK_L] = [1, -1].map(s => new THREE.Euler(-Math.PI / 2 - .1, 0, s * .22, 'ZXY'));
/** nobody thinks for them */
const calm = p => ({ p, mode: null, scared: false, after: 0, reach: 0, hide: false, fists: false, bold: 1, update: no, steer: no, hit: no, reset: no, shot: no, run: no, drop: no, struck: no, touched: no, grabbed: no, freed: no, safe: no, wrestle: no, jerk: no, js: 0, go: no });

export class Other extends Person {
  constructor(people, look, slot, tone) {
    super(people, look, slot, { x: 0, z: 0, yaw: 0, zone: 'net', stay: true, look: tone }); this.net = true; this.called = this.duty = true; this.tone = tone; this.nerve = calm(this); Object.assign(this.foe, { provoke: () => false, start: no, stop: no, update: no, hurt: no, fell: no, rose: no }); this.rag.owner = this; this.aboard.mind = () => { this.aboard.hands = 0; this.aboard.arms(); }; this.paid = true; this.gait.ground = p => this.under(p);
    this.now = { h: v(), hq: q(), foot: 0, yaw: 0, hand: [{ p: v(), q: q(), on: false, fist: 0 }, { p: v(), q: q(), on: false, fist: 0 }] }; this.buf = []; this.off = v(); this.reachW = [0, 0]; this.wrists = [v(), v()]; this.things = [null, null]; this.out = new Map(); this.label(); this.shown = false; this.fig.mesh.visible = false;
  }
  // ---------- coming and going
  come(id, name) { this.id = id; this.name = name; this.buf.length = 0; this.lat = []; this.base = 0; this.clk = this.raw = this.err = this.lastV0 = null; this.step_ = 66; this.wait = 130; this.first = true; this.mute = false; this.loud = 0; this.down_ = false; this.car_ = null; this.write(name); }
  go() { this.unseat(); this.shown = false; this.fig.mesh.visible = false; this.tag.visible = false; for (const i of [0, 1]) this.hold(i, 0); this.now.slung = null; this.sling(); this.dispose(); }
  reset() { super.reset(); this.paid = true; }
  // ---------- what comes in
  /** one moment of theirs. t = their clock in ms. They come in uneven bursts, out of order, or not at all */
  heard(t, s, now) {
    const b = this.buf, L = this.lat ??= [], last = b.at(-1); let i = b.length; if (last && last.t - t > 4000) { b.length = L.length = 0; this.clk = null; i = 0; } while (i > 0 && b[i - 1].t >= t) { if (b[i - 1].t === t) return; i--; } if (i === b.length && last) { const g = t - last.t; if (g < 400) this.step_ += (g - this.step_) * .06; } b.splice(i, 0, { t, s }); if (b.length > 40) b.shift();
    // how late the slow ones are, against the quickest of the last few seconds: that much, and one step more, is how far behind they are shown
    L.push(now - t); if (L.length > 70) L.shift(); const m = this.base = Math.min(...L), w = [...L].sort((x, y) => x - y), late = w[Math.min(w.length - 1, w.length * .93 | 0)] - m, want = clamp(late + this.step_ * 1.2 + 12, 55, 320); this.wait += (want - this.wait) * (want > this.wait ? .2 : .015); this.skew = m; this.lastAt = now;
  }
  /** the moment that is shown. It runs evenly and only ever a little faster or slower, so nobody speeds up or stutters because of the line */
  clock(now) { const to = now - this.base - this.wait, dt = clamp(now - (this.clkAt ?? now), 0, 100); this.clkAt = now; if (this.clk == null || Math.abs(to - this.clk) > 700) return this.clk = to; return this.clk += dt * (1 + clamp((to - this.clk) / 400, -.12, .12)); }
  sample(now) {
    const b = this.buf, o = this.now; if (!b.length) return false; const t = this.clock(now); while (b.length > 3 && b[2].t <= t) b.shift(); let n = 0; while (n < b.length - 2 && b[n + 1].t <= t) n++; const a = b[n], c = b[n + 1] ?? a, gap = c.t - a.t, far = (x, y) => (x.s[0] - y.s[0]) ** 2 + (x.s[2] - y.s[2]) ** 2 > Math.max(2.2, 14 * Math.abs(x.t - y.t) / 1000) ** 2 && !(x.s[13] && y.s[13]);
    /* nothing newer yet: go on the way they went, slowing down, for a moment */ let u = gap ? (t - a.t) / gap : 0; if (u > 1) { const over = (u - 1) * gap; u = 1 + 110 * (1 - Math.exp(-over / 110)) / gap; } u = Math.max(0, u); const cut = far(a, c), s = cut && u > .5 ? c.s : a.s, e = cut ? s : c.s, w = Math.min(1, u), P = b[n - 1] && !far(b[n - 1], a) ? b[n - 1] : null, N = b[n + 2] && !far(c, b[n + 2]) ? b[n + 2] : null;
    /* a curve through the moments before and after, not a corner at every one */ const h1 = u * u * (3 - 2 * u), h2 = u * (1 - u) ** 2, h3 = u * u * (u - 1), curve = (x, y, p, q) => { const d = y - x; if (cut || !gap) return x; if (u >= 1) return y + d * (u - 1); const m0 = p == null ? d : (y - p) * gap / (c.t - P.t), m1 = q == null ? d : (q - x) * gap / (N.t - a.t); return x + d * h1 + m0 * h2 + m1 * h3; };
    const at = (i, f) => curve(s[i], e[i], P?.s[i], N?.s[i], f), turn = (x, y, i, out) => out.set(x[i], x[i + 1], x[i + 2], x[i + 3]).normalize().slerp(Q.set(y[i], y[i + 1], y[i + 2], y[i + 3]).normalize(), w);
    const dt = this.dtS = clamp((now - (this.sampledAt ?? now)) / 1000, .001, .1); this.sampledAt = now; X.set(at(0), at(1), at(2)); const was = this.raw ??= X.clone(), jump = E.subVectors(X, was).length(); this.speedS = (this.speedS ?? 0) + (jump / dt - (this.speedS ?? 0)) * ease(8, dt);
    /* what turned out differently is made up softly, not in one frame */ const err = this.err ??= v(); if (jump > 2.2 || cut) { err.set(0, 0, 0); this.lastV0 = null; } else { const V0 = this.lastV0 ??= E.clone().divideScalar(dt); F.copy(V0).multiplyScalar(dt); if (E.distanceTo(F) > .035 + 14 * dt * dt) { err.add(F).sub(E); } else V0.lerp(D.copy(E).divideScalar(dt), ease(16, dt)); err.multiplyScalar(Math.exp(-6.5 * dt)); if (E.distanceTo(F) > .035 + 14 * dt * dt) V0.multiplyScalar(.8); } was.copy(X); o.h.copy(X).add(err);
    turn(s, e, 3, Q3); if (this.first || cut) o.hq.copy(Q3); else o.hq.slerp(Q3, ease(30, dt)); o.foot = s[7] + (e[7] - s[7]) * w; const y = s[8] + wrap(e[8] - s[8]) * w; o.yaw = this.first || cut ? y : o.yaw + wrap(y - o.yaw) * ease(20, dt);
    for (const i of [0, 1]) { const x = s[9 + i], y = e[9 + i], h = o.hand[i], was = h.on; h.on = !!(x && y); if (!h.on) continue; const p = P?.s[9 + i], q = N?.s[9 + i]; C.set(curve(x[0], y[0], p ? p[0] : null, q ? q[0] : null), curve(x[1], y[1], p ? p[1] : null, q ? q[1] : null), curve(x[2], y[2], p ? p[2] : null, q ? q[2] : null)); turn(x, y, 3, Q3); if (!was || this.first) { h.p.copy(C); h.q.copy(Q3); } else { h.p.lerp(C, ease(45, dt)); h.q.slerp(Q3, ease(32, dt)); } h.fist = x[7]; h.id = x[8]; h.on_ = x[9]; }
    o.flags = s[11]; o.stand = s[12]; o.slung = Array.isArray(s[14]) ? s[14] : null; const rk = Number.isInteger(s[15]) && s[15] > 1 && s[15] < 104 ? s[15] : 0; o.peace = !!(rk & 1); if (rk !== this.rk) { this.rk = rk; this.write(this.name, this.tagOn); } const ca = s[13], cb = e[13]; o.car = ca || null; if (ca && cb && ca[0] === cb[0] && Math.hypot(ca[1] - cb[1], ca[3] - cb[3]) < 14) { const p = P?.s[13]?.[0] === ca[0] ? P.s[13] : null, q = N?.s[13]?.[0] === ca[0] ? N.s[13] : null; o.car = ca.map((x, i) => i === 0 || i > 9 ? x : i > 3 && i < 7 ? x + wrap(cb[i] - x) * Math.min(1.5, u) : i < 4 ? curve(x, cb[i], p ? p[i] : null, q ? q[i] : null) : x + (cb[i] - x) * w); } return true;
  }
  under(p) { const g = this.people.ground(p), f = this.now.foot; return Math.abs(g - f) > .3 ? f : g; }
  // ---------- a frame
  update(dt) {
    const now = performance.now(), o = this.now, g = this.game; if (!this.shown || !this.sample(now)) return; this.t += dt; this.dt = dt; const down = !!(o.flags & 1); if (this.first) { this.first = false; this.appear(); }
    if (down && this.state !== 'down') { if (this.state === 'ride') this.unseat(true); this.hp = 60; this.asleep = 9; this.fall('crumple'); this.drops(); } else if (!down && this.state === 'down') this.appear();
    this.pain = this.fear = this.balance = this.daze = 0; this.hp = 60; const bus = !down && o.car && o.car[0] >= 900 && o.car[0] < 1000, side = bus ? 1 : !down && o.car ? o.car[12] === 1 ? 1 : 0 : 0, car = !down && o.car && (bus ? g.bus?.list[o.car[0] - 900]?.room(o.car[12], this) : side ? this.beside(o.car[0]) : g.online.car(o.car[0], this)); if (car && (this.car_ !== car || this.side_ !== side)) { this.unseat(); this.car_ = car; this.side_ = side; if (!car.seated || car.seat.side !== side) { this.restart(); this.aboard.sit(car, side); } } else if (!car && this.car_) this.unseat();
    if (this.state === 'down') { this.asleep = 9; this.floorT = 1e9; this.hurtAt = null; this.t = Math.min(this.t, 8); this.lie(dt); if (this.state !== 'down') this.state = 'down'; this.stand(false); }
    else if (this.state === 'ride') { this.aboard.quit = 9; this.aboard.update(dt); this.look_(); this.fig.draw(); this.stand(false); }
    else { this.walk(dt); this.pose(dt); this.body(dt); this.fig.draw(); this.stand(true); }
    if (this.fadeIn) { this.fadeIn = Math.max(0, this.fadeIn - dt / .5); this.fig.U.uFade.value = 1 - this.fadeIn; } this.mouth = this.loud > .02 ? .08 + Math.min(.32, this.loud * 1.6) : 0; this.expression(dt); this.fists(dt); for (const i of [0, 1]) this.carry_(i); this.sling(); this.remember(); this.over(dt);
  }
  /** suddenly somewhere else: they have just come in, got up at home, or taken a cab */
  appear() { const o = this.now; this.off.set(0, 0, 0); this.place.x = o.h.x; this.place.z = o.h.z; this.place.yaw = o.yaw; const b = this.buf.slice(); this.reset(); this.buf = b; this.hips = 0; this.yaw = o.yaw; this.gy = o.foot; this.gait.place(this.pos, this.yaw); this.fadeIn = 1; this.asleep = 0; }
  walk(dt) {
    const o = this.now; X.set(o.h.x + this.off.x, 0, o.h.z + this.off.z); D.subVectors(X, this.pos); D.y = 0; if (D.length() > 2.5) return this.appear(); A.copy(D).divideScalar(Math.max(dt, .004)).clampLength(0, 9); this.vel.lerp(A, ease(12, dt)); this.pos.copy(X); if (this.vel.length() < .06) this.vel.set(0, 0, 0);
    this.sp.dip.v = clamp(this.sp.dip.v, -3, 3); /* going sideways or slantwise the hips turn towards where the feet go and the chest stays in front; backwards they turn the other way round */ const sp = this.vel.length(); let to = 0; if (sp > .35) { const r = wrap(Math.atan2(-this.vel.x, -this.vel.z) - o.yaw), a = Math.abs(r); this.rear = a > (this.rear ? 1.75 : 2.05); to = clamp(this.rear ? wrap(r + Math.PI) : r, -1.12, 1.12) * clamp((sp - .35) / .7); } this.hips = (this.hips ?? 0) + (to - (this.hips ?? 0)) * ease(8, dt); const yaw = o.yaw + this.hips; this.spin = wrap(yaw - this.yaw) / Math.max(dt, .004); this.yaw = this.turnTo = wrap(yaw); this.speed = this.vel.length(); this.gait.update(dt, this.pos, this.vel, this.yaw, {}); this.acc ??= v(); this.acc.lerp(D.copy(this.vel).sub(this.lastV ??= v()).divideScalar(Math.max(dt, .004)), ease(5, dt)); this.lastV.copy(this.vel); this.gy += (o.foot - this.gy) * ease(12, dt);
    /* crouching: how far under their full height the eyes are */ const low = clamp((o.stand - (o.h.y - o.foot)) / .5, 0, 1.55); this.foe.duck = low < .1 ? 0 : low;
  }
  /** the head looks where they look */
  look_() { this.fig.setWorld(B.head, this.now.hq); }
  /** head and arms are theirs, to the centimetre; the rest of the body follows */
  body(dt) {
    const f = this.fig, o = this.now, tw = wrap(o.yaw - this.yaw); if (Math.abs(tw) > .01) { f.setWorld(1, Q.setFromAxisAngle(Y, tw * .45).multiply(f.wq[1])); f.joint(2); f.setWorld(2, Q.setFromAxisAngle(Y, tw * .55).multiply(f.wq[2])); f.joint(B.head); } this.look_(); f.solve(B.head + 1); const R = this.look.rest[B.head]; f.toWorld(B.head, E.set(0, R.y + .12, R.z - .085), F); /* between the eyes */ const k = ease(5, dt); this.off.x = clamp(this.off.x + (o.h.x - F.x) * k, -.5, .5); this.off.z = clamp(this.off.z + (o.h.z - F.z) * k, -.5, .5);
    for (const i of [0, 1]) {
      const h = o.hand[i], sh = B.shL + i, el = B.elL + i, ha = B.haL + i, sd = i ? 1 : -1, w = this.reachW[i] += ((h.on ? 1 : 0) - this.reachW[i]) * ease(9, dt); if (w < .02) continue; f.joint(sh); f.joint(el); f.joint(ha); const q0 = [Q.copy(f.q[sh]).clone(), f.q[el].clone(), f.q[ha].clone()]; if (h.on) this.wrists[i].copy(h.p); P.copy(this.wrists[i]).add(F);
      C.copy(this.wrists[i]).applyAxisAngle(Y, -o.yaw); const dn = clamp(-C.y / .6); Z.set(sd * (.6 - .2 * dn), -1 + .9 * dn, .3 + .7 * dn).normalize().applyAxisAngle(Y, o.yaw + .45 * sd * clamp(C.x * sd, -.4, .4)); this.bend(sh, el, ha, P, Z, 1, this.armA, this.armB);
      // the turn of the wrist is mostly a turn of the forearm
      Q3.copy(h.q).multiply(TURN[i]); D.subVectors(f.wp[ha], f.wp[el]).normalize(); A.set(-sd, 0, 0).applyQuaternion(f.wq[el]); C.set(-sd, 0, 0).applyQuaternion(Q3); C.addScaledVector(D, -C.dot(D)); if (C.lengthSq() > .05) { const t = Math.atan2(E.crossVectors(A, C).dot(D), A.dot(C)), was = this['tw' + i] ?? t, to = was + clamp(wrap(t - was), -14 * dt, 14 * dt); this['tw' + i] = wrap(to); f.setWorld(el, Q.setFromAxisAngle(D, clamp(this['tw' + i], -2, 2) * .65).multiply(Q2.copy(f.wq[el]))); f.joint(ha); } f.setWorld(ha, Q3);
      if (w < .98) { f.q[sh].copy(q0[0].slerp(f.q[sh], w)); f.q[el].copy(q0[1].slerp(f.q[el], w)); f.q[ha].copy(q0[2].slerp(f.q[ha], w)); f.joint(sh); f.joint(el); f.joint(ha); }
    }
  }
  fists(dt) { const u = this.fig.U.uHand.value, e = ease(18, dt), up = this.state !== 'down'; this.now.hand.forEach((h, i) => { const has = up && !!h.id || this.state === 'ride', a = up && h.on && !has ? h.fist : 0, b = has ? 1 : 0; if (i) { u.z += (a - u.z) * e; u.w += (b - u.w) * e; } else { u.x += (a - u.x) * e; u.y += (b - u.y) * e; } }); }
  // ---------- what they hold
  make(id, on) {
    const g = this.game, good = id.startsWith('good-'), cash = /^cash-(5|10|20|strap|gold)$/.exec(id); if (cash) noted(g, cash[1]); if (good && !GOODS[id.slice(5)] || !good && !g.assets.models[id]) return null; const grip = g.assets.grips[cash ? 'good-notes' : good ? known(g, id.slice(5)) : id]?.main; if (!grip) return null; const m = g.assets.make(good ? known(g, id.slice(5)) : id); if (on) for (const k in on) { const n = on[k]; if (!g.assets.models[n] || !/^(muzzle|top|side|under)$/.test(k)) continue; const a = g.assets.make(n).root; mountPose(m, k, M).decompose(a.position, a.quaternion, a.scale); m.root.add(a); }
    m.root.traverse(o => { if (o.isMesh) o.castShadow = false; o.frustumCulled = false; }); m.root.matrixAutoUpdate = false; g.scene.add(m.root); return { id, key: id + JSON.stringify(on ?? 0), m, inv: ['left', 'right'].map(s => gripMatrix(grip, s).invert()) };
  }
  hold(i, id, on) { const t = this.things[i]; if ((t?.key ?? 0) === (id ? id + JSON.stringify(on || 0) : 0)) return; if (t) { t.m.root.removeFromParent(); this.things[i] = null; } if (id && typeof id === 'string') this.things[i] = this.make(id, on || null) ?? { key: id + JSON.stringify(on || 0), m: { root: new THREE.Group() }, none: true }; }
  carry_(i) { const h = this.now.hand[i], f = this.fig, on = this.state === 'up' && h.on; this.hold(i, on ? h.id : 0, h.on_); const t = this.things[i]; if (!t || t.none) return; t.m.root.visible = this.fig.mesh.visible; M.compose(f.wp[B.haL + i], h.q, ONE).multiply(t.inv[i]); t.m.root.matrix.copy(M); t.m.root.updateMatrixWorld(true); }
  /** what hangs on their hips and their back: the right hip, the left, the right shoulder, the left */
  sling() {
    const L = this.state === 'up' ? this.now.slung : null, f = this.fig; for (let i = 0; i < 4; i++) {
      const x = L?.[i], id = Array.isArray(x) ? x[0] : x, on = Array.isArray(x) && x[1] && typeof x[1] === 'object' ? x[1] : null, key = typeof id === 'string' ? id + JSON.stringify(on ?? 0) : 0, t = (this.slings ??= [])[i]; if ((t?.key ?? 0) !== key) { t?.m?.root.removeFromParent(); const d = key ? WEAPONS[id] ?? MELEE[id] : null, m = d && d.holster === (i < 2 ? 'hip' : 'back') ? this.make(id, on) : null; this.slings[i] = key ? { key, m: m?.m, d } : null; }
      const s = this.slings[i]; if (!s?.m) continue; const sd = i % 2 ? -1 : 1, hip = i < 2, b = hip ? B.pelvis : B.chest, R = this.look.rest[b], g = s.m.at.grip; s.m.root.visible = f.mesh.visible; if (hip) A.set(sd * .19, .985 - R.y, .0); else A.set(sd * .13, 1.36 - R.y, .185); A.applyQuaternion(f.wq[b]).add(f.wp[b]); Q.setFromEuler(s.d.tilt?.(sd) ?? (hip ? HIP : sd > 0 ? BACK_R : BACK_L)).premultiply(f.wq[b]); M.compose(A, Q, ONE).multiply(N.makeTranslation(-g.x, -g.y, -g.z)); s.m.root.matrix.copy(M); s.m.root.updateMatrixWorld(true);
    }
  }
  drops() { for (const i of [0, 1]) this.hold(i, 0); }
  // ---------- in a car
  /** the car they ride along in, if there is room beside the driver */
  beside(i) { const c = this.game.online.byId(i); if (!c?.doors || !(c.net && c.net !== this || c.steers)) return null; if (c.seated && c.seat.side) { if (this.id < this.game.online.line.me) c.seat.leave(1); return null; } const p = c.crew[1]; if (p && p !== this) { if (p.net) return null; p.aboard.reset(); p.state = 'up'; p.vanish(); } return c; }
  unseat(quiet) { const c = this.car_; if (!c) return; this.car_ = null; this.game.online.freed(c, this); if (this.state === 'ride') { this.aboard.reset(); for (const i of [0, 1]) if (c.crew[i] === this) c.crew[i] = null; this.state = 'up'; if (!quiet) this.appear(); } }
  // ---------- being hit. You see it at once; what it does to them, their own headset works out
  /** h = { bone, point, normal, rest } */
  hit(h, dir, power, from) { const z = ZONE[h.bone]; if (this.state === 'gone') return; this.people.fx.wound(this, h, dir, power, z); this.people.fx.hit(this, h, dir, power, z); if (!h.blade) this.people.voice.thud(h.point, power, z); if (this.state === 'up') jolt(this, h, dir, power * .5); else if (this.state === 'down') this.rag.push(h.bone, h.point, dir, power * 9); if (h.blade) this.tell('cut', z, h.blade.k, dir); else if (this.game.byMe) this.tell('shot', z, power, dir); }
  struck(h, dir, k, kind) { if (this.state === 'up') jolt(this, h, dir, k * .8, true); this.tell(kind === 'slap' || kind === 'fist' ? 'punch' : kind === 'blade' ? 'cut' : 'blow', ZONE[h.bone], k, dir); }
  tell(kind, z, k, dir) { this.game.online?.hurt(this, kind, z, k, dir); }
  startle() {} getUp() {} vanish() {} nurse() {} sit() {}
  // ---------- the name over their head
  label() { const c = document.createElement('canvas'); c.width = 512; c.height = 96; this.tagC = c; this.tagT = new THREE.CanvasTexture(c); this.tagT.colorSpace = THREE.SRGBColorSpace; this.tag = new THREE.Mesh(new THREE.PlaneGeometry(1, 96 / 512), new THREE.MeshBasicMaterial({ map: this.tagT, transparent: true, depthWrite: false, toneMapped: false })); this.tag.visible = false; this.tag.renderOrder = 5; this.game.scene.add(this.tag); }
  write(name, on = false) { if (this.rk) name += `  ${this.rk >> 1}`; const x = this.tagC.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '700 50px system-ui, "Segoe UI", Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = Math.min(400, x.measureText(name).width), c = 256 + (on ? 22 : 0); x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = 'rgba(8,10,14,.8)'; x.strokeText(name, c, 50, 400); x.fillStyle = this.rk & 1 ? '#9ff0cb' : '#eaf3ff'; /* green: stays out of fights */ x.fillText(name, c, 50, 400); if (on) { x.strokeStyle = 'rgba(8,10,14,.8)'; const X0 = c - w / 2 - 44; for (const [col, k] of [['rgba(8,10,14,.8)', 14], ['#6ee7a0', 6]]) { x.strokeStyle = col; x.lineWidth = k; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const h = [9, 18, 12][i]; x.beginPath(); x.moveTo(X0 + i * 13, 50 - h); x.lineTo(X0 + i * 13, 50 + h); x.stroke(); } } } this.tagT.needsUpdate = true; this.tagOn = on; }
  over() { const m = this.tag, w = this.fig.wp[B.head], H = this.game.body.head, d = w.distanceTo(H), talk = this.loud > .02; m.visible = d < 40 && this.state !== 'down' && this.shown; if (!m.visible) return; if (talk !== !!this.tagOn && (this.tagWait = (this.tagWait ?? 0) + 1) > (talk ? 2 : 25)) { this.tagWait = 0; this.write(this.name, talk); } const s = clamp(.34 + d * .055, .4, 1.6); m.scale.setScalar(s); m.position.set(w.x, w.y + this.look.top - this.look.rest[B.head].y + .06 + s * .08, w.z); m.lookAt(H); m.material.opacity = clamp((40 - d) / 8); }
}
