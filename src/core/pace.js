// Keeps the frame light: work nobody sees is left out, and when a headset cannot keep up the game asks less of it, a step at a time.
import * as THREE from 'three';
const plain = THREE.Object3D.prototype.updateMatrixWorld;
function walk(o, force) {
  if (!o.visible) { o.matrixWorldNeedsUpdate = true; return; } /* what is hidden is put in place when it is shown again */
  if (o.updateMatrixWorld !== plain && !o.isMesh) { o.updateMatrixWorld(force); return; }
  if (o.matrixAutoUpdate) o.updateMatrix(); if (o.isInstancedMesh) o.layers.mask = o.count ? 1 : 0; /* a set with nothing in it still costs a drawing order */
  if (o.matrixWorldNeedsUpdate || force) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
  const c = o.children; for (let i = 0; i < c.length; i++) walk(c[i], force);
}
/** puts everything that can be seen in its place, once before a frame is drawn */
export const settle = scene => walk(scene, false);
/** glass and the like is drawn once, not once for each side */
export function single(scene) { scene.matrixWorldAutoUpdate = false; scene.traverse(o => { for (const m of [o.material].flat()) if (m?.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; }); }

/** boxes on the ground, found by place: only what stands near a point is looked at */
export class Near {
  constructor(list, size = 4, room = 1.2) { this.list = list; this.size = size; this.room = room; this.build(); }
  build() { const S = this.size, R = this.room; this.n = this.list.length; this.map = new Map(); this.live = this.list.filter(b => b.live); for (const b of this.list) { if (b.live) continue; const [x0, x1, z0, z1] = b; for (let i = Math.floor((x0 - R) / S); i <= Math.floor((x1 + R) / S); i++) for (let k = Math.floor((z0 - R) / S); k <= Math.floor((z1 + R) / S); k++) { const key = i * 4096 + k, a = this.map.get(key); if (a) a.push(b); else this.map.set(key, [...this.live, b]); } } }
  at(x, z) { if (this.list.length !== this.n) this.build(); return this.map.get(Math.floor(x / this.size) * 4096 + Math.floor(z / this.size)) ?? this.live; }
}

/** 0: everything. Each step after that takes a little away, first what is least noticed */
export const load = { step: 0, people: 1, lod: 0 };
const LEVELS = [{ fov: .6, people: 1, lod: 0 }, { fov: 1, people: 1, lod: 1, hz: 72 }, { fov: 1, people: .7, lod: 2, hz: 72 }, { fov: 1, people: .45, lod: 2, hz: 72, shade: false }];
const KEY = 'district.pace';
export class Pace {
  constructor(game) { this.game = game; this.slow = this.fast = 0; this.t = 0; this.n = 0; this.late = 0; this.hold = 4; this.fps = 0; this.rate = 0; }
  /** before a visit starts: a headset that struggled last time, or an older one, gets a slightly smaller picture and starts a step lower */
  before() { const old = /Quest( 2|;|\))/.test(navigator.userAgent) && !/Quest (3|Pro)/.test(navigator.userAgent); let k = old ? 1 : 0; try { k = Math.max(k, Math.min(2, +localStorage.getItem(KEY) || 0)); } catch { /* no storage */ } this.from = globalThis.testing ? 0 : k; this.game.renderer.xr.setFramebufferScaleFactor([1, .92, .82][this.from]); }
  /** a new visit to the headset: which speeds it knows */
  start(s) { this.s = s; this.sum = this.count = 0; s.addEventListener('end', () => { this.s = null; if (!this.count || globalThis.testing) return; try { localStorage.setItem(KEY, String(load.step > 1 ? 2 : load.step)); } catch { /* same */ } this.said?.(Math.round(this.sum / this.count)); }); this.t = this.n = this.late = this.slow = this.fast = 0; this.hold = 4; this.want(this.from ?? load.step); }
  want(i) {
    const L = LEVELS[i], g = this.game, was = load.step; Object.assign(load, { step: i, people: L.people, lod: L.lod }); g.renderer.xr.setFoveation(L.fov); const f = this.s?.supportedFrameRates; if (f?.length && this.s.updateTargetFrameRate) { const hz = !L.hz && f.includes(90) ? 90 : f.includes(72) ? 72 : Math.max(...f); if (hz !== this.rate) { this.rate = hz; this.s.updateTargetFrameRate(hz).catch(() => { /* the headset decides */ }); } }
    if (was !== i) { g.people?.count(); if (g.sun) g.sun.castShadow = g.shade() && L.shade !== false; }
  }
  /** ms since the last frame, as the headset showed them */
  tick(ms) {
    if (!this.s || ms > 400) return; this.hold -= ms / 1000; this.t += ms; this.n++; if (this.t < 1000) return; this.fps = this.n * 1000 / this.t; this.t = this.n = 0; if (this.hold > 0) return; this.sum += this.fps; this.count++; if (globalThis.testing && !this.test) return; const aim = this.s.frameRate || this.rate || 72;
    if (this.fps < aim * .86) { this.fast = 0; if (++this.slow >= 3 && load.step < LEVELS.length - 1) { this.slow = 0; this.hold = 4; this.fell = (this.fell ?? 0) + 1; this.want(load.step + 1); } }
    else { this.slow = 0; /* back up again after a good while, but not over and over */ if (++this.fast > 60 * 2 ** (this.fell ?? 0) && load.step > 1) { this.fast = 0; this.hold = 6; this.want(load.step - 1); } }
  }
}

/** every picture goes to the graphics chip while the game loads, not the moment you first turn towards it. On a headset the city's own drawings are let go of afterwards: they would lie in memory twice */
export function deliver(renderer, scene) {
  const all = new Map(), lean = /OculusBrowser|Quest/i.test(navigator.userAgent) || globalThis.testing; scene.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k in m) { const t = m[k]; if (!t?.isTexture || t.isRenderTargetTexture || !t.image?.width) continue; const s = all.get(t.source) ?? { list: new Set(), still: true }; all.set(t.source, s); s.list.add(t); if (!/^city-/.test(m.name) && !/^city-/.test(o.name)) s.still = false; } });
  for (const [s, { list, still }] of all) { for (const t of list) renderer.initTexture(t); const c = s.data; if (lean && still && c instanceof HTMLCanvasElement && c.width * c.height > 2.5e5) c.width = c.height = 1; }
}
