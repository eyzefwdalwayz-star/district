// Everybody on the range: who stands where, who is close enough to need detail, and which bullet met whom.
import { load } from '../core/pace.js';
import * as THREE from 'three';
import { Look, B } from './figure.js';
import { Person } from './person.js';
import { Voice } from './voice.js';
import { CITY } from '../city/street.js';
import { Nav } from './nav.js';
import { BodyFx } from './impact.js';
import { Touch } from './touch.js';
import { Witness } from './witness.js';
import { settings, onSetting } from '../core/settings.js';
import { HALL } from '../range/range.js';

const v = () => new THREE.Vector3(), [A, C] = [v(), v()], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v();
export class People {
  constructor(game, looks) {
    this.game = game; this.looks = looks; this.yard = new Nav(game.range); this.town = new Nav(game.range, [CITY.x0 + 1, 83, 84.6, CITY.z1 - .6]); this.east = new Nav(game.range, [45, 111, 45, 180]); this.west = new Nav(game.range, [-95, -45, 43, 199]); this.vine = new Nav(game.range, [-60, 83, 158, 199]); this.south = new Nav(game.range, [-78, 84, 205, 254]); this.fx = new BodyFx(game); this.voice = new Voice(game); this.touch = new Touch(this); this.witness = new Witness(this); this.list = [...game.range.places, ...game.range.crew, ...game.range.force ?? [], ...game.range.motor ?? [], ...game.range.riders ?? []].map((p, i) => { const o = new Person(this, looks[p.look ?? i % looks.length], i, p); o.tone = p.look ?? i; return o; }); this.n = 0; this.others = []; /* other players, when you are online */
    // a soft shadow under each foot and body, for everyone the sun's own shadow does not reach
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.45, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), this.list.length * 3 + 75); this.crew = this.list.slice(game.range.places.length, game.range.places.length + game.range.crew.length); { const i = game.range.places.length + game.range.crew.length, j = i + (game.range.force?.length ?? 0); this.force = this.list.slice(i, j); const m = j + (game.range.motor?.length ?? 0); this.motor = this.list.slice(j, m); this.riders = this.list.slice(m); this.next = 400; for (const p of this.riders) p.called = true; /* on call: there only when their car is */ for (const p of this.force) p.squad = p.called = true; for (const p of this.motor) p.called = true; } this.blob.frustumCulled = false; this.blob.renderOrder = 1; game.scene.add(this.blob);
    this.count(settings.people); onSetting((k, x) => { if (k === 'people') this.count(x); if (k === 'moving' || k === 'recover') for (const p of this.on) if (p.up) p.wait = Math.min(p.wait, .5); if (k === 'effects') for (const p of this.list) { p.fig.U.uMarks.value = x; if (!x) p.fig.clean(); } }); for (const p of this.list) p.fig.U.uMarks.value = settings.effects; game.physics.onBody = (part, speed) => this.thump(part, speed);
  }
  /** somebody who was not there from the start: put out and taken in with `duty` */
  add(place, look) { const i = this.next++, p = new Person(this, look, i, place); p.tone = i; p.called = true; p.fig.U.uMarks.value = settings.effects; this.list.push(p); return p; }
  static async load(base, step) { return Look.all(base, step); }
  /** the map somebody standing here goes by */
  navAt(p) { const den = this.game.raid?.nav(p); if (den) return den; if (p.z > 202) return this.south; if (p.x < -46 || p.x < -31 && p.z < 82) return this.west; if (p.z > 160 && p.x < 84) return this.vine; return p.x > 63 || p.x > 43 && (p.z < 83 || p.z > 133) ? this.east : p.z > 82 ? this.town : this.yard; }
  /** who is out: those in the part you are in, those you can see from there, and anyone who is busy with you */
  zones() { const h = this.game.body?.head, z = h?.z ?? 0; return [z < 45 ? 'hall' : '', z > 90 && h.x > 6 && h.x < 62 ? 'shop' : '', z < 86 && h.x < 50 ? 'lot' : '', z > 45 && h.x < 82 && h.x > -66 && z < 157 ? 'city' : '', z > 45 && h.x > 40 && z < 176 ? 'east' : '', h?.x < -44 && z < 180 ? 'west' : '', z > 156 && z < 236 ? 'vine' : '', z > 198 ? 'south' : ''].join(); }
  count(n = settings.people) { n = Math.max(1, Math.round(n * load.people)); const ride = settings.rivals !== 'off', Z = this.zone = this.zones(), at = {}, mine = this.list.map(p => p.place.shop || p.cop ? 0 : at[p.place.zone] = (at[p.place.zone] ?? 0) + 1), half = this.list.filter(p => p.place.zone === 'hall').length, near = p => p.fig.at.distanceTo(this.game.body.head), busy = p => p.shown && (p.grips.length || p.state === 'ride' || near(p) < 24 || p.foe.on && near(p) < 40), has = i => { const p = this.list[i], z = p.place.zone; if (p.place.off) return false; if (p.called) return !!p.duty; if (p.cop) return settings.law && (Z.includes(z) || busy(p)); return !this.crew.includes(p) ? mine[i] + (z === 'lot' ? half : 0) <= n && (Z.includes(z) || busy(p)) : ride; }; this.on = this.list.filter((p, i) => has(i)); this.list.forEach((p, i) => { const on = !!has(i); if (on && !p.shown) { p.reset(); p.fadeIn = 1; } if (!on) p.dispose(); p.shown = on; p.fig.mesh.visible = on; }); for (const p of this.others) { p.shown = !p.hid; if (p.shown) this.on.push(p); else { p.fig.mesh.visible = p.tag.visible = false; p.drops(); p.unseat(true); p.stand(false); } } }
  reset() { this.game.law?.clear(); this.game.traffic?.reset(); for (const p of this.on) if (!this.crew.includes(p) && !p.called) p.reset(); this.game.garage?.reset(); this.fx.clear(); }
  /** a new person takes the place of one who is gone */
  fresh(p) { if (this.crew.includes(p) || p.called) return; /* they come back with their car */ p.reset(); p.fadeIn = 1; }
  ground(p) { return this.game.range.heightAt(p.x, p.z); }
  update(dt) {
    if (this.zones() !== this.zone || (this.lookT = (this.lookT ?? 0) + dt) > 3 && this.on.some(p => !this.crew.includes(p) && !p.called && !this.zone.includes(p.place.zone))) { this.lookT = 0; this.count(settings.people); }
    const cam = this.game.body.head, vr = this.game.renderer.xr.isPresenting; (vr ? this.game.renderer.xr.getCamera() : this.game.camera).getWorldDirection(S); for (const p of this.on) { const d = p.dist = p.fig.at.distanceTo(cam), f = p.fig, k = f.lod; const want = d < (k === 0 ? 4.3 : 3.7) ? 0 : d < (k <= 1 ? 6.8 : 6.2) ? 1 : d < (k <= 2 ? 11 : 10) ? 2 : d < (k <= 3 ? 20 : 18) ? 3 : 4; p.rank = d; f.want = Math.min(4, want + (d > 2 ? load.lod : 0)); }
    // only so many can be close at once, and nobody needs a face behind your back
    { let n = 0; const few = this.force.some(p => p.duty) ? 1 : 2; for (const p of [...this.on].sort((a, b) => a.dist - b.dist)) { if (p.dist > 1.6 && C.subVectors(p.fig.at, cam).dot(S) < -.1 * p.dist) p.fig.want = Math.max(p.fig.want, 3); else { p.fig.want = Math.max(p.fig.want, n < few ? 0 : n < few * 2 ? 1 : n < 3 + few * 2 ? 2 : 3); n++; } } } for (const p of this.on) { p.fig.detail(p.fig.want); p.fig.mesh.castShadow = p.dist < 5 || !vr; }
    if (dt > 0) { this.barrels(); for (const p of this.on) { if (p.up) p.nerve.update(dt, this.aimed(p) ?? this.raised(p)); p.update(dt); } this.witness.update(dt); this.touch.update(dt); } this.voice.update(dt); this.fx.update(dt); if (dt > 0) for (const p of this.on) this.fx.bleed(p, dt); this.shadows();
  }
  // ---------- who has a gun pointed at them
  barrels() { let n = 0; for (const h of Object.values(this.game.hands)) { const w = h.held; if (w?.kind !== 'weapon' || w.of) continue; const g = (this.guns ??= [])[n] ??= { from: v(), dir: v() }; n++; w.muzzle(g.from); w.line(g.from, g.dir); } this.barrel = n; if (this.pretend) { (this.guns ??= [])[n] = this.pretend; this.barrel = ++n; } }
  /** something heavy or sharp in a hand that means it, close by and in plain sight */
  raised(p) {
    const H = this.game.body.head; if (Math.hypot(H.x - p.pos.x, H.z - p.pos.z) > 2.7) return null; for (const s of ['right', 'left']) { const it = this.game.hands[s].held; if (it?.kind !== 'melee') continue; const e = it.end, w = p.fig.wp[2]; A.set(0, 1, 0).applyQuaternion(it.quat); const d = C.subVectors(w, e.w).length(), up = e.w.y > w.y + .12 && A.y > .1, point = it.id === 'knife' && d < 1.3 && A.dot(C) / d > .72, wild = e.vel.length() > 3; if (up || point || wild) { const g = this.club ??= { from: v(), dir: v(), club: true }; g.from.copy(H); return g; } } return null;
  }
  aimed(p) {
    for (let i = 0; i < this.barrel; i++) { const g = this.guns[i], w = p.fig.wp; let hit = false; for (const b of [3, 2, 0]) { A.subVectors(w[b], g.from); const t = A.dot(g.dir); if (t < .1 || t > 26) continue; if (C.copy(g.dir).multiplyScalar(t).sub(A).length() < .26 + .022 * t) { hit = true; break; } } if (!hit) continue; const now = this.game.time; if (now > (p.lookAgain ?? 0)) { p.lookAgain = now + .2; A.subVectors(w[2], g.from); const l = A.length(); p.behind = !!this.game.physics.cast(g.from, A.divideScalar(l), l - .3) && !!this.game.physics.cast(g.from, C.subVectors(w[3], g.from).normalize(), l - .3); } if (!p.behind) return g; } return null;
  }
  shadows() {
    let n = 0; const put = (x, y, z, s, k) => { M.compose(A.set(x, y + .006, z), Q.identity(), S.set(s * k, 1, s * k)); this.blob.setMatrixAt(n++, M); }; for (const p of this.on) { if (p.fig.U.uFade.value < .5 || p.state === 'ride') continue; const w = p.fig.wp, up = p.state === 'up'; if (up) { put(p.pos.x, p.gy, p.pos.z, .95, 1); for (const f of p.gait.feet) { const g = this.ground(f.p), k = 1 - (f.p.y - g) * 5; if (k > .15) put(f.p.x, g, f.p.z, .34, k); }; } else { const g = this.ground(w[0]), k = i => Math.max(.2, 1 - (w[i].y - g) * .7); put(w[0].x, g, w[0].z, .8, k(0)); put(w[2].x, this.ground(w[2]), w[2].z, .85, k(2)); } } this.blob.count = n; this.blob.instanceMatrix.needsUpdate = true;
  }
  // ---------- bullets
  /** the first person a bullet meets closer than far */
  cast(from, dir, far, skip) { let best = null; for (const p of this.on) { if (p.state === 'gone' || p === skip) continue; const h = p.fig.cast(from, dir, best?.t ?? far); if (h) { best = h; h.who = p; } } if (best) best.what = { kind: 'body', hit: (h, d, pow) => best.who.hit(best, d, pow, from) }; return best; }
  /** a shot goes off, and lands somewhere: people close to it jump */
  heard(from, to) { const now = this.game.time; for (const p of this.on) { if (!p.up || now - (p.jump ?? -9) < 1.6) continue; const d = to ? p.fig.wp[2].distanceTo(to) : 99; A.subVectors(p.fig.wp[2], from); const l = A.length(), near = to ? C.subVectors(to, from).normalize().cross(A).length() : 9, k = Math.max(1 - d / 2.6, near < 1.1 && l < from.distanceTo(to) + 1 ? .9 - near * .4 : 0, l < 3 ? .35 : 0); if (k > .15) { p.jump = now; p.startle(from, Math.min(1, k + .2)); } } }
  watch(p) { return p.dist < 9 ? this.game.body.head : null; }
  // ---------- staying out of the way
  /** bends a wanted direction around other people and furniture */
  avoid(p, w, not) { if (p.grips.length) return; const sp = w.length(); if (p.pos.z > 5) this.game.garage?.round(p.pos, w, not); for (const o of [...this.on, null]) { if (o === p) continue; const x = o ? o.pos.x : this.game.body.head.x, z = o ? o.pos.z : this.game.body.head.z;  A.set(p.pos.x - x, 0, p.pos.z - z); const d = A.length(); const room = !o && p.foe.on ? .8 : 1.1; if (d > room || d < 1e-3) continue; A.multiplyScalar((room - d) * (sp > .1 ? 1.7 : d < .55 ? 1.2 : 0) / d); w.add(A); if (sp > .1) { w.x += -A.z * .8; w.z += A.x * .8; } } }
  confine(p) { const q = p.pos, a = !p.free && p.place.area, soft = p.shove.lengthSq() < .3; if (a && soft) { q.x = Math.min(a[1], Math.max(a[0], q.x)); q.z = Math.min(a[3], Math.max(a[2], q.z)); } this.game.range.lot.keep(q, .4, HALL); for (const b of this.game.range.around(q.x, q.z)) { const x0 = b[0], x1 = b[1], z0 = b[2], z1 = b[3], h = b[4]; if (h !== undefined && p.gy > h - .1) continue; const r = .24; if (q.x > x0 - r && q.x < x1 + r && q.z > z0 - r && q.z < z1 + r) { const o = [[x0 - r - q.x, 0], [x1 + r - q.x, 0], [0, z0 - r - q.z], [0, z1 + r - q.z]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; q.x += o[0]; q.z += o[1]; } } if (p.up && p.gy - this.ground(q) > .3 && this.game.time > (p.edge ?? 0)) { p.edge = this.game.time + 1; p.fall('trip'); } }
  inside(p, to) { const a = p.place.area ?? [-HALL.x + 1, HALL.x - 1, HALL.far + 1, -2]; to.x = Math.min(a[1], Math.max(a[0], to.x)); to.z = Math.min(a[3], Math.max(a[2], to.z)); }
  // ---------- sounds of a body
  step(p, f, sp) { if (p.dist < 14) this.game.sound.play('step', f.p, Math.min(.5, .1 + sp * .13 + p.shove.length() * .12), .95 + p.tone % 3 * .05, 1.1); }
  thump(part, speed) { const o = part.person.owner ??= this.list.find(p => p.rag === part.person), now = this.game.time; if (!o || now - (part.quiet ?? -9) < .3 || now - (o.quietAll ?? -9) < .05) return; part.quiet = o.quietAll = now; const big = part.part.share > .1, i = part.part.bone; this.game.sound.play(big ? 'fall-big' : 'fall-small', o.fig.wp[i], Math.min(.9, speed * (big ? .2 : .11)), i === B.head ? 1.15 : .94 + o.tone % 4 * .04, 1.5); if (big && speed > 2) this.fx.dust(o.fig.wp[i], speed); }
}
