// The world is loaded by area. Large shapes of the whole city are always there. The small parts of a street are fetched when you come within the distance at which they can be seen, and some way more, first of all in
// the direction you are going; rooms are fetched when you come near the house. What is far behind you goes again. Everything waits squeezed in memory (gzip, unpacked beside the game), and reaches the graphics chip in small bites.
import * as THREE from 'three';

export const REACH = { /* metres past the point where it can first be seen */ early: 28, /* and how much further before it goes */ late: 40, /* rooms: come, go */ room: 80, leave: 120 };
const BITE = 220e3, SIDE = 36, KEYS = ['position', 'normal', 'uv', 'color'], V = new THREE.Vector3(), W = new THREE.Vector3();
const squeeze = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const unpack = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const NONE = new THREE.BufferGeometry(); NONE.boundingSphere = new THREE.Sphere(V.clone(), 0); NONE.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));

export class Stream {
  constructor(game) { this.game = game; this.gl = game.renderer.getContext(); this.parts = []; this.rooms = []; this.jobs = []; this.open = 0; this.t = 0; this.idle = 0; this.go = new THREE.Vector3(); this.was = null; this.count = { parts: 0, rooms: 0, up: 0, late: 0 }; }
  buffer(bytes, data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data ?? bytes, gl.STATIC_DRAW); return b; }
  /** the same lists as before, but in buffers of our own */
  shell(like, n, data) { const G = new THREE.BufferGeometry(), gl = this.gl; G.own = []; like.forEach(([k, w, T, norm], i) => { const s = T.BYTES_PER_ELEMENT, b = this.buffer(n * w * s, data?.[i]); G.own.push({ b, s: s * w }); G.setAttribute(k, new THREE.GLBufferAttribute(b, T === Float32Array ? gl.FLOAT : T === Int8Array ? gl.BYTE : gl.UNSIGNED_BYTE, w, s, n, norm)); }); return G; }

  // ---------- the small parts of the streets
  /** list: [cell, step, count, {position, normal, uv, color} of those corners]. reach(step) = how far away it is seen */
  streets(list, like, where, reach) {
    const by = new Map(); for (const q of list) { const [x, z] = where(q[0]), i = Math.floor(x / SIDE), k = Math.floor(z / SIDE), id = i + ',' + k + ',' + q[1]; let p = by.get(id); if (!p) by.set(id, p = { x: (i + .5) * SIDE, z: (k + .5) * SIDE, far: reach(q[1]), n: 0, runs: [], from: [], at: -1, state: 0 }); p.runs.push([q[0], q[1], p.n, q[2]]); p.from.push(q[3]); p.n += q[2]; }
    /* as much room as the fullest place in the city needs */ this.parts = [...by.values()]; let most = 0; for (const c of this.parts) { let n = 0; for (const p of this.parts) if (this.gap(p, c.x, c.z) < p.far + REACH.late) n += p.n; most = Math.max(most, n); } const cap = this.cap = Math.ceil(most * 1.12 / 6) * 6;
    this.pool = this.shell(like, cap); this.pool.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); this.free = [[0, cap]]; this.like = like;
    for (const p of this.parts) { p.raw = this.melt(like, p.n, p.from.map(f => f)); p.from = null; } return this.pool;
  }
  gap(p, x, z) { return Math.hypot(Math.max(0, Math.abs(p.x - x) - SIDE / 2), Math.max(0, Math.abs(p.z - z) - SIDE / 2)); }
  /** one list of bytes: all positions, all normals, ... */
  melt(like, n, from) { let size = 0; for (const [, w, T] of like) size += n * w * T.BYTES_PER_ELEMENT; const o = new Uint8Array(size); let at = 0; for (const [k] of like) for (const f of from) { const a = f[k]; o.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at); at += a.byteLength; } return o; }
  take(n) { for (let i = 0; i < this.free.length; i++) { const f = this.free[i]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) this.free.splice(i, 1); return at; } return -1; }
  give(at, n) { const F = this.free; let i = 0; while (i < F.length && F[i][0] < at) i++; F.splice(i, 0, [at, n]); if (F[i + 1] && at + n === F[i + 1][0]) { F[i][1] += F[i + 1][1]; F.splice(i + 1, 1); } if (i && F[i - 1][0] + F[i - 1][1] === at) { F[i - 1][1] += F[i][1]; F.splice(i, 1); } }

  // ---------- rooms
  room(l) { const m = l.m, a = m.geometry.attributes, like = KEYS.map(k => [k, a[k].itemSize, a[k].array.constructor, a[k].normalized]), n = a.position.count; m.geometry.computeBoundingSphere(); this.rooms.push({ l, like, n, ball: l.ball = m.geometry.boundingSphere.clone(), raw: this.melt(like, n, [Object.fromEntries(KEYS.map(k => [k, a[k].array]))]), state: 0, room: true }); m.geometry.dispose(); m.geometry = NONE; l.gone = true; }
  shown(m) { for (; m; m = m.parent) if (!m.visible) return false; return true; }

  // ---------- fetching
  bring(p) { p.state = 1; if (p.raw) { this.jobs.push({ p, data: p.raw, at: 0 }); return; } this.open++; unpack(p.gz).then(data => { this.open--; if (p.state === 1) this.jobs.push({ p, data, at: 0 }); }, () => { this.open--; p.state = 0; }); }
  drop(p) { if (p.state === 1) this.jobs = this.jobs.filter(j => j.p !== p); if (p.room) { if (p.G) { p.l.m.geometry = NONE; p.G.dispose(); for (const o of p.G.own) this.gl.deleteBuffer(o.b); p.G = null; } p.l.gone = true; } else if (p.at >= 0) { this.give(p.at, p.n); p.at = -1; this.fresh = true; } p.state = 0; }
  /** sends up to so many bytes on */
  send(most) {
    const gl = this.gl; while (most > 0 && this.jobs.length) {
      const j = this.jobs[0], p = j.p; if (!j.own) { if (p.room) { p.G = this.shell(p.like, p.n); p.G.boundingSphere = p.ball; j.own = p.G.own; j.base = 0; } else { p.at = this.take(p.n); if (p.at < 0) { this.jobs.shift(); p.state = 0; this.count.late++; continue; } j.own = this.pool.own; j.base = p.at; } j.k = 0; j.o = 0; }
      const o = j.own[j.k], size = p.n * o.s, n = Math.min(size - j.o, most); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferSubData(gl.ARRAY_BUFFER, j.base * o.s + j.o, j.data, j.at, n); j.at += n; j.o += n; most -= n; this.count.up += n; if (j.o < size) return; j.o = 0; if (++j.k < j.own.length) continue;
      this.jobs.shift(); p.state = 2; if (p.room) { p.l.m.geometry = p.G; p.l.gone = false; } else this.fresh = true;
    }
  }
  /** the runs of everything that is there: [cell, step, first, count, ...] */
  runs() { this.fresh = false; const R = []; for (const p of this.parts) if (p.state === 2) for (const [c, s, o, n] of p.runs) R.push([c, s, p.at + o, n]); R.sort((a, b) => a[2] - b[2]); return Int32Array.from(R.flat()); }
  /** all = right now: the start, or after a jump */
  update(head, dt, all = false) {
    if (this.was) { V.subVectors(head, this.was).divideScalar(Math.max(dt, .004)); if (V.length() < 60) this.go.lerp(V, Math.min(1, dt * 2)); else { this.go.set(0, 0, 0); all = true; this.rush = 1.5; } } (this.was ??= new THREE.Vector3()).copy(head);
    if (all || (this.t -= dt) <= 0) { this.t = .2; const x = head.x + this.go.x * 1.6, z = head.z + this.go.z * 1.6, want = []; let parts = 0, rooms = 0;
      for (const p of this.parts) { const d = Math.min(this.gap(p, head.x, head.z), this.gap(p, x, z)) - p.far; if (p.state) { parts++; if (d > REACH.late) this.drop(p); } else if (d < REACH.early) want.push([d + this.gap(p, x, z) * .1, p]); }
      for (const p of this.rooms) { const m = p.l.m, r = p.ball.radius, d = Math.min(W.copy(p.ball.center).applyMatrix4(m.matrixWorld).distanceTo(head), Math.hypot(W.x - x, W.z - z)) - r, on = d < REACH.leave + 60 && this.shown(m); if (p.state) { rooms++; if (d > REACH.leave && !on) this.drop(p); } else if (d < REACH.room || on) want.push([d - (on ? 60 : 0), p]); }
      this.count.parts = parts; this.count.rooms = rooms; want.sort((a, b) => a[0] - b[0]); for (const [, p] of want) { if (!all && this.open + this.jobs.length >= 4) break; this.bring(p); } this.waiting = want.length; }
    this.rush = Math.max(0, (this.rush ?? 0) - dt); this.send(all ? 1e9 : this.rush ? BITE * 12 : BITE); if (!this.open && !this.jobs.length) this.rest();
  }
  /** when there is nothing to do: squeeze what still lies about at full size, one at a time */
  rest() { if (this.packing) return; const p = this.parts.find(p => p.raw) ?? this.rooms.find(p => p.raw); if (!p) return; this.packing = true; squeeze(p.raw).then(gz => { p.gz = gz; p.raw = null; this.packing = false; }, () => { this.packing = true; }); }
}
