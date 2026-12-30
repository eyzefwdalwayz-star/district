// Money on the ground: somebody who is knocked out loses what was in their pocket. Reach down for it or walk over it.
import * as THREE from 'three';
import { scatter, money } from '../shop/money.js';

const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), N = 8;
export class Cash {
  constructor(game) {
    this.game = game; this.piles = Array.from({ length: N }, () => ({ on: false, p: new THREE.Vector3(), n: 0, t: 0, yaw: 0 }));
    const m = this.mesh = new THREE.InstancedMesh(scatter(), money(), N); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.visible = false; game.scene.add(m);
  }
  drop(p, n) { const c = this.piles.find(q => !q.on) ?? this.piles.reduce((a, b) => a.t > b.t ? a : b); c.on = true; c.t = 0; c.n = n; c.yaw = Math.random() * 6; c.p.copy(p); c.p.y = this.game.range.heightAt(p.x, p.z) + .004; this.dirty = true; }
  take(c) { c.on = false; this.dirty = true; const g = this.game; g.wallet.add(c.n, false, 'Found money'); g.sound.play('pocket-cash', c.p, .85, 1, 1.2); }
  update(dt) {
    const g = this.game; for (const p of g.people.on) { if (p.paid) { continue; } if ((p.state === 'down' || p.state === 'gone') && (p.hp <= 0 || p.asleep > 0) && p.t > .7) { p.paid = true; const w = p.fig.wp[0]; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28; V.set(w.x + Math.cos(a) * .55, 0, w.z + Math.sin(a) * .55); if (g.range.free(V, .12)) break; } this.drop(V, 12 + Math.floor(Math.random() * 55)); } }
    const H = g.body.head, feet = !g.car.seated && !g.garage.deck; for (const c of this.piles) { if (!c.on) continue; c.t += dt; if (c.t > 90) { c.on = false; this.dirty = true; continue; } if (c.t < .35 || !feet) continue; if (Math.hypot(H.x - c.p.x, H.z - c.p.z) < .5 && H.y - c.p.y < 2.3) { this.take(c); continue; } for (const h of Object.values(g.hands)) if (h.input.on && !h.held && h.input.grip.down && h.palmOf().distanceTo(c.p) < .3) { h.input.buzz(.5, 40); this.take(c); break; } }
    if (!this.dirty) return; this.dirty = false; let n = 0; for (const c of this.piles) if (c.on) this.mesh.setMatrixAt(n++, M.compose(c.p, Q.setFromAxisAngle(U, c.yaw), S.set(1, 1, 1))); this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
