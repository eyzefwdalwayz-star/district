// The cars along the curbs. From a distance each is one light shape, all of a kind drawn in one go. Come near one and a real car stands in its place: every one of them can be opened, driven off, shot at and left somewhere else.
import * as THREE from 'three';
import { Car } from './car.js';
import { COUPE, TRUCK } from './spec.js';
import { manyCars } from '../weapons/material.js'; import { SIGHT, dotted, reach } from '../core/sight.js';
import { file } from '../core/fresh.js';
import { overlap } from './garage.js';
import { QUAY, MERID, HARBOR, UNION, DEPOT_ST, LAKE, FOUNDRY, VINE, MERCER, ORCHARD_AVE } from './roads.js';
import { STOPS as BUS } from './busline.js';
import { STOPS } from '../shop/haul.js';
import { GANGS } from '../city/gangs.js';
import { repaint } from '../shop/workshop.js';
import { settings } from '../core/settings.js';

const E = Math.PI / 2, V = new THREE.Vector3(), A = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
/** the curbs: along x or z, where, from, to, which way they face, how full */
const CURBS = [
  ['x', LAKE - 4.98, -55, 58, E, .66], ['x', LAKE + 5, -55, 58, -E, .62], ['z', FOUNDRY - 5.7, 30, 92, Math.PI, .5], ['z', FOUNDRY + 5.8, 58, 92, 0, .5], ['z', FOUNDRY - 5.7, 118, 176, Math.PI, .55], ['z', FOUNDRY + 5.8, 118, 176, 0, .5],
  ['x', VINE - 5, -56, 58, E, .72], ['x', VINE + 5, -56, 58, -E, .7], ['z', ORCHARD_AVE + 5, 72, 92, 0, .6], ['z', ORCHARD_AVE - 5, 72, 92, Math.PI, .6], ['z', ORCHARD_AVE + 5, 118, 176, 0, .7], ['z', ORCHARD_AVE - 5, 118, 176, Math.PI, .7],
  ['z', ORCHARD_AVE + 5, 200, 232, 0, .5], ['z', ORCHARD_AVE - 5, 200, 232, Math.PI, .5], ['x', MERCER - 5, -56, 58, E, .55], ['x', MERCER + 5, -56, 58, -E, .55], ['z', FOUNDRY - 5.7, 200, 232, Math.PI, .4], ['z', FOUNDRY + 5.8, 200, 232, 0, .4],
  ['z', ORCHARD_AVE + 5, 260, 310, 0, .5], ['z', ORCHARD_AVE - 5, 260, 308, Math.PI, .55], ['z', FOUNDRY - 5.7, 260, 310, Math.PI, .45], ['z', FOUNDRY + 5.8, 260, 314, 0, .5], ['x', DEPOT_ST - 5, -58, 62, E, .4], ['x', DEPOT_ST + 5, -58, 62, -E, .55],
  ['x', LAKE - 4.98, 178, 236, E, .6], ['x', LAKE + 5, 178, 236, -E, .6], ['z', QUAY - 4.98, 44, 90, 0 + Math.PI, .6], ['z', QUAY + 5, 44, 90, 0, .6], ['z', QUAY - 4.98, 120, 168, Math.PI, .6], ['z', QUAY + 5, 120, 168, 0, .6], ['z', MERID - 4.98, 44, 90, Math.PI, .6], ['z', MERID + 5, 44, 90, 0, .65], ['z', MERID - 4.98, 120, 168, Math.PI, .6], ['z', MERID + 5, 120, 168, 0, .6], ['x', HARBOR - 4.98, 178, 236, E, .6], ['x', HARBOR + 5, 178, 236, -E, .6], ['x', UNION - 4.98, 178, 236, E, .6], ['x', UNION + 5, 178, 236, -E, .6],
  ['x', MERCER - 5, 178, 236, E, .55], ['x', MERCER + 5, 178, 236, -E, .5], ['z', QUAY - 4.98, 200, 230, Math.PI, .5], ['z', QUAY - 4.98, 262, 308, Math.PI, .5], ['z', QUAY + 5, 262, 308, 0, .55], ['z', MERID - 4.98, 262, 308, Math.PI, .55], ['z', MERID + 5, 262, 308, 0, .5], ['x', DEPOT_ST - 5, 178, 236, E, .5], ['x', DEPOT_ST + 5, 178, 236, -E, .55]];
/** nobody parks here: ways in, crossings, doors that open for cars. x, z, how much room */
const CLEAR = [[6, 99, 9.5], [18, 110, 5], [-10, 104.6, 4], [-62, 104.6, 4], [61, 104.6, 4], [23, 249, 7], [34, 239, 7.5], [66, 130, 8], [66, 144, 7], [66, 57.6, 9], [80, 118, 6], [80, 126, 6], [80, 172, 7], [80, 100, 6], [80, 47, 9], [-5, 249, 5], [-31, 249, 8], [-25, 319, 9], [35, 319, 9], [-36, 329, 5.5], [17, 329, 7], [186, 249, 5.5], [169, 287, 6]];
const PAINT = ['#7a2f28', '#b9b09a', '#2f4a66', '#3f5147', '#8c8f8b', '#c2b48a', '#22252b', '#d6d2c4', '#5b3f2f', '#6b7a58', '#8a7a9a', '#a0522d', '#31353b', '#9fb0b8'], KIND = { coupe: COUPE, pickup: TRUCK };
const IN = 10.5, OUT = 14, MOST = { coupe: 5, pickup: 3 };
/** the shape file: one light and one very light model of each */
export async function parkedShapes(base = 'assets/') {
  const b = await file(base + 'models/parked.bin'), n = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, out = {};
  for (const k in J) out[k] = J[k].map(g => { const G = new THREE.BufferGeometry(), at = (T, [f, l]) => new T(b, o + f, l), p = Float32Array.from(at(Int16Array, g.pos), x => x / 10000); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(at(Int8Array, g.nor), 4, true)); G.setAttribute('aDat', new THREE.BufferAttribute(at(Uint8Array, g.dat), 4, true)); G.setIndex(new THREE.BufferAttribute(at(Uint16Array, g.ix), 1)); return G; }); return out;
}
export class Curbside {
  constructor(game, shapes) {
    this.game = game; this.shapes = shapes; this.slots = []; this.pool = { coupe: [], pickup: [] }; this.made = { coupe: 0, pickup: 0 }; this.t = 0; this.makeT = 0; let s = 7; const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296), lot = game.range.lot, others = game.garage.list, curbs = Object.values(GANGS).map(g => g.curb).filter(Boolean).map(q => [...q, 9]);
    const bad = (x, z) => CLEAR.concat(curbs).some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || BUS.some(b => Math.abs(b.at[0] - x) + Math.abs(b.at[1] - z) < 13) || STOPS.some(q => Math.hypot(q.x - x, q.z - z) < 6.4);
    for (const [ax, at, from, to, yaw, full] of CURBS) for (let a = from + rnd() * 2; a < to;) {
      const u = rnd(), kind = rnd() < .24 ? 'pickup' : 'coupe', c = PAINT[rnd() * PAINT.length | 0], j = (rnd() - .5) * .16, w = (rnd() - .5) * .05, x = ax === 'x' ? a : at + j, z = ax === 'x' ? at + j : a, half = KIND[kind].half, me = { x, z, yaw: yaw + w }; if (u > full) { a += 5.6 + rnd(); continue; } if (bad(x, z) || lot.meet(x, z, me.yaw, [half[0] - .1, half[1]]) || others.some(o => overlap(me, o.move, [half[0] + .1, half[1] + .5], o.half))) { a += .7; continue; } a += half[1] * 2 + .75 + rnd() * .9;
      this.slots.push({ i: this.slots.length, kind, color: c, home: { ...me }, move: me, half, car: null });
    }
    const metal = this.metal = game.range.solid('steel'); for (const q of this.slots) { const h = q.half, T = q.kind === 'pickup'; q.solids = [[[h[0] * 1.9, T ? .9 : .72, h[1] * 1.94], T ? .74 : .58], [[1.4, .5, T ? 1.5 : 1.9], T ? 1.4 : 1.16]].map(([size, y]) => ({ c: game.physics.box([0, y - 60, 0], size, metal), y })); this.set(q); }
    // drawn: near ones and far ones of each kind, and the dark under them
    const mat = dotted(manyCars()), n = this.slots.length; this.sets = {}; for (const k in KIND) this.sets[k] = shapes[k].map((g, l) => { const G = g.clone(); G.setAttribute('aSeen', new THREE.InstancedBufferAttribute(new Float32Array(n * 2).fill(1), 1)); G.setAttribute('aPaint', new THREE.InstancedBufferAttribute(new Float32Array(n * 6), 3)); const m = new THREE.InstancedMesh(G, mat, n * 2); m.count = 0; m.frustumCulled = false; m.name = 'curb ' + k + l; m.receiveShadow = false; game.scene.add(m); return m; });
    const under = game.garage.home.blob; this.under = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), under.material.clone(), n); this.under.material.opacity = 1; this.under.count = 0; this.under.frustumCulled = false; this.under.renderOrder = 1; game.scene.add(this.under);
    this.tint = this.slots.map(q => new THREE.Color(q.color)); for (const k of ['coupe', 'coupe', 'pickup']) this.pool[k].push(this.build(k)); this.sweep();
  }
  build(kind) { const g = this.game, c = new Car(g, g.range.lot, { paint: '#8c8f8b', name: kind === 'pickup' ? 'HOLLIS' : 'SOLANO', at: { x: 0, z: -70, yaw: 0 } }, KIND[kind]); c.curb = true; c.kind_ = kind; this.made[kind]++; this.away(c); return c; }
  away(c) { const L = this.game.garage.list, i = L.indexOf(c); if (i >= 0) L.splice(i, 1); c.slot = null; c.parking = { x: 0, z: -70, yaw: 0 }; c.home(); c.root.visible = c.blob.visible = false; for (const k in c.loops ?? {}) { c.loops[k]?.stop(); c.loops[k] = null; } }
  /** where the light one stands, for bullets and things that fall on it */
  set(q) { const m = q.move; q.y = this.game.range.lot.height(m.x, m.z); Q.setFromAxisAngle(UP, m.yaw); for (const { c, y } of q.solids) { c.setTranslation({ x: m.x, y: q.car ? -60 : q.y + y, z: m.z }); c.setRotation(Q); } }
  // ---------- light one or real one
  /** a real car takes the place of the light one. sure = another player is about to drive it */
  real(q, sure) {
    if (q.car) return q.car; let c = this.pool[q.kind].pop(); if (!c && (sure || this.made[q.kind] < MOST[q.kind] && this.makeT <= 0)) { this.makeT = .5; c = this.build(q.kind); } if (!c) return null; const m = q.move; q.car = c; c.slot = q; repaint(c, q.color); c.parking = { x: m.x, z: m.z, yaw: m.yaw }; c.home(); c.settle = .3; c.root.visible = c.blob.visible = true; this.game.garage.list.push(c); this.set(q); return c;
  }
  /** and back. It stays where it was left */
  light(q) { const c = q.car, m = c.move; q.move = { x: m.x, z: m.z, yaw: m.yaw }; q.car = null; this.away(c); this.pool[q.kind].push(c); this.set(q); }
  used(q) { const c = q.car, m = c.move, o = q.move; return c.dents.count > 0 || c.cracks.count > 0 || c.on || c.open > .02 || c.flats.some(Boolean) || Math.hypot(m.x - o.x, m.z - o.z) > .3; }
  busy(c) { return c.yours || c.net || c.seat.job || c.speed > .05 || c.crew.some(Boolean) || Object.values(c.doors).some(d => d.held_ || d.a > .02); }
  // ---------- a frame
  update(dt) {
    const H = this.game.body.head; this.makeT -= dt; if ((this.t -= dt) > 0) { if (this.busy_) this.sweep(dt); return; } this.t = .1; const near = [], on = settings.traffic || 1;
    for (const q of this.slots) { const m = q.car?.move ?? q.move; q.d = Math.hypot(m.x - H.x, m.z - H.z); if (q.car) { if (!this.busy(q.car) && q.d > (this.used(q) ? 46 : OUT)) this.light(q); } else if (on && q.d < IN) near.push(q); } near.sort((a, b) => a.d - b.d); for (const q of near.slice(0, 4)) if (!this.real(q)) { /* all are out: the one furthest off that nobody touched makes room */ const o = this.slots.filter(o => o.car && o.kind === q.kind && !this.busy(o.car) && !this.used(o) && o.d > q.d + 1.5).sort((a, b) => b.d - a.d)[0]; if (o) { this.light(o); this.real(q); } }
    this.sweep(this.busy_ ? dt : 0);
  }
  /** which of them are drawn, and how */
  sweep(dt = 1) {
    const g = this.game, H = g.body.head, e = g.headM?.elements, cull = g.cull, far = reach('parked'), n = { coupe: [0, 0, 0], pickup: [0, 0, 0] }; let u = 0; this.busy_ = false;
    const put = (q, l, seen) => { const s = this.sets[q.kind][l], i = n[q.kind][l]++; s.setMatrixAt(i, M); this.tint[q.i].toArray(s.geometry.attributes.aPaint.array, i * 3); s.geometry.attributes.aSeen.array[i] = seen; };
    for (const q of this.slots) {
      const m = q.move, dx = m.x - H.x, dz = m.z - H.z, d = q.car ? 1e9 : Math.hypot(dx, dz), want = d > far + (q.lod >= 0 ? 5 : 0) ? -1 : d < (q.lod === 0 ? 27 : 25) ? 0 : d < (q.lod === 2 ? 50 : 54) ? 1 : 2;
      if (q.car || cull && !cull.shows(m.x, m.z, q.y + 1.7)) { q.lod = q.old = q.car ? undefined : want; q.f = 1; continue; } if (want !== q.lod) { q.old = q.lod ?? want; q.lod = want; q.f = q.old === want ? 1 : 0; } if (q.f < 1) { q.f = Math.min(1, q.f + dt / SIGHT.parked.fade); this.busy_ = true; }
      if (q.lod < 0 && !(q.f < 1) || e && d > 6 && -(dx * e[8] + dz * e[10]) < .1 * d) continue; Q.setFromAxisAngle(UP, m.yaw); M.compose(V.set(m.x, q.y, m.z), Q, ONE);
      /* the lighter shape comes or goes in dots, the other one stays under it until that is done */ const a = q.old ?? -1, b = q.lod; if (q.f >= 1) put(q, b, 1); else if (a < 0) put(q, b, q.f); else if (b < 0) put(q, a, 1 - q.f); else if (b > a) { put(q, a, 1); put(q, b, q.f); } else { put(q, b, 1); put(q, a, 1 - q.f); }
      if (d < 60) this.under.setMatrixAt(u++, M.compose(V.set(m.x, q.y + .012, m.z), Q, A.set(q.half[0] * 3.05, 1, q.half[1] * 2.33)));
    }
    for (const k in n) this.sets[k].forEach((s, l) => { s.count = n[k][l]; if (s.count) { s.instanceMatrix.needsUpdate = true; s.geometry.attributes.aPaint.needsUpdate = s.geometry.attributes.aSeen.needsUpdate = true; } }); this.under.count = u; this.under.instanceMatrix.needsUpdate = true;
  }
  // ---------- in the way
  /** somebody on foot */
  block(p) { for (const q of this.slots) { if (q.car) continue; const m = q.move, dx = p.x - m.x, dz = p.z - m.z; if (dx * dx + dz * dz > 9) continue; const c = Math.cos(m.yaw), s = Math.sin(m.yaw), x = dx * c - dz * s, z = dx * s + dz * c, ox = q.half[0] + .2 - Math.abs(x), oz = q.half[1] + .2 - Math.abs(z); if (ox <= 0 || oz <= 0) continue; const X = ox < oz ? Math.sign(x) * ox : 0, Z = ox < oz ? 0 : Math.sign(z) * oz; p.x += X * c + Z * s; p.z += -X * s + Z * c; } }
  /** is a car of this size clear of all of them? */
  free(at, half) { return !this.slots.some(q => !q.car && overlap(at, q.move, half, q.half)); }
  /** something on wheels runs into one: then it is a real one at once */
  meet(L) { for (const c of L) { if (c.speed < .6 || c.root.position.y > 2.5) continue; const m = c.move; for (const q of this.slots) { if (q.car) continue; const dx = q.move.x - m.x, dz = q.move.z - m.z; if (dx * dx + dz * dz < 36 && overlap(m, q.move, [c.half[0] + .25, c.half[1] + .25], q.half)) { this.real(q, true); return; } } } }
  // ---------- other players
  number(c) { return c.slot ? 300 + c.slot.i : -1; }
  byId(i) { const q = this.slots[i - 300]; return q ? this.real(q, true) : null; }
  /** where number i stands, without waking it */
  at(i) { const q = this.slots[i - 300]; return q ? q.car ?? q : null; }
  put(i, x, z, yaw) { const q = this.slots[i - 300]; if (!q) return; if (q.car) { q.car.move.put(x, z, yaw); q.car.settle = 1; q.car.place(0); } else { q.move = { x, z, yaw }; this.set(q); } }
  /** everything back to the curb it came from */
  reset() { for (const q of this.slots) { if (q.car && this.busy(q.car) && (q.car.yours || q.car.net)) continue; if (q.car) this.light(q); q.move = { ...q.home }; this.set(q); } }
}
