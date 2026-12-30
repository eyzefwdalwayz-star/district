// Things that are made to be thrown: a grenade, a smoke can, a bottle of petrol with a rag in it, and a lighter to go with that. Bottles and bricks are in melee.js: they also hit.
import * as THREE from 'three';
import { Item } from './item.js';
import { clamp, ease } from '../core/spring.js';
import { freeze, thaw } from './still.js';

const v = () => new THREE.Vector3(), V = v(), W = v(), U = v(), A = v(), UP = v().set(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
const stand = s => new THREE.Euler(0, -s * .9, 0), LEVER = 2.05;
/** things in the hand go a little further than a wrist can throw them here */
const arm = o => { const l = o.length(); return l > 1.6 ? o.multiplyScalar(1 + .22 * clamp((l - 1.6) / 2)) : o; };

/** lying on the table it is drawn as one light mesh */
const rest = it => { if (!it.parked?.wall || it.held) { it.lay = 0; thaw(it); return false; } if (!it.still && ++it.lay > 20) freeze(it, .4); return !!it.still; };
class Throwable extends Item {
  constructor(game, id, mass, shapes, o) { super(game, 'throw', id); this.id = id; this.def = { name: o.name, holster: 'clip', tilt: stand }; this.handle('main', game.assets.grips[id].main, { reach: .1, bias: .02 }); this.loose(mass, { shapes, friction: .75, bounce: .3, ...o }); this.prev = v(); }
  letGo(hand) { const one = Object.keys(this.holds).length === 1, g = this.game; if (one && this.safe) { const s = g.body.spotFor(this, hand.palm); if (s || g.shelve(this, hand.palm, true)) { delete this.holds[hand.side]; this.onLetGo?.(hand); if (s) g.body.hang(this, s); else g.shelve(this, hand.palm); g.sound.play('holster', hand.palm, .4, 1.2); hand.input.buzz(.3, 18); return; } } super.letGo(hand); }
  drop(w, s) { super.drop(w && arm(w), s); this.flying = true; this.prev.copy(this.root.position); }
  /** does it meet somebody on its way? */
  meets() { V.copy(this.root.position).sub(this.prev); const l = V.length(); if (l < .004) return null; V.divideScalar(l); const h = this.game.people.cast(this.prev, V, l + .06); this.prev.copy(this.root.position); return h; }
}
/** ring out, lever gone, a few seconds */
export class Charge extends Throwable {
  constructor(game, id) {
    super(game, id, id === 'smoke' ? .42 : .4, id === 'smoke' ? [{ radius: .0285, half: .058, pos: [0, -.004, 0] }, { size: [.026, .03, .03], pos: [0, .065, 0] }] : [{ size: [.05, .062, .05] }, { radius: .029, half: .024 }, { size: [.022, .03, .022], pos: [0, .052, 0] }], { name: id === 'smoke' ? 'Smoke' : 'Grenade', friction: .8, bounce: id === 'smoke' ? .28 : .24 });
    this.pin = true; this.lever = true; this.fuse = id === 'smoke' ? 1.3 : 3.6; this.handle('pin', game.assets.grips[id].pin, { part: this.parts.pin, reach: .085, bias: .035, ok: () => this.pin && !!this.hand('main') }); this.pull = v();
  }
  get safe() { return this.pin; }
  onGrab(hand, h) { if (h.id === 'pin') { this.pull.copy(hand.palmOf()).applyMatrix4(M.copy(this.root.matrixWorld).invert()); this.tug = 0; } }
  /** pulled, or flicked out with the thumb */
  out(hand) {
    this.pin = false; const g = this.game, p = this.parts.pin; p.getWorldPosition(V); p.visible = false; g.sound.play('pin', V, .85, 1, 1); const it = new Pin(g); it.place(M.copy(this.root.matrixWorld).multiply(U4.makeTranslation(0, this.model === 'smoke' ? .0725 : .0595, 0)));
    if (hand) { delete this.holds[hand.side]; hand.held = null; hand.h = null; hand.near = null; hand.held = it; hand.h = it.handles.main; hand.start(); it.grab(hand, hand.h); hand.input.buzz(.6, 40); } else it.drop(W.set(0, 1.1, 0).add(U.set(0, 0, -1).applyQuaternion(this.root.quaternion)), A.set(9, 3, 5)); const m = this.hand('main'); m?.input.buzz(.35, 25);
  }
  spring() { this.lever = false; this.t = 0; const g = this.game, l = this.parts.lever; l.getWorldPosition(V); g.sound.play('lever', V, .8, 1, 1.2); this.game.scene.attach(l); l.traverse(o => { o.castShadow = true; }); this.bit = { o: l, v: v().set(0, 2.4, 0).add(U.set(0, 0, 1.6).applyQuaternion(this.root.quaternion)).add(this.body.on ? A.copy(this.body.body.linvel()).multiplyScalar(.8) : A.set(0, 0, 0)), w: v().set(Math.random() * 14 - 7, 9, Math.random() * 14 - 7), t: 0 }; if (this.id === 'smoke') g.sound.play('lighter-strike', V, .5, .8); }
  update(dt) {
    super.update(); if (rest(this)) return; const g = this.game, m = this.hand('main'), other = this.hand('pin'); if (!this.open) this.idle = 0;
    if (this.pin && other) { const now = V.copy(other.palmOf()).applyMatrix4(M.copy(this.root.matrixWorld).invert()), d = now.distanceTo(this.pull), p = this.parts.pin; p.position.copy(p.userData.p0); p.position.z -= clamp(d - .008, 0, .014); if (Math.floor(d * 150) !== this.tug) { this.tug = Math.floor(d * 150); if (d > .008) other.input.buzz(.18, 8); } if (d > .034) this.out(other); } else if (this.pin) this.parts.pin.position.copy(this.parts.pin.userData.p0);
    if (m && m.input.a.hit) { if (this.pin && !other) this.out(null); else if (!this.pin && this.lever) this.spring(); }
    if (!this.pin && this.lever) { if (m) { /* the lever lifts a hair once nothing but your hand holds it */ this.parts.lever.rotation.x += (-.05 - this.parts.lever.rotation.x) * ease(20, dt); } else if (!this.held && !this.parked) this.spring(); }
    if (this.bit) { const b = this.bit; b.t += dt; b.v.y -= 9.81 * dt; b.o.position.addScaledVector(b.v, dt); const w = b.w.length(); b.o.quaternion.premultiply(Q.setFromAxisAngle(A.copy(b.w).divideScalar(w), w * dt)); const y = g.range.heightAt(b.o.position.x, b.o.position.z) + .006; if (b.o.position.y < y) { b.o.position.y = y; if (b.v.y < -.7) g.sound.play('case-brass', b.o.position, .55, .7, 1); b.v.multiplyScalar(.35); b.v.y = Math.abs(b.v.y) > .3 ? Math.abs(b.v.y) : 0; b.w.multiplyScalar(.4); } if (b.t > 7) { b.o.removeFromParent(); this.bit = null; } }
    if (!this.lever && !this.done) { this.t += dt; if (this.flying && !this.held) { const h = this.meets(); if (h) { const b = this.body.body, l = b.linvel(); V.copy(l); const sp = V.length(); if (sp > 2) { h.who.startle(this.prev, .8); h.who.shove.addScaledVector(V, .08); g.people.voice.say(h.who, 'oof', .6); g.sound.play('punch-body', h.point, clamp(sp * .06), 1.1, 1.4); b.setLinvel({ x: -l.x * .2, y: l.y * .3, z: -l.z * .2 }, true); } } if (this.t > .5 && this.t < this.fuse && this.id === 'grenade') this.warn(); } if (this.t > this.fuse) this.go(); }
    if (this.done && this.cloud && !g.blast.clouds.includes(this.cloud) && !this.held) { this.cloud = null; this.spent = 0; } if (this.spent !== undefined && (this.spent += dt) > 6 && !this.held) this.remove();
  }
  /** people who see it land do not wait for it */
  warn() { if ((this.told = (this.told ?? 0) - 1) > 0) return; this.told = 12; const g = this.game, p = this.root.position; for (const q of g.people.on) { if (!q.up || q.grips.length || q.nerve.mode === 'flee' || q.ran === this) continue; const d = q.pos.distanceTo(p); if (d > 5.5 || !g.blast.clear(q.fig.wp[3], A.copy(p).setY(p.y + .1))) continue; q.ran = this; q.startle(p.clone(), 1); (q.threatV ??= v()).copy(p); q.threat = q.threatV; if (q.foe.on) q.foe.stop(3); q.nerve.run(); if (Math.random() < .6) g.people.voice.say(q, 'gasp', 1); } }
  go() { this.done = true; this.open = true; if (this.id === 'smoke') { this.cloud = this.game.blast.smoke(this); this.game.online?.blast('smoke', this.root.position); return; } const at = v().copy(this.root.position); this.remove(); this.game.blast.boom(at); }
  /** another blast right beside it */
  shock(d) { if (this.id === 'grenade' && !this.done && this.lever && d < 1.4) { this.pin = this.lever = false; this.t = this.fuse - .12 - Math.random() * .2; } }
  remove() { this.bit?.o.removeFromParent(); super.remove(); }
}
const U4 = new THREE.Matrix4();
export class Pin extends Item { constructor(game) { super(game, 'pin', 'pin'); this.handle('main', game.assets.grips.pin.main, { reach: .06 }); this.loose(.02, { shapes: [{ size: [.024, .004, .03], pos: [0, -.001, -.02] }], friction: .6, bounce: .35 }); } }

/** petrol in a bottle. The rag has to burn before it is any use */
export class Molotov extends Throwable {
  constructor(game) { super(game, 'molotov', .75, [{ radius: .0305, half: .05, pos: [0, -.035, 0] }, { radius: .015, half: .065, pos: [0, .085, 0] }], { name: 'Molotov', bounce: .2 }); this.handle('neck', game.assets.grips.molotov.neck, { reach: .08, ok: () => !this.lit }); this.lit = null; this.body.kind = 'glass'; }
  get safe() { return !this.lit; }
  grab(hand, h) { super.grab(hand, h); this.life = 0; }
  light() { if (this.lit) return; this.lit = { p: v(), w: .045, h: .13, id: Math.random(), k: .2, lean: 0, glow: .3 }; this.game.fire.torches.add(this.lit); this.loop = this.game.sound.loop('fire', .35); this.game.sound.play('ignite', this.root.localToWorld(V.copy(this.at.rag)), .3, 1.7, .7); for (const s of ['left', 'right']) if (this.holds[s]) this.game.hands[s].input.buzz(.3, 60); }
  update(dt) {
    if (this.broken) { this.smash(); return; } super.update(); if (rest(this)) { if (!this.game.fire.pools.length) return; thaw(this); this.lay = 0; } const g = this.game, r = this.root.localToWorld(V.copy(this.at.rag)); if (this.lit) { this.idle = 0; const f = this.lit, s = W.subVectors(r, f.p).length() / Math.max(dt, .004); f.k = Math.min(1, f.k + dt * 1.4) * (s > 60 ? 1 : 1); f.p.copy(r); const quick = clamp(s / 9); f.h = .17 + .1 * f.k - .07 * quick; f.w = .042 + .02 * f.k; this.loop?.set(.35 * f.k, 1.2, r); if (Math.random() < dt * 5) g.fx.smoke(A.copy(r).setY(r.y + .14), U.set(0, .7, 0), .9, .03, .16, .1, { c: [.12, .11, .1], g: -.3 }); if (this.parked) this.out(); }
    else if (g.fire.torches.size || g.fire.pools.length) { for (const t of g.fire.torches) if (t.p.distanceTo(r) < .09) { this.catching = (this.catching ?? 0) + dt; if (this.catching > .18) this.light(); return; } A.copy(r).y = g.range.heightAt(r.x, r.z); if (g.fire.pools.length && r.y - A.y < .8 && g.fire.at(A)) this.light(); }
    if (this.flying && !this.held && this.body.on) { const l = this.body.body.linvel(), sp = Math.hypot(l.x, l.y, l.z); this.fast = Math.max(sp, (this.fast ?? 0) * .9); if (sp > 2.2) { const h = this.meets(); if (h) { this.smash(h.point, h.who, V.copy(l).normalize(), h); } } else this.prev.copy(this.root.position); }
  }
  /** it met something hard */
  knock(sp) { if (!this.held && Math.max(sp, this.fast ?? 0) > 2.6) this.broken = true; return this.broken; }
  smash(at, who, dir, h) {
    if (this.gone) return; const g = this.game, p = v().copy(at ?? this.root.position), fire = !!this.lit; shards(g, p, [.42, .2, .05], 34); g.sound.play('glass', p, 1, 1, 2.6); this.remove(); const y = g.range.heightAt(p.x, p.z);
    if (who) { g.people.voice.thud(p, .5, h ? 'chest' : 'chest'); who.shove.addScaledVector(dir, 1.2); g.people.voice.say(who, 'oof', .8); if (!fire) { who.nerve.struck?.(.6); } } for (let i = 0; i < 12; i++) g.fx.puff({ p, v: V.set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(5), dir: V, life: .35, s0: .012, c: fire ? [1, .5, .1] : [.5, .4, .25], glow: fire ? 2.5 : .6, solid: fire ? 0 : .5, kind: 3, g: 9, drag: 1 });
    if (fire) { const F = g.fire, down = p.y - y; g.online?.blast('fire', p); F.spill(V.set(p.x, y, p.z), down > 1.3 && !who ? 1.2 : 1.55); if (who) F.light(who); for (const q of g.people.on) if (q !== who && q.state !== 'gone' && q.fig.wp[1].distanceTo(p) < 1.15) F.light(q); }
  }
  shock() { this.broken = true; }
  out() { this.game.fire.torches.delete(this.lit); this.lit = null; this.loop?.stop(); this.loop = null; }
  remove() { if (this.lit) this.out(); super.remove(); }
}
/** flip it open, thumb on the wheel. The trigger is the wheel */
export class Lighter extends Item {
  constructor(game) { super(game, 'lighter', 'lighter'); this.id = 'lighter'; this.handle('main', game.assets.grips.lighter.main, { reach: .1, bias: .01 }); this.loose(.06, { shapes: [{ size: [.037, .056, .012] }], friction: .5, bounce: .3 }); this.lid = 0; this.want = 0; this.fire = null; }
  letGo(hand) { this.snuff(); this.want = 0; const g = this.game; if (Object.keys(this.holds).length === 1 && g.shelve(this, hand.palm, true)) { delete this.holds[hand.side]; g.shelve(this, hand.palm); return; } super.letGo(hand); }
  onGrab(h) { this.want = 1; this.game.sound.play('lighter-open', h.palm, .5, 1, .7); }
  snuff() { if (!this.fire) return; this.game.fire.torches.delete(this.fire); this.fire = null; }
  update(dt) {
    super.update(); if (this.lid < .01 && rest(this)) return; if (this.held) thaw(this); const h = this.hand('main'), g = this.game; this.lid += (this.want - this.lid) * ease(22, dt); this.parts.lid.rotation.z = -2.1 * this.lid; if (!h) { if (this.want && !this.held) { this.want = 0; g.sound.play('lighter-close', this.root.position, .4, 1, .7); } this.snuff(); return; }
    const t = h.input.trigger.v; if (t > .55 && !this.down) { this.down = true; if (!this.fire) { const p = this.root.localToWorld(V.copy(this.at.flame)); g.sound.play('lighter-strike', p, .55, 1, .7); h.input.buzz(.4, 25); for (let i = 0; i < 6; i++) g.fx.puff({ p, v: W.set(Math.random() - .5, Math.random(), Math.random() - .5).multiplyScalar(1.4), dir: W, life: .16, s0: .0016, c: [1, .7, .3], glow: 3, kind: 3, g: 4, drag: 3 }); this.fire = { p: v(), w: .008, h: .036, id: Math.random(), k: 1.15, lean: 0, glow: .1, small: true }; g.fire.torches.add(this.fire); } } if (t < .25 && this.down) { this.down = false; this.snuff(); }
    if (this.fire) this.fire.p.copy(this.root.localToWorld(V.copy(this.at.flame)));
  }
  remove() { this.snuff(); super.remove(); }
}
/** glass in the air, and a few bits that stay on the floor */
export function shards(g, p, c, n = 26) { for (let i = 0; i < n; i++) { const w = V.set(Math.random() - .5, Math.random() * .75, Math.random() - .5).multiplyScalar(5.5); g.fx.puff({ p, v: w, dir: w, life: .3 + Math.random() * .5, s0: .003 + Math.random() * .005, c: [c[0] + .3, c[1] + .3, c[2] + .3], glow: .9, solid: .7, kind: 3, g: 9.8, drag: .7 }); } }

/** the table they lie on: what is taken comes back after a while */
export class Supply {
  constructor(game, table) {
    this.game = game; this.spots = []; const put = (id, x, z, y = 0, yaw = 0, lie = false) => { const key = `supply${this.spots.length}`, pose = new THREE.Matrix4().compose(V.set(table.x + x, table.y + y, table.z + z), Q.setFromEuler(lie ? new THREE.Euler(0, yaw, Math.PI / 2, 'YXZ') : new THREE.Euler(0, yaw, 0)), W.set(1, 1, 1)); this.spots.push({ id, key, spot: game.spots[key] = { wall: true, at: game.scene, pose }, wait: 0 }); };
    for (const [i, z] of [-.62, -.5, -.38].entries()) put('grenade', .06 - (i % 2) * .1, z, .042, 1.2 + i * .9); for (const [i, z] of [-.2, -.1].entries()) put('smoke', -.05 + i * .1, z, .063, 1.4 + i); for (const [i, z] of [.06, .17].entries()) put('molotov', -.06 + i * .07, z, .089, .6 + i * 2); put('lighter', .15, .1, .0065, .5, false); for (const [i, z] of [.32, .42].entries()) put('bottle', -.07 + i * .1, z, .089, .4 + i * 2); put('brick', .02, .63, .034, .25, true); put('brick', .015, .63, .1, -.1, true);
    const l = this.spots.find(s => s.id === 'lighter'); l.spot.pose.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); for (const s of this.spots) this.fill(s);
  }
  make(id) { const g = this.game; return id === 'molotov' ? new Molotov(g) : id === 'lighter' ? new Lighter(g) : id === 'bottle' || id === 'brick' ? g.melee(id) : new Charge(g, id); }
  fill(s) { const it = s.it = this.make(s.id); this.game.armory?.shelf(it, s.id); it.home = s.key; it.park(s.spot); }
  /** a place on the table is filled again a few seconds after what lay there is used up, or far away */
  update(dt) { if ((this.next = (this.next ?? 0) - dt) > 0) return; this.next = .5; for (const s of this.spots) { if (s.spot.item) { s.wait = 0; continue; } const it = s.it, shop = this.game.armory?.on, away = !it || it.gone || shop && !it.of; if (away && (s.wait += .5) > (shop ? 20 : 3)) { s.wait = 0; this.fill(s); } } }
  /** everything back as it was */
  reset() { for (const s of this.spots) { if (s.it && !s.it.gone && !s.it.held && s.it.parked !== s.spot && !(s.it.parked && s.it.parked.kind)) s.it.remove(); if (!s.spot.item && (!s.it || s.it.gone)) this.fill(s); } }
}
