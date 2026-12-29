// Closing hands: from the open hand every person is made with, works out where each point goes when the fingers fold into a fist, and when they wrap round something thin. Done once per look.
import * as THREE from 'three';
import { smooth } from '../core/spring.js';

const RAW = 1 / 16000, FINGERS = [-.048, -.019, .014, .041];
/** two sets of moves for every point, [x, y, z, turn], in the raw units of the model */
export function closing(L, handL, handR) {
  const out = [new Int16Array(L.n * 4), new Int16Array(L.n * 4)]; for (const [bone, side] of [[handL, -1], [handR, 1]]) {
    const at = L.rest[bone], P = []; let low = 0; for (let i = 0; i < L.n; i++) if (L.si[i * 4] === bone) { const x = (L.pos[i * 4] * RAW - at.x) * side, y = L.pos[i * 4 + 1] * RAW + 1 - at.y, z = L.pos[i * 4 + 2] * RAW - at.z; P.push([i, x, y, z]); low = Math.min(low, y); } if (!P.length) continue; const k = -low / .154;
    // the fingers already bend in a little: along = down and towards the palm, from the knuckles
    const KX = -.026 * k, KY = -.08 * k, dx = -.7, dy = -.714, near = z => { let b = 0; for (let f = 1; f < 4; f++) if (Math.abs(z / k - FINGERS[f]) < Math.abs(z / k - FINGERS[b])) b = f; return b; }, tip = [0, 0, 0, 0], TH = P.reduce((a, b) => b[3] < a[3] ? b : a), IN = P.reduce((a, b) => b[3] < -.034 * k && b[2] < a[2] ? b : a, [0, 0, 0, 0]), line = (x, y, z, a, b) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = Math.min(1, Math.max(0, ((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z))); return Math.hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t); }, thumb = (x, y, z) => z < -.03 * k && line(x, y, z, [-.036 * k, -.036 * k, -.044 * k], TH.slice(1)) < line(x, y, z, [KX, KY + .004 * k, -.044 * k], IN.slice(1)); for (const [, x, y, z] of P) if (!thumb(x, y, z)) { const s = (x - KX) * dx + (y - KY) * dy, f = near(z); tip[f] = Math.max(tip[f], s); }
    for (const [n, turns] of [[0, [50, 88, 48]], [1, [22, 62, 40]]]) for (const [i, x, y, z] of P) {
      let X = x, Y = y, Z = z, turn = 0; if (thumb(x, y, z)) { // the thumb folds over the front of the fingers
        const bx = -.036 * k, by = -.036 * k, bz = -.04 * k, u = smooth(0, .03 * k, Math.hypot(x - bx, y - by, z - bz) - .012 * k), a = new THREE.Vector3(-.045, -.05, -.036).normalize(), b = (n ? new THREE.Vector3(-.052, -.03, -.022) : new THREE.Vector3(-.05, -.034, .006)).normalize(), q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(a, b), u), p = new THREE.Vector3(x - bx, y - by, z - bz).applyQuaternion(q); X = bx + p.x; Y = by + p.y; Z = bz + p.z;
      } else { const s = (x - KX) * dx + (y - KY) * dy, side2 = (x - KX) * -dy + (y - KY) * dx, f = near(z), l = tip[f]; if (s > -.012 * k) {
        const J = [.1 * l, .45 * l, .72 * l], R = .012 * k, ang = t => { let a = 0; for (let j = 0; j < 3; j++) a += turns[j] * (n && f === 0 ? .55 : 1) * smooth(J[j] - R, J[j] + R, t); return a * Math.PI / 180; }; let cx = KX, cy = KY, t = -.012 * k; cx += dx * t; cy += dy * t; const N = 24, h = (s - t) / N; for (let e = 0; e < N; e++) { const a = ang(t + h * (e + .5)), c = Math.cos(a), q = Math.sin(a); /* down, then in, then up */ cx += h * (dx * c + dy * q); cy += h * (dy * c - dx * q); } const a = ang(s), c = Math.cos(a), q = Math.sin(a), sx = -dy, sy = dx; X = cx + side2 * (sx * c + sy * q); Y = cy + side2 * (sy * c - sx * q); turn = -a * side; Z = z * (1 - .06 * smooth(0, l, s)); } }
      out[n].set([(X - x) * side / RAW, (Y - y) / RAW, (Z - z) / RAW, turn * 8000], i * 4);
    }
  } return out;
}
