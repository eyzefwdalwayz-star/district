// How everything looks when the light changes: one small addition to the standard material, for everything in the game at once.
// Street lamps are not lights: they are painted into a picture of the city seen from above, which every surface looks itself up in. That costs the same for one lamp or for eighty.
import * as THREE from 'three';

export const AREA = [-100, 268, 0, 352], [X0, X1, Z0, Z1] = AREA;
/** x: how dark it is, y: how much of that you see from where you are, z: how wet the ground is, w: nothing yet */
export const U = { nite: { value: new THREE.Vector4() }, pools: { value: null } };
/** where light comes down from: [x, z, how high, how strong] and shop fronts [x0, x1, z0, z1] */
export const LAMPS = [], FRONTS = [];
const C = THREE.ShaderChunk, plain = C.lights_fragment_end;
C.lights_physical_pars_fragment += '\nuniform vec4 nite; uniform sampler2D pools;';
C.lights_fragment_end = `#if defined( STANDARD ) && defined( RE_IndirectDiffuse )
if (nite.x > 0.002) { vec3 nP = transpose(mat3(viewMatrix)) * (-vViewPosition - viewMatrix[3].xyz), nN = normalize(transpose(mat3(viewMatrix)) * normal);
vec3 nT = mix(vec3(1.0), vec3(0.66, 0.82, 1.25), nite.y); irradiance *= nT;

vec3 nL = texture2D(pools, (nP.xz + nN.xz * 0.7 - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(X1 - X0).toFixed(1)}, ${(Z1 - Z0).toFixed(1)})).rgb;
irradiance += nL * nL * nite.x * 9.0 * (0.42 + 0.58 * nN.y) * (1.0 - smoothstep(2.6, 7.2, nP.y)); }
#endif
` + plain;
/** for what is inside a house: no lamps, no moon */
export const inside = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', plain); };
// every standard material gets the numbers, also the ones that change their own shader
{
  const P = THREE.MeshStandardMaterial.prototype, give = s => { s.uniforms.nite = U.nite; s.uniforms.pools = U.pools; }, none = Object.assign((s) => give(s), { toString: () => 'nite' });
  Object.defineProperty(P, 'onBeforeCompile', { configurable: true, get() { return this.obc_ ?? none; }, set(f) { const w = (s, r) => { f.call(this, s, r); give(s); }; w.toString = () => f.toString(); this.obc_ = w; } });
}
/** the picture of all the light that falls on the ground */
export function paint() {
  const k = 4, c = document.createElement('canvas'); c.width = (X1 - X0) * k; c.height = (Z1 - Z0) * k; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; const X = a => (a - X0) * k, Z = b => (b - Z0) * k;
  for (const [a, b, h, s] of LAMPS) { const r = (h * 1.9 + 2.6) * k, g = x.createRadialGradient(X(a), Z(b), 0, X(a), Z(b), r); for (const [t, v] of [[0, .95], [.18, .84], [.4, .52], [.65, .22], [.85, .06], [1, 0]]) g.addColorStop(t, `rgba(255,210,152,${v * s})`); x.fillStyle = g; x.fillRect(X(a) - r, Z(b) - r, 2 * r, 2 * r); }
  x.filter = 'blur(7px)'; for (const [a, b, d, e, s = .5] of FRONTS) { x.fillStyle = `rgba(255,214,158,${s})`; x.fillRect(X(a), Z(d), (b - a) * k, (e - d) * k); } x.filter = 'none';
  const t = U.pools.value = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
U.pools.value = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); U.pools.value.needsUpdate = true;
