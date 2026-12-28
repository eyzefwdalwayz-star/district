// node tools/stamp.mjs: run before every release. Gives the release the next number and puts that number on every script's address.
import fs from 'fs'; const R = new URL('..', import.meta.url).pathname, p = R + 'index.html', walk = d => fs.readdirSync(R + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : /\.m?js$/.test(e.name) ? [d + '/' + e.name] : []);
let s = fs.readFileSync(p, 'utf8'); const n = +/var BUILD=(\d+)/.exec(s)[1] + 1, map = { three: `./vendor/three/three.module.js?v=${n}` }; for (const f of [...walk('src'), ...walk('vendor')].sort()) map['./' + f] = `./${f}?v=${n}`;
s = s.replace(/var BUILD=\d+/, 'var BUILD=' + n).replace(/<script type="importmap">.*?<\/script>/s, `<script type="importmap">${JSON.stringify({ imports: map })}</script>`).replace(/src="src\/main\.js[^"]*"/, `src="src/main.js?v=${n}"`);
fs.writeFileSync(p, s); fs.writeFileSync(R + 'version.json', JSON.stringify({ build: n }) + '\n'); console.log('version', n);
