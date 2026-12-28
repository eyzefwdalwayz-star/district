// Sounds: short recordings, placed in the room. Each name has a few takes so nothing repeats exactly.
import { fresh } from '../core/fresh.js';
import { settings, onSetting } from '../core/settings.js';
import { slowFactor } from '../core/time.js';
export class Sound {
  constructor(base) { this.base = base; this.takes = {}; this.last = {}; this.live = 0; }
  async load() {
    const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return; const c = this.ctx = new C({ latencyHint: 'interactive' }); this.out = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -9; k.ratio.value = 6; k.attack.value = .002; k.release.value = .12; this.out.connect(k); k.connect(c.destination); this.level(); onSetting(n => n === 'volume' && this.level());
    const list = await fetch(fresh(this.base + 'sounds/list.json')).then(r => r.json()); await Promise.all(Object.entries(list).map(async ([n, files]) => { this.takes[n] = await Promise.all(files.map(f => fetch(fresh(this.base + 'sounds/' + f)).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)))); }));
  }
  level() { this.out.gain.value = settings.volume; }
  wake() { this.ctx?.state !== 'running' && this.ctx?.resume(); }
  listen(m) { const l = this.ctx?.listener; if (!l) return; const e = m.elements; if (l.positionX) { l.positionX.value = e[12]; l.positionY.value = e[13]; l.positionZ.value = e[14]; l.forwardX.value = -e[8]; l.forwardY.value = -e[9]; l.forwardZ.value = -e[10]; l.upX.value = e[4]; l.upY.value = e[5]; l.upZ.value = e[6]; } else { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } }
  play(name, pos, gain = 1, rate = 1, near = 1) {
    const T = this.takes[name], c = this.ctx; (this.log ??= []).push(name); if (this.log.length > 60) this.log.shift(); if (!T || c.state !== 'running' || this.live > 40) return; let i = Math.random() * T.length | 0; if (T.length > 1 && i === this.last[name]) i = (i + 1) % T.length; this.last[name] = i;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = T[i]; s.playbackRate.value = rate * (.97 + Math.random() * .06) * slowFactor(); g.gain.value = gain; s.connect(g); this.live++; s.onended = () => { this.live--; g.disconnect(); };
    if (pos) { const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = .8; p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; g.connect(p); p.connect(this.out); } else g.connect(this.out); s.start();
  }
}
