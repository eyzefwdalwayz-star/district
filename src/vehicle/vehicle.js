// What everything on wheels has in common: it is driven, bumps into things, gets shot at, loses its tyres, runs people over and makes a noise.
// How it moves is in handling.js, what is different about each kind in spec.js; car.js and moto.js add the rest.
import * as THREE from 'three';
import { Seat } from './seat.js';
import { SIGHT, fading, reach } from '../core/sight.js'; import { LAMP, carMaterial, weaponMaterial } from '../weapons/material.js';
import { knockOut } from '../people/blow.js';
import { settings } from '../core/settings.js';
import { clamp, ease, smooth } from '../core/spring.js';

const v3 = () => new THREE.Vector3(), [V, W, A, C, D] = [v3(), v3(), v3(), v3(), v3()], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
export class Vehicle {
  /** look: { paint, name, at: where it is parked } */
  constructor(game, lot, spec, moves, look = {}) {
    this.game = game; this.lot = lot; this.spec = spec; this.label = look.name; this.parking = look.at ?? lot.parking; this.crew = []; this.lamp = look.paint ? { value: 0 } : LAMP; const m = game.assets.make(spec.model); this.parts = m.parts; this.at = m.at; this.root = m.root; this.inv = new THREE.Matrix4(); /* where you sit: for a car the car itself */ this.frame = this.root.matrixWorld; this.inner = this.place_ = this.inv; /* place_: from the world into its own space, on the ground */ game.scene.add(this.root); this.move = new moves((x, z) => lot.height(x, z), spec); this.vel = v3(); this.metal = spec.solid.map(k => this.parts[k]);
    const sh = this.parts.shade; sh.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); this.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); sh.receiveShadow = false; sh.castShadow = true;
    if (look.paint) { const w = weaponMaterial(), mine = carMaterial(look.paint, this.lamp); this.root.traverse(o => { if (o.material === w) o.material = mine; }); } this.far = this.parts.far; this.far.visible = false;
    this.seat = new Seat(this); this.pressed = {}; this.gas = this.brake = 0; this.on = false; this.offT = 0; this.quiet = {}; this.flats = this.move.at.map(() => 0);
    // what it is to the world: boxes, moved along with it. Bullets look at the real shape instead
    this.what = { kind: 'steel', shell: true, hit: h => this.ping(h) }; this.shell = spec.shell.map(([size, pos, door]) => ({ b: game.physics.mover(size, this.what), pos: new THREE.Vector3(...pos), door })); this.marks(); this.shadow();
  }
  /** a wheel out of the one there is: the full one, and a plain one for when it is far away */
  roll(name, at) { const g = new THREE.Group(), lo = this.parts[name + 'Lo'], w = this.parts[name].clone(), f = lo.clone(); g.position.copy(at); g.userData.y = at.y; g.userData.right = at.x > 0; w.visible = true; f.visible = false; g.add(w, f); return g; }
  get seated() { return this.seat.in; }
  /** you are at the wheel, not beside somebody who is */
  get steers() { return this.seat.in && !this.seat.side; }
  get speed() { return Math.abs(this.move.u); }
  /** you are in it, or on it */
  get yours() { return this.seated || !!this.bed?.you; }
  get half() { return this.spec.half; }
  /** is this place on the ground under it, or right against it? */
  over(p) { V.copy(p).setY(.5).applyMatrix4(this.place_); return Math.abs(V.x) < this.spec.half[0] + .25 && Math.abs(V.z) < this.spec.half[1] + .25; }
  /** somebody of the game's own at the wheel */
  get driven() { return !!this.pilot?.on && !this.steers && !this.net; }
  /** the middle of a wheel, in the vehicle's own space */
  hub(i) { return this.wheels[i].position; }
  /** how much of the wind gets to you */
  get open() { return 0; }
  wrecked() {} crewJolt(k) { for (const p of this.crew) p?.aboard.shaken(k); }
  marks() {
    const pic = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, r = Math.random, make = (t, o) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, ...o }), 24); m.count = 0; m.next = 0; m.frustumCulled = false; m.renderOrder = 4; this.root.add(m); return m; };
    this.cracks = make(pic(x => { x.translate(64, 64); x.lineCap = 'round'; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + r() * .3, d = 5; x.strokeStyle = `rgba(238,244,248,${.5 + r() * .4})`; x.lineWidth = .7 + r(); x.beginPath(); x.moveTo(Math.cos(a) * d, Math.sin(a) * d); const e = 26 + r() * 34; while (d < e) { d += 6 + r() * 7; a += (r() - .5) * .3; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.stroke(); } for (const d of [11, 19, 30]) for (let i = 0; i < 9; i++) if (r() < .7) { const a = i / 9 * 6.28, b = a + .6; x.strokeStyle = 'rgba(238,244,248,.4)'; x.lineWidth = .8; x.beginPath(); x.moveTo(Math.cos(a) * d, Math.sin(a) * d); x.lineTo(Math.cos(b) * d, Math.sin(b) * d); x.stroke(); } const g = x.createRadialGradient(0, 0, 2, 0, 0, 12); g.addColorStop(0, 'rgba(10,12,14,.95)'); g.addColorStop(.35, 'rgba(240,246,250,.9)'); g.addColorStop(1, 'rgba(240,246,250,0)'); x.fillStyle = g; x.fillRect(-14, -14, 28, 28); }));
    this.dents = make(pic(x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 60); g.addColorStop(0, 'rgba(6,6,7,1)'); g.addColorStop(.26, 'rgba(12,12,13,1)'); g.addColorStop(.34, 'rgba(196,200,204,.95)'); g.addColorStop(.52, 'rgba(120,122,126,.6)'); g.addColorStop(.75, 'rgba(20,20,22,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  }
  /** a dark patch under the car, wherever the sun's own shadow does not reach */
  shadow() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(7px)'; x.fillStyle = 'rgba(0,0,0,.72)'; x.beginPath(); x.roundRect(13, 11, 38, 106, 10); x.fill(); const m = this.blob = new THREE.Mesh(new THREE.PlaneGeometry(this.spec.half[0] * 3.05, this.spec.half[1] * 2.33).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 1; this.game.scene.add(m); }
  mark(set, p, n, size) { Q.setFromUnitVectors(Z, D.copy(n).transformDirection(this.inv)); V.copy(p).applyMatrix4(this.inv).addScaledVector(D, .002); set.setMatrixAt(set.next, M.compose(V, Q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.random() * 6.28)), W.setScalar(size))); set.next = (set.next + 1) % 24; set.count = Math.max(set.count, set.next || 24); set.instanceMatrix.needsUpdate = true; }
  sound(n, g = 1, r = 1, near = 2) { this.game.sound.play(n, V.set(0, .8, -1).applyMatrix4(this.root.matrixWorld), g, r, near); }
  /** back to its parking place, as new */
  home() { const p = this.parking; this.move.put(p.x, p.z, p.yaw); this.move.flat.fill(0); this.flats.fill(0); this.gas = this.brake = 0; this.settle = 0; this.cracks.count = this.cracks.next = this.dents.count = this.dents.next = 0; this.fresh?.(); this.place(0); this.place(0); }
  sat(on) { if (on) { this.on = true; this.offT = 0; this.sound(this.spec.sound.start, .8); this.fireT = .55; } else { this.offT = .01; } }
  // ---------- a frame
  /** before the hands are read: the car moves, and takes you with it */
  drive(dt, real) {
    if (this.net) { /* another player has the wheel */ this.game.online.tow(this, dt); return this.takes(real); }
    const s = this.move; this.fireT = Math.max(0, (this.fireT ?? 0) - dt); if (this.steers) this.pedals(real); else if (this.driven) { this.on = true; this.offT = 0; this.pilot.drive(dt); } else { if (this.on && !this.offT) this.offT = .01; this.gas = 0; this.brake = Math.min(1, this.brake + dt * 2); if (this.offT && this.speed < .5 && (this.offT += dt) > 1.2) { this.on = false; this.offT = 0; } } if (this.fireT > .15) this.gas = 0;
    const n = Math.min(6, Math.max(1, Math.ceil(dt / (!this.steers && !this.pilot?.hunting && this.root.position.distanceToSquared(this.game.body.head) > 900 ? .017 : .009)))); if (dt > 0 && (this.steers || this.driven || this.speed > .01 || Math.abs(s.px) + Math.abs(s.pz) > .02 || (this.settle -= dt) > 0 || s.on < s.n || Math.abs(s.vy) > .01)) for (let i = 0; i < n; i++) { s.step(dt / n, this.gas, this.steers || this.driven || this.speed > .2 ? this.brake : 0, this.steer); this.walls(); } if (!this.steers && !this.driven && this.speed <= .01) s.u = 0; this.tyres(dt);
    if (s.shifted) { s.shifted = false; if (this.steers) this.sound('car-shift', .35); } if (s.landed) { this.sound('car-knock', .35 + s.landed * .6, .8); this.shake(.3 + s.landed * .7, 60); this.crewJolt(s.landed * 6); s.landed = 0; } this.place(dt); this.takes(real);
  }
  /** you go where the car goes */
  takes(real) {
    if (this.seated) { this.seat.carry(real); this.game.body.yaw = Math.atan2(this.root.matrixWorld.elements[8], this.root.matrixWorld.elements[10]); this.getOut(); }
  }
  shake(p, ms) { if (this.seated) for (const h of Object.values(this.game.hands)) h.input.buzz(p * (h.held?.helm ? 1 : .5), ms); }
  /** triggers are the pedals, and either stick does the same with one hand */
  feet(dt) {
    const { left, right } = this.game.hands, free = h => !h.held || h.held.car, t = h => free(h) && h.input.on ? clamp((h.input.trigger.v - .06) / .88) : 0, busy = h => h.near && !h.near.item?.car || h.busy; let g = busy(right) && !right.held ? 0 : t(right), b = busy(left) && !left.held ? 0 : t(left); for (const h of [left, right]) if (h.input.on && free(h) && Math.abs(h.input.y) > Math.abs(h.input.x)) { g = Math.max(g, -h.input.y); b = Math.max(b, h.input.y); }
    const stop = this.game.garage.entry.holds(this); if (stop) { g = 0; b = stop; } this.press(g, b, dt); return g;
  }
  /** pedals ask for (g, b); the engine and the brakes follow a little later */
  press(g, b, dt) { this.gas += (g - this.gas) * ease(12, dt); this.brake += (b - this.brake) * ease(18, dt); if (this.gas < .004) this.gas = 0; if (this.brake < .004) this.brake = 0; }
  /** the dark patch, the boxes, and which way it is going */
  placed() { const s = this.move, r = this.root; r.updateMatrixWorld(true); this.inv.copy(r.matrixWorld).invert(); this.vel.set(-Math.sin(s.way) * s.u, 0, -Math.cos(s.way) * s.u); const g = this.lot.height(s.x, s.z); this.blob.position.set(s.x, g + .012, s.z); this.blob.quaternion.setFromEuler(E.set(Math.atan(s.drop[4] ?? 0), s.yaw, 0)); this.blob.material.opacity = clamp(1 - (s.y - g) * 2); this.follow(); }
  follow() { for (const b of this.shell) { if (b.door) { const n = b.door === 'gate' ? this.bed.node : this.doors[b.door].node; n.updateMatrixWorld(); V.copy(b.pos).sub(n.position).applyMatrix4(n.matrixWorld); n.getWorldQuaternion(Q); } else { V.copy(b.pos).applyMatrix4(this.root.matrixWorld); Q.copy(this.root.quaternion); } b.b.setNextKinematicTranslation(V); b.b.setNextKinematicRotation(Q); } }
  walls() { const s = this.move, h = this.lot.meet(s.x, s.z, s.yaw, this.spec.half); if (!h) return; const hit = s.bump(h.nx, h.nz, h.d, h.px, h.pz); if (hit > .8 && this.game.time > (this.quiet.wall ?? 0)) { this.quiet.wall = this.game.time + .25; this.game.sound.play('car-crash', V.set(h.px, .6, h.pz), clamp(hit * .11, .12, 1), 1.12 - clamp(hit / 60, 0, .2), 2.5); this.shake(clamp(hit * .12, .2, 1), 90); this.crewJolt(hit); this.wrecked(hit, h); if (hit > 3) for (let i = 0; i < 3; i++) this.game.fx.impact({ point: V.set(h.px, .4 + i * .14, h.pz).clone(), normal: W.set(h.nx, .2, h.nz).clone() }, 'steel'); } }
  /** and from the end of the street an even lighter one */
  tiny(g) { const m = this.speck = new THREE.Mesh(g, fading(this.far.material)); m.onBeforeRender = () => { m.material.seen.value = this.thin * this.mix; }; this.thin = this.mix = 1; m.visible = false; m.frustumCulled = this.far.frustumCulled; this.root.add(m); }
  /** seen from far away it is one light shape. whole = it has to be the real thing */
  seen(whole) {
    const H = this.game.body.head, near = H.distanceTo(this.root.position), r = this.root, far = !whole && !this.seated && near > (this.isFar ? 7.4 : 8.4) * (this.light ?? 1); r.visible = this.seated || near < reach('car') && (H.z > 5 || this.lot.seen(H, r.position, 2.6)); this.blob.visible = r.visible; const sh = this.parts.shade; sh.visible = near < 7 && H.z > 4;
    /* the light shape fills up over the real one, or thins out in front of it */ const now = this.game.time, t = clamp((now - (this.swapT ?? -9)) / SIGHT.car.fade, 0, 1), part = far ? t : 1 - t, plain = far && t >= 1; if (far !== this.isFar) { this.isFar = far; this.swapT = r.visible && near < 12 ? now : -9; }
    else { this.far.visible = part > 0; const M = this.far.material; if (part > 0 && part < 1) { if (!M.seen) { this.coat_ = M; this.far.material = fading(M); } this.far.material.seen.value = part; } else if (M.seen) this.far.material = this.coat_; }
    if (plain !== this.isPlain) { this.isPlain = plain; for (const o of this.fine) o.visible = !plain; for (const w of this.wheels) { w.children[0].visible = !plain; w.children[1].visible = plain; } } if (far) { const w = near < 34 * (this.light ?? 1); if (w !== this.wheels[0].visible) for (const q of this.wheels) q.visible = w; } else if (!this.wheels[0].visible) for (const q of this.wheels) q.visible = true; if (this.speck) { const s = this.speck, q = plain && near > (this.small ? 50 : 54); if (q !== !!this.small) { this.small = q; this.smallT = now; } const k = clamp((now - (this.smallT ?? -9)) / SIGHT.car.fade, 0, 1); this.mix = q ? k : 1 - k; this.thin = clamp((reach('car') - near) / SIGHT.car.soft, 0, 1); s.visible = this.mix > 0; if (q && k >= 1) this.far.visible = false; } if (!far && this.wheel?.root && !whole) this.wheel.root.visible = this.seated || near < 5; return near;
  }
  // ---------- bullets
  /** where a shot meets the metal, or null */
  cast(from, dir, far) {
    V.setFromMatrixPosition(this.root.matrixWorld); V.y += .8; const t = C.subVectors(V, from).dot(dir), miss = C.addScaledVector(dir, -t).length(); if (miss > this.spec.reach || t < -this.spec.reach || t - this.spec.reach > far) return null; const R = this.ray ??= new THREE.Raycaster(); R.ray.origin.copy(from); R.ray.direction.copy(dir); R.far = far; R.near = 0; const h = R.intersectObjects(this.metal, false)[0], w = this.tyreAt(from, dir, h?.distance ?? far); if (w) return w; if (!h) return null; return { t: h.distance, point: h.point, normal: h.normal.clone().transformDirection(h.object.matrixWorld), what: { kind: 'steel', car: true, hit: q => { this.ping(q); this.mark(this.dents, q.point, q.normal, .034); this.pilot?.attacked(1); } } };
  }
  // ---------- tyres
  /** a shot against a wheel: the rim rings, the rubber lets go */
  tyreAt(from, dir, far) {
    const o = V.copy(from).applyMatrix4(this.inv), d = W.copy(dir).transformDirection(this.inv); let best = null; const [wide, rim] = this.spec.tyre; for (let i = 0; i < this.wheels.length; i++) {
      const c = this.hub(i), x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, r = this.spec.wheel, a = d.y * d.y + d.z * d.z, b = y * d.y + z * d.z, q = b * b - a * (y * y + z * z - r * r); if (q <= 0) continue; const t0 = (-b - Math.sqrt(q)) / a, x0 = x + d.x * t0; let t = t0, tread = Math.abs(x0) < wide; if (!tread) { t = ((Math.sign(x) * wide) - x) / (d.x || 1e-9); const yy = y + d.y * t, zz = z + d.z * t; if (yy * yy + zz * zz > r * r) continue; tread = yy * yy + zz * zz > rim * rim; } if (t < 0 || t > (best?.t ?? far)) continue; best = { t, i, tread, side: Math.abs(x0) < wide ? 0 : Math.sign(x) }; }
    if (!best) return null; const point = from.clone().addScaledVector(dir, best.t), normal = best.side ? new THREE.Vector3(best.side, 0, 0).transformDirection(this.root.matrixWorld) : dir.clone().negate(); return { t: best.t, point, normal, what: { kind: best.tread ? 'tyre' : 'steel', car: true, wheel: best.i, hit: h => { if (best.tread) this.burst(best.i, h.point); else this.ping(h); this.pilot?.attacked(1); } } };
  }
  burst(i, at) {
    const S = this.game.sound, p = (at ?? this.wheels[i].getWorldPosition(new THREE.Vector3())).clone(); if (this.flats[i]) { S.play('punch-body', p, .3, 1.6, 1.4); return; } this.flats[i] = 1; this.settle = 3; S.play('tyre-pop', p, 1, .94 + Math.random() * .12, 2.6); this.shake(.7, 90); if (this.wheels.length > 2) this.move.vr += this.wheels[i].userData.right ? -.35 : .35; else this.move.vl += (Math.random() < .5 ? -1 : 1) * .8; this.dash?.say('Flat tyre');
    for (let k = 0; k < 9; k++) this.game.fx.smoke(p, W.set(Math.random() - .5, Math.random() * .5, Math.random() - .5).multiplyScalar(2.4).add(this.vel), .35 + Math.random() * .4, .07, .35, .1, { drag: 3, g: -.1, c: [.5, .5, .49] });
  }
  /** air going out, and a wheel that flaps round on what is left of its tyre */
  tyres(dt) {
    const F = this.move.flat, sp = this.speed; for (let i = 0; i < this.wheels.length; i++) { if (!this.flats[i]) continue; F[i] += (1 - F[i]) * ease(3.2, dt); if (sp < .5 || this.move.on < 1) continue; const n = Math.floor(this.move.spin / 3.1416 + i * .27); if (n === (this.flap ??= [0, 0, 0, 0])[i]) continue; this.flap[i] = n; const at = C.copy(this.hub(i)).setY(.12).applyMatrix4(this.root.matrixWorld); if (this.game.body.head.distanceTo(at) > 30) continue; this.game.sound.play('tyre-flap', at, clamp(.16 + sp * .035, 0, .6), .8 + sp * .025, 1.8); this.shake(.12 + sp * .012, 24);
      if (sp > 5) for (let k = 0; k < 3; k++) this.game.fx.puff({ p: at, v: W.copy(this.vel).multiplyScalar(.35 + Math.random() * .3).add(A.set(Math.random() - .5, .6 + Math.random(), Math.random() - .5)), dir: W, life: .18 + Math.random() * .25, s0: .006, c: [1, .62, .24], glow: 3.4, solid: 0, kind: 3, g: 9, drag: 1.4 }); }
  }
  /** something blew up close by */
  rock(p, k) { if (k < .08) return; this.settle = 3; const s = this.move, l = A.copy(p).applyMatrix4(this.inv); s.vy += 1.6 * k; s.vr += clamp(-l.x, -1, 1) * 1.6 * k; s.vp += clamp(l.z / 2.4, -1, 1) * -1.1 * k; D.subVectors(this.root.position, p).setY(0).normalize(); s.knock(D.x * 2.6 * k, D.z * 2.6 * k, p.x, p.z); this.sound('car-knock', .5 + .5 * k, .8); this.shake(1, 160); this.crewJolt(8 * k); this.wrecked(9 * k, null); this.wheels.forEach((w, i) => { if (w.getWorldPosition(C).distanceTo(p) < 2.1 && Math.random() < k * 1.1) this.burst(i); }); this.pilot?.attacked(2); }
  ping(h) { this.game.sound.play('hit-steel', h.point, .5, .72, 2.4); this.game.fx.impact(h, 'steel'); }
  pierce() {}
  // ---------- people
  people(dt) {
    const s = this.move, P = this.game.people, half = this.spec.half; if (!P || dt <= 0) return; const sp = this.speed; for (const p of P.on) {
      if (p.net) continue; if (p.pos.z < 4 && sp < .1) continue; A.set(p.pos.x, .5, p.pos.z).applyMatrix4(this.inv); const hx = half[0] + .24, hz = half[1] + .24, in_ = Math.abs(A.x) < hx && Math.abs(A.z) < hz;
      if (!p.up) { continue; } if (!in_) { /* here it comes */ if (sp > 3.4 && settings.fear) { C.set(p.pos.x - s.x, 0, p.pos.z - s.z); const t = C.dot(this.vel) / (sp * sp), off = Math.hypot(C.x - this.vel.x * t, C.z - this.vel.z * t); if (t > 0 && t < 1.7 && off < 2.1 && this.game.time > (p.carT ?? 0)) { p.carT = this.game.time + 2.6; V.set(s.x, 1, s.z); if (!p.nerve.scared) p.startle(V.clone(), .95); p.threat = (p.threatV ??= v3()).copy(V); p.nerve.run(); } } continue; }
      if (sp > 2.3) { this.mow(p, sp); continue; } const ox = hx - Math.abs(A.x), oz = hz - Math.abs(A.z); C.set(ox < oz ? Math.sign(A.x) * ox : 0, 0, ox < oz ? 0 : Math.sign(A.z) * oz).applyQuaternion(this.root.quaternion).setY(0); p.pos.add(C); if (sp > .3) { p.shove.addScaledVector(C.normalize(), sp * .9 * Math.min(1, dt * 20)); if (this.game.time > (p.carT ?? 0)) { p.carT = this.game.time + 1.5; P.voice.say(p, 'gasp', .6); } }
    }
  }
  /** hit by a moving car */
  mow(p, sp) {
    const P = this.game.people, dir = D.copy(this.vel).normalize(); if (this.steers) P.witness.report('car', p); P.voice.say(p, sp > 5 ? 'hurt' : 'oof', 1); p.shove.copy(this.vel).multiplyScalar(.8).setY(0); if (sp > 7.5) knockOut(p); else p.fall('trip'); for (const q of p.rag.parts) { const low = clamp((1.1 - p.fig.wp[q.bone].y) / 1.1), k = sp * (.72 + .42 * low); q.b.setLinvel({ x: dir.x * k + (Math.random() - .5), y: sp * .15 * (1 - low) + .5, z: dir.z * k + (Math.random() - .5) }, true); } if (p.hp !== undefined && sp > 13) p.hp -= .5;
    this.game.sound.play('car-knock', p.fig.wp[0], clamp(.35 + sp * .06), 1, 2.4); this.shake(clamp(sp * .1, .2, .9), 70); this.move.u *= .965;
  }
  // ---------- what you hear
  noise(dt, real) {
    const S = this.game.sound, s = this.move, H = this.game.body.head, sp = this.speed, near = H.distanceTo(this.root.position) < 45, want = this.on && this.fireT < .28 && near, L = this.loops ??= {}, at = C.set(0, .7, -this.spec.sound.at).applyMatrix4(this.root.matrixWorld), keep = (id, name, on, g, r, p = at, nr = 2.2) => { if (on && !L[id]) L[id] = S.loop(name, nr); if (L[id]) { if (!on) { L[id].stop(); L[id] = null; } else L[id].set(g, r, p); } };
    const E = this.spec.sound, REF = E.ref, f = clamp(s.rpm, REF[0] * .92, REF[2] * 1.11), k = f < REF[1] ? smooth(REF[0] * 1.18, REF[1] * .92, f) : 1 + smooth(REF[1] * 1.08, REF[2] * .93, f), vol = E.gain * (.26 + .3 * (s.load ?? 0) + .16 * smooth(REF[0] * 2, REF[2], f)) * (this.seated ? .72 : 1); for (let i = 0; i < 3; i++) { const w = Math.max(0, 1 - Math.abs(k - i)); keep('e' + i, E.name + '-' + i, want, Math.sqrt(w) * vol, f / REF[i]); }
    const go = near && sp > .4; keep('tyre', 'car-tyre', go, smooth(.5, 18, sp) * .5 * (s.on / s.n), .7 + sp * .03, V.set(0, .2, .3).applyMatrix4(this.root.matrixWorld).clone()); keep('wind', 'car-wind', near && this.seated && sp > 5, smooth(5, 25, sp) * (.12 + .4 * this.open), .8 + sp * .02, H); keep('skid', 'car-skid', near && s.squeal > .04, s.squeal * .62, .86 + s.squeal * .22 + sp * .004, V.set(0, .1, .9).applyMatrix4(this.root.matrixWorld).clone()); keep('horn', 'car-horn', !!(this.seated ? this.helm?.honk : this.honk > 0), .8, 1); this.honk = Math.max(0, (this.honk ?? 0) - dt); keep('pane', 'car-window', this.hum > 0, .3, 1, V.set(-.7, .7, -.2).applyMatrix4(this.root.matrixWorld).clone(), .8);
    if (this.seated && s.squeal > .35 && (this.rub = (this.rub ?? 0) - real) < 0) { this.rub = .05; this.shake(.1 + s.squeal * .16, 40); }
  }
  smoke(dt) { const s = this.move; if (s.squeal < .42 || s.on < 1 || (this.smT = (this.smT ?? 0) - dt) > 0) return; this.smT = .03; const n = this.wheels.length / 2, i = (Math.random() < .8 ? n : 0) + (Math.random() * n | 0); V.copy(this.hub(i)).setY(.14).applyMatrix4(this.root.matrixWorld); this.game.fx.smoke(V, W.copy(this.vel).multiplyScalar(.25).add(A.set(Math.random() - .5, .5, Math.random() - .5)), .7 + Math.random() * .7, .25, 1.1 + s.squeal, .05 + .09 * s.squeal, { drag: 1.6, g: -.25 }); }
  // ---------- walking around it
  /** people walk round it */
  round(p, w) { if (w.lengthSq() < .01) return; A.set(p.x, .5, p.z).applyMatrix4(this.inv); if (Math.abs(A.x) > this.spec.half[0] + .75 || Math.abs(A.z) > this.spec.half[1] + .7) return; C.copy(p).sub(this.root.position).setY(0).normalize(); const sp = w.length(), d = -w.dot(C); if (d > 0) { w.addScaledVector(C, d); w.addScaledVector(D.set(-C.z, 0, C.x), d * .9).setLength(sp); } }
  /** pushes p out of the box around it, straight away or a step at a time */
  shove(p, hx, hz) { const s = this.move, ox = hx - Math.abs(A.x), oz = hz - Math.abs(A.z); C.set(ox < oz ? Math.sign(A.x) * ox : 0, 0, ox < oz ? 0 : Math.sign(A.z) * oz); const c = Math.cos(s.yaw), n = Math.sin(s.yaw); p.x += C.x * c + C.z * n; p.z += -C.x * n + C.z * c; }
  /** where p is in the box around it, or null */
  inside(p, more = .2) { const [x, z] = this.spec.half; A.set(p.x, .5, p.z).applyMatrix4(this.place_); A.y = 0; return Math.abs(A.x) > x + more || Math.abs(A.z) > z + more ? null : A; }
  keep() { return false; }
}
const E = new THREE.Euler(0, 0, 0, 'YXZ');
