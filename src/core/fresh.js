// Gets the game's files. In a release they lie together in a few packs: far fewer downloads, each tried again when the line drops, and kept on the headset so the next visit hardly downloads anything.
export const fresh = url => `${url}?v=${globalThis.BUILD ?? 0}`;
const wait = ms => new Promise(r => setTimeout(r, ms)); let open = 0; const queue = [];
const turn = () => open < 6 ? (open++, Promise.resolve()) : new Promise(r => queue.push(r)), next = () => { const q = queue.shift(); if (q) q(); else open--; };
/** the bytes behind an address. Gives up only after several tries; a line that goes silent counts as dropped */
export async function bytes(url, got) {
  let why; for (let i = 0; i < 6; i++) {
    if (i) await wait(Math.min(8000, 500 * 2 ** i) * (.7 + Math.random() * .6)); await turn(); const stop = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 20000); };
    try {
      alive(); const r = await fetch(url, { signal: stop.signal, cache: i ? 'reload' : 'default' }); if (!r.ok) throw new Error(`${r.status} for ${url.split('?')[0]}`); if (!r.body) return await r.arrayBuffer(); const R = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; alive(); parts.push(value); n += value.length; got?.(n); }
      const o = new Uint8Array(n); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o.buffer;
    } catch (e) { why = e; got?.(0); if (/^404/.test(e.message)) break; } finally { clearTimeout(timer); next(); }
  }
  throw new Error(why?.name === 'AbortError' || why instanceof TypeError ? 'the internet connection dropped. Check your Wi-Fi and try again' : why?.message ?? 'a file did not arrive');
}
// ---------- the packs of a release: globalThis.PACK = { parts: [[name, size]], files: { path: [part, from, length, zipped] } }
const parts = {}, SHELF = 'district-files'; let shelf;
const kept = () => shelf ??= globalThis.caches ? caches.open(SHELF).catch(() => null) : Promise.resolve(null);
/** how much of all packs has arrived, 0 to 1 */
export const arrived = { of: () => { const P = globalThis.PACK?.parts; if (!P) return 1; let a = 0, b = 0; P.forEach(([, n], i) => { a += Math.min(n, have[i] ?? 0); b += n; }); return a / b; }, tell: null }; const have = [];
const part = i => parts[i] ??= (async () => {
  const [name, size] = globalThis.PACK.parts[i], url = `pack/${name}`, C = await kept(), told = n => { have[i] = n; arrived.tell?.(); }; try { const r = await C?.match(url), b = await r?.arrayBuffer(); if (b?.byteLength === size) { told(size); return b; } } catch { /* then from the net */ }
  const b = await bytes(url, told); if (b.byteLength !== size) throw new Error('a file arrived incomplete'); told(size); try { await C?.put(url, new Response(b)); } catch { /* no room: it is downloaded again next time */ } return b;
})();
/** all of them at once, so nothing waits for its turn; what older versions left behind goes */
export function begin() { const P = globalThis.PACK; if (!P) return; P.parts.forEach((_, i) => part(i).catch(() => { /* whoever needs it says so */ })); kept().then(async C => { const now = new Set(P.parts.map(p => p[0])); for (const k of await C?.keys() ?? []) if (!now.has(k.url.split('/').pop())) await C.delete(k); }).catch(() => {}); }
/** one file of the game, wherever it lies */
export async function file(path) { const f = globalThis.PACK?.files[path]; if (!f) return bytes(fresh(path)); const b = (await part(f[0])).slice(f[1], f[1] + f[2]); return f[3] ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }
export const words = async path => JSON.parse(new TextDecoder().decode(await file(path)));
