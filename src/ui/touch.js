// A small screen or card out in the world that you press with a finger, or point at and pull the trigger.
import * as THREE from 'three';

const V = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion();
export const SANS = 'system-ui, "Segoe UI", Roboto, sans-serif';
/** a flat picture with round corners */
function rounded(w, h, r) { const X = w / 2, Y = h / 2, s = new THREE.Shape().moveTo(X, Y - r).absarc(X - r, Y - r, r, 0, Math.PI / 2).absarc(r - X, Y - r, r, Math.PI / 2, Math.PI).absarc(r - X, r - Y, r, Math.PI, Math.PI * 1.5).absarc(X - r, r - Y, r, Math.PI * 1.5, Math.PI * 2), g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }
export class Screen {
  /** w, h in metres; px = width of the picture; draw(screen) paints it and says where the buttons are */
  constructor(game, w, h, px, draw, { glow = true, reach = 1.5, round = 0 } = {}) { this.game = game; this.w = w; this.h = h; this.W = px; this.H = Math.round(px * h / w); this.reach = reach; const c = this.c = document.createElement('canvas'); c.width = this.W; c.height = this.H; this.x = c.getContext('2d'); const t = this.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.mesh = new THREE.Mesh(round ? rounded(w, h, round) : new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }) : new THREE.MeshStandardMaterial({ map: t, roughness: .7, color: '#d2d2d2', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); this.mesh.name = 'screen'; this.hits = []; this.hot = null; this.paint = draw; this.dirty = true; this.down = {}; }
  btn(id, x, y, w, h, f) { this.hits.push({ id, x, y, w, h, f }); return this.hot === id; }
  rect(x, y, w, h, r, c) { const q = this.x; q.beginPath(); q.roundRect(x, y, w, h, r); q.fillStyle = c; q.fill(); }
  text(s, x, y, k, c, al = 'left', w = 600, f = SANS, max) { const q = this.x; q.font = `${w} ${k}px ${f}`; q.textAlign = al; q.textBaseline = 'middle'; q.fillStyle = c; q.fillText(s, x, y, max); }
  at(x, y) { const u = (x / this.w + .5) * this.W, v = (.5 - y / this.h) * this.H; this.tap = [u, v]; return this.hits.find(b => u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h); }
  update() {
    const g = this.game, m = this.mesh; m.getWorldPosition(V); const far = V.distanceTo(g.body.head); let hot = null, by = null; if (far < this.reach + .6 && !g.panel.open) { m.getWorldQuaternion(Q).invert(); for (const s of ['right', 'left']) {
      const h = g.hands[s], i = h.input; if (!i.on || h.held || h.near) continue; const tip = m.worldToLocal(h.model.jointWorld('index-finger-tip', V)), over = Math.abs(tip.x) < this.w / 2 + .02 && Math.abs(tip.y) < this.h / 2 + .02 && tip.z > -.05 && tip.z < .09;
      if (over) { h.busy = true; const b = this.at(tip.x, tip.y); if (tip.z < .012 && !this.down[s]) { this.down[s] = true; if (b) this.click(b, h); } else if (tip.z > .026) this.down[s] = false; if (b && !hot) { hot = b; by = h; } continue; } this.down[s] = false;
      const o = m.worldToLocal(V.copy(i.pos)), d = D.set(0, 0, -1).applyQuaternion(i.quat).applyQuaternion(Q); if (o.z < .05 || d.z > -.2) continue; const k = -o.z / d.z; if (k > this.reach) continue; const b = this.at(o.x + d.x * k, o.y + d.y * k); if (!b) continue; h.busy = true; if (!hot) { hot = b; by = h; } if (i.trigger.hit) this.click(b, h);
    } } const id = hot?.id ?? null; if (id !== this.hot) { this.hot = id; this.dirty = true; if (id) by.input.buzz(.12, 8); } if (this.dirty && far < 14) { this.dirty = false; this.hits = []; this.paint(this); this.t.needsUpdate = true; }
  }
  click(b, h) { h?.input.buzz(.35, 14); this.game.sound.play(this.tick ?? 'press', this.mesh.getWorldPosition(V), .4); b.f(h); this.dirty = true; }
}
