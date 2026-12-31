// One material for every weapon part. The vertex colour says what each spot is made of (B), how shaded it is (R) and how worn its edge is (G).
import * as THREE from 'three';
import { film } from '../vehicle/dirt.js';

// colour, roughness, metalness, grain (how much the fine noise shows), bump (stipple height), wear (how much bare metal shows on edges)
const P = [
  ['#34373b', .42, .78, .5, 0, .85],   // 0 black: coated steel
  ['#54585e', .32, .95, .4, 0, .5],    // 1 steel
  ['#a9adb3', .2, 1, .3, 0, .2],       // 2 bright steel
  ['#303236', .58, 0, .5, 0, .16],   // 3 polymer
  ['#1f2022', .8, 0, .2, 1, .05],     // 4 grip: stippled polymer
  ['#101011', .92, 0, .3, .2, 0],      // 5 rubber
  ['#4a2917', .4, 0, 0, 0, .18],      // 6 wood
  ['#c08a35', .24, 1, .3, 0, .1],      // 7 brass
  ['#0a1016', .06, .2, 0, 0, 0],       // 8 glass
  ['#d9d7cf', .6, 0, .2, 0, 0],        // 9 white paint
  ['#b3261c', .5, 0, .3, 0, .1],       // 10 red
  ['#5dffa0', .4, 0, 0, 0, 0],         // 11 glowing sight dots
  ['#8b7452', .64, 0, .5, .15, .15],   // 12 tan polymer
  ['#050505', .95, 0, 0, 0, 0],        // 13 inside of a barrel
  ['#a8532e', .3, 1, .3, 0, .1],       // 14 copper
  ['#4b5056', .5, .6, .4, 0, .5],      // 15 grey alloy
  ['#a32a22', .48, 0, .4, 0, .1],      // 16 shell plastic
  ['#ff6b2c', .5, 0, .3, 0, .1],       // 17 accent
  ['#1a3a55', .03, .6, 0, 0, 0],       // 18 coated lens
  ['#2c4a6b', .5, .1, .4, 0, .1],      // 19 blue
  ['#a8763f', .36, 0, 0, 0, .1],       // 20 ash: pale wood, the grain runs up
  ['#b4b9bf', .24, 1, .8, 0, .1],      // 21 blade: brushed steel, brushed across
  ['#1f4a50', .44, .1, .5, 0, .95],    // 22 paint on steel, chipped at the edges
  ['#1b1c1e', .86, 0, .5, .35, 0],     // 23 cloth tape
  ['#6d1216', .2, .35, 0, 0, 0],       // 24 car paint
  ['#b07a45', .52, 0, .35, .22, 0],    // 25 tan leather
  ['#2c2f35', .74, 0, .4, .3, 0],      // 26 soft dark skin
  ['#33363c', .97, 0, 1.2, .1, 0],     // 27 carpet
  ['#7d4f2a', .55, 0, .35, .22, 0],    // 28 brown leather
  ['#e4d8bd', .55, 0, .2, 0, 0],       // 29 cream piping and thread
  ['#f4f8ff', .1, 0, 0, 0, 0],         // 30 white lamp
  ['#c4120c', .12, 0, 0, 0, 0],        // 31 red lamp
  ['#4d5538', .6, 0, .6, .12, .3],     // 32 olive paint
  ['#173d1c', .05, 0, 0, 0, 0],       // 33 green bottle glass
  ['#4a2206', .05, 0, 0, 0, 0],       // 34 brown bottle glass
  ['#8b4a37', .95, 0, 1.5, .16, .1],    // 35 brick
  ['#cfc4aa', .97, 0, .7, .25, 0],     // 36 rag
  ['#7f868c', .5, .3, .5, 0, .5],      // 37 grey can
  ['#d9a21c', .52, 0, .3, 0, .2],      // 38 yellow paint
];
const pal = P.map(([c, r]) => { const k = new THREE.Color(c); return new THREE.Vector4(k.r, k.g, k.b, r); });
const pal2 = P.map(([, , m, g, b, w]) => new THREE.Vector4(m, g, b, w));

let noise = null;
/** R fine grain, G long scratches, B stipple height, A wood rings */
function noiseTex() {
  if (noise) return noise;
  const N = 256, d = new Uint8Array(N * N * 4); let s = 1234567;
  const R = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const grid = n => { const a = Float32Array.from({ length: n * n }, R); return (x, y) => { const u = x * n / N, v = y * n / N, i = u | 0, j = v | 0, f = u - i, g = v - j, q = (a, b) => (b % n) * n + (a % n), h = f * f * (3 - 2 * f), k = g * g * (3 - 2 * g); return (a[q(i, j)] * (1 - h) + a[q(i + 1, j)] * h) * (1 - k) + (a[q(i, j + 1)] * (1 - h) + a[q(i + 1, j + 1)] * h) * k; }; };
  const n1 = grid(16), n2 = grid(48), n3 = grid(128), w1 = grid(6);
  const scr = new Float32Array(N * N);
  for (let k = 0; k < 90; k++) { let x = R() * N, y = R() * N; const a = (R() - .5) * .9, l = 20 + R() * 90, o = .25 + R() * .75; for (let t = 0; t < l; t++) { scr[((y | 0) & 255) * N + ((x | 0) & 255)] = Math.max(scr[((y | 0) & 255) * N + ((x | 0) & 255)], o * Math.sin(t / l * Math.PI)); x += Math.cos(a); y += Math.sin(a); } }
  const st = new Float32Array(N * N), C = 21; // stipple: rounded dots, a jittered grid
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const cx = (i + .5 + (j & 1) * .5 + (R() - .5) * .35) * N / C, cy = (j + .5 + (R() - .5) * .35) * N / C, r = 4.4 + R() * 1.4; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const q = Math.hypot(x, y) / r; if (q < 1) { const p = (((cy + y) | 0) & 255) * N + (((cx + x) | 0) & 255); st[p] = Math.max(st[p], Math.sqrt(1 - q * q)); } } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = (y * N + x) * 4, q = y * N + x; d[p] = 255 * (n1(x, y) * .35 + n2(x, y) * .35 + n3(x, y) * .3); d[p + 1] = 255 * scr[q]; d[p + 2] = 255 * st[q]; const w = Math.sin((y / N * 9 + w1(x, y) * 1.6 + n2(x, y) * .12) * Math.PI * 2); d[p + 3] = 255 * (.5 + .5 * w); }
  noise = new THREE.DataTexture(d, N, N); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.anisotropy = 4; noise.needsUpdate = true; return noise;
}

/** how bright the brake lamps are */
export const LAMP = { value: 0 };
let shared = null;
export function weaponMaterial() { if (!shared) { shared = surface(pal, LAMP); shared.userData.paint = pal[24]; } return shared; }
/** all of them, so the night can fall on them (city/sky.js) */
export const CARS = [];
/** a car of another colour, with its own brake lamps */
export function carMaterial(paint, lamp) { const p = pal.map(v => v.clone()), k = new THREE.Color(paint); p[24].set(k.r, k.g, k.b, p[24].w); const f = film(), m = surface(p, lamp, f); m.userData.film = f; m.userData.paint = p[24]; CARS.push(m); return m; }
/** the same paint for a whole row of cars drawn at once: each brings its own colour along */
export function manyCars() { return surface(pal.map(v => v.clone()), LAMP, null, true); }
function surface(pal, lamp, film, many) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1 });
  m.name = 'weapon'; m.customProgramCacheKey = () => many ? 'cars' : film ? 'car' : 'weapon';
  m.onBeforeCompile = s => {
    s.uniforms.uPal = { value: pal }; s.uniforms.uPal2 = { value: pal2 }; s.uniforms.uNz = { value: noiseTex() }; s.uniforms.uLamp = lamp;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDat;varying vec3 vDat;varying vec3 vOp;varying vec3 vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDat=aDat.rgb;vOp=position;vOn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vDat;varying vec3 vOp;varying vec3 vOn;uniform vec4 uPal[${P.length}];uniform vec4 uPal2[${P.length}];uniform sampler2D uNz;uniform float uLamp;
vec4 gP,gQ,gN;float gW,gId;`)
      .replace('#include <map_fragment>', `float gq=floor(vDat.b*64.0+0.5);gId=mod(gq,2.0)<0.5?gq*0.5:32.0+floor(gq*0.5);int id=int(gId);gP=uPal[id];gQ=uPal2[id];
vec3 an=abs(vOn);vec2 uv=an.x>max(an.y,an.z)?vOp.zy:an.y>an.z?vOp.zx:vOp.xy;gN=texture2D(uNz,(id==20?uv.yx:uv)*(id==6||id==20?vec2(3.0,21.0):id==21?vec2(6.0,60.0):vec2(id==4||id==23?25.0:16.0)));vec4 big=texture2D(uNz,uv*5.3+0.31);
vec3 alb=gP.rgb;if(id==20)alb=mix(alb*0.74,alb*1.16,gN.a*0.55+0.45*big.r);if(id==6)alb=mix(alb*0.6,alb*1.22,gN.a*0.6+0.4*big.r);
alb*=1.0+(gN.r-0.5)*gQ.y*0.5+(big.r-0.5)*gQ.y*0.35;
/* bare metal where an edge has rubbed, broken up by the noise */gW=smoothstep(0.5,1.05,vDat.g*(0.25+1.35*big.r)+big.g*0.2*vDat.g)*gQ.w;
vec3 bare=gQ.x>0.4?vec3(0.62,0.63,0.65):alb*1.9+0.05;diffuseColor.rgb=mix(alb,bare,gW);if(id==11)diffuseColor.rgb=vec3(0.02);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gP.a+(gN.r-0.5)*0.3*gQ.y+(big.r-0.5)*0.24*gQ.y-gN.g*0.12*gQ.x-gW*0.12,0.04,1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gQ.x;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(gQ.z>0.0){/* stipple, as a real bump; it fades out with distance before it can shimmer */float ht=gN.b*gQ.z+gN.r*0.12;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float px=length(fwidth(uv));float k=0.0003*smoothstep(0.0016,0.0003,px);vec2 dh=vec2(dFdx(ht),dFdy(ht))*k;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(max(abs(dt),1e-12)*normal-gr);}`)
      .replace('#include <aomap_fragment>', `float ao=mix(0.12,1.0,vDat.r);ao=ao*mix(1.0,0.72+0.28*gN.b,gQ.z);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(ao,1.0,0.45);
reflectedLight.indirectSpecular*=clamp(ao*ao*1.05,0.0,1.0);reflectedLight.directSpecular*=mix(ao,1.0,0.3);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(id==11)totalEmissiveRadiance+=gP.rgb*0.9;if(id==33||id==34){/* light comes through a bottle, most where the glass is thin */float fv=abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=gP.rgb*fv*fv*fv*0.5;}if(id==30)totalEmissiveRadiance+=vec3(0.55,0.58,0.62)*(1.0+nite.x*3.5);if(id==31)totalEmissiveRadiance+=vec3(1.0,0.05,0.03)*(0.12+uLamp+nite.x*0.45);');
    if (many) { s.vertexShader = s.vertexShader.replace('attribute vec4 aDat;', 'attribute vec4 aDat;attribute vec3 aPaint;varying vec3 vPaint;').replace('vDat=aDat.rgb;', 'vDat=aDat.rgb;vPaint=aPaint;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vDat;', 'varying vec3 vDat;varying vec3 vPaint;').replace('gQ=uPal2[id];', 'gQ=uPal2[id];if(id==24)gP.rgb=vPaint;'); }
    if (film) { /* the dirt on a car */ s.uniforms.uDirt = film.map; s.uniforms.uCar = film.inv; s.uniforms.uHalf = film.half; s.vertexShader = s.vertexShader.replace('varying vec3 vDat;', 'varying vec3 vDat;varying vec3 vCar;uniform mat4 uCar;').replace('#include <project_vertex>', '#include <project_vertex>\nvCar=(uCar*modelMatrix*vec4(transformed,1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('varying vec3 vDat;', 'varying vec3 vDat;varying vec3 vCar;uniform sampler2D uDirt;uniform float uHalf;float gD;').replace('if(id==11)diffuseColor.rgb=vec3(0.02);', `if(id==11)diffuseColor.rgb=vec3(0.02);
float da=texture2D(uDirt,vec2(vCar.z/uHalf*0.5+0.5,atan(vCar.x,vCar.y-0.55)/6.2832+0.5)).r;gD=0.0;if(da>0.004&&(id==24||id==2||id==30||id==31||id==22)){float sp=texture2D(uNz,uv*1.7+0.13).r*0.6+big.r*0.4;gD=smoothstep(0.12,0.75,da*(0.35+1.25*sp)*(1.25-0.3*vCar.y));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(0.075,0.052,0.032),vec3(0.165,0.125,0.08),gN.r),gD*0.86);}`).replace('gW*0.12,0.04,1.0);', 'gW*0.12,0.04,1.0);roughnessFactor=mix(roughnessFactor,0.95,gD);').replace('float metalnessFactor=gQ.x;', 'float metalnessFactor=gQ.x*(1.0-gD);'); }
  };
  return m;
}
/** the glTF vertex colour becomes our own attribute, so three.js doesn't tint with it */
export function prepWeaponMesh(mesh) { const g = mesh.geometry; if (g.attributes.color) { g.setAttribute('aDat', g.attributes.color); g.deleteAttribute('color'); } mesh.material = weaponMaterial(); mesh.castShadow = false; return mesh; }
