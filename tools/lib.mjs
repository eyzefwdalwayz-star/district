// shared by the offline tools: loading models and hands without a browser
import fs from 'fs'; import path from 'path'; import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { HandRig } from '../src/xr/hand-rig.js';
export const root = path.resolve(new URL('..', import.meta.url).pathname);
globalThis.self ??= globalThis;
export async function loadModel(n) { const b = fs.readFileSync(`${root}/assets/models/${n}.glb`); const g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); g.scene.updateMatrixWorld(true); return g.scene; }
export function loadHand() {
  const j = JSON.parse(fs.readFileSync(root + '/assets/models/hand.json')), b = fs.readFileSync(root + '/assets/models/hand.bin'), T = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array }, a = {};
  for (const [k, m] of Object.entries(j.buffers)) a[k] = new T[m.t](b.buffer.slice(b.byteOffset + m.o, b.byteOffset + m.o + m.n * T[m.t].BYTES_PER_ELEMENT)); return { rig: new HandRig(j.joints), attr: a, parts: j.parts };
}
/** all triangles of a model as one geometry; skip/only pick parts by name */
export function soup(scene, { skip = [], only = null } = {}) {
  const P = []; const v = new THREE.Vector3(); scene.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !n.name) n = n.parent; const nm = o.name || n?.name || ''; if (only ? !only.includes(nm) : skip.includes(nm)) return; const p = o.geometry.attributes.position, x = o.geometry.index; for (let i = 0; i < x.count; i++) { v.fromBufferAttribute(p, x.getX(i)).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); return g;
}
