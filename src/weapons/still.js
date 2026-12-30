// A weapon hanging up is drawn as one light mesh instead of a dozen detailed ones. It turns back into the real thing as soon as it is touched.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier as MS } from '../../vendor/meshopt/meshopt_simplifier.js';
import { weaponMaterial } from './material.js';
const seen = new Map(), M = new THREE.Matrix4(), M4 = new THREE.Vector3();
export const stillReady = MS.ready;
export function freeze(w, keep = .3) {
  if (w.still) return; sharp(w); w.root.updateMatrixWorld(true); const inv = w.root.matrixWorld.clone().invert(), list = []; let key = w.id; w.root.visible = true; w.root.traverseVisible(o => { if (o.isMesh && o.material === weaponMaterial()) { list.push(o); M.multiplyMatrices(inv, o.matrixWorld); key += o.geometry.id + ':' + M.elements.slice(12, 15).map(v => (v * 500 | 0)).join() + (M.elements[0] * 20 | 0) + (M.elements[6] * 20 | 0); } });
  let g = seen.get(key); if (!g) { g = mergeGeometries(list.map(o => { const c = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aDat']) c.setAttribute(k, o.geometry.attributes[k].clone()); c.setIndex(o.geometry.index.clone()); return c.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); })); const idx = new Uint32Array(g.index.array), pos = g.attributes.position.array, [low] = MS.simplify(idx, pos instanceof Float32Array ? pos : Float32Array.from(pos), 3, Math.floor(idx.length * keep / 3) * 3, .004, []); g.setIndex(new THREE.BufferAttribute(low, 1)); if (seen.size > 24) { const [k, old] = seen.entries().next().value; old.dispose(); seen.delete(k); } seen.set(key, g); }
  const m = new THREE.Mesh(g, weaponMaterial()); for (const o of list) o.visible = false; w.root.add(m); w.still = { m, list };
}
export function thaw(w) { sharp(w); if (!w.still) return; for (const o of w.still.list) o.visible = true; w.still.m.removeFromParent(); w.still = null; }
const light = new WeakMap(), rough = g => { let l = light.get(g); if (!l) { const idx = new Uint32Array(g.index.array), pos = g.attributes.position, p = pos.array instanceof Float32Array && !pos.isInterleavedBufferAttribute ? pos.array : Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent(i / 3 | 0, i % 3)), [low] = MS.simplify(idx, p, 3, Math.floor(idx.length * .26 / 3) * 3, .012, []); l = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(new THREE.BufferAttribute(low, 1)); l.boundingSphere = g.boundingSphere; light.set(g, l); } return l; };
/** made while the game loads, so nothing stops to do it later */
export function prepare(items) { for (const i of items) i.root?.traverse(o => { if (o.isMesh && o.geometry.index && o.geometry.attributes.position) rough(o.geometry); }); }
let turn = 0; const list = [];
/** things on the wall and the tables, a few steps away: the same shape with fewer corners. A handful of them is looked at each frame */
export function dim(items, head) {
  if (turn >= list.length) { list.length = 0; for (const i of items) list.push(i); turn = 0; } const L = list; for (let k = 0; k < 4 && turn < L.length; k++) { const i = L[turn++]; if (!items.has(i)) continue; const away = i.parked && !i.held && !i.car ? head.distanceTo(M4.setFromMatrixPosition(i.root.matrixWorld)) : 0, far = away > (i.dimmed ? 2.4 : 2.8); /* the small things on the table can't be made out from the street */ const tiny = away > (i.kind === 'weapon' || i.kind === 'melee' ? 24 : 7); if (tiny !== !!i.tiny) { i.tiny = tiny; i.root.visible = !tiny; } if (!far && !i.dimmed) continue; let made = 0; i.dimmed = far; i.root.traverse(o => { if (!o.isMesh || !o.geometry.index) return; if (far && !o.userData.full) { if (!light.has(o.geometry) && made++ > 1) { i.dimmed = false; return; } o.userData.full = o.geometry; o.geometry = rough(o.geometry); } else if (!far && o.userData.full) { o.geometry = o.userData.full; o.userData.full = null; } }); }
}
/** at once, for whatever a hand has just taken */
export const sharp = i => { if (i.tiny) { i.tiny = false; i.root.visible = true; } if (i.dimmed) { i.dimmed = false; i.root.traverse(o => { if (o.userData.full) { o.geometry = o.userData.full; o.userData.full = null; } }); } };
