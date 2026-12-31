// Ways to go: a coarse map of where a person can walk, and routes around everything that stands on it.
import * as THREE from 'three';
import { HALL } from '../range/range.js';
import { LOT } from '../range/lot.js';

const S = .4, YARD = r => r.hall ? [-HALL.x + .5, HALL.x - .5, HALL.far + .5, LOT.z0 + 33.5] : [LOT.x0 + .5, LOT.x1 - .5, LOT.z0 + .5, LOT.z1 - .5], STEP = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export class Nav {
  /** box: x from, to, z from, to */
  constructor(range, [X0, X1, Z0, Z1] = YARD(range)) { const W = Math.ceil((X1 - X0) / S), H = Math.ceil((Z1 - Z0) / S), N = W * H; Object.assign(this, { X0, Z0, W, H, N }); this.wall = new Uint8Array(N); this.tall = []; const r = .36; for (const [x0, x1, z0, z1, h] of range.blocks) { if (h === undefined || h > 1.1) this.tall.push([x0, x1, z0, z1]); for (let k = Math.max(0, Math.floor((z0 - r - Z0) / S)), k1 = Math.min(H - 1, Math.ceil((z1 + r - Z0) / S)); k <= k1; k++) for (let i = Math.max(0, Math.floor((x0 - r - X0) / S)), i1 = Math.min(W - 1, Math.ceil((x1 + r - X0) / S)); i <= i1; i++) { const x = X0 + i * S, z = Z0 + k * S; if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) this.wall[k * W + i] = 1; } } this.far = new Float32Array(N); this.prev = new Int32Array(N); this.q = new Int32Array(N * 4); }
  cell(p) { const { X0, Z0, W, H } = this, i = Math.min(W - 1, Math.max(0, Math.round((p.x - X0) / S))), k = Math.min(H - 1, Math.max(0, Math.round((p.z - Z0) / S))), c = k * W + i; if (!this.wall[c]) return c; let best = c, d = 1e9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const x = i + a, z = k + b; if (x < 0 || z < 0 || x >= W || z >= H || this.wall[z * W + x]) continue; const e = a * a + b * b; if (e < d) { d = e; best = z * W + x; } } return best; }
  /** any cell within r of here */
  near(p, r) { const { X0, Z0, W, H } = this, i = Math.round((p.x + (Math.random() * 2 - 1) * r - X0) / S), k = Math.round((p.z + (Math.random() * 2 - 1) * r - Z0) / S); return i < 0 || k < 0 || i >= W || k >= H ? -1 : k * W + i; }
  at(c, out = new THREE.Vector3()) { const { X0, Z0, W } = this; return out.set(X0 + c % W * S, 0, Z0 + (c / W | 0) * S); }
  /** walking distance from here to everywhere within reach */
  spread(c, reach) { const { far, prev, q, wall, W, H } = this; far.fill(1e9); far[c] = 0; prev[c] = -1; let a = 0, b = 0; q[b++] = c; while (a < b) { const n = q[a++], x = n % W, z = n / W | 0, d = far[n]; for (const [i, k, l] of STEP) { const u = x + i, w = z + k, e = d + l * S; if (u < 0 || w < 0 || u >= W || w >= H || e > reach) continue; const m = w * W + u; if (wall[m] || far[m] <= e + 1e-4 || i && k && (wall[z * W + u] || wall[w * W + x])) continue; far[m] = e; prev[m] = n; if (b < q.length) q[b++] = m; } } }
  /** nothing in the way of walking straight there */
  clear(a, b) { const { X0, Z0, W } = this, d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .15); for (let i = 1; i < n; i++) { const t = i / n, x = Math.round((a.x + (b.x - a.x) * t - X0) / S), z = Math.round((a.z + (b.z - a.z) * t - Z0) / S); if (this.wall[z * W + x]) return false; } return true; }
  back(c, from) { const l = [this.at(c)]; while (this.prev[c] >= 0) { c = this.prev[c]; l.push(this.at(c)); } l.reverse(); const out = []; let a = from, i = 1; while (i < l.length) { let k = l.length - 1; while (k > i && !this.clear(a, l[k])) k--; out.push(a = l[k]); i = k + 1; } return out.length ? out : [l[l.length - 1]]; }
  route(from, to) { if (this.clear(from, to)) return [to.clone()]; const c = this.cell(from), d = this.cell(to); this.spread(c, 90); if (this.far[d] > 1e8) return null; const l = this.back(d, from); l[l.length - 1] = to.clone(); return l; }
  /** out of sight of what is behind something tall */
  hidden(p, eye, tall = this.tall) { const dx = p.x - eye.x || 1e-7, dz = p.z - eye.z || 1e-7; for (const q of tall) { const u = (q[0] - eye.x) / dx, w = (q[1] - eye.x) / dx, s = (q[2] - eye.z) / dz, t = (q[3] - eye.z) / dz; if (Math.max(0, Math.min(u, w), Math.min(s, t)) < Math.min(1, Math.max(u, w), Math.max(s, t))) return true; } return false; }
  /** somewhere better than here: far from the danger, behind something if there is anything, and not past the danger to get there */
  escape(from, threat, others) {
    const x0 = Math.min(from.x - 18, threat.x), x1 = Math.max(from.x + 18, threat.x), z0 = Math.min(from.z - 18, threat.z), z1 = Math.max(from.z + 18, threat.z), tall = this.tall.filter(q => q[1] > x0 && q[0] < x1 && q[3] > z0 && q[2] < z1); this.spread(this.cell(from), 17); let best = -1, top = -1e9; const P = new THREE.Vector3(), d0 = Math.hypot(from.x - threat.x, from.z - threat.z), ax = (from.x - threat.x) / (d0 || 1), az = (from.z - threat.z) / (d0 || 1);
    for (let n = 0; n < 260; n++) { const c = this.near(from, 17); if (c < 0 || this.far[c] > 1e8 || this.far[c] < 4) continue; this.at(c, P); const d = Math.hypot(P.x - threat.x, P.z - threat.z); let s = Math.min(d, 24) - this.far[c] * .35 + Math.random() * 3; if (s + 6 <= top) continue; /* it could not win any more */ if (this.hidden(P, threat, tall)) s += 6; const on = ((P.x - from.x) * ax + (P.z - from.z) * az) / this.far[c]; if (on < .1) s -= 9; for (const o of others) if (Math.hypot(o.x - P.x, o.z - P.z) < 1.4) s -= 8; if (s > top) { top = s; best = c; } }
    return best < 0 || top < d0 * .8 ? null : this.back(best, from);
  }
}
