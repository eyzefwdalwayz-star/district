// Somebody in a car: how they sit, hold the wheel, lean out with a gun, slump when they are hit, climb out, and what happens when you take hold of them and pull.
import * as THREE from 'three';
import { B } from './figure.js';
import { clamp, ease, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';
import { CAR } from '../vehicle/handling.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [A, C, D, E, P] = [v(), v(), v(), v(), v()], [Q, Q2, CQ] = [q(), q(), q()], EU = new THREE.Euler(), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const RIM = [.18, -.03, .55, .85];
const HIPS = [.38, .575, .3];
export class Aboard {
  constructor(p) { this.p = p; this.car = null; this.limp = 0; }
  get on() { return !!this.car; }
  get awake() { const p = this.p; return !!this.car && this.phase === 'in' && p.hp > 0 && !(p.asleep > 0); }
  get gunner() { return this.awake && this.i === 1 && this.p.foe.role === 'pistol'; }
  sit(car, i) { const p = this.p; this.car = car; this.i = i; this.sd = i ? 1 : -1; this.phase = 'in'; this.t = 0; this.limp = 0; this.lean = 0; this.tug = 0; this.idle = 0; this.told = false; this.burst = 0; this.gap = 1; this.quit = rnd(.35, 1.1); car.crew[i] = p; p.state = 'ride'; p.t = 0; p.free = true; p.restart(); p.poles.length = 0; this.pose(0); p.remember(); p.remember(); }
  free() { const c = this.car; if (c?.crew[this.i] === this.p) c.crew[this.i] = null; this.car = null; }
  reset() { this.free(); this.limp = 0; }
  door() { return this.car.doors[this.i ? 'R' : 'L']; }
  // ---------- a frame
  update(dt) {
    const p = this.p, c = this.car; if (!c) { p.state = 'up'; return; } this.t += dt; p.yaw = p.turnTo = c.move.yaw; p.speed = 0; if (this.phase === 'in') { this.mind(dt); if (p.state !== 'ride' || this.phase !== 'in') return; p.pos.set(this.sd * HIPS[0], 0, HIPS[2]).applyMatrix4(c.root.matrixWorld).setY(0); p.gy = p.people.ground(p.pos); for (const k in p.sp) p.sp[k].step(dt); this.pose(dt); } else if (this.phase === 'out') this.climb(dt); else this.dragged(dt);
  }
  mind(dt) {
    const p = this.p, c = this.car, g = p.game, pilot = c.pilot, H = g.body.head, out = p.hp <= 0 || p.asleep > 0; this.limp += ((out ? 1 : 0) - this.limp) * ease(out ? 4.5 : 2.5, dt);
    if (out) { if (!this.told) { this.told = true; for (const a of p.arms) a.goal = 0; if (p.foe.item) { if (this.lean > .5) p.foe.drop(.4); else p.foe.hide(); } p.foe.on = false; if (this.i === 0) pilot?.lost(true); } this.lean += (0 - this.lean) * ease(6, dt); if (p.hp <= 0 && c.speed < .5 && !p.grips.length && settings.cleanup && (this.idle += dt) > 26) { this.free(); p.vanish(); } return; }
    this.told = false; if (this.i === 0 && pilot?.mode === 'none') pilot.set('flee');
    const near = H.distanceTo(p.fig.wp[3]), gun = p.people.aimed(p), hunting = !!pilot?.hunting; (p.threatV ??= v()).copy(H); p.threat = p.threatV; if (p.grips.length) p.fear = 1;
    // a gun held on somebody in a car that stands still: hands up, foot off the gas
    this.hands = gun && settings.fear && c.speed < 2.6 && !(hunting && this.i) && near < 7 ? Math.min(1.8, (this.hands ?? 0) + dt * 5) : Math.max(0, (this.hands ?? 0) - dt); if (this.hands > .5) { p.fear = 1; if (!this.gave) { this.gave = true; p.people.voice.say(p, 'gasp', .8); } if (this.i === 0) pilot?.scared(dt); } else if (this.hands <= 0) this.gave = false;
    if (pilot?.over && c.speed < .9 || c.seated) { if ((this.quit -= dt) < 0 && !p.grips.length && this.hands < .5) return this.leave(); } else if (this.quit < .3) this.quit = rnd(.35, 1.1);
    if (this.i) this.shoot(dt, hunting && this.hands < .5); this.arms();
  }
  arms() {
    const p = this.p, now = p.game.time, set = (a, k, r = 7) => { if (a.grip) return; if (a.kind === 'wound' && a.goal && p.pain > .4 && !(this.i === 0 && a.s > 0)) return; if (a.kind !== k || !a.goal) p.arm(a, k, 1, r); a.until = now + .4; }, [L, R] = p.arms;
    if (this.hands > .5) { set(L, 'up', 9); set(R, 'up', 9); return; } if (this.i === 0) { set(L, 'rim'); set(R, 'rim'); return; } set(L, 'thigh', 5); set(R, this.lean > .15 || this.want ? 'window' : p.foe.item ? 'lap' : 'thigh', 8);
  }
  // ---------- the one with the gun
  shoot(dt, on) {
    const p = this.p, f = p.foe, c = this.car, H = p.game.body.head, pane = c.panes.R; this.want = false; if (!on) { this.lean += (0 - this.lean) * ease(5, dt); if (f.item && (this.idle += dt) > 4) { f.hide(); pane.want = 0; f.on = false; } return; }
    this.idle = 0; f.kind = 'pistol'; f.on = true; if (!f.item) { if ((this.dig = (this.dig ?? 0) + dt) > .7) { this.dig = 0; f.take(); } return; } pane.want = 1; f.seenAt.copy(H); f.lost = 0; A.copy(H).applyMatrix4(c.inv); const x = A.x - .8, z = A.z, d = f.d = Math.hypot(x, z), ang = Math.atan2(-z, x);
    if ((f.look = (f.look ?? 0) - dt) < 0) { f.look = .2; f.sees = f.open(p.fig.wp[3], H) || f.open(p.fig.wp[3], C.copy(H).setY(H.y - .4)); } const can = f.sees && x > .4 && Math.abs(ang) < 1.2 && d < 34 && (pane.gone || pane.down > .8) && p.daze < .7; this.want = can; this.lean += ((can ? 1 : 0) - this.lean) * ease(can ? 6 : 4, dt); f.aiming();
    if (f.rounds <= 0) { this.gap = Math.max(this.gap, 0); if (!this.rl) { this.rl = 2.3; p.game.sound.play('magout-pistol', p.fig.wp[B.haR], .6, 1, 1.4); } else if ((this.rl -= dt) < .6 && !this.in_) { this.in_ = true; p.game.sound.play('magin-pistol', p.fig.wp[B.haR], .7, 1, 1.4); } if (this.rl <= 0) { this.rl = 0; this.in_ = false; f.rounds = 9; } return; }
    if (!can || this.lean < .8 || p.pain > 1.1) { this.on_ = 0; return; } this.on_ = (this.on_ ?? 0) + dt; if ((this.gap -= dt) > 0) return; if (this.burst <= 0) this.burst = 1 + (Math.random() * 3.4 | 0); const n = f.rounds; f.fire(clamp(this.on_ / 3)); if (f.rounds === n) { this.gap = .6; return; } this.gap = --this.burst > 0 ? rnd(.22, .4) : rnd(.9, 2);
  }
  // ---------- hit
  jolt(k) { const s = this.p.sp, r = Math.min(2, k * .25); s.tx.v -= r * 1.6; s.hx.v -= r * 3; s.tz.v += rnd(-2, 2) * r; s.hz.v += rnd(-3, 3) * r; }
  /** a bullet found them in there */
  shot(h, z, dir, power, alive, first, loud) {
    const p = this.p, s = p.sp; A.copy(dir).applyQuaternion(Q.copy(this.car.root.quaternion).invert()); s.tx.v += A.z * power * 4; s.tz.v -= A.x * power * 3; s.hx.v += A.z * power * (z === 'head' ? 12 : 3); s.hz.v -= A.x * power * (z === 'head' ? 9 : 3); p.pain = Math.min(1.4, p.pain + .25 + power * .45); p.fear = 1; if (first) p.people.voice.say(p, alive ? 'hurt' : z === 'head' ? 'none' : 'out', loud); this.car.pilot?.attacked(2); if (alive && (z === 'hand' || z === 'arm') && h.bone % 2 && p.foe.item && Math.random() < .6) p.foe.drop(1);
    if (alive && !p.grips.length && (z === 'chest' || z === 'belly' || z === 'arm')) { const a = p.arms[this.i ? 0 : 0]; a.bone = h.bone; a.rest.copy(h.rest); a.n.copy(h.normal).applyQuaternion(Q.copy(p.fig.wq[h.bone]).invert()); if (h.bone !== B.elL && h.bone !== B.shL && h.bone !== B.haL) { p.arm(a, 'wound', rnd(2, 5), 8, .1); } }
  }
  struck(z, k, dir) {
    const p = this.p, s = p.sp; A.copy(dir).applyQuaternion(Q.copy(this.car.root.quaternion).invert()); s.hx.v += A.z * k * (z === 'head' ? 13 : 3); s.hz.v -= A.x * k * (z === 'head' ? 15 : 3); s.tz.v -= A.x * k * 4; p.pain = Math.min(1.4, p.pain + .3 * k); p.fear = 1; const hard = z === 'head' ? .55 : .12, was = p.asleep > 0; p.daze = Math.min(1.5, p.daze + k * hard); if (p.hp > 0 && !was) { p.people.voice.say(p, k > .5 ? 'hurt' : 'oof', .5 + .5 * k); } this.car.pilot?.attacked(1);
  }
  /** something that would knock a standing person over */
  fell(kind) { const p = this.p; this.jolt(4); if (kind === 'drop' && p.hp > 0 && !(p.asleep > 0)) { p.asleep = rnd(9, 14); p.people.voice.say(p, 'out', .5); } }
  // ---------- out of the car
  spot(x, z = .5) { return v().set(this.sd * x, 0, z).applyMatrix4(this.car.root.matrixWorld).setY(0); }
  leave() {
    const p = this.p, to = this.spot(1.62); if (!p.game.range.free(to, .25)) { this.quit = 1; if ((this.idle += 1) < 4) return; } this.hot = !!p.foe.role && (this.car.pilot.hunting || this.car.pilot.sore > 0 || this.car.pilot.angry > .5 || Math.random() < .4) && settings.foes !== 'off'; const d = this.door(); this.phase = 'out'; this.t = 0; this.to = to; d.open(); d.wide = true; d.v = Math.max(d.v, 3.6); p.capture(1); this.at0 = p.fig.at.clone(); this.car.crew[this.i] = null; if (this.i === 0) this.car.pilot.lost(false); p.pos.copy(to); p.gy = p.people.ground(to); p.yaw = p.turnTo = this.car.move.yaw - this.sd * 1.2; p.gait.place(p.pos, p.yaw); p.vel.set(0, 0, 0); p.shove.set(0, 0, 0); p.restart(); for (const a of p.arms) if (a.kind !== 'wound') a.goal = 0;
  }
  climb(dt) {
    const p = this.p, f = p.fig, T = 1.05, u = Math.min(1, this.t / T); p.yaw = p.turnTo = this.car.move.yaw - this.sd * 1.2; p.pose(dt); C.copy(f.at); p.mix(1 - smooth(.12, .9, u)); const s = smooth(.05, .72, u), up = smooth(.42, 1, u); f.at.set(this.at0.x + (C.x - this.at0.x) * s, 0, this.at0.z + (C.z - this.at0.z) * s); f.at.y = this.at0.y + (C.y - this.at0.y) * up; f.solve(); f.draw();
    if (u >= 1) { const hot = this.hot; this.free(); p.state = 'up'; p.t = 0; p.free = true; if (hot) p.foe.start(); else { p.foe.hide(); p.foe.on = false; if (!p.nerve.run()) p.wait = 1; } }
  }
  /** you have hold of them and pull. With the door open they come */
  pulled(g, dt) {
    const p = this.p, c = this.car; if (this.phase !== 'in') return; const to = A.copy(g.d).applyQuaternion(Q.copy(c.root.quaternion).invert()).x * this.sd, open = this.door().a > .5; this.haul = clamp(to * 2.2, 0, .7); if (!open || c.speed > 2.4 || to < .14) { this.tug = Math.max(0, this.tug - dt); return; } this.tug += dt * (p.hp <= 0 || p.asleep > 0 || p.daze > .5 ? 2 : 1); if (this.tug > .16) this.yank(g);
  }
  yank(g) {
    const p = this.p, c = this.car; this.phase = 'drag'; this.t = 0; this.at0 = p.fig.at.clone(); this.q0 = [0, 1, 2, 3].map(i => p.fig.q[i].clone()); this.to = this.spot(1.42, .42); this.lean0 = this.lean; c.crew[this.i] = null; if (this.i === 0) { c.pilot?.lost(false); c.pilot.angry = 1; } p.foe.hide(); g.h.input.buzz(.8, 90); p.game.sound.play('handful', g.now, .9, .8, 1); if (p.hp > 0 && !(p.asleep > 0)) p.people.voice.say(p, 'hurt', .8);
  }
  dragged(dt) {
    const p = this.p, f = p.fig, c = this.car, u = Math.min(1, this.t / .52), k = smooth(0, 1, u), sd = this.sd; this.drag = k; this.pose(dt); f.at.set(this.at0.x + (this.to.x - this.at0.x) * k, this.at0.y + .1 * Math.sin(Math.PI * k) - .1 * k, this.at0.z + (this.to.z - this.at0.z) * k); f.solve(); f.draw();
    if (u >= 1) { this.drag = 0; const alive = p.hp > 0, sleep = p.asleep; this.free(); p.state = 'up'; p.pos.copy(this.to); p.gy = p.people.ground(this.to); p.gait.place(p.pos, p.yaw); p.rag.through = c.what; p.hurtAt = null; p.t = 2; const mad = alive && !!p.foe.role && Math.random() < .55; p.fall(alive && !(sleep > 0) ? 'trip' : 'drop'); p.asleep = sleep; if (alive) { p.floorT = Math.max(1.6, p.floorT * .6); p.foe.on = mad; if (mad) { p.foe.kind = 'fists'; p.foe.lost = 0; } else { p.fear = 1; } } }
  }
  // ---------- the pose
  pose(dt) {
    const p = this.p, f = p.fig, c = this.car, m = c.move, s = p.sp, R = p.look.rest, time = p.game.time + p.phase, sd = this.sd, L = this.limp, w = 1 - L, br = Math.sin(time * 1.6), drag = this.phase === 'drag' ? this.drag ?? 0 : 0, sc = p.hipY / .98; CQ.copy(c.root.quaternion); p.dt = dt;
    this.sx = (this.sx ?? 0) + (clamp(m.u * m.r * .016, -.16, .16) - (this.sx ?? 0)) * ease(5, dt); this.sz = (this.sz ?? 0) + (clamp(m.a * .012, -.13, .1) - (this.sz ?? 0)) * ease(5, dt); const haul = p.grips.length ? this.haul ?? 0 : 0; this.hl = (this.hl ?? 0) + (haul - (this.hl ?? 0)) * ease(9, dt); const out = this.hl * sd, le = smooth(0, 1, this.lean);
    f.turn.copy(CQ); f.at.set(sd * HIPS[0] + le * .1, Math.max(.5, Math.min(HIPS[1] * (.55 + .45 * sc), 1.462 - (R[3].y + .285 - R[0].y) * .955)), HIPS[2] - (this.i ? 0 : .09 * (1 - drag))).applyMatrix4(c.root.matrixWorld); f.q[0].setFromEuler(EU.set((this.i ? .33 : .22) + s.tx.x * .12 - .1 * L, -.25 * le, -this.sx * .25 - out * .35 - drag * sd * .95, 'YXZ')); f.joint(0);
    const px = (this.i ? -.02 : -.13) + this.sz + s.tx.x * .8 + br * .012 - .78 * L - .17 * le, py = s.ty.x * .8 - .62 * le, pz = -this.sx + s.tz.x * .8 - out * .75 - .2 * le + L * (sd * -.12 + this.sx) - drag * sd * .35; for (const i of [1, 2]) { f.q[i].setFromEuler(EU.set(px * .5, py * .5, pz * .5, 'YXZ')); f.joint(i); }
    // the head keeps level with the road, and looks at it, or at you
    let y = 0, a = 0; const T = p.threat, see = this.i ? c.pilot?.hunting || p.dist < 7 : p.fear > .4 || Math.sin(time * .7) > .75 && p.dist < 14; if (this.i === 0) y = clamp((c.pilot?.turn ?? 0) * 1.1, -.6, .6); if (see && T) { A.copy(T).sub(f.wp[3]).applyQuaternion(Q.copy(CQ).invert()); y = clamp(Math.atan2(-A.x, -A.z), -1.45, 1.45); a = clamp(Math.atan2(A.y, Math.hypot(A.x, A.z)), -.5, .5); if (this.i === 0 && c.speed > 2) y *= .55; } const [ey, ep] = p.eyes; ey.w = ep.w = 9; p.gz = ey.step(dt, y); p.gp = ep.step(dt, a); Q.copy(CQ).multiply(Q2.setFromEuler(EU.set(p.gp - .03, p.gz, -this.sx * .4, 'YXZ'))); Q2.copy(f.wq[2]).invert().multiply(Q); f.q[3].identity().slerp(Q2, .9 * w).multiply(Q.setFromEuler(EU.set(s.hx.x - .55 * L, s.hy.x + sd * .3 * L, s.hz.x + sd * .2 * L))); f.joint(3);
    this.legs(dt, drag); for (const a of p.arms) { const i = a.s < 0 ? 0 : 1, sh = B.shL + i, el = B.elL + i, ha = B.haL + i; f.q[sh].setFromEuler(EU.set(.5 + .35 * L + s['a' + (i ? 'R' : 'L')].x * .4, 0, a.s * (.14 + .4 * drag))); f.q[el].setFromEuler(EU.set(.9 - .55 * L + s['e' + (i ? 'R' : 'L')].x * .3, a.s * -.1, 0)); f.q[ha].setFromEuler(EU.set(.1, 0, 0)); f.joint(sh); f.joint(el); f.joint(ha); p.armDo(a, dt, sh, el, ha); p.armHeld(a, dt); }
    if (dt > 0) for (let i = 0; i < 10; i++) p.flow[i].step(f.q[i], dt); f.solve(); this.legs(dt, drag); f.draw();
  }
  /** feet on the pedals, knees up */
  legs(dt, drag) {
    const p = this.p, f = p.fig, c = this.car; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, hip = B.hipL + i, foot = B.footL + i, press = this.i ? 0 : i ? Math.max(c.gas, c.brake) : 0; f.joint(hip); A.set(this.sd * HIPS[0] + (i ? .1 : -.12) + drag * this.sd * .5, .17 + .1 * drag, -.48 - .03 * press + (this.i && i ? .08 : 0) + drag * .2).applyMatrix4(c.root.matrixWorld); D.set(s * .16, 1, -.55).applyQuaternion(CQ); p.bend(hip, B.kneeL + i, foot, A, D, -1, p.legA, p.legB); f.joint(foot); f.setWorld(foot, Q.copy(CQ).multiply(Q2.setFromEuler(EU.set(.42 - .22 * press, -s * .1, 0, 'YXZ')))); }
  }
  /** what hands do in a car. Pt = where the palm goes, Nw = away from what it touches */
  reach(a, Pt, Nw, pole) {
    const p = this.p, f = p.fig, c = this.car, R = p.look.rest, k = a.kind; if (!c) return false;
    if (k === 'rim') { const w = c.wheel.root, t = c.wheel.turn, n = clamp(t, -.8, .8), g = (a.s < 0 ? Math.PI - .3 : .3) + n; Pt.set(Math.cos(g) * RIM[0], Math.sin(g) * RIM[0], RIM[1]).applyMatrix4(w.matrixWorld); Nw.set(Math.cos(g) * RIM[2], Math.sin(g) * RIM[2], RIM[3]).transformDirection(w.matrixWorld); pole.set(a.s * .75, -.9, .2); return true; }
    if (k === 'thigh' || k === 'lap') { const i = B.hipL + (a.s < 0 ? 0 : 1), r = p.look.seg[i].r; f.toWorld(i, E.set(R[i].x - a.s * .01, R[i].y - p.legA * (k === 'lap' ? .5 : .68), R[i].z - r * .95), Pt); Nw.set(0, .1, -1).applyQuaternion(f.wq[i]).normalize(); if (k === 'lap') { Nw.set(a.s, .3, 0).applyQuaternion(CQ).normalize(); Pt.y += .04; p.foe.turn(a, D.set(-.25, -.2, -1).normalize().applyQuaternion(CQ), 0); } pole.set(a.s * .8, -.4, .7); return true; }
    if (k === 'window') { const d = p.foe.aimDir; Pt.set(.74, 1.1, .02).applyMatrix4(c.root.matrixWorld).addScaledVector(d, .2); Nw.crossVectors(d, D.set(0, 1, 0)).normalize(); p.foe.turn(a, d, 0); pole.set(.35, -1, .3); return true; }
    return false;
  }
}
