// Cash you can see: a sheaf from the register, a banded stack from a safe, loose notes on the ground. One picture holds all of them.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { fresh } from '../core/fresh.js';

const W = 1024, H = 2048, NOTE = { 5: 0, 10: 1, 20: 2, 100: 3 }, L = .156, D = .0664, V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
/** corners of a part of the picture: u0 v0 u1 v1, v counted from the bottom */
const uv = (x, y, w, h) => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H], front = n => uv(1, NOTE[n] * 436 + 1, 1022, 434), BACK = uv(1, 1747, 702, 298), EDGE = uv(706, 1748, 316, 146), BAND = uv(706, 1899, 316, 146);
let mat;
export function money() { if (mat) return mat; const t = new THREE.TextureLoader().load(fresh('assets/ui/notes.webp')); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return mat = new THREE.MeshStandardMaterial({ map: t, roughness: .88, color: '#b3b99b', side: THREE.DoubleSide }); }
class Sheet {
  constructor() { this.P = []; this.U = []; this.I = []; }
  /** a curved sheet: f(u, v) gives the place, r the part of the picture */
  add(f, r, nu, nv) { const b = this.P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { this.P.push(...f(i / nu, j / nv)); this.U.push(r[0] + (r[2] - r[0]) * i / nu, r[1] + (r[3] - r[1]) * j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; this.I.push(a, c, a + 1, c, c + 1, a + 1); } return this; }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
}
/** seeded, so a stack looks the same every time it is made */
const dice = n => () => { n = n * 16807 % 2147483647; return n / 2147483647; };
/** notes standing on edge like a card, face to +z: thick metres through, in a few packs that do not line up; band = held by a paper strap */
function pile(n, thick, band, seed) {
  const S = new Sheet(), r = dice(seed), k = band ? 5 : 3, t = thick / k, F = front(n), bow = band ? .0007 : .0022;
  for (let i = 0; i < k; i++) {
    const z0 = -thick / 2 + i * t, z1 = z0 + t, dx = (r() - .5) * (band ? .0026 : .007), dy = (r() - .5) * (band ? .002 : .005), a = (r() - .5) * (band ? .006 : .05), c = Math.cos(a), s = Math.sin(a), bent = (x, z) => z + bow * Math.cos(x / L * Math.PI) - (band ? .0018 * z / thick * Math.exp(-((x / .03) ** 2)) : 0), at = (x, y, z) => [x * c - y * s + dx, x * s + y * c + dy, bent(x, z)];
    S.add((u, v) => at((u - .5) * L, (v - .5) * D, z1), F, 10, 1); S.add((u, v) => at((.5 - u) * L, (v - .5) * D, z0), BACK, 10, 1);
    const e = [EDGE[0], EDGE[1] + (EDGE[3] - EDGE[1]) * i / k, EDGE[2], EDGE[1] + (EDGE[3] - EDGE[1]) * (i + 1) / k]; for (const q of [-1, 1]) { S.add((u, v) => at((u - .5) * L * -q, D / 2 * q, z0 + v * t), e, 10, 1); S.add((u, v) => at(L / 2 * q, (u - .5) * D * q, z0 + v * t), [e[0], e[1], e[0] + (e[2] - e[0]) * .42, e[3]], 1, 1); }
  }
  if (band) { const w = .031, T = thick / 2 + .0006, h = D / 2 + .0016, zz = z => z + bow, edge = [BAND[0], BAND[1] + (BAND[3] - BAND[1]) * .1, BAND[2], BAND[1] + (BAND[3] - BAND[1]) * .2]; for (const q of [1, -1]) { S.add((u, v) => [(.5 - v) * w * q, (u - .5) * 2 * h, zz(T * q)], BAND, 1, 1); S.add((u, v) => [(u - .5) * w * -q, h * q, zz(-T + v * 2 * T)], edge, 1, 1); } }
  return S.done();
}
/** what there is: which notes, how thick, banded or not, what it is worth */
const KINDS = { 5: [5, .0036, false, 40], 10: [10, .0036, false, 60], 20: [20, .0042, false, 100], strap: [20, .0112, true, 500], gold: [0, .015, false, 750] }, made = {};
/** a small bar of gold: narrower on top, stamped */
let gild; const ingot = () => { const a = .075, b = .026, c = .069, d = .02, h = .0075, P = [[-a, -b, -h], [a, -b, -h], [a, b, -h], [-a, b, -h], [-c, -d, h], [c, -d, h], [c, d, h], [-c, d, h]], f = [[4, 5, 6, 7], [1, 0, 3, 2], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], v = [], u = []; for (const [i, j, k, l] of f) { v.push(...P[i], ...P[j], ...P[k], ...P[i], ...P[k], ...P[l]); const q = i === 4 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[.01, .01], [.02, .01], [.02, .02], [.01, .02]]; for (const n of [0, 1, 2, 0, 2, 3]) u.push(...q[n]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
const gold = () => gild ??= (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 160); x.strokeStyle = 'rgba(110,70,10,.55)'; x.lineWidth = 6; x.strokeRect(20, 18, 472, 124); x.fillStyle = 'rgba(110,70,10,.75)'; x.textAlign = 'center'; x.font = '900 50px Georgia, serif'; x.fillText('LAKE CITY', 256, 78); x.font = '700 30px Arial'; x.fillText('FINE GOLD 999.9', 256, 122); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, color: '#e0aa3c', roughness: .3, metalness: .85 }); })();
export const bundle = k => made[k] ??= k === 'gold' ? ingot() : pile(KINDS[k][0], KINDS[k][1], KINDS[k][2], 77 + KINDS[k][0] * 31 + (k === 'strap' ? 9 : 0));
/** notes that fell: spread about, curled, one or two face down */
export function scatter() { const S = new Sheet(), r = dice(4711); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? .03 + r() * .085 : 0, cx = Math.cos(a) * q, cz = Math.sin(a) * q, y = .0025 + i * .0021, w = r() * 6.28, c = Math.cos(w), s = Math.sin(w), curl = .004 + r() * .011, ph = r() * 3, dn = r() < .3, tw = (r() - .5) * .012; S.add((u, v) => { const x = (u - .5) * L * (dn ? -1 : 1), z = (.5 - v) * D, h = y + curl * (1 - Math.cos((u - .5) * 3 + ph * .3)) + tw * (u - .5) * (v - .5) * 2 + .012 * Math.max(0, u - .8); return [cx + x * c - z * s, h, cz + x * s + z * c]; }, dn ? BACK : front([20, 5, 20, 10, 20, 5, 10, 20, 100][i]), 7, 2); } return S.done(); }
/** its model, made once. Another player may hold one before you ever did */
export function noted(game, kind) { const n = 'cash-' + kind, A = game.assets; if (!A.models[n]) { const g = new THREE.Group(), m = new THREE.Mesh(bundle(kind), kind === 'gold' ? gold() : money()); m.name = 'body'; m.castShadow = m.receiveShadow = true; g.add(m); A.models[n] = g; } return n; }
/** a stack in your hand: into your pocket with A or the trigger, or by letting go of it close to yourself */
export class Notes extends Item {
  /** worth: an amount of your own choosing, out of your pocket */
  constructor(game, kind, worth) {
    const n = noted(game, kind), A = game.assets; super(game, 'cash', n); this.id = n; this.worth = worth ?? KINDS[kind][3]; this.own = worth !== undefined; this.def = {}; this.keep = 400; const t = this.t = KINDS[kind][1]; this.handle('main', A.grips['good-notes'].main, { reach: .1 }); this.loose(.09, { shapes: [{ size: [L, D, Math.max(t, .008)] }], friction: .9, bounce: .02 }); this.body.kind = 'soft';
  }
  /** flat, face up; yaw turns it on the table */
  flat(x, y, z, yaw = 0) { return M.compose(V.set(x, y + Math.max(this.t, .008) / 2 + .0006, z), Q.setFromEuler(E.set(-Math.PI / 2, yaw, 0, 'YXZ')), ONE); }
  lie(x, y, z, yaw) { this.place(this.flat(x, y, z, yaw)); this.game.physics.put(this.body); return this; }
  onGrab(hand) { this.game.sound.play(this.id === 'cash-gold' ? 'grab' : 'bills', hand.palm, .7, 1, 1.1); if (!Notes.told) { Notes.told = true; this.game.hud.note('A puts it in your pocket'); } else if (this.own) this.game.hud.note(`$${this.worth.toLocaleString('en-US')}`); }
  pocket(hand) { const g = this.game, at = hand?.palm.clone() ?? this.root.position.clone(); g.wallet.add(this.worth, false, this.why ?? (this.own ? 'Back in your pocket' : 'A bundle of cash'), this.own ? 'move' : undefined); g.sound.play('pocket-cash', at, .85, 1, 1.2); g.hud.note(`+$${this.worth}`); hand?.input.buzz(.4, 35); this.remove(); }
  letGo(hand) { const H = this.game.body.head, p = hand.palm, last = Object.keys(this.holds).length === 1; super.letGo(hand); if (last && !this.gone && Math.hypot(p.x - H.x, p.z - H.z) < .27 && p.y < H.y - .25 && p.y > H.y - 1.05) this.pocket(hand); }
  update() { super.update(); for (const s of ['right', 'left']) if (this.holds[s]) { const h = this.game.hands[s]; if (h.input.a.hit || h.input.trigger.hit) { this.pocket(h); return; } } }
  knock() { return false; }
}
/** a sheaf that looks like that much */
export const sheaf = n => n >= 300 ? 'strap' : n >= 60 ? '20' : n >= 25 ? '10' : '5';
