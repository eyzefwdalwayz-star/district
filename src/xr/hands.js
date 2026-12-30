// The player's two hands: what they reach for, what they hold, and how they look doing it.
import { sharp } from '../weapons/still.js';
import * as THREE from 'three';
import { HandModel } from './hand-model.js';
import { HandInput } from './input.js';
import { POSES, lerpPose } from './hand-rig.js';
import { FREE, K, palmPoint } from './frames.js';
import { settings } from '../core/settings.js';
import { clamp, smooth } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), I = new THREE.Quaternion(), pose = new Float32Array(20), ONE = new THREE.Vector3(1, 1, 1);
export class Hand {
  constructor(game, side, data) {
    this.game = game; this.side = side; this.input = new HandInput(side); this.model = new HandModel(data, side); this.model.mesh.castShadow = true; game.scene.add(this.model.root); this.held = null; this.h = null; this.near = null; this.palm = new THREE.Vector3(); this.blend = 1; this.dp = new THREE.Vector3(); this.dq = new THREE.Quaternion(); this.shown = new THREE.Matrix4(); this.want = 0; this.busy = false; this.body = null; this.curl = 0;
  }
  /** where the palm really is, in the world */
  palmOf() { return palmPoint(M.copy(this.input.matrix).multiply(FREE[this.side]), this.side, this.palmV ??= new THREE.Vector3()); }
  get other() { return this.game.hands[this.side === 'left' ? 'right' : 'left']; }
  /** pick up, let go */
  think(dt) {
    const i = this.input; if (!i.on) { if (this.held) this.drop(); return; } const touch = this.game.people?.touch; if (this.body) { /* a hand that holds on to somebody */ if (settings.hold === 'tap' ? i.grip.hit : !i.grip.down) touch.release(this.body.o); return; } palmPoint(M.copy(i.matrix).multiply(FREE[this.side]), this.side, this.palm); const tap = settings.hold === 'tap';
    if (this.held) { this.near = null; if (this.stay) { /* put into an open hand: it stays there until you close it */ if (!i.grip.down) return; this.stay = false; } /* a gun over its holster: a tap in the hand says it will stay there */ const it = this.held, z = it.def?.holster && this.h?.id === 'main' && Object.keys(it.holds).length === 1 && !it.of ? this.game.body.spotFor(it, this.palm) : null; if (z !== this.zone) { this.zone = z; if (z) { i.buzz(.35, 22); if (!this.game.told_ && it.kind === 'weapon' && it.age > 1) { this.game.told_ = true; this.game.hud.note(z.kind === 'back' ? 'Let go to put it on your back' : 'Let go to holster it'); } } } if (tap ? i.grip.hit : !i.grip.down) this.letGo(); return; }
    if (i.grip.hit) this.want = .18; else if (!i.grip.down) this.want = 0; else this.want -= dt;                      // a press just before the hand arrives still counts
    const was = this.near; this.near = this.find(); if (this.near && this.near !== was && !i.grip.down) i.buzz(.08, 8); if (this.want > 0 && this.near) { this.want = 0; this.take(this.near); } else if (this.want > 0 && !this.near && i.grip.down && (this.game.online?.give.reach(this) || touch?.grab(this))) this.want = 0;
  }
  find() {
    let best = null, score = 1; const g = this.game; for (const it of g.items) { if (it.gone || it.into || it.shut || Math.abs(it.root.matrixWorld.elements[12] - this.palm.x) > 1.2) continue; for (const id in it.handles) { const h = it.handles[id]; if (it.holds[this.side] || (it.holds[this.other.side] === h)) continue; if (id === 'main' && it.kind === 'weapon' && it.held && it.hand('main')) continue; if (!h.ok(this.side) || it.parked?.kind && id !== 'main') continue;
      const near = it.parked?.zone && !this.other.held?.def?.action ? it.parked.zone(this.palm) : 9, d = near < 9 ? near : it.palmAt(h, this.side, V).distanceTo(this.palm), reach = it.parked?.reach ?? h.reach + (it.parked?.wall ? .05 : 0); if (d > reach && near === 9) continue; const s = d - h.bias; if (s < score) { score = s; best = h; } } }
    for (const h of g.body.pouches) { const d = h.point(V).distanceTo(this.palm); if (d < h.reach && d < score && h.ok(this)) { score = d; best = h; } } const s = g.shops?.offer(this); const r = s && s.d < score ? s : best; /* the handle of a drawer goes before what lies in it */ return r && g.nest?.front?.grip(this.palm)?.d < Math.max(.05, r === s ? s.d : score) ? null : r;
  }
  take(h) { let item = h.item; if (h.take) { item = h.take(this); if (!item) return; h = item.handles.main; if (item.kind !== 'weapon') this.place(item, h); } sharp(item); this.held = item; this.h = h; this.start(); item.grab(this, h); this.input.buzz(.3, 16); this.game.sound.play(h.pouch ? 'pouch' : 'grab', this.palm, .35); }
  place(item, h) { item.place(M.copy(this.input.matrix).multiply(T.copy(h.frame[this.side]).invert())); }
  letGo() { const it = this.held; this.held = null; this.h = null; this.start(); it.letGo(this); }
  /** the hand ends up empty without throwing anything */
  drop(quiet) { const it = this.held; if (!it) return; this.held = null; this.h = null; this.start(); if (quiet) delete it.holds[this.side]; else it.letGo(this); }
  /** same thing, held somewhere else */
  regrip(h) { this.h = h; this.held.holds[this.side] = h; this.held.age = 0; this.start(); }
  start() { this.stay = false; this.blend = 0; this.fresh = true; }
  show(dt) {
    const m = this.model, i = this.input; m.root.visible = i.on; if (!i.on) return; const it = this.held; if (it) it.handMatrix(this.h, this.side, T); else if (this.body) this.game.people.touch.matrix(this.body, T); else { T.copy(i.matrix).multiply(FREE[this.side]); /* a body stops the hand */ const o = this.game.people?.touch.sides[this.side].shown; if (o) { T.elements[12] += o.x; T.elements[13] += o.y; T.elements[14] += o.z; } const m = this.meet; if (m) { T.elements[12] += m.x; T.elements[13] += m.y; T.elements[14] += m.z; } }
    if (this.fresh) { this.fresh = false; M.copy(T).invert().multiply(this.shown).decompose(this.dp, this.dq, S); if (this.dp.length() > .6) this.blend = 1; }
    if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / .13); const k = 1 - smooth(0, 1, this.blend); T.multiply(M.compose(V.copy(this.dp).multiplyScalar(k), Q.copy(I).slerp(this.dq, k), ONE)); } this.shown.copy(T); T.decompose(m.root.position, m.root.quaternion, S);
    if (it) { const g = this.h.grips[K(this.side)]; pose.set(g.f); if (g.trig) { const t = i.trigger, v = clamp(t.v), a = t.touch || v > .02 ? (v > .02 ? lerp4(g.trig.on, g.trig.pull, v) : g.trig.on) : g.trig.rest; for (let k = 0; k < 4; k++) pose[4 + k] = a[k]; } m.toPose(pose, 26); }
    else if (this.body) { this.curl += (1 - this.curl) * (1 - Math.exp(-20 * dt)); lerpPose(POSES.relaxed, this.body.limb ? POSES.hold : POSES.cloth, this.curl, pose); m.toPose(pose, 18); }
    else { this.curl = 0; const near = this.game.people?.touch.sides[this.side], f = i.grip.v, point = !(near?.on && near.fight && !this.busy) && !i.trigger.touch && i.trigger.v < .05 && (f > .4 || this.busy); lerpPose(POSES.relaxed, point ? POSES.point : POSES.fist, point ? Math.max(f, this.busy ? 1 : 0) : Math.max(f, i.trigger.v * .5), pose); if (this.near?.grips && f < .3) lerpPose(pose, this.near.grips[K(this.side)].f, .4, pose); const flat = near?.close ?? 0; if (flat > .01) lerpPose(pose, POSES.palm, flat * .85 * (1 - f), pose); if (this.clasp) lerpPose(pose, POSES.hold, this.clasp, pose); m.toPose(pose, 18); }
    m.update(dt); m.root.updateMatrixWorld(true);
  }
}
const L4 = [0, 0, 0, 0], lerp4 = (a, b, t) => { for (let i = 0; i < 4; i++) L4[i] = a[i] + (b[i] - a[i]) * t; return L4; };
