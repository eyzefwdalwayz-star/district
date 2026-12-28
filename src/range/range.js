// The testing hall: a plain room, a weapon wall, an attachment shelf and things to shoot at.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { Spring } from '../core/spring.js';

export const HALL = { x: 7, back: 5, far: -56, h: 5 };
const V = new THREE.Vector3(), Q = new THREE.Quaternion();
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function concrete(base, joints) { return canvas(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { const r = 20 + R() * 70, px = R() * w, py = R() * h, a = .022; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, R() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); } } const d = x.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (R() - .5) * 7; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0); if (joints) { x.strokeStyle = 'rgba(0,0,0,.24)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 1; x.strokeRect(2, 2, w - 4, h - 4); } }); }

export class Range {
  constructor(scene, physics, sound, fx) {
    this.scene = scene; this.physics = physics; this.sound = sound; this.fx = fx; this.swing = []; this.fallers = []; this.props = []; const { x: X, back: B, far: F, h: H } = HALL, len = B - F, mid = (B + F) / 2;
    const tex = (t, u, v) => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); t.needsUpdate = true; return t; }, floorT = concrete('#5c5f63', true), wallT = concrete('#85888c', true);
    const plane = (w, h, mat, p, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...p); m.rotation.set(rx, ry, 0); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    const std = o => new THREE.MeshStandardMaterial({ metalness: 0, roughness: .9, envMapIntensity: .8, ...o });
    this.floor = plane(X * 2, len, std({ map: tex(floorT, X, len / 2), roughness: .72 }), [0, 0, mid], -Math.PI / 2, 0); this.floor.receiveShadow = true;
    const wm = std({ map: tex(wallT, len / 2.5, 2) }), wm2 = std({ map: tex(wallT, X * 2 / 2.5, 2) }); plane(len, H, wm, [-X, H / 2, mid], 0, Math.PI / 2); plane(len, H, wm, [X, H / 2, mid], 0, -Math.PI / 2); plane(X * 2, H, wm2, [0, H / 2, F], 0, 0); plane(X * 2, H, wm2, [0, H / 2, B], 0, Math.PI);
    plane(X * 2, len, std({ color: '#5a5d61' }), [0, H, mid], Math.PI / 2, 0);
    physics.box([0, -.25, mid], [X * 2, .5, len], this.solid('wall')); for (const s of [-1, 1]) physics.box([s * (X + .25), H / 2, mid], [.5, H, len], this.solid('wall')); physics.box([0, H / 2, F - .25], [X * 2, H, .5], this.solid('wall')); physics.box([0, H / 2, B + .25], [X * 2, H, .5], this.solid('wall')); physics.box([0, H + .25, mid], [X * 2, .5, len], this.solid('wall'));
    // light strips, distance lines
    const glow = [], L = []; for (let z = B - 2; z > F + 2; z -= 6) for (const x of [-3.2, 3.2]) { const g = new THREE.BoxGeometry(.24, .05, 3.6); g.translate(x, H - .06, z - 1.5); glow.push(g); } scene.add(this.still(new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ color: '#fffaf0' }))));
    for (const d of [5, 10, 25, 50]) { const g = new THREE.PlaneGeometry(X * 2, .06); g.rotateX(-Math.PI / 2); g.translate(0, .004, -d); L.push(g); } scene.add(this.still(new THREE.Mesh(mergeGeometries(L), new THREE.MeshBasicMaterial({ color: '#d7d9da', transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -1 }))));
    for (const d of [5, 10, 25, 50]) { const t = canvas(256, 128, (x, w, h) => { x.font = '700 100px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eceeef'; x.fillText(d + ' m', w / 2, h / 2 + 6); }), k = d > 20 ? 2.2 : 1.1; const m = plane(k, k / 2, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .85, depthWrite: false }), [-X + .01, 1.5 + (d > 20 ? .5 : 0), -d], 0, Math.PI / 2); m.renderOrder = 1; }
    // ---- furniture, drawn as one mesh
    this.P = []; const box = (w, h, d, x, y, z, c, solid = true, r = .008) => { const g = rounded(w, h, d, r); g.translate(x, y, z); this.paint(g, c); if (solid) physics.box([x, y, z], [w, h, d], this.solid(solid === true ? 'steel' : solid, .5)); };
    // the weapon wall, on your left
    const wx = -1.78; box(.05, 1.42, 2.7, wx, 1.33, -.15, '#54585d'); for (const z of [-1.44, 1.14]) box(.09, 2.08, .09, wx - .02, 1.04, z, '#2f3236'); box(.5, .045, 2.7, wx + .24, .78, -.15, '#6b6f74', 'wood'); for (const z of [-1.4, 1.1]) box(.05, .76, .05, wx + .43, .38, z, '#2f3236');
    this.wallX = wx + .025;
    // a table with things to knock over
    box(1.5, .045, .55, 0, .74, -4, '#8a6f50', 'wood'); for (const x of [-.68, .68]) for (const z of [-.2, .2]) box(.05, .72, .05, x, .36, -4 + z, '#2f3236');
    // the bench at the firing line, just in front of you
    box(1.5, .05, .46, .1, .93, -.86, '#4a4d52', 'wood', .012); box(1.44, .012, .4, .1, .96, -.86, '#23262a', 'wood', .005); for (const x of [-.6, .8]) box(.06, .9, .4, x, .455, -.86, '#2f3236'); this.bench = { x: .1, y: .967, z: -.86 };
    this.solidAreas = [[-.95, 1.15, -1.3, -.42], [-3, -1.05, -1.75, 1.45], [-1, 1, -4.5, -3.5]];
    // paper targets on stands
    const paper = canvas(512, 720, (x, w, h) => { x.fillStyle = '#e9e5da'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w / 2, h * .45, 210 - i * 36, 0, 7); x.fillStyle = i < 2 ? '#d9d4c6' : i % 2 ? '#24272b' : '#2f3338'; x.fill(); x.strokeStyle = i < 2 ? '#24272b' : '#d9d4c6'; x.lineWidth = 2.5; x.stroke(); } x.beginPath(); x.arc(w / 2, h * .45, 16, 0, 7); x.fillStyle = '#ff6b2c'; x.fill(); x.fillStyle = '#24272b'; x.font = '600 26px system-ui, sans-serif'; x.fillText('DISTRICT', 28, h - 28); }), pm = std({ map: paper });
    for (const [x, z, s] of [[1.5, -5, .55], [-1.8, -10, .6], [1.9, -25, .9], [-.4, -50, 1.5]]) { const h = s * 1.4, y = Math.max(1.35, h / 2 + .45); box(s + .05, h + .05, .03, x, y, z - .02, '#a98f68', false, .003); for (const k of [-1, 1]) box(.035, y + h / 2, .035, x + k * (s / 2 - .04), (y + h / 2) / 2, z - .055, '#6c5a40', false); box(s, .03, .5, x, .015, z - .055, '#2f3236', false); const m = plane(s, h, pm, [x, y, z - .003], 0, 0); m.receiveShadow = true; physics.box([x, y, z - .02], [s, h, .034], this.solid('paper', 1)); }
    // hanging steel
    for (const [x, z, r, d] of [[-3.2, -15, .16, .012], [-2.4, -15, .22, .014], [-1.4, -15, .3, .016], [3.4, -30, .45, .02]]) this.plate(x, z, r, d, box);
    // knock-down plates
    for (let i = 0; i < 5; i++) this.faller(2.9 + i * .62, -8, .2 - i * .018); box(3.1, .05, .12, 4.14, .725, -8.02, '#2f3236'); for (const x of [2.7, 4.14, 5.6]) box(.06, .7, .06, x, .35, -8.02, '#2f3236');
    const furn = this.still(new THREE.Mesh(mergeGeometries(this.P), std({ vertexColors: true, roughness: .62 }))); furn.receiveShadow = furn.castShadow = true; scene.add(furn); this.P = null;
    // loose props
    const canM = [['#b9402f', '#e9e5da'], ['#2c5d7c', '#e9e5da'], ['#d99a2b', '#24272b']].map(([a, b]) => std({ map: canvas(256, 128, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.fillRect(0, 52, w, 26); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); }), metalness: .55, roughness: .34 })), wood = std({ map: canvas(128, 128, (x, w, h) => { x.fillStyle = '#b48a58'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(90,58,28,${.08 + R() * .16})`; x.lineWidth = 1 + R() * 2; const y = R() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(40, y + (R() - .5) * 12, 90, y + (R() - .5) * 12, w, y); x.stroke(); } }), roughness: .7 });
    const canG = new THREE.LatheGeometry([[0, -.06], [.029, -.06], [.033, -.054], [.033, .05], [.029, .058], [.027, .06], [.026, .056], [0, .056]].map(p => new THREE.Vector2(...p)), 20), wg = rounded(.09, .09, .09, .006), add = (m, shape, kind, p, mass) => { m.position.set(...p); m.castShadow = true; scene.add(m); const what = this.solid(kind, 0, true), L = physics.body(m, [shape], { mass, what, on: true, bounce: .25 }); L.kind = kind; this.props.push({ L, p: m.position.clone(), q: m.quaternion.clone() }); };
    [[-.55, 0], [-.43, 0], [-.31, 0], [-.49, 1], [-.37, 1], [-.43, 2]].forEach(([x, k], i) => add(new THREE.Mesh(canG, canM[i % 3]), { radius: .033, half: .06 }, 'can', [x, .824 + k * .1215, -4], .12)); [[.25, 0], [.35, 0], [.45, 0], [.3, 1], [.4, 1], [.35, 2]].forEach(([x, k]) => add(new THREE.Mesh(wg, wood), { size: [.09, .09, .09] }, 'wood', [x, .809 + k * .091, -4], .35));

  }
  still(m) { m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
  paint(g, c) { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.P.push(g); }
  /** what a bullet should know about a surface */
  solid(kind, hole = 1, loose = false) { return { kind, hit: (h, dir, power) => { const sfx = { wall: 'hit-wall', steel: 'hit-steel', paper: 'hit-paper', wood: 'hit-wood', can: 'hit-can' }[kind]; this.sound.play(sfx, h.point, kind === 'steel' ? .5 : .55, 1, 2.5); this.fx.impact(h, kind === 'can' ? 'steel' : kind); if (loose) { const k = Math.min(1.1, .16 + power * .45); h.body.applyImpulseAtPoint({ x: dir.x * k, y: dir.y * k + .12 * k, z: dir.z * k }, h.point, true); } else if (hole) this.fx.hole(h.point, h.normal, (kind === 'paper' ? .02 : .032) * (.8 + power * .35)); } }; }
  plate(x, z, r, d, box) {
    const y = Math.max(1.35, r + .9), top = y + r + .16, g = new THREE.Group(); g.position.set(x, top, z); const steel = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: .35, roughness: .5 }), dark = new THREE.MeshStandardMaterial({ color: '#2b2d30', metalness: .6, roughness: .5 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 36).rotateX(Math.PI / 2), steel); disc.position.y = y - top; g.add(disc); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .22 + r * .15, 6), dark); c.position.set(s * r * .62, -.09, 0); g.add(c); } this.scene.add(g);
    const w = r * 2 + .3; box(w, .05, .05, x, top + .02, z, '#2f3236', true); for (const s of [-1, 1]) box(.05, top, .05, x + s * w / 2, top / 2, z, '#2f3236', true); const o = { g, sp: new Spring(.62 / Math.sqrt(top - y + .2) * .7, .07), yaw: new Spring(1.6, .08), L: top - y, body: null };
    o.body = this.physics.mover([r * 1.8, r * 1.8, d], { kind: 'steel', hit: (h, dir, power) => { this.sound.play('hit-steel', h.point, .9, 1.25 - r * 1.3, 4); this.fx.impact(h, 'steel'); o.sp.v += (dir.z < 0 ? 1 : -1) * power * .55 / (.5 + r * 5); o.yaw.v += (h.point.x - x) / r * power * .9; o.still = 0; } }); this.swing.push(o); this.place(o);
  }
  place(o) { o.g.rotation.set(o.sp.x, o.yaw.x, 0, 'XYZ'); V.set(0, -o.L, 0).applyEuler(o.g.rotation).add(o.g.position); o.body.setNextKinematicTranslation(V); o.body.setNextKinematicRotation(Q.setFromEuler(o.g.rotation)); }
  faller(x, z, h) {
    const w = .15, g = new THREE.Group(); g.position.set(x, .75, z); const m = new THREE.Mesh(rounded(w, h, .014, .005), new THREE.MeshStandardMaterial({ color: '#e07a3a', metalness: .25, roughness: .5 })); m.position.y = h / 2; g.add(m); this.scene.add(g); const o = { g, h, a: 0, v: 0, down: false, t: 0 };
    o.body = this.physics.mover([w, h, .014], { kind: 'steel', hit: (q, dir, power) => { this.sound.play('hit-steel', q.point, .7, 1.45, 3); this.fx.impact(q, 'steel'); if (!o.down) { o.down = true; o.v = -3 - power * 3; } } }); this.fallers.push(o); this.lay(o);
  }
  lay(o) { o.g.rotation.x = o.a; V.set(0, o.h / 2, 0).applyEuler(o.g.rotation).add(o.g.position); o.body.setNextKinematicTranslation(V); o.body.setNextKinematicRotation(Q.setFromEuler(o.g.rotation)); }
  /** everything back where it started */
  reset() { this.fx.clearHoles(); this.fx.clearCases(); for (const o of this.swing) { o.sp.x = o.sp.v = o.yaw.x = o.yaw.v = 0; } for (const o of this.fallers) { o.down = false; } for (const p of this.props) { p.L.obj.position.copy(p.p); p.L.obj.quaternion.copy(p.q); this.physics.put(p.L); } }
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
