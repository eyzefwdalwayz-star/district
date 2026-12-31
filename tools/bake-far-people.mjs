// The two lightest shapes of everybody, for people across the street. Run it again after tools/bake-people.mjs: node tools/bake-far-people.mjs
import fs from 'fs'; import { MeshoptSimplifier as MS } from '../vendor/meshopt/meshopt_simplifier.js'; import { FAR, RAW, T } from '../src/people/shapes.js';
const D = new URL('../assets/people/', import.meta.url).pathname; await MS.ready; const head = {}, bin = []; let at = 0;
for (const f of fs.readdirSync(D).filter(f => fs.existsSync(D + f.replace(/bin$/, 'webp')) && f.endsWith('.bin')).sort()) {
  const u = fs.readFileSync(D + f), b = u.buffer.slice(u.byteOffset, u.byteOffset + u.length), n = new DataView(b).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), get = k => { const m = j.a[k]; return new T[m.t](b, 4 + n + m.o, m.n); }, P = get('position'), I = get('lod2'), N = P.length / 4, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] * RAW;
  head[f.slice(0, -4)] = { n: N, i: I.length, at: FAR.map(([most, off]) => { const x = Uint16Array.from(MS.simplify(Uint32Array.from(I), p, 3, most * 3, off, ['Prune'])[0]), o = at; bin.push(Buffer.from(x.buffer)); at += x.length; return [o, x.length]; }) };
}
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc(h.length % 2, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length); fs.writeFileSync(D + 'far.bin', Buffer.concat([l, h, ...bin])); console.log(Object.keys(head).length, 'people', fs.statSync(D + 'far.bin').size, 'bytes');
