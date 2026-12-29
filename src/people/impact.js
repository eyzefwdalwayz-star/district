// What you see when a bullet lands on a person. One number (settings.effects: 0 off, .5 light, 1 full) scales all of it.
import * as THREE from 'three';
import { settings } from '../core/settings.js';
const v = () => new THREE.Vector3(), [V, W, N, D] = [v(), v(), v(), v()], r = a => (Math.random() - .5) * a, RED = [.3, .022, .02];
//             how far a stain spreads, how far it runs down, how much it bleeds
const BLEED = { head: [1.5, .13, .8], chest: [2.9, .24, .7], belly: [3, .2, .75], pelvis: [2.7, .2, .6], arm: [2, .14, .4], hand: [1.5, .04, .3], thigh: [2.6, .26, .65], shin: [2, .16, .4], foot: [1.6, 0, .25] };
export class BodyFx {
  constructor(game) { this.game = game; this.fx = game.fx; this.spots = []; this.pool = new Pool(game.scene); this.puddles = new Puddles(game.scene); }
  /** cloth jumps, a short red mist leaves with the bullet, and a few drops fall to the floor */
  hit(p, h, dir, power, zone) {
    const k = settings.effects, F = this.fx, q = h.point; if (k <= 0) return; N.copy(h.normal); const skin = zone === 'head' || zone === 'hand'; if (!skin) for (let i = 0; i < 2; i++) F.puff({ p: q, v: V.copy(N).multiplyScalar(.5 + Math.random()).add(W.set(r(.5), r(.5) + .1, r(.5))), life: .35 + Math.random() * .3, s0: .014, s1: .06 + .05 * Math.random(), c: [.62, .6, .57], glow: .2, solid: .2, kind: 0, drag: 6, curl: .1 });
    const n = Math.round((2 + power * 2.2) * k) + 1; for (let i = 0; i < n; i++) { const back = i % 3 === 2; D.copy(back ? N : dir).multiplyScalar(back ? 1.1 : 1.6 + power * 1.6 * Math.random()).add(W.set(r(1.1), r(1), r(1.1))); F.puff({ p: q, v: D, life: .22 + Math.random() * .26, s0: .012, s1: (.045 + .05 * power * Math.random()) * (.7 + .5 * k), c: RED, glow: .55, solid: .55, kind: 0, drag: 7, g: .8 }); }
    for (let i = 0; i < Math.round((3 + 4 * power) * k); i++) { D.copy(i % 2 ? N : dir).multiplyScalar(.8 + Math.random() * 2.2).add(W.set(r(1.6), r(1.4) + .4, r(1.6))); F.puff({ p: q, v: D, dir: D, life: .3 + Math.random() * .25, s0: .0032, c: RED, glow: .55, solid: .95, kind: 3, g: 9.8, drag: .8 }); }
    if (Math.random() < .45 + .4 * power) { const far = .25 + Math.random() * .8; W.copy(q).addScaledVector(dir, far); W.x += r(.3); W.z += r(.3); this.spots.push({ t: .22 + far * .2, p: W.clone(), s: (.035 + .06 * Math.random() * power) * (.6 + .5 * k) }); }
  }
  /** the wound: a hole, a stain that soaks into the cloth and runs down, and with a strong round a way out at the back */
  wound(p, h, dir, power, zone) {
    const k = settings.effects; if (k <= 0) return; const f = p.fig, full = k >= 1, small = zone === 'hand' || zone === 'foot' ? .7 : 1, r = (.018 + .02 * power) * small, [soak, run, flow] = BLEED[zone];
    p.bleeding = Math.min(1.6, (p.bleeding ?? 0) + flow * (.35 + power * .5)); if (!full) { f.mark(h.rest, r, r * 1.3, 0, .0062); return; } f.mark(h.rest, r, Math.min(.12, r * soak * (.8 + .5 * Math.random())), run * (.5 + power * .5) * (.6 + .8 * Math.random()), .0064 + .0016 * power, h.bone, h.normal);
    (p.sore ??= { bone: 0, rest: v() }).bone = h.bone; p.sore.rest.copy(h.rest); let out = h.point; if (power > .7 && zone !== 'hand' && zone !== 'foot') { const e = f.cast(V.copy(h.point).addScaledVector(dir, .7), W.copy(dir).negate(), .69); if (e && e.point.distanceTo(h.point) > .04 && e.point.distanceTo(h.point) < .5) { out = e.point; f.mark(e.rest, r * 1.35, Math.min(.13, r * 1.35 * soak), run * power * .8, .0095 + .003 * power, e.bone, e.normal); } }
    this.spatter(out, dir, power);
  }
  /** what is right behind them gets some of it */
  spatter(from, dir, power) {
    const n = 3 + Math.round(power * 5); for (let i = 0; i < n; i++) { const o = i ? .22 + .5 * Math.random() : .06; D.copy(dir).add(W.set(r(o), r(o) - .05, r(o))).normalize(); const h = this.game.physics.cast(from, D, 1.9); if (!h || h.normal.y > .8 || !(h.body?.isFixed?.() ?? true)) continue; this.spots.push({ t: .02 + h.t * .09, p: h.point.clone(), n: h.normal.clone(), s: i ? .012 + .03 * power * Math.random() ** 2 : (.05 + .05 * power) * (1 + h.t * .3) }); }
  }
  /** what goes on afterwards: stains spread, drops fall where they walk, a hand that holds a wound comes away red, and under somebody who stays down it slowly gathers */
  bleed(p, dt) {
    if (settings.effects < 1) { if (settings.effects > 0) p.fig.bleed(dt, false); return; } const f = p.fig, up = p.state === 'up'; f.bleed(dt, up || p.state === 'kneel' || p.state === 'sit'); if (!(p.bleeding > .02)) return; p.bleeding *= Math.exp(-dt * (p.hp <= 0 ? .03 : .075)); const s = p.sore; if (!s) return;
    if (up && (p.dripT = (p.dripT ?? .4) - dt * p.bleeding) < 0 && p.bleeding > .22) { p.dripT = .16 + .4 * Math.random(); f.toWorld(s.bone, s.rest, V); const y = this.game.range.heightAt(V.x, V.z), fall = Math.sqrt(2 * Math.max(.05, V.y - y) / 9.8); this.fx.puff({ p: V, v: W.copy(p.vel).multiplyScalar(.6), dir: D.set(0, -1, 0), life: fall, s0: .0032, c: RED, glow: .5, solid: .95, kind: 3, g: 9.8, drag: .1 }); this.spots.push({ t: fall, p: V.clone().addScaledVector(p.vel, fall * .5).add(W.set(r(.05), 0, r(.05))), s: .014 + .022 * Math.random() }); }
    for (const a of p.arms) { if (a.kind !== 'wound' || !a.goal || a.w < .9) { a.red = 0; continue; } if ((a.red += dt) > .5 && a.red < 9) { a.red = 10; const b = a.s < 0 ? 8 : 9; f.mark(V.copy(p.look.rest[b]).add(W.set(-a.s * .02, -.07, -.01)), .02, .042); } }
    if ((p.state === 'down' && p.rag.speed < .5 || p.state === 'sit') && p.t > 1.4 && !p.puddle) { f.toWorld(s.bone, s.rest, V); p.puddle = this.puddles.start(V, (p.hp <= 0 ? .2 : .09) + .12 * Math.min(1, p.bleeding) * (p.hp <= 0 ? 1 : .5), this.game.range); }
  }
  forget(p) { if (p.puddle) { p.puddle.end = true; p.puddle = null; } p.sore = null; p.dripT = .4; }
  dust(p, speed) { const F = this.fx, y = this.game.range.heightAt(p.x, p.z); for (let i = 0; i < Math.min(7, 2 + speed); i++) { const a = Math.random() * 6.28; F.puff({ p: V.set(p.x + Math.cos(a) * .2, y + .04, p.z + Math.sin(a) * .2), v: W.set(Math.cos(a) * (.5 + Math.random()), .2 + Math.random() * .2, Math.sin(a) * (.5 + Math.random())), life: .6 + Math.random() * .5, s0: .05, s1: .2 + Math.random() * .12, c: [.6, .59, .57], glow: .13, solid: .13, kind: 0, drag: 4, curl: .1 }); } }
  update(dt) { for (let i = this.spots.length; i--;) { const s = this.spots[i]; if ((s.t -= dt) > 0) continue; this.spots.splice(i, 1); if (!s.n) s.p.y = this.game.range.heightAt(s.p.x, s.p.z); this.pool.add(s.p, s.s, s.n); } this.puddles.update(dt); }
  clear() { this.spots.length = 0; this.pool.clear(); this.puddles.clear(); }
}
const SPOTS = 160;
/** drops on the floor and on what stood behind: one draw, the oldest makes room for the newest */
class Pool {
  constructor(scene) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'), rnd = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(77); for (let k = 0; k < 4; k++) { x.save(); x.beginPath(); x.rect(k * 128, 0, 128, 128); x.clip(); x.translate(k * 128 + 64, 64); const f = [0, 1, 2, 3, 4].map(() => rnd() * 6.28), ring = (R0, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832, q = R0 * (1 + .1 * Math.sin(a * 2 + f[0]) + .07 * Math.sin(a * 3 + f[1]) + .05 * Math.sin(a * 7 + f[2]) + .04 * Math.sin(a * 13 + f[3])); x.lineTo(Math.cos(a) * q, Math.sin(a) * q * (.8 + .06 * k)); } x.fill(); }; ring(29, 'rgba(46,4,4,.93)'); ring(24, 'rgba(62,5,5,.95)'); x.fillStyle = 'rgba(50,4,4,.92)'; for (let i = 0; i < 11 + k * 3; i++) { const a = rnd() * 6.28, q = 32 + rnd() * rnd() * 26, w = .8 + 2.6 * rnd() * rnd(); x.save(); x.rotate(a); x.beginPath(); x.ellipse(q, 0, w * (1 + rnd()), w, 0, 0, 7); x.fill(); x.restore(); } x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .34, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); this.k = new THREE.InstancedBufferAttribute(new Float32Array(SPOTS), 1); g.setAttribute('cell', this.k); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+cell)*0.25,uv.y);'); }; this.m = new THREE.InstancedMesh(g, m, SPOTS); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m); this.next = 0; }
  add(p, s, n) { const M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(N.set(0, 1, 0), Math.random() * 6.28); if (n) q.premultiply(new THREE.Quaternion().setFromUnitVectors(N, n)); M.compose(V.copy(p).addScaledVector(n ?? N, .003), q, W.set(s, 1, s)); this.m.setMatrixAt(this.next, M); this.k.array[this.next] = Math.random() * 4 | 0; this.k.needsUpdate = true; this.next = (this.next + 1) % SPOTS; this.m.count = Math.max(this.m.count, this.next || SPOTS); this.m.instanceMatrix.needsUpdate = true; }
  clear() { this.m.count = this.next = 0; }
}
/** what gathers under somebody who stays down: spreads slowly, never far, and is gone when they are */
class Puddles {
  constructor(scene) {
    this.list = []; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), edge = (k, a) => k * (1 + .13 * Math.sin(a * 2 + .7) + .08 * Math.sin(a * 5 + 2) + .035 * Math.sin(a * 11)); for (const [k, col] of [[92, 'rgba(38,3,3,.9)'], [87, 'rgba(50,4,4,.96)'], [70, 'rgba(42,3,3,.55)']]) { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, q = edge(k, a); x.lineTo(S / 2 + Math.cos(a) * q, S / 2 + Math.sin(a) * q); } x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .16, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.fade = new THREE.InstancedBufferAttribute(new Float32Array(12), 1); g.setAttribute('fade', this.fade);
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade;varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade=fade;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=vFade;'); }; m.customProgramCacheKey = () => 'puddle'; this.m = new THREE.InstancedMesh(g, m, 12); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m);
  }
  /** it may not hang over an edge: only as big as the level floor around it */
  start(p, size, range) { const y = range.heightAt(p.x, p.z); const level = r => { for (let i = 0; i < 8; i++) { const a = i * .7854; if (Math.abs(range.heightAt(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) - y) > .01) return false; } return true; }; while (size > .05 && !level(size * 1.2)) size *= .75; const o = { p: p.clone().setY(y + .002), size, r: .012, a: 1, yaw: Math.random() * 6.28, end: false }; if (this.list.length > 11) this.list.shift(); this.list.push(o); return o; }
  update(dt) {
    if (!this.list.length && !this.m.count) return; for (let i = this.list.length; i--;) { const o = this.list[i]; o.r += (o.size - o.r) * (1 - Math.exp(-.38 * dt)); if (o.end && (o.a -= dt / 2.5) <= 0) this.list.splice(i, 1); }
    this.list.forEach((o, i) => { this.m.setMatrixAt(i, PM.compose(o.p, PQ.setFromAxisAngle(N.set(0, 1, 0), o.yaw), W.set(o.r, 1, o.r))); this.fade.array[i] = Math.max(0, o.a) * Math.min(1, o.r / .05); }); this.m.count = this.list.length; this.m.instanceMatrix.needsUpdate = this.fade.needsUpdate = true;
  }
  clear() { this.list.length = 0; this.m.count = 0; }
}
const PM = new THREE.Matrix4(), PQ = new THREE.Quaternion();
