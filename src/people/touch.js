// The player's hands on other people. A hand stops at the skin instead of going through it; a fist lands, an open palm pushes, and a closed hand holds on.
import * as THREE from 'three';
import { B } from './figure.js';
import { PART_OF } from './ragdoll.js';
import { strike, press, pull, flinch, ZONE, weight } from './blow.js';
import { FREE, palmPoint } from '../xr/frames.js';
import { clamp, ease, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';
import { clash } from './clash.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [A, C, D, E, P, U, W, N] = Array.from({ length: 8 }, v), [Q, Q2] = [q(), q()], M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), S = v(), ONE = v().set(1, 1, 1);
// the points of a hand that meet things, and how thick it is there
const SPOTS = [['middle-finger-phalanx-proximal', .02], ['index-finger-phalanx-proximal', .018], ['pinky-finger-phalanx-proximal', .016], ['middle-finger-tip', .011], ['index-finger-tip', .011], ['pinky-finger-tip', .01], ['thumb-tip', .012], ['middle-finger-phalanx-intermediate', .014], ['wrist', .03]];
const feel = () => ({ d: 0, bone: 0, n: v(), rest: v() });
const ARM = b => b >= B.elL && b <= B.haR;
export class Touch {
  constructor(people) { this.people = people; this.game = people.game; this.sides = Object.fromEntries(['left', 'right'].map(s => [s, { side: s, at: v(), raw: v(), quat: q(), off: v(), shown: v(), on: false, pts: Array.from({ length: SPOTS.length + 3 }, () => ({ l: v(), r: 0, w: v(), was: v(), vel: v() })), n: 0, touching: 0, cool: 0, ghost: 0, hold: null, close: 0, hit: feel(), swing: 0, last: v() }])); this.f = feel(); this.best = feel(); this.reach = []; this.palm = v(); }
  // ---------- every frame, after the people have moved
  update(dt) {
    const g = this.game, real = Math.max(.004, g.realDt || dt), head = g.body.head; for (const s of ['left', 'right']) this.side(this.sides[s], g.hands[s], dt, real, head); clash.update(this.people, dt, real, head);
    // two bodies never share one place: walking into somebody, or pulling them close, moves them and not the player
    if (g.renderer.xr.isPresenting || this.solid) for (const p of this.people.on) { if (!p.up) continue; A.set(p.pos.x - head.x, 0, p.pos.z - head.z); const d = A.length(), room = (p.lockon.lock ? .07 : .25) + p.look.seg[B.chest].r * .85; if (d >= room || d < .01) continue; A.divideScalar(d); const into = -(p.shove.x + p.vel.x) * A.x - (p.shove.z + p.vel.z) * A.z; if (into > 0) p.shove.addScaledVector(A, into); p.pos.addScaledVector(A, (room - d) * ease(13, dt)); }
  }
  side(o, h, dt, real, head) {
    const i = h?.input; if (!i?.on || h.held?.kind === 'melee' || this.game.car?.seated) { if (o.hold) this.release(o); if (o.w) { o.w.nudge = null; o.w = null; } o.on = false; o.off.set(0, 0, 0); return; } M.copy(i.matrix).multiply(FREE[o.side]); M.decompose(o.raw, o.quat, S); if (o.hold) { this.keep(o, h, dt, real, head); return; }
    // where the parts of the hand are, and how fast
    const J = h.model, F = J.flip.matrix, fresh = !o.on || o.raw.distanceTo(o.last) > .5; let n = 0; const add = (local, r) => { const t = o.pts[n++]; t.l.copy(local); t.r = r; }; for (const [name, r] of SPOTS) add(A.setFromMatrixPosition(J.joints[J.rig.index(name)]).applyMatrix4(F), r); const w = h.held?.kind === 'weapon' && h.held.hand('main') === h ? h.held : null; if (o.w && o.w !== w) { o.w.nudge = null; o.w = null; } o.gun = !!w; if (w) { M2.copy(M).invert(); w.muzzle(P); w.line(P, D); if (o.w) P.sub(o.w.nudge); add(A.copy(P).addScaledVector(D, -.01).applyMatrix4(M2), .016); add(A.copy(P).addScaledVector(D, -.1).applyMatrix4(M2), .02); if (w.at.butt) { A.copy(w.at.butt).applyMatrix4(w.root.matrixWorld); if (o.w) A.sub(o.w.nudge); add(E.copy(A).applyMatrix4(M2), .02); } }
    o.n = n; for (let k = 0; k < n; k++) { const t = o.pts[k]; t.w.copy(t.l).applyQuaternion(o.quat).add(o.raw); if (fresh) t.vel.set(0, 0, 0); else t.vel.lerp(A.subVectors(t.w, t.was).divideScalar(real), .62); t.was.copy(t.w); } o.last.copy(o.raw); if (fresh) { o.at.copy(o.raw); o.off.set(0, 0, 0); } o.on = true; o.cool -= real; o.ghost -= real; const fist = i.grip.v > .5 || !!h.held, tip = o.pts[0], speed = tip.vel.length();
    // an arm through the air
    if ((o.swing -= real) < 0 && speed > 4.6 && fist) { o.swing = .45; this.game.sound.play('swing', tip.w, Math.min(.32, (speed - 3.6) * .07), .85 + speed * .035, .6); }
    const reach = this.reach; reach.length = 0; for (const p of this.people.on) { if (p.state === 'gone' || !p.shown && p.shown !== undefined) continue; const t = p.fig.wp[1].distanceTo(o.raw); if (t < 1.45) { reach.push(p); p.look.shell(); if (t < 1.1 && speed > 2.1 && p.up) { A.subVectors(p.fig.wp[B.head], tip.w); A.y += .1; const d = A.length(); if (d > .16 && d < .75 && d / speed > .13 /* a really fast fist is there before they can move */ && A.dot(tip.vel) / d > speed * .82) flinch(p, head, clamp(speed / 4, .5, 1.2)); } } }
    let near = 9, hit = null, who = null, spot = 0; if (reach.length && o.ghost <= 0) {
      // the hand you see follows your own in small steps, and every step ends outside the body
      C.copy(o.at); D.subVectors(o.raw, C); const steps = Math.min(16, Math.max(1, Math.ceil(D.length() / .016))); D.divideScalar(steps); for (let s = 0; s < steps; s++) { W.copy(C); C.add(D); let met = false; for (let turn = 0; turn < 2; turn++) { let deep = 0, whom = null, which = 0; for (const p of reach) for (let k = 0; k < n; k++) { const t = o.pts[k]; P.copy(t.l).applyQuaternion(o.quat).add(C); const f = p.fig.near(P, turn || s < steps - 1 ? t.r : .14, this.f); if (!f) continue; if (k < 3) near = Math.min(near, f.d); const e = t.r - f.d; if (e > deep) { deep = e; whom = p; which = k; const b = this.best; b.d = f.d; b.bone = f.bone; b.n.copy(f.n); b.rest.copy(f.rest); U.copy(P); } } if (!whom) break; met = true; C.addScaledVector(this.best.n, Math.min(deep, .06)); if (!hit) { hit = o.hit; Object.assign(hit, { d: this.best.d, bone: this.best.bone }); hit.n.copy(this.best.n); hit.rest.copy(this.best.rest); (hit.point ??= v()).copy(U).addScaledVector(this.best.n, -Math.max(0, this.best.d)); who = whom; spot = which; } } if (met) { /* it grips where it landed: only a push along the skin that is stronger than the push into it makes it slide */ const n = this.best.n, deep = E.subVectors(C, o.raw).dot(n), most = Math.max(0, deep) * (fist ? 1.5 : 1.1); W.sub(o.raw).addScaledVector(n, -W.dot(n)); if (W.length() > most) W.setLength(most); C.copy(o.raw).addScaledVector(n, deep).add(W); } }
      o.at.copy(C); o.off.subVectors(C, o.raw); if (o.off.length() > .62) { o.ghost = .35; o.at.copy(o.raw); o.off.set(0, 0, 0); hit = null; }
    } else { o.at.copy(o.raw); o.off.set(0, 0, 0); } o.brawl = Math.max(0, (o.brawl ?? 0) - real); if (reach.length && speed > 2.2) o.brawl = 5; o.fight = reach.length > 0 || o.brawl > 0; o.close += ((near < .16 && !fist ? 1 : 0) - o.close) * ease(12, real);
    if (hit) this.meet(o, h, who, hit, o.pts[spot], fist, dt, real, head); else o.touching = Math.max(0, o.touching - real);
    // the shown hand comes back smoothly
    if (o.off.lengthSq() > o.shown.lengthSq()) o.shown.copy(o.off); else o.shown.lerp(o.off, ease(24, real)); if (w) { (w.nudge ??= v()).copy(o.shown); o.w = w; }
  }
  /** skin on skin */
  meet(o, h, p, f, t, fist, dt, real, head) {
    if (ZONE[f.bone] === 'chest' && f.rest.y > p.look.rest[B.head].y - .035) f.bone = B.head; // the neck and what is under the jaw
    const vel = t.vel, into = N.copy(f.n).negate(), speed = vel.length(), vn = vel.dot(into), first = o.touching <= 0, eff = Math.max(0, .38 * speed + .62 * vn), z = ZONE[f.bone]; o.since = first ? 0 : (o.since ?? 0) + real; if (first) o.done = false; /* a hand that brushes on before it lands still counts, once */ if (vn > .15 || o.off.length() > .01) o.touching = .07; const at = { bone: f.bone, point: f.point, normal: f.n, rest: f.rest };
    if (o.cool <= 0 && !o.done && o.since < .09 && (fist ? eff > 1.45 : eff > 2.4 && (z === 'head' || z === 'arm' && speed > 4))) {
      o.cool = .17; o.done = true; const slap = !fist, k = clamp((eff - .95) / 5, .07, 1) * (o.gun ? 1.3 : 1); W.copy(vel).normalize().multiplyScalar(.75).addScaledVector(into, .45).normalize(); strike(p, at, W, k, slap ? 'slap' : o.gun ? 'gun' : 'fist', head); this.sound(p, f.point, k, z, slap); if (o.gun) { this.game.sound.play('whip', f.point, .3 + .55 * k, 1, 1.8); if (z === 'head' && k > .4) clash.gash(this, p, at, W, k); } this.mark(p, at, W, k, z, slap); h.input.thump(.45 + .6 * k, 30 + 45 * k); return;
    }
    // a push: the body is brought up to the speed of the hand, as far as its weight lets it
    A.copy(into); A.addScaledVector(vel, .12 / Math.max(.4, speed)).normalize(); const own = p.up ? p.shove.x * A.x + p.shove.z * A.z + p.vel.x * A.x + p.vel.z * A.z : 0, by = Math.max(0, vel.dot(A)) + Math.min(.3, o.off.length()) * 5.5 - own; if (by <= .02) return;
    if (first && by > .9 && !fist && o.cool <= 0) { o.cool = .3; this.game.sound.play('shove', f.point, Math.min(.75, by * .2), 1.05 - weight(p) * .06, 1.2); h.input.buzz(Math.min(.8, .2 + by * .16), 26); if (by > 1.7) p.people.voice.say(p, by > 2.8 ? 'effort' : 'breath', Math.min(1, by * .25)); } else if (real > 0 && by > .35 && (o.rub = (o.rub ?? 0) - real) < 0) { o.rub = .07; h.input.buzz(Math.min(.35, .05 + by * .07), 12); }
    const add = press(p, at, A, by, dt, head); p.nerve.touched(add, by, head);
  }
  sound(p, at, k, z, slap) {
    const s = this.game.sound, big = p.rag.kg > 95 ? .92 : 1; if (slap) return s.play('slap', at, .4 + .5 * k, 1.04, 1.4); const head = z === 'head', limb = z === 'arm' || z === 'hand' || z === 'shin' || z === 'foot';
    // a tap, a proper one, and one with everything behind it are three different sounds, not one at three volumes
    if (k < .34 || limb) return s.play(head ? 'punch-head' : 'punch-body', at, .4 + .75 * k, (head ? 1.12 : 1.08) * big, 1.8); s.play(head ? 'smack-head' : 'smack-body', at, .62 + .38 * k, (1.05 - .09 * k) * big, 2.2);
  }
  /** cloth jumps; and with blood on, a face that has had enough bleeds a little from the nose */
  mark(p, h, dir, k, z, slap) {
    const F = this.game.fx, r = x => (Math.random() - .5) * x; if (z !== 'head' && z !== 'hand' && k > .2) for (let i = 0; i < 3; i++) F.puff({ p: h.point, v: P.copy(h.normal).multiplyScalar(.3 + Math.random() * .7).add(E.set(r(.5), r(.5) + .1, r(.5))), life: .3 + Math.random() * .3, s0: .014, s1: .05 + .06 * k * Math.random(), c: [.62, .6, .57], glow: .16, solid: .16, kind: 0, drag: 6, curl: .1 });
    if (z === 'head' && k > .4) for (let i = 0; i < 3 + 7 * k; i++) { E.copy(dir).multiplyScalar(.7 + Math.random() * 2.2 * k).add(P.set(r(1.3), .25 + r(1.1), r(1.3))); F.puff({ p: h.point, v: E, dir: E, life: .22 + Math.random() * .2, s0: .0011 + Math.random() * .0012, c: [.8, .82, .84], glow: .5, solid: .55, kind: 3, g: 9.8, drag: 1.4 }); }
    if (z !== 'head' || slap || settings.effects <= 0) return; p.face = (p.face ?? 0) + k; if (p.face < 1 || p.nose || k < .3) return; const f = p.fig, R = p.look.rest[B.head], look = f.cast(f.toWorld(B.head, E.set(0, R.y + .135, R.z - .5), A).clone(), C.set(0, 0, 1).applyQuaternion(f.wq[B.head]), .5); if (!look || look.bone !== B.head) return; p.nose = true; f.mark(look.rest.setX(.012), .0085, .012, .03, 0, look.bone, look.normal); if (settings.effects >= 1) { const b = this.people.fx; for (let i = 0; i < 4; i++) { E.copy(dir).multiplyScalar(.8 + Math.random() * 1.4).add(P.set(r(1), .3 + r(.8), r(1))); F.puff({ p: look.point, v: E, dir: E, life: .35 + Math.random() * .2, s0: .0026, c: [.3, .022, .02], glow: .55, solid: .95, kind: 3, g: 9.8, drag: .8 }); } b.spots.push({ t: .5, p: look.point.clone().addScaledVector(dir, .3).add(P.set(r(.3), 0, r(.3))), s: .014 + .014 * Math.random() }); }
  }
  // ---------- holding on
  /** is there somebody under this hand to take hold of? */
  grab(h) {
    const o = this.sides[h.side]; if (!o.on || o.hold || h.held) return false; if (o.pts[0].vel.length() > 1.5) return false; let best = null, d = 0; for (const p of this.people.on) { if (p.state === 'gone' || p.fig.wp[1].distanceTo(o.raw) > 1.45) continue; for (const [name, x] of [['palm', 0], ['middle-finger-phalanx-proximal', .012]]) { if (x) P.copy(o.pts[0].l).applyQuaternion(o.quat).add(o.at); else P.copy(palmPoint(h.input.matrix, h.side, E)).add(o.off); const low = p.state === 'down' ? .15 : .075, n = p.fig.near(P, low + .035, this.f), arm = n && p.state === 'down' && !ARM(n.bone) && p.fig.near(P, Math.max(0, n.d) + .1, this.f2 ??= { n: v(), rest: v() }, ARM), f = arm || n; /* bending down to somebody on the floor needs more room, and an arm that lies there is what you mean */ const e = f && f.d - x - low - (p.state === 'down' && ARM(f.bone) ? .12 : 0); if (f && f.d - x - low < 0 && e < d) { d = e; best = p; const b = this.best; b.d = f.d; b.bone = f.bone; b.n.copy(f.n); b.rest.copy(f.rest); U.copy(P).addScaledVector(f.n, -f.d); } } } if (!best) return false;
    const p = best, b = this.best, f = p.fig, g = o.hold = { o, h, p, bone: b.bone, rest: b.rest.clone(), rel: new THREE.Matrix4(), l0: v(), mine: v(), target: U.clone(), now: U.clone(), t: 0, d: v(), wrist: v(), limb: b.bone >= B.shL && b.bone <= B.haR, up: b.n.clone(), slack: 0 }; if (g.bone === B.haL || g.bone === B.haR) g.bone -= 2; if (g.bone === B.footL || g.bone === B.footR) g.bone -= 2;
    // the palm settles on the cloth, however far off it was
    A.copy(o.at).addScaledVector(b.n, -(b.d - .012)); M.compose(A, o.quat, ONE); M2.compose(f.wp[g.bone], f.wq[g.bone], ONE).invert(); g.rel.multiplyMatrices(M2, M); g.l0.copy(U).applyMatrix4(M2); g.mine.copy(U).applyMatrix4(M2.copy(M).invert()); p.grips.push(g); if (g.limb) p.arms[(g.bone - B.shL) % 2].grip = g; h.body = g; h.start(); this.game.sound.play('handful', U, .6, weight(p) > 1.3 ? .92 : 1.04, 1); h.input.buzz(.4, 22); p.nerve.grabbed(g); if (p.state === 'down') p.rag.tug(g); return true;
  }
  release(o, slip) { const g = o.hold ?? o; if (!g.p) return; const p = g.p, i = p.grips.indexOf(g); if (i >= 0) p.grips.splice(i, 1); for (const a of p.arms) if (a.grip === g) a.grip = null; const s = g.o; s.hold = null; s.on = false; s.off.set(0, 0, 0); s.shown.set(0, 0, 0); s.ghost = slip ? .12 : 0; g.h.body = null; g.h.start(); if (slip) { this.game.sound.play('handful', g.now, .7, 1.15, 1); g.h.input.buzz(.7, 40); } else p.lockon.released(g); if (p.lockon.lock === g) p.lockon.end(); p.nerve.freed(slip); }
  /** nobody keeps hold of somebody who is not there any more */
  forget(p) { while (p.grips.length) this.release(p.grips[0]); }
  keep(o, h, dt, real, head) {
    const g = o.hold, p = g.p, f = p.fig; if (p.state === 'gone' || p.shown === false) return this.release(o); M2.compose(f.wp[g.bone], f.wq[g.bone], ONE); g.now.copy(g.l0).applyMatrix4(M2); M.compose(o.raw, o.quat, ONE); E.copy(g.target); g.target.copy(g.mine).applyMatrix4(M); g.t += dt; (g.vel ??= v()).lerp(A.subVectors(g.target, E).divideScalar(real), g.t < .05 ? 0 : .5); g.d.subVectors(g.target, g.now); g.speed = g.vel.length(); g.wrist.copy(this.matrix(g, M2) && S.setFromMatrixPosition(M2)); const lock = p.lockon.lock ? .4 : 0, far = Math.max(0, g.d.length() - lock);
    // letting go happens by itself when the hand is much further away than the body can follow
    const seat = p.state === 'ride'; g.slack = far > (p.state === 'down' ? .5 : seat ? .6 : .46) ? g.slack + real : 0; if (g.slack > (p.state === 'rise' ? .5 : seat ? .3 : .06) || far > (seat ? 1.1 : .85)) return this.release(o, true); if ((o.rub = (o.rub ?? 0) - real) < 0 && far > .05) { o.rub = .06; h.input.buzz(Math.min(.5, far * 1.3), 14); }
    if (p.state === 'up' && p.lockon.lock) { /* the whole body goes where you go */ } else if (p.state === 'up') { A.copy(g.d); if (g.limb && g.bone > B.shR) { /* the arm comes first; the body follows when it is straight */ const sh = f.wp[B.shL + (g.bone - B.shL) % 2], long = (p.armA + A.copy(g.l0).length()) * .97; A.subVectors(g.target, sh); const l = A.length(); if (l > long) A.multiplyScalar((l - long) / l); else A.set(0, 0, 0); } pull(p, g, A, dt, g.speed); } else if (p.state === 'kneel' || p.state === 'sit') { if (far > .2) { p.push = null; p.fall(p.state === 'kneel' ? 'slump' : 'trip'); } }
    else if (p.state === 'ride') p.aboard.pulled(g, dt);
    else if (p.state === 'rise') { /* the pull brings them this way as long as their feet are not set */ const u = p.t / p.riseT, k = ease(4.5, dt) * (1 - smooth(.45, .75, u)); A.set(g.d.x, 0, g.d.z).multiplyScalar(k); p.pos.add(A); p.from0.add(A); for (const o of p.gait.feet) o.p.add(A); }
    else if (p.state === 'down' && p.hp > 0 && !p.asleep && settings.recover && g.limb && p.t > 1 && g.now.y - p.gy > .62) { /* a hand up */ p.floorT = 0; p.helped = true; p.getUp(); }
  }
  matrix(g, out) { const f = g.p.fig; return out.compose(f.wp[g.bone], f.wq[g.bone], ONE).multiply(g.rel); }
}
