// Dirt on a car: a small map wrapped round it, from nose to tail and over the roof. Water takes it off where it hits, driving puts it back.
import * as THREE from 'three';

const NZ = 26, NA = 24, MID = .55, LOW = 2.15, V = new THREE.Vector3(), none = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); none.needsUpdate = true;
/** what every car's paint has, clean or not (weapons/material.js) */
export const film = () => ({ map: { value: none }, inv: { value: new THREE.Matrix4() }, half: { value: 2.4 } });
export class Dirt {
  constructor(car, coat) { this.car = car; this.d = new Uint8Array(NZ * NA); const t = this.tex = new THREE.DataTexture(this.d, NZ, NA, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapT = THREE.RepeatWrapping; this.on(coat); }
  /** which paint it lies on */
  on(coat) { const f = coat.userData.film; f.map.value = this.tex; f.inv.value = this.car.inv; f.half.value = this.car.half[1]; }
  angle(j) { return ((j + .5) / NA - .5) * 6.2832; }
  /** the underside does not count: nobody sees it */
  side(j) { return Math.abs(this.angle(j)) < LOW; }
  fill(v) { for (let j = 0; j < NA; j++) for (let i = 0; i < NZ; i++) this.d[j * NZ + i] = this.side(j) ? 255 * Math.min(1, v * (.72 + .28 * Math.sin(i * 1.7 + j * 2.3) + .25 * (Math.random() - .5))) : 0; this.tex.needsUpdate = true; }
  more(v) { this.left = (this.left ?? 0) + v * 255; const n = Math.floor(this.left); if (!n) return; this.left -= n; for (let j = 0; j < NA; j++) if (this.side(j)) for (let i = 0; i < NZ; i++) this.d[j * NZ + i] = Math.min(235, this.d[j * NZ + i] + n); this.tex.needsUpdate = true; }
  get level() { let s = 0, n = 0; for (let j = 0; j < NA; j++) if (this.side(j)) for (let i = 0; i < NZ; i++) { s += this.d[j * NZ + i]; n++; } return s / n / 255; }
  /** water at a place in the world; k = how much, r = how wide */
  wash(p, k, r) {
    V.copy(p).applyMatrix4(this.car.inv); const a = Math.atan2(V.x, V.y - MID), h = this.car.half[1]; let got = false; for (let j = 0; j < NA; j++) { if (!this.side(j)) continue; let da = Math.abs(this.angle(j) - a); if (da > Math.PI) da = 6.2832 - da; da *= .85; if (da > r * 2) continue; for (let i = 0; i < NZ; i++) { const dz = ((i + .5) / NZ * 2 - 1) * h - V.z, d = (da * da + dz * dz) / (r * r); if (d > 4) continue; const q = j * NZ + i, was = this.d[q]; if (!was) continue; this.d[q] = Math.max(0, was - Math.ceil(255 * k * Math.exp(-d * 1.2))); got = true; } } if (got) this.tex.needsUpdate = true; return got;
  }
}
