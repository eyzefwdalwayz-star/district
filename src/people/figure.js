// A person you can see: one skinned mesh in three levels of detail, a skeleton kept as plain numbers, and an exact answer to "where did that bullet land".
import * as THREE from 'three';
import { file } from '../core/fresh.js';
import { closing } from './fist.js';
import { FAR, RAW, T } from './shapes.js';
import { MeshoptSimplifier } from '../../vendor/meshopt/meshopt_simplifier.js';

export const B = Object.fromEntries(['pelvis', 'spine', 'chest', 'head', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'footL', 'footR', 'face0', 'face1', 'face2', 'face3', 'lid', 'talk', 'yaL', 'ybL', 'yaR', 'ybR'].map((n, i) => [n, i]));
export const PARENT = [-1, 0, 1, 2, 2, 2, 4, 5, 6, 7, 0, 0, 10, 11, 12, 13], MAIN = 16, COUNT = 26;
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [a1, a2, a3, a4, a5, a6, d, h] = Array.from({ length: 8 }, v), [Q, Q2, Q3] = [q(), q(), q()], M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), ONE = v().set(1, 1, 1), DOWN = v().set(0, -1, 0), SC = v();
const DECODE = new THREE.Matrix4().makeTranslation(0, 1, 0).multiply(new THREE.Matrix4().makeScale(RAW, RAW, RAW)), TINY = 1e-4;
const NAMES = ['ray', 'tow', 'finn', 'otis', 'dre', 'cole', 'bao', 'june', 'rosa', 'nia', 'gwen', 'walt', 'sal', 'kit', 'lena', 'gus', 'dunn', 'vega', 'mira', 'coach', 'hank', 'leroy', 'odell', 'penn', 'ines', 'vale', 'abel', 'ezra', 'opal'];

/** what every copy of one person shares: points, bones, shirt */
const NOBODY = [];
let ready = null;
/** the light shapes made beforehand by tools/bake-far-people.mjs */
const farShapes = base => ready ??= file(`${base}people/far.bin`).then(b => { const n = new DataView(b).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), I: new Uint16Array(b, 4 + n) }; }).catch(() => { ready = null; return null; });
export class Look {
  static async all(base, step) { return Promise.all(NAMES.map(async n => { const l = await Look.load(base, n); step?.(); return l; })); }
  /** while playing: one after the other with a breath in between, so that a crew coming into view never makes one long frame */
  static later(base, name) { const l = (Look.line ?? Promise.resolve()).then(() => new Promise(r => setTimeout(r, 60))).then(() => Look.load(base, name)); Look.line = l.catch(() => {}); return l; }
  static async load(base, name) {
    const [buf, img] = await Promise.all([file(`${base}people/${name}.bin`), file(`${base}people/${name}.webp`).then(b => createImageBitmap(new Blob([b], { type: 'image/webp' })))]), n = new DataView(buf).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, L = new Look(); L.name = name; L.bulk = j.bulk; const get = k => { const m = j.a[k]; return new T[m.t](buf, at + m.o, m.n); };
    const att = { position: [4, 0], normal: [4, 1], tint: [4, 1], uv: [2, 1], skinIndex: [4, 0], skinWeight: [4, 1] }, G = {}; for (const k in att) G[k] = new THREE.BufferAttribute(get(k), att[k][0], !!att[k][1]);
    L.lods = [0, 1, 2].map(i => { const g = new THREE.BufferGeometry(); for (const k in G) g.setAttribute(k, G[k]); g.setIndex(new THREE.BufferAttribute(get('lod' + i), 1)); g.boundingSphere = new THREE.Sphere(v(), 9); return g; }); /* across the street a few thousand triangles do */ { const P = G.position.array, N = P.length / 4, F = await farShapes(base), I2 = L.lods[2].index.array, o = F?.head[name], made = o && o.n === N && o.i === I2.length && o.at.map(([at, n]) => F.I.slice(at, at + n)); let f = null; if (!made) { /* baked for another version of this person: work it out now */ await MeshoptSimplifier.ready; f = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = P[i * 4 + k] * RAW; }
      FAR.forEach(([most, off], i) => { const g = L.lods[2].clone(); for (const k in G) g.setAttribute(k, G[k]); g.boundingSphere = new THREE.Sphere(v(), 9); g.setIndex(new THREE.BufferAttribute(made ? made[i] : Uint16Array.from(MeshoptSimplifier.simplify(Uint32Array.from(I2), f, 3, most * 3, off, ['Prune'])[0]), 1)); L.lods.push(g); }); } L.pos = G.position.array; L.si = G.skinIndex.array; L.sw = G.skinWeight.array; L.tri = get('lod1'); L.kind = get('kind'); L.n = j.n;
    const t = L.map = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; L.rest = j.bones.map(b => v().fromArray(b)); L.yoke = j.yoke.map((y, i) => ({ s: y.s, k: v().fromArray(y.k), k2: v().fromArray(y.k2), sh: B.shL + i, a: B.yaL + i * 2, b: B.ybL + i * 2 })); L.fit(); closing(L, B.haL, B.haR).forEach((a, i) => { const A = new THREE.BufferAttribute(a, 4); for (const g of L.lods) g.setAttribute(i ? 'gripTo' : 'fistTo', A); }); L.shell(); return L;
  }
  /** the surface a hand can feel: points spread evenly over the outside of the body (about 3 cm apart), each with the way out. Made while loading, so that nothing stops when somebody comes within reach */
  shell() {
    if (this.touch) return this.touch; const nor = this.lods[0].attributes.normal.array, S = .03, cells = new Map(), out = []; for (let i = 0; i < this.n; i++) {
      const b = this.si[i * 4]; if (b >= MAIN && b < B.yaL || this.kind?.[i] === 2) continue; const x = this.pos[i * 4] * RAW, y = this.pos[i * 4 + 1] * RAW + 1, z = this.pos[i * 4 + 2] * RAW, nx = nor[i * 4] / 127, ny = nor[i * 4 + 1] / 127, nz = nor[i * 4 + 2] / 127, l = Math.hypot(nx, ny, nz); if (l < .5) continue; const main = b < MAIN ? b : b < B.yaR ? B.shL : B.shR, key = (((Math.floor(x / S) + 64) * 128 + Math.floor(y / S) + 16) * 128 + Math.floor(z / S) + 64) * 128 + main * 4 + (nx > 0 ? 2 : 0) + (nz > 0 ? 1 : 0), o = cells.get(key), h = x * nx + y * ny + z * nz; if (!o || h > o.h) cells.set(key, { i, h, main, x, y, z, nx: nx / l, ny: ny / l, nz: nz / l }); }
    // only the outermost layer: skin under a sleeve does not count
    const all = [...cells.values()], grid = new Map(), G = .06, at = (x, y, z) => ((Math.floor(x / G) + 64) * 128 + Math.floor(y / G) + 16) * 128 + Math.floor(z / G) + 64; for (const o of all) { const k = at(o.x, o.y, o.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(o); }
    for (const o of all) { let under = false; for (let a = -1; a < 2 && !under; a++) for (let b = -1; b < 2 && !under; b++) for (let c = -1; c < 2 && !under; c++) for (const w of grid.get(at(o.x + a * G, o.y + b * G, o.z + c * G)) ?? NOBODY) { if (w === o || w.main !== o.main || w.nx * o.nx + w.ny * o.ny + w.nz * o.nz < .6) continue; const dx = w.x - o.x, dy = w.y - o.y, dz = w.z - o.z, up = dx * o.nx + dy * o.ny + dz * o.nz, side = dx * dx + dy * dy + dz * dz - up * up; if (up > .005 && up < .05 && side < .00045) { under = true; break; } } if (!under) out.push(o); }
    out.sort((a, b) => a.main - b.main); const T = this.touch = { n: out.length, id: Uint32Array.from(out, o => o.i), nor: Float32Array.from(out.flatMap(o => [o.nx, o.ny, o.nz])), rest: Float32Array.from(out.flatMap(o => [o.x, o.y, o.z])), main: Uint8Array.from(out, o => o.main), from: [], to: [], mid: [], far: [] };
    for (let b = 0; b < MAIN; b++) { const a = out.findIndex(o => o.main === b); T.from[b] = a < 0 ? 0 : a; T.to[b] = a < 0 ? 0 : out.findLastIndex(o => o.main === b) + 1; const c = v(); for (let k = T.from[b]; k < T.to[b]; k++) c.add(a1.set(out[k].x, out[k].y, out[k].z)); c.divideScalar(Math.max(1, T.to[b] - T.from[b])); T.mid[b] = c; let r = 0; for (let k = T.from[b]; k < T.to[b]; k++) r = Math.max(r, a1.set(out[k].x, out[k].y, out[k].z).distanceTo(c)); T.far[b] = r + .03; } return T;
  }
  /** how thick each part is, measured from the model: used for the ragdoll and for a quick first check of a shot */
  fit() {
    const R = this.rest, A = (i, y) => v().copy(R[i]).setY(y), foot = i => v().set(R[i].x, .03, R[i].z - .1); this.top = 0; for (let i = 0; i < this.n; i++) this.top = Math.max(this.top, this.pos[i * 4 + 1] * RAW + 1);
    this.seg = [[R[0], R[1]], [R[1], R[2]], [R[2], A(2, R[3].y - .06)], [A(3, R[3].y + .1), A(3, this.top - .1)], [R[4], R[6]], [R[5], R[7]], [R[6], R[8]], [R[7], R[9]], [R[8], A(8, R[8].y - .12)], [R[9], A(9, R[9].y - .12)], [R[10], R[12]], [R[11], R[13]], [R[12], R[14]], [R[13], R[15]], [R[14], foot(14)], [R[15], foot(15)]].map(([a, b]) => ({ a: a.clone(), b: b.clone(), r: 0, box: new THREE.Box3() }));
    const D = Array.from({ length: MAIN }, () => []), far = D.map(() => 0); for (let i = 0; i < this.n; i++) { const b = this.si[i * 4], m = b < MAIN ? b : b < B.yaL ? B.head : 2; a1.set(this.pos[i * 4] * RAW, this.pos[i * 4 + 1] * RAW + 1, this.pos[i * 4 + 2] * RAW); const s = this.seg[m]; d.subVectors(s.b, s.a); const t = Math.min(1, Math.max(0, a2.subVectors(a1, s.a).dot(d) / d.lengthSq())); D[m].push(a2.copy(s.a).addScaledVector(d, t).distanceTo(a1)); if (this.kind?.[i]) far[m] = Math.max(far[m], D[m].pop()); s.box.expandByPoint(a1); }
    this.seg.forEach((s, i) => { D[i].sort((a, b) => a - b); s.r = D[i][D[i].length * .8 | 0] ?? .05; s.max = Math.max(far[i], D[i].at(-1) ?? .1); });
  }
}

/** colours come with the points; the shirt has a picture; marks are kept in the resting body, so they stay where they landed however the person moves */
function material(look, U) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: look.map, metalness: 0, roughness: 1, envMapIntensity: .95 }); m.name = 'person';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint,fistTo,gripTo;uniform vec4 uHand;varying vec4 vTint;varying vec3 vRp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec2 hw=position.x<0.0?uHand.xy:uHand.zw;float hk=(fistTo.w*hw.x+gripTo.w*hw.y)/8000.0;if(hk!=0.0){float hc=cos(hk),hs=sin(hk);objectNormal.xy=vec2(objectNormal.x*hc-objectNormal.y*hs,objectNormal.x*hs+objectNormal.y*hc);}').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=fistTo.xyz*hw.x+gripTo.xyz*hw.y;vTint=vec4(tint.rgb*tint.rgb,tint.a);vRp=position*' + RAW.toExponential(6) + '+vec3(0.0,1.0,0.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTint;varying vec3 vRp;uniform vec4 uMark[8];uniform vec4 uRun[8];uniform vec4 uCut[8];uniform float uMarks,uFade,uChar;
float ph(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float pn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uFade<1.0&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))>uFade)discard;')
      .replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb*=vTint.rgb;/* singed: soot in patches */if(uChar>0.0){float so=pn(vRp*13.0)*0.6+pn(vRp*47.0)*0.4;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*0.12+0.006,smoothstep(0.85-uChar,1.25-uChar,so)*min(1.0,uChar*1.6)*0.92);}float wet=0.0;if(uMarks>0.0){float w=0.0,c=0.0,raw=0.0,n=pn(vRp*90.0)*0.6+pn(vRp*210.0)*0.4,big=pn(vRp*26.0)*0.6+pn(vRp*55.0)*0.4,core=0.0;for(int i=0;i<8;i++){vec4 k=uMark[i];if(k.w<=0.0)continue;vec3 e1=vRp-k.xyz,ct=uCut[i].xyz,e=e1-ct*clamp(dot(e1,ct)/max(dot(ct,ct),1e-7),-1.0,1.0);float r=length(e*vec3(1.0,e.y<0.0?0.72:1.15,1.0));float rr=r+(big-0.5)*k.w*0.95+(n-0.5)*0.016;w=max(w,smoothstep(k.w*1.08,k.w*0.86,rr)*(0.86+0.14*smoothstep(k.w,k.w*0.5,rr)));core=max(core,smoothstep(0.034,0.012,r+(n-0.5)*0.014));float q=length(e)+(n-0.5)*uRun[i].y*0.7;if(uRun[i].y>0.0){c=max(c,smoothstep(uRun[i].y,uRun[i].y*0.55,q));raw=max(raw,smoothstep(uRun[i].y*2.1,uRun[i].y*1.1,q));}
/* what runs down from it */if(uRun[i].x>0.0&&e1.y<0.0){float a=-e1.y/uRun[i].x,b=abs(dot(e1.xz,vec2(-uRun[i].w,uRun[i].z))+0.014*(pn(vec3(e1.y*32.0,float(i)*7.0,1.0))-0.5))+max(0.0,abs(dot(e1.xz,uRun[i].zw))-0.09),g=min(k.w*0.34,0.011)*(1.0-0.45*a);float d=smoothstep(g,g*0.45,b)*smoothstep(1.0,0.93,a);w=max(w,d);core=max(core,d*0.7);}}w*=min(1.0,uMarks*1.4);wet=max(w*0.3,core*uMarks*0.75)*(1.0-c);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.13,0.008,0.008)+vec3(0.055,0.002,0.002),w*0.98);diffuseColor.rgb*=1.0-0.35*core*w;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.085,0.003,0.003),raw*0.8*uMarks);diffuseColor.rgb*=1.0-0.95*c*uMarks;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vTint.a,0.42,wet);');
  }; m.customProgramCacheKey = () => 'person3'; return m;
}

export class Figure {
  constructor(look, scene) {
    this.look = look; this.q = Array.from({ length: MAIN }, q); this.wq = Array.from({ length: MAIN }, q); this.wp = Array.from({ length: MAIN }, v); this.at = v(); this.turn = q(); this.face = [1, TINY, TINY, TINY]; this.lid = TINY; this.talk = TINY; this.off = look.rest.map((r, i) => i && i < MAIN ? r.clone().sub(look.rest[PARENT[i]]) : v());
    this.U = { uMark: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uRun: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uCut: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uHand: { value: new THREE.Vector4() }, uMarks: { value: 0 }, uFade: { value: 1 }, uChar: { value: 0 } }; const bones = Array.from({ length: COUNT }, () => new THREE.Bone()), sk = this.sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); sk.computeBoneTexture(); sk.update = () => { if (this.dirty) { sk.boneTexture.needsUpdate = true; this.dirty = false; } };
    const m = this.mesh = new THREE.SkinnedMesh(look.lods[0], material(look, this.U)); m.bindMode = THREE.DetachedBindMode; m.skeleton = sk; m.bindMatrix.identity(); m.bindMatrixInverse.identity(); m.matrixAutoUpdate = false; m.boundingSphere = new THREE.Sphere(v(), 1.25); m.castShadow = true; m.receiveShadow = false; scene.add(m); this.lod = 0; this.marks = 0; this.soak = []; this.skinned = -1; this.vp = null; this.stamp = 0;
    this.yinv = look.yoke.map(y => [this.yokeAt(y, Q3.identity(), M).premultiply(M2.makeTranslation(look.rest[2])).invert().clone(), this.yokeAt2.clone().premultiply(M2.makeTranslation(look.rest[2])).invert()]);
  }
  /** the soft shoulder: two helper bones between chest and arm. qs = the arm, seen from the chest */
  yokeAt(y, qs, out) {
    const o = this.off[y.sh], s = y.s; d.copy(DOWN).applyQuaternion(qs); h.set(s * 1.02, 0, 0).add(d).normalize(); Q.setFromUnitVectors(a1.set(s * Math.SQRT1_2, -Math.SQRT1_2, 0), h); a2.copy(y.k).applyQuaternion(qs).add(o).add(a3.copy(y.k).add(o)).multiplyScalar(.5); out.compose(a2, Q, ONE);
    a4.copy(DOWN).applyQuaternion(Q); Q2.setFromUnitVectors(a4, d).multiply(Q); a5.set(1, 0, 0).applyQuaternion(Q2); a6.set(1, 0, 0).applyQuaternion(qs); const t = Math.atan2(a3.crossVectors(a5, a6).dot(d), a5.dot(a6)); Q3b.setFromAxisAngle(d, t * .5).multiply(Q2); a2.copy(y.k2).applyQuaternion(qs).add(o); (this.yokeAt2 ??= new THREE.Matrix4()).compose(a2, Q3b, ONE); return out;
  }
  /** places bones from..to from their parents */
  solve(from = 0, to = MAIN) { for (let i = from; i < to; i++) this.joint(i); }
  joint(i) { const p = PARENT[i]; if (p < 0) { this.wq[0].copy(this.turn).multiply(this.q[0]); this.wp[0].copy(this.at); } else { this.wq[i].copy(this.wq[p]).multiply(this.q[i]); this.wp[i].copy(this.off[i]).applyQuaternion(this.wq[p]).add(this.wp[p]); } }
  /** world turn of a bone, written back as its own */
  setWorld(i, w) { const p = PARENT[i]; this.wq[i].copy(w); this.q[i].copy(this.wq[p]).invert().multiply(w); }
  /** a point of the resting body, where it is now */
  toWorld(i, rest, out) { return out.copy(rest).sub(this.look.rest[i]).applyQuaternion(this.wq[i]).add(this.wp[i]); }
  toRest(i, p, out) { return out.copy(p).sub(this.wp[i]).applyQuaternion(Q.copy(this.wq[i]).invert()).add(this.look.rest[i]); }
  /** writes the skeleton for drawing */
  draw() {
    const A = this.sk.boneMatrices, R = this.look.rest, put = (i, m) => m.multiply(DECODE).toArray(A, i * 16); for (let i = 0; i < MAIN; i++) put(i, M.compose(this.wp[i], this.wq[i], ONE).multiply(M2.makeTranslation(-R[i].x, -R[i].y, -R[i].z)));
    if (this.lod < 2) for (let i = 0; i < 6; i++) { const b = 16 + i, k = i < 4 ? this.face[i] : i === 4 ? this.lid : this.talk; a1.subVectors(R[b], R[3]).applyQuaternion(this.wq[3]).add(this.wp[3]); i === 4 ? SC.set(1, Math.max(TINY, k), 1) : SC.setScalar(Math.max(TINY, k)); put(b, M.compose(a1, this.wq[3], SC).multiply(M2.makeTranslation(-R[b].x, -R[b].y, -R[b].z))); } else for (let i = 0; i < 6; i++) for (let k = 0; k < 16; k++) A[(16 + i) * 16 + k] = A[48 + k];
    const C = MC.compose(this.wp[2], this.wq[2], ONE); this.look.yoke.forEach((y, i) => { this.yokeAt(y, this.q[y.sh], M); put(y.a, M.premultiply(C).multiply(this.yinv[i][0])); put(y.b, M2.copy(this.yokeAt2).premultiply(C).multiply(this.yinv[i][1])); });
    this.dirty = true; this.stamp++; this.mesh.boundingSphere.center.copy(this.wp[0]);
  }
  detail(k) { if (k !== this.lod) { this.lod = k; this.mesh.geometry = this.look.lods[k]; } }
  /** the exact spot a ray meets this body: { t, bone, point, normal, rest } or null */
  cast(o, r, far) {
    a1.subVectors(this.wp[1], o); let t = a1.dot(r); if (t < -1.5 || t > far + 1.5 || a1.addScaledVector(r, -t).length() > 1.3) return null; const L = this.look; let near = false;
    for (let i = 0; i < MAIN && !near; i++) { const s = L.seg[i]; this.toWorld(i, s.a, a1); this.toWorld(i, s.b, a2); near = between(o, r, a1, a2) < s.max + .05; } if (!near) return null; this.skin();
    const P = this.vp, I = L.tri; let best = far, hit = -1, bu = 0, bw = 0; for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[c] - ax, e2y = P[c + 1] - ay, e2z = P[c + 2] - az, px = r.y * e2z - r.z * e2y, py = r.z * e2x - r.x * e2z, pz = r.x * e2y - r.y * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-10) continue; const tx = o.x - ax, ty = o.y - ay, tz = o.z - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (r.x * qx + r.y * qy + r.z * qz) / det; if (w < 0 || u + w > 1) continue; const t2 = (e2x * qx + e2y * qy + e2z * qz) / det; if (t2 > .01 && t2 < best) { best = t2; hit = k; bu = u; bw = w; } } if (hit < 0) return null;
    const [ia, ib, ic] = [I[hit], I[hit + 1], I[hit + 2]], rest = v(), n = v(); for (const [i, k] of [[ia, 1 - bu - bw], [ib, bu], [ic, bw]]) { rest.x += L.pos[i * 4] * RAW * k; rest.y += (L.pos[i * 4 + 1] * RAW + 1) * k; rest.z += L.pos[i * 4 + 2] * RAW * k; } a1.fromArray(P, ia * 3); n.crossVectors(a2.fromArray(P, ib * 3).sub(a1), a3.fromArray(P, ic * 3).sub(a1)).normalize();
    const main = i => { const b = L.si[i * 4]; return b < MAIN ? b : b < B.yaL ? B.head : b < B.yaR ? B.shL : B.shR; }; return { t: best, bone: main(bu > .5 ? ib : bw > .5 ? ic : ia), rest, normal: n, point: v().copy(o).addScaledVector(r, best) };
  }
  /** how far a point is from the skin (below 0: inside), which way is out, and which part it is: { d, n, bone, rest }. null if nothing is within far */
  near(p, far, out, only) {
    const T = this.look.touch ?? this.look.shell(), A = this.sk.boneMatrices, P = this.look.pos, SI = this.look.si, SW = this.look.sw; let sum = 0, best = 1e9, d = 0, bone = -1; const n = out.n.set(0, 0, 0), rest = out.rest.set(0, 0, 0);
    if (this.felt !== this.stamp) { this.felt = this.stamp; this.shellAt ??= new Float32Array(T.n * 6); (this.shellOn ??= new Uint8Array(MAIN)).fill(0); }
    for (let b = 0; b < MAIN; b++) {
      if (only && !only(b)) continue; if (T.to[b] === T.from[b] || this.toWorld(b, T.mid[b], a1).distanceTo(p) > T.far[b] + far + .03) continue; const W = this.shellAt; if (!this.shellOn[b]) { this.shellOn[b] = 1; for (let k = T.from[b]; k < T.to[b]; k++) {
        const i = T.id[k], x = P[i * 4], y = P[i * 4 + 1], z = P[i * 4 + 2], u = T.nor[k * 3], w = T.nor[k * 3 + 1], q = T.nor[k * 3 + 2]; let X = 0, Y = 0, Z = 0, U = 0, V = 0, N = 0; for (let j = 0; j < 4; j++) { const c = SW[i * 4 + j]; if (!c) continue; const m = SI[i * 4 + j] * 16, f = c / 255; X += f * (A[m] * x + A[m + 4] * y + A[m + 8] * z + A[m + 12]); Y += f * (A[m + 1] * x + A[m + 5] * y + A[m + 9] * z + A[m + 13]); Z += f * (A[m + 2] * x + A[m + 6] * y + A[m + 10] * z + A[m + 14]); U += f * (A[m] * u + A[m + 4] * w + A[m + 8] * q); V += f * (A[m + 1] * u + A[m + 5] * w + A[m + 9] * q); N += f * (A[m + 2] * u + A[m + 6] * w + A[m + 10] * q); }
        const l = Math.hypot(U, V, N) || 1, o = k * 6; W[o] = X; W[o + 1] = Y; W[o + 2] = Z; W[o + 3] = U / l; W[o + 4] = V / l; W[o + 5] = N / l; } }
      for (let k = T.from[b]; k < T.to[b]; k++) { const o = k * 6, x = p.x - W[o], y = p.y - W[o + 1], z = p.z - W[o + 2], l2 = x * x + y * y + z * z; if (l2 > .0225) continue; if (l2 < best) { best = l2; bone = b; } const w = Math.exp(-l2 / .0011) + 1e-7 / (l2 + 1e-4); sum += w; d += w * (x * W[o + 3] + y * W[o + 4] + z * W[o + 5]); n.x += w * W[o + 3]; n.y += w * W[o + 4]; n.z += w * W[o + 5]; rest.x += w * T.rest[k * 3]; rest.y += w * T.rest[k * 3 + 1]; rest.z += w * T.rest[k * 3 + 2]; }
    }
    if (bone < 0) return null; d /= sum; rest.divideScalar(sum); n.normalize(); const near = Math.sqrt(best); if (d > 0) d = Math.max(d, near - .028); if (d > far) return null; out.d = d; out.bone = bone; return out;
  }
  /** where every point of the middle model is right now; worked out once per frame at most */
  skin() {
    if (this.skinned === this.stamp) return; this.skinned = this.stamp; const L = this.look, P = this.vp ??= new Float32Array(L.n * 3), A = this.sk.boneMatrices, seen = L.used ??= [...new Set(L.tri)];
    for (const i of seen) { const x = L.pos[i * 4], y = L.pos[i * 4 + 1], z = L.pos[i * 4 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = L.sw[i * 4 + k]; if (!w) continue; const m = L.si[i * 4 + k] * 16, f = w / 255; X += f * (A[m] * x + A[m + 4] * y + A[m + 8] * z + A[m + 12]); Y += f * (A[m + 1] * x + A[m + 5] * y + A[m + 9] * z + A[m + 13]); Z += f * (A[m + 2] * x + A[m + 6] * y + A[m + 10] * z + A[m + 14]); } P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; }
  }
  /** r = how big it is at first, grow = how big it gets as it soaks in, run = how far it runs down, hole = the wound itself */
  mark(rest, r, grow = r, run = 0, hole = 0, bone = 0, normal = null, cut = null) { const i = this.marks++ % 8; if (cut) this.U.uCut.value[i].set(cut.x, cut.y, cut.z, 0); else this.U.uCut.value[i].set(0, 0, 0, 0); this.U.uMark.value[i].set(rest.x, rest.y, rest.z, r); if (normal) a1.copy(normal).applyQuaternion(Q.copy(this.wq[bone]).invert()).setY(0).normalize(); else a1.set(0, 0, -1); this.U.uRun.value[i].set(0, hole, a1.x, a1.z); this.soak[i] = { grow, run, wait: .5 + Math.random() * .7 }; }
  /** cloth takes it up quickly at first, then slower and slower */
  bleed(dt, upright) { for (let i = 0; i < 8; i++) { const s = this.soak[i]; if (!s) continue; const m = this.U.uMark.value[i], u = this.U.uRun.value[i]; m.w += (s.grow - m.w) * (1 - Math.exp(-.22 * dt)); if ((s.wait -= dt) < 0 && upright && u.x < s.run) u.x = Math.min(s.run, u.x + dt * (.012 + .07 * (1 - u.x / s.run))); } }
  clean() { this.marks = 0; this.U.uChar.value = 0; this.soak = []; for (const m of this.U.uMark.value) m.set(0, 0, 0, 0); for (const u of this.U.uRun.value) u.set(0, 0, 0, 0); }
}
const Q3b = q(), MC = new THREE.Matrix4(), b1 = v(), b2 = v();
/** how close a ray passes to a line between two points */
function between(o, r, a, b) { b1.subVectors(b, a); b2.subVectors(o, a); const e = b1.lengthSq() || 1e-9, f = b1.dot(b2), c = r.dot(b2), g = r.dot(b1), den = e - g * g; let s = den > 1e-9 ? Math.max(0, (g * f - c * e) / den) : 0, t = (g * s + f) / e; if (t < 0) { t = 0; s = Math.max(0, -c); } else if (t > 1) { t = 1; s = Math.max(0, g - c); } return b2.copy(o).addScaledVector(r, s).sub(b1.multiplyScalar(t).add(a)).length(); }
