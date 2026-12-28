// Fits a hand to every place a weapon can be held, so no finger floats or sinks in.
//   node tools/bake-grips.mjs            all of them, written to assets/grips.json
//   node tools/bake-grips.mjs pistol     only these models, merged into the file
// For each grip the hand starts from a rough guess, then thousands of small changes are tried. Every try closes the
// fingers joint by joint until they touch the model, and the snuggest hand wins.
import fs from 'fs'; import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import os from 'os';
import { loadModel, loadHand, soup, outside, root } from './lib.mjs'; import { LIMITS } from '../src/xr/hand-rig.js'; import { GRIPS } from './grips.config.mjs';

const V = (...a) => new THREE.Vector3(...a), { rig, attr } = loadHand(), J = rig.matrices();
// ---- contact points: real skin points on the palm side, each tied to one bone
const PTS = []; // {b: bone, p: in bone space, f: finger 0..4 or -1 palm, s: segment}
{
  const pos = attr.position, nor = attr.normal, si = attr.skinIndex, sw = attr.skinWeight, by = new Map(), v = V(), n = V(), up = V();
  for (let i = 0; i < pos.length / 3; i++) {
    let k = 0; for (let j = 1; j < 4; j++) if (sw[i * 4 + j] > sw[i * 4 + k]) k = j; const b = si[i * 4 + k], nm = rig.names[b]; v.fromArray(pos, i * 3); if (v.z > .004 || !nm) continue;
    n.set(nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2]).normalize(); up.setFromMatrixColumn(rig.bind[b], 1); const u = n.dot(up);
    const finger = ['thumb', 'index', 'middle', 'ring', 'pinky'].findIndex(f => nm.startsWith(f)), palm = finger < 0 || (finger > 0 && nm.endsWith('metacarpal')) || nm === 'thumb-metacarpal', key = nm === 'thumb-metacarpal' ? 'web' : palm ? 'palm' : nm.replace('-tip', '-phalanx-distal');
    if (!by.has(key)) by.set(key, []); const inf = [0, 1, 2, 3].filter(j => sw[i * 4 + j] > 20 && si[i * 4 + j] < rig.count), tw = inf.reduce((a, j) => a + sw[i * 4 + j], 0); by.get(key).push({ b, k: inf.map(j => [si[i * 4 + j], sw[i * 4 + j] / tw, v.clone().applyMatrix4(rig.inv[si[i * 4 + j]])]), u, w: v.clone(), f: palm ? (nm === 'thumb-metacarpal' ? -2 : -1) : finger });
  }
  for (const [k, L] of by) { // spread them out evenly
    const want = { palm: 100, web: 45 }[k] ?? 30, pick = [L[0]]; const d = L.map(q => q.w.distanceTo(L[0].w)); while (pick.length < Math.min(want, L.length)) { let m = 0; for (let i = 1; i < L.length; i++) if (d[i] > d[m]) m = i; pick.push(L[m]); for (let i = 0; i < L.length; i++) d[i] = Math.min(d[i], L[i].w.distanceTo(L[m].w)); }
    pick.forEach(q => PTS.push({ ...q, key: k, pad: q.u < -.45, side: Math.abs(q.u) <= .45 }));
  }
}
const palmPts = PTS.filter(q => q.f < 0), segPts = {}; for (const q of PTS) if (q.f >= 0) (segPts[q.key] ??= []).push(q);
const segs = rig.chain.map((c, f) => c.map(i => rig.names[i]).filter(n => /phalanx/.test(n) || (f === 0 && n === 'thumb-metacarpal')));

// ---- distance to the model, stored in a grid
class Field {
  constructor(geo, box, step, mirror) {
   
    this.min = box.min; this.h = step; this.mirror = mirror; const n = this.n = [0, 1, 2].map(i => Math.ceil((box.max.getComponent(i) - box.min.getComponent(i)) / step) + 1), D = this.d = new Float32Array(n[0] * n[1] * n[2]), bvh = new MeshBVH(geo), p = V(), t = {}, FAR = .03;
    this.bvh = bvh; const pos = geo.attributes.position, a = V(), b = V(), c = V(), fn = V(), dir = V(.31, .83, .464).normalize(), ray = new THREE.Ray(p, dir);
    let i = 0; for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++) {
      p.set(this.min.x + x * step, this.min.y + y * step, this.min.z + z * step); const r = bvh.closestPointToPoint(p, t, 0, FAR); const d = r ? t.distance : FAR; let w = 0;
      if (d < FAR) { const hs = bvh.raycast(ray, THREE.DoubleSide); for (const h of hs) { const k = h.faceIndex * 3, ix = geo.index; a.fromBufferAttribute(pos, ix ? ix.getX(k) : k); b.fromBufferAttribute(pos, ix ? ix.getX(k + 1) : k + 1); c.fromBufferAttribute(pos, ix ? ix.getX(k + 2) : k + 2); fn.copy(b).sub(a).cross(c.sub(a)); w += fn.dot(dir) > 0 ? 1 : -1; } } else if (i && D[i - 1] < 0 && x) w = 1;
      D[i] = w > 0 ? -d : d;
    }
  }
  /** does the straight line p to q cross a surface? */
  crosses(p, q) { const r = this.ray ??= new THREE.Ray(); r.origin.copy(p); r.direction.copy(q); if (this.mirror) { r.origin.x *= -1; r.direction.x *= -1; } r.direction.sub(r.origin); const L = r.direction.length(); r.direction.divideScalar(L); const h = this.bvh.raycastFirst(r, THREE.DoubleSide); return h && h.distance < L ? 1 - h.distance / L * .3 : 0; }
  at(x, y, z) {
    if (this.mirror) x = -x; const n = this.n, h = this.h; x = (x - this.min.x) / h; y = (y - this.min.y) / h; z = (z - this.min.z) / h; if (x < 0 || y < 0 || z < 0 || x >= n[0] - 1 || y >= n[1] - 1 || z >= n[2] - 1) return .03;
    const i = x | 0, j = y | 0, k = z | 0; x -= i; y -= j; z -= k; const D = this.d, a = i + n[0] * (j + n[1] * k), s = n[0], t = n[0] * n[1];
    const l = (p, q, u) => p + (q - p) * u; return l(l(l(D[a], D[a + 1], x), l(D[a + s], D[a + s + 1], x), y), l(l(D[a + t], D[a + t + 1], x), l(D[a + s + t], D[a + s + t + 1], x), y), z);
  }
}
const tv = V(), sv = V(), M = new THREE.Matrix4();
function sample(F, root_, pts) { for (const q of pts) { tv.set(0, 0, 0); for (const [b, w, p] of q.k) tv.addScaledVector(sv.copy(p).applyMatrix4(J[b]), w); tv.applyMatrix4(root_); q.d = F.at(tv.x, tv.y, tv.z); } }
const low = pts => { let m = 1; for (const q of pts) if (q.d < m) m = q.d; return m; };
const SINK = .0014; // skin gives a little

/** close one finger until every part of it touches */
function closeFinger(F, R, pose, f, spec) {
  const ch = rig.chain[f], S = segs[f].filter(n => n !== 'thumb-metacarpal'), b = f * 4, stop = S.map(() => false), step = .045; const idx = f === 0 ? [0, 2, 3] : [b, b + 1, b + 2], rate = f === 0 ? [.7, .8, 1] : [1, 1, .62];
  if (f === 0) { S.unshift('thumb-metacarpal'); stop.unshift(false); }
  const start = spec.start?.[f] ?? [-.25, 0, 0]; idx.forEach((k, i) => pose[k] = start[i] ?? 0); rig.solve(pose, J, ch);
  const test = () => S.map(n => { const L = segPts[n]; if (!L) return 1; sample(F, R, L); return low(L); });
  let d = test(); if (Math.min(...d) < -SINK * 2) { d.inside = true; return d; }
  for (let it = 0; it < 70; it++) {
    let moved = false; for (let i = 0; i < 3; i++) {
      if (stop[i]) continue; const k = idx[i], old = pose[k]; pose[k] = Math.min(LIMITS[k][1], old + step * rate[i]); if (pose[k] === old) { stop[i] = true; continue; }
      rig.solve(pose, J, ch); const nd = test(); let bad = -1; for (let s = i; s < S.length; s++) if (nd[s] < -SINK && nd[s] < d[s]) bad = s;
      if (bad >= 0) { pose[k] = old + step * rate[i] * .35; rig.solve(pose, J, ch); const n2 = test(); if (Math.min(...n2.slice(i)) < -SINK * 1.15) { pose[k] = old; rig.solve(pose, J, ch); } else d = n2; for (let q = 0; q <= Math.min(i, bad); q++) stop[q] = true; } else { d = nd; moved = true; }
    } if (!moved) break;
  } return d;
}
const e = new THREE.Euler(), Q = new THREE.Quaternion(), HC = V(.002, -.0175, -.062); // the middle of the palm
function rootOf(P, base) { e.set(P[3], P[4], P[5]); Q.copy(base.q).multiply(new THREE.Quaternion().setFromEuler(e)); const c = HC.clone().applyQuaternion(Q); return M2.compose(V(base.c.x + P[0], base.c.y + P[1], base.c.z + P[2]).sub(c), Q, V(1, 1, 1)); } const M2 = new THREE.Matrix4();
const tipV = V(), padV = V(), bA = V(), bB = V();
function pad(f, R, out) { const n = rig.chain[f].at(-1); return out.set(0, -.0075, .006).applyMatrix4(J[n]).applyMatrix4(R); }

function boneHits(F, R, f) { const ch = rig.chain[f]; let k = 0; bA.setFromMatrixPosition(J[ch[0]]).applyMatrix4(R); for (let i = 1; i < ch.length; i++) { bB.setFromMatrixPosition(J[ch[i]]).applyMatrix4(R); k += F.crosses(bA, bB); bA.copy(bB); } return k; }

const back = V(0, 0, 1), padN = V(); /** how badly the pad of a finger faces away from where it should push, 0..2 */
function facing(f, R, dir) { const n = rig.chain[f].at(-1); M.multiplyMatrices(R, J[n]); return 1 + padN.setFromMatrixColumn(M, 1).normalize().dot(dir); }

function evaluate(F, P, base, spec, pose) {
  const R = rootOf(P, base).clone(); for (let i = 0; i < 20; i++) pose[i] = 0; pose[1] = P[6]; pose[7] = P[7]; pose[11] = P[8]; pose[15] = P[9]; pose[19] = P[10]; rig.solve(pose, J); let c = 0;
  sample(F, R, palmPts); let pen = 0, worst = 0, gap = 0, gn = 0; for (const q of palmPts) { if (q.d < -.0012) { pen += (-.0012 - q.d) ** 2; worst = Math.max(worst, -q.d); } if (q.f === -1 && q.u < -.5) { gap += Math.min(.012, Math.max(0, q.d)); gn++; } } c += pen * 4e5 + Math.max(0, worst * 1000 - 2.4) ** 2 * 1.2 + gap / gn * 1000 * (spec.palmW ?? 1) * .55;
  const wrap = spec.wrap ?? [1, 1, 1, 1, 1]; for (let f = 0; f < 5; f++) {
    if (f === 1 && spec.trigger) continue; const d = closeFinger(F, R, pose, f, spec), n = d.length; let k = 0; if (d.inside) c += 30; const from = f === 0 ? 1 : 0; for (let i = from; i < n; i++) { k += Math.min(.014, Math.max(0, d[i])) * [.5, .8, 1.3][i - (n - 3)] ?? 1; if (d[i] < -SINK * 1.6) c += ((-d[i] - SINK) * 1000) ** 2 * 1.6; } c += k * 1000 * .42 * wrap[f];
  }
  for (let f = 0; f < 5; f++) if (f !== 1 || !spec.trigger) c += 28 * boneHits(F, R, f);   // a bone through a wall is never a good hand
  if (spec.trigger) { // the trigger finger: as near to the trigger's face as it can be, from the side
    const t = spec.trigger, b = 4; let best = 1e9, bp = null; for (let a = -.25; a <= 1.0; a += .125) for (let g = .3; g <= 1.8; g += .15) { pose[b] = a; pose[b + 1] = g; pose[b + 2] = g * .5; rig.solve(pose, J, rig.chain[1]); pad(1, R, tipV); const v = tipV.distanceTo(t) + Math.max(0, facing(1, R, back) - .25) * .016; if (v < best) { best = v; bp = [a, g, g * .5]; } } pose[b] = bp[0]; pose[b + 1] = bp[1]; pose[b + 2] = bp[2]; rig.solve(pose, J, rig.chain[1]); c += Math.max(0, best * 1000 - 3) * .7; for (const n of segs[1]) { sample(F, R, segPts[n]); c += Math.max(0, -low(segPts[n]) * 1000 - 2.2) ** 2 * 1.4; } c += 28 * boneHits(F, R, 1);
  }
  for (let f = 2; f < 5; f++) { if (f === 2 && spec.trigger) continue; const a = rig.chain[f - 1], b = rig.chain[f]; for (const k of [2, 3, 4]) { const d = tipV.setFromMatrixPosition(J[a[k]]).distanceTo(padV.setFromMatrixPosition(J[b[k]])); if (d < .0165) c += ((.0165 - d) * 1000) ** 2 * .12; } }
  for (let f = spec.trigger ? 3 : 2; f < 5; f++) { const a = f * 4 - 4, b = f * 4, k = Math.abs(pose[a] - pose[b]) + .7 * Math.abs(pose[a + 1] - pose[b + 1]); c += Math.max(0, k - .22) ** 2 * 26 * (spec.loose ? .3 : 1); }
  if (spec.edge) { const [lo] = spec.edge; for (const f of [3, 4]) for (const n of [2, 3, 4]) { tipV.setFromMatrixPosition(J[rig.chain[f][n]]).applyMatrix4(R); const d = lo + .009 - tipV.y; if (d > 0) c += (d * 1000) ** 2 * .12; } }
  if (spec.touch) for (const [f, p, w, d] of spec.touch) { c += pad(f, R, tipV).distanceTo(p) * 1000 * .16 * (w ?? 1); if (d) c += Math.max(0, facing(f, R, d) - .3) * 5 * (w ?? 1); }
  const s = spec.stay ?? 1; for (let i = 0; i < 3; i++) c += (P[i] * 1000 / 9) ** 2 * .5 * s; for (let i = 3; i < 6; i++) c += (P[i] / .22) ** 2 * .5 * s; for (let i = 7; i < 11; i++) c += (P[i] / .13) ** 2 * .25; return c;
}

function fit(F, base, spec, tries, seed) {
  let s = seed; const R = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296, G = () => (R() + R() + R() - 1.5) * 1.15, pose = new Float64Array(20), S = [.009, .009, .009, .15, .15, .15, .25, .07, .05, .05, .07];
  let best = null; const starts = 4; for (let k = 0; k < starts; k++) { let P = S.map((v, i) => k ? G() * v * 1.3 : 0), c = evaluate(F, P, base, spec, pose), B = [c, P, [...pose]]; const N = tries / starts; for (let i = 0; i < N; i++) { const t = 1 - i / N, q = B[1].map((v, j) => R() < .5 ? v + G() * S[j] * (.12 + t) : v), w = evaluate(F, q, base, spec, pose); if (w < B[0]) B = [w, q, [...pose]]; } if (!best || B[0] < best[0]) best = B; }
  // finish it off with tiny changes
  for (let i = 0; i < tries / 3; i++) { const q = best[1].map((v, j) => R() < .4 ? v + G() * S[j] * .12 : v), w = evaluate(F, q, base, spec, pose); if (w < best[0]) best = [w, q, [...pose]]; } return best;
}
/** a guess is written in the weapon's own terms: at (f, h, x) in mm, the way the fingers point and the way the palm faces */
function guess(g) { const w = ([f, h, x = 0]) => V(x / 1000, h / 1000, -f / 1000), fd = w(g.fingers).normalize(), pn = w(g.palm).normalize(), z = fd.clone().negate(), y = pn.clone().negate().addScaledVector(z, pn.dot(z)).normalize(), x = y.clone().cross(z); return { c: w(g.at), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; }

/** the skin of a posed hand as triangles in weapon space, for the hand that wraps over another hand */
function handSoup(rt, pose, m) { const K = rig.solve(pose, rig.matrices()).map((k, i) => k.clone().multiply(rig.inv[i])), out = [], v = V(), a = V(), { position: p, skinIndex: si, skinWeight: sw, index } = attr, n = index.length; K.push(new THREE.Matrix4()); for (let i = 0; i < n; i++) { const k = index[m && i % 3 ? (i % 3 === 1 ? i + 1 : i - 1) : i]; a.set(0, 0, 0); for (let j = 0; j < 4; j++) if (sw[k * 4 + j]) a.addScaledVector(v.fromArray(p, k * 3).applyMatrix4(K[si[k * 4 + j]]), sw[k * 4 + j] / 255); a.applyMatrix4(rt); out.push(m ? -a.x : a.x, a.y, a.z); } return out; }

async function work([model, name, side]) {
  const left = side === 'L', g0 = GRIPS[model][name], g = left && g0.left ? { ...g0, ...g0.left } : g0, t0 = Date.now(), spec = { ...g }, m = left; let geo = soup(await loadModel(g.model ?? model), { skip: g.skip, only: g.only }); if (g.only?.includes('mag')) geo = outside(geo);
  if (g.over) { const o = JSON.parse(fs.readFileSync(root + '/assets/grips.json'))[model][g.over][left ? 'R' : 'L'], q = [...o.f]; if (o.trig) for (let i = 0; i < 4; i++) q[4 + i] = o.trig.on[i]; const h = handSoup(new THREE.Matrix4().compose(V(...o.p), new THREE.Quaternion(...o.q), V(1, 1, 1)), q, !left), a = geo.attributes.position.array, n = new Float32Array(a.length + h.length); n.set(a); n.set(h, a.length); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(n, 3)); }
  const c = V((g.at[2] ?? 0) / 1000 * (m ? -1 : 1), g.at[1] / 1000, -g.at[0] / 1000), r = (g.reach ?? 105) / 1000, box = new THREE.Box3(c.clone().subScalar(r), c.clone().addScalar(r)); geo.computeBoundingBox(); const bb = geo.boundingBox.clone().expandByScalar(.012); box.intersect(bb);
  const F = new Field(geo, box, .0022, m), base = guess(g), w3 = a => V((a[2] ?? 0) / 1000, a[1] / 1000, -a[0] / 1000); if (g.trigger) spec.trigger = w3(g.trigger); if (g.bottom) spec.edge = [g.bottom / 1000]; if (g.touch) spec.touch = g.touch.map(([f, p, w, d]) => [f, w3(p), w, d && w3(d).normalize()]);
  const [cost, P, pose] = [77, 4021, 991].slice(0, +(process.env.SEEDS ?? 3)).map(k => fit(F, base, spec, +(process.env.TRIES ?? 900), k)).sort((a, b) => a[0] - b[0])[0], R = rootOf(P, base).clone(), p = V(), q = new THREE.Quaternion(); R.decompose(p, q, V());
  const out = { p: p.toArray().map(v => +v.toFixed(5)), q: q.toArray().map(v => +v.toFixed(5)), f: pose.map(v => +v.toFixed(3)) };
  if (g.trigger) { // three looks for the trigger finger: along the frame, on the trigger, pulled
    const b = 4, base4 = pose.slice(4, 8), solve = (target, avoid, across) => { let best = [1e9]; for (let a = -.3; a <= 1.15; a += .07) for (let k = 0; k <= 1.8; k += .08) for (const s of [-.24, -.12, 0, .12, .24]) for (const dr of [.35, .6]) { pose[b] = a; pose[b + 1] = k; pose[b + 2] = k * dr; pose[b + 3] = s; rig.solve(pose, J, rig.chain[1]); const v = pad(1, R, tipV).distanceTo(target) * 1000 + (across ? Math.max(0, facing(1, R, back) - .25) * 16 : 0); if (v > best[0]) continue; let c = v; for (const n of segs[1]) { sample(F, R, segPts[n]); const l = low(segPts[n]); if (l < -.0012) c += (-l - .0012) * 1000 * avoid; } if (c < best[0]) c += 30 * boneHits(F, R, 1); if (c < best[0]) best = [c, [a, k, k * dr, s]]; } return best; };
    rig.solve(pose, J); const on = solve(spec.trigger, 3, 1), pull = solve(spec.trigger.clone().add(V(0, 0, .006)), 1.2, 1), rest = solve(w3(g.rest), 6); out.trig = { rest: rest[1], on: on[1], pull: pull[1] }; for (const k in out.trig) out.trig[k] = out.trig[k].map(v => +v.toFixed(3)); out.err = [rest[0], on[0], pull[0]].map(v => +v.toFixed(1)); for (let i = 0; i < 4; i++) out.f[4 + i] = out.trig.on[i];
  }
  return { id: [model, name, side], out, cost: +cost.toFixed(2), s: ((Date.now() - t0) / 1000).toFixed(0) };
}
if (!isMainThread) parentPort.on('message', async j => parentPort.postMessage(await work(j)));
else {
  const file = root + '/assets/grips.json', want = process.argv.slice(2), has = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, jobs = [], late = [];
  for (const m in GRIPS) for (const n in GRIPS[m]) { if (want.length && !want.includes(m) && !want.includes(m + '.' + n)) continue; for (const s of ['R', 'L']) (GRIPS[m][n].over ? late : jobs).push([m, n, s]); }
  const save = () => fs.writeFileSync(file, JSON.stringify(has));
  const run = async L => { if (!L.length) return; const q = [...L]; await Promise.all(Array.from({ length: Math.min(L.length, Math.max(1, os.cpus().length - 1)) }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url)); const next = () => q.length ? w.postMessage(q.shift()) : (w.terminate(), ok()); w.on('message', r => { const [m, n, s] = r.id; ((has[m] ??= {})[n] ??= {})[s] = r.out; console.log(r.id.join('.').padEnd(24), 'cost', String(r.cost).padStart(6), r.out.err ? 'finger ' + r.out.err : '', r.s + 's'); next(); }); w.on('error', no); next(); }))); save(); };
  await run(jobs); await run(late);
}
