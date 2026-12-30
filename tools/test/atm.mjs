// The cash machines: bills out, bills in. node tools/test/atm.mjs
import { writeFileSync } from 'fs';
process.env.ROOM = 'town'; process.env.FAST = '1';
const { rig } = await import('./rig.mjs');
const r = await rig({ W: 900, H: 640 }), O = process.env.OUT ?? '.';
const save = (name, url) => writeFileSync(`${O}/atm-${name}`, Buffer.from(url.split(',')[1], 'base64'));
const step = async (name, f) => { console.log(await r.run(f)); if (!process.env.OUT) return; save(name + '.jpg', await r.run(async () => { const q = game.renderer.render; let u; game.renderer.render = function (...a) { game.draw_.apply(this, a); if (a[0] === game.scene) u = this.domElement.toDataURL('image/jpeg', .88); }; await T.frames(2); game.renderer.render = q; return u; })); };
await r.run(() => {
  const V = T.THREE.Vector3; window.K = {
    L: [], ok(b, t, x = '') { this.L.push((b ? 'ok    ' : 'FAIL  ') + t + (x !== '' ? '  ' + x : '')); }, out() { const s = this.L.join('\n'); this.L = []; return s; },
    tap(s, id) { s.dirty = true; s.update(); const b = s.hits.find(h => h.id === id); if (!b) return false; s.click(b, game.hands.right); s.dirty = true; s.update(); return true; },
    async at(x, z, lx, lz, s = .6) { game.garage.home.seat.stand(new V(x, 0, z), new V(lx, 0, lz)); await T.step(s); await T.frames(4); },
    loc(c, x, y, z) { return new V(x, y, z).applyMatrix4(c.root.matrixWorld); },
  };
});
await r.run(() => T.calibrate());
await step('screen', async () => {
  const A = game.atms, w = game.wallet, B = A.s, V = T.THREE.Vector3; w.reset(); w.deposit(700, 'Test'); await K.at(-5.75, 113.1, -5.75, 115); K.ok(A.now === A.list[0], 'you stand at a machine'); K.tap(B, 'o500'); K.ok(w.bank === 200 && A.busy, 'it counts', `$${w.bank} left`); await T.step(2.4); const it = A.note; K.ok(it?.parked && it.worth === 500, 'five hundred in the slot');
  const h = await T.grab('right', it.handles.main); K.ok(h === it && !A.note, 'you take it'); await T.step(.3); K.ok(w.bank === 200 && !it.gone, 'it does not go straight in again'); const H = game.body.head; await T.move('right', new V(H.x + .25, H.y - .2, H.z + .25), T.want.right.q.clone(), .3); K.ok(!it.shy, 'away from the slot'); await T.move('right', A.now.at.clone().add(new V(0, .02, -.03)).sub(game.hands.right.held.root.getWorldPosition(new V())).add(game.hands.right.input.pos), game.hands.right.input.quat.clone(), .4); await T.step(.2); K.ok(it.gone && w.bank === 700 && w.cash === 0, 'hold it to the slot and it goes in', `$${w.bank}`); K.ok(w.week()[6].i === 700 && w.week()[6].o === 0, 'which is neither earned nor spent', JSON.stringify(w.week()[6])); T.btn('right', 'squeeze', 0); await T.rest?.('right'); await T.step(.4); return K.out();
});
await step('pad', async () => {
  const A = game.atms, w = game.wallet, B = A.s; w.move(-300); K.tap(B, 'all'); K.ok(w.cash === 0 && w.bank === 700, 'puts in all you carry'); await T.step(3); K.tap(B, 'other'); for (const k of '45') K.tap(B, 'n' + k); K.tap(B, 'ok'); K.ok(w.bank === 655, 'any amount'); await T.step(2.2); A.wait = .1; await T.step(.5); K.ok(!A.note && w.bank === 700, 'left in the slot, it goes back');
  const f = w.frozen; w.frozen = () => true; K.tap(B, 'o100'); A.out(100); K.ok(w.bank === 700 && !A.busy, 'nothing while the police want you'); w.frozen = f; await T.step(3); K.tap(B, 'other'); K.tap(B, 'n4'); return K.out();
});
for (const i of [0, 1, 2, 3, 4]) await step('at' + i, new Function('return (async () => { const a = game.atms.list[' + i + '], p = a.o.position, y = a.o.rotation.y; await K.at(p.x + Math.sin(y) * 1.9 + Math.cos(y) * .5, p.z + Math.cos(y) * 1.9 - Math.sin(y) * .5, p.x, p.z, 1); return a.name + " " + p.toArray().map(v => v.toFixed(2)); })()'));
await r.close(); process.exit(0);
