// Fear. Somebody who finds a gun pointed at them puts their hands up, or runs; and it takes a while before they believe it is over.
import * as THREE from 'three';
import { clamp } from '../core/spring.js';
import { settings } from '../core/settings.js';

const v = () => new THREE.Vector3(), A = v(), rnd = (a, b) => a + Math.random() * (b - a);
export class Nerve {
  constructor(p) { this.p = p; this.bold = Math.random(); this.reach = rnd(0, 1); this.reset(); }
  reset() { this.mode = null; this.t = 0; this.seen = 0; this.safe = 9; this.route = null; this.after = 0; this.stuck = 0; this.next = 0; }
  get scared() { return this.mode === 'up' || this.mode === 'flee' || this.mode === 'cower'; }
  go(mode) { this.mode = mode; this.t = 0; this.stuck = 0; this.next = rnd(1.2, 3); }
  /** gun: how a barrel is pointing at this person right now, or null */
  update(dt, gun) {
    const p = this.p; this.t += dt; this.safe = gun ? 0 : this.safe + dt; if (gun) (p.threatV ??= v()).copy(gun.from), p.threat = p.threatV; if (!settings.fear) { if (this.mode) { this.mode = null; this.drop(); } return; } if (this.after > 0 && (this.after -= dt) <= 0) { if (!this.run()) this.surrender(); return; }
    const d = p.threat ? A.copy(p.threat).sub(p.pos).setY(0).length() : 99;
    if (!this.mode || this.mode === 'watch') {
      if (gun) { const at = Math.abs(Math.atan2(Math.sin(this.angle() - p.yaw), Math.cos(this.angle() - p.yaw))); this.seen += dt * (at < 1.7 ? 1 : .3) * (d < 4 ? 1.5 : 1) * (this.mode ? 2.5 : 1); if (this.seen > .3 + .25 * this.bold && p.pain < .9) this.spot(d); } else this.seen = Math.max(0, this.seen - dt * .8);
      if (this.mode === 'watch') { p.fear = Math.max(p.fear, .3); if (this.t > 2.6 + this.bold * 2) this.mode = null; } return;
    }
    p.fear = 1; p.lookT = Math.min(p.lookT, 0); this.seen = .2;
    if (this.mode === 'up') {
      for (const a of p.arms) if ((a.kind !== 'up' || !a.goal) && !(a.kind === 'wound' && a.goal && p.pain > .35)) p.arm(a, 'up', 1, 7, rnd(0, .1)); for (const a of p.arms) if (a.kind === 'up') a.until = p.game.time + .3;
      if ((this.next -= dt) < 0) { this.next = rnd(2.2, 5); p.people.voice.say(p, Math.random() < .6 ? 'gasp' : 'effort', .35); p.sp.hy.v += rnd(-1, 1); p.sp.shug.v += .6; }
      if (this.safe > 1.7 + this.bold * 1.6) { if (Math.random() < .42 && this.run()) return; this.go('watch'); this.drop(); }
    } else if (this.mode === 'flee') { if (!this.route) this.arrive(); else if (this.t > .4 && p.speed < .7) { if ((this.stuck += dt) > .7) this.arrive(); } else this.stuck = 0; if (this.t > 1 && (this.next -= dt) < 0) { this.next = rnd(1.6, 2.8); if (Math.random() < .5) p.glance = p.game.time + .55; } }
    else if (this.mode === 'cower') { for (const a of p.arms) if (a.kind === 'up' || !a.goal) p.arm(a, this.hide ? 'ears' : 'guard', 2, 7, rnd(0, .15)); if (gun && d < 14 && this.t > .5) return this.surrender(); if (this.t > 3 + 3 * this.bold && this.safe > 2.5) { this.go('watch'); this.drop(); } }
  }
  angle() { const p = this.p; return Math.atan2(-(p.threat.x - p.pos.x), -(p.threat.z - p.pos.z)); }
  drop() { for (const a of this.p.arms) if (a.kind === 'up' || a.kind === 'ears' || a.kind === 'guard') a.until = Math.min(a.until, this.p.game.time + rnd(.05, .5)); }
  /** the moment they notice */
  spot(d) { const p = this.p; p.sp.dip.v += .55; p.sp.shug.v += 1.4; p.sp.tx.v -= 1.3; p.sp.hx.v -= .8; p.fear = 1; p.away = null; p.people.voice.say(p, 'gasp', .8); const chance = this.mode === 'watch' ? .35 : d < 3.5 ? .16 : d < 8 ? .42 : .62; if (!(Math.random() < chance * (1.25 - .5 * this.bold) && this.run())) this.surrender(); }
  surrender() { const p = this.p; this.go('up'); p.away = null; p.shift = 0; this.route = null; }
  run() {
    const p = this.p; if (!p.up || p.gy > .4 || p.place.stay || Math.abs(p.limp) > .75 || !p.threat) return false; const r = p.people.nav.escape(p.pos, p.threat, p.people.on.filter(o => o !== p).map(o => o.pos)); if (!r) return false; this.go('flee'); this.route = r; p.free = true; p.away = null; p.crouch = p.hunch = 0; this.drop(); for (const a of p.arms) if (a.kind === 'front' || a.kind === 'hips' || a.kind === 'neck') a.goal = 0; return true;
  }
  arrive() { this.route = null; this.hide = Math.random() < .4; this.go('cower'); }
  /** a shot close by, or a bullet in them */
  shot(k) { const p = this.p; if (!settings.fear || this.mode === 'flee') return; if (this.mode === 'up' || this.mode === 'cower' || Math.random() < k * .7) { p.sp.dip.v += .7; p.sp.shug.v += 1.6; p.people.voice.say(p, 'gasp', .7); if (Math.random() < .6 && this.run()) return; if (this.mode === 'up') { this.hide = true; this.go('cower'); } } }
  hit() { const p = this.p; if (this.mode && this.mode !== 'flee') { this.mode = null; this.drop(); } if (settings.fear && this.mode !== 'flee' && Math.random() < .6) this.after = rnd(.5, 1.1); }
  /** where they want to go, if fear decides. true = it does */
  steer(w) {
    const p = this.p, l = 1 - .5 * Math.abs(p.limp); if (!this.scared) return false; if (this.mode === 'flee') { while (this.route?.length && Math.hypot(this.route[0].x - p.pos.x, this.route[0].z - p.pos.z) < (this.route.length > 1 ? .7 : .5)) this.route.shift(); if (!this.route?.length) { this.route = null; return true; } const g = this.route[0]; w.set(g.x - p.pos.x, 0, g.z - p.pos.z); const d = w.length(), off = Math.cos(Math.atan2(-w.x, -w.z) - p.yaw), sp = (3.5 + .9 * (1 - this.bold)) * p.tempo * l * (1 - .25 * clamp(p.pain)); w.multiplyScalar((this.route.length > 1 ? sp : Math.min(sp, .9 + d * 1.9)) * clamp(.35 + .65 * off, .12, 1) / d); p.turnTo = Math.atan2(-w.x, -w.z); p.fast = 1; return true; }
    p.turnTo = this.angle(); A.copy(p.pos).sub(p.threat).setY(0); const d = A.length(); if (this.mode === 'up' && d < 2.7 && d > .01 && p.gy < .4) w.copy(A).multiplyScalar(Math.min(.95, (2.7 - d) * 1.2 + .25) * l / d); return true;
  }
}
