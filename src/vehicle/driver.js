// Somebody else at the wheel: drives rounds, stops for people, hunts you, or gets away. Looks a second ahead along every way the car could turn, and takes the best one.
import * as THREE from 'three';
import { overlap } from './garage.js';
import { way, along } from './roads.js';
import { settings } from '../core/settings.js';
import { clamp, ease } from '../core/spring.js';

const V = new THREE.Vector3(), H = new THREE.Vector3(), G = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a), TURNS = [-.6, -.42, -.26, -.14, -.06, 0, .06, .14, .26, .42, .6], STOP = { x: 20.5, z: 15.5 };
export class Driver {
  constructor(car, garage) { this.car = car; this.spec = car.spec; this.wide = [car.half[0] + .28, car.half[1] + .3]; car.pilot = this; this.garage = garage; this.game = car.game; this.reset(); }
  reset() { this.mode = 'wait'; this.t = 0; this.rest = rnd(2.5, 4.5); this.wheel = 0; this.turn = 0; this.gas = this.brake = 0; this.leg = -1; this.think = 0; this.go = 0; this.jam = 0; this.back = 0; this.angry = 0; this.ram = 0; this.honkT = 0; this.shy = 0; this.lostT = 0; this.dead = 0; }
  get man() { const p = this.car.crew[0]; return p && p.aboard.awake && p.shown !== false && this.game.people.on.includes(p) ? p : null; }
  /** is the car being driven at all? For a while after the driver is out, a foot may still be down */
  get on() { return !!this.man || this.dead > 0; }
  get hunting() { return this.mode === 'hunt'; }
  set(m) { this.mode = m; this.t = 0; this.think = 0; }
  /** somebody asked to be let out */
  halt() { if (this.mode !== 'halt') this.set('halt'); }
  // ---------- what sets them off
  attacked(k) { if (!this.man) return; this.anger(); if (this.shy > 0) this.shy = 0; }
  rammed(hit, by) { if (hit > 1.6 && this.man) { for (const p of this.car.crew) p?.aboard.jolt(hit); if (by.yours && !this.hunting) { this.angry += hit * .22; if (this.angry > 1) this.anger(); else { this.honkT = .5; } } } this.ram = Math.min(this.ram, .1); }
  anger() { if (this.hunting || this.mode === 'flee') return; const gun = this.car.crew[1]?.aboard.gunner; this.set(gun && settings.foes !== 'off' && !this.game.health.down ? 'hunt' : 'flee'); this.rest = rnd(16, 26); for (const p of this.car.crew) p?.people.voice.say(p, 'effort', .7); }
  /** a gun held on the driver of a car that stands still */
  scared(dt) { this.shy = Math.min(1.6, Math.max(.7, this.shy + dt * 3)); }
  // ---------- every frame, in place of the pedals
  drive(dt) {
    const c = this.car, s = c.move; if (dt <= 0) return; this.t += dt; this.sore = Math.max(0, (this.sore ?? 0) - dt); if (!this.man) { /* nobody steers any more */ this.dead -= dt; this.wheel += (this.slump ?? 0) * dt * .8; this.wheel = clamp(this.wheel, -1.6, 1.6); this.set_(dt, .16, 0); return; }
    this.dead = 0; H.copy(this.game.body.head); const you = this.garage.list.find(q => q.yours), out = H.z > 6.4; this.shy = Math.max(0, this.shy - dt); if (this.car === this.garage.rival && settings.rivals === 'hunt' && out && !this.hunting && this.mode !== 'flee' && this.t > (this.mode === 'wait' ? this.rest : 2.5) && !this.game.health.down) { this.set('hunt'); this.rest = 1e9; }
    let [goal, speed] = this.want(dt, you, out);
    if (goal) speed = Math.min(speed, this.bounds(goal, s));
    if (this.shy > .3 && c.speed < 3 || this.man.grips.length && c.speed < 4) speed = 0; /* a car that only has rims left is given up */ this.done = this.over ? (this.done ?? 0) + dt : 0; if (this.done > 2.2) speed = 0; const p = goal && speed ? this.ahead(goal, dt) : null;
    if (p) { if (p.hit < .55 + c.speed * .035) speed = Math.min(speed, 2.6 + p.hit * 5); speed = Math.min(speed, Math.sqrt(7.6 / Math.max(.02, Math.abs(Math.tan(p.turn)) / this.spec.base))); }
    // people in the road: brake, then the horn. Whoever hunts does not brake for you
    const wait = this.someone(); if (wait && this.back <= 0) { speed = Math.min(speed, wait < .6 ? 0 : wait * 1.6); if (speed < 1) { this.held = (this.held ?? 0) + dt; if (this.held > 1.4) { this.held = -rnd(1.6, 3.4); c.honk = rnd(.18, .5); } } } else this.held = 0; if (this.honkT > 0) { c.honk = this.honkT; this.honkT = 0; }
    // against something and not getting anywhere: back out, the other way round
    if (speed > 1.5 && !wait && c.speed < .5 && this.back <= 0) { if ((this.jam += dt) > .6) { this.jam = 0; this.back = 4.5; this.from = { x: s.x, z: s.z }; this.still = 0; this.flip = this.free(goal); this.stuck = (this.stuck ?? 0) + 1; } } else this.jam = Math.max(0, this.jam - dt); if (c.speed > 4) this.stuck = 0;
    if (this.back > 0) { this.back -= dt; /* something behind too: another way */ this.still = Math.abs(s.u) < .25 ? this.still + dt : 0; if (this.still > .7) { this.still = 0; if (Math.hypot(s.x - this.from.x, s.z - this.from.z) > .7 || this.back < 2) this.back = 0; else this.flip = this.free(goal); } /* far enough as soon as there is a way forward */ const f = goal ? this.ahead(goal, dt) : null; const w = goal ? Math.atan2(-(goal.x - s.x), -(goal.z - s.z)) - s.yaw : 0, off = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))), gone = Math.hypot(s.x - this.from.x, s.z - this.from.z); if (f && f.hit > 8 && gone > 1.6 && (off < .9 || gone > 7.5)) this.back = 0; this.aim(this.flip, dt); this.set_(dt, 0, s.u > .4 ? 1 : .75); return; }
    this.aim(p?.turn ?? 0, dt); const e = speed - s.u; this.set_(dt, speed > .2 ? clamp(e * .32 + (e > 0 ? .1 : 0)) : 0, speed < .2 ? (Math.abs(s.u) > .3 ? .7 : 0) : clamp(-e * .22 - .12)); /* a foot left on the brake would become reverse */ if (speed < .2 && Math.abs(s.u) < .3) c.brake = 0;
  }
  /** where to, and how fast */
  want(dt, you, out) {
    const s = this.car.move; let speed = 0, goal = null; if (this.mode === 'wait') { if (this.t > this.rest) { this.set('round'); } }
    if (this.mode === 'round') { goal = this.track(6.5); speed = 7.2; if (Math.hypot(s.x - STOP.x, s.z - STOP.z) < 3.4 && this.t > 9) { this.mode = 'wait'; this.t = 0; this.rest = rnd(6, 9); } }
    else if (this.mode === 'flee') { goal = this.track(11); speed = 14.5; if (this.t > this.rest) { this.set('round'); this.angry = 0; } }
    else if (this.mode === 'hunt') {
      this.lostT = out ? 0 : this.lostT + dt; if (this.game.health.down || this.lostT > 6 || settings.rivals !== 'hunt' && this.t > this.rest + 25) { this.angry = 0; this.set('round'); this.t = 5; }
      if (you && you.speed > 2.6) { /* alongside, with you on the side of the gun */ const m = you.move, rx = Math.cos(m.way), rz = -Math.sin(m.way), fx = -Math.sin(m.way), fz = -Math.cos(m.way), D = 1.1; if ((this.ram -= dt) < -rnd(5, 9)) this.ram = 1.6; const off = this.ram > 0 ? .4 : 3.1; goal = G.set(m.x + fx * (m.u * D + .5) - rx * off, 0, m.z + fz * (m.u * D + .5) - rz * off); const ahead = (m.x - s.x) * fx + (m.z - s.z) * fz; speed = clamp(m.u + ahead * .85, 3, 21); }
      else { /* round and round you, always the same way, so the gun can see you */ const rx = s.x - H.x, rz = s.z - H.z, d = Math.hypot(rx, rz) || 1, want = you ? 7.5 : 9; goal = G.set(H.x + rx / d * want - rz / d * 7, 0, H.z + rz / d * want + rx / d * 7); speed = d > 22 ? 13 : 7; }
    }
    return [goal, speed];
  }
  set_(dt, g, b) { const c = this.car; c.gas += (g - c.gas) * ease(7, dt); c.brake += (b - c.brake) * ease(12, dt); if (c.gas < .01) c.gas = 0; if (c.brake < .02) c.brake = 0; }
  aim(turn, dt) { this.turn = turn; const to = clamp(turn * this.spec.ratio, -this.spec.lock, this.spec.lock); this.wheel += clamp((to - this.wheel) * 7, -8, 8) * dt; }
  /** the lot and the street are two places with one opening between them; it goes through that */
  bounds(g, s) {
    if (!this.car.lot.range.hall) { if (this.mode !== 'hunt') return 99; const yard = p => p.z < 27 && p.x > -20 && p.x < 40; if (yard(g) && yard(s) || Math.hypot(g.x - s.x, g.z - s.z) < 9) return 99; const p = way(s, g), q = along(p, 10 + this.car.speed * .2); if (q.left < 11 && p.length < 3) return 99; g.set(q.at[0], 0, q.at[1]); return q.turn < 20 ? 6.6 : 14; }
    const town = s.z > 86, to = this.mode === 'hunt' && g.z > 84, line = Math.abs(s.x - 6) < 3.4; if (!town && !to) { g.x = clamp(g.x, -26, 38); g.z = clamp(g.z, 11, 78); } else if (town && to) { g.x = clamp(s.x + clamp(g.x - s.x, -11, 11), -64, 66); g.z = clamp(g.z, 99.6, 109.6); }
    else { if (to) g.set(6, 0, line || s.z > 78 ? 102 : 72); else if (Math.abs(s.x - 6) < 7.5 || s.z < 94) g.set(6, 0, s.z > 96 ? 92 : 76); else /* first back onto the road, then along it */ g.set(s.x + clamp(6 - s.x, -8, 8), 0, 104.6); return line && Math.abs(Math.sin(s.yaw)) < .5 ? 13 : Math.abs(s.x - 6) < 14 ? 4.6 : 8.5; } return 99;
  }
  /** the next point of the rounds, some way in front */
  track(far) { const T = this.car.lot.track, n = T.length - 1, s = this.car.move; if (this.leg < 0) { let b = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(T[i][0] - s.x, T[i][1] - s.z); if (d < b) { b = d; this.leg = i; } } this.on_ = 0; } // walk along the line until it is far enough away
    let guard = 0; for (;;) { const a = T[this.leg % n], b = T[(this.leg + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; G.set(a[0] + (b[0] - a[0]) * this.on_ / l, 0, a[1] + (b[1] - a[1]) * this.on_ / l); if (Math.hypot(G.x - s.x, G.z - s.z) > far || guard++ > 90) return G; this.on_ += .6; if (this.on_ > l) { this.on_ -= l; this.leg = (this.leg + 1) % n; } } }
  /** ten times a second: every turn the wheels could take, driven for a second in the head */
  ahead(goal, dt) {
    if ((this.think -= dt) > 0 && this.plan) return this.plan; { const m = this.car.move, d = Math.hypot(m.x - H.x, m.z - H.z); this.think = d > 30 && !this.hunting ? .2 : .1; } const s = this.car.move, lot = this.car.lot, u = Math.max(3.4, Math.abs(s.u)), n = 7, h = 1.25 / n, now = this.wheel / this.spec.ratio; let best = null;
    for (const k of TURNS) {
      let x = s.x, z = s.z, a = s.yaw, hit = 9, turn = now, near = 1e9; for (let i = 1; i <= n; i++) { turn += clamp(k - turn, -.35, .35); a += clamp(u * Math.tan(turn) / this.spec.base, -this.spec.grip * .9 / u, this.spec.grip * .9 / u) * h; x -= Math.sin(a) * u * h; z -= Math.cos(a) * u * h; if (lot.meet(x, z, a, this.wide) || this.other({ x, z, yaw: a }, i * h)) { hit = i * h; break; } near = Math.min(near, Math.hypot(goal.x - x, goal.z - z)); }
      const face = Math.abs(Math.atan2(Math.sin(Math.atan2(-(goal.x - x), -(goal.z - z)) - a), Math.cos(Math.atan2(-(goal.x - x), -(goal.z - z)) - a))), cost = Math.min(near, Math.hypot(goal.x - x, goal.z - z)) + face * 1.6 + Math.abs(k) * .6 + Math.abs(k - this.turn) * .5 + (hit < 9 ? 14 + 22 * (1.3 - hit) : 0) + this.crowd(x, z); if (!best || cost < best.cost) best = { cost, turn: k, hit };
    }
    return this.plan = best;
  }
  /** which way to back out: the one with the most room behind, and then the one that ends up facing where it wants to go */
  free(goal) {
    const s = this.car.move, u = 2.6, h = .15; let best = 0, top = -1e9; for (const k of [0, .5, -.5, .25, -.25]) { let x = s.x, z = s.z, a = s.yaw, n = 0, d0 = 0; for (; n < 16; n++) { a -= u * Math.tan(k) / this.spec.base * h; x += Math.sin(a) * u * h; z += Math.cos(a) * u * h; const m = this.car.lot.meet(x, z, a, this.car.half), d = m ? m.d : 0; if (!n) d0 = d; if (d > d0 + .04 || n > 3 && d > .02 || this.other({ x, z, yaw: a }, n * h)) break; } const w = goal ? Math.atan2(-(goal.x - x), -(goal.z - z)) - a : 0, q = Math.min(n, 13) * .5 - 1.8 * Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) + rnd(0, .3); if (q > top) { top = q; best = k; } }
    return best;
  }
  other(m, t) { for (const c of this.garage.list) { if (c === this.car) continue; if (this.ram > 0 && c.yours) continue; const o = c.move; if (overlap(m, { x: o.x + c.vel.x * t, z: o.z + c.vel.z * t, yaw: o.yaw }, this.wide, c.half)) return true; } return false; }
  crowd(x, z) { let k = 0; for (const p of this.game.people.on) if (p.state !== 'gone' && p.state !== 'ride' && Math.hypot(p.pos.x - x, p.pos.z - z) < 2.4) k += 9; return k; }
  /** how much road there is before the first person in front, or 0 for a free road */
  someone() {
    const c = this.car, far = 1.1 + c.speed * .95 + c.speed * c.speed * .05; let near = 0; const see = (x, z) => { V.set(x, .5, z).applyMatrix4(c.inv); const d = -V.z - this.spec.half[1]; if (d < -.6 || d > far || Math.abs(V.x - Math.sin(this.turn) * -d * .35) > 1.45) return; const g = Math.max(.01, d - .7); if (!near || g < near) near = g; }; if (!this.hunting && !this.garage.list.some(q => q.yours)) see(H.x, H.z); if (this.mode !== 'flee') for (const p of this.game.people.on) if (p.state !== 'gone' && p.state !== 'ride') see(p.pos.x, p.pos.z); return near;
  }
  // ---------- the end of the ride
  /** the driver is out of it: the foot slips, the wheel goes where the weight falls */
  lost(limp) { if (this.hunting) this.sore = 6; this.dead = limp ? rnd(.8, 2.2) : .01; this.slump = rnd(-1, 1); this.mode = 'none'; if (limp && Math.random() < .55) this.car.honk = rnd(1.6, 4); }
  /** time to get out? */
  get over() { const c = this.car, F = c.flats; return !this.man || F[0] + F[1] + F[2] + F[3] >= 3 || this.stuck > 3; }
}
