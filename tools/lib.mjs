// shared by the offline tools: loading models and hands without a browser
import fs from 'fs'; import path from 'path'; import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { HandRig } from '../src/xr/hand-rig.js';
export const root = path.resolve(new URL('..', import.meta.url).pathname);
globalThis.self ??= globalThis;
export async function loadModel(n) { if (n === 'good-parcel') { const { parcel, SIZES } = await import('../src/shop/parcel.js'), m = new THREE.Mesh(parcel(SIZES.M)), g = new THREE.Group(); m.name = n; g.add(m); g.updateMatrixWorld(true); return g; } if (n.startsWith('good-')) { const { shape } = await import('../src/shop/shapes.js'), m = new THREE.Mesh(shape(n.slice(5), true)), g = new THREE.Group(); m.name = n; g.add(m); if (n === 'good-goblet') { /* fingers stay out of the bowl: filled for them */ const f = new THREE.Mesh(new THREE.CylinderGeometry(.0438, .0415, .08, 40)); f.position.y = .0565; f.updateMatrix(); m.geometry = f.geometry.clone().applyMatrix4(f.matrix); } g.updateMatrixWorld(true); return g; } const b = fs.readFileSync(`${root}/assets/models/${n}.glb`); const g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); g.scene.updateMatrixWorld(true); return g.scene; }
export function loadHand() {
  const j = JSON.parse(fs.readFileSync(root + '/assets/models/hand.json')), b = fs.readFileSync(root + '/assets/models/hand.bin'), T = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array }, a = {};
  for (const [k, m] of Object.entries(j.buffers)) a[k] = new T[m.t](b.buffer.slice(b.byteOffset + m.o, b.byteOffset + m.o + m.n * T[m.t].BYTES_PER_ELEMENT)); return { rig: new HandRig(j.joints), attr: a, parts: j.parts };
}
/** all triangles of a model as one geometry; skip/only pick parts by name */
export function soup(scene, { skip = [], only = null } = {}) {
  const P = []; const v = new THREE.Vector3(); scene.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !n.name) n = n.parent; const nm = o.name || n?.name || ''; if (only ? !only.includes(nm) : skip.includes(nm)) return; const p = o.geometry.attributes.position, x = o.geometry.index; for (let i = 0, n = x ? x.count : p.count; i < n; i++) { v.fromBufferAttribute(p, x ? x.getX(i) : i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); return g;
}
/** A hollow thing (a magazine) as a hand feels it: a solid block with the same outline, built from slices 2 mm apart. */
export function outside(geo) {
  const p = geo.attributes.position, rows = []; geo.computeBoundingBox(); const { min, max } = geo.boundingBox, n = Math.ceil((max.y - min.y) / .002);
  for (let i = 0; i <= n; i++) {
    const y = min.y + 2e-5 + (max.y - min.y - 4e-5) * i / n; let z0 = 1, z1 = -1, w = 0;
    for (let t = 0; t < p.count; t += 3) for (let e = 0; e < 3; e++) { const a = t + e, b = t + (e + 1) % 3, ya = p.getY(a), yb = p.getY(b); if ((ya - y) * (yb - y) > 0 || ya === yb) continue; const u = (y - ya) / (yb - ya), z = p.getZ(a) + (p.getZ(b) - p.getZ(a)) * u; z0 = Math.min(z0, z); z1 = Math.max(z1, z); w = Math.max(w, Math.abs(p.getX(a) + (p.getX(b) - p.getX(a)) * u)); }
    if (z1 > z0) rows.push([[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]]);
  }
  const P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 1; i < rows.length; i++) for (let k = 0; k < 4; k++) quad(rows[i - 1][k], rows[i][k], rows[i][(k + 1) % 4], rows[i - 1][(k + 1) % 4]);
  quad(rows[0][0], rows[0][1], rows[0][2], rows[0][3]); const t = rows.at(-1); quad(t[3], t[2], t[1], t[0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); return g;
}
