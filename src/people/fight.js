// Somebody who does not take it: comes at you with fists or a knife, or draws a gun, looks for cover, and misses more than they hit. One per person; asleep until something sets it off.
import * as THREE from 'three';
import { B } from './figure.js';
import { clamp, ease, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';
import { Weapon } from '../weapons/weapon.js';
import { Melee } from '../weapons/melee.js';

const v = () => new THREE.Vector3(), [A, C, D, E, F] = [v(), v(), v(), v(), v()], rnd = (a, b) => a + Math.random() * (b - a), Y = v().set(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), ONE = v().set(1, 1, 1);
// a hand hangs with its fingers down (-y) and its thumb in front (-z): how a gun and a knife lie in it
const GUN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), KNIFE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), GUNi = GUN.clone().invert(), KNIFEi = KNIFE.clone().invert(), PALM = [.052, -.088, -.006];
/** who carries what. "some" keeps half of them peaceful */
const ROLE = ['fists', null, 'fists', 'pistol', 'knife', null, 'pistol', null], REST = [null, 'fists', null, null, null, 'knife', null, 'pistol'];
const SPEED = { fists: 2.9, knife: 3.2, pistol: 2.7 };
export class Fight {
  constructor(p) { this.p = p; this.on = false; this.item = null; this.bold = rnd(.35, 1); this.aimDir = v(); this.hand = v(); this.from = v(); this.seenAt = v(); this.duck = 0; this.calmTill = 0; this.reset(true); }
  get role() { if (this.p.place.role) return settings.foes === 'off' ? null : this.p.place.role; const i = this.p.slot % 8; return settings.foes === 'off' ? null : ROLE[i] ?? (settings.foes === 'all' ? REST[i] : null); }
  get armed() { return !!this.item; }
  reset(all) { this.on = false; this.s = null; this.t = 0; this.hit = null; this.route = null; this.duck = 0; this.sees = false; this.lost = 0; this.next = 0; this.look = 0; this.kind = null; this.spare = null; if (all !== true) this.clear(); }
  /** their weapon goes with them */
  clear() { const i = this.item; this.item = null; if (i && i.parked === this.spot) i.remove(); }
  // ---------- starting and stopping
  /** why = how much of a reason: a shove .3, a punch .8, a bullet 1 */
  provoke(why) {
    const p = this.p, now = p.game.time; if (this.on) { this.lost = 0; return true; } if (!this.role || now < this.calmTill || p.hp <= 0 || p.asleep > 0 || p.game.health.down || p.people.on.filter(o => o !== p && o.foe.on).length > 2 || Math.random() > why * (.75 + .5 * this.bold)) return false;
    this.start(); return true;
  }
  start() {
    const p = this.p; this.on = true; this.kind = this.role ?? 'fists'; this.t = 0; this.lost = 0; this.sees = true; this.seenAt.copy(p.game.body.head); p.free = true; p.home_ = null; p.away = null; p.shift = 0; p.nerve.mode = null; p.nerve.after = 0; p.nerve.drop(); if (this.item) this.kind = this.item.kind === 'weapon' ? 'pistol' : 'knife'; this.go(this.kind === 'fists' || this.item ? 'near' : 'draw'); this.shots = 0; this.wait = rnd(.4, 1); p.people.voice.say(p, 'effort', .6);
  }
  /** had enough, or lost you */
  stop(calm = 20) { const p = this.p; this.on = false; this.s = null; this.hit = null; this.route = null; this.duck = 0; this.calmTill = p.game.time + calm; for (const a of p.arms) if (/fist|swing|aim|aid|low|draw/.test(a.kind)) a.until = p.game.time + rnd(0, .3); if (this.item) this.hide(); }
  give() { const p = this.p; this.drop(1.2); this.stop(40); p.threat = (p.threatV ??= v()).copy(p.game.body.head); if (p.up && !p.nerve.run()) p.nerve.surrender(); }
  go(s) { this.s = s; this.t = 0; this.route = null; }
  // ---------- the weapon
  take() {
    const p = this.p, g = p.game, i = this.item = this.kind === 'pistol' ? new Weapon(g, 'pistol') : new Melee(g, 'knife'); i.spare = true; this.spot = i.parked = { person: p, item: i }; g.physics.take(i.body); i.hung = 0; if (this.kind === 'pistol') { i.chamber = 'live'; i.cocked = true; } this.rounds = 9; g.sound.play(this.kind === 'pistol' ? 'switch' : 'draw', p.fig.wp[B.haR], .6, .9, 1.4); this.carry();
  }
  hide() { const i = this.item; if (i && i.parked === this.spot) { this.item = null; i.remove(); } }
  /** it falls out of the hand, and is anybody's */
  drop(sp = .6) { const i = this.item; if (!i) return; this.item = null; if (i.parked !== this.spot) return; i.unpark(); i.idle = 0; i.drop(D.set(rnd(-1, 1), rnd(.2, 1), rnd(-1, 1)).multiplyScalar(sp), E.set(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4))); }
  /** in the hand, wherever the hand is */
  carry() {
    const i = this.item; if (!i) return; const f = this.p.fig; if (i.parked !== this.spot) { this.item = null; if (this.on) this.robbed(); return; } const gun = i.kind === 'weapon', w = f.wq[B.haR]; Q.copy(w).multiply(gun ? GUNi : KNIFE); A.set(-PALM[0], PALM[1], PALM[2]).applyQuaternion(w).add(f.wp[B.haR]); C.copy(gun ? i.at.grip : F.set(0, 0, 0)).applyQuaternion(Q); i.place(M.compose(A.sub(C), Q, ONE)); if (i.quat) { i.pos?.copy(i.root.position); i.quat.copy(i.root.quaternion); }
  }
  /** you took it out of their hand */
  robbed() { const p = this.p; p.sp.ty.v += rnd(-3, 3); p.shove.addScaledVector(A.copy(p.pos).sub(p.game.body.head).setY(0).normalize(), .9); p.people.voice.say(p, 'gasp', .9); if (Math.random() < .35 * this.bold) { this.kind = 'fists'; this.go('near'); this.wait = .5; } else this.give(); }
  // ---------- being hurt
  /** something got them while they were at it */
  hurt(z, k) { this.hit = null; this.wait = Math.max(this.wait, .35 + k * .8); if (this.s === 'swing') this.go('near'); if (this.s === 'peek') this.go('cover'); if (this.item && (z === 'hand' ? Math.random() < .55 + k * .7 : z === 'arm' && this.p.lastHit?.bone % 2 && Math.random() < .3 + k * .5)) { this.drop(1.4); this.kind = 'fists'; } }
  /** on the ground: do they get up for more? */
  fell(kind) { this.hit = null; this.duck = 0; if (this.item && (kind === 'drop' || kind === 'crumple' || kind === 'slump' || Math.random() < .55)) this.drop(1.6); if (this.on && this.p.hp <= 0) this.on = false; }
  rose() { if (!this.on) return; const p = this.p; if (p.hp < 38 || Math.random() > .45 + .5 * this.bold) return this.give(); this.kind = this.item ? this.kind : 'fists'; this.go('near'); this.wait = rnd(.6, 1.4); }
  // ---------- every frame
  update(dt, gun) {
    const p = this.p, g = p.game, H = g.body.head, now = g.time; this.t += dt; this.wait -= dt; if (g.health.down) return this.stop(6);
    if (p.grips.length) { this.hit = null; this.wait = Math.max(this.wait, .4); return p.nerve.wrestle(dt, gun); }
    if ((this.look -= dt) < 0) { this.look = .2; this.sees = this.open(p.fig.wp[3], H) || this.open(p.fig.wp[3], A.copy(H).setY(H.y - .45)); } if (this.sees) { this.seenAt.copy(H); this.lost = 0; } else if ((this.lost += dt) > 11) return this.stop(5);
    (p.threatV ??= v()).copy(this.sees ? H : this.seenAt); p.threat = p.threatV; p.lookT = Math.min(p.lookT, 0); const d = this.d = A.copy(this.seenAt).sub(p.pos).setY(0).length();
    // a gun in the face of somebody without one
    if (gun && !gun.club && this.kind !== 'pistol' && d < 7 && d > 1.1) { this.stare = (this.stare ?? 0) + dt; if (this.stare > .7 + this.bold) { this.stare = 0; if (Math.random() < .75 - .4 * this.bold) return this.give(); } } else this.stare = 0;
    if (p.hp < 26 && this.t > .5 && Math.random() < dt * .8) return this.give();
    if (this.kind === 'pistol') this.gunman(dt, d); else this.fighter(dt, d); this.arms(); this.duck += ((this.low ? 1 : 0) - this.duck) * ease(7, dt);
  }
  open(a, b) { E.subVectors(b, a); const l = E.length(); if (l < .3) return true; E.divideScalar(l); return !this.p.game.physics.cast(a, E, l - .25) && !this.p.game.blast.hides(a, b); }
  fighter(dt, d) {
    const p = this.p, H = p.game.body.head; this.low = false; if (this.s === 'draw') { if (this.t > .42 && !this.item) this.take(); if (this.t > .7) this.go('near'); return; }
    const reach = this.kind === 'knife' ? 1.08 : 1; if (this.s === 'near') { if (d < reach + .22 && this.sees && this.wait <= 0 && p.pain < 1.1 && p.daze < .75 && Math.abs(turn(p)) < .5) this.swing(); else if (d < 1.9 && this.wait > .25 && this.t > .4) this.go('ring'); }
    else if (this.s === 'ring') { if (this.wait <= 0 || d > 2.6) this.go('near'); }
    else if (this.s === 'swing') this.blow(dt);
    else if (this.s === 'back') { if (this.t > .5) { this.go('near'); this.wait = rnd(.5, 1.5) - .4 * this.bold; } }
  }
  /** one blow of a short run of them */
  swing(n) {
    const p = this.p, H = p.game.body.head; this.go('swing'); this.run = n ?? (Math.random() < .45 ? 1 : Math.random() < .7 ? 2 : 3); const knife = this.kind === 'knife', s = knife ? 1 : this.last === 1 ? -1 : 1; this.last = s; const low = Math.random() < (knife ? .55 : .3);
    this.hit = { s, t: 0, wind: knife ? .34 : this.run && n ? .2 : .3, go: knife ? .24 : .17, low, wide: !knife && Math.random() < .4, done: false }; if (!n) p.people.voice.say(p, 'effort', .45); p.sp.ty.v += s * 2.2; p.sp.dip.v += .25;
  }
  blow(dt) {
    const p = this.p, h = this.hit, g = p.game; if (!h) return this.go('back'); h.t += dt; if (h.t > h.wind && !h.sent) { h.sent = true; p.sp.ty.v -= h.s * 6.2; p.sp.tx.v -= 1.5; A.copy(this.seenAt).sub(p.pos).setY(0); const l = A.length(); p.shove.addScaledVector(A.divideScalar(l || 1), clamp((l - .72) * 3.4, 0, 1.7)); g.sound.play(this.kind === 'knife' ? 'whoosh-knife' : 'swing', p.fig.wp[B.haL + (h.s > 0 ? 1 : 0)], .5, rnd(.92, 1.08), 1.2); }
    if (h.sent && !h.done && h.t < h.wind + h.go + .09) this.lands(h); if (h.t > h.wind + h.go + .1) { this.hit = null; if (h.stopped !== 2 && --this.run > 0 && this.d < 1.5) return this.swing(this.run); this.go('back'); }
  }
  /** where the fist (or the blade) really is, and what of you it meets first */
  lands(h) {
    const p = this.p, g = p.game, f = p.fig, i = B.haL + (h.s > 0 ? 1 : 0), H = g.body.head, tip = C.set(0, -.09, 0).applyQuaternion(f.wq[i]).add(f.wp[i]); if (this.kind === 'knife' && this.item) tip.copy(A.set(...this.item.def.tip).applyMatrix4(this.item.root.matrixWorld)).lerp(f.wp[i], .25);
    // a hand or something held in the way stops it
    for (const k of ['left', 'right']) { const o = g.hands[k]; if (!o.input.on) continue; let near = o.palm.distanceTo(tip) < (this.kind === 'knife' ? .1 : .15) || E.copy(o.palm).lerp(o.input.pos, .5).distanceTo(tip) < .13; const it = o.held; if (!near && it?.root) { D.setFromMatrixPosition(it.root.matrixWorld); const far = it.end?.w ?? (it.muzzle ? it.muzzle(E) : D); near = segment(tip, o.palm, far) < .11; } if (near && tip.distanceTo(H) < .95) { h.done = true; h.stopped = 2; o.input.buzz(1, 70); g.sound.play(it && this.kind === 'knife' ? 'bar-hit' : 'smack-body', tip.clone(), .75, 1.05, 1); p.sp['a' + (h.s > 0 ? 'R' : 'L')].v -= 3; p.sp.ty.v += h.s * 2.5; this.wait = rnd(.5, 1); if (this.kind === 'knife' && !it) g.health.hurt(7, p.fig.wp[2], 'cut'); return; } }
    const at = g.health.touch(tip, this.kind === 'knife' ? .06 : .1); if (at) { h.done = true; h.stopped = 1; const knife = this.kind === 'knife'; g.health.hurt(knife ? (at === 'head' ? 30 : 23) : (at === 'head' ? 13 : 9) * Math.min(1.35, p.rag.kg / 80), p.fig.wp[2], knife ? 'cut' : 'punch'); g.sound.play(knife ? 'stab' : at === 'head' ? 'punch-head' : 'punch-body', tip.clone(), .9, 1, 1); }
  }
  // ---------- with a gun
  gunman(dt, d) {
    const p = this.p; if (this.s === 'draw') { this.low = false; if (this.t > .45 && !this.item) this.take(); if (this.t > .8) this.go(this.d < 3.5 || Math.random() < .4 ? 'peek' : 'seek'); return; } if (!this.item) { this.kind = 'fists'; return this.go('near'); }
    if (this.s === 'near') return this.go(this.sees ? 'peek' : 'seek');
    if (this.s === 'seek') { this.low = false; if (!this.route) { const c = this.cover(); this.spare = c; if (!c) { this.route = this.path(this.sees ? this.strafe(d) : this.seenAt); if (!this.route) return this.go('peek'); } else this.route = this.path(c); if (!this.route) return this.go('peek'); } if (this.arrived()) this.go(this.spare ? 'cover' : 'peek'); else if (this.sees && this.t > 1.2 && this.wait <= 0 && Math.random() < dt * 1.4) this.fire(.35); else if (this.t > 7) this.go('peek'); return; }
    if (this.s === 'cover') { this.low = true; if (this.rounds <= 0) { if (!this.rl) { this.rl = 1; p.game.sound.play('magout-pistol', p.fig.wp[B.haR], .6, 1, 1.4); this.t = 0; } if (this.t > 1.1 && this.rl === 1) { this.rl = 2; p.game.sound.play('magin-pistol', p.fig.wp[B.haR], .7, 1, 1.4); } if (this.t < 1.8) return; this.rounds = 9; this.rl = 0; this.t = 0; this.stay = rnd(.2, .7); } if (this.t > (this.stay ??= rnd(.6, 1.8)) && this.wait <= 0) { this.stay = null; this.go('peek'); } return; }
    if (this.s === 'peek') {
      this.low = false; if (this.t < .05) { this.burst = Math.min(this.rounds, 1 + (Math.random() * 3.4 | 0)); this.gap = rnd(.55, .95); } if (!this.sees) { if (this.t > 1.8) this.go(this.lost > 2.5 ? 'seek' : this.spare ? 'cover' : 'seek'); return; } if (d < 1.5 && !p.place.stay) { A.copy(p.pos).sub(this.seenAt).setY(0).normalize(); p.want.addScaledVector(A, 1.1); }
      if (this.wait > 0 || p.pain > 1.15 || Math.abs(turn(p)) > .35) return; if ((this.gap -= dt) < 0 && this.burst > 0) { this.fire(clamp(this.t / 2.2)); this.burst--; this.gap = rnd(.24, .48); } if (this.burst <= 0 && this.gap < 0) { if (this.rounds <= 0 || this.spare && Math.random() < .75) { if (this.spare && Math.hypot(this.spare.x - p.pos.x, this.spare.z - p.pos.z) < .7) this.go('cover'); else this.go('seek'); if (!this.spare && this.rounds <= 0) this.go('cover'); } else if (Math.random() < .5) this.go('seek'); else { this.t = .06; this.burst = 2; this.gap = rnd(.5, 1.1); } }
    }
  }
  /** one shot. sure = 0..1, how long they have been at it */
  fire(sure) {
    const p = this.p, g = p.game, i = this.item, H = g.body.head; if (!i || this.rounds <= 0) return; const from = i.muzzle(new THREE.Vector3()); /* somebody is in the way: most of the time they will not risk it, and look for a better spot */ E.subVectors(H, from); const l = E.length(), shield = p.people.on.find(o => o !== p && o.up && (o.lockon.lock || o.fig.wp[1].distanceTo(from) > .5) && segment(o.fig.wp[2], from, H) < .3); if (shield && Math.random() < .85) { this.burst = 0; if (Math.random() < .5) { this.spare = null; this.go('seek'); this.route = this.path(this.strafe(l)); } return; } this.rounds--; const speed = g.health.speed, chance = clamp(.4 + .26 * sure - this.d * .028 - speed * .13 - p.pain * .3 - (g.car.seated ? .18 : 0), .07, .75), hits = Math.random() < chance, to = D.copy(H); to.y -= hits ? rnd(.05, .55) : rnd(-.35, .4);
    E.subVectors(to, from); F.set(-E.z, 0, E.x).normalize(); if (!hits) to.addScaledVector(F, (Math.random() < .5 ? -1 : 1) * rnd(.3, .75)); else to.addScaledVector(F, rnd(-.1, .1)); const dir = new THREE.Vector3().subVectors(to, from).normalize(); g.incoming(from, dir, .55, p, i.what); this.shotAt = g.time; const q = i.root.quaternion; g.sound.shot(i.def.sound, from, false, false); g.fx.flash(from, dir, q, i.def.blast, false, false); p.sp.tx.v += .7; p.sp.aR.v += 1.6; p.sp.eR.v += 1.2; this.kick = 1;
  }
  /** a spot near them that hides somebody who ducks and not somebody who stands; behind something taller will do as well */
  cover() {
    const p = this.p, N = p.people.navAt(p.pos), eye = this.seenAt, phys = p.game.physics; N.spread(N.cell(p.pos), 9); let best = null, top = -1e9; const c = v(); for (let n = 0, k = 0; n < 500 && k < 46; n++) { const m = N.near(p.pos, 8); if (m < 0 || N.far[m] > 1e8) continue; N.at(m, c); const d = Math.hypot(c.x - eye.x, c.z - eye.z); if (d < 3.2 || d > 17) continue; k++; const y = p.people.ground(c); if (y > .3) continue; A.set(c.x, .72, c.z).sub(eye); const l = A.length(), low = phys.cast(eye, A.divideScalar(l), l - .1); if (!low || low.t < l - 2.2) continue; C.set(c.x, 1.5, c.z).sub(eye); const l2 = C.length(), high = phys.cast(eye, C.divideScalar(l2), l2 - .1), s = -N.far[m] - Math.abs(d - 8) * .4 + (high ? -6 : 3) - Math.min(...p.people.on.map(o => o === p ? 9 : Math.hypot(o.pos.x - c.x, o.pos.z - c.z))) * -.3; if (s > top) { top = s; best = c.clone(); } } return best;
  }
  strafe(d) { const p = this.p; A.copy(p.pos).sub(this.seenAt).setY(0).normalize(); const s = Math.random() < .5 ? 1 : -1, o = v().set(-A.z * s, 0, A.x * s).multiplyScalar(rnd(1.2, 3)).addScaledVector(A, d < 5 ? 1.5 : d > 10 ? -2.5 : 0).add(p.pos); p.game.range.lot.keep(o, .6, { x: 20, back: 6, far: -66, h: 6 }); return o; }
  path(to) { const r = this.p.people.navAt(this.p.pos).route(this.p.pos, A.copy(to).setY(0)); return r?.length ? r : null; }
  arrived() { const p = this.p, r = this.route; while (r.length && Math.hypot(r[0].x - p.pos.x, r[0].z - p.pos.z) < (r.length > 1 ? .5 : .22)) r.shift(); return !r.length; }
  // ---------- moving
  steer(w) {
    const p = this.p, l = 1 - .5 * Math.abs(p.limp), d = this.d ?? 9; p.turnTo = Math.atan2(-(this.seenAt.x - p.pos.x), -(this.seenAt.z - p.pos.z)); const slow = l * (1 - .35 * clamp(p.pain)) * p.tempo; w.set(0, 0, 0);
    if (this.kind === 'pistol') { if (this.s === 'seek' && this.route?.length) { this.along(w, SPEED.pistol * slow); if (d > 5 || !this.sees) p.turnTo = Math.atan2(-w.x, -w.z); } return; }
    if (this.s === 'near') { if (d > 2.2 || !this.sees) { if (!this.route || (this.again = (this.again ?? 0) - p.dt) < 0) { this.again = .5; this.route = this.path(this.seenAt); } if (this.route) { this.arrived(); if (this.route.length) this.along(w, SPEED[this.kind] * slow); p.turnTo = Math.atan2(-w.x, -w.z); p.fast = 1; } } else { A.copy(this.seenAt).sub(p.pos).setY(0); const keep = this.kind === 'knife' ? 1 : .92; if (d > keep) w.copy(A).multiplyScalar(Math.min(1.9, .4 + (d - keep) * 2.4) * slow / d); } }
    else if (this.s === 'ring' || this.s === 'back') { A.copy(p.pos).sub(this.seenAt).setY(0).normalize(); const want = this.s === 'back' ? 1.6 : 1.5; w.copy(A).multiplyScalar(clamp((want - d) * 2, -1, 1.3) * slow); const s = this.bold > .67 ? 1 : -1; w.x -= A.z * s * .55; w.z += A.x * s * .55; }
  }
  along(w, sp) { const p = this.p, g = this.route[0]; w.set(g.x - p.pos.x, 0, g.z - p.pos.z); const d = w.length() || 1; w.multiplyScalar(Math.min(sp, .8 + d * 2.4) / d); }
  // ---------- what the arms do
  arms() {
    const p = this.p, now = p.game.time, [L, Rr] = p.arms, set = (a, k, rate = 9) => { if (a.grip || a.kind === 'wound' && a.goal && p.pain > .75 && k !== 'fist') return; if (a.kind !== k || !a.goal) { const w = a.w; p.arm(a, k, 1, rate); if (w > .3) a.age = .2; } a.until = now + .3; };
    if (this.s === 'draw') { set(Rr, 'draw', 11); if (this.kind === 'knife') set(L, 'box', 7); return; }
    if (this.kind === 'pistol') { const up = this.s === 'peek' || this.s === 'seek' && now - (this.shotAt ?? -9) < 1 || this.sees && this.s === 'seek' && this.d < 5; this.aiming(up); set(Rr, up ? 'aim' : 'low', 9); set(L, up ? 'aid' : 'low', 8); return; }
    const h = this.hit, near = this.d < 4.5; if (h) { const a = h.s > 0 ? Rr : L, o = h.s > 0 ? L : Rr; set(a, 'fist', 15); set(o, 'box', 9); return; } if (near) { set(L, 'box'); set(Rr, 'box'); }
  }
  /** where the gun points: at you, only not quite steady */
  aiming() { const p = this.p, t = p.game.time; A.copy(this.seenAt); A.y -= .22; A.sub(p.fig.wp[2]).setY(A.y - .28); const l = A.length() || 1; A.divideScalar(l); const k = .02 + .03 * clamp(p.pain); A.x += Math.sin(t * 1.9 + p.phase) * k; A.y += Math.sin(t * 2.7 + p.phase * 2) * k + (this.kick ?? 0) * .14; this.kick = (this.kick ?? 0) * Math.exp(-p.dt * 11); this.aimDir.copy(A).normalize(); }
  /** the point and the turn of a hand for the kinds of reaching that belong to fighting. Gives back false if it is not one of them. Pt = where the palm goes, Nw = away from what it touches */
  reach(a, Pt, Nw, pole) {
    const p = this.p, f = p.fig, R3 = p.look.rest[3], k = a.kind, at = (bone, x, y, z) => f.toWorld(bone, E.set(x, y, z), Pt), t = p.game.time;
    if (k === 'aim' || k === 'aid') { at(2, .05, R3.y - .015, R3.z); const d = this.aimDir, sd = F.crossVectors(d, Y).normalize(); Pt.addScaledVector(d, k === 'aim' ? .43 : .4).addScaledVector(sd, k === 'aim' ? .02 : -.03); if (k === 'aid') { Pt.y -= .035; Nw.copy(sd).multiplyScalar(-1).addScaledVector(Y, -.3).normalize(); } else Nw.copy(sd); pole.set(a.s * .55, -.9, .1); if (k === 'aim') this.turn(a, d, 0); return true; }
    if (k === 'low') { /* the gun held close, muzzle down */ at(2, a.s > 0 ? .06 : .0, R3.y - .27, R3.z - .3); D.set(-.25, -.75, -.6).applyQuaternion(f.wq[2]).normalize(); Nw.set(a.s, 0, 0).applyQuaternion(f.wq[2]); if (a.s > 0) this.turn(a, D, 0); else { Pt.y -= .02; a.fix = null; } pole.set(a.s * .7, -.7, .2); return true; }
    if (k === 'draw') { at(0, a.s * .15, p.look.rest[0].y + .06, p.look.rest[0].z + .07); Nw.set(.3, 0, 1).applyQuaternion(f.wq[0]).normalize(); pole.set(a.s * .7, .1, .8); return true; }
    if (k === 'fist') {
      const h = this.hit; if (!h) { a.goal = 0; return false; } const u = smooth(0, h.wind, h.t), g = smooth(h.wind, h.wind + h.go, h.t), back = smooth(h.wind + h.go + .02, h.wind + h.go + .16, h.t); at(2, a.s * (.17 + (h.wide ? .14 : .03) * u), R3.y - (h.low ? .2 : .02) - .03 * u, R3.z - .3 + (this.kind === 'knife' ? .16 : .2) * u); D.copy(this.seenAt); D.y -= h.low ? .5 : .04; A.subVectors(D, f.wp[2]).setY(0).normalize(); D.addScaledVector(A, .1); if (h.wide) { F.crossVectors(A, Y); Pt.addScaledVector(F, a.s * .12 * Math.sin(g * Math.PI)); } Pt.lerp(D, g * (1 - back * .8)); Nw.set(a.s * (h.wide ? .2 : 1), 0, .1).applyQuaternion(f.wq[2]).normalize(); pole.set(a.s * (h.wide ? 1 : .5), h.wide ? -.2 : -.8, .3); if (this.kind === 'knife' && this.item) { D.copy(A); D.y = h.low ? .15 : -.1; this.turn(a, D.normalize(), 1); } return true;
    }
    return false;
  }
  /** the hand turned so that what it holds points along d */
  turn(a, d, knife) { const q = a.fix ??= new THREE.Quaternion(); A.copy(d).negate(); C.crossVectors(Y, A).normalize(); if (knife) { /* the blade is the knife's own up */ F.crossVectors(C, d).normalize(); q.setFromRotationMatrix(M.makeBasis(C, d, F.negate().multiplyScalar(-1))).multiply(KNIFEi); } else { F.crossVectors(A, C); q.setFromRotationMatrix(M.makeBasis(C, F, A)).multiply(GUN); } a.fixAt = this.p.game.time; }
}
const turn = p => Math.atan2(Math.sin((p.turnTo ?? p.yaw) - p.yaw), Math.cos((p.turnTo ?? p.yaw) - p.yaw));
/** how far p is from the line between a and b */
const S1 = v(), S2 = v(); function segment(p, a, b) { S1.subVectors(b, a); const t = clamp(S2.subVectors(p, a).dot(S1) / Math.max(1e-6, S1.lengthSq())); return S1.multiplyScalar(t).add(a).distanceTo(p); }
