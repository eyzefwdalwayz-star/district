// What a hold can turn into: somebody held from behind stands between you and the room, can be choked out, spun round, relieved of what is in their hand, and thrown into things.
import * as THREE from 'three';
import { B } from './figure.js';
import { knockOut, strike, weight } from './blow.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), [A, C, D] = [v(), v(), v()], Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), ONE = v().set(1, 1, 1), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Grapple {
  constructor(p) { this.p = p; this.reset(); }
  reset() { this.lock = null; this.choke = 0; this.turn = 0; this.air = 0; this.held = 0; this.flew ??= v(); this.next = 1; this.gave = false; }
  /** a hand up by the head or on the shoulders, and you are behind them */
  behind() { const p = this.p, H = p.game.body.head; A.copy(H).sub(p.pos).setY(0); const d = A.length(); return d < .95 && Math.abs(wrap(Math.atan2(-A.x, -A.z) - p.yaw)) > 1.75; }
  high(g) { const p = this.p; return g.bone === B.head || g.bone === B.shL || g.bone === B.shR || g.bone === B.chest && g.rest.y > p.look.rest[B.chest].y - .02; }
  /** every frame somebody has hold of them. true = they are held for real and do not decide anything themselves */
  update(dt, gun) {
    const p = this.p, G = p.grips, H = p.game.body.head, now = p.game.time; this.held = now;
    for (const g of G) this.disarm(g, dt); if (!p.grips.length) return false;
    // swung round by the arm or the shoulder until their back is to you
    if (!this.lock && this.turn <= 0) for (const g of G) { if (!(g.limb || this.high(g)) || g.t < .12 || p.helped || p.t < 1.2) continue; A.copy(p.pos).sub(H).setY(0).normalize(); D.set(-A.z, 0, A.x); const side = g.vel.dot(D); if (Math.abs(side) > 1.15 && g.d.length() > .05) { this.turn = .75; this.way = Math.sign(side); p.sp.ty.v -= this.way * 5; p.balance += .22 / weight(p); p.people.voice.say(p, 'gasp', .6); g.h.input.buzz(.5, 40); break; } }
    if (this.turn > 0) { this.turn -= dt; A.copy(p.pos).sub(H).setY(0); p.turnTo = Math.atan2(-A.x, -A.z); this.spinning = true; } else this.spinning = false;
    const g = G.find(g => this.high(g)); if (!this.lock && g && g.t > .1 && this.behind()) this.start(g); if (this.lock && (!G.includes(this.lock) || !this.near())) this.end(); return this.lock ? this.keep(dt, gun) : false;
  }
  near() { const p = this.p, H = p.game.body.head; return Math.hypot(H.x - p.pos.x, H.z - p.pos.z) < 1.15; }
  start(g) { const p = this.p, f = p.fig, R = p.look.rest, sd = g.o.side === 'left' ? -1 : 1; this.lock = g; this.turn = 0;
    // the arm goes round the neck: over the near shoulder, across the throat, the hand on the far side
    M.compose(f.wp[g.bone], f.wq[g.bone], ONE).multiply(g.rel); M2.compose(f.wp[B.chest], f.wq[B.chest], ONE).invert(); g.rel0 = new THREE.Matrix4().multiplyMatrices(M2, M); g.bone = B.chest; g.limb = false; for (const a of p.arms) if (a.grip === g) a.grip = null; const r = p.look.seg[B.chest].r; g.rel1 = new THREE.Matrix4(); const back = v().set(0, 0, -1), z = v().set(sd, 0, -.25).normalize(), y = back.clone().addScaledVector(z, -back.dot(z)).normalize(), x = v().crossVectors(y, z); g.rel1.makeBasis(x, y, z); g.rel1.setPosition(v().set(sd * .02, R[B.head].y - .055 - R[B.chest].y, -(r * .55 + .055) - (R[B.chest].z - R[B.head].z))); this.wrap = 0; this.choke = 0; this.next = rnd(1.2, 2.4); p.nerve.mode = null; p.away = null; this.on = 0; g.h.input.buzz(.7, 60); p.game.sound.play('handful', g.now, .8, .85, 1); p.people.voice.say(p, 'gasp', .9); p.foe.drop(.8); if (p.foe.on) p.foe.stop(.5); }
  end() { this.lock = null; this.choke = 0; }
  /** the hand slides from where it took hold to where it belongs */
  slide(g, dt) { if (this.wrap >= 1) return; this.wrap = Math.min(1, this.wrap + dt * 3.4); const k = this.wrap * this.wrap * (3 - 2 * this.wrap); g.rel0.decompose(A, Q, C); g.rel1.decompose(D, Q2, C); g.rel.compose(A.lerp(D, k), Q.slerp(Q2, k), ONE); }
  /** pulled in against your chest, going where you go */
  keep(dt, gun) {
    const p = this.p, g = this.lock, G = p.game, H = G.body.head, m = weight(p), now = G.time, s = p.sp, side = g.o.side === 'left' ? -1 : 1; this.on = Math.min(1, this.on + dt * 3); this.slide(g, dt); /* with your arms full, your whole body turns with your head */ const he = G.headM.elements, look = Math.atan2(he[8], he[10]); if (Math.hypot(he[8], he[10]) > .3) G.body.yaw += wrap(look - G.body.yaw) * ease(3.5, G.realDt || dt); (p.threatV ??= v()).copy(H); p.threat = p.threatV; p.fear = 1; p.lookT = 9; p.turnTo = G.body.yaw; p.foe.duck += (.3 - p.foe.duck) * ease(6, dt);
    // a little to the side of the arm that holds them, so the other hand has room to aim
    const r = p.look.seg[B.chest].r; A.copy(G.body.fwd).multiplyScalar(.13 + r * .9); A.addScaledVector(D.set(-G.body.fwd.z, 0, G.body.fwd.x), side * .08).add(H).sub(p.pos).setY(0); const d = A.length(); A.multiplyScalar(Math.min(3.4, d * 9) / (d || 1)); const e = ease(13 / m, dt) * this.on; p.shove.x += (A.x - p.shove.x - p.vel.x) * e; p.shove.z += (A.z - p.shove.z - p.vel.z) * e; p.vel.multiplyScalar(1 - ease(9, dt)); s.tx.v += 3.4 * dt * this.on * 6; s.hx.v += 1.2 * dt * 6;
    // hands on the arm that holds them
    for (const a of p.arms) { if (a.grip) continue; if (gun) { if (a.kind !== 'up' || !a.goal) p.arm(a, 'up', 1, 7); } else if (this.on > .4 && p.daze < .8) { if (a.kind !== 'off' || !a.goal) p.arm(a, 'off', 1, 9); a.on = p.grips.indexOf(g); } a.until = now + .3; }
    // the squeeze
    const pull = g.h.input.trigger?.v ?? 0; if (pull > .55) { this.choke += dt * (.35 + .65 * pull) / Math.sqrt(m); if ((this.tick = (this.tick ?? 0) - dt) < 0) { this.tick = .34; g.h.input.buzz(.25 + .1 * this.choke, 40); } if (!this.said) { this.said = true; p.people.voice.say(p, 'effort', .8); } p.daze = Math.max(p.daze, Math.min(.85, this.choke * .2)); if (this.choke > 1.6 && Math.random() < dt * 1.3) p.people.voice.say(p, 'breath', .7); if (this.choke > 4.1) { this.end(); for (const o of [...p.grips]) if (o !== g) p.people.touch.release(o.o); p.people.touch.release(g.o); knockOut(p); return true; } } else { this.choke = Math.max(0, this.choke - dt * .7); this.said = false; }
    // they try to get out: harder at first, not at all with a barrel against them
    if (!gun && (this.next -= dt) < 0) { const k = (.75 + .6 * p.nerve.bold) * (1 - p.daze); this.next = rnd(1.1, 2.6); const sd = Math.random() < .5 ? 1 : -1; s.ty.v += sd * 6 * k; s.tz.v += rnd(-3, 3) * k; s.dip.v += .9 * k; s.hz.v += sd * 2 * k; p.shove.addScaledVector(D.set(-Math.cos(p.yaw), 0, Math.sin(p.yaw)), sd * .8 * k); p.people.voice.say(p, 'effort', .5 + .4 * k); g.h.input.buzz(.55 * k, 45);
      if (Math.random() < .1 * k * m * (p.grips.length > 1 ? .35 : 1) * (this.choke > 1 ? .4 : 1)) { this.end(); for (const o of [...p.grips]) p.people.touch.release(o.o, true); p.shove.addScaledVector(G.body.fwd, 1.8); } } return true;
  }
  /** a wrist that is turned over, or snatched, opens */
  disarm(g, dt) { const p = this.p, i = p.foe.item; if (!i || g.bone !== B.elR || g.t < .08) return; Q.copy(g.o.quat); (g.quat0 ??= Q.clone()); const turned = 2 * Math.acos(Math.min(1, Math.abs(Q.dot(g.quat0)))); if (turned > .85 || g.speed > 1.9 && g.d.length() > .07) { p.foe.drop(1.1); g.h.input.buzz(.8, 60); p.people.voice.say(p, 'hurt', .6); p.pain = Math.min(1.2, p.pain + .25); p.sp.aR.v += 3; if (p.foe.on) p.foe.kind = 'fists'; } }
  // ---------- thrown
  /** let go of with speed behind it */
  released(g) { const p = this.p, V = g.vel, sp = Math.hypot(V?.x ?? 0, V?.z ?? 0), from = this.lock; if (this.lock === g) this.end(); if (!p.up || p.grips.length || sp < 1.7) return; const m = weight(p), k = Math.min(5.4, (sp + (from ? 1.7 : .8)) / m ** .8); this.toss(A.set(V.x / sp, 0, V.z / sp), k); g.h.input.buzz(.6, 50); }
  toss(dir, k) { const p = this.p; p.shove.x += dir.x * k; p.shove.z += dir.z * k; if (p.shove.length() > 5.4) p.shove.setLength(5.4); this.air = 1.1; this.gave = false; p.balance = Math.min(.8, p.balance * .5 + k * .08); p.sp.tx.v -= k * .5; p.people.voice.say(p, k > 2.6 ? 'effort' : 'gasp', .7); }
  /** what a body does when the wall is there first. n = away from the wall, sp = how fast into it */
  slam(n, sp) {
    const p = this.p, now = p.game.time; if (!p.up || now - (this.slams ?? -9) < .5 || !(this.air > 0 || now - this.held < .1) || sp < .95) return; this.slams = now; const k = clamp((sp - .7) / 2.3 + (this.air > 0 ? .12 : 0), .1, 1), f = p.fig, back = n.dot(A.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw))); C.copy(f.wp[B.chest]).addScaledVector(n, -.16); D.copy(n); const g = p.game; g.sound.play('fall-big', C, .5 + .5 * k, .95, 2); g.sound.play(k > .5 ? 'smack-body' : 'punch-body', C, .4 + .5 * k, .85, 2); if (k > .3) p.people.fx.dust?.(C, 1 + 3 * k); for (const o of p.grips) o.h.input.buzz(.4 + .6 * k, 70); const was = p.shove.clone(); p.shove.addScaledVector(n, -p.shove.dot(n) * 1.35); p.vel.addScaledVector(n, -p.vel.dot(n));
    const rest = p.look.rest[B.chest].clone(); rest.z += back > 0 ? .1 : -.1; strike(p, { bone: B.chest, point: C.clone(), normal: n.clone(), rest }, D.clone(), .35 + .6 * k, 'wall', g.body.head); p.sp.hx.v += (back > 0 ? 9 : -9) * k; p.daze = Math.min(.9, p.daze + .4 * k); this.air = 0; if (!p.up) return; if (k > .46 || p.balance > .9 && k > .3) { for (const o of [...p.grips]) p.people.touch.release(o.o); p.push = { h: { bone: B.chest, point: C.clone() }, dir: n.clone(), J: 14 * k }; p.fall(k > .85 && Math.random() < .35 ? 'slump' : 'trip'); }
  }
  /** after the body has moved: did something stop it? want = where it was going, vel = how */
  after(dt, want, vel) {
    const p = this.p; if (this.air > 0) this.air -= dt; if (!this.lock && !p.foe.on) p.foe.duck *= Math.exp(-6 * dt); if (!(this.air > 0 || p.grips.length)) return; A.copy(p.pos).sub(want).setY(0); if (A.lengthSq() > 1e-7) { const n = A.normalize().clone(); this.slam(n, -(vel.x * n.x + vel.z * n.z)); return; }
    const car = p.game.garage?.list.reduce((a, b) => a.root.position.distanceTo(p.pos) < b.root.position.distanceTo(p.pos) ? a : b), sp = Math.hypot(vel.x, vel.z); if (sp > .95 && car && Math.hypot(car.root.position.x - p.pos.x, car.root.position.z - p.pos.z) < 4) { D.set(vel.x / sp, 0, vel.z / sp); const h = car.cast(C.copy(p.pos).setY(p.gy + .75), D, .32 + sp * dt); if (h) { p.pos.addScaledVector(D, Math.min(0, h.t - .3)); const n = (h.normal ? A.copy(h.normal).setY(0).normalize() : A.copy(D).negate()).clone(); if (n.dot(D) > -.1) n.copy(D).negate(); car.shake?.(sp); p.game.sound.play('hit-steel', h.point ?? C, .45, .5, 2); this.slam(n, sp); } }
  }
}
