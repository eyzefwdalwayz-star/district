// What opens in a home: cupboards, drawers, the cabinet under the basin, and the drawers and doors of furniture you bought. Take the handle and pull. What you put inside stays inside, and moves with the drawer.
// All fronts of a home are two or three meshes; only the corners of a front that moves are written again. Everything is reckoned in the apartment's own measures (u, v), like the rest of nest.js.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { Home } from './furnish.js';
import { LOOKS } from './flat.js';
import { door, drawer } from './fronts.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';

const IN = '#c4a97c', EXT = .34, SWING = 1.9, V = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), O = { x: 0, y: 0, z: 0 };
/** what the building put in: the same doors in all four kinds of apartment, in its own colours */
export function builtin(i) {
  const P = LOOKS[i], c = { c: P.cab, m: i < 2 ? 'wood' : 'flat', hc: P.metal }, d = { c: i === 0 ? '#8d6b4c' : i === 2 ? '#e6e2d8' : P.wood, m: 'wood', hc: P.metal, knob: true }, B = { c: i === 3 ? '#38807a' : P.wood, m: i === 3 ? 'flat' : 'wood', hc: P.metal }, L = [];
  for (const [a, e] of [[4.95, 5.4], [5.4, 5.84], [6.5, 6.9], [6.9, 7.3]]) L.push(door(a + .004, e - .004, 1.425, 2.115, 6.63, -1, 0, .3, { ...c, grip: 1.53 })); for (const [a, e] of [[4.95, 5.4], [5.4, 5.85], [6.9, 7.3]]) L.push(door(a + .004, e - .004, .13, .872, 6.38, -1, a > 6 ? 1 : 0, .54, { ...c, grip: .73 }));
  for (const [a, e] of [[.13, .4], [.408, .64], [.648, .872]]) L.push(drawer(6.504, 6.896, a, e, 6.38, -1, .5, c)); L.push(door(.83, 1.216, .14, .775, 4.71, 1, 0, .42, { ...B, grip: .58 }), door(1.224, 1.61, .14, .775, 4.71, 1, 1, .42, { ...B, grip: .58 }));
  const [l, r, n] = i % 2 ? [2.62, 3.3, 1] : [.95, 2.35, 2], w = (r - l - .05) / n; for (let q = 0; q < n; q++) for (let j = 0; j < 3; j++) L.push(drawer(l + .025 + q * w + .004, l + .025 + (q + 1) * w - .004, .11 + j * .245, .335 + j * .245, 3.688, -1, .4, d)); return L;
}
export function shape(f) {
  const k = new Kit(0, 1e4), H = new Home({ range: { tops: [] }, solid() {} }, k, null, 0); k.inside = 'piece'; const { u0, u1, y0, y1, z, n, deep } = f, b = (a, e, p, q, z0, z1, c, m) => H.b(a, e, p, q, Math.min(z0, z1), Math.max(z0, z1), c, m), Z = d => z - n * d; b(u0, u1, y0, y1, Z(0), Z(.02), f.c, f.m);
  if (f.k === 'door') { const x = f.h ? u0 + .045 : u1 - .045, g = f.grip; H.rod([x, g - .07, Z(-.03)], [x, g + .07, Z(-.03)], .0075, f.hc, 8); for (const e of [-.055, .055]) H.rod([x, g + e, Z(-.03)], [x, g + e, Z(0)], .005, f.hc, 6); for (const h of [y0 + .1, y1 - .1]) { const c = f.h ? u1 - .03 : u0 + .03; b(c - .02, c + .02, h - .015, h + .015, Z(.02), Z(.026), '#8f9496'); } }
  else {
    const x = (u0 + u1) / 2, g = (y0 + y1) / 2 + .02, t = y1 - .03; if (f.knob) { for (const e of u1 - u0 > .5 ? [-.16, .16] : [0]) { H.rod([x + e, g, Z(0)], [x + e, g, Z(-.018)], .006, f.hc, 8); H.rod([x + e, g, Z(-.018)], [x + e, g, Z(-.03)], .015, f.hc, 14); } } else { H.rod([x - .07, g, Z(-.03)], [x + .07, g, Z(-.03)], .0075, f.hc, 8); for (const e of [-.055, .055]) H.rod([x + e, g, Z(-.03)], [x + e, g, Z(0)], .005, f.hc, 6); }
    b(u0 + .015, u1 - .015, y0 + .012, y0 + .022, Z(.02), Z(deep), '#b89a6c', 'wood'); for (const e of [u0 + .015, u1 - .027]) b(e, e + .012, y0 + .022, t, Z(.02), Z(deep), IN, 'wood'); b(u0 + .027, u1 - .027, y0 + .022, t, Z(deep - .012), Z(deep), IN, 'wood');
  }
  return k.meshes({}, {}).map(m => [m.name.slice(5), m.geometry]);
}
const kept = new Map(), shaped = f => { const id = JSON.stringify([f.k, f.u0, f.u1, f.y0, f.y1, f.z, f.n, f.h, f.deep, f.c, f.m]); if (!kept.has(id)) kept.set(id, shape(f)); return kept.get(id); };
export class Fittings {
  /** list: [front, the piece of furniture it belongs to or null] */
  constructor(nest, h, look, U, y, list) {
    this.nest = nest; this.game = nest.game; this.h = h; this.U = U; this.y = y; this.L = list.map(([d, f], i) => ({ ...d, i, f, a: 0, want: 0, x: f ? f[1] : 0, w: f ? f[2] : 0, r: f ? f[3] : 0, parts: [] })); this.hold = null; this.wait = 0; this.meshes = []; const M = new Map();
    for (const q of this.L) for (const [mat, g] of shaped(q)) { if (!M.has(mat)) M.set(mat, []); M.get(mat).push([q, g]); }
    for (const [mat, l] of M) { const g = mergeGeometries(l.map(e => e[1])), m = new THREE.Mesh(g, nest.mat(mat, look)); m.frustumCulled = false; m.receiveShadow = true; g.attributes.position.setUsage(THREE.DynamicDrawUsage); let at = 0; for (const [q, e] of l) { const n = e.attributes.position.count; q.parts.push({ g, at, n, p: e.attributes.position.array, o: e.attributes.normal.array }); at += n; } this.meshes.push(m); h.shown.add(m); }
    const ph = this.game.physics, what = this.game.range.solid('wood', 1); for (const q of this.L) { this.write(q); if (q.k !== 'drawer') continue; const w = q.u1 - q.u0, t = q.y1 - q.y0 - .03, d = q.deep, m = (q.u0 + q.u1) / 2; q.cols = [[m, q.y0 + .011, d / 2, w - .03, .022, d], [m, (q.y0 + q.y1) / 2, .01, w, q.y1 - q.y0, .02], [m, q.y0 + t / 2, d, w - .03, t, .016], [q.u0 + .02, q.y0 + t / 2, d / 2, .016, t, d], [q.u1 - .02, q.y0 + t / 2, d / 2, .016, t, d]].map(([x, e, z, a, b, c]) => ({ x, y: e, z: q.z - q.n * z, c: ph.box([0, -90, 0], [a, b, c], what) })); this.put(q); }
  }
  // ---------- from a front's own measures to the apartment's, and back
  out(q, x, z) { const c = Math.cos(q.r), s = Math.sin(q.r); return [q.x + x * c + z * s, q.w - x * s + z * c]; }
  into(q, u, v) { const c = Math.cos(q.r), s = Math.sin(q.r); u -= q.x; v -= q.w; return [u * c - v * s, u * s + v * c]; }
  turn(q) { return q.a * SWING * -q.n * (q.h ? -1 : 1); }
  /** a point of the front, where it is now */
  now(q, x, z) { if (q.k === 'drawer') return [x, z + q.n * q.a * EXT]; const t = this.turn(q), c = Math.cos(t), s = Math.sin(t), h = q.h ? q.u1 : q.u0, k = q.z - q.n * .01, X = x - h, Z = z - k; return [h + X * c + Z * s, k - X * s + Z * c]; }
  handle(q) { return q.k === 'door' ? [q.h ? q.u0 + .045 : q.u1 - .045, q.grip, q.z + q.n * .03] : [(q.u0 + q.u1) / 2, (q.y0 + q.y1) / 2 + .02, q.z + q.n * .03]; }
  world(u, y, v) { return V.set(this.U.X(u), this.y + y, this.U.Z(v)); }
  write(q) { const t = q.r + (q.k === 'door' ? this.turn(q) : 0), c = Math.cos(t), s = Math.sin(t); for (const e of q.parts) { const P = e.g.attributes.position, N = e.g.attributes.normal; for (let i = 0; i < e.n; i++) { const j = i * 3, [a, b] = this.now(q, e.p[j], e.p[j + 2]), [u, v] = this.out(q, a, b); P.setXYZ(e.at + i, u, e.p[j + 1], v); N.setXYZ(e.at + i, e.o[j] * c + e.o[j + 2] * s, e.o[j + 1], -e.o[j] * s + e.o[j + 2] * c); } P.needsUpdate = N.needsUpdate = true; } }
  put(q) { if (!q.cols) return; Q.setFromAxisAngle(Y, q.r * this.U.sx * this.U.sz); for (const k of q.cols) { const [u, v] = this.out(q, k.x, k.z + q.n * q.a * EXT), p = this.world(u, k.y, v); k.c.setTranslation({ x: p.x, y: p.y, z: p.z }); k.c.setRotation({ x: Q.x, y: Q.y, z: Q.z, w: Q.w }); } }
  // ---------- what is in it
  has(q, it) { const p = it.root.position, y = p.y - this.y; if (y < q.y0 - .02 || y > q.y1 + (q.k === 'drawer' ? .03 : 0)) return false; const [x, z] = this.into(q, (p.x - this.U.X(0)) * this.U.sx, (p.z - this.U.Z(0)) * this.U.sz), d = (q.z + (q.k === 'drawer' ? q.n * q.a * EXT : 0) - z) * q.n; return x > q.u0 && x < q.u1 && d > -.01 && d < q.deep + .03; }
  things(q) { return [...this.game.items].filter(it => !it.held && !it.gone && !it.parked && !it.into && !it.vault && it.body?.on && this.has(q, it)); }
  /** move a front to a; what lies in a drawer comes along */
  set(q, a) {
    if (Math.abs(a - q.a) < 1e-4) return; const L = q.k === 'drawer' ? this.things(q) : null, d = (a - q.a) * EXT * q.n; q.a = a; this.write(q); this.put(q); if (L?.length) { const [u, v] = this.out(q, 0, d), du = (u - q.x) * this.U.sx, dv = (v - q.w) * this.U.sz; for (const it of L) { it.root.position.x += du; it.root.position.z += dv; it.root.updateMatrixWorld(true); this.game.physics.put(it.body, O, O); } } this.wait = 0;
  }
  /** where a thing would be with everything shut: that is what gets written down */
  shut(it) { for (const q of this.L) if (q.k === 'drawer' && q.a > .001 && this.has(q, it)) { const [u, v] = this.out(q, 0, -q.a * EXT * q.n); return [u - q.x, v - q.w]; } return null; }
  /** things behind a closed front are neither seen nor in reach */
  sort() { const S = new Set(); for (const q of this.L) if (q.a < .05) for (const it of this.things(q)) S.add(it); for (const it of this.hid ?? []) if (!S.has(it)) { it.shut = false; it.root.visible = true; } for (const it of S) { it.shut = true; it.root.visible = false; } this.hid = S; }
  full(f) { return this.L.some(q => q.f === f && this.things(q).length); }
  close() { for (const q of this.L) this.set(q, 0); for (const it of this.hid ?? []) { it.shut = false; it.root.visible = true; } this.hid = null; const ph = this.game.physics; for (const q of this.L) for (const k of q.cols ?? []) { ph.owner.delete(k.c.handle); ph.world.removeCollider(k.c, true); } for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); } if (this.hold) this.hold = null; }
  // ---------- a frame. near: you are in this home
  update(dt, near) {
    const g = this.game; for (const q of this.L) if (this.hold?.q !== q && Math.abs(q.want - q.a) > 1e-4) { const d = q.want - q.a, m = dt * 3.4; this.set(q, Math.abs(d) < m ? q.want : q.a + Math.sign(d) * m); if (q.a === 0 && q.want === 0) this.say(q, 'shut'); }
    if ((this.wait -= dt) <= 0) { this.wait = .5; this.sort(); } if (!near) { this.hold = null; return; } const c = this.hold;
    if (c) {
      const H = c.hand, i = H.input, q = c.q; c.t += dt; if (!i.on || H.held || !i.grip.down) { this.hold = null; q.want = q.a < .1 ? 0 : q.a; H.busy = false; this.tell(q); return; }
      const [x, z] = this.into(q, (H.palm.x - this.U.X(0)) * this.U.sx, (H.palm.z - this.U.Z(0)) * this.U.sz); let a; if (q.k === 'drawer') a = c.a + (z - c.z) * q.n / EXT; else { const h = q.h ? q.u1 : q.u0, X = (x - h) * (q.h ? -1 : 1), Z = (z - q.z) * q.n; a = c.a + (Math.atan2(Z, X) - c.z) / SWING; }
      a = Math.max(0, Math.min(1, a)); const was = q.a; this.set(q, was + Math.max(-dt * 6, Math.min(dt * 6, a - was))); q.want = q.a; if (Math.floor(was * 8) !== Math.floor(q.a * 8)) i.buzz(.12, 8); if ((was < .03) !== (q.a < .03)) this.say(q, q.a < .03 ? 'shut' : 'open'); H.busy = true; if (Math.hypot(H.palm.y - this.y - this.handle(q)[1]) > .5) this.hold = null; return;
    }
    for (const H of Object.values(g.hands)) {
      const i = H.input; if (!i.on || H.held || H.body) continue; const f = this.grip(H.palm); if (!f || H.near) continue; const { q, u, v } = f; H.busy = true; if (!i.grip.hit) continue; const [x, z] = this.into(q, u, v), h = q.h ? q.u1 : q.u0; this.hold = { hand: H, q, t: 0, a: q.a, z: q.k === 'drawer' ? z : Math.atan2((z - q.z) * q.n, (x - h) * (q.h ? -1 : 1)) }; i.buzz(.35, 20); return;
    }
  }
  /** the handle a hand is at */
  grip(p) {
    const u = (p.x - this.U.X(0)) * this.U.sx, v = (p.z - this.U.Z(0)) * this.U.sz, y = p.y - this.y; let best = null, bd = .1; for (const q of this.L) { const [hx, hy, hz] = this.handle(q); if (Math.abs(hy - y) > .13) continue; const [a, b] = this.out(q, ...this.now(q, hx, hz)), w = q.k === 'drawer' ? Math.max(0, Math.hypot(a - u, b - v) - (q.u1 - q.u0) * .22) : Math.hypot(a - u, b - v), d = Math.hypot(w, Math.max(0, Math.abs(hy - y) - (q.k === 'door' ? .07 : 0))); if (d < bd) { bd = d; best = q; } }
    return best && { q: best, d: bd, u, v };
  }
  say(q, w) { const [x, y, z] = this.handle(q), [u, v] = this.out(q, x, z), p = this.world(u, y, v); if (q.k === 'drawer') this.game.sound.play(w === 'open' ? 'drawer' : 'drawer-shut', p, .5, .95 + Math.random() * .1, 1.1); else this.game.sound.play(w === 'open' ? 'knob' : 'drawer-shut', p, w === 'open' ? .35 : .42, w === 'open' ? .8 : 1.3, 1.1); }
  tell(q) { const o = this.game.online; if (o?.on && o.players.size) o.send(['n', 'front', this.h.id, [q.i, Math.round(q.want * 100)]]); }
  got(L) { const q = Array.isArray(L) && this.L[L[0]]; if (!q || !(L[1] >= 0 && L[1] <= 100) || this.hold?.q === q) return; if (q.a < .03 && L[1] > 3) this.say(q, 'open'); q.want = L[1] / 100; }
}
