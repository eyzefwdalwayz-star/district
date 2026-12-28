// Turning baked grips into places. A hand's controller frame C is where the fist is and where it points; the visible hand hangs off it the same way
// it holds a pistol, so picking one up doesn't make the hand jump.
import * as THREE from 'three';
import { HandModel } from './hand-model.js';
const ONE = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), q = new THREE.Quaternion(); export const PALM = new THREE.Vector3(.002, -.0175, -.062);
export const FREE = { left: new THREE.Matrix4(), right: new THREE.Matrix4() }, UNFREE = { left: new THREE.Matrix4(), right: new THREE.Matrix4() };       // hand root seen from C
export const K = side => side === 'left' ? 'L' : 'R';
/** the hand's root in the held thing's own space */
export function gripMatrix(grip, side, out = new THREE.Matrix4()) { HandModel.gripToTransform(grip[K(side)], side === 'left', p, q); return out.compose(p, q, ONE); }
export function setFree(grips, gripAt) { const m = new THREE.Matrix4().makeTranslation(-gripAt.x, -gripAt.y, -gripAt.z); for (const s of ['left', 'right']) { FREE[s].multiplyMatrices(m, gripMatrix(grips.pistol.main, s)); UNFREE[s].copy(FREE[s]).invert(); } }
/** the controller frame seen from the held thing, for a hand in this grip */
export const frameIn = (grip, side) => gripMatrix(grip, side).multiply(UNFREE[side]);
export function palmPoint(m, side, out) { return out.set(side === 'left' ? -PALM.x : PALM.x, PALM.y, PALM.z).applyMatrix4(m); }
