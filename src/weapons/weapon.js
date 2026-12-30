// One weapon: how it sits in the hands, how its moving parts work, and what happens when the trigger is pulled.
// The differences between weapons live in defs.js; this file only knows four ways a weapon can work: auto, pump, bolt and revolver.
import * as THREE from 'three';
import { Item } from './item.js';
import { WEAPONS } from './defs.js';
import { Spring, ease, clamp, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';
import { freeze, thaw } from './still.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), U = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), E = new THREE.Euler(), ZAX = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1);
const FEED = .9, SHUT = .08;                                    // how far back a bolt must come to feed, how far forward to close

export class Weapon extends Item {
  constructor(game, id) {
    super(game, 'weapon', id); this.id = id; const d = this.def = WEAPONS[id], G = game.assets.grips[id], P = this.parts;
    if (d.well) for (const k of ['rounds', 'mag']) { P[k]?.removeFromParent(); delete P[k]; }                     // the model has a magazine drawn in; the real one is its own thing (ammo.js)
    this.pos = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.mode = 0; this.on = {}; this.last = -9; this.trig = 0; this.age = 1; this.aim = 0; this.mag = null; this.chamber = null; this.back = 0; this.rear = false; this.locked = false; this.cyc = -1; this.cocked = false; this.lift = 0; this.lamp = true;
    const k = d.kick; this.sp = { up: new Spring(k.settle, k.damp), yaw: new Spring(k.settle, k.damp), roll: new Spring(k.settle * 1.2, k.damp), back: new Spring(k.settle * 1.5, Math.min(1, k.damp + .1)) };
    const m = this.handle('main', G.main, { bias: -.02 }); for (const s of ['left', 'right']) m.frame[s] = new THREE.Matrix4().setPosition(V.setFromMatrixPosition(m.frame[s])); // the barrel points exactly where the controller points
    if (G.support) this.handle('support', G.support, { ok: s => this.hand('main') && this.holds[s] === undefined, reach: .13 });
    if (G.fore) this.handle('fore', G.fore, { part: d.action === 'pump' ? P.pump : null, reach: .13, ok: () => !this.on.under || this.on.under.kind !== 'foregrip' });
    const b = d.bolt; if (b && b.handle !== 'fore') this.handle('action', G[b.handle], { part: P[b.handle], reach: .085, bias: .012, ok: () => this.held });
    if (d.action === 'pump') this.saddle();
    if (d.action === 'revolver') this.wheel();
    if (P.cover) this.cover = 0; this.sights = 0; this.loose(d.mass, { slices: 5 }); this.reload(); this.dirty = true; this.root.updateMatrixWorld(true); this.settle();
  }
  unpark() { thaw(this); super.unpark(); }
  park(s) { thaw(this); this.hung = 0; super.park(s); }
  /** a foregrip gives the front hand a second place to hold */
  setGrip2(a) { const o = this.hand('grip2') ?? (a && this.hand('fore')); if (o) o.drop(true); delete this.handles.grip2; if (!a) return; const h = this.handle('grip2', this.game.assets.grips.foregrip.main, { reach: .13 }), p = a.root.position, T = new THREE.Matrix4().makeTranslation(p.x, p.y, p.z); for (const s of ['left', 'right']) { h.m[s].premultiply(T); h.palm[s].applyMatrix4(T); h.frame[s].premultiply(T); } }
  /** let go near a holster or its place on the wall and it goes there */
  letGo(hand) { const h = this.holds[hand.side], last = Object.keys(this.holds).length === 1; if (h && last) { const g = this.game, s = g.body.spotFor(this, hand.palm); if (s || g.shelve(this, hand.palm, true)) { delete this.holds[hand.side]; this.onLetGo(hand, h); if (s) g.body.hang(this, s); else g.shelve(this, hand.palm); this.snd('holster', .55); hand.input.buzz(.35, 20); return; } } super.letGo(hand); }
  settle() { this.root.matrixWorld.decompose(this.pos, this.quat, S); }
  modeName() { return this.def.modes[this.mode]; }
  snd(name, gain = .6, rate = 1) { this.game.sound.play(name, V.setFromMatrixPosition(this.root.matrixWorld), gain, rate); }
  buzz(p, ms) { for (const s of ['left', 'right']) if (this.holds[s]) this.game.hands[s].input.buzz(this.holds[s].id === 'main' ? p : p * .7, ms); }

  // ---------- rounds
  /** full and ready, as it hangs on the wall: magazine in, nothing in the chamber */
  reload() {
    const d = this.def; thaw(this); this.hung = 0; if (d.well) { if (!this.mag) { const m = this.game.newMag(this.id); this.seat(m, true); } this.mag.fill(); } else if (d.action === 'pump') { this.tube = d.cap; this.showSaddle(4); } else if (d.action === 'revolver') { this.wheelRounds.fill('live'); this.showWheel(); }
  }
  count() { return this.def.action === 'revolver' ? this.wheelRounds.filter(r => r === 'live').length : (this.mag?.count ?? this.tube ?? 0) + (this.chamber === 'live' ? 1 : 0); }
  seat(mag, quiet) { this.mag = mag; mag.weapon = this; mag.park({ at: this.root, pose: new THREE.Matrix4() }); if (!quiet) { this.snd('magin-' + this.def.sound, .75); this.buzz(.5, 28); } }
  /** the button: let the magazine go */
  releaseMag() { const m = this.mag; if (!m) return; this.mag = null; this.snd('magout-' + this.def.sound, .7); this.buzz(.25, 15); m.release(this); }
  feed() { const inf = settings.ammo === 'endless'; if (this.def.action === 'pump') { if (this.tube > 0) { if (!inf) this.tube--; this.chamber = 'live'; } } else if (this.mag?.count > 0) { if (!inf) { this.mag.count--; this.mag.show(); } this.chamber = 'live'; } }
  empty() { return this.def.action === 'pump' ? this.tube === 0 : !!this.mag && this.mag.count === 0; }
  /** what was in the chamber comes out */
  eject() {
    const c = this.chamber; this.chamber = null; if (!c) return; const d = this.def, at = this.at.eject, e = d.eject ?? [2, 1, .3]; M.copy(this.root.matrixWorld).multiply(N.makeTranslation(at.x, at.y, at.z)); const r = () => .85 + Math.random() * .3;
    V.set(e[0] * r(), e[1] * r(), e[2] * r()).applyQuaternion(this.root.getWorldQuaternion(Q)).add(this.velocity(W)); this.game.fx.eject(d.casing, M, V, c === 'live'); if (c === 'spent') { W.setFromMatrixPosition(M); this.game.fx.smoke(W, V.multiplyScalar(.35), .55, .008, .07, .16); }
  }
  velocity(out) { const h = this.hand('main') ?? this.hand('fore'); return h ? h.input.velocity(out).multiplyScalar(.6) : out.set(0, 0, 0); }

  // ---------- the bolt, slide or pump: one number, 0 shut to 1 fully back
  carrier(dt) {
    const d = this.def, b = d.bolt; if (!b) return; const pump = d.action === 'pump', manual = pump || d.action === 'bolt', h = pump ? this.hand('fore') : this.hand('action'), was = this.back;
    if (this.cyc >= 0) { // thrown back by a shot
      this.cyc += dt / d.cycle; if (this.cyc > .44 && !this.rear) this.cyc = .44;                                     // a slow frame may not skip the far end
      const t = this.cyc; this.back = t < .38 ? smooth(0, .38, t) : t < .5 ? 1 : Math.max(0, 1 - (t - .5) / .5);
      if (this.rear && b.stays && this.empty()) { this.locked = true; this.back = 1; this.cyc = -1; this.snd('lock', .5); } else if (t >= 1) { this.back = 0; this.cyc = -1; }
    } else if (h) this.work(h, dt); else { this.ref = null;
      if (this.locked) this.back += (1 - this.back) * ease(30, dt); else if (!manual) { if (this.rear && b.stays && this.empty()) { this.locked = true; } else this.back = Math.max(0, this.back - dt * 15); } else if (d.action === 'bolt' && this.back < .12) { this.back = Math.max(0, this.back - dt * 6); if (this.back === 0) this.lift = Math.max(0, this.lift - dt * 7); }
      else if (pump && this.back < .3) this.back = Math.max(0, this.back - dt * 5); }
    if (d.action === 'bolt' && (this.liftWas ?? 0) < .9 && this.lift >= .9) { this.snd('lift-rifle', .6); this.buzz(.3, 15); } if (d.action === 'bolt' && this.liftWas > .1 && this.lift <= .1 && this.back < .05) { this.snd('drop-rifle', .65); this.buzz(.4, 20); this.cocked = true; } this.liftWas = this.lift;
    if (!this.rear && this.back > FEED) { this.rear = true; this.eject(); this.cocked = d.action !== 'bolt'; if (this.cyc < 0) { this.snd('back-' + d.sound, .75); this.buzz(.45, 22); } }
    else if (this.rear && this.back < SHUT) { this.rear = false; this.feed(); if (this.cyc < 0 || manual) { this.snd('fwd-' + d.sound, .8); this.buzz(.55, 26); } }
    if (this.back !== was) this.dirty = true;
  }
  /** a hand on the moving part: it follows the hand exactly, and never drifts away from it */
  work(h, dt) {
    const d = this.def, b = d.bolt, p = V.copy(h.input.pos).applyMatrix4(M.copy(this.root.matrixWorld).invert()); if (this.def.action === 'pump' || this.ref === null || !this.ref) this.ref ??= { z: p.z - this.back * b.throw, y: p.y - this.lift * .05 };
    if (d.action === 'pump' && !this.open && this.back < SHUT) { this.back = 0; this.ref.z += (p.z - this.ref.z) * ease(6, dt); return; }             // locked until it has fired
    let z = (p.z - this.ref.z) / b.throw; if (z < 0) { this.ref.z = p.z; z = 0; } else if (z > 1) { this.ref.z = p.z - b.throw; z = 1; }
    if (d.action === 'bolt') {
      if (this.back < .04) { let l = (p.y - this.ref.y) / .05; if (l < 0) { this.ref.y = p.y; l = 0; } else if (l > 1) { this.ref.y = p.y - .05; l = 1; } if (z > .3) { this.lift = Math.min(1, this.lift + dt * 9); this.ref.y = p.y - this.lift * .05; } else this.lift = l; if (this.lift < .96) { this.back = 0; if (z > .36) this.ref.z = p.z - .36 * b.throw; return; } } else { this.ref.y = p.y - .05; this.lift = 1; }
    }
    if (this.locked) { if (z > .97) this.locked = false; else z = Math.max(z, .93); } this.back = z;
    if (d.action === 'pump' && this.rear === false && this.back > SHUT) this.open = true;
  }
  /** may the pump move? after a shot, with nothing chambered, or when the player unlocks it */
  get open() { return this.unlocked || this.chamber !== 'live'; } set open(v) { this.unlocked = v; }

  // ---------- firing
  trigger(dt) {
    const h = this.hand('main'), i = h?.input, d = this.def, v = i ? i.trigger.v : 0; if (Math.abs(v - this.trig) > .002) { this.trig = v; this.dirty = true; } if (!h) return; if (d.action === 'revolver') return this.wheelTrigger(v, dt);
    const now = this.game.time, gap = 60 / d.rpm, ready = this.back < SHUT && this.cyc < 0 && this.lift < .1; if (i.trigger.hit) this.fresh = true; if (!i.trigger.down) this.fresh = false;
    if (!i.trigger.down || (this.modeName() !== 'auto' && !this.fresh)) return; if (now - this.last < gap) return;
    if (ready && this.chamber === 'live') { this.fire(); this.fresh = false; this.last = this.modeName() === 'auto' && now - this.last < gap * 1.8 ? this.last + gap : now; }
    else if (i.trigger.hit || this.fresh) { this.fresh = false; if (this.cyc < 0) { this.snd('dry', this.cocked ? .55 : .25, d.action === 'auto' ? 1 : .85); i.buzz(.15, 10); this.cocked = false; } }
  }
  fire() {
    const d = this.def, g = this.game, k = d.kick, quiet = this.on.muzzle?.kind === 'suppressor'; const mz = this.muzzle(new THREE.Vector3()), dir = this.line(mz, U).clone(), went = [];
    for (let i = 0; i < (d.pellets ?? 1); i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * d.spread; V.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyQuaternion(this.root.getWorldQuaternion(Q)); went.push(W.copy(dir).add(V).normalize().clone()); g.shoot(mz, W, d.power, this.what); }
    const burst = g.time - (this.shotAt ?? -9) < .16; this.shotAt = g.time; if (!quiet && this.hand('main') && mz.z > 84) g.people.witness.report('shot', null, mz); g.online?.shot(this, mz, this.root.getWorldQuaternion(Q), quiet, burst, went); g.sound.shot(d.sound, mz, quiet, burst); g.fx.flash(mz, dir, this.root.getWorldQuaternion(new THREE.Quaternion()), d.blast, quiet, burst); this.heat = Math.min(3, (this.heat ?? 0) + d.power * (quiet ? .9 : .7)); g.shots++;
    if (d.action === 'revolver') { const c = this.parts.cylinder.getWorldPosition(new THREE.Vector3()).addScaledVector(dir, .022); for (const x of [-1, 1]) { V.set(x, .1, -.2).applyQuaternion(this.quat).multiplyScalar(.045); g.fx.puff({ p: c, dir: V, life: .04, s0: .022, c: [1, .55, .2], glow: 2.5, kind: 2 }); g.fx.smoke(c, V.multiplyScalar(22), .5, .01, .07, .2); } }      // the gap in front of the wheel spits too
    const two = this.hand('support') || this.hand('fore') || this.hand('grip2') || this.hand('mag'), firm = (two ? d.support : 1) * (this.shouldered ? d.shoulder : 1) * (quiet ? .88 : 1) * (this.on.under?.kind === 'foregrip' && this.hand('grip2') ? .8 : 1) * settings.recoil, s = this.sp, j = (a, by = .2) => a * (1 - by / 2 + Math.random() * by), w = k.settle * 6.283 * 1.9;
    s.up.v += j(k.up) * w * firm; s.yaw.v += (Math.random() - .5) * 2 * k.side * w * firm; s.roll.v += (Math.random() - .35) * 2 * k.roll * w * firm; s.back.v += j(k.back) * w * 1.5 * (two ? .8 : 1) * (this.shouldered ? .7 : 1) * settings.recoil;
    this.buzz(quiet ? d.buzz[0] * .75 : d.buzz[0], d.buzz[1]); if (this.cover === 0) this.cover = .001;
    if (d.action === 'auto') { this.chamber = 'spent'; this.cyc = 0; } else if (d.action !== 'revolver') { this.chamber = 'spent'; this.unlocked = true; } this.cocked = false; this.dirty = true;
  }
  /** the barrel goes on smoking for a moment after the last shot */
  steam(dt) { const now = this.game.time; this.heat = Math.max(0, this.heat - dt * .5); if (this.parked) { this.heat = 0; return; } if (now - this.shotAt < .12) return; this.puffAt = (this.puffAt ?? 0) + dt * (5 + this.heat * 9); if (this.puffAt > 1) { this.puffAt = Math.min(1, this.puffAt - 1); this.game.fx.wisp(this.muzzle(W), null, Math.min(1, this.heat)); } }
  muzzle(out) { const m = this.on.muzzle; return m ? out.copy(m.at.muzzle).applyMatrix4(m.root.matrixWorld) : out.copy(this.at.muzzle).applyMatrix4(this.root.matrixWorld); }
  sightHeight() { const t = this.on.top; return t ? t.root.position.y + t.at.sight.y : this.at.sight.y; }
  /** from the muzzle to where the sights cross at the zero distance */
  line(from, out) { return out.set(0, this.sightHeight(), -this.def.zero).applyMatrix4(this.root.matrixWorld).sub(from).normalize(); }

  // ---------- the revolver's wheel
  wheel() {
    const P = this.parts, C = P.crane, K = P.cylinder; this.wheelRounds = Array(6).fill('live'); this.slot = 0; this.turn = 0; this.swing = 0; this.wide = false; this.hammer = 0; this.root.updateMatrixWorld(true); C.attach(K); C.attach(P.ejector); for (let i = 0; i < 6; i++) { K.attach(P['case' + i]); K.attach(P['lead' + i]); }
    for (const k of ['cylinder', 'ejector', ...[0, 1, 2, 3, 4, 5].flatMap(i => ['case' + i, 'lead' + i])]) { P[k].userData.p0 = P[k].position.clone(); P[k].userData.q0 = P[k].quaternion.clone(); }
  }
  showWheel() { for (let i = 0; i < 6; i++) { this.parts['case' + i].visible = !!this.wheelRounds[i]; this.parts['lead' + i].visible = this.wheelRounds[i] === 'live'; } }
  wheelTrigger(v) {
    if (this.wide || this.swing > .02) { this.pulled = v > .3; return; } if (v < .2) this.pulled = false; if (this.pulled) return;
    const at = this.single ? .32 : .72; if (!this.single) { const t = smooth(.16, .62, v); this.hammer = t; this.turn = this.slot + t; if (t > .98 && !this.ticked) { this.ticked = true; this.snd('tick-revolver', .35); this.hand('main').input.buzz(.12, 8); } if (v < .16) this.ticked = false; }
    if (v >= at) { if (!this.single) this.slot++; this.turn = this.slot; this.single = false; this.pulled = true; this.ticked = false; this.hammer = 0; const n = ((this.slot % 6) + 6) % 6; if (this.wheelRounds[n] === 'live') { if (settings.ammo !== 'endless') this.wheelRounds[n] = 'spent'; this.showWheel(); this.fire(); } else { this.snd('dry', .7, .8); this.hand('main').input.buzz(.25, 14); } this.dirty = true; }
  }
  cock() { if (this.single || this.wide) return; this.single = true; this.slot++; this.snd('cock-revolver', .6); this.hand('main')?.input.buzz(.3, 18); }
  /** open it; again to push the empties out; again to close */
  wheelButton() { if (!this.wide) return this.setWide(true); if (this.wheelRounds.some(r => r === 'spent')) return this.dump(true); this.setWide(false); }
  setWide(on) { if (this.wide === on) return; this.wide = on; if (this.single) { this.single = false; } this.hammer = 0; this.snd(on ? 'open-revolver' : 'close-revolver', .75); this.buzz(on ? .3 : .55, 24); this.dirty = true; }
  dump(all) {
    let n = 0; const K = this.parts.cylinder; K.updateWorldMatrix(true, false); const back = V.set(0, 0, 1).applyQuaternion(K.getWorldQuaternion(Q)).clone(); this.velocity(U); for (let i = 0; i < 6; i++) { const r = this.wheelRounds[i]; if (!r || (r === 'live' && !all)) continue; if (r === 'live' && this.wheelRounds.some(x => x === 'spent') && all) continue; M.copy(this.parts['case' + i].matrixWorld); M.multiply(N.makeTranslation(0, 0, .02)); W.copy(back).multiplyScalar(.9 + Math.random() * .4).add(U); this.game.fx.eject('magnum', M, W, r === 'live'); this.wheelRounds[i] = null; n++; }
    if (n) { this.push = 1; this.snd('back-pistol', .5, 1.1); this.game.sound.play('load-revolver', this.pos, .35, 1.2); this.buzz(.35, 25); this.showWheel(); }
  }
  loadWheel() { this.wheelRounds.fill('live'); this.showWheel(); this.snd('load-revolver', .8); this.buzz(.5, 30); }

  // ---------- the shotgun's spare shells
  saddle() { const g = this.game.assets.grips.shell; this.spare = [0, 1, 2, 3].map(i => { const m = this.game.assets.make('shell').root; m.position.copy(this.at['saddle' + i]); m.rotation.x = Math.PI / 2; this.root.add(m); m.traverse(o => { o.frustumCulled = false; }); const h = this.handle('spare' + i, g.main, { reach: .075, bias: .01, ok: () => this.held && m.visible }); h.at = m.position; for (const s of ['left', 'right']) h.palm[s].copy(m.position).add(V.set(-.03, -.02, .03)); h.take = () => { m.visible = false; return this.game.newShell(); }; return m; }); }
  showSaddle(n) { this.spare?.forEach((m, i) => { m.visible = i < n; }); }
  loadShell() { this.tube++; this.gate = 1; this.snd('shell-in', .75, .94 + this.tube * .02); this.buzz(.4, 24); }

  // ---------- buttons on the main hand
  buttons() {
    const h = this.hand('main'); if (!h) return; const i = h.input, d = this.def;
    if (i.a.hit) { if (d.action === 'revolver') this.wheelButton(); else if (this.mag) this.releaseMag(); }
    if (i.b.hit) { if (d.action === 'revolver') this.cock(); else if (this.locked) { this.locked = false; this.ref = null; } else if (d.action === 'pump') { if (!this.unlocked && this.chamber === 'live') { this.unlocked = true; this.snd('switch', .5); i.buzz(.2, 12); } } else if (d.modes.length > 1) { this.mode = (this.mode + 1) % d.modes.length; this.snd('switch', .6); i.buzz(.25, 12); this.dirty = true; } }
    const f2 = this.hand('grip2'); if (f2?.input.a.hit) { const u = this.on.under; u.detach(); f2.take(u.handles.main); return; }
    if (i.stick.hit && !(i.side === 'left' && Math.hypot(i.x, i.y) > .3)) { /* pushed forward it means: run */ const L = Object.values(this.on).filter(a => a?.at.light); if (L.length) { this.lamp = !this.lamp; this.snd('switch', .5, 1.3); i.buzz(.15, 10); } }
    if (d.action === 'revolver' && this.wide && this.swing > .9) { const w = i.spin(V).applyQuaternion(Q.copy(i.quat).invert()); if (w.z < -7) this.setWide(false); W.set(0, 1, 0).applyQuaternion(this.quat); U.set(0, 0, -1).applyQuaternion(this.quat); if (U.y > .75) this.dump(false); }
  }

  // ---------- holding it
  onGrab(hand, h) { this.age = 0; if (!this.wasHeld) this.settle(); this.wasHeld = true; if (h.id === 'action') this.ref = null; if (h.id === 'fore' || h.id === 'grip2') { this.ref = null; if (!this.hand('main')) this.carry = null; } if (h.id === 'main') this.fresh = false; this.game.lastWeapon = this; }
  onLetGo(hand, h) { this.age = 0; const S2 = ['left', 'right'].filter(s => this.holds[s]); if (h?.id === 'main' && S2.some(s => /fore|grip2/.test(this.holds[s].id))) this.carry = M.copy(this.game.hands[S2[0]].input.matrix).invert().multiply(N.compose(this.pos, this.quat, ONE)).clone();
    if (S2.length && !this.hand('main') && !this.hand('fore') && !this.hand('grip2')) for (const s of S2) { delete this.holds[s]; this.game.hands[s].drop(true); } if (!this.held) { this.wasHeld = false; this.shouldered = false; } }
  target(p, q) {
    const main = this.hand('main'), fore = this.hand('fore') ?? this.hand('grip2'), fh = fore && this.holds[fore.side];
    if (!main) { if (!fore) return false; if (!this.carry) this.carry = fh.frame[fore.side].clone().invert(); M.copy(fore.input.matrix).multiply(this.carry).decompose(p, q, S); return true; }
    const mh = this.holds[main.side], a = V.setFromMatrixPosition(mh.frame[main.side]); q.copy(main.input.quat);
    if (fore) { const f = W.setFromMatrixPosition(fh.frame[fore.side]).sub(a), want = U.copy(fore.input.pos).sub(main.input.pos); if (want.length() > .08) { f.normalize().applyQuaternion(q); want.normalize(); R.setFromUnitVectors(f, want); if (f.dot(want) > .35) q.premultiply(R); } }
    p.copy(a).applyQuaternion(q).negate().add(main.input.pos); return true;
  }
  update(dt) {
    if (this.held) {
      this.age += dt; const two = this.hand('main') && (this.hand('fore') || this.hand('grip2') || this.hand('support')), d = this.def; if (this.target(TP, TQ)) {
        const soft = clamp(this.age / .22), r = (12 + (d.follow - 12) * soft) * (two ? 1.25 : 1), s = (12 + (d.swing - 12) * soft) * (two ? 1.35 : 1), real = this.game.realDt; if (this.pos.distanceToSquared(TP) > 4) { this.pos.copy(TP); this.quat.copy(TQ); } this.pos.lerp(TP, ease(r, real)); this.quat.slerp(TQ, ease(s, real));
      }
      const k = this.sp; k.up.step(dt); k.yaw.step(dt); k.roll.step(dt); k.back.step(dt); const a = this.at.grip;
      M.compose(this.pos, this.quat, ONE).multiply(N.makeTranslation(a.x, a.y, a.z + Math.max(-.02, k.back.x))).multiply(N.makeRotationFromEuler(E.set(k.up.x, k.yaw.x, k.roll.x, 'YXZ'))).multiply(N.makeTranslation(-a.x, -a.y, -a.z)); const o = this.nudge; if (o) { /* somebody is in the way */ M.elements[12] += o.x; M.elements[13] += o.y; M.elements[14] += o.z; } this.place(M);
      if (this.at.butt) { V.copy(this.at.butt).applyMatrix4(this.root.matrixWorld); this.shouldered = this.game.body.shoulderDistance(V) < .2; }
      this.buttons(); this.trigger(dt);
    } else if (this.trig) { this.trig = 0; this.dirty = true; }
    if (this.heat > 0) this.steam(dt); if (this.still) return; this.carrier(dt); this.animate(dt); if (this.parked && (this.hung += dt) > .4 && !this.dirty) freeze(this);
  }
  animate(dt) {
    const P = this.parts, d = this.def; let go = this.dirty; const near = (k, goal, rate) => { if (this[k] === goal) return; this[k] += (goal - this[k]) * ease(rate, dt); if (Math.abs(this[k] - goal) < .002) this[k] = goal; go = true; };
    if (d.action === 'revolver') { near('swing', this.wide ? 1 : 0, 16); if (!this.trig && !this.single) near('hammer', 0, 20); else if (this.single) near('hammer', 1, 25); if (this.trig < .16) near('turn', this.slot, 20); if (this.push) { this.push = Math.max(0, this.push - dt * 3.5); go = true; } }
    if (this.cover > 0 && this.cover < 1) { this.cover = Math.min(1, this.cover + dt * 7); go = true; } if (this.gate > 0) { this.gate = Math.max(0, this.gate - dt * 5); go = true; } near('sights', this.on.top ? 1 : 0, 14); if (this.modeAt === undefined) this.modeAt = this.mode; near('modeAt', this.mode, 24); if (!go) return; this.dirty = false;
    const slide = (p, z) => { p.position.z = p.userData.p0.z + z; }, turn = (p, x, z = 0) => { p.quaternion.copy(p.userData.q0).multiply(Q.setFromEuler(E.set(x, 0, z))); };
    if (P.trigger) turn(P.trigger, -d.trigger * this.trig); const b = d.bolt; if (b) { slide(P[b.part], this.back * b.travel); if (b.part === 'slide') { slide(P.barrel, Math.min(this.back * b.travel, .004)); turn(P.barrel, -Math.min(1, this.back * 6) * .035); } if (d.action === 'bolt') turn(P.bolt, 0, this.lift * b.lift); if (P.pump) slide(P.pump, this.back * b.throw); if (P.charge) slide(P.charge, this.hand('action') ? this.back * b.throw : (this.chargeAt = Math.max(0, (P.charge.position.z - P.charge.userData.p0.z) - dt * 1.2))); if (P.charge && this.chargeAt > 0) this.dirty = true; }
    if (P.selector) turn(P.selector, (d.modes[0] === 'semi' ? -this.modeAt : this.modeAt - 1) * 1.25); if (P.cover) turn(P.cover, 0, -this.cover * 1.9); if (P.gate) turn(P.gate, Math.sin(Math.min(1, this.gate ?? 0) * Math.PI) * .5); if (P.catch) turn(P.catch, 0, this.locked ? .12 : 0);
    if (P.sight_r) { turn(P.sight_r, -this.sights * 1.5); turn(P.sight_f, this.sights * 1.5); }
    if (d.action === 'revolver') { turn(P.crane, 0, smooth(0, 1, this.swing) * 1.45); P.cylinder.quaternion.copy(P.cylinder.userData.q0).multiply(Q.setFromAxisAngle(ZAX, -this.turn * Math.PI / 3)); turn(P.hammer, this.hammer * .62); slide(P.ejector, Math.sin((this.push ?? 0) * Math.PI) * .018); }
    this.root.updateMatrixWorld(true);
  }
}
const TP = new THREE.Vector3(), TQ = new THREE.Quaternion();
