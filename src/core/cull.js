// What you cannot see is not drawn. The city is cut into cells twelve metres wide, each with a lower and an upper half. As you move, rays run out over the roofs and note how high a thing must stand in each cell
// to be seen past the buildings in between; every frame the cells are also held against the view of both eyes. A mesh then draws only its runs of faces in cells that passed, still as one drawing order.
import * as THREE from 'three'; import { load } from './pace.js'; import { Stream } from './stream.js'; import { Fades, SIGHT } from './sight.js'; import { settings } from './settings.js';

const C = 12, X0 = -324, Z0 = -60, NX = 58, NZ = 42, SPLIT = 7, WIDE = 14, N = NX * NZ, FAR = 640, RAYS = 720, PARTS = 4, NEVER = 1e9;
/** the smaller side of a face decides how far away it is still drawn: up to this wide (metres) belongs to a step, and a step is out of sight when it is thinner than about half a dot on the screen */
const STEP = [.02, .04, .08, .16, .32], DOT = .0006, LAST = STEP.length;
const cell = (x, z) => { const i = Math.floor((x - X0) / C), k = Math.floor((z - Z0) / C); return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i; };
/** cell bounds, lower half and upper half: x0 x1 y0 y1 z0 z1 */
const box = new Float32Array(N * 2 * 6); for (let i = 0; i < N * 2; i++) box.set([1e9, -1e9, 1e9, -1e9, 1e9, -1e9], i * 6);

/** sorts the faces of a mesh of the city by cell. b: the lists of a Kit, six corners to a face. Gives back [cell, step, first corner, corners, ...] */
export function sort(b) {
  const n = b.P.length / 18, w = b.rgba ? 4 : 3; if (n < 40 || b.mat === 'glass') return null; const key = new Int32Array(n), fine = new Uint8Array(n), P = b.P;
  for (let q = 0; q < n; q++) { let x0 = 1e9, x1 = -1e9, y1 = -1e9, y0 = 1e9, z0 = 1e9, z1 = -1e9; for (let i = q * 18, e = i + 18; i < e; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
    { const o = q * 18, len = (i, j) => Math.hypot(P[o + i] - P[o + j], P[o + i + 1] - P[o + j + 1], P[o + i + 2] - P[o + j + 2]); let s = b.S?.get(q) ?? 0; if (!s) { const A = len(0, 3), B = len(3, 6), Q = len(12, 15), D = len(0, 15); s = Math.min(Math.max(A, Q), Math.max(B, D)); } let k = 0; while (k < LAST && s > STEP[k]) k++; fine[q] = LAST - k; } const c = x1 - x0 > WIDE || z1 - z0 > WIDE ? -1 : cell((x0 + x1) / 2, (z0 + z1) / 2); key[q] = c < 0 ? -1 : c * 2 + (y1 > SPLIT ? 1 : 0); if (key[q] >= 0) { const o = key[q] * 6; box[o] = Math.min(box[o], x0); box[o + 1] = Math.max(box[o + 1], x1); box[o + 2] = Math.min(box[o + 2], y0); box[o + 3] = Math.max(box[o + 3], y1); box[o + 4] = Math.min(box[o + 4], z0); box[o + 5] = Math.max(box[o + 5], z1); } }
  const at = Uint32Array.from({ length: n }, (_, i) => i).sort((p, q) => key[p] - key[q] || fine[p] - fine[q] || p - q), move = (a, s, Out = Float32Array, k = 1) => { const r = new Out(a.length); let o = 0; for (const q of at) for (let i = q * s, e = i + s; i < e; i++) r[o++] = k === 1 ? a[i] : Math.min(k, Math.round(a[i] * k)); return r; };
  b.P = move(b.P, 18); b.N = move(b.N, 18, Int8Array, 127); b.U = move(b.U, 12); b.C = b.rgba ? move(b.C, 6 * w) : move(b.C, 6 * w, Uint8Array, 255); const R = []; for (let q = 0; q < n; q++) { const k = key[at[q]], f = k < 0 ? 0 : fine[at[q]]; if (q && R[R.length - 4] === k && R[R.length - 3] === f) R[R.length - 1] += 6; else R.push(k, f, q * 6, 6); } return Int32Array.from(R);
}

/** the wide closed buildings: nothing shows through them */
const tall = []; export const block = (x0, x1, z0, z1, h) => { if (h > 4 && x1 - x0 >= 4 && z1 - z0 >= 4) tall.push([x0, x1, z0, z1, h]); };

const KEEP = new URLSearchParams(globalThis.location?.search ?? '').has('keep'); function gone() { this.array = null; }
const F = new THREE.Frustum(), M = new THREE.Matrix4(), E = new THREE.Vector3();
/** a scope or a zoomed camera shows small things from further away */
const near_ = cam => Math.min(1, 1.2 / (cam.projectionMatrix.elements[5] || 1));
export class Cull {
  constructor(game) {
    this.game = game; this.on = true; this.fine = 1; /* how far small things reach: 1 = until they are too small to see */ this.stamp = 0; const r = game.renderer, gl = r.getContext(), ext = gl.getExtension('WEBGL_multi_draw'), info = r.info.render; this.need = new Float32Array(N).fill(-NEVER); this.prev = new Float32Array(N).fill(-NEVER); this.next = new Float32Array(N).fill(NEVER); this.pass = new Uint8Array(N * 2); this.part = PARTS; this.eye = new THREE.Vector3(1e9, 0, 0); this.off = []; this.count = { cells: 0, faces: 0, all: 0, hidden: 0 };
    /* the roofs, a metre to a square, drawn in a little so that a narrow gap stays a gap */ const W = this.w = NX * C, D = this.d = NZ * C, H = this.h = new Uint8Array(W * D); for (const [x0, x1, z0, z1, h] of tall) { const v = Math.min(255, Math.floor((h - .5) * 3)); for (let z = Math.ceil(z0 + .8 - Z0); z < Math.floor(z1 - .8 - Z0); z++) for (let x = Math.ceil(x0 + .8 - X0); x < Math.floor(x1 - .8 - X0); x++) if (x >= 0 && z >= 0 && x < W && z < D && H[z * W + x] < v) H[z * W + x] = v; }
    this.top = 0; for (let i = 0; i < N * 2; i++) this.top = Math.max(this.top, box[i * 6 + 3]); this.sin = Float32Array.from({ length: RAYS }, (_, i) => Math.sin(i / RAYS * Math.PI * 2)); this.cos = Float32Array.from({ length: RAYS }, (_, i) => Math.cos(i / RAYS * Math.PI * 2));
    this.stream = new Stream(game); this.gather();
    /* meshes that were sorted */ this.list = []; const self = this; game.scene.traverse(m => { const R = m.isMesh && m.userData.runs; if (!R) return; if (!(R instanceof Int32Array)) { delete m.userData.runs; return; /* a copy of something that moves */ } const n = R.length / 4, o = { m, R, n, first: new Int32Array(n), many: new Int32Array(n), k: 0, faces: 0, whole: true }; if (m.geometry === this.stream.pool) this.fed = o; this.list.push(o); m.frustumCulled = m.frustumCulled && !m.userData.flat; m.onBeforeRender = () => { self.now = o.whole ? null : o; }; m.onAfterRender = () => { self.now = null; }; });
    { /* rooms wait until you come near */ const uses = new Map(); game.scene.traverse(m => { if (m.isMesh) uses.set(m.geometry, (uses.get(m.geometry) ?? 0) + 1); }); for (const l of this.list) if (l.m.userData.inside && l.m.parent !== this.city && uses.get(l.m.geometry) === 1 && l.m.geometry.attributes.position.count > 900 && l.m.geometry.attributes.position.array) this.stream.room(l); }
    this.fades = new Fades(this.list.filter(l => l.m.userData.inside && l.m.parent !== this.city), m => this.stream.shown(m));
    /* the one place where the drawing order is given */ const draw = gl.drawArrays.bind(gl); gl.drawArrays = (mode, first, count) => { const o = this.now; if (!o) return draw(mode, first, count); info.triangles += o.faces - count / 3; if (ext) ext.multiDrawArraysWEBGL(mode, o.first, 0, o.many, 0, o.k); else for (let i = 0; i < o.k; i++) draw(mode, o.first[i], o.many[i]); };
    game.scene.onBeforeRender = (_r, _s, cam) => this.before(cam); game.scene.onAfterRender = () => this.after();
  }
  /** everything that stands outdoors and never moves becomes one mesh for each material: cells decide what of it is drawn, not the part of town it was built with */
  gather() {
    const g = this.game, st = g.range.lot.street, city = this.city = new THREE.Group(), sets = new Map(), alone = []; city.name = 'city'; city.matrixAutoUpdate = false; g.scene.updateMatrixWorld(true); st.down?.parts?.feet?.removeFromParent();
    st.lot.group.traverse(m => { if (!m.isMesh || !/^city-/.test(m.name)) return; const e = m.matrixWorld.elements, u = m.userData; if (e[12] || e[13] || e[14] || e[0] !== 1 || e[10] !== 1) return; if (u.inside) { if (/far$/.test(u.inside)) alone.push(m); return; } for (let p = m; p; p = p.parent) if (p === st.hang) return; const a = m.geometry.attributes, k = [m.material.uuid, a.color.itemSize, m.receiveShadow, m.renderOrder].join(); sets.has(k) ? sets.get(k).push(m) : sets.set(k, [m]); });
    for (const L of sets.values()) {
      const R = [], one = L[0]; let n = 0; L.forEach((m, j) => { const r = m.userData.runs ?? [-1, 0, 0, m.geometry.attributes.position.count]; for (let i = 0; i < r.length; i += 4) { R.push([r[i], r[i + 1], r[i + 2], r[i + 3], j]); n += r[i + 3]; } }); R.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[4] - q[4]);
      if (one.name === 'city-flat' && n > 6e4) { /* the small parts come and go */ const keys = ['position', 'normal', 'uv', 'color'], like = keys.map(k => { const f = one.geometry.attributes[k]; return [k, f.itemSize, f.array.constructor, f.normalized]; }), fine = [], rest = []; for (const r of R) { if (r[0] < 0 || r[1] < 3) { rest.push(r); continue; } const a = L[r[4]].geometry.attributes, d = {}; for (const [k, w] of like) d[k] = a[k].array.subarray(r[2] * w, (r[2] + r[3]) * w); fine.push([r[0], r[1], r[3], d]); n -= r[3]; } R.splice(0, R.length, ...rest); const G = this.stream.streets(fine, like, c => [X0 + ((c >> 1) % NX + .5) * C, Z0 + (((c >> 1) / NX | 0) + .5) * C], s => STEP[LAST - s] / DOT), m = new THREE.Mesh(G, one.material); m.name = one.name; m.receiveShadow = one.receiveShadow; m.castShadow = one.castShadow; m.renderOrder = one.renderOrder; m.matrixAutoUpdate = false; m.userData = { inside: false, tris: 0, runs: new Int32Array(0), flat: false }; city.add(m); }
      const G = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const f = one.geometry.attributes[k], w = f.itemSize, to = new f.array.constructor(n * w); let o = 0; for (const [, , from, count, j] of R) { to.set(L[j].geometry.attributes[k].array.subarray(from * w, (from + count) * w), o); o += count * w; } const t = new THREE.BufferAttribute(to, w, f.normalized); G.setAttribute(k, t); }
      const runs = []; let o = 0; for (const [c, f, , count] of R) { if (runs.length && runs.at(-4) === c && runs.at(-3) === f) runs[runs.length - 1] += count; else runs.push(c, f, o, count); o += count; } G.computeBoundingSphere(); if (!KEEP) { G.computeBoundingBox(); for (const k in G.attributes) G.attributes[k].onUpload(gone); }
      const m = new THREE.Mesh(G, one.material); m.name = one.name; m.receiveShadow = one.receiveShadow; m.castShadow = one.castShadow; m.renderOrder = one.renderOrder; m.matrixAutoUpdate = false; m.userData = { inside: false, tris: n / 3, runs: Int32Array.from(runs) }; for (const q of L) { q.removeFromParent(); q.geometry.dispose(); for (const k in q.geometry.attributes) q.geometry.attributes[k].array = null; delete q.userData.runs; } city.add(m);
    }
    for (const m of alone) city.add(m); const w = st.basin?.water; if (w) city.add(w); g.scene.add(city);
  }
  /** the rays of one quarter, or of all of them */
  sweep(p, all) {
    const { h, w, d, next, sin, cos, top } = this, { x: ex, y: ey, z: ez } = this.from; for (let r = all ? 0 : p; r < RAYS; r += all ? 1 : PARTS) {
      const sx = cos[r], sz = sin[r]; let s = -1e3; for (let t = 1; t < FAR; t += t < 120 ? 2 : t < 330 ? 4 : 7) {
        const x = ex + sx * t, z = ez + sz * t, gx = x - X0, gz = z - Z0; if (gx < 0 || gz < 0 || gx >= w || gz >= d) break; const v = s > 0 ? ey + s * Math.max(0, t - 10) : ey + s * (t + 10); if (v > top) break;
        /* a face may reach a little out of its cell */ const i0 = Math.max(0, (gx - 7) / C | 0), i1 = Math.min(NX - 1, (gx + 7) / C | 0), k0 = Math.max(0, (gz - 7) / C | 0), k1 = Math.min(NZ - 1, (gz + 7) / C | 0); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const c = k * NX + i; if (v < next[c]) next[c] = v; }
        const q = h[(gz | 0) * w + (gx | 0)]; if (q) { const a = (q / 3 - ey) / t; if (a > s) s = a; }
      }
    }
  }
  swap() { const t = this.prev; this.prev = this.need; this.need = this.next; this.next = t; }
  /** once a frame: a quarter of the rays, if you have moved. After a jump, all of them at once */
  update(head, dt = 0) {
    { const s = this.stream, o = this.fed; s.update(head, dt, !s.was); if (this.stamp > 200 && this.stamp % 24 === 0) this.fades.warm(this.game); this.fades.update(dt, head, s.rush > 1.2 || !this.eye.x || this.eye.distanceTo(head) > 5); if (s.fresh && o) { o.R = s.runs(); o.n = o.R.length / 4; if (o.first.length < o.n) { o.first = new Int32Array(o.n * 1.5 | 0); o.many = new Int32Array(o.n * 1.5 | 0); } } }
    this.from ??= new THREE.Vector3(); const far = this.eye.distanceTo(head); if (far > 5) { this.from.copy(head); this.eye.copy(head); this.next.fill(NEVER); this.sweep(0, true); this.swap(); this.prev.set(this.need); this.part = PARTS; return; }
    if (this.part >= PARTS) { if (far < .5) return; this.from.copy(head); this.eye.copy(head); this.next.fill(NEVER); this.part = 0; } this.sweep(this.part++, false); if (this.part === PARTS) this.swap();
  }
  /** can something this high show in that place, past the buildings */
  shows(x, z, y) { const c = cell(x, z); return c < 0 || y > this.need[c] || y > this.prev[c]; }
  before(cam) {
    this.stamp++; if (this.busy) return; if (!this.on) { for (const l of this.list) { l.whole = l !== this.fed; if (l.gone && l.m.visible) { l.m.visible = false; this.off.push(l.m); } } const l = this.fed; if (l) { l.k = l.n; l.faces = 0; for (let i = 0; i < l.n; i++) { l.first[i] = l.R[i * 4 + 2]; l.faces += (l.many[i] = l.R[i * 4 + 3]) / 3; } } return; } this.busy = true; const dot = near_(cam) * DOT * (1 + load.lod * .35) / (this.fine * SIGHT.fine * (settings.view || 1)); E.setFromMatrixPosition(cam.matrixWorld); const near = E.distanceTo(this.eye) < 4, { need, prev, pass, off, count } = this, P = F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth).planes; count.cells = count.faces = count.all = count.hidden = 0;
    for (let c = 0, o = 0; c < N * 2; c++, o += 6) { pass[c] = 0; const top = box[o + 3]; if (top < -1e8) continue; const g = c >> 1; if (near && top <= need[g] && top <= prev[g]) continue; let ok = true; for (let i = 0; i < 6; i++) { const n = P[i].normal; if (n.x * box[n.x > 0 ? o + 1 : o] + n.y * box[n.y > 0 ? o + 3 : o + 2] + n.z * box[n.z > 0 ? o + 5 : o + 4] + P[i].constant < -.6) { ok = false; break; } } if (ok) { const d = Math.hypot(Math.max(box[o] - E.x, 0, E.x - box[o + 1]), Math.max(box[o + 4] - E.z, 0, E.z - box[o + 5])) * dot; let k = 0; while (k < LAST && d > STEP[k]) k++; pass[c] = LAST - k + 1; count.cells++; } }
    for (const l of this.list) { const m = l.m; if (!m.visible) continue; if (l.gone) { m.visible = false; off.push(m); continue; } let up = m.parent; while (up && up.visible) up = up.parent; if (up) continue; const e = m.matrixWorld.elements; if (l.whole = !!(e[12] || e[13] || e[14]) || e[0] !== 1 || e[10] !== 1) continue; const { R, first, many } = l; let k = -1, f = 0, a = 0;
      for (let i = 0; i < R.length; i += 4) { a += R[i + 3]; if (R[i] >= 0 && R[i + 1] >= pass[R[i]]) continue; f += R[i + 3]; if (k >= 0 && R[i + 2] === first[k] + many[k]) many[k] += R[i + 3]; else { k++; first[k] = R[i + 2]; many[k] = R[i + 3]; } }
      l.k = k + 1; l.faces = f / 3; count.faces += f / 3; count.all += a / 3; if (!l.k) { m.visible = false; off.push(m); } }
    /* cars and people behind a building */ if (near) { const g = this.game, hide = (o, x, z, y) => { if (o?.visible && Math.hypot(x - E.x, z - E.z) > 14 && !this.shows(x, z, y)) { o.visible = false; off.push(o); count.hidden++; } }; for (const c of g.garage?.list ?? []) if (!c.seated) hide(c.root, c.move.x, c.move.z, (c.move.y ?? 0) + 2.4); for (const p of g.people?.on ?? []) if (p.shown) hide(p.fig.mesh, p.pos.x, p.pos.z, p.pos.y + 2.3); }
  }
  after() { for (const o of this.off) o.visible = true; this.off.length = 0; this.busy = false; }
}
