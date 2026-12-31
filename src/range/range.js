// The ground everything stands on: what is solid, what you can stand on, who lives where, and the wall the weapons hang on.
import { Near } from '../core/pace.js';
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { Spring } from '../core/spring.js';
import { Lot } from './lot.js';
import { ARMS, START } from '../city/street.js';

export const HALL = { x: 20, back: 6, far: -66, h: 6 };
const V = new THREE.Vector3(), Q = new THREE.Quaternion();
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let seed = 11; export const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;

export class Range {
  constructor(scene, physics, sound, fx) {
    this.scene = scene; this.physics = physics; this.sound = sound; this.fx = fx; this.swing = []; this.fallers = []; this.props = []; this.tops = []; this.blocks = []; this.solidAreas = []; this.stations = [];
    const plane = (w, h, mat, p, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...p); m.rotation.set(rx, ry, 0); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    const std = o => new THREE.MeshStandardMaterial({ metalness: 0, roughness: .9, envMapIntensity: .8, ...o });
    // ---- furniture, drawn as one mesh
    this.P = []; const box = (w, h, d, x, y, z, c, solid = true, r = .008) => { const g = rounded(w, h, d, r); g.translate(x, y, z); this.paint(g, c); if (solid) physics.box([x, y, z], [w, h, d], this.solid(solid === true ? 'steel' : solid, .5)); };
    this.build({ box, std, plane }); this.armory(box); this.people();
    const furn = this.furn = this.still(new THREE.Mesh(mergeGeometries(this.P), std({ vertexColors: true, roughness: .62 }))); furn.receiveShadow = furn.castShadow = true; scene.add(furn); this.P = []; this.lot = new Lot(this, { box, std, plane }); this.P = null;
  }
  get hall() { return false; }
  /** where the weapon wall is: this is added to every place on it. In the game it hangs in the gun store */
  get home() { return ARMS; }
  /** and where you begin */
  get start() { return this.hall ? this.home : START; }
  build() {}
  /** the weapon wall, the shelf under it, the table for things to throw, and the counter in front of you */
  armory(box0) {
    const [ox, oy, oz] = this.home, box = (w, h, d, x, y, z, ...o) => box0(w, h, d, x + ox, y + oy, z + oz, ...o);
    // the weapon wall, on your left
    const wx = -1.78; box(.05, 1.42, 2.7, wx, 1.33, -.15, '#54585d'); for (const z of [-1.44, 1.14]) box(.09, 2.08, .09, wx - .012, 1.04, z, '#2f3236'); box(.5, .045, 2.7, wx + .24, .78, -.15, this.hall ? '#6b6f74' : '#7a5a3e', 'wood'); for (const z of [-1.4, 1.1]) box(.05, .76, .05, wx + .43, .38, z, '#2f3236');
    this.wallX = wx + .025;
    // and a narrower one beside it, for what has no trigger
    box(.05, 1.42, 1.1, wx, 1.33, 1.95, '#54585d'); for (const z of [1.36, 2.54]) box(.09, 2.08, .09, wx - .012, 1.04, z, '#2f3236'); for (const [y, z] of [[.968, 1.72], [1.258, 1.72], [.966, 2.04], [1.216, 2.04], [1.29, 2.3]]) for (const k of [-1, 1]) { box(.05, .014, .012, wx + .045, y, z + k * .026, '#2f3236', false, .004); box(.012, .03, .012, wx + .068, y + .008, z + k * .026, '#2f3236', false, .004); }
    // things to throw, further along the same wall
    box(.56, .05, 1.5, -1.62, .86, 3.75, '#5b5f52', 'wood', .012); box(.5, .012, 1.44, -1.62, .889, 3.75, '#26292d', 'wood', .005); for (const z of [3.1, 4.4]) for (const x of [-1.84, -1.4]) box(.05, .84, .05, x, .42, z, '#2f3236'); box(.05, .05, 1.3, -1.84, .3, 3.75, '#2f3236'); this.supply = { x: -1.62, y: .896, z: 3.75 };
    // the bench: in front of you, where the menu puts what you ask for
    const [c1, c2, c3] = this.hall ? ['#4a4d52', '#23262a', '#2f3236'] : ['#7a5a3e', '#27382f', '#5a412c']; box(1.5, .05, .46, .1, .93, -.86, c1, 'wood', .012); box(1.44, .012, .4, .1, .96, -.86, c2, 'wood', .005); if (this.hall) for (const x of [-.6, .8]) box(.06, .9, .4, x, .455, -.86, c3); else { box(1.4, .82, .38, .1, .48, -.86, c3, 'wood', .012); box(1.32, .07, .34, .1, .035, -.86, '#1c1a18', false, .004); for (const x of [-.36, .1, .56]) { box(.4, .56, .012, x, .5, -.666, '#6a4d35', false, .008); box(.4, .56, .012, x, .5, -1.054, '#6a4d35', false, .008); box(.05, .02, .02, x + .14, .74, -.655, '#c9a44a', false, .005); } } this.bench = { x: .1, y: .967, z: -.86 };
    this.wallX += ox; Object.assign(this.supply, { x: this.supply.x + ox, y: this.supply.y + oy, z: this.supply.z + oz }); Object.assign(this.bench, { x: this.bench.x + ox, y: this.bench.y + oy, z: this.bench.z + oz });
    this.solidAreas.push(...[[-.95, 1.15, -1.3, -.42], [-2.35, -1.05, -1.75, 1.45], [-2.1, -1.45, 1.45, 2.65], [-2, -1.22, 2.9, 4.6]].map(([a, b, c, d]) => [a + ox, b + ox, c + oz, d + oz])); this.blocks.push([ox - .75, ox + .95, oz - 1.2, oz - .5]); if (!this.hall) this.blocks.push([ox - 2, ox - 1.3, oz - 1.6, oz + 4.6]);
  }
  /** people who only live in the workshop */
  regulars() { return []; }
  people() {
    // who stands where: 4 of them first, then the rest
    const PI = Math.PI; this.crew = [0, 1].map(i => ({ look: i ? 1 : 4, seat: i, role: i ? 'pistol' : 'fists', x: -3.5 + 2 * i, z: 18, yaw: PI, area: [-28, 40, 8.4, 80] })); this.places = [...this.regulars(), { look: 5, x: 13.2, z: 12.4, yaw: .9, area: [10, 19, 8.4, 20] }, { look: 12, x: 16, z: 17, yaw: PI, path: [[11.4, 17.6], [18.6, 18.4], [17.6, 10.6]], rest: [1, 2.6], speed: .95, area: [10, 19, 8.4, 20] }]; if (!this.hall) this.places.push({ look: 19, coach: true, x: -10.6, z: 34.6, yaw: 0, path: [[-13.4, 35], [-8, 34.8]], rest: [5, 12], speed: .75, area: [-15.6, -7.4, 34, 36] }, { look: 9, x: -2.6, z: 60, yaw: 0, path: [[-2.6, 30], [-2.6, 80]], rest: [2, 7], speed: 1.25, area: [-3.6, -1, 27, 81] }, { look: 7, x: 30, z: 52.8, yaw: 1.57, path: [[14, 52.7], [59, 52.9]], rest: [3, 9], speed: 1.15, area: [13, 60, 52, 53.8] }, { look: 11, x: 14.6, z: 70, yaw: PI, path: [[14.7, 79], [14.7, 64]], rest: [4, 11], speed: .9, area: [13.4, 15.6, 63.5, 80.5] }, { look: 0, x: -3, z: 44, yaw: -1.57, area: [-3.6, -1.2, 41, 49] }); for (const p of this.places) p.zone = p.z > 6.5 ? 'lot' : 'hall';
    this.force = [0, 1, 2, 3].map(i => ({ look: 16 + (i + (i >> 1)) % 2, cop: true, x: 0, z: 104, yaw: 0 }));
    this.motor = [12, 9, 11, 15, 8, 10].map(look => ({ look, motor: true, x: 0, z: 104, yaw: 0 })); this.riders = [22, 13, 3].map(look => ({ look, motor: true, x: 0, z: 104, yaw: 0 })); /* who drives the bus, and who is on it */
    this.places.push({ look: 16, cop: true, zone: 'city', x: -16, z: 112.8, yaw: PI / 2, path: [[-40, 112.7], [14.4, 112.7]], rest: [3, 8], speed: 1.05, area: [-45, 15.4, 110.8, 114] });
    // the street: people on their way, one behind each counter, one who can't decide, one waiting for the bus
    this.places.push(...[{ look: 8, x: -30, z: 112.5, yaw: PI / 2, path: [[-43, 112.4], [14.6, 112.4]], rest: [2, 6], speed: 1.35, area: [-45, 15.4, 110.8, 114] }, { look: 13, x: 24, z: 113.4, yaw: PI / 2, path: [[59, 113.4], [21.5, 113.4]], rest: [2, 7], speed: 1.2, area: [20.6, 60.5, 110.8, 114] }, { look: 11, x: -16, z: 97, yaw: -PI / 2, path: [[-1.4, 97], [-44, 97]], rest: [2, 8], speed: .85, area: [-45, -.4, 95.2, 98.4] }, { look: 9, x: 34, z: 97.1, yaw: -PI / 2, path: [[59, 97.1], [14.6, 97.1]], rest: [3, 8], speed: 1.25, area: [12.6, 60.5, 95.2, 98.4] },
      { shop: 'store', look: 6, x: -8.35, z: 117.3, yaw: PI / 2, area: [-8.7, -6.9, 116, 118.8] }, { shop: 'arms', look: 20, x: -47.9, z: 120.85, yaw: PI, path: [[-49.2, 120.85], [-47.2, 120.85]], rest: [6, 14], speed: .7, area: [-49.7, -46.6, 120.5, 121.1] }, { shop: 'wear', look: 18, x: -35.6, z: 118.6, yaw: PI / 2, area: [-36, -34.95, 116.6, 119.3] }, { shop: 'diner', look: 2, x: 1, z: 121.2, yaw: PI, path: [[-3.4, 121.2], [3.6, 121.2]], rest: [3, 9], speed: .9, area: [-5.4, 5.4, 120.7, 121.75] }, { look: 10, x: -13.65, z: 119, yaw: PI / 2, path: [[-13.65, 118.9], [-13.65, 122.4]], rest: [6, 14], speed: .8, area: [-14.4, -12.8, 117, 123.8] }, { look: 0, x: 26.4, z: 112.2, yaw: 0, area: [25, 29.6, 110.9, 114] },
      { look: 7, x: -8, z: 111.6, yaw: -PI / 2, path: [[14, 111.5], [-24, 111.6], [-43, 111.5]], rest: [4, 10], speed: 1.15, area: [-45, 15.4, 110.8, 114] }].map(p => ({ ...p, zone: 'city' })), { shop: 'pawn', look: 3, x: 28.6, z: 124.15, yaw: PI, path: [[26.6, 124.15], [30.4, 124.15]], rest: [4, 12], speed: .7, area: [25.6, 31.2, 123.9, 124.5], zone: 'shop' });
    // the Basin: who works there, and who hangs around by the river
    this.places.push(...[{ shop: 'gas', look: 14, x: 102.1, z: 117.25, yaw: PI, area: [99.7, 103.6, 115.6, 117.6] }, { work: true, look: 15, x: 56.6, z: 145.4, yaw: PI / 2, path: [[56.4, 145.2], [50.4, 145.3]], rest: [5, 12], speed: .9, area: [49, 57.5, 140.8, 146.4] },
      { look: 13, x: 50.2, z: 68.4, yaw: -PI / 2, path: [[50.2, 68.2], [54.6, 74.8], [50.4, 77.4]], rest: [2, 5], speed: 1.5, area: [46.4, 58, 64.4, 79] }, { look: 4, x: 55.4, z: 77, yaw: PI * .6, area: [53.5, 57.5, 74, 79] }, { look: 8, x: 64, z: 92, yaw: 0, path: [[64, 60], [64, 95]], rest: [2, 8], speed: 1.2, area: [62.6, 65.6, 52, 96] },
      { look: 11, x: 82, z: 100, yaw: PI, path: [[82, 106], [82, 82]], rest: [3, 9], speed: .85, area: [80.6, 83.6, 80, 110] }, { look: 9, x: 109.6, z: 104, yaw: -PI / 2, path: [[109.6, 104], [109.6, 120]], rest: [6, 14], speed: 1, area: [108.6, 110.8, 98, 126] }, { look: 12, x: 64, z: 150, yaw: PI, path: [[64, 158], [64, 134]], rest: [3, 9], speed: 1.05, area: [62.6, 65.6, 133, 162] }].map(p => ({ ...p, zone: 'east' })));
    // Orchard Park: neighbours out for a walk, somebody on the swings side of the park, two who talk over a fence
    this.places.push(...[{ look: 9, x: -60, z: 140, yaw: PI, path: [[-59.6, 134], [-59.8, 176]], rest: [2, 7], speed: 1.2, area: [-61, -58.2, 132.8, 177] }, { look: 12, x: -76, z: 150, yaw: 0, path: [[-76.1, 174], [-76.1, 118]], rest: [3, 9], speed: .95, area: [-77.1, -75.3, 115, 177] }, { look: 11, x: -61.5, z: 56, yaw: PI / 2, path: [[-61.5, 56], [-68, 49.5], [-74.5, 56], [-68, 62.9]], rest: [1, 6], speed: .8, area: [-75.5, -60.5, 48.5, 63.9] }, { look: 7, x: -84, z: 59.2, yaw: PI, path: [[-84, 59.4], [-78, 56], [-88, 56.4]], rest: [5, 14], speed: 1, area: [-90, -76, 55, 60.2] }, { look: 1, x: -58.9, z: 78, yaw: PI / 2, path: [[-59.7, 74], [-59.7, 92]], rest: [3, 8], speed: 1.1, area: [-61, -58.3, 72.6, 94] }].map(p => ({ ...p, zone: 'west' })), ...[{ look: 8, x: -20, z: 179.9, yaw: -PI / 2, path: [[-55, 180], [48, 180]], rest: [2, 7], speed: 1.3, area: [-57, 61, 179.2, 180.9] }, { look: 13, x: 20, z: 196.1, yaw: PI / 2, path: [[58, 196.1], [-72, 196.1]], rest: [2, 8], speed: 1.25, area: [-73, 61, 195.3, 196.9] }, { look: 10, x: 9.4, z: 176.6, yaw: -PI / 2, area: [9, 10, 176, 177.2] }, { look: 0, x: 10.7, z: 176.7, yaw: PI / 2, area: [10.4, 11.4, 176, 177.2] }, { look: 5, x: 57.6, z: 179.2, yaw: PI, path: [[57.6, 179.4], [52, 179.6]], rest: [6, 16], speed: 1, area: [50.6, 61, 178.8, 180.8] }].map(p => ({ ...p, zone: 'vine' })));
    // Mercer Street: whoever sells the cars, somebody who can't decide on one, and people going by
    this.places.push(...[{ shop: 'wash', look: 8, x: -31, z: 261.15, yaw: 0, path: [[-31.5, 261.15], [-30.4, 261.2]], rest: [6, 14], speed: .8, area: [-31.9, -29.4, 260.8, 261.7] }, { shop: 'salon', look: 14, x: -6.5, z: 261.15, yaw: 0, path: [[-7, 261.15], [-5.9, 261.2]], rest: [6, 14], speed: .8, area: [-7.4, -4.9, 260.8, 261.7] }, { shop: 'bank', look: 23, x: 19.3, z: 228.7, yaw: PI, path: [[19, 228.7], [20.4, 228.7]], rest: [6, 14], speed: .7, area: [18.9, 20.8, 228.3, 229.1] }, { shop: 'motors', look: 21, x: 55.6, z: 220.05, yaw: PI, path: [[55.2, 220.05], [56.6, 220.05]], rest: [6, 14], speed: .7, area: [54.4, 57.4, 219.6, 220.4] }, { look: 12, x: 33.4, z: 225.4, yaw: PI / 2, path: [[33.2, 226.4], [33.4, 221.6], [36.6, 222.4]], rest: [5, 13], speed: .8, area: [32.2, 38, 219, 232] }, { look: 8, x: -20, z: 235.6, yaw: PI / 2, path: [[24, 235.6], [-57, 235.7]], rest: [2, 7], speed: 1.25, area: [-59, 25.6, 234.9, 236.4] }, { look: 9, x: 10, z: 252, yaw: -PI / 2, path: [[13, 251.9], [-68, 252]], rest: [3, 9], speed: 1.1, area: [-70, 14.6, 251.4, 252.6] }, { look: 1, x: 52, z: 252, yaw: PI / 2, path: [[34, 252], [64, 252]], rest: [3, 8], speed: 1.2, area: [32, 66, 251.4, 252.6] }].map(p => ({ ...p, zone: 'south' })));
  }
  /** how high the floor is here */
  heightAt(x, z) { let h = this.lot?.height(x, z) ?? 0; for (const t of (this.topsBy ??= new Near(this.tops)).at(x, z)) if (t[4] > h && x > t[0] && x < t[1] && z > t[2] && z < t[3]) h = t[4]; return h; }
  /** room to stand here? */
  /** what could stop somebody standing at this point */
  around(x, z) { return (this.blocksBy ??= new Near(this.blocks)).at(x, z); }
  free(p, r) { const b = this.lot.keep(V.copy(p), r, HALL); if (Math.hypot(b.x - p.x, b.z - p.z) > .01) return false; return !this.blocks.some(([x0, x1, z0, z1]) => p.x > x0 - r && p.x < x1 + r && p.z > z0 - r && p.z < z1 + r); }
  still(m) { m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
  paint(g, c) { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.P.push(g); }
  /** what a bullet should know about a surface */
  solid(kind, hole = 1, loose = false) { return { kind, hit: (h, dir, power) => { const sfx = { wall: 'hit-wall', steel: 'hit-steel', paper: 'hit-paper', wood: 'hit-wood', can: 'hit-can' }[kind]; this.sound.play(sfx, h.point, kind === 'steel' ? .5 : .55, 1, 2.5); this.fx.impact(h, kind === 'can' ? 'steel' : kind); if (loose) { const k = Math.min(1.1, .16 + power * .45); h.body.applyImpulseAtPoint({ x: dir.x * k, y: dir.y * k + .12 * k, z: dir.z * k }, h.point, true); } else if (hole) this.fx.hole(h.point, h.normal, (kind === 'paper' ? .02 : .032) * (.8 + power * .35)); } }; }
  plate(x, z, r, d, box) {
    const y = Math.max(1.35, r + .9), top = y + r + .16, g = new THREE.Group(); g.position.set(x, top, z); const steel = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: .35, roughness: .5 }), dark = new THREE.MeshStandardMaterial({ color: '#2b2d30', metalness: .6, roughness: .5 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 36).rotateX(Math.PI / 2), steel); disc.position.y = y - top; g.add(disc); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .22 + r * .15, 6), dark); c.position.set(s * r * .62, -.09, 0); g.add(c); } this.scene.add(g);
    const w = r * 2 + .3; box(w, .05, .05, x, top + .02, z, '#2f3236', true); for (const s of [-1, 1]) box(.05, top, .05, x + s * w / 2, top / 2, z, '#2f3236', true); const o = { g, sp: new Spring(.62 / Math.sqrt(top - y + .2) * .7, .07), yaw: new Spring(1.6, .08), L: top - y, body: null };
    o.body = this.physics.mover([r * 1.8, r * 1.8, d], { kind: 'steel', swing: true, hit: (h, dir, power) => { this.sound.play('hit-steel', h.point, .9, 1.25 - r * 1.3, 4); this.fx.impact(h, 'steel'); o.sp.v += (dir.z < 0 ? 1 : -1) * power * .55 / (.5 + r * 5); o.yaw.v += (h.point.x - x) / r * power * .9; o.still = 0; } }); this.swing.push(o); this.place(o);
  }
  place(o) { o.g.rotation.set(o.sp.x, o.yaw.x, 0, 'XYZ'); V.set(0, -o.L, 0).applyEuler(o.g.rotation).add(o.g.position); o.body.setNextKinematicTranslation(V); o.body.setNextKinematicRotation(Q.setFromEuler(o.g.rotation)); }
  lay(o) { o.g.rotation.x = o.a; V.set(0, o.h / 2, 0).applyEuler(o.g.rotation).add(o.g.position); o.body.setNextKinematicTranslation(V); o.body.setNextKinematicRotation(Q.setFromEuler(o.g.rotation)); }
  /** everything back where it started */
  reset() { this.lot.reset(); this.fx.clearHoles(); this.fx.clearCases(); for (const o of this.swing) { o.sp.x = o.sp.v = o.yaw.x = o.yaw.v = 0; } for (const o of this.fallers) { o.down = false; } for (const p of this.props) { p.L.obj.position.copy(p.p); p.L.obj.quaternion.copy(p.q); this.physics.put(p.L); } }
  update(dt) {
    for (const o of this.swing) { if (Math.abs(o.sp.x) + Math.abs(o.sp.v) + Math.abs(o.yaw.x) + Math.abs(o.yaw.v) < 1e-3) { if (!o.done) { o.sp.x = o.sp.v = o.yaw.x = o.yaw.v = 0; this.place(o); o.done = true; } continue; } o.done = false; o.sp.step(dt); o.yaw.step(dt); this.place(o); }
    let all = true; for (const o of this.fallers) { if (o.down) { if (o.a > -1.45) { o.v -= 9 * dt; o.a = Math.max(-1.45, o.a + o.v * dt); if (o.a <= -1.45) { if (o.v < -4) this.sound.play('drop', o.g.position, .3, 1.3, 2); o.v = 0; } this.lay(o); } } else { all = false; if (o.a < 0) { o.a = Math.min(0, o.a + dt * 3.2); this.lay(o); } } }
    if (all) { this.wait = (this.wait ?? 0) + dt; if (this.wait > 2) { this.wait = 0; for (const o of this.fallers) { o.down = false; o.v = 0; } } } else this.wait = 0;
  }
}
/** a box with softened edges */
export function rounded(w, h, d, r = .008) {
  r = Math.min(r, w / 2.2, h / 2.2, d / 2.2); const P = [], N = [], I = []; const half = [w / 2, h / 2, d / 2]; const v = (p, n) => { P.push(...p); N.push(...n); return P.length / 3 - 1; };
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, t = (ax + 2) % 3, rows = []; const steps = [[-half[u], -1], [-half[u] + r, 0], [half[u] - r, 0], [half[u], 1]], st2 = [[-half[t], -1], [-half[t] + r, 0], [half[t] - r, 0], [half[t], 1]]; for (const [a, na] of steps) for (const [b, nb] of st2) { const p = [0, 0, 0], n = [0, 0, 0]; const e = na || nb; p[u] = a - (na ? na * r * .3 : 0); p[t] = b - (nb ? nb * r * .3 : 0); p[ax] = s * (half[ax] - (e ? r * .3 : 0)); n[ax] = s; n[u] = na * (e ? .9 : 0); n[t] = nb * (e ? .9 : 0); const l = Math.hypot(...n); rows.push(v(p, n.map(x => x / l))); } for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = rows[i * 4 + j], b = rows[i * 4 + 4 + j], c = b + 1, e = a + 1; s > 0 ? I.push(a, b, c, a, c, e) : I.push(a, c, b, a, e, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const uv = []; for (let i = 0; i < P.length; i += 3) { const n = [N[i], N[i + 1], N[i + 2]].map(Math.abs); n[0] > .6 ? uv.push(P[i + 2] / d + .5, P[i + 1] / h + .5) : n[1] > .6 ? uv.push(P[i] / w + .5, P[i + 2] / d + .5) : uv.push(P[i] / w + .5, P[i + 1] / h + .5); } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g;
}
