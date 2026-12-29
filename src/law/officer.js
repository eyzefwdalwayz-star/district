// A police officer: tells you to stop, walks up to you and puts the cuffs on. Hands up is always safe. The gun is only for somebody who is armed and will not listen, or worse.
import * as THREE from 'three';
import { Fight } from '../people/fight.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), [A, C] = [v(), v()], rnd = (a, b) => a + Math.random() * (b - a);
export class Officer extends Fight {
  get law() { return this.p.game.law; }
  /** nobody can set the police to peaceful with "who fights back" */
  get role() { return 'pistol'; }
  reset(all) { super.reset(all); this.cuff = 0; this.post = null; this.mad = 0; this.lookout = 0; }
  // ---------- starting and stopping
  /** hit, grabbed or shot at */
  provoke(why) { this.law?.know('officer', this.p.game.body.head, true); if (why < .9) this.mad = 5; if (!this.on) this.start(); return true; }
  start() { const p = this.p; if (this.on || !p.up || p.hp <= 0 || p.asleep > 0) return; this.on = true; this.kind = 'pistol'; this.t = this.lost = 0; this.sees = false; this.look = 0; this.cuff = 0; this.post = null; this.seenAt.copy(this.law.last).setY(1.6); p.free = true; p.home_ = null; p.away = null; p.errand?.off(); p.errand = null; p.shift = 0; p.nerve.mode = null; p.nerve.after = 0; p.nerve.drop(); this.go('duty'); this.wait = rnd(.2, .8); }
  stop(calm) { super.stop(calm); this.cuff = 0; this.post = null; this.p.wait = 1.2; }
  /** they do not give up */
  give() { this.go('duty'); this.wait = rnd(.4, 1); }
  robbed() { const p = this.p; p.people.voice.say(p, 'gasp', .9); this.kind = 'fists'; this.mad = 6; this.go('near'); this.law.know('officer', p.game.body.head, true); }
  rose() { if (!this.on) return; this.kind = this.item ? 'pistol' : this.kind; this.go('duty'); this.wait = rnd(.5, 1.2); }
  fell(kind) { super.fell(kind); this.cuff = 0; }
  // ---------- every frame
  update(dt, gun) {
    const p = this.p, g = p.game, L = this.law, H = g.body.head; if (g.health.down || !L.heat) return this.stop(2); this.t += dt; this.wait -= dt; this.mad = Math.max(0, this.mad - dt); if (p.grips.length) { this.hit = null; this.cuff = 0; this.wait = Math.max(this.wait, .4); L.know('officer', H, true); return p.nerve.wrestle(dt, null); }
    if ((this.look -= dt) < 0) { this.look = .2; this.sees = this.eyes(H); } if (this.sees) { this.seenAt.copy(H); this.lost = 0; this.post = null; L.spotted(p); } else { this.lost += dt; if (this.lost > .8) this.hunt(dt); }
    (p.threatV ??= v()).copy(this.sees ? H : this.seenAt); p.threat = p.threatV; p.lookT = Math.min(p.lookT, 0); const d = this.d = A.copy(this.seenAt).sub(p.pos).setY(0).length(), give = L.yields, kill = L.lethal && !give;
    if (this.mad > 0 && !kill && !give && this.sees && d < 3) { if (this.kind !== 'fists') { this.hide(); this.kind = 'fists'; this.go('near'); } this.fighter(dt, d); super.arms(); }
    else if (kill && (this.sees || this.lost < 4)) { if (this.kind !== 'pistol') { this.kind = 'pistol'; this.go('draw'); } if (this.s === 'duty') { this.go(this.item ? 'peek' : 'draw'); if (Math.random() < .4) L.shout(p, 'shoot'); } this.gunman(dt, d); if (this.s === 'near') this.go('peek'); super.arms(); }
    else { if (this.kind !== 'pistol') { this.kind = 'pistol'; this.hit = null; } if (this.s !== 'duty') this.go('duty'); this.low = false; this.duty(dt, d, give); }
    this.duck += ((this.low ? 1 : 0) - this.duck) * ease(7, dt);
  }
  /** can this one see you, and make out that it is you */
  eyes(H) { const p = this.p, L = this.law, d = Math.hypot(H.x - p.pos.x, H.z - p.pos.z); if (d > L.sight(p)) return false; if (L.mode !== 'chase' && d > 3) { const a = Math.atan2(-(H.x - p.pos.x), -(H.z - p.pos.z)) - p.yaw - p.sp.hy.x; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.25) return false; } return this.open(p.fig.wp[3], H) || this.open(p.fig.wp[3], A.copy(H).setY(H.y - .45)); }
  /** nobody in sight: to the last known place, and from there round the neighbourhood */
  hunt(dt) {
    const p = this.p, L = this.law; if (!this.post) { const near = Math.hypot(L.last.x - p.pos.x, L.last.z - p.pos.z) < 3 || this.been === L.last.x; if (!near && L.mode === 'chase' || !near && L.t < 8) this.post = L.last.clone(); else { const N = p.people.navAt(p.pos); N.spread(N.cell(p.pos), 26); for (let n = 0; n < 60 && !this.post; n++) { const m = N.near(L.last, Math.max(8, L.r)); if (m < 0 || N.far[m] > 1e8 || N.far[m] < 4) continue; this.post = N.at(m); } this.post ??= L.last.clone(); } this.route = null; this.lookout = rnd(1, 2.6); if (Math.random() < .3) L.shout(p, 'look'); }
    this.seenAt.copy(this.post).setY(1.6); if (Math.hypot(this.post.x - p.pos.x, this.post.z - p.pos.z) < 1.4) { this.been = L.last.x; if ((this.lookout -= dt) < 0) this.post = null; }
  }
  duty(dt, d, give) {
    const p = this.p, g = p.game, L = this.law, armed = L.armed, car = g.garage.list.find(c => c.yours), [Lf, R] = p.arms, now = g.time, set = (a, k, r = 7) => { if (a.grip || a.kind === 'wound' && a.goal && p.pain > .75) return; if (a.kind !== k || !a.goal) p.arm(a, k, 1, r); a.until = now + .3; };
    // level two and up: the gun comes out, and goes down again as soon as your hands are up
    const need = L.stars >= 2 && !give || armed; if (need && !this.item) { set(R, 'draw', 11); if ((this.dig = (this.dig ?? 0) + dt) > .5) { this.dig = 0; this.kind = 'pistol'; this.take(); } } else if (!need && this.item && d < 2) this.hide();
    const still = car ? car.speed < .7 : g.health.speed < .75, close = this.sees && d < (car ? this.cuff ? 2.9 : 2.3 : 1.5) && Math.abs(g.body.head.y - 1.6 - p.gy) < 1.3; if (close && (give || still) && !armed && p.daze < .6) { if (!this.cuff) { L.shout(p, 'cuff'); g.hud.note('They are putting the cuffs on you'); g.sound.play('cuff-open', p.fig.wp[9], .6, 1, 1.2); } this.cuff += dt; if (this.cuff > (car ? 2.6 : 1.9)) { this.cuff = 0; return L.arrest(); } } else this.cuff = Math.max(0, this.cuff - dt * 2);
    if (this.sees && this.cuff === 0 && d < 16) L.shout(p, armed ? 'drop' : car ? 'out' : L.stars >= 2 ? 'up' : 'stop');
    if (this.cuff > 0) { const h = g.hands[p.slot % 2 ? 'left' : 'right']; (p.reachAt ??= v()).copy(h.input.on ? h.input.pos : g.body.head); if (!h.input.on || p.reachAt.distanceTo(p.fig.wp[2]) > .8) p.reachAt.copy(g.body.head).setY(g.body.head.y - .45).lerp(p.fig.wp[2], .3); if (!this.item) set(R, 'reach', 6); set(Lf, 'reach', 5); }
    else if (this.item) { const up = this.sees && d < 13 && !give; this.aiming(); set(R, up ? 'aim' : 'low', 8); set(Lf, up ? 'aid' : 'low', 7); } else if (this.sees && d < 5) set(Lf, 'guard', 6);
  }
  // ---------- moving
  steer(w) {
    if (this.s !== 'duty') return super.steer(w); const p = this.p, L = this.law, d = this.d ?? 9, slow = (1 - .5 * Math.abs(p.limp)) * (1 - .3 * clamp(p.pain)), armed = L.armed, keep = this.sees ? armed && !L.yields ? 4.6 : .98 : .5; p.turnTo = Math.atan2(-(this.seenAt.x - p.pos.x), -(this.seenAt.z - p.pos.z)); w.set(0, 0, 0); if (this.wait > 0) return;
    // somebody in a car: one officer to each door
    const car = this.sees && p.game.garage.list.find(c => c.yours); if (car && d < 9) { const g = C.set((p.slot % 2 ? 1 : -1) * (car.half[0] + .42), 0, .3).applyMatrix4(car.root.matrixWorld).setY(0), l = Math.hypot(g.x - p.pos.x, g.z - p.pos.z); if (l < .3) return; const at = g.clone(); if (!this.route || (this.again = (this.again ?? 0) - p.dt) < 0) { this.again = .5; this.route = l < 1.2 ? [at] : this.path(at) ?? [at]; } this.arrived(); if (this.route.length) this.along(w, (l > 3 ? 3.4 : 1.7) * slow); if (l > 1.4) p.turnTo = Math.atan2(-w.x, -w.z); p.fast = l > 3 ? 1 : 0; return; }
    if (d > Math.max(2.1, keep) || !this.sees && d > keep) { if (!this.route || (this.again = (this.again ?? 0) - p.dt) < 0) { this.again = .5; this.route = this.path(this.seenAt); } if (!this.route) return; this.arrived(); const run = this.sees || L.mode === 'chase' || L.t < 5; if (this.route.length) this.along(w, (run ? 3.75 : 1.55) * slow); if (w.lengthSq() > .02) p.turnTo = Math.atan2(-w.x, -w.z); p.fast = run ? 1 : 0; }
    else if (this.sees) { A.copy(this.seenAt).sub(p.pos).setY(0); if (d > keep + .06) w.copy(A).multiplyScalar(Math.min(1.7, .35 + (d - keep) * 2) * slow / d); else if (d < keep - .35 && armed) w.copy(A).multiplyScalar(-1.1 * slow / d); }
  }
  /** the lot and the street are two maps with one opening between them */
  path(to) {
    const p = this.p.pos, lot = q => q.z < 82.5 && q.x < 43, a = lot(p), b = lot(to); if (a === b) return super.path(to); if (Math.abs(p.x - 6) < 5 && p.z > 78 && p.z < 90) return [v().set(clamp(p.x, 2, 10), 0, a ? 91 : 76)]; return super.path(C.set(6, 0, a ? 80.6 : 86.4));
  }
}
