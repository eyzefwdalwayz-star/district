// The rows of goods in a shop. They stand there as light copies drawn all at once; the one you reach for becomes a real thing in your hand.
import * as THREE from 'three';
import { GOODS, cell, material, SIZE } from './goods.js';
import { shape } from './shapes.js';

const ZZ = new THREE.Vector3(0, 0, 1), QT = new THREE.Quaternion(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), O = new THREE.Vector3(0, 0, 0), Y = new THREE.Vector3(0, 1, 0), HIGH = { can: 3, pop: 2, tin: 2, pack: 2, bar: 5, jar: 2, loaf: 1 }, GAP = { bag: -.012, fruit: .004, bar: .012 };
let seed = 9; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** clothes are wide and thin: how far a palm is from the outline of one, seen from above */
const CLOTH = new Set(['fold', 'slack', 'hung', 'shoes']), flat = (c, p, z, lie) => { const a = Math.cos(c.yaw), b = Math.sin(c.yaw), x = p.x - c.x, y = p.z - c.z; return Math.hypot(Math.max(0, Math.abs(x * a - y * b) - z[0] * .45), Math.max(0, Math.abs(x * b + y * a) - z[lie ? 1 : 2] * .45)); };
export class Shelves {
  /** racks: { shop, F: Side, a0, a1, y: [heights], sh: room above each, d: front edge, rows: [[ids]] } or { shop, spots: [[id, x, y, z, yaw]] } */
  constructor(racks, group) {
    this.group = group; this.cols = []; this.racks = []; this.sets = new Map(); this.mat = material(true); this.soft = material(true, .93);
    for (const r of racks) {
      const n = r.F ? [r.F.nx, r.F.nz] : r.n ?? null, key = r.shop + (n ?? ''), set = this.sets.get(key) ?? this.sets.set(key, { by: new Map(), racks: [], meshes: [] }).get(key), rack = { r, c: new THREE.Vector3(), n, lie: r.lie }; set.racks.push(rack); this.racks.push(rack);
      const add = (id, x, y, z, yaw, dim, high) => { const f = GOODS[id].form, L = set.by.get(f) ?? set.by.set(f, []).get(f), c = { id, x, y, z, yaw, n: high, have: high, at: L.length, dim, rack, form: f, shop: r.shop, gone: 0 }; for (let i = 0; i < high; i++) L.push(c); this.cols.push(c); return c; };
      if (r.spots) { for (const [id, x, y, z, yaw, dim = .95, n = 1] of r.spots) add(id, x, y, z, yaw, dim, n); rack.c.set(r.spots[0][1], r.spots[0][2], r.spots[0][3]); continue; }
      const { F, a0, a1, d, rows, y, sh, lie } = r, yaw = Math.atan2(F.nx, F.nz); rack.c.set(...F.at((a0 + a1) / 2, y[0] + .7, d));
      // people have been here all day: nothing is lined up with a ruler. Products get uneven shares of the shelf, some are nearly sold out, things are pushed back, turned round, knocked over or put down in the wrong place
      const all = rows.flat(), room = sh - .035; rows.forEach((ids, k) => {
        const share = ids.map(() => .6 + R() * .8), sum = share.reduce((p, q) => p + q, 0); let from = a0 + .02; ids.forEach((id, j) => {
          const to = from + (a1 - a0 - .04) * share[j] / sum, few = R() < .16 ? .55 : R() < .3 ? .22 : .06; let s0 = from + R() * .03, push = R() * .05; while (true) {
            const odd = R() < .03 && all.length > 2 ? all[R() * all.length | 0] : id, q = GOODS[odd].form, z = SIZE(odd), tip = !lie && /can|pop|tin|jar|bottle|box|pack|bag/.test(q) && R() < (/bag|bottle/.test(q) ? .07 : .035), w = (tip ? z[1] : z[0]) + (GAP[q] ?? .006) + (R() < .3 ? R() * .03 : R() * .006); if (s0 + w > to) break; if (R() < few) { s0 += w * (.6 + R()); push = R() * .09; continue; }
            const top = Math.max(1, Math.min(r.high ?? HIGH[q] ?? 1, Math.floor(room / (lie ? z[2] : z[1])))), high = tip ? 1 : top > 1 && R() < .42 ? 1 + (R() * top | 0) : top, back = Math.min(push + R() * .022, Math.max(0, d * .55 - z[2] / 2)); if (R() < .2) push = R() * .08; const p = F.at(s0 + w / 2, y[k], d - (lie ? z[1] : z[2]) / 2 - .01 - back), turn = tip ? (R() - .5) * .5 : R() < .14 ? (R() - .5) * 1.5 : (R() - .5) * .3, box = /box|pack|kit|bag/.test(q);
            const c = add(odd, p[0], y[k], p[2], yaw + turn * (box && !tip ? .35 : 1), .66 + .3 * Math.min(1, y[k] / 1.7), high); c.tip = tip ? (R() < .5 ? 1 : -1) : 0; c.sway = /box|pack|kit/.test(q) ? .008 : .005; s0 += w; } from = to; }); });
    }
    for (const set of this.sets.values()) for (const [f, L] of set.by) { const g0 = shape(f, false), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, g0.attributes[k]); const cl = new Float32Array(L.length * 3), m = new THREE.InstancedMesh(g, CLOTH.has(f) ? this.soft : this.mat, L.length); L.forEach((c, i) => { const [a, b] = cell(c.id); cl.set([a, b, c.dim], i * 3); c.mesh = m; }); g.setAttribute('cell', new THREE.InstancedBufferAttribute(cl, 3)); m.name = 'goods-' + f; m.userData.goods = true; set.meshes.push(m); group.add(m); }
    for (const c of this.cols) this.show(c); for (const s of this.sets.values()) for (const m of s.meshes) { m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.visible = false; }
  }
  /** the i-th of a stack; every one sits a little off the one below */
  pose(c, i, out) {
    const z = SIZE(c.id), h = (c.at + i) * 12.9898, a = Math.sin(h) * 43758.5453, b = Math.sin(h * 1.7) * 24634.6345, u = i ? (a - Math.floor(a) - .5) * 2 : 0, v = i ? (b - Math.floor(b) - .5) * 2 : 0, w = c.sway ?? 0, lie = c.rack.lie; V.set(c.x + u * w, c.y, c.z + v * w); Q.setFromAxisAngle(Y, c.yaw + u * (lie ? CLOTH.has(c.form) ? .1 : .5 : .22));
    if (lie) { V.y += z[2] * (i + .5); Q.multiply(FLAT); } else if (c.tip) { V.y += (/box|pack|bag/.test(c.form) ? z[2] : z[0]) / 2; Q.multiply(QT.setFromAxisAngle(ZZ, c.tip * Math.PI / 2)); if (/box|pack|bag/.test(c.form)) Q.multiply(QT.setFromAxisAngle(Y, -c.tip * Math.PI / 2)); } else V.y += z[1] * (i + .5); return out.compose(V, Q, S);
  }
  show(c) { for (let i = 0; i < c.n; i++) { this.pose(c, i, M); if (i >= c.have) M.scale(O); c.mesh.setMatrixAt(c.at + i, M); } c.mesh.instanceMatrix.needsUpdate = true; }
  /** the thing nearest to a palm */
  near(p, r) { let b = null, d = r; for (const c of this.cols) { if (!c.have || Math.abs(c.x - p.x) > .3 || Math.abs(c.z - p.z) > .3) continue; const z = SIZE(c.id), lie = c.rack.lie, y = c.y + (lie ? z[2] : c.tip ? z[0] : z[1]) * (c.have - .5), dx = CLOTH.has(c.form) ? flat(c, p, z, lie) : Math.max(0, Math.hypot(c.x - p.x, c.z - p.z) - (lie ? .03 : z[0] * .45)), dy = Math.max(0, Math.abs(y - p.y) - (lie ? .02 : z[1] * .4)), e = Math.hypot(dx, dy); if (e < d) { d = e; b = c; } } return b && { c: b, d }; }
  /** an empty place for one of these close to a hand */
  gap(id, p, r = .2) { let b = null, d = r; for (const c of this.cols) { if (c.id !== id || c.have >= c.n) continue; const e = Math.hypot(c.x - p.x, c.y + SIZE(id)[c.rack.lie ? 2 : 1] * (c.have + .5) - p.y, c.z - p.z); if (e < d) { d = e; b = c; } } return b; }
  take(c) { this.pose(c, c.have - 1, M); c.have--; c.gone = 0; this.show(c); return M; }
  back(c) { c.have++; this.show(c); }
  /** what faces away from you is not drawn; what was taken is filled up again when you are not looking */
  update(dt, H, on) {
    for (const q of this.sets.values()) { const s = q.racks.some(r => on(r) && (!r.n || (H.x - r.c.x) * r.n[0] + (H.z - r.c.z) * r.n[1] > -.35) && Math.hypot(H.x - r.c.x, H.z - r.c.z) < 13); for (const m of q.meshes) m.visible = s; }
    if ((this.t = (this.t ?? 0) + dt) < 2) return; for (const c of this.cols) if (c.have < c.n && (c.gone += this.t) > (c.rack.r.slow ?? 75) && Math.hypot(H.x - c.x, H.z - c.z) > 4.5) { c.have = c.n; this.show(c); } this.t = 0;
  }
  full() { for (const c of this.cols) if (c.have < c.n) { c.have = c.n; this.show(c); } }
}
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
