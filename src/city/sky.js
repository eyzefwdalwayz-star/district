// Day, night and weather: the light on everything, the sky, fog, rain, wet streets and the lamps of cars.
import * as THREE from 'three';
import { U, FRONTS, paint, AREA } from './nightfall.js';
import { hour, dark, low, weather } from '../core/clock.js';
import { CARS } from '../weapons/material.js';
import { clamp, ease, smooth } from '../core/spring.js';

const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), c = s => new THREE.Color(s);
const OPEN = 1.42, NIGHT = .23, RANGE = 44, DROPS = 1300, RINGS = 260, BEAMS = 12;
const SUN = { day: c('#fff6ea'), low: c('#ff9c5a'), night: c('#9db6ff') }, HAZE = { day: c('#c3cacc'), low: c('#c99a80'), night: c('#10151f'), rain: c('#8f999f'), k: c('#000') };
export class Sky {
  constructor(game) {
    this.game = game; const st = this.st = game.range.lot.street, scene = game.scene; this.k = null; this.up = 0; this.at = new THREE.Vector2(1e9, 0); this.grim = 0;
    /* light that falls out of the shops */ for (const [a, b, z0, z1] of st.rooms ?? []) FRONTS.push([a - 1.6, b + 1.6, z0 - 2.4, z1 + 2.4, .34]); paint(); scene.fog = new THREE.FogExp2('#c3cacc', .0012);
    this.dome(); this.rain(); this.beams(); this.out = Object.entries(st.mats).filter(([k, m]) => k !== 'in' && m.isMeshStandardMaterial).map(e => e[1]); this.inn = Object.values(st.mats.in).filter(m => m.isMeshStandardMaterial && !this.out.includes(m)); this.train = [];
  }
  // ---------- what it is made of
  dome() {
    const old = game_dome(this.game), m = old.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false, uniforms: { day: { value: old.material.map }, night: { value: old.userData.night }, k: { value: new THREE.Vector4() }, haze: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u;varying float h;void main(){u=uv;h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `uniform sampler2D day;uniform sampler2D night;uniform vec4 k;uniform vec3 haze;varying vec2 u;varying float h;void main(){vec3 d=texture2D(day,u).rgb;float up=smoothstep(0.02,0.55,h),g=dot(d,vec3(0.3,0.6,0.1));
/* clear: the grey between the clouds turns blue */d=mix(d,mix(d,vec3(0.13,0.30,0.60)*(0.55+g),up*0.85+0.1),k.z*(1.0-smoothstep(0.62,0.86,g)*0.8));
/* the sun low over the roofs */d=mix(d,d*mix(vec3(1.35,0.72,0.45),vec3(0.74,0.62,0.82),up),k.y);
vec3 n=vec3(0.010,0.014,0.028)*(0.5+g*1.6)+vec3(0.085,0.050,0.026)*exp(-max(h,0.0)*9.0);vec3 l=texture2D(night,u).rgb;n+=l*l*vec3(1.1)*mix(1.0,k.z*1.0+0.12,step(0.075,h));
vec3 q=mix(d,n,k.x);gl_FragColor=vec4(mix(q,haze,k.w*(1.0-0.55*up)),1.0);
#include <colorspace_fragment>
}` }); this.sky = m.uniforms;
  }
  rain() {
    // how high things are round you, seen from above: rain stops at the first roof
    this.high = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const cam = this.eye = new THREE.OrthographicCamera(-RANGE / 2, RANGE / 2, RANGE / 2, -RANGE / 2, 1, 80); cam.rotation.x = -Math.PI / 2; this.level = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: '#include <common>\nvarying float y;void main(){\n#include <begin_vertex>\n#include <project_vertex>\nvec4 w=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\ny=(modelMatrix*w).y;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y,y,y,1.0);}', blending: THREE.NoBlending });
    const u = this.wet = { t: { value: 0 }, at: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector2() }, high: { value: this.high.texture }, k: { value: 0 }, tint: { value: new THREE.Color() } }, head = `uniform float t;uniform vec3 at;uniform vec2 mid;uniform sampler2D high;uniform float k;attribute vec4 rnd;varying float a;varying vec2 q;float roof(vec2 p){vec2 v=(p-mid)/${RANGE.toFixed(1)};return texture2D(high,vec2(v.x+0.5,0.5-v.y)).r;}`;
    const inst = (g, n, vs, fs) => { const i = new THREE.InstancedBufferGeometry(); i.index = g.index; i.attributes.position = g.attributes.position; const r = new Float32Array(n * 4); for (let j = 0; j < r.length; j++) r[j] = Math.random(); i.setAttribute('rnd', new THREE.InstancedBufferAttribute(r, 4)); i.instanceCount = n; const m = new THREE.Mesh(i, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, vertexShader: head + vs, fragmentShader: 'uniform vec3 tint;varying float a;varying vec2 q;' + fs + '\n' })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; this.game.scene.add(m); return m; };
    this.drops = inst(new THREE.PlaneGeometry(1, 1), DROPS, 'void main(){vec2 w=mod(rnd.xy*22.0-at.xz,22.0)-11.0+at.xz;float s=8.5+rnd.w*2.5,y=at.y+7.0-mod(rnd.z*12.0+t*s,12.0);vec3 p=vec3(w.x+(y-at.y)*0.05,y,w.y),f=normalize(cross(vec3(0.05,1.0,0.0),cameraPosition-p));float d=distance(p,cameraPosition);vec3 v=p+f*position.x*(0.005+d*0.0017)+vec3(0.05,1.0,0.0)*position.y*(0.32+0.16*rnd.w);a=k*step(roof(w)+0.05,y)*step(rnd.x*0.999,0.35+0.65*k)*smoothstep(0.5,1.6,d)*(1.0-smoothstep(7.0,11.0,d));q=position.xy;gl_Position=a>0.001?projectionMatrix*viewMatrix*vec4(v,1.0):vec4(2.0);}', 'void main(){float e=(1.0-abs(q.x)*2.0)*smoothstep(0.5,0.1,abs(q.y));gl_FragColor=vec4(tint,a*e*0.75);\n#include <colorspace_fragment>\n}');
    this.rings = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), RINGS, 'void main(){float n=t*2.4+rnd.w*7.0,f=fract(n),i=floor(n);vec2 r=fract(rnd.xy+vec2(i*0.7548,i*0.5698)),w=mod(r*15.0-at.xz,15.0)-7.5+at.xz;float y=roof(w);vec3 p=vec3(w.x,y+0.012,w.y);float d=distance(p,cameraPosition);a=k*(1.0-f)*step(y,at.y+0.2)*(1.0-smoothstep(4.5,7.5,d));q=position.xz;gl_Position=a>0.001?projectionMatrix*viewMatrix*vec4(p+position*(0.02+0.09*f),1.0):vec4(2.0);}', 'void main(){float l=length(q)*2.0;float e=smoothstep(0.55,0.8,l)*(1.0-smoothstep(0.8,1.0,l));gl_FragColor=vec4(tint,a*e*0.7);\n#include <colorspace_fragment>\n}');
  }
  /** the light of cars on the road: one mesh for all of them */
  beams() {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const x = cv.getContext('2d'); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const t = i / 25, y = 250 - t * 240, r = 9 + t * 34, g = x.createRadialGradient(64 + s * (17 + t * 9), y, 0, 64 + s * (17 + t * 9), y, r); g.addColorStop(0, `rgba(255,240,212,${.17 * (1 - t) ** 1.1 + .012})`); g.addColorStop(1, 'rgba(255,240,212,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(5.4, 11).rotateX(-Math.PI / 2).translate(0, 0, -7.4), m = this.beam = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }), BEAMS); m.frustumCulled = false; m.count = 0; m.renderOrder = 2; this.game.scene.add(m);
  }
  // ---------- a frame
  update(real) {
    const g = this.game, H = g.body.head, h = hour(), w = weather(), k = this.k ??= { x: -1 }, first = k.x < 0, to = (n, v, r = .12) => { k[n] = first ? v : k[n] + (v - k[n]) * ease(r, real); }, D = dark(h), L = low(h) * (1 - D * .5);
    to('x', D, .6); to('low', L, .6); to('clear', w === 'clear' ? 1 : w === 'fog' ? .1 : 0); to('rain', w === 'rain' ? .6 : w === 'storm' ? 1 : 0); to('fog', w === 'fog' ? 1 : w === 'storm' ? .22 : w === 'rain' ? .12 : 0, .07); to('wet', k.rain > .15 ? 1 : 0, k.rain > .15 ? .05 : .02); const inn = this.st.indoors(H) || g.perch?.on?.bus ? 1 : 0; to('inn', inn, 5);
    // how bright it is
    const grey = 1 - .3 * k.rain - .12 * k.fog, out = (OPEN + (NIGHT - OPEN) * k.x) * (1 - .22 * k.low * (1 - k.x)) * (grey + (1 - grey) * k.x), mine = out + (OPEN - out) * k.inn; g.scene.environmentIntensity = mine; const E = g.scene.environment, set = (m, v) => { m.envMap = E; m.envMapIntensity = v; };
    if (Math.abs(out - (this.was ?? -1)) > .002 || this.env !== E) { this.was = out; this.env = E; for (const m of this.out) set(m, out); for (const m of this.inn) set(m, OPEN); } for (const m of CARS) set(m, out);
    { /* one of the others a frame is enough */ const P = [...g.people.list, ...g.people.others], p = P[this.up = (this.up + 1) % Math.max(1, P.length)]; const m = p?.fig?.mesh?.material; if (m && !Array.isArray(m)) set(m, this.st.indoors(p.fig.at) ? OPEN : out); }
    const sun = g.sun; sun.intensity = (2.45 * (1 - k.x) * (1 - .55 * k.rain - .5 * k.fog + .35 * k.clear) + .62 * k.x * (1 - .5 * k.rain)) * (1 - .45 * k.low * (1 - k.x)); sun.color.copy(SUN.day).lerp(SUN.low, k.low * .85).lerp(SUN.night, k.x);
    U.nite.value.set(k.x, k.x * (1 - k.inn), k.wet, 0); this.sky.k.value.set(k.x, k.low, k.clear, clamp(k.fog * .95 + k.rain * .35)); const c = this.sky.haze.value.copy(HAZE.day).lerp(HAZE.rain, k.rain * .7).lerp(HAZE.low, k.low * .6).lerp(HAZE.night, k.x); g.scene.fog.color.copy(c); g.scene.fog.density = .0011 + .021 * k.fog + .0035 * k.rain; this.showers(real, H, k); this.lights(k); this.hear(real, H, k, inn);
  }
  showers(real, H, k) {
    const on = k.rain > .02, u = this.wet; this.drops.visible = this.rings.visible = on; if (!on) { this.at.x = 1e9; return; } u.t.value = (u.t.value + real) % 4096; u.at.value.copy(H); u.k.value = k.rain; u.tint.value.setRGB(.8, .85, .9).multiplyScalar(1 - .68 * k.x); this.drops.geometry.instanceCount = Math.round(DROPS * (.4 + .6 * k.rain)); if (Math.hypot(H.x - this.at.x, H.z - this.at.y) > 8) this.look(H);
  }
  /** the picture from above: only when you have gone a good way */
  look(H) {
    const g = this.game, r = g.renderer, s = g.scene, cam = this.eye, t = r.getRenderTarget(), xr = r.xr.enabled, sh = r.shadowMap.autoUpdate, bg = s.background, hide = [this.drops, this.rings, this.beam, g.avatar?.root, g.hud?.root, g.phone?.root, g.fx?.root, ...Object.values(g.hands).map(h => h.model?.root)].filter(o => o?.visible); this.at.set(H.x, H.z); this.wet.mid.value.set(H.x, H.z); cam.position.set(H.x, 60, H.z); cam.updateMatrixWorld(true); for (const o of hide) o.visible = false; s.background = null; s.overrideMaterial = this.level; r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.high); r.clear(); r.render(s, cam); r.setRenderTarget(t); r.xr.enabled = xr; r.shadowMap.autoUpdate = sh; s.overrideMaterial = null; s.background = bg; for (const o of hide) o.visible = true;
  }
  lights(k) {
    const g = this.game, m = this.beam; let n = 0; if (k.x > .25) for (const c of g.garage.list) { if (n >= BEAMS || !(c.on || c.speed > .4) || !c.root.visible) continue; const s = c.move; Q.setFromAxisAngle(UP, s.yaw); M.compose(V.set(s.x, g.range.heightAt(s.x, s.z) + .025, s.z), Q, S.set(1, 1, 1)); m.setMatrixAt(n++, M); } m.count = n; m.visible = n > 0; m.material.opacity = smooth(.25, .7, k.x) * .9; if (n) m.instanceMatrix.needsUpdate = true;
    /* the one real lamp lights the way of the car you drive, unless you hold a flashlight */ const c = g.car, l = g.lights.spot; if (c?.seated && c.on && k.x > .3 && l.intensity < 1) { V.set(0, .7, -1.9).applyMatrix4(c.root.matrixWorld); l.position.copy(V); l.target.position.set(0, .1, -14).applyMatrix4(c.root.matrixWorld); l.target.updateMatrixWorld(); l.angle = .62; l.intensity = 130 * k.x; this.ours = true; } else if (this.ours) { this.ours = false; l.angle = .3; if (!g.lights.lit) l.intensity = 0; }
  }
  hear(real, H, k, inn) {
    const s = this.game.sound, L = this.loops ??= {}, set = (n, v) => { if (v > .01 && !L[n]) L[n] = s.loop(n, 6); if (L[n]) { if (v <= .01) { L[n].stop(); L[n] = null; } else L[n].set(v, 1, V.copy(H).setY(H.y + 2)); } }; const roof = clamp(k.inn + (this.game.car?.seated ? .8 : 0)); set('rain', k.rain * .55 * (1 - .82 * roof)); set('rain-roof', k.rain * .5 * roof);
    if (k.rain > .8) { this.boom = (this.boom ?? 9) - real; if (this.boom < 0) { this.boom = 24 + Math.random() * 50; const a = Math.random() * 6.28; s.play('thunder', V.set(H.x + Math.cos(a) * 30, 30, H.z + Math.sin(a) * 30), inn ? .5 : .9, .9 + Math.random() * .2, 30); } }
  }
}
const game_dome = g => g.range.lot.dome;
