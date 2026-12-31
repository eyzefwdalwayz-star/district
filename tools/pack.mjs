// Puts a release together: every script in one file, every asset in a few packs. tools/stamp.mjs runs it; the result is pack/.
import fs from 'fs'; import zlib from 'zlib'; import { createHash } from 'crypto'; import { build } from 'esbuild';
const R = new URL('..', import.meta.url).pathname, MOST = 3.2e6, hash = b => createHash('sha256').update(b).digest('hex').slice(0, 10);
/** the crews of the hidden places: fetched on their own when you come near one */
const LATER = /^(axle|rigg|marl|brine|quill|nib|frost|hask|voss|dee|fitch|moe|vince|vale|ines|abel|ezra|opal)\./;
export async function pack() {
  fs.mkdirSync(R + 'pack', { recursive: true }); const files = {}, parts = [], groups = ['models', 'people', 'sounds'];
  for (const g of groups) { let list = [], n = 0, k = 0; const close = () => { if (!n) return; const b = Buffer.concat(list), name = `${g}-${k++}-${hash(b)}.bin`; if (!fs.existsSync(R + 'pack/' + name)) fs.writeFileSync(R + 'pack/' + name, b); parts.push([name, b.length]); list = []; n = 0; };
    const all = fs.readdirSync(R + 'assets/' + g).filter(f => !/\.md$/.test(f) && !(g === 'people' && LATER.test(f))).sort().map(f => `assets/${g}/${f}`); if (g === 'models') all.push('assets/grips.json'); for (const f of all) { const raw = fs.readFileSync(R + f), z = /\.(mp3|webp)$/.test(f) ? raw : zlib.gzipSync(raw, { level: 9 }), zip = z.length < raw.length * .96, b = zip ? z : raw; if (n && n + b.length > MOST) close(); files[f] = [parts.length, n, b.length, zip ? 1 : 0]; list.push(b); n += b.length; } close(); }
  const keep = new Set([...parts.map(p => p[0]), 'game.js']); for (const f of fs.readdirSync(R + 'pack')) if (!keep.has(f)) fs.unlinkSync(R + 'pack/' + f);
  await build({ entryPoints: [R + 'src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: R + 'pack/game.js', alias: { three: R + 'vendor/three/three.module.js' }, logLevel: 'error', banner: { js: `globalThis.PACK=${JSON.stringify({ parts, files })};` }, legalComments: 'eof', loader: { '.mjs': 'js' } });
  return { parts, files };
}
if (process.argv[1]?.endsWith('pack.mjs')) { const p = await pack(); console.log(p.parts.length, 'packs', (p.parts.reduce((a, b) => a + b[1], 0) / 1e6).toFixed(1), 'MB'); }
