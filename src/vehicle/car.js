// The car itself: put together from its parts, driven, shot at, sat in. How it moves is in handling.js, what hands do to it in fixtures.js.
import * as THREE from 'three';
import { Handling, CAR } from './handling.js';
import { Wheel, Door } from './fixtures.js';
import { Seat, EYE } from './seat.js';
import { Dash } from './dash.js';
import { LAMP, carMaterial, weaponMaterial } from '../weapons/material.js';
import { knockOut } from '../people/blow.js';
import { settings } from '../core/settings.js';
import { clamp, ease, smooth } from '../core/spring.js';

const v3 = () => new THREE.Vector3(), [V, W, A, C, D] = [v3(), v3(), v3(), v3(), v3()], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
// the solid shell other things bump into: [size, centre, which part it moves with]
const SHELL = [[[1.86, .58, 1.6], [0, .6, -1.6]], [[1.86, .66, 1.36], [0, .64, 1.7]], [[1.2, .1, 1.3], [0, 1.56, .2]], [[1.7, .08, 2], [0, .24, .1]], [[1.1, .14, .54], [0, .46, .09]], [[1.24, .5, .16], [0, .8, .55]], [[.08, .62, 1.2], [-.9, .62, -.1], 'L'], [[.08, .62, 1.2], [.9, .62, -.1], 'R']];
export class Car {
  /** look: { paint, name, at: where it is parked } */
  constructor(game, lot, look = {}) {
    this.game = game; this.lot = lot; this.label = look.name ?? 'SOLANO'; this.parking = look.at ?? lot.parking; this.crew = [null, null]; this.lamp = look.paint ? { value: 0 } : LAMP; const m = game.assets.make('coupe'), P = this.parts = m.parts; this.root = m.root; this.inv = new THREE.Matrix4(); game.scene.add(this.root); this.move = new Handling((x, z) => lot.height(x, z)); this.vel = v3();
    const glass = new THREE.MeshStandardMaterial({ color: '#20262a', roughness: .04, metalness: 0, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }); for (const k of ['glass', 'windowL', 'windowR']) { P[k].material = glass; P[k].castShadow = P[k].receiveShadow = false; P[k].renderOrder = 3; }
    const sh = P.shade; sh.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); sh.receiveShadow = false; for (const k of ['body', 'doorL', 'doorR', 'wheel']) P[k].castShadow = false; sh.castShadow = true;
    if (look.paint) { const w = weaponMaterial(), mine = carMaterial(look.paint, this.lamp); this.root.traverse(o => { if (o.material === w) o.material = mine; }); }
    // four wheels from one
    this.wheels = [0, 1, 2, 3].map(i => { const g = new THREE.Group(), w = P.wheel.clone(); w.visible = true; g.position.copy(m.at['wheel' + i]); g.userData.y = g.position.y; g.userData.right = g.position.x > 0; g.add(w); this.root.add(g); return g; }); P.wheel.removeFromParent();
    // doors and windows
    this.doors = {}; this.panes = {}; this.root.updateMatrixWorld(true); const ray = new THREE.Raycaster(), at = (x, y, z, dir) => { ray.set(V.set(x, y, z), W.set(dir, 0, 0)); return ray; };
    for (const s of ['L', 'R']) { const n = P['door' + s], k = s === 'L' ? -1 : 1, d = this.doors[s] = new Door(this, s, n); d.parked.car = true; const out = at(k * 2, .735, .33, -k).intersectObject(n, false)[0]?.point, inn = at(0, .8, -.02, k).intersectObject(n, false)[0]?.point; d.mount((out ?? V.set(k * .95, .735, .33)).clone().sub(n.position), (inn ?? V.set(k * .68, .8, -.02)).clone().sub(n.position)); n.attach(P['window' + s]); this.panes[s] = { node: P['window' + s], y0: P['window' + s].position.y, down: 0, want: 0, gone: false }; }
    this.wheel = new Wheel(this, m.at.steer); this.seat = new Seat(this); this.dash = new Dash(this); this.pressed = {}; this.gas = this.brake = 0; this.on = false; this.offT = 0; this.quiet = {};
    // what it is to the world: boxes, moved along with it. Bullets look at the real shape instead
    this.what = { kind: 'steel', shell: true, hit: h => this.ping(h) }; this.shell = SHELL.map(([size, pos, door]) => ({ b: game.physics.mover(size, this.what), pos: new THREE.Vector3(...pos), door })); this.marks(); this.shadow();
    this.home(); 
  }
  get seated() { return this.seat.in; }
  get half() { return CAR.half; }
  /** is this place on the ground under the car, or right against it? */
  over(p) { V.copy(p).setY(.5).applyMatrix4(this.inv); return Math.abs(V.x) < CAR.half[0] + .25 && Math.abs(V.z) < CAR.half[1] + .25; }
  get speed() { return Math.abs(this.move.u); }
  /** somebody of the game's own at the wheel */
  get driven() { return !!this.pilot?.on && !this.seated; }
  marks() {
    const pic = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, r = Math.random, make = (t, o) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, ...o }), 24); m.count = 0; m.next = 0; m.frustumCulled = false; m.renderOrder = 4; this.root.add(m); return m; };
    this.cracks = make(pic(x => { x.translate(64, 64); x.lineCap = 'round'; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + r() * .3, d = 5; x.strokeStyle = `rgba(238,244,248,${.5 + r() * .4})`; x.lineWidth = .7 + r(); x.beginPath(); x.moveTo(Math.cos(a) * d, Math.sin(a) * d); const e = 26 + r() * 34; while (d < e) { d += 6 + r() * 7; a += (r() - .5) * .3; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.stroke(); } for (const d of [11, 19, 30]) for (let i = 0; i < 9; i++) if (r() < .7) { const a = i / 9 * 6.28, b = a + .6; x.strokeStyle = 'rgba(238,244,248,.4)'; x.lineWidth = .8; x.beginPath(); x.moveTo(Math.cos(a) * d, Math.sin(a) * d); x.lineTo(Math.cos(b) * d, Math.sin(b) * d); x.stroke(); } const g = x.createRadialGradient(0, 0, 2, 0, 0, 12); g.addColorStop(0, 'rgba(10,12,14,.95)'); g.addColorStop(.35, 'rgba(240,246,250,.9)'); g.addColorStop(1, 'rgba(240,246,250,0)'); x.fillStyle = g; x.fillRect(-14, -14, 28, 28); }));
    this.dents = make(pic(x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 60); g.addColorStop(0, 'rgba(6,6,7,1)'); g.addColorStop(.26, 'rgba(12,12,13,1)'); g.addColorStop(.34, 'rgba(196,200,204,.95)'); g.addColorStop(.52, 'rgba(120,122,126,.6)'); g.addColorStop(.75, 'rgba(20,20,22,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  }
  /** a dark patch under the car, wherever the sun's own shadow does not reach */
  shadow() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(7px)'; x.fillStyle = 'rgba(0,0,0,.72)'; x.beginPath(); x.roundRect(13, 11, 38, 106, 10); x.fill(); const m = this.blob = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 1; this.game.scene.add(m); }
  mark(set, p, n, size) { Q.setFromUnitVectors(Z, D.copy(n).transformDirection(this.inv)); V.copy(p).applyMatrix4(this.inv).addScaledVector(D, .002); set.setMatrixAt(set.next, M.compose(V, Q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.random() * 6.28)), W.setScalar(size))); set.next = (set.next + 1) % 24; set.count = Math.max(set.count, set.next || 24); set.instanceMatrix.needsUpdate = true; }
  /** back to its parking place, as new */
  home() { const p = this.parking; this.move.put(p.x, p.z, p.yaw); this.move.flat.fill(0); this.flats = [0, 0, 0, 0]; this.gas = this.brake = 0; this.wheel.turn = 0; this.settle = 0; for (const s in this.doors) { const d = this.doors[s]; d.a = d.v = 0; d.shut = true; d.auto = null; const w = this.panes[s]; w.gone = false; w.down = w.want = 0; w.node.visible = true; } this.cracks.count = this.cracks.next = this.dents.count = this.dents.next = 0; this.place(0); this.place(0); }
  sat(on) { if (on) { this.on = true; this.offT = 0; this.dash.wake(); this.sound('car-start', .8); this.fireT = .55; for (const s of ['left', 'right']) this.zoneOff(s); } else { this.offT = .01; } }
  zoneOff(s) { for (const d of Object.values(this.doors)) d.zone[s] = 0; }
  sound(n, g = 1, r = 1, near = 2) { this.game.sound.play(n, V.set(0, .8, -1).applyMatrix4(this.root.matrixWorld), g, r, near); }
  // ---------- a frame
  /** before the hands are read: the car moves, and takes you with it */
  drive(dt, real) {
    const s = this.move; this.fireT = Math.max(0, (this.fireT ?? 0) - dt); if (this.seated) this.pedals(real); else if (this.driven) { this.on = true; this.offT = 0; this.pilot.drive(dt); } else { if (this.on && !this.offT) this.offT = .01; this.gas = 0; this.brake = Math.min(1, this.brake + dt * 2); if (this.offT && this.speed < .5 && (this.offT += dt) > 1.2) { this.on = false; this.offT = 0; } } if (this.fireT > .15) this.gas = 0;
    const n = Math.min(6, Math.max(1, Math.ceil(dt / .009))); if (dt > 0 && (this.seated || this.driven || this.speed > .01 || Math.abs(s.px) + Math.abs(s.pz) > .02 || (this.settle -= dt) > 0 || s.on < 4 || Math.abs(s.vy) > .01)) for (let i = 0; i < n; i++) { s.step(dt / n, this.gas, this.seated || this.driven || this.speed > .2 ? this.brake : 0, this.wheel.turn); this.walls(); } if (!this.seated && !this.driven && this.speed <= .01) s.u = 0; this.tyres(dt);
    if (s.shifted) { s.shifted = false; if (this.seated) this.sound('car-shift', .35); } if (s.landed) { this.sound('car-knock', .35 + s.landed * .6, .8); this.shake(.3 + s.landed * .7, 60); s.landed = 0; } this.place(dt); if (this.seated) { this.seat.carry(real); this.game.body.yaw = Math.atan2(this.root.matrixWorld.elements[8], this.root.matrixWorld.elements[10]); this.getOut(); }
  }
  shake(p, ms) { if (this.seated) for (const h of Object.values(this.game.hands)) h.input.buzz(p * (h.held === this.wheel ? 1 : .5), ms); }
  /** triggers are the pedals, and either stick does the same with one hand */
  pedals(dt) {
    const { left, right } = this.game.hands, free = h => !h.held || h.held.car, t = h => free(h) && h.input.on ? clamp((h.input.trigger.v - .06) / .88) : 0, busy = h => h.near || h.busy; let g = busy(right) && !right.held ? 0 : t(right), b = busy(left) && !left.held ? 0 : t(left); for (const h of [left, right]) if (h.input.on && free(h) && Math.abs(h.input.y) > Math.abs(h.input.x)) { g = Math.max(g, -h.input.y); b = Math.max(b, h.input.y); }
    const stop = this.game.garage.entry.holds(this); if (stop) { g = 0; b = stop; } if (g > .3 && this.speed > .5) for (const d of Object.values(this.doors)) if (d.a > .05 && !d.held_ && d.auto == null) d.swing(0);      // driving off shuts the doors
    this.gas += (g - this.gas) * ease(12, dt); this.brake += (b - this.brake) * ease(18, dt); if (this.gas < .004) this.gas = 0; if (this.brake < .004) this.brake = 0;
  }
  /** standing still, a door open: the left stick toward it steps out */
  getOut() { if (this.speed > .6 || this.seat.job) return; const i = this.game.hands.left.input; if (!i.on || Math.abs(i.x) < .7 || Math.abs(i.x) < Math.abs(i.y) * 1.6) { this.armed = true; return; } const sd = Math.sign(i.x), d = this.doors[sd < 0 ? 'L' : 'R']; if (d.a > .35 && this.armed) { this.armed = false; this.seat.leave(sd); } else if (this.armed) { this.armed = false; this.dash.say('Press A to get out'); } }
  place(dt) {
    const s = this.move, r = this.root; r.position.set(s.x, s.y, s.z); r.quaternion.setFromEuler(E.set(s.pitch, s.yaw, s.roll)); this.wheels.forEach((g, i) => { g.position.y = g.userData.y + s.drop[i]; g.rotation.set(0, i < 2 ? s.turn ?? 0 : 0, 0); const w = g.children[0]; w.rotation.set(g.userData.right ? s.spin : -s.spin, g.userData.right ? Math.PI : 0, 0, 'YXZ'); }); r.updateMatrixWorld(true); this.inv.copy(r.matrixWorld).invert(); this.vel.set(-Math.sin(s.way) * s.u, 0, -Math.cos(s.way) * s.u);
    const g = this.lot.height(s.x, s.z); this.blob.position.set(s.x, g + .012, s.z); this.blob.quaternion.setFromEuler(E.set(Math.atan(s.drop[4] ?? 0), s.yaw, 0)); this.blob.material.opacity = clamp(1 - (s.y - g) * 2); this.follow();
  }
  follow() { for (const b of this.shell) { if (b.door) { const n = this.doors[b.door].node; n.updateMatrixWorld(); V.copy(b.pos).sub(n.position).applyMatrix4(n.matrixWorld); n.getWorldQuaternion(Q); } else { V.copy(b.pos).applyMatrix4(this.root.matrixWorld); Q.copy(this.root.quaternion); } b.b.setNextKinematicTranslation(V); b.b.setNextKinematicRotation(Q); } }
  walls() { const s = this.move, h = this.lot.meet(s.x, s.z, s.yaw, CAR.half); if (!h) return; const hit = s.bump(h.nx, h.nz, h.d, h.px, h.pz); if (hit > .8 && this.game.time > (this.quiet.wall ?? 0)) { this.quiet.wall = this.game.time + .25; this.game.sound.play('car-crash', V.set(h.px, .6, h.pz), clamp(hit * .11, .12, 1), 1.12 - clamp(hit / 60, 0, .2), 2.5); this.shake(clamp(hit * .12, .2, 1), 90); if (hit > 3) for (let i = 0; i < 3; i++) this.game.fx.impact({ point: V.set(h.px, .4 + i * .14, h.pz).clone(), normal: W.set(h.nx, .2, h.nz).clone() }, 'steel'); } }
  /** after the hands: doors, windows, people, noise */
  update(dt, real) {
    if (this.seated) this.root.updateMatrixWorld(); this.windows(dt); this.people(dt); this.noise(dt, real); this.smoke(dt); if (this.seated || this.lamp === LAMP) this.dash.update(real); this.seat.update(real); this.lamp.value = this.on && this.brake > .08 ? 1.6 : 0;
    const H = this.game.body.head, near = H.distanceTo(this.root.position); this.root.visible = this.seated || H.z > 5 || this.lot.seen(H, this.root.position, 2.6); this.parts.shade.castShadow = near < 7 && H.z > 4; this.blob.visible = this.root.visible;
  }
  // ---------- windows
  windows(dt) {
    for (const s in this.panes) { const w = this.panes[s], d = Math.sign(w.want - w.down) * Math.min(Math.abs(w.want - w.down), dt * .42); w.down += d; w.node.position.y = w.y0 - w.down * .47; w.node.visible = !w.gone && w.down < .99; if (d && !w.gone) this.hum = .1; } this.hum = Math.max(0, (this.hum ?? 0) - dt);
    if (!this.seated) return; const n = this.doors.L.node; for (const h of Object.values(this.game.hands)) { if (h.held || !h.input.on) { this.pressed[h.side] = null; continue; } const t = n.worldToLocal(h.model.jointWorld('index-finger-tip', V)).add(n.position); const x = t.x + .645, y = t.y - .648, over = Math.abs(x) < .05 && y < .09 && y > -.05 && t.z > -.31 && t.z < -.12; if (!over) { this.pressed[h.side] = null; continue; } h.busy = true; const k = Math.min(2, Math.max(0, Math.floor((t.z + .2775) / .045))); if (y < .012 && this.pressed[h.side] == null) { this.pressed[h.side] = k; h.input.buzz(.35, 18); this.game.sound.play('switch', V.copy(h.palm), .4); const L = k === 0 ? ['L'] : k === 1 ? ['R'] : ['L', 'R'], open = L.some(q => this.panes[q].want < .5); for (const q of L) this.panes[q].want = open ? 1 : 0; } else if (y > .03) this.pressed[h.side] = null; }
  }
  shatter(s) { const w = this.panes[s]; if (w.gone) return; w.gone = true; w.node.visible = false; const n = this.doors[s].node, g = w.node.geometry.attributes.position; n.updateMatrixWorld(true); for (let i = 0; i < 46; i++) { V.fromBufferAttribute(g, Math.random() * g.count | 0).applyMatrix4(w.node.matrixWorld); this.game.fx.puff({ p: V, v: W.set(Math.random() - .5, Math.random() * .7, Math.random() - .5).multiplyScalar(2.2).add(this.vel), dir: W, life: .4 + Math.random() * .35, s0: .005 + Math.random() * .004, c: [.82, .92, .95], glow: .8, solid: .5, kind: 3, g: 9, drag: .6 }); } this.game.sound.play('car-glass', w.node.getWorldPosition(V), .95, 1, 2.2); this.shake(.4, 50); }
  // ---------- bullets
  /** where a shot meets the metal, or null */
  cast(from, dir, far) {
    V.setFromMatrixPosition(this.root.matrixWorld); V.y += .8; const t = C.subVectors(V, from).dot(dir), miss = C.addScaledVector(dir, -t).length(); if (miss > 2.75 || t < -2.75 || t - 2.75 > far) return null; const R = this.ray ??= new THREE.Raycaster(); R.ray.origin.copy(from); R.ray.direction.copy(dir); R.far = far; R.near = 0; const P = this.parts, h = R.intersectObjects([P.body, P.doorL, P.doorR], false)[0], w = this.tyreAt(from, dir, h?.distance ?? far); if (w) return w; if (!h) return null; return { t: h.distance, point: h.point, normal: h.normal.clone().transformDirection(h.object.matrixWorld), what: { kind: 'steel', car: true, hit: q => { this.ping(q); this.mark(this.dents, q.point, q.normal, .034); this.pilot?.attacked(1); } } };
  }
  // ---------- tyres
  /** a shot against a wheel: the rim rings, the rubber lets go */
  tyreAt(from, dir, far) {
    const o = V.copy(from).applyMatrix4(this.inv), d = W.copy(dir).transformDirection(this.inv); let best = null; for (let i = 0; i < 4; i++) {
      const c = this.wheels[i].position, x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, r = CAR.wheel, a = d.y * d.y + d.z * d.z, b = y * d.y + z * d.z, q = b * b - a * (y * y + z * z - r * r); if (q <= 0) continue; const t0 = (-b - Math.sqrt(q)) / a, x0 = x + d.x * t0; let t = t0, tread = Math.abs(x0) < .105; if (!tread) { t = ((Math.sign(x) * .105) - x) / (d.x || 1e-9); const yy = y + d.y * t, zz = z + d.z * t; if (yy * yy + zz * zz > r * r) continue; tread = yy * yy + zz * zz > .235 * .235; } if (t < 0 || t > (best?.t ?? far)) continue; best = { t, i, tread, side: Math.abs(x0) < .105 ? 0 : Math.sign(x) }; }
    if (!best) return null; const point = from.clone().addScaledVector(dir, best.t), normal = best.side ? new THREE.Vector3(best.side, 0, 0).transformDirection(this.root.matrixWorld) : dir.clone().negate(); return { t: best.t, point, normal, what: { kind: best.tread ? 'tyre' : 'steel', car: true, wheel: best.i, hit: h => { if (best.tread) this.burst(best.i, h.point); else this.ping(h); this.pilot?.attacked(1); } } };
  }
  burst(i, at) {
    const S = this.game.sound, p = (at ?? this.wheels[i].getWorldPosition(new THREE.Vector3())).clone(); if (this.flats[i]) { S.play('punch-body', p, .3, 1.6, 1.4); return; } this.flats[i] = 1; this.settle = 3; S.play('tyre-pop', p, 1, .94 + Math.random() * .12, 2.6); this.shake(.7, 90); this.move.vr += (this.wheels[i].userData.right ? -.35 : .35); this.dash.say('Flat tyre');
    for (let k = 0; k < 9; k++) this.game.fx.smoke(p, W.set(Math.random() - .5, Math.random() * .5, Math.random() - .5).multiplyScalar(2.4).add(this.vel), .35 + Math.random() * .4, .07, .35, .1, { drag: 3, g: -.1, c: [.5, .5, .49] });
  }
  /** air going out, and a wheel that flaps round on what is left of its tyre */
  tyres(dt) {
    const F = this.move.flat, sp = this.speed; for (let i = 0; i < 4; i++) { if (!this.flats[i]) continue; F[i] += (1 - F[i]) * ease(3.2, dt); if (sp < .5 || this.move.on < 1) continue; const n = Math.floor(this.move.spin / 3.1416 + i * .27); if (n === (this.flap ??= [0, 0, 0, 0])[i]) continue; this.flap[i] = n; const at = C.copy(this.wheels[i].position).setY(.12).applyMatrix4(this.root.matrixWorld); if (this.game.body.head.distanceTo(at) > 30) continue; this.game.sound.play('tyre-flap', at, clamp(.16 + sp * .035, 0, .6), .8 + sp * .025, 1.8); this.shake(.12 + sp * .012, 24);
      if (sp > 5) for (let k = 0; k < 3; k++) this.game.fx.puff({ p: at, v: W.copy(this.vel).multiplyScalar(.35 + Math.random() * .3).add(A.set(Math.random() - .5, .6 + Math.random(), Math.random() - .5)), dir: W, life: .18 + Math.random() * .25, s0: .006, c: [1, .62, .24], glow: 3.4, solid: 0, kind: 3, g: 9, drag: 1.4 }); }
  }
  /** something blew up close by */
  rock(p, k) { if (k < .08) return; this.settle = 3; const s = this.move, l = A.copy(p).applyMatrix4(this.inv); s.vy += 1.6 * k; s.vr += clamp(-l.x, -1, 1) * 1.6 * k; s.vp += clamp(l.z / 2.4, -1, 1) * -1.1 * k; D.subVectors(this.root.position, p).setY(0).normalize(); s.knock(D.x * 2.6 * k, D.z * 2.6 * k, p.x, p.z); this.sound('car-knock', .5 + .5 * k, .8); this.shake(1, 160); this.wheels.forEach((w, i) => { if (w.getWorldPosition(C).distanceTo(p) < 2.1 && Math.random() < k * 1.1) this.burst(i); }); this.pilot?.attacked(2); }

  ping(h) { this.game.sound.play('hit-steel', h.point, .5, .72, 2.4); this.game.fx.impact(h, 'steel'); }
  /** every pane a shot goes through on its way: side windows burst, the others crack */
  pierce(from, dir, far) { const R = this.ray ??= new THREE.Raycaster(); V.setFromMatrixPosition(this.root.matrixWorld); if (V.distanceTo(from) > far + 3.5) return; R.ray.origin.copy(from); R.ray.direction.copy(dir); R.near = 0; R.far = far; const P = this.parts, L = []; for (const s of ['L', 'R']) { const w = this.panes[s]; if (!w.gone && w.down < .97) { const h = R.intersectObject(w.node, false)[0]; if (h && this.above(h.point)) this.shatter(s); } } for (const h of R.intersectObject(P.glass, false)) if (L.every(q => q.distanceTo(h.point) > .1)) { L.push(h.point); W.copy(h.normal).transformDirection(P.glass.matrixWorld); if (W.dot(dir) > 0) W.negate(); this.mark(this.cracks, h.point, W, .16 + Math.random() * .1); this.game.sound.play('car-glass', h.point, .3, 1.5, 1.4); } }
  above(p) { return W.copy(p).applyMatrix4(this.inv).y > .93; }
  // ---------- people
  people(dt) {
    const s = this.move, P = this.game.people; if (!P || dt <= 0) return; const sp = this.speed; for (const p of P.on) {
      if (p.pos.z < 4 && sp < .1) continue; A.set(p.pos.x, .5, p.pos.z).applyMatrix4(this.inv); const hx = CAR.half[0] + .24, hz = CAR.half[1] + .24, in_ = Math.abs(A.x) < hx && Math.abs(A.z) < hz;
      if (!p.up) { continue; } if (!in_) { /* here it comes */ if (sp > 3.4 && settings.fear) { C.set(p.pos.x - s.x, 0, p.pos.z - s.z); const t = C.dot(this.vel) / (sp * sp), off = Math.hypot(C.x - this.vel.x * t, C.z - this.vel.z * t); if (t > 0 && t < 1.7 && off < 2.1 && this.game.time > (p.carT ?? 0)) { p.carT = this.game.time + 2.6; V.set(s.x, 1, s.z); if (!p.nerve.scared) p.startle(V.clone(), .95); p.threat = (p.threatV ??= v3()).copy(V); p.nerve.run(); } } continue; }
      if (sp > 2.3) { this.mow(p, sp); continue; } const ox = hx - Math.abs(A.x), oz = hz - Math.abs(A.z); C.set(ox < oz ? Math.sign(A.x) * ox : 0, 0, ox < oz ? 0 : Math.sign(A.z) * oz).applyQuaternion(this.root.quaternion).setY(0); p.pos.add(C); if (sp > .3) { p.shove.addScaledVector(C.normalize(), sp * .9 * Math.min(1, dt * 20)); if (this.game.time > (p.carT ?? 0)) { p.carT = this.game.time + 1.5; P.voice.say(p, 'gasp', .6); } }
    }
  }
  /** hit by a moving car */
  mow(p, sp) {
    const P = this.game.people, dir = D.copy(this.vel).normalize(); P.voice.say(p, sp > 5 ? 'hurt' : 'oof', 1); p.shove.copy(this.vel).multiplyScalar(.8).setY(0); if (sp > 7.5) knockOut(p); else p.fall('trip'); for (const q of p.rag.parts) { const low = clamp((1.1 - p.fig.wp[q.bone].y) / 1.1), k = sp * (.72 + .42 * low); q.b.setLinvel({ x: dir.x * k + (Math.random() - .5), y: sp * .15 * (1 - low) + .5, z: dir.z * k + (Math.random() - .5) }, true); } if (p.hp !== undefined && sp > 13) p.hp -= .5;
    this.game.sound.play('car-knock', p.fig.wp[0], clamp(.35 + sp * .06), 1, 2.4); this.shake(clamp(sp * .1, .2, .9), 70); this.move.u *= .965;
  }
  // ---------- what you hear
  noise(dt, real) {
    const S = this.game.sound, s = this.move, H = this.game.body.head, sp = this.speed, near = H.distanceTo(this.root.position) < 45, want = this.on && this.fireT < .28 && near, L = this.loops ??= {}, at = C.set(0, .7, this.seated ? -1.3 : -1.5).applyMatrix4(this.root.matrixWorld), keep = (id, name, on, g, r, p = at, nr = 2.2) => { if (on && !L[id]) L[id] = S.loop(name, nr); if (L[id]) { if (!on) { L[id].stop(); L[id] = null; } else L[id].set(g, r, p); } };
    const REF = [760, 2500, 5400], f = clamp(s.rpm, 700, 6000), k = f < 2500 ? smooth(900, 2300, f) : 1 + smooth(2700, 5000, f), vol = (.26 + .3 * (s.load ?? 0) + .16 * smooth(1500, 5500, f)) * (this.seated ? .72 : 1); for (let i = 0; i < 3; i++) { const w = Math.max(0, 1 - Math.abs(k - i)); keep('e' + i, 'engine-' + i, want, Math.sqrt(w) * vol, f / REF[i]); }
    const go = near && sp > .4; keep('tyre', 'car-tyre', go, smooth(.5, 18, sp) * .5 * (s.on / 4), .7 + sp * .03, V.set(0, .2, .3).applyMatrix4(this.root.matrixWorld).clone()); keep('wind', 'car-wind', near && this.seated && sp > 5, smooth(5, 25, sp) * (.12 + .4 * Math.max(...['L', 'R'].map(q => this.panes[q].gone ? 1 : this.panes[q].down), this.doors.L.a > .1 ? 1 : 0)), .8 + sp * .02, H); keep('skid', 'car-skid', near && s.squeal > .04, s.squeal * .62, .86 + s.squeal * .22 + sp * .004, V.set(0, .1, .9).applyMatrix4(this.root.matrixWorld).clone()); keep('horn', 'car-horn', !!(this.seated ? this.wheel.honk : this.honk > 0), .8, 1); this.honk = Math.max(0, (this.honk ?? 0) - dt); keep('pane', 'car-window', this.hum > 0, .3, 1, V.set(-.7, .7, -.2).applyMatrix4(this.root.matrixWorld).clone(), .8);
    if (this.seated && s.squeal > .35 && (this.rub = (this.rub ?? 0) - real) < 0) { this.rub = .05; this.shake(.1 + s.squeal * .16, 40); }
  }
  smoke(dt) { const s = this.move; if (s.squeal < .42 || s.on < 2 || (this.smT = (this.smT ?? 0) - dt) > 0) return; this.smT = .03; const i = Math.random() < .8 ? 2 + (Math.random() * 2 | 0) : Math.random() * 2 | 0; V.copy(this.wheels[i].position).setY(.14).applyMatrix4(this.root.matrixWorld); this.game.fx.smoke(V, W.copy(this.vel).multiplyScalar(.25).add(A.set(Math.random() - .5, .5, Math.random() - .5)), .7 + Math.random() * .7, .25, 1.1 + s.squeal, .05 + .09 * s.squeal, { drag: 1.6, g: -.25 }); }
  // ---------- walking around it
  /** the car is in the way; walking into an open door gets you in. p is pushed out */
  block(p, moving) {
    if (this.seated) return; const s = this.move; A.set(p.x, .5, p.z).applyMatrix4(this.inv); A.y = 0; const hx = CAR.half[0] + .2, hz = CAR.half[1] + .2; if (Math.abs(A.x) > hx || Math.abs(A.z) > hz) return; const d = this.doors[A.x < 0 ? 'L' : 'R']; if (d.a > .4 && A.z > -.95 && A.z < 1.05 && (moving || Math.abs(A.x) < .8) && !this.seat.job && !this.crew[0] && !this.game.garage.entry.way) { this.seat.sit(); }
    const ox = hx - Math.abs(A.x), oz = hz - Math.abs(A.z); C.set(ox < oz ? Math.sign(A.x) * ox : 0, 0, ox < oz ? 0 : Math.sign(A.z) * oz); const c = Math.cos(s.yaw), n = Math.sin(s.yaw); p.x += C.x * c + C.z * n; p.z += -C.x * n + C.z * c;
  }
  /** people walk round it */
  round(p, w) { if (w.lengthSq() < .01) return; A.set(p.x, .5, p.z).applyMatrix4(this.inv); if (Math.abs(A.x) > 1.7 || Math.abs(A.z) > 3.1) return; C.copy(p).sub(this.root.position).setY(0).normalize(); const sp = w.length(), d = -w.dot(C); if (d > 0) { w.addScaledVector(C, d); w.addScaledVector(D.set(-C.z, 0, C.x), d * .9).setLength(sp); } }
  /** a gun you let go of in here lands on the seat next to you */
  keep(item) {
    if (!this.seated || item.car || (item.kind !== 'weapon' && item.kind !== 'melee')) return false; const S = this.spots ??= [.27, .49].map(x => ({ at: this.root, pose: new THREE.Matrix4(), x, reach: .2, item: null })), free = S.find(s => !s.item); if (!free) return false; const box = new THREE.Box3(), r = item.root; r.removeFromParent(); r.position.set(0, 0, 0); r.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)); r.updateMatrixWorld(true); box.setFromObject(r).getCenter(V); free.pose.compose(W.set(free.x - V.x, .535 - box.min.y, .06 - V.z), r.quaternion, ONE); item.park(free); this.game.sound.play('drop-rifle', this.game.body.head, .25); return true;
  }
}
