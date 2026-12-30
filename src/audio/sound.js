// Sounds: short recordings, placed in the room. Each name has a few takes so nothing repeats exactly.
import { fresh } from '../core/fresh.js';
import { settings, onSetting } from '../core/settings.js';
import { slowFactor } from '../core/time.js';
/** the takes of one sound: silence before it starts is skipped (a sound has to come with what made it), and none is much louder than the others */
function even(T) {
  for (const b of T) {
    const d = b.getChannelData(0), r = b.sampleRate, w = Math.round(r * .05); let top = 0, loud = 0; for (let i = 0; i < d.length; i += 3) top = Math.max(top, Math.abs(d[i])); let i = 0; while (i < d.length && Math.abs(d[i]) < top * .05) i++; b.from = i < d.length ? Math.max(0, i / r - .004) : 0;
    for (let q = i; q < d.length; q += w) { let e = 0, n = 0; for (let j = q; j < Math.min(d.length, q + w); j += 5) { e += d[j] * d[j]; n++; } if (n > 100 || q === i) loud = Math.max(loud, e / n); } b.loud = Math.sqrt(loud) || 1e-4;
  }
  const L = T.map(b => b.loud).sort((a, b) => a - b), m = L[L.length >> 1]; for (const b of T) b.vol = T.length > 1 ? Math.min(2.2, Math.max(.5, (m / b.loud) ** .75)) : 1;
}
export class Sound {
  constructor(base) { this.base = base; this.takes = {}; this.last = {}; this.live = 0; }
  async load() {
    const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return; const c = this.ctx = new C({ latencyHint: 'interactive' }); this.out = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -7; k.knee.value = 4; k.ratio.value = 9; k.attack.value = .004; k.release.value = .16; const low = c.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 160; low.gain.value = 3; this.bed = c.createGain(); this.bed.connect(this.out); const mute = this.mute = c.createBiquadFilter(); mute.type = 'lowpass'; mute.frequency.value = 21000; mute.Q.value = .3; this.out.connect(mute); mute.connect(low); low.connect(k); k.connect(c.destination); this.level(); onSetting(n => n === 'volume' && this.level());
    const files_ = {}, get = f => files_[f] ??= fetch(fresh(this.base + 'sounds/' + f)).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)), slice = (b, at, d) => { const r = b.sampleRate, o = c.createBuffer(1, Math.ceil(d * r), r); o.getChannelData(0).set(b.getChannelData(0).subarray(Math.floor(at * r), Math.floor(at * r) + o.length)); return o; };
    const list = await fetch(fresh(this.base + 'sounds/list.json')).then(r => r.json()); await Promise.all(Object.entries(list).map(async ([n, files]) => { this.takes[n] = await Promise.all(files.map(async f => typeof f === 'string' ? get(f) : slice(await get(f[0]), f[1], f[2]))); even(this.takes[n]); }));
  }
  level() { this.out.gain.value = settings.volume; }
  wake() { this.ctx?.state !== 'running' && this.ctx?.resume(); }
  listen(m) { const l = this.ctx?.listener; if (!l) return; const e = m.elements; if (l.positionX) { l.positionX.value = e[12]; l.positionY.value = e[13]; l.positionZ.value = e[14]; l.forwardX.value = -e[8]; l.forwardY.value = -e[9]; l.forwardZ.value = -e[10]; l.upX.value = e[4]; l.upY.value = e[5]; l.upZ.value = e[6]; } else { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } }
  /** the gun itself, in the hand that fired it. Everything else dips for a moment */
  shot(name, pos, quiet, burst) {
    const c = this.ctx; if (quiet) { this.play('quiet-' + name, pos, .6, 1, 2.2); return; } this.play('shot-' + name, pos, 1, 1, 2.6, this.out);
    if (!c || c.state !== 'running') return; const t = c.currentTime, b = this.bed.gain; b.cancelScheduledValues(t); b.setValueAtTime(.45, t); b.linearRampToValueAtTime(1, t + .4);
  }
  /** right beside a blast: everything is far away for a moment, and your ears ring */
  deaf(k) { const c = this.ctx; if (!c || c.state !== 'running' || k <= 0) return; const t = c.currentTime + .16, f = this.mute.frequency; f.cancelScheduledValues(t); f.setValueAtTime(21000, t); f.exponentialRampToValueAtTime(21000 * (1 - k) ** 2 + 420, t + .08); f.setValueAtTime(21000 * (1 - k) ** 2 + 420, t + .5 + k * 1.3); f.exponentialRampToValueAtTime(21000, t + 1.4 + k * 2.8); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 3650; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022 * k * settings.volume, t + .1); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2 + k * 2.6); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 4.2); }
  /** a sound that goes on until it is stopped. set(gain, rate, pos) as often as you like */
  loop(name, near = 1) {
    const T = this.takes[name], c = this.ctx; if (!T || c?.state !== 'running') return null; const s = c.createBufferSource(), g = c.createGain(), p = c.createPanner(); s.buffer = T[0]; s.loop = true; g.gain.value = 0; p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = .8; s.connect(g); g.connect(p); p.connect(this.bed); s.start(0, Math.random() * T[0].duration);
    return { set(v, rate, pos) { const t = c.currentTime; g.gain.setTargetAtTime(v, t, .03); s.playbackRate.setTargetAtTime(rate * slowFactor(), t, .03); if (pos) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } }, stop() { g.gain.setTargetAtTime(0, c.currentTime, .05); s.stop(c.currentTime + .4); s.onended = () => p.disconnect(); } };
  }
  play(name, pos, gain = 1, rate = 1, near = 1, to = this.bed) {
    const T = this.takes[name], c = this.ctx; (this.log ??= []).push(name); if (this.log.length > 60) this.log.shift(); if (!T || c.state !== 'running' || this.live > 40 && to !== this.out /* a shot is never left out */) return; let i = Math.random() * T.length | 0; if (T.length > 1 && i === this.last[name]) i = (i + 1) % T.length; this.last[name] = i;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = T[i]; s.playbackRate.value = rate * (.97 + Math.random() * .06) * slowFactor(); { const v = gain * (T[i].vol ?? 1), t = c.currentTime, end = t + (T[i].duration - (T[i].from ?? 0)) / s.playbackRate.value; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .0015); g.gain.setValueAtTime(v, Math.max(t + .002, end - .014)); g.gain.linearRampToValueAtTime(0, Math.max(t + .003, end)); } s.connect(g); this.live++; s.onended = () => { this.live--; g.disconnect(); };
    if (pos) { const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = .8; p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; g.connect(p); p.connect(to); } else g.connect(to); s.start(0, T[i].from ?? 0);
  }
}
