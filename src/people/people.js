// Everybody on the range: who stands where, who is close enough to need detail, and which bullet met whom.
import * as THREE from 'three';
import { Look, B } from './figure.js';
import { Person } from './person.js';
import { Voice } from './voice.js';
import { BodyFx } from './impact.js';
import { settings, onSetting } from '../core/settings.js';
import { HALL } from '../range/range.js';

const v = () => new THREE.Vector3(), [A, C] = [v(), v()], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v();
export class People {
  constructor(game, looks) {
    this.game = game; this.looks = looks; this.fx = new BodyFx(game); this.voice = new Voice(game); this.list = game.range.places.map((p, i) => { const o = new Person(this, looks[p.look ?? i % looks.length], i, p); o.tone = p.tone ?? i; return o; }); this.n = 0;
    // a soft shadow under each foot and body, for everyone the sun's own shadow does not reach
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.45, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.list.length * 3); this.blob.frustumCulled = false; this.blob.renderOrder = 1; game.scene.add(this.blob);
    this.count(settings.people); onSetting((k, x) => { if (k === 'people') this.count(x); if (k === 'moving' || k === 'recover') for (const p of this.on) if (p.up) p.wait = Math.min(p.wait, .5); if (k === 'effects') for (const p of this.list) { p.fig.U.uMarks.value = x; if (!x) p.fig.clean(); } }); for (const p of this.list) p.fig.U.uMarks.value = settings.effects; game.physics.onBody = (part, speed) => this.thump(part, speed);
  }
  static async load(base, step) { return Look.all(base, step); }
  count(n) { this.on = this.list.slice(0, n); this.list.forEach((p, i) => { const on = i < n; if (on && !p.shown) { p.reset(); p.fadeIn = 1; } if (!on) p.dispose(); p.shown = on; p.fig.mesh.visible = on; }); }
  reset() { for (const p of this.on) p.reset(); this.fx.clear(); }
  /** a new person takes the place of one who is gone */
  fresh(p) { p.reset(); p.fadeIn = 1; }
  ground(p) { return this.game.range.heightAt(p.x, p.z); }
  update(dt) {
    const cam = this.game.body.head, vr = this.game.renderer.xr.isPresenting; let near = 0; for (const p of this.on) { const d = p.dist = p.fig.at.distanceTo(cam), f = p.fig, k = f.lod; const want = d < (k === 0 ? 5.6 : 5) ? 0 : d < (k <= 1 ? 17 : 15.5) ? 1 : 2; p.rank = d; f.want = want; near += want === 0; }
    if (near > 3) [...this.on].sort((a, b) => a.dist - b.dist).slice(3).forEach(p => { if (p.fig.want === 0) p.fig.want = 1; }); for (const p of this.on) { p.fig.detail(p.fig.want); p.fig.mesh.castShadow = p.dist < 5 || !vr; }
    if (dt > 0) for (const p of this.on) p.update(dt); this.voice.update(dt); this.fx.update(dt); this.shadows();
  }
  shadows() {
    let n = 0; const put = (x, y, z, s, k) => { M.compose(A.set(x, y + .006, z), Q.identity(), S.set(s * k, 1, s * k)); this.blob.setMatrixAt(n++, M); }; for (const p of this.on) { if (p.fig.U.uFade.value < .5) continue; const w = p.fig.wp, up = p.state === 'up'; if (up) { put(p.pos.x, p.gy, p.pos.z, .95, 1); for (const f of p.gait.feet) put(f.p.x, this.ground(f.p), f.p.z, .34, Math.max(.3, 1 - (f.p.y - p.gy) * 4)); } else { const g = this.ground(w[0]), k = i => Math.max(.2, 1 - (w[i].y - g) * .7); put(w[0].x, g, w[0].z, .8, k(0)); put(w[2].x, this.ground(w[2]), w[2].z, .85, k(2)); } } this.blob.count = n; this.blob.instanceMatrix.needsUpdate = true;
  }
  // ---------- bullets
  /** the first person a bullet meets closer than far */
  cast(from, dir, far) { let best = null; for (const p of this.on) { if (p.state === 'gone') continue; const h = p.fig.cast(from, dir, best?.t ?? far); if (h) { best = h; h.who = p; } } if (best) best.what = { kind: 'body', hit: (h, d, pow) => best.who.hit(best, d, pow, from) }; return best; }
  /** a shot goes off, and lands somewhere: people close to it jump */
  heard(from, to) { const now = this.game.time; for (const p of this.on) { if (!p.up || now - (p.jump ?? -9) < 1.6) continue; const d = to ? p.fig.wp[2].distanceTo(to) : 99; A.subVectors(p.fig.wp[2], from); const l = A.length(), near = to ? C.subVectors(to, from).normalize().cross(A).length() : 9, k = Math.max(1 - d / 2.6, near < 1.1 && l < from.distanceTo(to) + 1 ? .9 - near * .4 : 0, l < 3 ? .35 : 0); if (k > .15) { p.jump = now; p.startle(from, Math.min(1, k + .2)); } } }
  watch(p) { return p.dist < 9 ? this.game.body.head : null; }
  // ---------- staying out of the way
  /** bends a wanted direction around other people and furniture */
  avoid(p, w) { const sp = w.length(); for (const o of [...this.on, null]) { if (o === p) continue; const x = o ? o.pos.x : this.game.body.head.x, z = o ? o.pos.z : this.game.body.head.z;  A.set(p.pos.x - x, 0, p.pos.z - z); const d = A.length(); if (d > 1.1 || d < 1e-3) continue; A.multiplyScalar((1.1 - d) * (sp > .1 ? 1.7 : d < .55 ? 1.2 : 0) / d); w.add(A); if (sp > .1) { w.x += -A.z * .8; w.z += A.x * .8; } } }
  confine(p) { const q = p.pos, a = p.place.area, soft = p.shove.lengthSq() < .3; if (a && soft) { q.x = Math.min(a[1], Math.max(a[0], q.x)); q.z = Math.min(a[3], Math.max(a[2], q.z)); } q.x = Math.min(HALL.x - .4, Math.max(.4 - HALL.x, q.x)); q.z = Math.min(HALL.back - .4, Math.max(HALL.far + .4, q.z)); for (const [x0, x1, z0, z1, h] of this.game.range.blocks) { if (h !== undefined && p.gy > h - .1) continue; const r = .24; if (q.x > x0 - r && q.x < x1 + r && q.z > z0 - r && q.z < z1 + r) { const o = [[x0 - r - q.x, 0], [x1 + r - q.x, 0], [0, z0 - r - q.z], [0, z1 + r - q.z]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; q.x += o[0]; q.z += o[1]; } } if (p.up && p.gy - this.ground(q) > .3 && this.game.time > (p.edge ?? 0)) { p.edge = this.game.time + 1; p.fall('trip'); } }
  inside(p, to) { const a = p.place.area ?? [-HALL.x + 1, HALL.x - 1, HALL.far + 1, -2]; to.x = Math.min(a[1], Math.max(a[0], to.x)); to.z = Math.min(a[3], Math.max(a[2], to.z)); }
  // ---------- sounds of a body
  step(p, f, sp) { if (p.dist < 14) this.game.sound.play('step', f.p, Math.min(.5, .1 + sp * .13 + p.shove.length() * .12), .95 + p.tone % 3 * .05, 1.1); }
  thump(part, speed) { const o = part.person.owner ??= this.list.find(p => p.rag === part.person), now = this.game.time; if (!o || now - (part.quiet ?? -9) < .3 || now - (o.quietAll ?? -9) < .05) return; part.quiet = o.quietAll = now; const big = part.part.share > .1, i = part.part.bone; this.game.sound.play(big ? 'fall-big' : 'fall-small', o.fig.wp[i], Math.min(.9, speed * (big ? .2 : .11)), i === B.head ? 1.15 : .94 + o.tone % 4 * .04, 1.5); if (big && speed > 2) this.fx.dust(o.fig.wp[i], speed); }
}
