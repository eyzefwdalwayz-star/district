// Your bag, as a page of the menu: a square for every kind of thing, what it is and does, and a tray under the menu that you take things from.
import * as THREE from 'three';
import { GOODS, KINDS, geometry, material, money, SIZE } from '../shop/goods.js';

const PX = 160, INK = '#f2f0ea', DIM = '#9da3aa', HOT = '#ff6b2c', V = new THREE.Vector3(), Q = new THREE.Quaternion();
const SHOW = [['all', 'All'], ['food', 'Food'], ['drink', 'Drinks'], ['health', 'Health'], ['wear', 'Clothes'], ['find', 'Finds']];
export class BagTab {
  constructor(panel) {
    this.p = panel; this.game = panel.game; this.pics = {}; this.show = 'all'; this.sel = null;
    const g = this.tray = new THREE.Group(), box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }; box(.52, .008, .17, 0, 0, 0, '#2c3035'); for (const s of [-1, 1]) { box(.52, .018, .006, 0, .006, s * .085, '#ff6b2c'); box(.006, .018, .176, s * .26, .006, 0, '#ff6b2c'); } g.visible = false; this.game.scene.add(g);
    this.spots = [-.17, 0, .17].map(x => ({ x, wall: false, reach: .14, at: g, pose: new THREE.Matrix4(), item: null }));
  }
  /** a small picture of the thing itself, made once */
  pic(id) {
    if (this.pics[id]) return this.pics[id]; const g = this.game, r = g.renderer, rt = new THREE.WebGLRenderTarget(PX, PX, { samples: 4 }), sc = new THREE.Scene(), m = new THREE.Mesh(geometry(id), material()), z = SIZE(id), lie = /bar|dog|pick/.test(GOODS[id].form); sc.add(m); sc.environment = g.scene.environment; const s = new THREE.DirectionalLight('#fff', 2.2); s.position.set(.6, 1, 1.4); sc.add(s); const l = Math.hypot(...z) * .56, cam = new THREE.OrthographicCamera(-l, l, l, -l, .01, 5); cam.position.set(.45, lie ? .9 : .42, 1).multiplyScalar(1.2); cam.lookAt(0, 0, 0);
    const xr = r.xr.enabled, t = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); const d = new Uint8Array(PX * PX * 4); r.readRenderTargetPixels(rt, 0, 0, PX, PX, d); r.setRenderTarget(t); r.setClearColor(cc, a); r.xr.enabled = xr; r.shadowMap.autoUpdate = sh; rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = PX; const x = c.getContext('2d'), im = x.createImageData(PX, PX); for (let y = 0; y < PX; y++) for (let i = 0; i < PX; i++) { const p = (y * PX + i) * 4, q = ((PX - 1 - y) * PX + i) * 4; for (let k = 0; k < 3; k++) im.data[q + k] = 255 * Math.pow(d[p + k] / 255, 1 / 2.2); im.data[q + 3] = d[p + 3]; } x.putImageData(im, 0, 0); return this.pics[id] = c;
  }
  draw() {
    const p = this.p, c = p.x, bag = this.game.shops.bag, L = bag.list.filter(s => this.show === 'all' || (GOODS[s.id].kind === 'meal' ? 'food' : GOODS[s.id].kind) === this.show); if (!L.includes(this.sel)) this.sel = L[0] ?? null;
    SHOW.forEach(([k, t], i) => p.btn('bag-' + k, t, 48 + i * 121, 140, 113, 56, this.show === k, () => { this.show = k; }, 22)); p.text(`${bag.list.length} of ${bag.slots}`, 770, 226, 22, DIM, 500, 'right');
    for (let i = 0; i < 24; i++) { const x = 48 + i % 6 * 121, y = 244 + (i / 6 | 0) * 121, s = L[i], on = s && s === this.sel, id = 'slot' + i; p.rect(x, y, 113, 113, 12, on ? '#3b3029' : s && p.hot === id ? '#3a3f45' : '#22252a', on ? HOT : null); if (!s) continue; c.drawImage(this.pic(s.id), x + 6, y + 4, 101, 101); if (s.n > 1) { p.rect(x + 72, y + 76, 36, 32, 9, '#0f1113'); p.text(String(s.n), x + 90, y + 93, 23, INK, 700, 'center'); } if (s.hot) { p.rect(x + 7, y + 8, 14, 14, 7, '#d8402c'); } else if (s.st) { p.rect(x + 6, y + 6, 74, 24, 6, '#8a5a1c'); p.text('STOLEN', x + 43, y + 19, 16, '#ffe2ae', 800, 'center'); } p.hits.push({ id, x, y, w: 113, h: 113, f: () => { this.sel = s; } }); }
    const s = this.sel, X = 816; if (!s) { p.text('Your bag is empty', X, 300, 32, INK, 600); this.lines('Hold something and press A or X to put it away.', X, 350, 400, 26, DIM); return; }
    const g = GOODS[s.id], does = []; if (g.heal) does.push(g.heal >= 100 ? 'Full health' : `+${g.heal} health`); if (g.air) does.push('Breath back'); if (g.boost) does.push('Run longer'); c.drawImage(this.pic(s.id), X + 90, 146, 220, 220); let y = 398; y = this.lines(g.name, X, y, 408, 36, INK, 700); p.text(KINDS[g.kind] + (g.price ? ` · ${money(g.price)}` : ''), X, y + 4, 24, DIM); y += 50; y = this.lines(g.says ?? '', X, y, 408, 26, INK); if (does.length) { p.text(does.join(' · '), X, y + 10, 25, '#7fd08a', 600); y += 40; } if (s.hot) p.text('Not paid for', X, y + 10, 25, '#ff7a68', 600); else if (s.st) p.text('Stolen. Sell it to Vince or Big Moe', X, y + 10, 23, '#f0b85a', 600);
    if (g.w) { p.text(`On you: ${GOODS[this.game.outfit.on[g.w.slot]].name}`, X, 600, 24, DIM, 500); p.btn('puton', 'Put on', X, 640, 198, 84, !s.hot, () => this.put(s), 32); } p.btn('takeout', 'Take out', g.w ? X + 210 : X, 640, g.w ? 198 : 408, 84, !g.w, () => this.out(s), 32); p.btn('toss', this.sure === s ? 'Tap again to throw away' : 'Throw away', X, 740, 408, 68, false, () => { if (this.sure === s) { bag.take(s); this.sure = null; } else this.sure = s; }, 26); if (this.sure && this.sure !== s) this.sure = null;
  }
  /** change clothes straight from the bag */
  put(s) { const g = this.game, bag = g.shops.bag, id = s.id; if (s.hot) { g.hud.note('Pay for it first'); return; } if (g.outfit.on[GOODS[id].w.slot] === id) { g.hud.note('You already wear one'); return; } bag.take(s); if (g.outfit.wear(id)) g.outfit.felt(this.p.root.position, GOODS[id]); else bag.add(id); }
  lines(s, x, y, w, k, col, wt = 500) { const c = this.p.x; let l = ''; for (const q of s.split(' ')) { c.font = `${wt} ${k}px system-ui, "Segoe UI", Roboto, sans-serif`; if (l && c.measureText(l + ' ' + q).width > w) { this.p.text(l, x, y, k, col, wt); y += k * 1.28; l = q; } else l = l ? l + ' ' + q : q; } this.p.text(l, x, y, k, col, wt); return y + k * 1.28; }
  out(s) {
    const spot = this.spots.find(q => !q.item); if (!spot) { this.game.hud.note('The tray is full'); return; } const z = SIZE(s.id); spot.pose.makeRotationY(.25).setPosition(spot.x, .005 + z[1] / 2, 0); this.game.shops.bring(s, spot); this.game.sound.play('pouch', this.tray.position, .8);
  }
  update() {
    const p = this.p, on = p.open && p.tab === 'Bag', bag = this.game.shops.bag; if (bag.seen !== this.was) { this.was = bag.seen; p.dirty = true; } if (on) { V.set(0, -.5, .13).applyMatrix4(p.root.matrixWorld); this.tray.position.copy(V); Q.copy(p.root.quaternion); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(Q); this.tray.rotation.set(0, Math.atan2(f.x, f.z), 0); this.tray.updateMatrixWorld(true); } this.tray.visible = on;
    if (!on) for (const q of this.spots) if (q.item) { const it = q.item; if (!bag.add(it.what_, it.of, !it.of && it.stolen)) { it.unpark(); it.drop(V.set(0, 0, 0), new THREE.Vector3()); } else it.remove(); }
  }
}
