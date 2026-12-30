// The camera in the phone: a small picture of what is behind it, and a photo when you press the button.
import * as THREE from 'three';

const PW = 320, PH = 240, OW = .0724 * 336 / 360;
const LOOK = `vec3 fit(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537,b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}
vec3 film(vec3 c){const mat3 I=mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777),O=mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602);return clamp(O*fit(I*(c/0.6)),0.0,1.0);}`;
export class Lens {
  constructor(game, phone) {
    this.game = game; this.t = 0; const rt = this.rt = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, samples: 2 }); this.cam = new THREE.PerspectiveCamera(58, PW / PH, .06, 95); const mat = (tail, toneMapped) => new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: `uniform sampler2D map;varying vec2 u;${LOOK}void main(){vec3 c=texture2D(map,u).rgb;${tail}}`, toneMapped });
    const v = this.view = new THREE.Mesh(new THREE.PlaneGeometry(OW, OW * PH / PW), mat('gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', true)); v.position.set(0, .0195, .0056); v.visible = false; phone.root.add(v); this.phone = phone;
    this.out = new THREE.WebGLRenderTarget(PW, PH); this.flat = new THREE.Scene(); this.flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('c=film(c);c=mix(c*12.92,1.055*pow(max(c,vec3(0.0)),vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));gl_FragColor=vec4(c,1.0);', false))); this.flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  }
  /** the first time all materials have to learn to draw into a small picture: that happens beside the game, not in the middle of it */
  warm() { if (this.job) return; const r = this.game.renderer, t = r.getRenderTarget(); r.setRenderTarget(this.rt); try { this.job = r.compileAsync(this.game.scene, this.cam); } catch { this.job = Promise.resolve(); } r.setRenderTarget(t); const go = () => { this.ready = true; this.phone.screen.dirty = true; }; this.job.then(go, go); setTimeout(go, 4000); }
  render(shot) {
    const g = this.game, r = g.renderer, p = this.phone, xr = r.xr.enabled, sh = r.shadowMap.autoUpdate, t = r.getRenderTarget(), hide = [p.root, g.hud?.root, g.typing?.s.mesh].filter(o => o?.visible); p.root.updateMatrixWorld(true); if (g.camera && this.cam.far !== g.camera.far) { this.cam.far = g.camera.far; this.cam.updateProjectionMatrix(); } this.cam.position.setFromMatrixPosition(p.root.matrixWorld); this.cam.quaternion.setFromRotationMatrix(p.root.matrixWorld); this.cam.updateMatrixWorld(true); for (const o of hide) o.visible = false; r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(g.scene, this.cam); let px = null;
    if (shot) { r.setRenderTarget(this.out); r.render(this.flat, this.flatCam); px = new Uint8Array(PW * PH * 4); r.readRenderTargetPixels(this.out, 0, 0, PW, PH, px); } r.setRenderTarget(t); r.xr.enabled = xr; r.shadowMap.autoUpdate = sh; for (const o of hide) o.visible = true; return px;
  }
  /** a photo, as the inside of a small jpeg */
  shoot() { const px = this.render(true), c = document.createElement('canvas'); c.width = PW; c.height = PH; const x = c.getContext('2d'), d = x.createImageData(PW, PH); for (let y = 0; y < PH; y++) d.data.set(px.subarray((PH - 1 - y) * PW * 4, (PH - y) * PW * 4), y * PW * 4); x.putImageData(d, 0, 0); for (const k of [.72, .55, .4, .25]) { const s = c.toDataURL('image/jpeg', k).split(',')[1]; if (s.length < 40000) return s; } return null; }
  /** six pictures a second are enough to aim by, and cost little */
  update(dt) { const on = this.phone.held && this.phone.app === 'camera' && !this.phone.shot; if (on) this.warm(); if (this.view.visible !== !!(on && this.ready)) { this.view.visible = !!(on && this.ready); this.t = 0; } if (on && this.ready && (this.t -= dt) <= 0) { this.t = .16; this.render(); } }
}
