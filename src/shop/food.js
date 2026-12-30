// Food you cook: what it looks like raw, done and burnt, on each side by itself, and how it is held, turned, stacked and eaten.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { clamp } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), C = new THREE.Color(), D = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
/** raw, done, burnt */
const PAL = { meat: ['#b4524a', '#5b3018', '#15100d'], lean: ['#b04a42', '#7a2418', '#1c0f0b'], fat: ['#efc9b8', '#d29a5c', '#2a1a10'], white: ['#e4dfca', '#fbf8ee', '#6a4422'], rim: ['#ded8c0', '#efd9a6', '#3a2412'], yolk: ['#f6ae18', '#f0a012', '#8a5a1a'], crust: ['#c9873f'], crumb: ['#f1dcb2'], seed: ['#f4e6c0'], cheese: ['#f3a92a'], fry: ['#f3e6b4', '#e3a636', '#4a2c12'], tip: ['#f0dfa6', '#c98425', '#2e1a0c'], shell: ['#ead2b4'], steel: ['#b4babc'], well: ['#7d8486'], pulp: ['#9a978c'] };
const TAGS = Object.keys(PAL), COL = TAGS.map(t => { const p = PAL[t]; return [0, 1, 2].map(i => new THREE.Color(p[i] ?? p[0])); }); let seed = 9; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** below 1: a coarser copy, for food that only sits in a tray */
let fine = 1;
export class Shape {
  constructor() { this.P = []; this.T = []; this.S = []; this.I = []; }
  /** a net of points, closed round u if asked. tag(u, v) says what it is made of */
  net(f, nu, nv, tag, { wrap = true, flip = false, spot = .1, rows = false } = {}) { if (fine < 1) { nu = Math.max(3, Math.min(nu, Math.ceil(nu * fine))); if (!rows) nv = Math.max(1, Math.ceil(nv * fine)); } const b = this.P.length / 3, m = wrap ? nu : nu + 1; for (let i = 0; i < m; i++) for (let j = 0; j <= nv; j++) { this.P.push(...f(i / nu, j / nv)); this.T.push(TAGS.indexOf(typeof tag === 'string' ? tag : tag(i / nu, j / nv))); this.S.push(1 + (R() - .5) * 2 * spot); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = b + (i + 1) % m * (nv + 1) + j; flip ? this.I.push(a, a + 1, c, c, a + 1, c + 1) : this.I.push(a, c, a + 1, c, c + 1, a + 1); } return this; }
  /** turned round the upright axis: [radius, height] from the bottom up */
  turn(rows, n, tag, o = {}) { const [x, y, z] = o.at ?? [0, 0, 0], k = rows.length - 1; return this.net((u, v) => { const [r, h] = rows[Math.round(v * k)], a = u * TAU; return [x + Math.sin(a) * Math.max(r, 1e-5), y + h, z + Math.cos(a) * Math.max(r, 1e-5)]; }, n, k, tag, { ...o, rows: true }); }
  stick(p, q, w, tag, end) { V.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); W.set(-V.z, 0, V.x); if (W.lengthSq() < .01) W.set(1, 0, 0); W.normalize(); const c = new THREE.Vector3().crossVectors(V, W), at = (e, i) => { const a = (i + .5) * Math.PI / 2, k = e ? q : p; return [0, 1, 2].map(j => k[j] + (W.getComponent(j) * Math.cos(a) + c.getComponent(j) * Math.sin(a)) * w); }; for (let i = 0; i < 4; i++) this.net((u, v) => at(v, i + u), 1, 1, (u, v) => end && v > .5 ? end : tag, { wrap: false, flip: true, spot: .07 }); return this.net((u, v) => at(1, v > .5 ? 3 - u : u), 1, 1, end ?? tag, { wrap: false }); }
  box(x0, x1, y0, y1, z0, z1, tag) { const q = (a, b, c, d) => this.net((u, v) => [0, 1, 2].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v), 1, 1, tag, { wrap: false, spot: .02 }); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); return this; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(this.P.length), 3)); g.setIndex(this.I); g.computeVertexNormals(); g.tags = Uint8Array.from(this.T); g.spots = Float32Array.from(this.S); paint(g, 0, 0); return g; }
}
/** the colour of every point for how far each side is: 0 raw, 1 done, 2 burnt. a: the side that is down when it is new */
export function paint(g, a, b) {
  const n = g.attributes.normal, c = g.attributes.color, T = g.tags, S = g.spots; for (let i = 0; i < c.count; i++) { const w = clamp(n.getY(i) * .75 + .5), l = clamp((a * (1 - w) + b * w) * (.9 + .2 * S[i] - .1), 0, 2), k = COL[T[i]]; l < 1 ? C.copy(k[0]).lerp(k[1], l * l * (3 - 2 * l)) : C.copy(k[1]).lerp(k[2], (l - 1) ** 1.4); C.multiplyScalar(S[i]); c.setXYZ(i, C.r, C.g, C.b); } c.needsUpdate = true;
}
const bump = (u, v, k) => Math.sin(u * 21 + v * 9) * Math.sin(v * 17 - u * 5) * k + Math.sin(u * 47 + v * 31) * k * .5;
const dome = [[0, -.0135], [.047, -.0135], [.0525, -.0115], [.0545, -.007], [.0542, -.001], [.051, .006], [.0445, .0115], [.034, .0155], [.02, .018], [.008, .0188], [0, .0189]], base = [[0, -.0095], [.044, -.0095], [.051, -.007], [.0535, -.002], [.0532, .004], [.051, .0075], [.048, .0085], [0, .0088]];
const seeds = (s, y) => { for (let i = 0; i < 38; i += fine < 1 ? 2 : 1) { const a = i * 2.4, r = .044 * Math.sqrt((i + .5) / 38), h = y + .0189 - .0135 * Math.pow(r / .05, 2.6), t = R() * 3; s.net((u, v) => { const p = u * TAU, q = (v - .5) * Math.PI, c = Math.cos(q), x = Math.cos(p) * c * .0026, z = Math.sin(p) * c * .0014; return [Math.sin(a) * r + x * Math.cos(t) - z * Math.sin(t), h + Math.sin(q) * .001, Math.cos(a) * r + x * Math.sin(t) + z * Math.cos(t)]; }, 6, 3, 'seed', { flip: true }); } return s; };
const MAKE = {
  patty: () => new Shape().net((u, v) => { const a = u * TAU, t = v * Math.PI, e = Math.pow(Math.sin(t), .32), r = .0515 * e * (1 + .018 * Math.sin(a * 3 + 1) + .012 * Math.sin(a * 7)) * (1 + bump(u * 6, v * 6, .014)), y = -.0085 * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), .45); const k = v < .5 ? v * 2 : 2 - v * 2, q = Math.min(1, k * 1.35); return [Math.sin(a) * r * (q < 1 ? q : 1) / (e * Math.min(1, q) > 1e-3 ? 1 : 1), y * (1 - .12 * Math.pow(q, 6)) + bump(u * 9 + v, v * 11, .0008), Math.cos(a) * r * (q < 1 ? q : 1)]; }, 54, 26, 'meat', { spot: .2 }),
  egg: () => new Shape().net((u, v) => { const a = u * TAU, t = v * Math.PI, y = -Math.cos(t), r = .0218 * Math.sin(t) * (1 - .1 * y); return [Math.sin(a) * r, y * .0285, Math.cos(a) * r]; }, 28, 16, 'shell', { spot: .03 }),
  fried: () => { const E = a => .052 * (1 + .1 * Math.sin(a * 3 + .6) + .06 * Math.sin(a * 5 + 2) + .025 * Math.sin(a * 13)), s = new Shape(); for (const up of [0, 1]) s.net((u, v) => { const a = u * TAU, r = E(a) * v, h = up ? .0014 + .0034 * Math.pow(1 - v, .6) * (v < 1 ? 1 : 0) + (v > .86 && v < 1 ? .0012 * Math.sin(a * 17) : 0) : 0; return [Math.sin(a) * r, h, Math.cos(a) * r]; }, 52, 12, (u, v) => v > .88 ? 'rim' : 'white', { flip: !up, spot: .025 }); return s.net((u, v) => { const a = u * TAU, t = v * Math.PI / 2; return [.006 + Math.sin(a) * Math.cos(t) * .0175, .0036 + Math.pow(Math.sin(t), .8) * .0105, -.004 + Math.cos(a) * Math.cos(t) * .0175]; }, 26, 9, 'yolk', { flip: false, spot: .02 }); },
  bacon: () => { const s = new Shape(); for (const up of [0, 1]) s.net((u, v) => [(u - .5) * (.031 + .004 * Math.sin(v * 11)) + .003 * Math.sin(v * 6), up * .0022 + .0055 * Math.sin(v * 17 + u) + .002 * Math.sin(u * 6 + v * 4), (v - .5) * .175], 10, 46, (u, v) => { const w = u + .06 * Math.sin(v * 9); return w < .13 || w > .36 && w < .5 || w > .78 && w < .87 ? 'fat' : 'lean'; }, { wrap: false, flip: !!up, spot: .13 }); return s; },
  cheese: () => sheet(0), melt: () => sheet(1),
  bottom: () => new Shape().turn(base, 34, (u, v) => v > .8 ? 'crumb' : 'crust', { spot: .05 }),
  lid: () => seeds(new Shape().turn(dome, 34, (u, v) => v < .15 ? 'crumb' : 'crust', { spot: .05 }), 0),
  bun: () => seeds(new Shape().turn(base.map(([r, y]) => [r, y - .0135]), 34, (u, v) => v > .8 ? 'crumb' : 'crust', { spot: .05 }).turn(dome.map(([r, y]) => [r, y + .0095]), 34, (u, v) => v < .15 ? 'crumb' : 'crust', { spot: .05 }), .0095),
  fries: () => { const s = new Shape(); for (let i = 0; i < 40; i++) { const k = i / 40, a = R() * TAU, d = (1 - k) * .036 * Math.sqrt(R()), l = .028 + R() * .017, t = R() * TAU, y = .0045 + k * .026, dy = (R() - .5) * .016, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.25; s.stick([x - Math.cos(t) * l, y - dy, z - Math.sin(t) * l], [x + Math.cos(t) * l, Math.max(.004, y + dy), z + Math.sin(t) * l], .0052, 'fry', 'tip'); } return s; },
};
function sheet(k) { const s = new Shape(), h = (u, v) => { const x = (u - .5) * .09, z = (v - .5) * .09, r = Math.hypot(x, z); return [x * (1 - k * .12 * clamp((r - .047) * 60)), -k * Math.max(0, r - .046) * 1.15 - k * .0004, z * (1 - k * .12 * clamp((r - .047) * 60))]; }; for (const up of [0, 1]) s.net((u, v) => { const p = h(u, v); p[1] += up * .0032; return p; }, 12, 12, 'cheese', { wrap: false, flip: !up, spot: .02 }); for (const [f, g] of [[u => [u, 0], 0], [u => [u, 1], 1], [u => [0, u], 1], [u => [1, u], 0]]) s.net((u, v) => { const p = h(...f(u)); p[1] += v * .0032; return p; }, 12, 1, 'cheese', { wrap: false, flip: !!g, spot: .02 }); return s; }
const made = {}; export const shapeOf = k => made[k] ??= (seed = 31 + k.length * 7, MAKE[k]().geometry());
export const coarse = k => made[k + '~'] ??= (() => { fine = .45; try { seed = 31 + k.length * 7; return MAKE[k]().geometry(); } finally { fine = 1; } })();
export const own = k => { const s = shapeOf(k), g = s.clone(); g.tags = s.tags; g.spots = s.spots; return g; };
let mat; export const skin = () => mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56, envMapIntensity: .75, side: THREE.DoubleSide });
/** several pieces melted into one */
export function weld(list) { const P = [], N = [], K = [], T = [], S = [], I = [], nm = new THREE.Matrix3(); for (const [g, m] of list) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m); P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(V.x, V.y, V.z); K.push(c.getX(i), c.getY(i), c.getZ(i)); T.push(g.tags[i]); S.push(g.spots[i]); } for (const i of g.index.array) I.push(i + b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.tags = Uint8Array.from(T); g.spots = Float32Array.from(S); return g; }

/** r: how wide, h: how thick, sec: seconds for one side, sides: how many need the heat, heal: what it does for you, grip */
export const FOOD = {
  patty: { name: 'Patty', r: .052, h: .017, sec: 13, sides: 2, heal: 16, grip: 'patty' }, bacon: { name: 'Bacon', r: .05, h: .011, half: .085, sec: 8, sides: 2, heal: 8, grip: 'strip' }, egg: { name: 'Egg', r: .022, h: .057, grip: 'egg' }, fried: { name: 'Fried egg', r: .054, h: .008, sec: 12, sides: 1, heal: 14, grip: 'patty' },
  cheese: { name: 'Cheese', r: .05, h: .0034, heal: 4, grip: 'patty' }, bun: { name: 'Bun', r: .054, h: .046, heal: 6, grip: 'burger' }, bottom: { name: 'Bun', r: .053, h: .018, heal: 3, grip: 'patty' }, lid: { name: 'Bun', r: .054, h: .032, heal: 3, grip: 'patty' }, fries: { name: 'Fries', r: .05, h: .034, sec: 11, sides: 1, heal: 18, grip: 'patty' }, burger: { name: 'Burger', r: .056, h: .075, heal: 45, grip: 'burger' },
};
/** 0..1: how good one side is. Between .8 and 1.4 it is just right */
const good = l => l < .8 ? clamp((l - .25) / .55) : l > 1.4 ? clamp(1 - (l - 1.4) / .5) : 1;
export class Food extends Item {
  constructor(game, kind, kit, o = {}) {
    const n = 'food-' + kind, A = game.assets; if (!A.models[n]) { const g = new THREE.Group(), m = new THREE.Mesh(shapeOf(kind === 'burger' ? 'bun' : kind), skin()); m.name = 'body'; m.receiveShadow = true; g.add(m); A.models[n] = g; }
    super(game, 'food', n); const q = this.f = FOOD[kind]; this.kit = kit; this.def = {}; this.a = o.a ?? 0; this.b = o.b ?? 0; this.on = this.down = this.up = null; this.rel = new THREE.Matrix4(); this.t = 1; this.p0 = new THREE.Vector3(); this.q0 = new THREE.Quaternion(); this.melt = 0; this.keep = 40; this.bites = 0; this.size = [q.r * 2, q.h, (q.half ?? q.r) * 2]; this.mesh = this.parts.body; this.mesh.geometry = o.g ?? own(kind); this.mine = true; if (q.sec && !o.g) paint(this.mesh.geometry, this.a, this.b); this.handle('main', A.grips['good-' + q.grip].main, { reach: .085 }); this.loose(.12, { shapes: q.half ? [{ size: this.size }] : [{ radius: q.r, half: q.h / 2 }], friction: .9, bounce: .05 }); this.id = kind; this.body.kind = 'soft'; this.shown = [this.a, this.b];
  }
  /** cooked well: 0..1 */
  get q() { if (this.id === 'burger') return this.qq; if (!this.f.sec) return 1; return this.f.sides > 1 ? (good(this.a) + good(this.b)) / 2 : good(Math.max(this.a, this.b)); }
  get raw() { return this.f.sec && (this.f.sides > 1 ? Math.min(this.a, this.b) : Math.max(this.a, this.b)) < .55; }
  get burnt() { return Math.max(this.a, this.b) > 1.75; }
  onGrab() { this.kit.lift(this); }
  letGo(hand) { if (Object.keys(this.holds).length === 1) { delete this.holds[hand.side]; if (this.kit.land(this)) { this.game.sound.play('drop', this.root.position, .12, 1.5, 1); return; } this.holds[hand.side] = this.handles.main; } super.letGo(hand); }
  drop(v, w) { this.inn = false; super.drop(v, w); }
  heat(dt) { const up = V.set(0, 1, 0).applyQuaternion(this.root.quaternion).y > 0, s = up ? 'a' : 'b', o = up ? 'b' : 'a', r = dt / (this.f.sec ?? 14); this[s] = Math.min(2, this[s] + r); this[o] = Math.min(2, this[o] + r * (this.f.sides > 1 ? .1 : .3)); this.colour(); }
  colour() { if (Math.abs(this.a - this.shown[0]) + Math.abs(this.b - this.shown[1]) < .035) return; this.shown = [this.a, this.b]; paint(this.mesh.geometry, this.a, this.b); if (this.id === 'bacon') { const l = clamp(Math.max(this.a, this.b)); this.mesh.scale.set(1 - .1 * l, 1 + .7 * l, 1 - .13 * l); this.mesh.updateMatrix(); } }
  update(dt) {
    const h = this.hand('main'), g = this.game; if (!h) return; super.update(); this.wait = Math.max(0, (this.wait ?? 0) - dt); if (this.id === 'egg') { if (h.input.trigger.hit) this.kit.crack(this, h); return; }
    const e = g.headM.elements; V.copy(g.body.head).add(W.set(-e[8] * .09 - e[4] * .075, -e[9] * .09 - e[5] * .075, -e[10] * .09 - e[6] * .075)); if (this.root.position.distanceTo(V) < .13 && !this.wait) this.bite(h, V);
  }
  bite(h, at) {
    const g = this.game; if (this.f.sec && this.raw) { this.wait = 2; g.sound.play('nope', at, .3); g.hud.note(`${this.f.name}: still raw`); return; } this.bites++; this.wait = .75; g.sound.play('eat', at, .75, 1, 1); h.input.buzz(.3, 30); this.dent(at); if (this.bites < (this.id === 'burger' ? 5 : 2)) return; const k = this.q, n = Math.round((this.id === 'burger' ? 24 + 7 * this.has.length : this.f.heal) * (.35 + .65 * k)); g.health.hp = Math.min(100, g.health.hp + n); g.stamina.v = clamp(g.stamina.v + .3); if (k > .8 && this.f.sec || k > .8 && this.id === 'burger') { g.stamina.boost = Math.min(240, g.stamina.boost + 60); g.hud.note('That was good'); } else if (this.burnt) g.hud.note('Burnt, but it fills you'); this.remove();
  }
  /** a mouthful out of the edge */
  dent(at) { const G = this.mesh.geometry, P = G.attributes.position, K = G.attributes.color, c = this.mesh.worldToLocal(at.clone()).setY(0), r = this.f.r * (this.id === 'burger' ? .62 : .8); if (c.length() < .01) c.set(0, 0, -.05); c.setLength(this.f.r * 1.02); const inw = c.clone().negate().normalize(); C.set(this.id === 'burger' || !this.f.sec ? '#c79a62' : '#8a5a3c'); for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).sub(c); const y = V.y; V.y = 0; if (V.length() > r) continue; const b = V.dot(inw), t = -b + Math.sqrt(Math.max(0, b * b - V.lengthSq() + r * r)); P.setX(i, P.getX(i) + inw.x * t); P.setZ(i, P.getZ(i) + inw.z * t); D.setRGB(K.getX(i), K.getY(i), K.getZ(i)).lerp(C, .45); K.setXYZ(i, D.r, D.g, D.b); } P.needsUpdate = K.needsUpdate = true; }
  knock() { return false; }
  remove() { if (this.gone) return; const u = this.up; this.kit.lift(this); if (u) { u.down = this.up = null; if (!u.held) u.drop(); } this.kit.foods.delete(this); this.mesh.geometry.dispose(); super.remove(); }
}
/** from its middle down to what it lies on: the right way up, and turned over */
const FOOT = { patty: [.0085, .0085], bacon: [0, .009], fried: [0, .006], fries: [0, .034], cheese: [0, .0032], bottom: [.0095, .0088], lid: [.0135, .0189], bun: [.023, .0285], egg: [.0285, .0285], burger: [.036, .036] };
export const foot = (f, up) => f.id === 'burger' ? f.f0 : FOOT[f.id][up > 0 ? 0 : 1];
/** lying flat at x y z, turned by yaw, this side up */
export const flat = (f, x, y, z, yaw, up, out = new THREE.Matrix4()) => { Q.setFromAxisAngle(Y, yaw); if (up < 0) Q.multiply(OVER); return out.compose(V.set(x, y + foot(f, up), z), Q, W.set(1, 1, 1)); };
const OVER = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
