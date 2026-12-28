// Flash, smoke, sparks, bullet holes, spent cases and bullet traces. Everything comes from fixed pools: no garbage, few draws.
import * as THREE from 'three';
import { settings } from '../core/settings.js';
import { weaponMaterial, prepWeaponMesh } from '../weapons/material.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const N = 220;                                                             // puffs, sparks and flashes share one draw
function atlas() { // four little pictures: soft puff, star flash, side flash, spark
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const blob = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.5, `rgba(255,255,255,${a * .45})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = R() * 26; blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 14 + R() * 20, .16); }
  x.save(); x.beginPath(); x.rect(128, 0, 128, 128); x.clip(); blob(192, 64, 40, 1); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + R() * .5, l = 34 + R() * 28, w = 4 + R() * 6; x.save(); x.translate(192, 64); x.rotate(a); const g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(l * .4, -w * .7, l, 0); x.quadraticCurveTo(l * .4, w * .7, 0, w); x.fill(); x.restore(); } x.restore();
  x.save(); x.beginPath(); x.rect(256, 0, 128, 128); x.clip(); for (let i = 0; i < 14; i++) { const t = i / 14; blob(266 + t * 104, 64 + (R() - .5) * 10, 10 + 15 * Math.sin(Math.min(1, t * 1.5 + .2) * 3.1), .85 * (1 - t * .75)); } x.restore();
  x.save(); x.beginPath(); x.rect(384, 0, 128, 128); x.clip(); x.translate(448, 64); x.scale(1, .12); const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-64, -500, 128, 1000); x.restore();
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; return t;
}
function holeTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(8,8,9,1)'); g.addColorStop(.28, 'rgba(14,14,15,1)'); g.addColorStop(.36, 'rgba(70,68,64,.85)'); g.addColorStop(.6, 'rgba(60,58,55,.3)'); g.addColorStop(1, 'rgba(60,58,55,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class Fx {
  constructor(scene, sound) {
    this.scene = scene; this.sound = sound; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.iA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.iB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.iC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [this.iA, this.iB, this.iC]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.iA); g.setAttribute('iB', this.iB); g.setAttribute('iC', this.iC); g.instanceCount = 0;
    // iA: place, size   iB: colour x strength, how solid   iC: direction to stretch along, picture + spin
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: atlas() } },
      vertexShader: `attribute vec4 iA,iB,iC;varying vec2 vU;varying vec4 vC;void main(){float k=floor(iC.w),spin=fract(iC.w)*6.2832;vec4 c=viewMatrix*vec4(iA.xyz,1.0);vec2 p=position.xy;vec2 d;
if(k>1.5){vec3 a=(viewMatrix*vec4(iC.xyz,0.0)).xyz;float l=length(iC.xyz);vec3 ax=a/max(l,1e-5);vec3 sd=normalize(cross(ax,normalize(c.xyz)));c.xyz+=ax*(p.x+(k<2.5?1.0:0.0))*l+sd*p.y*iA.w;}
else{float s=sin(spin),q=cos(spin);d=vec2(p.x*q-p.y*s,p.x*s+p.y*q);c.xy+=d*iA.w;}vU=vec2((k+p.x*0.49+0.5)*0.25,p.y*0.49+0.5);vC=iB;gl_Position=projectionMatrix*c;}`,
      fragmentShader: `uniform sampler2D map;varying vec2 vU;varying vec4 vC;void main(){float a=texture2D(map,vU).a;gl_FragColor=vec4(vC.rgb*a,vC.a*a);
#include <colorspace_fragment>
}` });
    const mesh = this.puffs = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh); this.P = [];
    // bullet holes
    const h = this.holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: holeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 200); h.count = 0; h.next = 0; h.frustumCulled = false; h.renderOrder = 1; scene.add(h);
    // traces, for seeing where shots went
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 3), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(48 * 3), 3)); this.lines = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.lines.frustumCulled = false; this.lines.visible = false; scene.add(this.lines); this.lineN = 0;
    this.cases = {}; for (const [k, geo] of Object.entries(caseShapes())) { const c = new THREE.InstancedMesh(geo, weaponMaterial(), 40); c.count = 0; c.next = 0; c.frustumCulled = false; c.data = Array.from({ length: 40 }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), hits: 0, rest: false })); scene.add(c); this.cases[k] = c; }
  }
  puff(o) { if (this.P.length >= N) this.P.shift(); this.P.push({ t: 0, p: o.p.clone(), v: o.v?.clone() ?? new THREE.Vector3(), life: o.life, s0: o.s0, s1: o.s1 ?? o.s0, c: o.c, solid: o.solid ?? 0, kind: o.kind, spin: Math.random(), dir: o.dir?.clone(), drag: o.drag ?? 2, g: o.g ?? 0, glow: o.glow ?? 1 }); }
  flash(p, dir, size, quiet) {
    if (!quiet) { this.puff({ p, life: .045, s0: size * .55, s1: size * .8, c: [1, .72, .34], glow: 5, kind: 1 }); this.puff({ p, life: .04, s0: size * .28, dir: V.copy(dir).multiplyScalar(size * (1 + Math.random() * .5)), c: [1, .62, .25], glow: 4, kind: 2 }); }
    const n = quiet ? 2 : 4; for (let i = 0; i < n; i++) this.puff({ p: W.copy(p).addScaledVector(dir, .02 + i * .05), v: V.copy(dir).multiplyScalar(1.4 + i * .8 + Math.random()).add(S.set((Math.random() - .5) * .4, .12 + Math.random() * .2, (Math.random() - .5) * .4)), life: .5 + Math.random() * .5, s0: .022, s1: .1 + size * .45, c: [.62, .63, .66], solid: .12, kind: 0, drag: 5, glow: .12 });
  }
  /** a bullet lands */
  impact(hit, kind) {
    const { point: p, normal: n } = hit; if (kind === 'steel') for (let i = 0; i < 9; i++) { const v = V.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize().multiplyScalar(1.5 + Math.random() * 4).addScaledVector(n, 2.5); this.puff({ p, v, dir: S.copy(v).multiplyScalar(.012), life: .14 + Math.random() * .25, s0: .004, c: [1, .7, .32], glow: 4, kind: 3, g: 9, drag: 1 }); }
    const dust = { wall: [.5, .5, .5], wood: [.5, .4, .28], paper: [.72, .7, .66], steel: [.4, .4, .42] }[kind] ?? [.5, .5, .5]; for (let i = 0; i < (kind === 'wall' ? 5 : 2); i++) this.puff({ p, v: V.copy(n).multiplyScalar(.6 + Math.random() * 1.2).add(S.set(Math.random() - .5, Math.random() - .2, Math.random() - .5).multiplyScalar(.7)), life: .35 + Math.random() * .5, s0: .01, s1: .07 + Math.random() * .07, c: dust, glow: .3, solid: .35, kind: 0, drag: 4 });
  }
  hole(p, n, size) { const h = this.holes; Q.setFromUnitVectors(Z, n); M.compose(V.copy(p).addScaledVector(n, .0015), Q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.random() * 6.28)), S.set(size, size, size)); h.setMatrixAt(h.next, M); h.next = (h.next + 1) % 200; h.count = Math.max(h.count, h.next || 200); h.instanceMatrix.needsUpdate = true; }
  clearHoles() { this.holes.count = 0; this.holes.next = 0; this.lines.visible = false; this.lineN = 0; this.lines.geometry.attributes.position.array.fill(0); }
  trace(a, b) { if (!settings.trace) return; const g = this.lines.geometry, i = this.lineN++ % 24; a.toArray(g.attributes.position.array, i * 6); b.toArray(g.attributes.position.array, i * 6 + 3); g.attributes.color.array.set([.15, .3, .5, .3, .75, 1], i * 6); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; this.lines.visible = true; }
  /** throw a case out: kind 'small' | 'long' | 'magnum' | 'shell' */
  eject(kind, m, vel, live = false) { const c = this.cases[kind], d = c.data[c.next]; m.decompose(d.p, d.q, S); d.v.copy(vel); d.w.set((Math.random() - .5) * 20, (Math.random() - .5) * 34, (Math.random() - .5) * 20); d.on = true; d.rest = false; d.hits = 0; d.live = live; c.next = (c.next + 1) % 40; c.count = Math.max(c.count, c.next || 40); }
  clearCases() { for (const k in this.cases) { this.cases[k].count = this.cases[k].next = 0; this.cases[k].data.forEach(d => d.on = false); } }
  update(dt) {
    const P = this.P, A = this.iA.array, B = this.iB.array, C = this.iC.array; let n = 0; for (let i = P.length - 1; i >= 0; i--) if ((P[i].t += dt) >= P[i].life) P.splice(i, 1);
    for (const o of P) { const u = o.t / o.life, k = Math.exp(-o.drag * dt); o.v.multiplyScalar(k); o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); const s = o.s0 + (o.s1 - o.s0) * (1 - (1 - u) ** 2), f = o.kind ? 1 - u * u : Math.min(1, u * 8) * (1 - u) ** 1.5; o.p.toArray(A, n * 4); A[n * 4 + 3] = s; const g = o.glow * f; B[n * 4] = o.c[0] * g; B[n * 4 + 1] = o.c[1] * g; B[n * 4 + 2] = o.c[2] * g; B[n * 4 + 3] = o.solid * f; if (o.dir) { if (o.kind === 3) V.copy(o.v).multiplyScalar(.012); else V.copy(o.dir); V.toArray(C, n * 4); } C[n * 4 + 3] = o.kind + o.spin * .999; n++; }
    this.puffs.geometry.instanceCount = n; this.puffs.visible = n > 0; if (n) for (const a of [this.iA, this.iB, this.iC]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    for (const k in this.cases) { const c = this.cases[k]; let moved = false; for (let i = 0; i < c.count; i++) { const d = c.data[i]; if (!d.on) { c.setMatrixAt(i, ZERO); continue; } if (d.rest) { if (d.fresh) { d.fresh = false; moved = true; c.setMatrixAt(i, M.compose(d.p, d.q, S.set(1, 1, 1))); } continue; }
      moved = true; d.v.y -= 9.81 * dt; d.p.addScaledVector(d.v, dt); const w = d.w.length(); if (w > .01) d.q.premultiply(Q.setFromAxisAngle(V.copy(d.w).divideScalar(w), w * dt)); const r = c.radius ?? .005;
      if (d.p.y < r) { d.p.y = r; const hard = -d.v.y; if (d.hits++ < 2 && hard > .6) this.sound.play(k === 'shell' ? 'case-shell' : 'case-brass', d.p, Math.min(.5, hard * .13), k === 'long' ? .88 : k === 'magnum' ? .8 : 1.08, .8); d.v.y = hard * (k === 'shell' ? .24 : .36); d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.55); if (d.v.y < .25) { /* lie flat */ V.set(0, 0, 1).applyQuaternion(d.q); V.y = 0; if (V.lengthSq() < .01) V.set(1, 0, 0); d.q.setFromUnitVectors(Z, V.normalize()); d.rest = true; d.fresh = true; } }
      c.setMatrixAt(i, M.compose(d.p, d.q, S.set(1, 1, 1))); } if (moved) c.instanceMatrix.needsUpdate = true; }
  }
}
/** spent cases as small turned shapes, coloured with the weapon palette (7 brass, 13 dark inside, 16 shell plastic) */
function caseShapes() {
  const make = (rings, n) => { const pos = [], col = [], idx = [], b = i => i / 32; rings.forEach(([r, z, mat], j) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); col.push(mat === 13 ? .4 : 1, .1, b(mat), 1); if (j && i < n) { const q = (j - 1) * (n + 1) + i, w = q + n + 1; idx.push(q, w, q + 1, q + 1, w, w + 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); prepWeaponMesh(new THREE.Mesh(g)); return g; }, mm = L => L.map(([r, z, m]) => [r / 1000, z / 1000, m]);
  const tube = (R, L, neck, sh, body = 7) => mm([[0, L / 2, 14], [R * .4, L / 2, 14], [R * .4, L / 2, 7], [R * .97, L / 2, 7], [R, L / 2 - .5, 7], [R, L / 2 - 1.3, 7], [R * .86, L / 2 - 2, 7], [R * .96, L / 2 - 3, body], [R * .94, sh, body], [neck, sh - (R - neck) * 1.6, body], [neck, -L / 2, body], [neck * .86, -L / 2, 13], [neck * .8, -L / 2 + 6, 13], [0, -L / 2 + 6, 13]]);
  const s = { small: make(tube(4.9, 19, 4.7, 0), 12), long: make(tube(5.4, 45, 3.4, -10), 12), magnum: make(tube(5.8, 32, 5.6, 0), 12) }; const R = 10.6; s.shell = make(mm([[0, 32, 14], [3, 32, 14], [3, 32, 7], [R + .8, 32, 7], [R + .8, 30, 7], [R, 29.6, 7], [R, 16, 7], [R - .3, 16, 16], [R - .3, -30, 16], [R - 1.6, -31, 16], [R - 2, -24, 13], [0, -24, 13]]), 14); return s;
}
