// A gloved hand you can see: one skinned mesh, posed by 20 angles (see hand-rig.js).
import * as THREE from 'three';
import { HandRig, POSES, lerpPose } from './hand-rig.js';

export async function loadHandData(base) {
  const [j, b] = await Promise.all([fetch(base + 'models/hand.json').then(r => r.json()), fetch(base + 'models/hand.bin').then(r => r.arrayBuffer())]);
  const T = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array }, g = new THREE.BufferGeometry();
  const get = k => { const m = j.buffers[k]; return new T[m.t](b, m.o, m.n); };
  g.setAttribute('position', new THREE.BufferAttribute(get('position'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(get('normal'), 4, true));
  g.setAttribute('tint', new THREE.BufferAttribute(get('tint'), 4, true)); g.setAttribute('kind', new THREE.BufferAttribute(get('kind'), 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(get('skinIndex'), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get('skinWeight'), 4, true));
  g.setIndex(new THREE.BufferAttribute(get('index'), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, .2), .5);
  return { rig: new HandRig(j.joints), arm: j.arm, geometry: g, material: gloveMaterial() };
}

function gloveMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'glove';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint;attribute vec4 kind;varying vec4 vTint;varying vec3 vBp;varying float vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=vec4(tint.rgb*tint.rgb,tint.a);vBp=position;vKind=kind.x*0.01;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTint;varying vec3 vBp;varying float vKind;
float h3(vec3 p){p=fract(p*0.3183+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `float px=length(fwidth(vBp));float fade=smoothstep(0.0011,0.0003,px);
/* knitted back, grained leather palm, woven sleeve */vec3 bp=vBp*(vKind>1.5?900.0:vKind>0.5?520.0:1150.0);float weave=vKind>1.5?sin(bp.x+bp.y)*sin(bp.z):vKind>0.5?vn(bp)*2.0-1.0:sin(bp.x*1.2+bp.y)*sin(bp.z*1.1+sin(bp.x)*0.6);
float big=vn(vBp*70.0);diffuseColor.rgb=vTint.rgb*(1.0+weave*0.22*fade)*(0.84+0.34*big);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vTint.a+(big-0.5)*0.12,0.05,1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 dh=vec2(dFdx(weave),dFdy(weave))*0.00016*fade;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(max(abs(dt),1e-12)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`);
  };
  return m;
}

export class HandModel {
  constructor(data, side) {
    this.rig = data.rig; this.side = side; this.left = side === 'left'; this.pose = Float32Array.from(POSES.relaxed); this.goal = Float32Array.from(this.pose); this.speed = 16;
    this.root = new THREE.Group(); this.root.name = 'hand-' + side; this.flip = new THREE.Group(); if (this.left) this.flip.scale.x = -1; this.root.add(this.flip);
    this.len = data.arm; const n = data.rig.count, inv = [...data.rig.inv, new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, 0, -this.len[0])], sk = this.skeleton = new THREE.Skeleton(inv.map(() => new THREE.Bone()), inv); sk.computeBoneTexture(); const tex = sk.boneTexture;
    sk.update = () => { if (this.dirty) { tex.needsUpdate = true; this.dirty = false; } };      // we write the matrices ourselves
    const m = this.mesh = new THREE.SkinnedMesh(data.geometry, data.material); m.bindMode = THREE.DetachedBindMode; m.skeleton = sk; m.bindMatrix.identity(); m.bindMatrixInverse.identity(); m.frustumCulled = false; this.flip.add(m);
    this.joints = this.rig.matrices(); this.tmp = new THREE.Matrix4(); this.inv = inv; this.fore = new THREE.Matrix4(); this.upper = new THREE.Matrix4().makeTranslation(0, 0, this.len[0]); this.setPose(this.pose);
  }
  /** jump to a pose */
  setPose(p) { this.pose.set(p); this.goal.set(p); this.write(); }
  /** ease toward a pose; speed is how fast (per second) */
  toPose(p, speed = 16) { this.goal.set(p); this.speed = speed; }
  update(dt) { const k = 1 - Math.exp(-this.speed * dt); let d = 0; for (let i = 0; i < 20; i++) d = Math.max(d, Math.abs(this.goal[i] - this.pose[i])); if (d < 1e-4) return; lerpPose(this.pose, this.goal, k, this.pose); this.write(); }
  write() { this.rig.solve(this.pose, this.joints); const a = this.skeleton.boneMatrices; for (let i = 0; i < this.joints.length; i++) this.tmp.multiplyMatrices(this.joints[i], this.rig.inv[i]).toArray(a, i * 16); this.writeArm(); }
  writeArm() { const a = this.skeleton.boneMatrices, n = this.rig.count; this.fore.toArray(a, n * 16); this.tmp.multiplyMatrices(this.upper, this.inv[n + 1]).toArray(a, n * 16 + 16); this.dirty = true; }
  /** put the wrist where a baked grip says, relative to the parent. Baked left grips are stored mirrored. */
  place(g) { HandModel.gripToTransform(g, this.left, this.root.position, this.root.quaternion); }
  static gripToTransform(g, left, p, q) { p.fromArray(g.p); q.fromArray(g.q); if (left) { p.x = -p.x; q.y = -q.y; q.z = -q.z; } }
  /** bend the arm so it ends at the shoulder (world space). pole = the way the elbow likes to point */
  reach(shoulder, pole) {
    const { S, P, E, U, F, m } = tmp; this.flip.updateWorldMatrix(true, false); m.copy(this.flip.matrixWorld).invert(); S.copy(shoulder).applyMatrix4(m); P.copy(pole).transformDirection(m).multiplyScalar(.45); P.z += 1; /* the elbow swings to where the wrist bends least */ let [a, b] = this.len; const d = Math.max(.12, S.length());
    U.copy(S).normalize(); if (d > (a + b) * .995) { const k = d / ((a + b) * .995); a *= k; b *= k; }              // a long reach stretches the sleeve a little rather than letting go
    const c = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))), s = Math.sqrt(1 - c * c); P.addScaledVector(U, -P.dot(U)); if (P.lengthSq() < 1e-6) P.set(0, -1, 0).addScaledVector(U, U.y); P.normalize();
    E.copy(U).multiplyScalar(a * c).addScaledVector(P, a * s); basis(this.fore, F.set(0, 0, 0), E, a / this.len[0]); basis(this.upper, E, F.copy(S), b / this.len[1]); this.writeArm();
  }
  /** a joint's place in the world */
  jointWorld(name, out) { return out.setFromMatrixPosition(this.joints[this.rig.index(name)]).applyMatrix4(this.flip.matrixWorld); }
}

const tmp = { S: new THREE.Vector3(), P: new THREE.Vector3(), E: new THREE.Vector3(), U: new THREE.Vector3(), F: new THREE.Vector3(), m: new THREE.Matrix4() }, bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
/** a bone from a to b along its own +z, keeping the hand's up side up so the sleeve doesn't twist */
function basis(out, a, b, stretch) { bz.copy(b).sub(a).normalize(); by.set(0, 1, 0).addScaledVector(bz, -bz.y); if (by.lengthSq() < .01) by.set(0, 0, bz.y > 0 ? -1 : 1).addScaledVector(bz, bz.y > 0 ? bz.z : -bz.z); by.normalize(); bx.crossVectors(by, bz); out.makeBasis(bx, by, bz.multiplyScalar(stretch)).setPosition(a); }
