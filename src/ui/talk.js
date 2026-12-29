// What people say: a line of words over their head for as long as it takes to read it. Only a few at once, the nearest first.
import * as THREE from 'three';
import { clamp, ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = 768, H = 192, N = 4;
export class Talk {
  constructor(game) { this.game = game; this.slots = Array.from({ length: N }, () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); m.visible = false; m.renderOrder = 6; m.frustumCulled = false; m.name = 'words'; game.scene.add(m); return { c, t, m, who: null, until: 0, k: 0 }; }); this.last = []; }
  /** who says what. sec: how long; without it, as long as the words need */
  say(who, s, sec) {
    const g = this.game, d = who.fig.wp[3].distanceTo(g.body.head); this.last.push(s); if (this.last.length > 30) this.last.shift(); if (d > 13) return false; let o = this.slots.find(q => q.who === who) ?? this.slots.find(q => !q.who) ?? this.slots.reduce((a, b) => a.until < b.until ? a : b); o.who = who; o.shut = false; o.s = s; o.until = g.time + (sec ?? 1.4 + s.length * .055); const x = o.c.getContext('2d'); x.clearRect(0, 0, W, H); x.font = '600 50px system-ui, "Segoe UI", Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = ['']; for (const w of s.split(' ')) { const t = L.at(-1) ? L.at(-1) + ' ' + w : w; if (x.measureText(t).width > W - 70 && L.at(-1)) L.push(w); else L[L.length - 1] = t; } const n = L.length, wide = Math.max(...L.map(l => x.measureText(l).width)) + 56, tall = n * 58 + 26; x.fillStyle = 'rgba(14,16,18,.78)'; x.beginPath(); x.roundRect(W / 2 - wide / 2, H - tall, wide, tall, 24); x.fill(); x.fillStyle = '#f4f1e8'; L.forEach((l, i) => x.fillText(l, W / 2, H - tall + 42 + i * 58)); o.t.needsUpdate = true; return true;
  }
  busy(who) { return this.slots.some(o => o.who === who && this.game.time < o.until); }
  hush(who) { for (const o of this.slots) if (o.who === who) o.until = 0; }
  update(dt) { const g = this.game, h = g.body.head; for (const o of this.slots) { if (!o.who) continue; const on = g.time < o.until && o.who.shown && o.who.state !== 'gone' && o.who.state !== 'down'; o.k += ((on ? 1 : 0) - o.k) * ease(on ? 14 : 9, dt); o.m.visible = o.k > .02; if (g.time < o.until - .35 && on) o.who.mouth = .16 + .2 * Math.abs(Math.sin(g.time * 11) * Math.sin(g.time * 4.3 + 1)); else if (!o.shut) { o.shut = true; o.who.mouth = 0; } if (!on && !o.m.visible) { o.who = null; continue; } const w = o.who.fig.wp[3], d = clamp(w.distanceTo(h), .7, 14), s = .3 + d * .17; o.m.scale.setScalar(s); o.m.position.set(w.x, w.y + .43 + s * H / W * .5, w.z); o.m.lookAt(V.copy(h)); o.m.material.opacity = o.k; } }
}
