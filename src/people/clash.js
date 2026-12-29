// A bat, a bar or a blade against bodies and against the room. What is held is moved in small steps and stops at the first thing it meets; how it lands decides the rest.
import * as THREE from 'three';
import { B } from './figure.js';
import { strike, press, flinch, ZONE } from './blow.js';
import { clamp, ease } from '../core/spring.js';
import { settings } from '../core/settings.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [A, C, D, E, P, U, W, N, X] = Array.from({ length: 9 }, v), [Q, Q2] = [q(), q()], M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), S = v(), ONE = v().set(1, 1, 1), UP = v().set(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a);
const F = { d: 0, bone: 0, n: v(), rest: v() }, BEST = { d: 0, n: v(), rest: v(), bone: 0, p: null, what: null, body: null, at: v() }, FIRST = { on: false, d: 0, n: v(), rest: v(), bone: 0, p: null, what: null, body: null, at: v(), pt: null };
const copy = (a, b) => { a.d = b.d; a.n.copy(b.n); a.rest.copy(b.rest); a.bone = b.bone; a.p = b.p; a.what = b.what; a.body = b.body; a.at.copy(b.at); };

export const clash = {
  /** once a frame for everything held, after the people have moved */
  update(people, dt, real, head) { const g = people.game; for (const it of g.items) { if (it.kind !== 'melee' || it.gone) continue; if (it.held) this.held(it, people, dt, real, head); else if (it.inn) this.follow(it, dt, real); } },
  held(it, people, dt, real, head) {
    const g = people.game, hands = it.lead_(), k0 = it.fresh; if (it.inn) { this.inside(it, hands[0], dt, real); this.speeds(it, real, true); return; } this.speeds(it, real, k0); if (k0) { it.fresh = false; it.dpos.copy(it.pos); it.dquat.copy(it.quat); it.show(it.pos, it.quat); return; }
    const tip = it.end, sp = tip.vel.length(); if ((it.swingT -= real) < 0 && sp > (it.id === 'knife' ? 4.2 : 5)) { it.swingT = .38; g.sound.play('whoosh-' + (it.def.whoosh ?? it.def.sound), tip.w, clamp((sp - 3.4) * .07, .1, .62), clamp(.8 + sp * .025, .85, 1.25), .8); }
    // who is near enough to matter; and they see it coming
    const near = people.touch.reach2 ??= []; near.length = 0; const long = .75; for (const p of people.on) { if (p.state === 'gone' || p.shown === false) continue; if (p.fig.wp[1].distanceTo(it.pos) > 1.2 + long) continue; near.push(p); p.look.shell(); if (sp > 3.2 && p.up) { A.subVectors(p.fig.wp[B.head], tip.w); A.y += .1; const d = A.length(); if (d > .2 && d < 1.1 && d / sp > .1 && A.dot(tip.vel) / d > sp * .72) flinch(p, head, 1.2); } }
    // the thing you see goes where the hand goes, in small steps, and each step ends outside whatever is there
    for (const t of it.pts) if (t.side > 0) t.side -= real; it.stop = Math.max(0, it.stop - real); it.ghost = Math.max(0, it.ghost - real); const slow = it.ghost > 0 ? ease(15, real) : it.stop > .17 ? .1 : it.stop > 0 ? ease(26, real) : 1; C.copy(it.dpos).lerp(it.pos, slow); Q.copy(it.dquat).slerp(it.quat, slow); FIRST.on = false;
    A.copy(tip.l).applyQuaternion(Q).add(C); P.copy(tip.l).applyQuaternion(it.dquat).add(it.dpos); const go = Math.max(A.distanceTo(P), C.distanceTo(it.dpos)), room = it.ghost <= 0 && this.roomNear(it, g, P, go), look = it.ghost <= 0 && (near.length || room);
    if (look) {
      const n = clamp(Math.ceil(go / .016), 1, 18) | 0; X.copy(C); Q2.copy(Q); C.copy(it.dpos); Q.copy(it.dquat); for (let s = 0; s < n; s++) { const u = 1 / (n - s); C.lerp(X, u); Q.slerp(Q2, u); for (let turn = 0; turn < (s === n - 1 ? 12 : 5); turn++) { if (!this.deepest(it, near, room, g, C, Q)) break; if (!FIRST.on) { copy(FIRST, BEST); FIRST.on = true; FIRST.pt = BEST.pt; } const push = Math.min(BEST.d, .07); W.copy(BEST.at).sub(C); const l = W.length(), f = clamp((l - .1) / .22); if (f > 0) { D.crossVectors(W, BEST.n).multiplyScalar(push * f / (l * l)); const a = D.length(); if (a > 1e-7) Q.premultiply(R.setFromAxisAngle(D.divideScalar(a), a)); } C.addScaledVector(BEST.n, push * (1 - f * .85)); } }
      A.copy(tip.l).applyQuaternion(Q).add(C); P.copy(tip.l).applyQuaternion(it.quat).add(it.pos); if (A.distanceTo(P) > .7 || C.distanceTo(it.pos) > .4) it.ghost = .3;
    }
    it.dpos.copy(C); it.dquat.copy(Q).normalize(); it.show(it.dpos, it.dquat); if (FIRST.on) { it.stop = Math.max(it.stop, .12); this.meet(it, hands, FIRST, dt, real, head); } else it.touching = Math.max(0, it.touching - real);
  },
  /** how fast each part of it really goes, whatever it may be stuck behind */
  speeds(it, real, fresh) { for (const t of it.pts) { t.w.copy(t.l).applyQuaternion(it.quat).add(it.pos); if (fresh) t.vel.set(0, 0, 0); else t.vel.lerp(A.subVectors(t.w, t.was).divideScalar(real), .6); t.was.copy(t.w); } },
  roomNear(it, g, tip, go) { A.copy(it.dpos).lerp(tip, .5); return !!g.physics.near(A, it.dpos.distanceTo(tip) * .5 + go + .06, it.what); },
  deepest(it, near, room, g, c, r) {
    let deep = .0005, got = false; for (const t of it.pts) { P.copy(t.l).applyQuaternion(r).add(c); for (const p of near) { const f = p.fig.near(P, t.r + .01, F); if (!f) continue; const e = t.r - f.d; if (e > deep) { deep = e; got = true; BEST.d = e; BEST.n.copy(f.n); BEST.rest.copy(f.rest); BEST.bone = f.bone; BEST.p = p; BEST.what = BEST.body = null; BEST.at.copy(P); BEST.pt = t; } } if (!room) continue; const w = g.physics.near(P, t.r, it.what); if (!w) continue; /* past the middle of a thin board it still comes back out on the side it went in */ t.side ??= 0; if (t.side > 0 && t.n.dot(w.n) < (w.d < 0 ? .3 : -.3)) { w.n.copy(t.n); w.d = -.045; } else { if (w.d < 0 && t.side <= 0 && t.vel.dot(w.n) > .3) { w.n.negate(); w.d = -.02; } (t.n ??= v()).copy(w.n); } t.side = .25; if (t.r - w.d > deep) { deep = t.r - w.d; got = true; BEST.d = deep; BEST.n.copy(w.n); BEST.p = null; BEST.what = w.what; BEST.body = w.body; BEST.at.copy(P); BEST.pt = t; } } return got;
  },
  meet(it, hands, f, dt, real, head) {
    const t = f.pt, vel = t.vel, into = N.copy(f.n).negate(), speed = vel.length(), vn = Math.max(0, vel.dot(into)), first = it.touching <= 0; it.since = first ? 0 : (it.since ?? 0) + real; if (first) it.done = false; it.touching = .1; const at = E.copy(f.at).addScaledVector(f.n, -t.r);
    if (f.p) {
      const p = f.p, h = { bone: f.bone, point: at.clone(), normal: f.n.clone(), rest: f.rest.clone() }; if (ZONE[h.bone] === 'chest' && h.rest.y > p.look.rest[B.head].y - .035) h.bone = B.head;
      if (it.cool <= 0 && !it.done && it.since < .1) {
        if (it.id === 'knife' && t.part !== 'butt') { const axis = A.copy(UP).applyQuaternion(it.quat), along = vel.dot(axis); if (t.part === 'tip' && along > .9 && along > speed * .62 && axis.dot(into) > .3) { this.stab(it, p, h, axis.clone(), clamp(along / 5, .3, 1), hands); return; } if (speed > 1.7) { this.slash(it, p, h, vel, speed, hands, head); return; } }
        else { const eff = .42 * speed + .58 * vn; if (eff > 1.5) { const two = hands.length > 1 ? 1.22 : 1, k = clamp((eff - 1) / 7.2, .08, 1) * (t.part === 'butt' ? .75 : it.def.hard * two); D.copy(vel).normalize().multiplyScalar(.7).addScaledVector(into, .5).normalize(); it.stop = .17 + .05 * Math.min(1, k); this.land(it, p, h, D.clone(), k, hands, t.part, head); return; } }
      }
      const by = Math.max(0, vn) - (p.up ? p.shove.dot(into) : 0); if (by > .03) { const add = press(p, h, into, Math.min(by, 2.2) * .7, dt, head); p.nerve.touched(add, by, head); } return;
    }
    if (f.body?.isDynamic?.()) { const k = Math.min(1.2, .1 + speed * .12) * Math.min(1, it.def.mass + .4); f.body.applyImpulseAtPoint({ x: vel.x * .06 * k, y: vel.y * .06 * k + .02 * k, z: vel.z * .06 * k }, at, true); }
    if (it.cool > 0 || it.done || vn < .7) return; it.done = true; it.cool = .16; const k = clamp((vn - .4) / 7), kind = f.what?.kind ?? 'wall', s = it.game.sound; if (it.id === 'bottle' && k > .42) it.broken = true; s.play(it.def.sound + '-hit', at, .18 + .7 * k, rnd(.96, 1.04), 1.6); const h = { point: at.clone(), normal: f.n.clone(), body: f.body };
    if (f.what?.swing) f.what.hit(h, D.copy(vel).normalize().clone(), k * 1.4); else { const n = { wall: 'hit-wall', steel: 'hit-steel', paper: 'hit-paper', wood: 'hit-wood', can: 'hit-can' }[kind]; if (n) s.play(n, at, (.12 + .5 * k) * (kind === 'steel' ? .55 : .8), kind === 'steel' ? .8 : .9, 1.8); if (k > .22) it.game.fx.impact(h, it.id !== 'bat' && (kind === 'steel' || kind === 'wall') && k > .4 ? 'steel' : kind === 'can' ? 'steel' : kind); }
    for (const H of hands) H.input.thump(.35 + .65 * k, 24 + 50 * k);
  },
  /** something blunt lands on somebody */
  land(it, p, h, dir, k, hands, part, head = it.game.body.head) {
    const z = ZONE[h.bone], s = it.game.sound, hd = z === 'head', snd = part === 'butt' || it.id === 'knife' ? null : it.def.sound; it.cool = .24; it.done = true; it.lastK = k; if (it.id === 'bottle' && it.held && k > .5) it.broken = true; strike(p, h, dir, k, part === 'butt' ? 'butt' : it.def.kind, head); if (snd) s.play(snd + (hd ? '-head' : '-body'), h.point, clamp(.35 + .6 * k, 0, 1), rnd(.95, 1.03) * (1.06 - .08 * Math.min(1, k)), 2.2); it.game.people.touch.sound(p, h.point, Math.min(1, k * (snd ? .8 : 1)), z, false); it.game.people.touch.mark(p, h, dir, k, z, false); if (hd && k > .45) this.gash(it, p, h, dir, k);
    if (hands) for (const H of hands) H.input.thump(.5 + .5 * Math.min(1, k), 40 + 70 * Math.min(1, k));
  },
  /** skin splits where something hard met the head */
  gash(it, p, h, dir, k) { if (settings.effects <= 0) return; p.fig.mark(h.rest, .008 + .006 * k, .016 + .014 * k, .05 * k, .0022 + .0012 * k, h.bone, h.normal, W.set(rnd(-1, 1), rnd(-.4, .4), rnd(-1, 1)).setLength(.012 + .01 * k)); if (settings.effects >= 1) it.game.people.fx.drops(h.point, dir, 2 + 4 * k); },
  /** the edge is drawn across them */
  slash(it, p, h, vel, speed, hands, head) {
    it.cool = .2; it.done = true; const k = clamp((speed - 1.2) / 6, .12, 1), dir = D.copy(vel).normalize().clone(); it.stop = .05; Q2.copy(p.fig.wq[h.bone]).invert(); const n = W.copy(h.normal).applyQuaternion(Q2), a = U.copy(dir).applyQuaternion(Q2); a.addScaledVector(n, -a.dot(n)); if (a.lengthSq() < .02) a.set(n.z, .3, -n.x); h.blade = { cut: a.clone().setLength(.018 + .03 * k), k }; it.lastK = k; it.game.sound.play('cut', h.point, .4 + .5 * k, rnd(.94, 1.08), 1.6); for (const H of hands) H.input.thump(.3 + .4 * k, 26 + 20 * k); p.hit(h, dir, .16 + .42 * k, head);
  },
  /** straight in */
  stab(it, p, h, dir, k, hands, depth = .02) {
    it.cool = .3; it.done = true; it.lastK = k; const f = p.fig, b = h.bone, inv = f.wq[b].clone().invert(); h.blade = { cut: new THREE.Vector3(0, 0, -1).applyQuaternion(it.held ? it.quat : it.root.quaternion).applyQuaternion(inv).setLength(.0135), k, deep: true }; it.inn = { p, bone: b, l: h.point.clone().sub(f.wp[b]).applyQuaternion(inv), axis: dir.clone().applyQuaternion(inv), rel: inv.clone().multiply(it.held ? it.quat : it.root.quaternion), depth, t: 0, free: !it.held }; it.game.sound.play('stab', h.point, .55 + .4 * k, rnd(.95, 1.05), 1.6); if (hands) for (const H of hands) H.input.thump(.6 + .3 * k, 55); p.hit(h, dir, .5 + .4 * k, it.game.body.head); if (!it.held) { it.game.physics.take(it.body); this.follow(it, 0, .01); }
  },
  /** where a blade that is in somebody sits, at this depth */
  seat(it, o) { const f = o.p.fig, bq = f.wq[o.bone]; Q.copy(bq).multiply(o.rel); C.copy(o.l).applyQuaternion(bq).add(f.wp[o.bone]); U.copy(o.axis).applyQuaternion(bq); P.set(...it.def.tip).applyQuaternion(Q); it.dpos.copy(C).addScaledVector(U, o.depth).sub(P); it.dquat.copy(Q); },
  inside(it, hand, dt, real) {
    const o = it.inn, p = o.p; o.t += real; if (p.state === 'gone' || p.shown === false) { it.inn = null; it.ghost = .2; return; } this.seat(it, o); /* C = the wound, U = the way in */ const far = Math.max(.25, 0); W.set(...it.def.tip).applyQuaternion(it.quat).add(it.pos).sub(C); const want = clamp(W.dot(U), -.02, it.def.blade - .012); o.depth += (Math.max(want, o.t < .1 ? .05 : -.02) - o.depth) * ease(o.t < .1 ? 34 : 24, real); const off = W.addScaledVector(U, -W.dot(U)).length(), out = o.depth <= .006 || off > far || it.dpos.distanceTo(it.pos) > .34;
    if ((o.rub = (o.rub ?? 0) - real) < 0 && Math.abs(want - o.depth) > .006) { o.rub = .05; hand.input.buzz(.35, 16); } if (p.up && off > .03) { press(p, { bone: o.bone, point: C, rest: A.copy(o.l).add(p.look.rest[o.bone]) }, W.setY(0).normalize(), Math.min(1.6, off * 9), dt, it.game.body.head); }
    if (out) { it.inn = null; it.cool = .28; it.touching = .1; it.done = true; it.since = 9; it.ghost = .16; it.game.sound.play('pull', C, .6, rnd(.95, 1.08), 1.4); hand.input.buzz(.5, 30); if (settings.effects > 0) { p.bleeding = Math.min(1.7, (p.bleeding ?? 0) + .35); if (settings.effects >= 1) it.game.people.fx.drops(C, U.negate(), 6); } return; }
    it.dquat.slerp(it.quat, .16); P.set(...it.def.tip).applyQuaternion(it.dquat); it.dpos.copy(C).addScaledVector(U, o.depth).sub(P); it.show(it.dpos, it.dquat); it.stop = 0;
  },
  /** left in, it goes where they go */
  follow(it, dt, real) { const o = it.inn, p = o.p; if (p.state === 'gone' || p.shown === false || p.hits === 0 && o.t > .2) { it.inn = null; it.idle = 99; it.game.physics.put(it.body); return; } o.t += real; if (o.t > .1) o.depth = Math.max(o.depth, .07); this.seat(it, o); it.pos.copy(it.dpos); it.quat.copy(it.dquat); it.show(it.dpos, it.dquat); it.idle = 0; },
};
const R = q();
