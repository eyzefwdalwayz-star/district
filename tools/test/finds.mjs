// The hidden places: a way in for somebody walking, no other way in, the note, the safe, a token, and that all of it is kept.
process.env.FAST = '1'; process.env.ROOM = 'town';
const { rig } = await import('./rig.mjs'); const r = await rig({ W: 400, H: 300 });
const out = await r.run(async () => {
  const g = game, X = T.THREE, V = (x, z) => new X.Vector3(x, 0, z), L = [], ok = (c, s) => L.push((c ? 'ok   ' : 'FAIL ') + s), f = g.finds, st = g.range.lot.street;
  f.reset(); const stand = async (x, z, lx, lz) => { g.garage.home.seat.stand(V(x, z), V(lx, lz)); await T.step(.7); }, H = g.body.head;
  // walking: the same sideways check the player's own steps go through
  const go = way => { const p = V(...way[0]); for (const [x, z] of way.slice(1)) for (let i = 0; i < 400; i++) { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < .12) break; const q = p.clone(); q.x += dx / l * .05; if (g.range.free(q, .2)) p.x = q.x; q.copy(p); q.z += dz / l * .05; if (g.range.free(q, .2)) p.z = q.z; } return p; };
  const ends = (p, x, z) => Math.hypot(p.x - x, p.z - z) < .5, say = p => ` (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
  let p = go([[109.8, 52], [110.8, 47], [110.8, 42], [106, 33], [83, 33], [71, 31], [67.1, 26], [67.1, 23]]); ok(ends(p, 67.1, 23), 'into the yard by the river' + say(p));
  p = go([[73, 50], [73, 38]]); ok(p.z > 42, 'not through its gate' + say(p));
  p = go([[109.8, 150], [110.5, 163], [110.5, 168.5], [106, 178], [102.6, 179.6], [102.6, 173.5], [102.6, 171]]); ok(ends(p, 102.6, 171), 'onto the boat' + say(p)); ok(Math.abs(st.height(p.x, p.z) - 1.95) < .02, 'at deck height');
  p = go([[109, 163], [109, 172]]); ok(p.z < 166, 'not through the fence' + say(p));
  p = go([[102.6, 173], [105.6, 173]]); ok(p.x < 104.6, 'not over the side' + say(p));
  p = go([[-10, 129], [-16, 129], [-16, 134], [-14, 139], [-13.8, 141], [-13.8, 144.5], [-11, 147], [-11, 151]]); ok(ends(p, -11, 151), 'into the print shop' + say(p));
  p = go([[-12, 129], [-12, 136]]); ok(p.z < 132, 'not through the boards' + say(p));
  const spots = { yard: [66, 23, 63, 23], boat: [102.5, 171, 101.5, 171], print: [-14, 151, -14, 153], cold: [104, 154, 106, 156.5] };
  for (const b of f.boxes) {
    const id = b.q.id, cash = g.wallet.cash; await stand(...spots[id]); ok(f.got.place.includes(id), id + ' counts as found');
    for (const n of b.at.notes) { const q = new X.Vector3(...n.p); ok([.3, .55, .8].some(d => { const s = V(q.x + Math.sin(n.yaw) * d, q.z + Math.cos(n.yaw) * d); return g.range.free(s, .2) && Math.abs(st.height(s.x, s.z) + 1.4 - q.y) < 1.1; }), `${id} note can be read`); }
    const n = b.note.mesh.position, w = b.note.mesh.rotation.y; void w; const yaw = b.at.notes[b.where].yaw; await stand(n.x + Math.sin(yaw) * .8, n.z + Math.cos(yaw) * .8, n.x, n.z); await T.frames(3); ok(b.guard.known, id + ' code read off the note ' + JSON.stringify([b.where, n.toArray(), H.toArray(), b.note.mesh.visible, b.paper.visible, b.safe.open, [...g.headM.elements].slice(8, 11), b.q.in])); await stand(...spots[id]);
    ok(typeof b.safe.code === 'string' && b.safe.code.length >= 3, id + ' has a code'); b.safe.unlock?.(); await T.step(1.5); ok(b.safe.open, id + ' safe opens'); void cash;
  }
  const c = f.tokens.find(t => t.i === 0); await stand(c.p.x - .4, c.p.z + .3, c.p.x, c.p.z); f.take(c, g.hands.right); ok(f.got.token.length === 1 && !c.on, 'a token taken');
  const reach = f.tokens.filter(t => { let hit = false; for (let a = 0; a < 6.28 && !hit; a += .4) for (const d of [.35, .6]) { const s = V(t.p.x + Math.cos(a) * d, t.p.z + Math.sin(a) * d), ok_ = g.range.free(s, .2); if (ok_ && Math.abs(t.p.y - st.height(s.x, s.z)) < 1.8) { hit = true; break; } } return !hit; }).map(t => t.i); ok(!reach.length, 'every token within reach ' + reach);
  const float = f.tokens.map(t => { const h = g.physics.cast(t.p.clone().setY(t.p.y + .3), new X.Vector3(0, -1, 0), 2); return h ? +(t.p.y - h.point.y).toFixed(2) : 'none'; }); L.push('gaps ' + float);
  const k = JSON.parse(localStorage.getItem('district.finds')); ok(k.place.length === 4 && k.token.length === 1, 'kept: ' + JSON.stringify(k)); return L;
});
for (const l of out) console.log(l); await r.close(); process.exit(out.some(l => /^FAIL/.test(l)) ? 1 : 0);
