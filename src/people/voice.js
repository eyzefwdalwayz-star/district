// Voices. Every person has their own set of takes; nobody talks over themselves, no two people cry out in the same instant, and no take comes twice in a row.
import * as THREE from 'three';
import { settings } from '../core/settings.js';
import { slowFactor } from '../core/time.js';

//             how much it matters, shortest pause after it, loudness
const KIND = { gasp: [1, .5, .5], flinch: [2, .16, .8], oof: [2, .2, .95], hurt: [3, .22, 1], effort: [2, .3, .5], groan: [2, .8, .6], breath: [0, 1, .35], out: [5, .3, .9], none: [9, 0, 0] };
export class Voice {
  constructor(game) { this.game = game; this.now = new Map(); this.last = 0; }
  /** kind of sound, and how strong 0..1 */
  say(p, kind, k = .7) {
    const [rank, gap, vol] = KIND[kind], s = this.game.sound, c = s.ctx, t = this.game.time, w = this.now.get(p); if (w && t < w.until) { if (rank < w.rank || rank === w.rank && t < w.t + Math.min(.32, w.len * .7)) return; this.cut(w); } if (kind === 'none') { this.now.delete(p); p.mouth = 0; return; }
    const set = s.takes[`${kind}-${p.tone < 11 ? p.tone : p.tone % 8}`] ?? s.takes[`${kind}-0`]; p.heard ??= {}; (s.log ??= []).push('voice-' + kind); if (s.log.length > 60) s.log.shift(); const len0 = set?.[0]?.duration ?? .4; if (!set || !c || c.state !== 'running') { this.now.set(p, { rank, t, until: t + len0 + gap, len: len0, k }); return; }
    const used = p.heard[kind] ??= []; let i; const free = set.map((_, i) => i).filter(i => !used.includes(i)); i = free[Math.random() * free.length | 0]; used.push(i); if (used.length >= Math.max(1, set.length - 1)) used.shift();
    const wait = Math.max(0, .045 - (t - this.last)) + Math.random() * .03; this.last = t; const src = c.createBufferSource(), g = c.createGain(), n = c.createPanner(); src.buffer = set[i]; const rate = .96 + Math.random() * .08; src.playbackRate.value = rate * slowFactor(); g.gain.value = vol * (.55 + .5 * k); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = 2.4; n.rolloffFactor = .75; const h = p.fig.wp[3]; n.positionX.value = h.x; n.positionY.value = h.y; n.positionZ.value = h.z; src.connect(g); g.connect(n); n.connect(s.bed); src.start(c.currentTime + wait); const len = set[i].duration / rate, o = { src, g, n, rank, t, len, until: t + len + gap, k, env: set[i].env ??= envelope(set[i]) }; src.onended = () => { n.disconnect(); o.over = true; }; this.now.set(p, o);
  }
  cut(w) { if (!w.src || w.over) return; const c = this.game.sound.ctx, t = c.currentTime; w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.linearRampToValueAtTime(0, t + .05); try { w.src.stop(t + .06); } catch { /* already over */ } }
  /** the sound stays at the mouth, and the mouth moves with it */
  update(dt) {
    for (const [p, w] of this.now) { const a = this.game.time - w.t, on = a < w.len; const lv = !on ? 0 : w.env ? w.env[Math.min(w.env.length - 1, a / w.len * w.env.length | 0)] : Math.sin(Math.min(1, a / w.len) * Math.PI); p.mouth += (lv * (.4 + .6 * w.k) - p.mouth) * (1 - Math.exp(-26 * dt)); if (w.n && !w.over) { const h = p.fig.wp[3]; w.n.positionX.value = h.x; w.n.positionY.value = h.y; w.n.positionZ.value = h.z; } if (this.game.time > w.until && p.mouth < .02) { p.mouth = 0; this.now.delete(p); } }
  }
  /** the bullet itself landing on a body */
  thud(at, power, z) { this.game.sound.play(z === 'head' ? 'hit-head' : power > .75 ? 'hit-body-big' : 'hit-body', at, Math.min(1, .5 + power * .35), 1.08 - power * .1, 2.2); }
}
function envelope(b) { const d = b.getChannelData(0), n = Math.ceil(b.duration * 40), o = new Float32Array(n), w = d.length / n; let m = 1e-4; for (let i = 0; i < n; i++) { let s = 0; for (let k = i * w | 0; k < (i + 1) * w; k += 4) s = Math.max(s, Math.abs(d[k] ?? 0)); o[i] = s; m = Math.max(m, s); } return o.map(x => Math.sqrt(x / m)); }
