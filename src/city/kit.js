// Building with flat faces: every face goes into one of a few big meshes, sorted by what it is made of and which part of the street it is in.
import * as THREE from 'three';
import { smooth } from '../core/spring.js';
import { LAMPS } from './nightfall.js';
import { settle } from './settle.js';
import { sort } from '../core/cull.js';
import { aged } from './aged.js';

const cols = new Map(), col = c => { let k = cols.get(c); if (!k) cols.set(c, k = new THREE.Color(c)); return k; };
/** light that does not reach the foot of a wall */
const shade = y => .66 + .34 * smooth(-.2, 3.4, y);
/* the big ones are never read again once the graphics chip has them (?keep: tests that measure surfaces want them) */
const KEEP = new URLSearchParams(globalThis.location?.search ?? '').has('keep'); function gone() { this.array = null; }
export class Kit {
  constructor(x0, step) { this.x0 = x0; this.step = step; this.m = new Map(); this.inside = false; this.n = 0; }
  bin(mat, x) { const key = (this.inside ? this.inside + '|' : '') + mat + '|' + (this.inside || /glow|neon|far|metal|check|shadow|paint|glass|ceil|office|curtain/.test(mat) ? 0 : Math.floor((x - this.x0) / this.step)); let b = this.m.get(key); if (!b) this.m.set(key, b = { mat, inside: this.inside, P: [], N: [], U: [], C: [], I: [] }); return b; }
  /** four corners, counter-clockwise from outside. uv in the same order; k = brightness of each corner */
  quad(mat, a, b, c, d, color, uv, k, alpha) {
    const o = this.bin(mat, (a[0] + c[0]) / 2), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const q = [a, b, c, d], K = col(color); o.I.push(this.n++);
    for (const i of [0, 1, 2, 0, 2, 3]) { const p = q[i], s = k ? k[i] : 1; o.P.push(p[0], p[1], p[2]); o.N.push(nx, ny, nz); o.U.push(uv ? uv[i][0] : 0, uv ? uv[i][1] : 0); o.C.push(K.r * s, K.g * s, K.b * s); if (alpha) o.C.push(alpha[i]); } if (alpha) o.rgba = true;
  }
  /** a box along the axes. faces: which of x X y Y z Z (small = the lower side) are drawn */
  box(mat, x0, x1, y0, y1, z0, z1, color, faces = 'xXYzZ', plain = false) {
    if (mat === 'glow' && !this.inside && y0 > 2.3 && y0 < 8.5 && y1 - y0 < .2) LAMPS.push([(x0 + x1) / 2, (z0 + z1) / 2, y0, x1 - x0 > .7 || y0 > 5 ? 1 : .85]);
    const s = plain ? () => 1 : shade, a = s(y0), b = s(y1), k = [a, a, b, b], f = (p, q, r, t, u0, u1, v0, v1, kk = k) => this.quad(mat, p, q, r, t, color, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], kk);
    if (faces.includes('z')) f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], -x1, -x0, y0, y1); if (faces.includes('Z')) f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], x0, x1, y0, y1); if (faces.includes('x')) f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], z0, z1, y0, y1); if (faces.includes('X')) f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], -z1, -z0, y0, y1);
    if (faces.includes('Y')) f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], x0, x1, -z1, -z0, [b, b, b, b]); if (faces.includes('y')) f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], x0, x1, z0, z1, [a * .7, a * .7, a * .7, a * .7]);
  }
  /** something round, standing up or lying along an axis */
  tube(mat, p, q, r0, r1, color, n = 10, caps = '') {
    if (mat === 'glow' && !this.inside && p[1] > 3.2 && p[1] < 5) LAMPS.push([p[0], p[2], p[1], .7]);
    const A = new THREE.Vector3(...p), D = new THREE.Vector3(...q).sub(A), L = D.length(), U = Math.abs(D.y) > .9 * L ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); D.normalize(); const S = new THREE.Vector3().crossVectors(D, U).normalize(), T = new THREE.Vector3().crossVectors(D, S), at = (i, h) => { const a = i / n * Math.PI * 2, r = h ? r1 : r0; return [0, 1, 2].map(k => A.getComponent(k) + D.getComponent(k) * h * L + (S.getComponent(k) * Math.cos(a) + T.getComponent(k) * Math.sin(a)) * r); };
    for (let i = 0; i < n; i++) { const a = at(i, 0), b = at(i + 1, 0), c = at(i + 1, 1), d = at(i, 1), u = r0 * 6.283 / n; this.quad(mat, a, b, c, d, color, [[i * u, 0], [(i + 1) * u, 0], [(i + 1) * u, L], [i * u, L]], [shade(a[1]), shade(b[1]), shade(c[1]), shade(d[1])]); this.soft(mat, a, b, c, d, A, D); if (caps.includes('1')) { this.quad(mat, at(i, 1), at(i + 1, 1), q, q, color); this.wide(mat, a, c, r1 * 2); } if (caps.includes('0')) { this.quad(mat, at(i + 1, 0), at(i, 0), p, p, color); this.wide(mat, a, c, r0 * 2); } }
  }
  /** round things get smooth normals */
  /** the face made last is part of something this wide: it stays in sight as long as the whole of it does */
  wide(mat, a, c, s) { for (const o of this.m.values()) if (o.I[o.I.length - 1] === this.n - 1) { (o.S ??= new Map()).set(o.P.length / 18 - 1, s); return; } }
  soft(mat, a, b, c, d, A, D) { const o = this.bin(mat, (a[0] + c[0]) / 2), q = [a, b, c, d], n = o.N.length - 18; (o.S ??= new Map()).set(n / 18, 2 * Math.hypot(...[0, 1, 2].map(i => a[i] - A.getComponent(i)))); [0, 1, 2, 0, 2, 3].forEach((i, k) => { const p = q[i], x = p[0] - A.x, y = p[1] - A.y, z = p[2] - A.z, t = x * D.x + y * D.y + z * D.z, l = Math.hypot(x - D.x * t, y - D.y * t, z - D.z * t) || 1; o.N[n + k * 3] = (x - D.x * t) / l; o.N[n + k * 3 + 1] = (y - D.y * t) / l; o.N[n + k * 3 + 2] = (z - D.z * t) / l; }); }
  meshes(mats, inner = mats) { if (!this.level) { this.level = true; aged(this); settle(this.m.values()); } const all = [...this.m.values()]; this.m = new Map(); /* the lists it was made from are not needed again */ return all.map((b, i_) => { all[i_] = null; if (b.mat === 'pane' && !b.inside) { /* a window: is somebody home, and what kind of light have they got */ for (let i = 0; i < b.C.length; i += 18) { const q = i, r = Math.abs(Math.sin((b.P[q] + b.P[q + 6]) * 12.9 + (b.P[q + 1]) * 78.2 + (b.P[q + 2] + b.P[q + 8]) * 37.7) * 43758.5) % 1; for (let j = 0; j < 18; j += 3) { b.C[i + j] = 1; b.C[i + j + 1] = r; b.C[i + j + 2] = r * 7.3 % 1; } } } const runs = sort(b), g = new THREE.BufferGeometry(), n = b.P.length / 3, w = b.rgba ? 4 : 3; const own = (a, w, norm) => new THREE.BufferAttribute(a, w, norm); g.setAttribute('position', runs ? own(b.P, 3) : new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', runs ? own(b.N, 3, true) : new THREE.BufferAttribute(Int8Array.from(b.N, v => Math.round(v * 127)), 3, true)); g.setAttribute('uv', runs ? own(b.U, 2) : new THREE.Float32BufferAttribute(b.U, 2)); g.setAttribute('color', runs ? own(b.C, w, !b.rgba) : b.rgba ? new THREE.Float32BufferAttribute(b.C, 4) : new THREE.BufferAttribute(Uint8Array.from(b.C, v => Math.min(255, Math.round(v * 255))), w, true)); g.computeBoundingSphere(); if (n > 6000 && b.mat !== 'glass' && !KEEP) { g.computeBoundingBox(); for (const k in g.attributes) g.attributes[k].onUpload(gone); } const m = new THREE.Mesh(g, (b.inside ? inner : mats)[b.mat]); m.name = 'city-' + b.mat; m.userData.inside = b.inside; m.userData.tris = n / 3; if (runs) m.userData.runs = runs; m.matrixAutoUpdate = false; return m; }); }
}
/** One side of a building. a runs along it from its left end as you look at it, y up, d outward */
export class Side {
  constructor(kit, x, z, way) { this.k = kit; this.x = x; this.z = z; const [nx, nz] = { S: [0, -1], N: [0, 1], W: [-1, 0], E: [1, 0] }[way]; Object.assign(this, { nx, nz, ux: nz, uz: -nx }); }
  at(a, y, d = 0) { return [this.x + this.ux * a + this.nx * d, y, this.z + this.uz * a + this.nz * d]; }
  box(mat, a0, a1, y0, y1, d0, d1, color, back = false, plain = false) { const p = this.at(a0, y0, d0), q = this.at(a1, y1, d1), hide = this.nz ? (this.nz > 0 ? 'z' : 'Z') : (this.nx > 0 ? 'x' : 'X'); let f = 'xXYyzZ'; if (!back) f = f.replace(hide, ''); this.k.box(mat, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0, y1, Math.min(p[2], q[2]), Math.max(p[2], q[2]), color, f, plain); }
  face(mat, a0, a1, y0, y1, d, color, uv, plain = false) { const k = plain ? 1 : shade(y0), l = plain ? 1 : shade(y1); this.k.quad(mat, this.at(a0, y0, d), this.at(a1, y0, d), this.at(a1, y1, d), this.at(a0, y1, d), color, uv ?? [[a0, y0], [a1, y0], [a1, y1], [a0, y1]], [k, k, l, l]); }
  /** a wall with openings: [a0, a1, y0, y1] each. deep = how far the sides of an opening go in */
  wall(mat, a0, a1, y0, y1, holes, color, deep = .2, inner = color) {
    const A = [...new Set([a0, a1, ...holes.flatMap(h => [h[0], h[1]])])].filter(v => v >= a0 && v <= a1).sort((p, q) => p - q), Y = [...new Set([y0, y1, ...holes.flatMap(h => [h[2], h[3]])])].filter(v => v >= y0 && v <= y1).sort((p, q) => p - q);
    for (let j = 0; j + 1 < Y.length; j++) { let from = null; const my = (Y[j] + Y[j + 1]) / 2; for (let i = 0; i < A.length; i++) { const open = i + 1 === A.length || holes.some(h => (A[i] + A[i + 1]) / 2 > h[0] && (A[i] + A[i + 1]) / 2 < h[1] && my > h[2] && my < h[3]); if (!open && from === null) from = A[i]; if (open && from !== null) { this.face(mat, from, A[i], Y[j], Y[j + 1], 0, color); from = null; } } }
    if (deep) for (const [l, r, b, t] of holes) { const q = (p, s, m, n, c) => this.k.quad(mat, p, s, m, n, c, [[0, 0], [deep, 0], [deep, t - b], [0, t - b]], [.62, .5, .5, .62]); q(this.at(l, b, 0), this.at(l, b, -deep), this.at(l, t, -deep), this.at(l, t, 0), inner); q(this.at(r, b, -deep), this.at(r, b, 0), this.at(r, t, 0), this.at(r, t, -deep), inner); q(this.at(l, t, 0), this.at(l, t, -deep), this.at(r, t, -deep), this.at(r, t, 0), inner); if (b > y0 + .01) q(this.at(r, b, 0), this.at(r, b, -deep), this.at(l, b, -deep), this.at(l, b, 0), inner); }
  }
}
