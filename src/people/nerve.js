// Fear. Somebody who finds a gun pointed at them puts their hands up, or runs; and it takes a while before they believe it is over.
import * as THREE from 'three';
import { clamp } from '../core/spring.js';
import { weight } from './blow.js';
import { settings } from '../core/settings.js';

const v = () => new THREE.Vector3(), A = v(), rnd = (a, b) => a + Math.random() * (b - a), B_SH = 4; // the left shoulder
export class Nerve {
  constructor(p) { this.p = p; this.bold = Math.random(); this.reach = rnd(0, 1); this.reset(); }
  reset() { this.mode = null; this.t = 0; this.seen = 0; this.safe = 9; this.route = null; this.after = 0; this.stuck = 0; this.next = 0; this.jerk = rnd(.7, 1.6); this.burst = 0; this.fists = 0; this.bump = 0; }
  get scared() { return this.mode === 'up' || this.mode === 'flee' || this.mode === 'cower'; }
  go(mode) { this.mode = mode; this.t = 0; this.stuck = 0; this.next = rnd(1.2, 3); }
  /** gun: how a barrel is pointing at this person right now, or null */
  update(dt, gun) {
    const p = this.p; if (p.grips.length && p.lockon.update(dt, gun)) return; if (p.foe.on) return p.foe.update(dt, gun); if (p.cop) return this.badge(dt, gun); this.club = !!gun?.club; this.t += dt; this.safe = gun ? 0 : this.safe + dt; if (gun) (p.threatV ??= v()).copy(gun.from), p.threat = p.threatV; if (p.grips.length) return this.wrestle(dt, gun); if (this.mode === 'wary') { if (gun) return this.spot(p.pos.distanceTo(gun.from)); return this.wary(dt); } if (this.mode === 'shy') { if (gun) return this.spot(p.pos.distanceTo(gun.from)); return p.people.witness.back(p, dt); } if (!settings.fear) { if (this.mode) { this.mode = null; this.drop(); } return; } if (this.after > 0 && (this.after -= dt) <= 0) { if (!this.run()) this.surrender(); return; }
    const d = p.threat ? A.copy(p.threat).sub(p.pos).setY(0).length() : 99;
    if (!this.mode || this.mode === 'watch') {
      if (gun) { const at = Math.abs(Math.atan2(Math.sin(this.angle() - p.yaw), Math.cos(this.angle() - p.yaw))); this.seen += dt * (at < 1.7 ? 1 : .3) * (d < 4 ? 1.5 : 1) * (this.mode ? 2.5 : 1); if (this.seen > .3 + .25 * this.bold && p.pain < .9) this.spot(d); } else this.seen = Math.max(0, this.seen - dt * .8);
      if (this.mode === 'watch') { p.fear = Math.max(p.fear, .3); if (this.t > 2.6 + this.bold * 2) this.mode = null; } return;
    }
    p.fear = 1; p.lookT = Math.min(p.lookT, 0); this.seen = .2;
    if (this.mode === 'up') {
      for (const a of p.arms) if (!p.desk?.works(a) && (a.kind !== 'up' || !a.goal) && !(a.kind === 'wound' && a.goal && p.pain > .35)) p.arm(a, 'up', 1, 7, rnd(0, .1)); for (const a of p.arms) if (a.kind === 'up') a.until = p.game.time + .3;
      if ((this.next -= dt) < 0) { this.next = rnd(2.2, 5); p.people.voice.say(p, Math.random() < .6 ? 'gasp' : 'effort', .35); p.sp.hy.v += rnd(-1, 1); p.sp.shug.v += .6; }
      if (this.safe > 1.7 + this.bold * 1.6 && !p.desk?.busy) { if (Math.random() < .42 && this.run()) return; this.go('watch'); this.drop(); }
    } else if (this.mode === 'flee') { if (!this.route) this.arrive(); else if (this.t > .4 && p.speed < .7) { if ((this.stuck += dt) > .7) this.arrive(); } else this.stuck = 0; if (this.t > 1 && (this.next -= dt) < 0) { this.next = rnd(1.6, 2.8); if (Math.random() < .5) p.glance = p.game.time + .55; } }
    else if (this.mode === 'cower') { for (const a of p.arms) if (a.kind === 'up' || !a.goal) p.arm(a, this.hide ? 'ears' : 'guard', 2, 7, rnd(0, .15)); if (gun && !gun.club && d < 14 && this.t > .5) return this.surrender(); if (gun?.club && d < 1.7 && this.t > 1.4) { if (Math.random() < .5 && this.run()) return; return this.surrender(); } if (this.t > 3 + 3 * this.bold && this.safe > 2.5) { this.go('watch'); this.drop(); } }
  }
  /** an officer: a gun on them is a crime, not something to run from */
  badge(dt, gun) { const p = this.p; if (p.grips.length) { p.foe.provoke(.5); return this.wrestle(dt, null); } if (gun && !gun.club && p.dist < 16) { if ((this.seen += dt) > .45) { this.seen = 0; p.foe.provoke(1); } } else this.seen = 0; }
  angle() { const p = this.p; return Math.atan2(-(p.threat.x - p.pos.x), -(p.threat.z - p.pos.z)); }
  drop() { for (const a of this.p.arms) if (a.kind === 'up' || a.kind === 'ears' || a.kind === 'guard') a.until = Math.min(a.until, this.p.game.time + rnd(.05, .5)); }
  /** the moment they notice */
  spot(d) { const p = this.p; if (p.den && p.game.raid.drawn(p)) return; p.people.witness.report(this.club ? 'grab' : 'aim', p); p.sp.dip.v += .55; p.sp.shug.v += 1.4; p.sp.tx.v -= 1.3; p.sp.hx.v -= .8; p.fear = 1; p.away = null; p.people.voice.say(p, 'gasp', .8); const chance = this.mode === 'watch' ? .35 : d < 3.5 ? .16 : d < 8 ? .42 : .62; if (p.desk || !(Math.random() < chance * (1.25 - .5 * this.bold) && this.run())) this.surrender(); }
  surrender() { const p = this.p; if (p.cop) return; if (this.club && !p.desk) { /* against a bat you cover yourself and back away */ this.hide = Math.random() < .5; this.go('cower'); p.shift = 0; this.route = null; const d = A.copy(p.pos).sub(p.threat).setY(0).normalize(), r = rnd(1, 1.8); if (!p.place.stay) { p.away = { t: 2.4, delay: .05, to: v().copy(p.pos).addScaledVector(d, r), from: p.threat.clone(), back: true, speed: 1.3 }; p.people.inside(p, p.away.to); } return; } this.go('up'); p.away = null; p.shift = 0; this.route = null; }
  run() {
    const p = this.p; if (p.cop || !p.up || p.gy > .4 || p.place.stay || Math.abs(p.limp) > .75 || !p.threat) return false; const r = p.people.navAt(p.pos).escape(p.pos, p.threat, p.people.on.filter(o => o !== p).map(o => o.pos)); if (!r) return false; this.go('flee'); this.route = r; p.free = true; p.away = null; p.crouch = p.hunch = 0; this.drop(); for (const a of p.arms) if (a.kind === 'front' || a.kind === 'hips' || a.kind === 'neck') a.goal = 0; return true;
  }
  arrive() { this.route = null; this.hide = Math.random() < .4; this.go('cower'); }
  /** a shot close by, or a bullet in them */
  shot(k) { const p = this.p; if (p.cop) return; if (k > .75 && !this.scared && p.foe.provoke(.16)) return; if (!settings.fear || this.mode === 'flee') return; if (this.mode === 'up' || this.mode === 'cower' || Math.random() < k * .7) { p.sp.dip.v += .7; p.sp.shug.v += 1.6; p.people.voice.say(p, 'gasp', .7); if (Math.random() < .6 && this.run()) return; if (this.mode === 'up') { this.hide = true; this.go('cower'); } } }
  hit() { const p = this.p; if (p.cop && p.foe.on) p.foe.provoke(1); if (p.foe.on) return p.foe.hurt(p.lastHit?.z, p.lastHit?.power ?? .5); if (p.foe.provoke(.9)) return; if (this.mode && this.mode !== 'flee') { this.mode = null; this.drop(); } if (settings.fear && this.mode !== 'flee' && Math.random() < .6) this.after = rnd(.5, 1.1); }
  // ---------- hands
  /** somebody hit them */
  struck(k) {
    const p = this.p; if (p.cop) p.foe.provoke(.5); if (p.foe.on) return p.foe.hurt(p.lastHit?.z, k); if (p.cop || this.mode === 'flee') return; if (!p.grips.length && p.foe.provoke(.45 + k * .5)) return; this.fists += .35 + k; if (settings.fear && !p.grips.length && Math.random() < (this.fists - .9) * .4 * (1.2 - this.bold) && p.daze < .7) { this.after = rnd(.35, .8); this.mode = null; return; } this.mode = 'wary'; this.t = 0; this.next = rnd(.3, .9) + k * .5;
  }
  /** facing whoever hit them, fists up, giving ground */
  wary(dt) {
    const p = this.p, H = p.game.body.head; (p.threatV ??= v()).copy(H); p.threat = p.threatV; p.fear = Math.max(p.fear, .55); this.fists = Math.max(0, this.fists - dt * .12); p.lookT = Math.min(p.lookT, 0); const d = A.copy(H).sub(p.pos).setY(0).length(); if ((this.next -= dt) < 0) for (const a of p.arms) { if (a.kind === 'wound' && a.goal || a.grip) continue; if (a.kind !== 'box' || !a.goal) p.arm(a, 'box', 1, 8, rnd(0, .12)); a.until = p.game.time + .4; }
    if (this.t > (d > 2.4 ? 2.2 : 4.5) + 2.5 * this.bold) { this.go('watch'); for (const a of p.arms) if (a.kind === 'box') a.until = p.game.time + rnd(.05, .5); p.wait = Math.max(p.wait, 1); }
  }
  /** a push, or only a hand on the shoulder. add = how much it moved them, by = how fast it was */
  touched(add, by, from) {
    const p = this.p, now = p.game.time; if (!p.up || this.scared || p.grips.length || p.foe.on) return; if (p.pushed > .75 && now > this.bump) { this.bump = now + 1.4; if (this.mode !== 'wary') { this.mode = 'wary'; this.t = 0; this.next = p.pushed > 1.5 ? .35 : 9; if (this.next > 1) this.t = 1.5; } this.fists += .2; if (p.pushed > 1.2 && p.foe.provoke(.5)) return; if (settings.fear && Math.random() < .2 * (1 - this.bold) * p.pushed) this.after = .5; }
    else if (!this.mode && now > (this.tap ?? 0)) { this.tap = now + 2; (p.threatV ??= v()).copy(from); p.threat = p.threatV; p.turnTo = this.angle(); p.wait = Math.max(p.wait, 2.4); p.lookT = 0; p.away = null; this.go('watch'); this.t = 1.2; }
  }
  grabbed(g) { const p = this.p; if (p.up && !p.helped) p.people.witness.report('grab', p); p.away = null; this.route = null; this.jerk = rnd(.6, 1.5); if (p.up && !this.scared) { this.mode = null; p.people.voice.say(p, g.limb ? 'breath' : 'gasp', .5); } if (this.mode === 'flee') this.mode = null; }
  freed(slip) { const p = this.p; if (!p.up || p.grips.length) return; if (p.helped) { /* no hard feelings */ p.helped = false; for (const a of p.arms) if (a.kind === 'off') a.until = p.game.time; this.mode = null; return; } for (const a of p.arms) if (a.kind === 'off') a.until = p.game.time; if (this.mode === 'up') return; if (p.daze < .6 && p.foe.provoke(.55)) return; if (settings.fear && Math.random() < (slip ? .45 : .2) * (1.3 - this.bold) && p.daze < .5) { this.after = rnd(.1, .4); return; } this.mode = 'wary'; this.t = 0; this.next = rnd(.2, .5); }
  /** held: hands go to the hand that holds them, and now and then they try to pull loose. Somebody with a gun on them keeps still */
  wrestle(dt, gun) {
    const p = this.p, G = p.grips, H = p.game.body.head, now = p.game.time; (p.threatV ??= v()).copy(H); p.threat = p.threatV; p.fear = Math.max(p.fear, gun ? 1 : .5); this.t += dt; p.lookT = Math.min(p.lookT, 0); this.burst = Math.max(0, this.burst - dt); if (gun && settings.fear) { if (this.mode !== 'up') { this.go('up'); p.people.voice.say(p, 'gasp', .7); } for (const a of p.arms) if (!a.grip) { if (a.kind !== 'up' || !a.goal) p.arm(a, 'up', 1, 7, rnd(0, .1)); a.until = now + .4; } return; } if (this.mode === 'up' && this.safe > 1.5) { this.mode = null; this.drop(); }
    const old = G[0].t; p.arms.forEach((a, i) => { if (a.grip || this.mode === 'up' || a.kind === 'wound' && a.goal && p.pain > .5) return; const g = G[G.length > 1 ? i % G.length : 0], close = g.wrist.distanceTo(p.fig.wp[B_SH + i]) < (p.armA + p.armB) * .93; if (close && old > .22 + .2 * i && p.daze < .75) { if (a.kind !== 'off' || !a.goal) p.arm(a, 'off', 1, 9); a.on = G.indexOf(g); a.until = now + .3; } });
    if ((this.jerk -= dt) < 0 && p.daze < .7) { const m = weight(p), k = .7 + .6 * this.bold; this.jerk = rnd(1, 2.4) / (.6 + .7 * this.bold); this.burst = .32; const s = p.sp, sd = Math.random() < .5 ? 1 : -1; s.ty.v += sd * 5.5 * k; s.tz.v += rnd(-2.4, 2.4) * k; s.hx.v -= 1.5; s.dip.v += .5; A.copy(p.pos).sub(H).setY(0).normalize(); p.shove.addScaledVector(A, 1.15 * k); p.shove.x += A.z * sd * .5; p.shove.z -= A.x * sd * .5; p.people.voice.say(p, 'effort', .5 + .3 * k); for (const g of [...G]) { g.h.input.buzz(.45, 35); if (Math.random() < (.09 + .2 * this.bold) * Math.min(1.1, .1 + g.t * .22) * m * (G.length > 1 ? .4 : 1) * (g.limb ? 1.15 : 1)) p.people.touch.release(g.o, true); } }
  }
  /** where they want to go, if fear decides. true = it does */
  steer(w) {
    if (this.p.foe.on && !this.p.grips.length) { this.p.foe.steer(w); return true; } const p = this.p, l = 1 - .5 * Math.abs(p.limp); if (p.grips.length) { if (p.lockon.lock || p.lockon.spinning) return true; p.turnTo = p.grips.every(g => g.limb) || Math.abs(Math.atan2(Math.sin(this.angle() - p.yaw), Math.cos(this.angle() - p.yaw))) < 1.2 ? this.angle() : p.yaw; return true; } if (this.mode === 'wary') { p.turnTo = this.angle(); A.copy(p.pos).sub(p.threat).setY(0); const d = A.length(), keep = (this.next < 1 ? 1.75 : 1.05) - .25 * this.bold - .3 * Math.min(1, Math.max(0, weight(p) - 1)); if (d < keep && d > .01 && this.t > .25) { const out = Math.min(1.25, (keep - d) * 2.4 + .2) * l; w.copy(A).multiplyScalar(out / d); /* round, not straight into the wall */ w.x += A.z / d * .35 * (this.bold > .5 ? 1 : -1); w.z -= A.x / d * .35 * (this.bold > .5 ? 1 : -1); } return true; } if (this.mode === 'shy') { p.people.witness.steer(p, w); return true; } if (!this.scared) return false; if (this.mode === 'flee') { while (this.route?.length && Math.hypot(this.route[0].x - p.pos.x, this.route[0].z - p.pos.z) < (this.route.length > 1 ? .7 : .5)) this.route.shift(); if (!this.route?.length) { this.route = null; return true; } const g = this.route[0]; w.set(g.x - p.pos.x, 0, g.z - p.pos.z); const d = w.length(), off = Math.cos(Math.atan2(-w.x, -w.z) - p.yaw), sp = (3.5 + .9 * (1 - this.bold)) * p.tempo * l * (1 - .25 * clamp(p.pain)); w.multiplyScalar((this.route.length > 1 ? sp : Math.min(sp, .9 + d * 1.9)) * clamp(.35 + .65 * off, .12, 1) / d); p.turnTo = Math.atan2(-w.x, -w.z); p.fast = 1; return true; }
    if (this.mode === 'up' && p.desk?.walk(w)) return true; p.turnTo = this.angle(); A.copy(p.pos).sub(p.threat).setY(0); const d = A.length(); if (this.mode === 'up' && d < 2.7 && d > .01 && p.gy < .4) w.copy(A).multiplyScalar(Math.min(.95, (2.7 - d) * 1.2 + .25) * l / d); return true;
  }
}
