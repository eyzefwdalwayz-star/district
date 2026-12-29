// A weapon hanging up is drawn as one light mesh instead of a dozen detailed ones. It turns back into the real thing as soon as it is touched.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier as MS } from '../../vendor/meshopt/meshopt_simplifier.js';
import { weaponMaterial } from './material.js';
const seen = new Map(), M = new THREE.Matrix4();
export const stillReady = MS.ready;
export function freeze(w, keep = .3) {
  if (w.still) return; w.root.updateMatrixWorld(true); const inv = w.root.matrixWorld.clone().invert(), list = []; let key = w.id; w.root.visible = true; w.root.traverseVisible(o => { if (o.isMesh && o.material === weaponMaterial()) { list.push(o); M.multiplyMatrices(inv, o.matrixWorld); key += o.geometry.id + ':' + M.elements.slice(12, 15).map(v => (v * 500 | 0)).join() + (M.elements[0] * 20 | 0) + (M.elements[6] * 20 | 0); } });
  let g = seen.get(key); if (!g) { g = mergeGeometries(list.map(o => { const c = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aDat']) c.setAttribute(k, o.geometry.attributes[k].clone()); c.setIndex(o.geometry.index.clone()); return c.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); })); const idx = new Uint32Array(g.index.array), pos = g.attributes.position.array, [low] = MS.simplify(idx, pos instanceof Float32Array ? pos : Float32Array.from(pos), 3, Math.floor(idx.length * keep / 3) * 3, .004, []); g.setIndex(new THREE.BufferAttribute(low, 1)); if (seen.size > 24) { const [k, old] = seen.entries().next().value; old.dispose(); seen.delete(k); } seen.set(key, g); }
  const m = new THREE.Mesh(g, weaponMaterial()); for (const o of list) o.visible = false; w.root.add(m); w.still = { m, list };
}
export function thaw(w) { if (!w.still) return; for (const o of w.still.list) o.visible = true; w.still.m.removeFromParent(); w.still = null; }
