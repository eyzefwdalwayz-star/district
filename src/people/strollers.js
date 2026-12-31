// People on their way past: however you walk through the city, somebody is always coming along the pavement. They step into the world where you are not looking, and leave it again far behind you.
import * as THREE from 'three';
import { load } from '../core/pace.js';
import { settings } from '../core/settings.js';
import { dark } from '../core/clock.js';

const V = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
/** the pavements people walk on: along x or z, the middle, from, to, half as wide as there is room */
export const WALKS = [['x', 97, -44, -1.6, .8], ['x', 97, 13.4, 59, .8], ['x', 112.3, -44, 15, .9], ['x', 112.3, 21, 60, .9], ['z', 64, 60, 95, .9], ['z', 82, 81, 108, .9], ['z', 64, 133, 176, .9], ['z', -59.8, 73, 93, .7], ['z', -59.8, 133, 176, .8], ['z', -76.2, 116, 176, .7], ['x', 180, -56, 60, .7], ['x', 196.1, -72, 60, .7], ['x', 235.7, -58, 25, .6], ['x', 252, -69, 14, .5], ['x', 252, 33, 65, .5]];
const LOOKS = [0, 1, 5, 7, 8, 9, 10, 11, 12, 13], MANY = 9;
export class Strollers {
  constructor(game) { this.game = game; this.t = 1; this.list = Array.from({ length: MANY }, (_, i) => { const p = game.people.add({ look: LOOKS[i], x: 0, z: 104, yaw: 0, zone: 'walk' }, game.people.looks[LOOKS[i]]); p.stroll = { off: rnd(0, 3) }; return p; }); }
  /** nobody sees somebody appear there */
  secret(x, z, far) { const g = this.game, H = g.body.head, e = g.headM.elements, dx = x - H.x, dz = z - H.z, d = Math.hypot(dx, dz); if (d < far) return false; V.set(dx, 1.1 - H.y, dz); const l = V.length(); return d > 24 && -(dx * e[8] + dz * e[10]) < .2 * d || !!g.physics.cast(H.clone(), V.divideScalar(l).clone(), l - 1) || d > 62; }
  spot() {
    const g = this.game, H = g.body.head, L = WALKS.filter(([ax, c, a, b]) => { const u = ax === 'x' ? H.x : H.z, w = ax === 'x' ? H.z : H.x; return Math.hypot(c - w, u - Math.min(b, Math.max(a, u))) < 48; }); if (!L.length) return null;
    for (let n = 0; n < 8; n++) { const w = L[Math.random() * L.length | 0], [ax, c, a, b, r] = w, u = rnd(a, b), k = c + rnd(-r, r) * .7, x = ax === 'x' ? u : k, z = ax === 'x' ? k : u, d = Math.hypot(x - H.x, z - H.z); if (d > 72 || !this.secret(x, z, 16) || !g.range.free(V.set(x, 0, z), .3) || g.people.on.some(p => Math.hypot(p.pos.x - x, p.pos.z - z) < 1.6)) continue; return { w, x, z, u, k, on: (ax === 'x' ? H.x : H.z) > u ? 1 : -1 }; } return null;
  }
  put(p, s, beside) { const [ax, c, a, b, r] = s.w, X = ax === 'x', k = beside ? s.k + (s.k > c ? -1 : 1) * .78 : s.k, to = s.on > 0 ? b : a, back = s.on > 0 ? a : b, at = u => X ? [u, k] : [k, u], yaw = X ? s.on > 0 ? -PI / 2 : PI / 2 : s.on > 0 ? PI : 0; p.place = { x: X ? s.u : k, z: X ? k : s.u, yaw, zone: 'walk', path: [at(to), at(back)], rest: [.2, 1.5], speed: s.speed, area: X ? [a, b, c - r - .6, c + r + .6] : [c - r - .6, c + r + .6, a, b] }; p.duty = true; p.stroll.gone = 0; this.game.people.count(); p.reset(); p.wait = 0; p.fadeIn = 1; }
  off(p) { p.duty = false; p.stroll.off = rnd(1, 5); p.reset(); this.game.people.count(); }
  update(dt) {
    if (!(dt > 0) || (this.t -= dt) > 0) return; this.t = .5; const g = this.game, H = g.body.head, out = H.z < 300 && !(g.range.lot.street.hideouts?.sealed), base = Math.min(MANY, Math.round(MANY * load.people * Math.min(1, settings.people / 8))), night = g.sky ? 1 - .55 * dark() : 1, n = out ? Math.round(base * night) : 0; let there = this.list.filter(p => p.duty).length;
    for (const p of this.list) { const s = p.stroll; if (p.duty) { const d = Math.hypot(p.pos.x - H.x, p.pos.z - H.z); if (p.grips.length || p.foe.on || p.state === 'ride') continue; const far = d > 78 || there > n && d > 20 || p.state === 'gone' || !p.up && d > 40; if (far && this.secret(p.pos.x, p.pos.z, p.state === 'gone' ? 0 : 20)) { this.off(p); there--; } } else if ((s.off -= .5) < 0 && there < n && g.people.on.length < 40) { const q = this.spot(); if (!q) { s.off = 1; continue; } q.speed = rnd(1, 1.45); this.put(p, q); there++; /* now and then two walk together */ const o = Math.random() < .3 && there < n && this.list.find(o => !o.duty && o !== p); if (o && q.w[4] > .6) { this.put(o, q, true); there++; } return; } }
  }
}
