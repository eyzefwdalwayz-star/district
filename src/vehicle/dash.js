// The two screens in front of you: speed and revs behind the wheel, and beside it what to do, or where you are.
import * as THREE from 'three';
import { clamp } from '../core/spring.js';

const W = 1024, H = 256, INK = '#eef0ec', DIM = '#8b939b', HOT = '#ff6b2c', FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
// corners: left screen, right screen (top left, top right, bottom left, bottom right)
const QUADS = [[[-.53, 1.109, -.4145], [-.23, 1.109, -.4145], [-.53, .966, -.3705], [-.23, .966, -.3705], 0, 512], [[-.135, 1.097, -.4125], [.135, 1.097, -.4125], [-.135, .939, -.3645], [.135, .939, -.3645], 512, 952]];
export class Dash {
  constructor(car) {
    this.car = car; const c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d'); const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const P = [], U = [], I = []; QUADS.forEach((q, i) => { for (let k = 0; k < 4; k++) P.push(...q[k]); U.push(q[4] / W, 1, q[5] / W, 1, q[4] / W, 0, q[5] / W, 0); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); car.root.add(this.mesh); this.t = 0; this.last = ''; this.boot = 0; this.trail = 0; this.note = null; this.draw();
  }
  wake() { this.boot = 0; this.learnt = 0; }
  say(s) { this.note = { s, t: 2.6 }; }
  update(dt) {
    this.boot += dt; if (this.note && (this.note.t -= dt) < 0) this.note = null; if (this.car.speed > 6) this.learnt = Math.min(9, (this.learnt ?? 0) + dt); if ((this.t -= dt) > 0) return; const m = this.car.move, k = [Math.round(this.car.speed * 2.237), Math.round(m.rpm / 130), m.gear, m.back, this.car.on, this.note?.s, this.learnt > 3, Math.round(m.x * 1.5), Math.round(m.z * 1.5), Math.round(m.yaw * 12), this.boot < 1.2 ? Math.round(this.boot * 12) : 0, this.hint(), this.still].join(); if (k === this.last || !this.car.root.visible) return; this.last = k; this.t = .08; this.draw();
  }
  get still() { return this.car.speed < .6; }
  hint() { const c = this.car; return c.speed < .6 && Object.values(c.doors).some(d => d.a > .3) ? 1 : 0; }
  text(s, x, y, size, col = INK, w = 600, al = 'center') { const c = this.x; c.font = `${w} ${size}px ${FONT}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  draw() {
    const c = this.x, m = this.car.move; c.fillStyle = '#08090b'; c.fillRect(0, 0, W, H); this.tex.needsUpdate = true; if (!this.car.on) return;
    // revs round the outside, speed in the middle
    const k = clamp(this.boot < 1.1 ? Math.sin(clamp(this.boot / 1.1) * Math.PI) : (m.rpm - 0) / 6500), cx = 256, cy = 150, r = 128, a0 = Math.PI * .97, a1 = Math.PI * 2.03; c.lineWidth = 13; c.lineCap = 'butt'; c.strokeStyle = '#23272d'; c.beginPath(); c.arc(cx, cy, r, a0, a1); c.stroke(); c.strokeStyle = '#6b2318'; c.beginPath(); c.arc(cx, cy, r, a0 + (a1 - a0) * .86, a1); c.stroke(); c.strokeStyle = k > .86 ? '#ff3b2c' : HOT; c.beginPath(); c.arc(cx, cy, r, a0, a0 + (a1 - a0) * Math.max(.004, k)); c.stroke(); for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6.5; this.text(String(i), cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26), 19, DIM, 600); }
    this.text(String(Math.round(this.car.speed * 2.237)), cx, cy - 22, 92, INK, 700); this.text('mph', cx, cy + 36, 24, DIM); this.text(m.back ? 'R' : this.car.speed < .15 && !this.car.gas ? 'P' : String(m.gear), cx + 190, 52, 64, HOT, 700); this.text(this.car.label, 58, 26, 19, DIM, 700);
    this.right(c, m);
  }
  right(c, m) {
    const x0 = 512, w = 440, cx = x0 + w / 2; if (this.note) { this.text(this.note.s, cx, 128, 40, INK, 700); return; } if (this.hint()) { this.text('To get out', cx, 76, 28, DIM); this.text('press A or X', cx, 122, 38, INK, 700); this.text('Pull the handle to shut the door', cx, 182, 26, DIM); return; }
    if (!(this.learnt > 3)) { const L = [['Right trigger', 'Gas'], ['Left trigger', 'Brake, then reverse'], ['Either stick', 'Both, with one hand'], ['Door buttons', 'Windows'], ['A or X', 'Get out']]; L.forEach(([a, b], i) => { const y = 32 + i * 48; this.text(a, x0 + 22, y, 23, HOT, 700, 'left'); this.text(b, x0 + 206, y, 22, INK, 500, 'left'); }); return; }
    // the lot from above, turned the way you face
    c.save(); c.beginPath(); c.rect(x0, 0, w, H); c.clip(); c.translate(cx, 160); c.scale(3.6, 3.6); c.rotate(m.yaw); c.translate(-m.x, -m.z); this.car.lot.map(c); c.restore(); c.fillStyle = HOT; c.beginPath(); c.moveTo(cx, 146); c.lineTo(cx + 10, 174); c.lineTo(cx, 167); c.lineTo(cx - 10, 174); c.fill(); if (this.still) { c.fillStyle = 'rgba(8,9,11,.8)'; c.fillRect(x0, 206, w, 50); this.text('A or X to get out', cx, 231, 27, INK, 700); }
  }
}
