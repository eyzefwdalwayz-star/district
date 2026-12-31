// A police car and the two in it. It drives in from the end of a road where you cannot see it start, stops where you are, and goes home when it is over.
import * as THREE from 'three';
import { Car } from '../vehicle/car.js';
import { Driver } from '../vehicle/driver.js';
import { carMaterial } from '../weapons/material.js';
import { near, way, along, far } from '../vehicle/roads.js';
import { clamp } from '../core/spring.js';

const v = () => new THREE.Vector3(), [V, W, G] = [v(), v(), v()], PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), ROAD = 104.6;
/** the ends of the roads: x, z, which way the car faces */
const ENDS = [[-70.4, 79, PI], [70.5, 49, PI], [75.4, 193, 0], [-24, 190.4, -PI / 2], [22, 185.6, PI / 2], [-65.6, 170, 0], [-48, 326.4, -PI / 2], [75.4, 296, 0], [161.6, 40, PI], [252.4, 170, 0], [200, 179.6, PI / 2], [220, 30.4, -PI / 2], [-205, 326.4, -PI / 2], [-152.4, 240, PI], [-287.6, 250, 0], [252.4, 300, 0], [200, 321.6, PI / 2], [161.6, 214, PI]], AWAY = { x: 0, z: -240, yaw: 0 };
const part = p => p.x > 100 || p.z > 200 || p.x < -78 ? 'out' : p.z < 86 && p.x < 43.4 && p.x > -31 ? 'lot' : p.z > 181 || p.z > 154 && p.x < 62 && p.x > -57 ? 'vine' : p.x > 64 ? 'ave' : p.x < -61 || p.x < -46 && (p.z < 95 || p.z > 114.3) ? 'west' : 'lake';
export class Patrol extends Driver {
  constructor(law, i, crew) {
    const g = law.game, car = new Car(g, g.range.lot, { paint: '#1a2238', name: 'POLICE', at: { ...AWAY } }); super(car, g.garage); car.light = .5; /* two of them at once: the full model only from close by */ this.law = law; this.i = i; this.crew = crew; this.duty = false; this.fade = 0; crew.forEach((p, k) => { p.beat_ = this; p.seat_ = k; }); this.livery(); this.lights(); this.hide();
  }
  // ---------- how it looks
  /** white doors with the word on them, laid onto the shape that is there */
  livery() {
    const c = this.car, P = c.parts, white = carMaterial('#e6e8ea', c.lamp), cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#16203c'; x.font = '900 104px "Arial Black", Roboto, "Helvetica Neue", system-ui, sans-serif'; x.fillText('POLICE', 256, 62, 490); x.font = '700 30px system-ui, "Segoe UI", Roboto, sans-serif'; x.fillText(`LAKE STREET DISTRICT  ·  ${this.i ? 27 : 14}`, 256, 136, 480); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }), ray = new THREE.Raycaster();
    c.root.updateMatrixWorld(true); const to = (x, y, z) => V.set(x, y, z).applyMatrix4(c.root.matrixWorld); for (const s of ['L', 'R']) { const n = P['door' + s], k = s === 'L' ? -1 : 1;n.material = white; const box = new THREE.Box3().setFromObject(n), a = box.min.clone().applyMatrix4(c.inv), b = box.max.clone().applyMatrix4(c.inv), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), w = Math.min(.94, (z1 - z0) * .86), h = w * 160 / 512, zc = (z0 + z1) / 2, yc = .6, g = new THREE.PlaneGeometry(w, h, 14, 5), q = g.attributes.position; let last = k * .93;
      for (let i = 0; i < q.count; i++) { const y = yc + q.getY(i), z = zc - k * q.getX(i); ray.set(to(k * 1.6, y, z).clone(), W.set(-k, 0, 0).transformDirection(c.root.matrixWorld)); const hit = ray.intersectObject(n, false)[0]; if (hit) last = W.copy(hit.point).applyMatrix4(c.inv).x; V.set(last + k * .004, y, z).applyMatrix4(c.root.matrixWorld); n.worldToLocal(V); q.setXYZ(i, V.x, V.y, V.z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.renderOrder = 2; n.add(m); (this.signs ??= []).push(m); }
  }
  /** the bar on the roof: red and blue take turns, slowly */
  lights() {
    const c = this.car, ray = new THREE.Raycaster(); ray.set(V.set(0, 3, .25).applyMatrix4(c.root.matrixWorld), W.set(0, -1, 0)); const top = ray.intersectObject(c.parts.body, false)[0], y = top ? top.point.y - c.root.position.y : 1.3, bar = this.bar = new THREE.Group(); bar.position.set(0, y, .25); const add = (geo, m, x, yy, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); bar.add(o); return o; }, dark = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: .5 }); for (const x of [-.4, .4]) add(new THREE.BoxGeometry(.05, .05, .1), dark, x, .02, 0); add(new THREE.BoxGeometry(1.14, .03, .2), dark, 0, .055, 0); add(new THREE.BoxGeometry(.12, .062, .16), dark, 0, .1, 0);
    const lens = new THREE.CylinderGeometry(.085, .1, .07, 20, 1).scale(2.75, 1, .92), glow = (() => { const q = document.createElement('canvas'); q.width = q.height = 64; const x = q.getContext('2d'), r = x.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.3, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(q); })(); this.lens = [['#ff2418', -.31], ['#2050ff', .31]].map(([k, x]) => { const m = new THREE.MeshStandardMaterial({ color: k, emissive: k, emissiveIntensity: 0, roughness: .18 }); add(lens, m, x, .105, 0); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: k, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); s.scale.setScalar(1.25); s.position.set(x, .13, 0); bar.add(s); return { m, s }; }); c.root.add(bar);
  }
  // ---------- on and off duty
  hide() { const c = this.car; this.duty = false; this.fade = 0; c.root.visible = c.blob.visible = false; const L = this.garage.list, i = L.indexOf(c); if (i >= 0) L.splice(i, 1); c.parking = { ...AWAY }; c.home(); for (const k in c.loops ?? {}) { c.loops[k]?.stop(); c.loops[k] = null; } this.siren?.stop(); this.siren = null; for (const p of this.crew) { p.duty = false; if (p.shown) p.reset(); } this.reset(); this.law.game.people.count(); }
  /** is it any use: a car that drives, or somebody out of it who is still up */
  get fit() { return this.crew.some(p => p.hp > 0 && p.state !== 'gone' && !(p.asleep > 0)); }
  get coming() { return this.duty && !!this.man && this.law.heat > 0 && !this.there && this.t < 70; }
  /** at an end of a road far from you, best where you do not look */
  dispatch() {
    if (this.loan) return false;
    const g = this.game, L_ = this.law, H = g.body.head, e = g.headM.elements, c = this.car; let best = null, top = 1e9; for (const q of ENDS) { const d = Math.hypot(q[0] - H.x, q[1] - H.z); if (d < 75 || g.garage.list.some(o => Math.hypot(o.move.x - q[0], o.move.z - q[1]) < 6)) continue; const look = -((q[0] - H.x) * e[8] + (q[1] - H.z) * e[10]) / d, s = far({ x: q[0], z: q[1] }, H) + (look > .4 && d < 150 && !g.physics.cast(H.clone(), V.set((q[0] - H.x) / d, 0, (q[1] - H.z) / d).clone(), d - 4) ? 90 : 0); if (s < top) { top = s; best = q; } } if (!best) return false; const swat = L_.stars >= 5;
    this.duty = true; this.told = this.looked = false; c.parking = { x: best[0], z: best[1], yaw: best[2] }; c.home(); c.root.visible = c.blob.visible = true; g.garage.list.push(c); for (const p of this.crew) { p.duty = true; p.hp = swat ? 190 : 100; } g.people.count(); for (const p of this.crew) { p.reset(); if (swat) p.hp = 190; /* vests */ p.aboard.sit(c, p.seat_); p.fadeIn = 0; p.fig.U.uFade.value = 1; } this.reset(); this.mode = 'come'; this.t = 0; c.move.u = 9; return true;
  }
  goHome() { if (this.duty) { this.mode = 'home'; this.t = 0; this.there = false; } }
  reset() { super.reset(); this.there = false; this.stuck = 0; this.done = 0; this.walkT = 0; }
  // ---------- how they drive
  get hunting() { return this.mode === 'hunt' && !!this.law?.lethal; }
  attacked() { if (this.duty && this.law) this.law.know('officer', this.game.body.head, true); }
  rammed(hit, by) { if (hit > 1.6 && this.man) { for (const p of this.car.crew) p?.aboard.jolt(hit); if (by.yours) this.law.know('ram', this.game.body.head, true); } this.ram = Math.min(this.ram, .1); }
  anger() {} scared() {} halt() {}
  lost(limp) { super.lost(limp); if (!limp) this.mode = 'parked'; }
  get broken() { return this.car.flats.reduce((a, b) => a + b, 0) >= 3 || this.stuck > 3; }
  get over() { return super.over || this.there; }
  want(dt, you) {
    const L = this.law, s = this.car.move, H = this.game.body.head; if (!L.heat) this.mode = 'home'; else if (this.mode !== 'hunt') this.mode = 'come';
    if (this.mode === 'home') { let best = null, d0 = 1e9; for (const q of ENDS) { const d = Math.hypot(q[0] - s.x, q[1] - s.z), y = Math.hypot(q[0] - H.x, q[1] - H.z); if (y > 25 && d < d0) { d0 = d; best = q; } } best ??= ENDS[0]; this.there = false; if (d0 < 9) this.gone_ = true; return [G.set(best[0], 0, best[1]), 8.5]; }
    const chase = L.mode === 'chase', at = L.last, d = Math.hypot(at.x - s.x, at.z - s.z); if (chase && you && you.speed > 2.6 && d < 40) { this.mode = 'hunt'; this.there = false; const m = you.move, rx = Math.cos(m.way), rz = -Math.sin(m.way), fx = -Math.sin(m.way), fz = -Math.cos(m.way); if ((this.ram -= dt) < -rnd(4, 8) && L.stars >= 2) this.ram = 1.6; const off = this.ram > 0 ? .4 : 3.2, D = 1.1, ahead = (m.x - s.x) * fx + (m.z - s.z) * fz; G.set(m.x + fx * (m.u * D + .5) - rx * off, 0, m.z + fz * (m.u * D + .5) - rz * off); return [G, clamp(m.u + ahead * .85, 4, 21)]; }
    this.mode = 'come'; const road = this.spot(at, W), r = Math.hypot(road.x - s.x, road.z - s.z), near = you ? 9 : 13; if (this.there ? d < 30 : d < near || r < 5) { if (!this.there) { this.there = chase || L.t < 12 || !this.looked; if (!this.looked) this.came = this.game.time; this.looked = true; /* the first time they always get out and have a look */ if (!this.there) { /* nobody here: a slow round through the circle */ this.round = (this.round ?? 0) + 1; } } if (this.there) return [null, 0]; } else this.there = false; if (!chase && L.t >= 12 && d < 36 && this.looked) { const k = this.round ?? 0; return [G.set(part(at) === 'out' ? at.x + (k % 2 ? 16 : -16) : clamp(at.x + (k % 2 ? 16 : -16), -70, 74), 0, at.z), 5.5]; } return [G.copy(road), L.stars < 2 ? 9.5 : L.stars < 4 ? 13 : 15.5];
  }
  /** the piece of road closest to a place */
  spot(p, o) { const k = part(p); if (k === 'out') { const q = near(p.x, p.z).p, dx = p.x - q[0], dz = p.z - q[1], l = Math.hypot(dx, dz), f = l > 3.6 ? 3.6 / l : 1; return o.set(q[0] + dx * f, 0, q[1] + dz * f); } return k === 'lot' ? p.z < 26 ? o.set(clamp(p.x, -14, 38), 0, clamp(p.z, 12, 22)) : p.x > 14 && p.z > 44 ? o.set(p.x, 0, 57.6) : o.set(clamp(p.x, 2, 10), 0, p.z) : k === 'ave' ? o.set(clamp(p.x, 68.5, 77.5), 0, clamp(p.z, 49, 194)) : k === 'west' ? o.set(clamp(p.x, -72, -64), 0, clamp(p.z, 76, 188)) : k === 'vine' ? o.set(clamp(p.x, -70, 75), 0, clamp(p.z, 184, 192)) : p.z < 92 || p.z > 114 ? o.set(clamp(p.x, -66, 60), 0, p.z < 92 ? 101 : 108.6) : o.set(clamp(p.x, -66, 60), 0, clamp(p.z, 100, 109.4)); }
  /** along the roads; the lot has one way out */
  bounds(g, s) {
    const a = part(s), b = part(g); this.spot(g, g); if (a === 'out' && b === 'out' ? near(s.x, s.z).e === near(g.x, g.z).e && Math.hypot(g.x - s.x, g.z - s.z) < 14 : a === b && (a !== 'lot' || s.z < 27 && g.z < 27 || Math.hypot(g.x - s.x, g.z - s.z) < 12)) { if (a === 'lake') g.x = clamp(g.x, s.x - 13, s.x + 13); if (a === 'vine') g.x = clamp(g.x, s.x - 13, s.x + 13); if (a === 'ave' || a === 'west') g.z = clamp(g.z, s.z - 13, s.z + 13); return 99; }
    const p = way(s, g), q = along(p, 11 + this.car.speed * .2); g.set(q.at[0], 0, q.at[1]); return q.turn < 22 ? 6.8 : 14.5; /* by road, slower before a corner */
  }
  // ---------- a frame, whether anybody drives or not
  /** the lights on the roof, and the siren */
  shine(dt, flash, cry) {
    const g = this.game, c = this.car; this.lens.forEach((q, i) => { const k = flash ? Math.pow(.5 + .5 * Math.sin(g.time * 7.6 + i * PI), 2.2) : 0; q.m.emissiveIntensity = .12 + 2.6 * k; q.s.material.opacity = .5 * k; q.s.visible = k > .02; }); if (cry && !this.siren) this.siren = g.sound.loop('siren', 5); if (this.siren) { this.cry = clamp((this.cry ?? 0) + (cry ? dt * 1.4 : -dt * 2.2)); this.siren.set(.5 * this.cry, 1, V.set(0, 1.4, .2).applyMatrix4(c.root.matrixWorld)); if (!cry && this.cry <= 0) { this.siren.stop(); this.siren = null; } }
  }
  tick(dt) {
    if (!this.duty) return; const g = this.game, L = this.law, c = this.car, H = g.body.head, out = this.crew.filter(p => p.state !== 'ride'), d = Math.hypot(c.move.x - H.x, c.move.z - H.z), e = g.headM.elements, seen = (x, z) => { const X = x - H.x, Z = z - H.z, l = Math.hypot(X, Z); return l < 9 || l < 60 && -(X * e[8] + Z * e[10]) > .35 * l; };
    // red and blue, a little over once a second, never a hard blink
    const on = L.heat > 0; this.shine(dt, on && (L.stars >= 2 || this.there), on && L.stars >= 2 && !this.there && !!this.man && c.speed > 1.5);
    for (const m of this.signs) m.visible = d < 34; if (c.yours) { if (!this.told) { this.told = true; if (L.officers.some(p => p.pos.distanceTo(H) < 24)) L.know('steal', H, true); } }
    // the ones in the car look out of the window
    if ((this.eye = (this.eye ?? 0) - dt) < 0) { this.eye = .25; for (const p of this.crew) { p.copSees = false; if (!on || p.state !== 'ride' || p.hp <= 0 || p.asleep > 0) continue; if (d < Math.min(34, L.sight(p) + 6) && (p.foe.open(p.fig.wp[3], H) || p.foe.open(p.fig.wp[3], V.copy(H).setY(H.y - .4)))) { p.copSees = true; L.spotted(p); } } }
    // you drove off, or it is over: back to the car
    const drives = !c.yours && !this.broken && c.speed < .6; for (const p of out) {
      if (p.hp <= 0 || p.state === 'gone' || !p.up || p.grips.length || p.errand) continue; const you = g.garage.list.find(q => q.yours), away = p.pos.distanceTo(L.last); if (on && !(you && you.speed > 5 && away > 22 && p.pos.distanceTo(c.root.position) < 30)) continue; if (p.foe.on) p.foe.stop(1); if (drives) this.recall(p); else if (!on) { p.lateT = (p.lateT ?? 0) + dt; if (p.lateT > 8 && !seen(p.pos.x, p.pos.z) || p.lateT > 40) { p.lateT = 0; p.vanish(); } }
    }
    if (on && !this.man && out.length === 2 && out.every(p => p.state === 'gone' || p.hp <= 0)) this.fade += dt; const all = this.crew.every(p => p.state === 'ride' || p.state === 'gone'); if (!on && !out.length && !this.man && this.crew[1].state === 'ride' && drives && this.crew[0].state !== 'ride') this.fade += dt;
    if (c.yours) return; if (!on && all && !this.man) this.fade += dt; if (this.gone_ && !on && (d > 24 || !seen(c.move.x, c.move.z)) || this.fade > 6 && d > 14 && !seen(c.move.x, c.move.z) || !on && this.t > 70 && !seen(c.move.x, c.move.z)) { this.gone_ = false; this.hide(); } if (on) this.gone_ = false;
  }
  recall(p) {
    const c = this.car, i = p.seat_, sd = i ? 1 : -1; const [hx, hz] = [c.half[0], c.half[1]]; V.copy(p.pos).applyMatrix4(c.inv); /* the door on the other side: round the end of the car, not through it */ const end = Math.sign(V.z) || 1, P = [[-sd * (hx + .7), end * (hz + .8)], [sd * (hx + .7), end * (hz + .8)], [sd * (hx + .45), .5]]; let k = V.x * sd > hx * .6 ? 2 : Math.abs(V.z) > hz + .5 ? 1 : 0;
    const e = p.errand = { t: 0, car: c, near: .4, to: () => v().set(P[k][0], 0, P[k][1]).applyMatrix4(c.root.matrixWorld).setY(0), off: () => {}, done: () => { if (k < 2) { k++; e.r = null; p.errand = e; return; } if (c.crew[i] || c.speed > 1 || c.yours) return; c.doors[i ? 'R' : 'L'].swing(1); p.aboard.board(c, i); this.there = false; } };
  }
}
