// A door that gives way when somebody walks into it or pushes it with a hand, and falls shut behind them.
import * as THREE from 'three';
import { Kit, Side } from './kit.js';
import { clamp } from '../core/spring.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
export class Door {
  /** hinge at x, z; dir = along the closed door */
  constructor(st, o) { Object.assign(this, o); this.st = st; this.a = 0; this.v = 0; this.want = 0; this.yaw0 = Math.atan2(-o.dir[1], o.dir[0]); this.g = new THREE.Group(); this.g.position.set(o.x, o.y, o.z); this.g.rotation.y = this.yaw0; const what = st.range.solid(o.glass ? 'steel' : 'wood', 1), hit = what.hit; this.c = st.range.physics.box([0, 0, 0], [o.w - .04, o.h, .05], { ...what, hit: (h, d, p) => { hit?.(h, d, p); this.kick(d, p ?? .4); } }); this.put(); }
  kick(d, p) { const n = -d.x * this.dir[1] + d.z * this.dir[0]; this.v += clamp(n * p * 3, -3, 3) * (this.inward && n > 0 ? 0 : 1); }
  make(M) {
    const k = new Kit(0, 1e4), F = new Side(k, 0, 0, 'N'), { w, h, color: c } = this, t = .022, bar = (a, b, y0, y1, d = t, col = c) => k.box('flat', a, b, y0, y1, -d, d, col, 'xXYyzZ', true);
    if (this.glass) { bar(.02, .11, .02, h); bar(w - .11, w - .02, .02, h); bar(.11, w - .11, .02, .26); bar(.11, w - .11, h - .11, h); for (const s of [1, -1]) k.quad('glass', ...(s > 0 ? [[.11, .26, 0], [w - .11, .26, 0], [w - .11, h - .11, 0], [.11, h - .11, 0]] : [[w - .11, .26, 0], [.11, .26, 0], [.11, h - .11, 0], [w - .11, h - .11, 0]]), '#cfe0e4'); for (const s of [-1, 1]) { k.tube('flat', [.1, 1.02, s * .06], [w - .1, 1.02, s * .06], .014, .014, '#c9cdcd', 8); for (const x of [.13, w - .13]) k.box('flat', x - .012, x + .012, 1.005, 1.035, Math.min(0, s * .06), Math.max(0, s * .06), '#c9cdcd', 'xXYy', true); } }
    else { bar(.01, w - .01, .015, h - .01, t); for (const s of [1, -1]) { const q = (a, b, y0, y1, m, col, uv, o = .029) => k.quad(m, ...(s > 0 ? [[a, y0, o], [b, y0, o], [b, y1, o], [a, y1, o]] : [[b, y0, -o], [a, y0, -o], [a, y1, -o], [b, y1, -o]]), col, uv); const dk = '#' + new THREE.Color(c).multiplyScalar(.62).getHexString(); q(.14, w - .14, .2, .92, 'flat', dk); q(.16, w - .16, .22, .9, 'flat', c, undefined, .036); if (this.light) { q(.14, w - .14, 1.12, h - .16, 'flat', dk); q(.17, w - .17, 1.15, h - .19, 'pane', '#dfe6e6', [[.51, .02], [.74, .02], [.74, .48], [.51, .48]], .036); } else q(.16, w - .16, 1.1, h - .16, 'flat', dk); k.tube('flat', [w - .09, 1.02, s * .02], [w - .09, 1.02, s * .075], .012, .03, '#c9a94e', 10, '1'); } }
    for (const m of k.meshes(M)) { m.receiveShadow = false; this.g.add(m); } this.st.inner.add(this.g);
  }
  /** somebody at p: which side, and how hard they lean on it */
  lean(p, r) { const dx = p.x - this.x, dz = p.z - this.z, a = dx * this.dir[0] + dz * this.dir[1], n = -dx * this.dir[1] + dz * this.dir[0]; if (Math.abs(p.y - this.y - 1) > 1.4 || a < -.35 || a > this.w + .3 || Math.abs(n) > r) return; const k = 1 - Math.max(0, Math.abs(n) - .3) / (r - .3), s = this.inward ? 1 : n > 0 ? -1 : 1; if (this.open * s < 0 && Math.abs(this.a) > .3) { this.want = this.open * 1.5; return; } const w = s * 1.52 * Math.min(1, k * 1.5); if (Math.abs(w) > Math.abs(this.want)) { this.want = w; this.open = s; } }
  update(game, dt) {
    const H = game.body.head; if (Math.hypot(H.x - this.x, H.z - this.z) > 40) return; this.want = 0; this.lean(H, .95); for (const h of Object.values(game.hands)) if (h.palm) this.lean(h.palm, .34); for (const p of game.people.on) if (p.state !== 'gone' && Math.hypot(p.pos.x - this.x, p.pos.z - this.z) < 2) this.lean(V.set(p.pos.x, (p.gy ?? 0) + 1, p.pos.z), .95);
    const was = this.a; this.v += ((this.want - this.a) * (this.want ? 42 : 9) - this.v * (this.want ? 10 : 4.6)) * dt; this.v = clamp(this.v, -5, 5); this.a = clamp(this.a + this.v * dt, -1.6, 1.6); if (this.inward && this.a < 0) { this.a = 0; this.v *= -.2; } if (Math.abs(this.a) < .002 && Math.abs(this.v) < .01) this.a = this.v = 0; if (this.a === was) return;
    const near = V.set(this.x, this.y + 1, this.z).addScaledVector(D.set(this.dir[0], 0, this.dir[1]), this.w * .7); if (Math.abs(was) < .04 && Math.abs(this.a) >= .04 && this.want) game.sound.play('door-open', near, .5, .95 + Math.random() * .1, 1.6); if (!this.want && Math.sign(was) !== Math.sign(this.a) && Math.abs(this.v) > .25 && game.time - (this.shut ?? -9) > 1) { this.shut = game.time; game.sound.play('door-shut', near, clamp(Math.abs(this.v) * .5, .15, .6), 1, 1.6); this.v *= .3; } this.put();
  }
  put() { this.g.rotation.y = this.yaw0 + this.a * -1; Q.setFromAxisAngle(Y, this.g.rotation.y); V.set(this.w / 2, this.h / 2, 0).applyQuaternion(Q); this.c.setTranslation({ x: this.x + V.x, y: this.y + V.y, z: this.z + V.z }); this.c.setRotation({ x: Q.x, y: Q.y, z: Q.z, w: Q.w }); }
}
const D = new THREE.Vector3();
