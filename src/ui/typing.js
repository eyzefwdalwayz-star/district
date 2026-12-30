// A keyboard that hangs in front of you while you write on the phone. Press the keys with a finger, or point and pull the trigger.
import * as THREE from 'three';
import { Screen } from './touch.js';

const V = new THREE.Vector3(), F = new THREE.Vector3(), ROWS = [['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'], ['1234567890', '!?.,:;\'"-', '$+=%&()/', '@#*<>']], QUICK = ['On my way', 'Where are you?', 'Meet me here', 'Need a ride?', 'Yes', 'No'];
export class Typing {
  constructor(game) { this.game = game; this.s = new Screen(game, .42, .236, 960, q => this.draw(q), { reach: 1.1, round: .012 }); this.s.tick = 'phone-tap'; this.s.mesh.visible = false; this.s.mesh.renderOrder = 4; game.scene.add(this.s.mesh); this.text = ''; this.on = false; }
  /** what: said above the line. ok(text) when they press the blue key */
  open(what, max, ok, verb = 'Send', text = '') { Object.assign(this, { what, max, ok, verb, text, on: true, up: !text, page: 0 }); this.place(); this.s.mesh.visible = true; this.s.dirty = true; }
  close() { this.on = false; this.s.mesh.visible = false; }
  place() { const H = this.game.body.head, e = this.game.headM.elements, m = this.s.mesh; F.set(-e[8], 0, -e[10]); if (F.lengthSq() < .01) F.set(0, 0, -1); F.normalize(); m.position.copy(H).addScaledVector(F, .43).setY(H.y - .35); m.rotation.set(-.72, Math.atan2(-F.x, -F.z), 0, 'YXZ'); m.updateMatrixWorld(true); }
  type(c) { if (this.text.length + c.length <= this.max) this.text += c; else this.game.sound.play('nope', this.s.mesh.position, .25); }
  draw(q) {
    const { W, H } = q; q.rect(0, 0, W, H, 0, '#d3d6dd'); q.rect(12, 10, W - 24, 66, 14, '#fff'); const t = this.text; q.x.font = '500 32px system-ui, "Segoe UI", Roboto, sans-serif'; let s = t; while (s && q.x.measureText(s).width > W - 190) s = s.slice(1); q.text(s || this.what, 32, 44, 32, t ? '#111' : '#9a9da6', 'left', 500); const w = s ? q.x.measureText(s).width : 0; q.rect(34 + w, 24, 3, 40, 1, '#1f7cf5'); q.text(`${t.length}/${this.max}`, W - 34, 44, 20, '#9a9da6', 'right', 600);
    const key = (id, s, x, y, w, h, f, c = '#fff', ink = '#111', k = 36) => { const hot = q.btn(id, x, y, w, h, f); q.rect(x + 4, y + 6, w - 8, h - 8, 10, '#a9adb8'); q.rect(x + 4, y + 4, w - 8, h - 8, 10, hot ? '#8fbcff' : c); q.text(s, x + w / 2, y + h / 2 + 1, k, ink, 'center', 600, undefined, w - 16); }, R = ROWS[this.page], h = 78, c = W / 10;
    QUICK.forEach((s, i) => key('q' + i, s, i * W / 6, 80, W / 6, 58, () => { this.type((this.text && !this.text.endsWith(' ') ? ' ' : '') + s); }, '#eceef3', '#1f62ea', 23)); R.forEach((L, r) => { const x0 = (W - L.length * c) / 2, y = 140 + r * h; [...L].forEach((a, i) => { const s = this.up && !this.page ? a.toUpperCase() : a; key('k' + r + i, s, x0 + i * c, y, c, h, () => { this.type(s); this.up = false; }); }); });
    const y = 140 + 3 * h; key('up', '⇧', 0, y, c * 1.4, h, () => { this.up = !this.up; }, this.up ? '#fff' : '#b4b8c3'); key('del', '⌫', W - c * 1.4, y, c * 1.4, h, () => { this.text = [...this.text].slice(0, -1).join(''); if (!this.text) this.up = true; }, '#b4b8c3'); const z = y + h, l = H - z - 4;
    key('page', this.page ? 'abc' : '!?$', 0, z, c * 1.6, l, () => { this.page = 1 - this.page; }, '#b4b8c3', '#111', 27); key('no', 'Close', c * 1.6, z, c * 1.5, l, () => this.close(), '#b4b8c3', '#111', 27); key('space', 'space', c * 3.1, z, c * 4.7, l, () => this.type(' '), '#fff', '#777', 26); key('ok', this.verb, c * 7.8, z, c * 2.2, l, () => { const t = this.text.trim(); if (!t) return; this.close(); this.ok(t); }, '#1f7cf5', '#fff', 30);
  }
  update() { if (!this.on) return; const g = this.game; if (!g.phone.held) return this.close(); if (V.copy(this.s.mesh.position).setY(0).distanceTo(F.copy(g.body.head).setY(0)) > .85) this.place(); this.s.update(); }
}
