// Loads every model once and hands out copies that share the same geometry.
import { fresh } from './fresh.js';
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { prepWeaponMesh } from '../weapons/material.js';
export class Assets {
  constructor(base) { this.base = base; this.models = {}; this.grips = {}; }
  async load(names, step = () => {}) { const L = new GLTFLoader(); this.grips = await fetch(fresh(this.base + 'grips.json')).then(r => r.json()); await Promise.all(names.map(async n => { const g = (await L.loadAsync(fresh(this.base + `models/${n}.glb`))).scene; g.traverse(o => o.isMesh && prepWeaponMesh(o)); this.models[n] = g; step(); })); }
  /** { root, parts: {name: node}, at: {name: Vector3} } */
  make(n) { const root = this.models[n].clone(true), parts = {}, at = {}; root.name = n; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(); const drop = []; root.traverse(o => { if (o.name.startsWith('at_')) { at[o.name.slice(3)] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); drop.push(o); } else if (o !== root && o.name) { parts[o.name] = o; o.userData.p0 = o.position.clone(); o.userData.q0 = o.quaternion.clone(); } }); drop.forEach(o => o.removeFromParent()); return { root, parts, at }; }
}
