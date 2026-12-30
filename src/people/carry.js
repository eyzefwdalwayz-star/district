// Things in other people's hands: a cup, a bag of shopping, somebody else's handbag. They stay on the hand however that arm moves.
import * as THREE from 'three';
import { Good } from '../shop/good.js';

const V = new THREE.Vector3(), M = new THREE.Matrix4(), LOW = /sack|purse/;
/** something that belongs to somebody, or is on its way to them. Never goes into your bag. use: what the trigger does with it */
export class Found extends Good {
  constructor(game, id, o = {}) { super(game, id); this.keep = 600; this.use_ = o.use ?? null; }
  update() { this.follow_(); const h = this.hand('main'); if (h?.input.trigger.hit && this.use_) this.use_(h, this); }
  follow_() { for (const s of ['right', 'left']) if (this.holds[s]) { this.follow(this.game.hands[s]); return; } }
}
export class Carry {
  constructor(game) { this.game = game; this.list = []; }
  /** person p has this thing in hand from now on. sec: for how long before it is put away */
  give(p, it, sec = 1e9) { this.list = this.list.filter(c => c.it !== it); this.free(p); for (const s of ['left', 'right']) if (it.holds[s]) { this.game.hands[s].drop(true); this.game.people.touch.sides[s].ghost = .7; /* the hand that just gave is still closed: that is no fist */ } it.unpark(); if (it.body) this.game.physics.take(it.body); it.taken = p; for (const id in it.handles) { it.handles[id].was ??= it.handles[id].ok; it.handles[id].ok = () => false; } it.shadow(false); this.list.push({ p, it, t: sec, low: LOW.test(it.good.form) }); return it; }
  of(p) { return this.list.find(c => c.p === p)?.it ?? null; }
  /** they let go of it: it falls, and anybody can pick it up */
  drop(p) { const c = this.list.find(c => c.p === p); if (!c) return null; this.list.splice(this.list.indexOf(c), 1); const it = c.it; this.arm(p, false); if (it.gone) return null; it.taken = null; it.shadow(true); for (const id in it.handles) it.handles[id].ok = it.handles[id].was; this.game.physics.put(it.body, V.copy(p.lastV ?? V.set(0, 0, 0)).multiplyScalar(.5).setY(.6).clone()); return it; }
  /** put away, eaten, gone */
  free(p) { const c = this.list.find(c => c.p === p); if (!c) return; this.list.splice(this.list.indexOf(c), 1); this.arm(p, false); if (!c.it.gone) c.it.remove(); }
  arm(p, on) { const a = p.arms[1]; if (!on) { if (a.kind === 'carry') a.goal = 0; } else if (a.kind !== 'carry' || !a.goal) p.arm(a, 'carry', 1, 6); else a.until = this.game.time + .5; }
  update(dt) {
    for (const c of [...this.list]) { const { p, it } = c; if (it.gone) { this.list.splice(this.list.indexOf(c), 1); continue; } if ((c.t -= dt) <= 0 || !p.shown || p.state === 'gone') { this.free(p); continue; } if (p.state !== 'up' || p.nerve.mode === 'up') { this.drop(p); continue; } if (!c.low) this.arm(p, true); const h = p.fig.wp[9], q = p.fig.wq[9]; V.set(0, -.085, 0).applyQuaternion(q).add(h); it.place(M.makeRotationY(p.yaw + (c.low ? Math.PI / 2 : 0)).setPosition(V.x, c.low ? V.y - (it.good.form === 'purse' ? .15 : .1) - .01 : V.y + it.size[1] / 2 + .012, V.z)); }
  }
}
