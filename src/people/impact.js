// What you see when a bullet lands on a person. One number (settings.effects: 0 off, .5 light, 1 full) scales all of it.
import * as THREE from 'three';
import { settings } from '../core/settings.js';
const v = () => new THREE.Vector3(), [V, W, N, D] = [v(), v(), v(), v()], r = a => (Math.random() - .5) * a, RED = [.3, .022, .02];
export class BodyFx {
  constructor(game) { this.game = game; this.fx = game.fx; this.spots = []; this.pool = new Pool(game.scene); }
  /** cloth jumps, a short red mist leaves with the bullet, and a few drops fall to the floor */
  hit(p, h, dir, power, zone) {
    const k = settings.effects, F = this.fx, q = h.point; if (k <= 0) return; N.copy(h.normal); const skin = zone === 'head' || zone === 'hand'; if (!skin) for (let i = 0; i < 2; i++) F.puff({ p: q, v: V.copy(N).multiplyScalar(.5 + Math.random()).add(W.set(r(.5), r(.5) + .1, r(.5))), life: .35 + Math.random() * .3, s0: .014, s1: .06 + .05 * Math.random(), c: [.62, .6, .57], glow: .2, solid: .2, kind: 0, drag: 6, curl: .1 });
    const n = Math.round((2 + power * 2.2) * k) + 1; for (let i = 0; i < n; i++) { const back = i % 3 === 2; D.copy(back ? N : dir).multiplyScalar(back ? 1.1 : 1.6 + power * 1.6 * Math.random()).add(W.set(r(1.1), r(1), r(1.1))); F.puff({ p: q, v: D, life: .22 + Math.random() * .26, s0: .012, s1: (.045 + .05 * power * Math.random()) * (.7 + .5 * k), c: RED, glow: .55, solid: .55, kind: 0, drag: 7, g: .8 }); }
    for (let i = 0; i < Math.round((3 + 4 * power) * k); i++) { D.copy(i % 2 ? N : dir).multiplyScalar(.8 + Math.random() * 2.2).add(W.set(r(1.6), r(1.4) + .4, r(1.6))); F.puff({ p: q, v: D, dir: D, life: .3 + Math.random() * .25, s0: .0032, c: RED, glow: .55, solid: .95, kind: 3, g: 9.8, drag: .8 }); }
    if (Math.random() < .45 + .4 * power) { const far = .25 + Math.random() * .8; W.copy(q).addScaledVector(dir, far); W.x += r(.3); W.z += r(.3); this.spots.push({ t: .22 + far * .2, p: W.clone(), s: (.035 + .06 * Math.random() * power) * (.6 + .5 * k) }); }
  }
  dust(p, speed) { const F = this.fx, y = this.game.range.heightAt(p.x, p.z); for (let i = 0; i < Math.min(7, 2 + speed); i++) { const a = Math.random() * 6.28; F.puff({ p: V.set(p.x + Math.cos(a) * .2, y + .04, p.z + Math.sin(a) * .2), v: W.set(Math.cos(a) * (.5 + Math.random()), .2 + Math.random() * .2, Math.sin(a) * (.5 + Math.random())), life: .6 + Math.random() * .5, s0: .05, s1: .2 + Math.random() * .12, c: [.6, .59, .57], glow: .13, solid: .13, kind: 0, drag: 4, curl: .1 }); } }
  update(dt) { for (let i = this.spots.length; i--;) { const s = this.spots[i]; if ((s.t -= dt) > 0) continue; this.spots.splice(i, 1); s.p.y = this.game.range.heightAt(s.p.x, s.p.z); this.pool.add(s.p, s.s); } }
  clear() { this.spots.length = 0; this.pool.clear(); }
}
/** drops on the floor: one draw, the oldest makes room for the newest */
class Pool {
  constructor(scene) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(58,5,5,.92)'; x.save(); x.translate(k * 64 + 32, 32); x.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.283, q = 13 + 4.5 * Math.sin(a * 3 + k * 2) + 3 * Math.sin(a * 7 + k); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, q = 21 + (i * 7 + k * 5) % 8; x.beginPath(); x.arc(Math.cos(a) * q, Math.sin(a) * q, 1 + (i + k) % 3 * .8, 0, 7); x.fill(); } x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .3, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); this.k = new THREE.InstancedBufferAttribute(new Float32Array(64), 1); g.setAttribute('cell', this.k); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+cell)*0.25,uv.y);'); }; this.m = new THREE.InstancedMesh(g, m, 64); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m); this.next = 0; }
  add(p, s) { const M = new THREE.Matrix4().compose(V.copy(p).setY(p.y + .003), new THREE.Quaternion().setFromAxisAngle(N.set(0, 1, 0), Math.random() * 6.28), W.set(s, 1, s)); this.m.setMatrixAt(this.next, M); this.k.array[this.next] = Math.random() * 4 | 0; this.k.needsUpdate = true; this.next = (this.next + 1) % 64; this.m.count = Math.max(this.m.count, this.next || 64); this.m.instanceMatrix.needsUpdate = true; }
  clear() { this.m.count = this.next = 0; }
}
