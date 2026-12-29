// The old test hall, kept as a workshop for the automated tests: open the page with ?room=hall. It is not part of the game.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { Range, HALL, canvas, rounded, R } from './range.js';
import { GATE } from './lot.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion();

function concrete(base, joints) { return canvas(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { const r = 20 + R() * 70, px = R() * w, py = R() * h, a = .022; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, R() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); } } const d = x.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (R() - .5) * 7; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0); if (joints) { x.strokeStyle = 'rgba(0,0,0,.24)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 1; x.strokeRect(2, 2, w - 4, h - 4); } }); }

export class Hall extends Range {
  get hall() { return true; }
  get home() { return [0, 0, 0]; }
  /** the room, its lanes, and what there is to shoot at */
  build({ box, std, plane }) {
    const scene = this.scene, physics = this.physics, { x: X, back: B, far: F, h: H } = HALL, len = B - F, mid = (B + F) / 2;
    const tex = (t, u, v) => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); t.needsUpdate = true; return t; }, floorT = concrete('#5c5f63', true), wallT = concrete('#85888c', true);
    this.floor = plane(X * 2, len, std({ map: tex(floorT, X, len / 2), roughness: .72 }), [0, 0, mid], -Math.PI / 2, 0); this.floor.receiveShadow = true;
    const wm = std({ map: tex(wallT, len / 2.5, 2) }), wm2 = std({ map: tex(wallT, X * 2 / 2.5, 2) }); plane(len, H, wm, [-X, H / 2, mid], 0, Math.PI / 2); plane(len, H, wm, [X, H / 2, mid], 0, -Math.PI / 2); plane(X * 2, H, wm2, [0, H / 2, F], 0, 0); /* the back wall leaves room for the gateway */ const back = (x0, x1, y0, y1) => { const w = x1 - x0, h = y1 - y0, m = plane(w, h, wm2, [(x0 + x1) / 2, (y0 + y1) / 2, B], 0, Math.PI), u = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, 1 - (u.getX(i) * -w + x1 + X) / (X * 2), (y0 + u.getY(i) * h) / H); physics.box([(x0 + x1) / 2, (y0 + y1) / 2, B + .25], [w, h, .5], this.solid('wall')); }; back(-X, GATE.x0, 0, H); back(GATE.x1, X, 0, H); back(GATE.x0, GATE.x1, GATE.h, H);
    plane(X * 2, len, std({ color: '#5a5d61' }), [0, H, mid], Math.PI / 2, 0);
    physics.box([0, -.25, mid], [X * 2, .5, len], this.solid('wall')); for (const s of [-1, 1]) physics.box([s * (X + .25), H / 2, mid], [.5, H, len], this.solid('wall')); physics.box([0, H / 2, F - .25], [X * 2, H, .5], this.solid('wall')); physics.box([0, H + .25, mid], [X * 2, .5, len], this.solid('wall'));
    // light strips between the roof beams, lanes and distance lines on the floor
    const glow = [], L = [], beam = [], duct = [], put = (list, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); list.push(g); }, line = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, .004, (z0 + z1) / 2); L.push(g); };
    for (let z = B - 2; z > F + 2; z -= 6) for (const x of [-16, -9.6, -3.2, 3.2, 9.6, 16]) put(glow, .24, .05, 3.8, x, H - .42, z - 1.5); for (let z = B - 6.5; z > F; z -= 6) put(beam, X * 2, .36, .22, 0, H - .18, z); for (const x of [-12.8, -6.4, 0, 6.4, 12.8]) put(beam, .16, .3, len, x, H - .15, mid); for (const x of [-X + .3, X - .3]) for (let z = B - 6.5; z > F; z -= 12) put(beam, .6, H, .5, x, H / 2, z);
    scene.add(this.still(new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ color: '#fffaf0' })))); scene.add(this.still(new THREE.Mesh(mergeGeometries(beam), std({ color: '#4a4e53', roughness: .7 }))));
    for (const d of [5, 10, 15, 25, 35, 50, 60]) line(-3.9, 3.9, -d - .03, -d + .03); for (const d of [5, 10, 15, 20]) line(-14.6, -4.6, -d - .03, -d + .03); for (const x of [-3.96, 3.96]) line(x - .03, x + .03, F, -2.2); line(4.6, X - .4, -2.63, -2.57); line(-14.6, -4.6, -2.63, -2.57); line(-3.9, 3.9, -2.03, -1.97); scene.add(this.still(new THREE.Mesh(mergeGeometries(L), new THREE.MeshBasicMaterial({ color: '#d7d9da', transparent: true, opacity: .7, polygonOffset: true, polygonOffsetFactor: -1 }))));
    const word = (s, w, h, k, col = '#eceeef') => { const c = canvas(w, h, (x) => { x.font = `750 ${k}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, w / 2, h / 2 + k * .05); }); return new THREE.MeshBasicMaterial({ map: c, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); };
    for (const [xs, D] of [[-3.1, [5, 10, 15, 25, 35, 50, 60]], [-13.7, [5, 10, 15, 20]]]) for (const d of D) { const k = d < 12 ? .8 : d < 30 ? 1.5 : 2.6, m = plane(k, k, word(String(d), 256, 256, 150), [xs, .006, -d - k * .5 + .12], -Math.PI / 2, 0); m.renderOrder = 1; }
    // each part of the hall has its name over it
    for (const [s, x, w] of [['CLOSE', -9.6, 3.2], ['LONG', 0, 2.6], ['OPEN FLOOR', 11.8, 5]]) { const b = new THREE.Mesh(rounded(w, .62, .07, .02), std({ color: '#23262a', roughness: .55 })); b.position.set(x, 3.75, -3); scene.add(this.still(b)); const m = plane(w, .62, word(s, Math.round(w * 200), 124, 76), [x, 3.75, -2.962], 0, 0); m.renderOrder = 2; const r = []; for (const q of [-1, 1]) put(r, .025, H - 4.05, .025, x + q * (w / 2 - .2), (H + 4.05) / 2, -3); scene.add(this.still(new THREE.Mesh(mergeGeometries(r), std({ color: '#2f3236' })))); }
    // a table with things to knock over
    box(1.5, .045, .55, 0, .74, -4, '#8a6f50', 'wood'); for (const x of [-.68, .68]) for (const z of [-.2, .2]) box(.05, .72, .05, x, .36, -4 + z, '#2f3236');
    this.floor_(box);
    this.solidAreas.push([-1, 1, -4.5, -3.5], ...this.blocks.filter(b => b[4] === undefined || b[4] > .35)); this.blocks.push([-1, 1, -4.4, -3.6]);
    // paper targets on stands
    const paper = canvas(512, 720, (x, w, h) => { x.fillStyle = '#e9e5da'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w / 2, h * .45, 210 - i * 36, 0, 7); x.fillStyle = i < 2 ? '#d9d4c6' : i % 2 ? '#24272b' : '#2f3338'; x.fill(); x.strokeStyle = i < 2 ? '#24272b' : '#d9d4c6'; x.lineWidth = 2.5; x.stroke(); } x.beginPath(); x.arc(w / 2, h * .45, 16, 0, 7); x.fillStyle = '#ff6b2c'; x.fill(); x.fillStyle = '#24272b'; x.font = '600 26px system-ui, sans-serif'; x.fillText('DISTRICT', 28, h - 28); }), pm = std({ map: paper });
    for (const [x, z, s] of [[1.5, -5, .55], [-1.8, -10, .6], [1.9, -25, .9], [-.4, -50, 1.5]]) { const h = s * 1.4, y = Math.max(1.35, h / 2 + .45); box(s + .05, h + .05, .03, x, y, z - .02, '#a98f68', false, .003); for (const k of [-1, 1]) box(.035, y + h / 2, .035, x + k * (s / 2 - .04), (y + h / 2) / 2, z - .055, '#6c5a40', false); box(s, .03, .5, x, .015, z - .055, '#2f3236', false); const m = plane(s, h, pm, [x, y, z - .003], 0, 0); m.receiveShadow = true; physics.box([x, y, z - .02], [s, h, .034], this.solid('paper', 1)); }
    // hanging steel
    for (const [x, z, r, d] of [[-3.2, -15, .16, .012], [-2.4, -15, .22, .014], [-1.4, -15, .3, .016], [3.4, -30, .45, .02]]) this.plate(x, z, r, d, box);
    // knock-down plates
    for (let i = 0; i < 5; i++) this.faller(2.9 + i * .62, -8, .2 - i * .018); box(3.1, .05, .12, 4.14, .725, -8.02, '#2f3236'); for (const x of [2.7, 4.14, 5.6]) box(.06, .7, .06, x, .35, -8.02, '#2f3236');
    this.blocks.push([-X - .3, GATE.x0, 5.9, 6.6], [GATE.x1, X + .3, 5.9, 6.6]);
    const canM = [['#b9402f', '#e9e5da'], ['#2c5d7c', '#e9e5da'], ['#d99a2b', '#24272b']].map(([a, b]) => std({ map: canvas(256, 128, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.fillRect(0, 52, w, 26); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); }), metalness: .55, roughness: .34 })), wood = std({ map: canvas(128, 128, (x, w, h) => { x.fillStyle = '#b48a58'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(90,58,28,${.08 + R() * .16})`; x.lineWidth = 1 + R() * 2; const y = R() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(40, y + (R() - .5) * 12, 90, y + (R() - .5) * 12, w, y); x.stroke(); } }), roughness: .7 });
    const canG = new THREE.LatheGeometry([[0, -.06], [.029, -.06], [.033, -.054], [.033, .05], [.029, .058], [.027, .06], [.026, .056], [0, .056]].map(p => new THREE.Vector2(...p)), 20), wg = rounded(.09, .09, .09, .006), add = (m, shape, kind, p, mass) => { m.position.set(...p); m.castShadow = true; scene.add(m); const what = this.solid(kind, 0, true), L = physics.body(m, [shape], { mass, what, on: true, bounce: .25 }); L.kind = kind; this.props.push({ L, p: m.position.clone(), q: m.quaternion.clone() }); };
    [[-.55, 0], [-.43, 0], [-.31, 0], [-.49, 1], [-.37, 1], [-.43, 2]].forEach(([x, k], i) => add(new THREE.Mesh(canG, canM[i % 3]), { radius: .033, half: .06 }, 'can', [x, .824 + k * .1215, -4], .12)); [[.25, 0], [.35, 0], [.45, 0], [.3, 1], [.4, 1], [.35, 2]].forEach(([x, k]) => add(new THREE.Mesh(wg, wood), { size: [.09, .09, .09] }, 'wood', [x, .809 + k * .091, -4], .35));
  }
  regulars() { const PI = Math.PI; return [
      { look: 0, x: -8.2, z: -6, yaw: PI, area: [-14, -4.8, -20, -4.6] }, { look: 2, x: 9.4, z: -6.4, yaw: PI, path: [[7.2, -6.2], [12.4, -5.6], [13.2, -8.6], [7.6, -7.8]], rest: [.4, 2.6], area: [5, 18.5, -20, -3.6] }, { look: 1, x: -10.8, z: -10.5, yaw: PI - .15, area: [-14, -4.8, -20, -4.6] }, { look: 5, x: .9, z: -13, yaw: PI, path: [[-2.9, -13], [2.9, -13]], rest: [.6, 2], area: [-3.6, 3.6, -22, -5.5] },
      { look: 4, x: 14.2, z: -13.2, yaw: PI + .25, area: [12.9, 15.9, -14, -12] }, { look: 7, x: -7, z: -14, yaw: PI, path: [[-13, -14.5], [-5.4, -14.5]], rest: [.2, 1.6], speed: 1.5, area: [-14, -4.8, -20, -4.6] }]; }
  /** dividers, the open floor and the stations */
  floor_(box) {
    const solid = (w, h, d, x, z, c, kind = 'wall', y0 = 0) => { box(w, h, d, x, y0 + h / 2, z, c, kind, .02); this.blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, y0 + h]); }, top = (w, h, d, x, z, c) => { solid(w, h, d, x, z, c, 'wood'); this.tops.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h]); };
    // low dividers between the lanes, open near the end so people can pass
    for (const x of [-4.25, 4.25]) for (let z = -4.2; z > -22; z -= 3.6) { solid(.12, .92, 3.2, x, z, '#7d8186'); box(.16, .05, 3.24, x, .945, z, '#d8743a', false, .02); }
    // open floor: a platform with steps, blocks to fall over, a rail and a ramp of crates
    top(3.6, .8, 2.6, 14.4, -13, '#8b8f94'); for (let i = 0; i < 3; i++) top(1.5, .2 * (3 - i), .34, 14.4, -11.53 + i * .34, '#7b7f85'); box(3.66, .05, .07, 14.4, .79, -11.69, '#d8743a', false, .01);
    solid(2.2, 1.02, .3, 8.4, -9.5, '#7d8186'); box(2.24, .05, .34, 8.4, 1.04, -9.5, '#d8743a', false, .015); solid(.3, 1.02, 2.2, 17.6, -6.4, '#7d8186'); box(.34, .05, 2.24, 17.6, 1.04, -6.4, '#d8743a', false, .015);
    for (const [x, z, h, y] of [[10.9, -17.6, .7, 0], [11.7, -17.5, .7, 0], [11.25, -17.55, .7, .7], [6.4, -17.2, .7, 0]]) { box(.7, h, .7, x, y + h / 2, z, '#a98256', 'wood', .012); for (const s of [-1, 1]) { box(.72, .07, .72, x, y + h / 2 + s * (h / 2 - .04), z, '#8c683f', false, .008); } if (!y) this.blocks.push([x - .35, x + .35, z - .35, z + .35, h]); }
    box(3, .05, .05, 8.6, .98, -19.2, '#2f3236'); box(3, .04, .04, 8.6, .52, -19.2, '#2f3236'); for (const x of [7.12, 8.6, 10.08]) box(.05, .96, .05, x, .48, -19.2, '#2f3236'); this.blocks.push([7.1, 10.1, -19.25, -19.15, 1]);
    // the stations: a bench each, with the weapons that belong there
    for (const [x, w] of [[-9.4, 2.7], [11.4, 2.3], [2.65, 1.5]]) { box(w, .05, .52, x, .93, -1.6, '#4a4d52', 'wood', .012); box(w - .06, .012, .46, x, .96, -1.6, '#23262a', 'wood', .005); for (const s of [-1, 1]) box(.06, .9, .44, x + s * (w / 2 - .08), .455, -1.6, '#2f3236'); box(w - .2, .05, .05, x, .2, -1.6, '#2f3236'); this.blocks.push([x - w / 2, x + w / 2, -1.9, -1.3]); }
    this.stations = [['pistol', -10.45], ['revolver', -9.75], ['smg', -8.85], ['shotgun', 10.95], ['smg', 12.05], ['carbine', 2.65]].map(([id, x]) => ({ id, x, y: .967, z: -1.6, wide: 0 }));
  }
  faller(x, z, h) {
    const w = .15, g = new THREE.Group(); g.position.set(x, .75, z); const m = new THREE.Mesh(rounded(w, h, .014, .005), new THREE.MeshStandardMaterial({ color: '#e07a3a', metalness: .25, roughness: .5 })); m.position.y = h / 2; g.add(m); this.scene.add(g); const o = { g, h, a: 0, v: 0, down: false, t: 0 };
    o.body = this.physics.mover([w, h, .014], { kind: 'steel', swing: true, hit: (q, dir, power) => { this.sound.play('hit-steel', q.point, .7, 1.45, 3); this.fx.impact(q, 'steel'); if (!o.down) { o.down = true; o.v = -3 - power * 3; } } }); this.fallers.push(o); this.lay(o);
  }
}
