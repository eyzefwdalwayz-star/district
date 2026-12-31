// Steps the range by exact frames without a headset and takes pictures from anywhere. Used by people.mjs and for looking closely.
import { createRequire } from 'module'; import { serve } from './view.mjs'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function peopleRig({ W = 960, H = 600, seed = 7 } = {}) {
  const [s, u] = await serve(), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on('console', m => /error|warn/.test(m.type()) && !/GL Driver|GPU stall/.test(m.text()) && errs.push(m.text().slice(0, 700))); p.on('pageerror', e => errs.push('ERR ' + e.stack.slice(0, 700)));
  await p.addInitScript(`{let a=${seed};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}`);
  await p.addInitScript('window.testing=true'); /* the sources, not the packed release */ await p.goto(u + '/index.html' + (process.env.ROOM === 'town' ? '' : '?room=hall')); await p.waitForFunction(() => window.game?.ready || !document.getElementById('error').hidden, null, { timeout: 60000 }).catch(() => {}); if (errs.length) console.log(errs.splice(0).join('\n'));
  await p.addScriptTag({ type: 'module', content: LIB }); await p.waitForFunction(() => window.P); return { p, errs, run: (f, a) => p.evaluate(f, a), shot: async f => { const d = await p.evaluate(() => P.png()); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); }, close: async () => { if (errs.length) console.log('errors:\n' + [...new Set(errs)].slice(0, 6).join('\n')); await b.close(); s.close(); } };
}
const LIB = `import * as THREE from 'three';const G=window.game,V=()=>new THREE.Vector3();G.renderer.setAnimationLoop(null);document.querySelector('#enter')?.closest('main,section,div')?.remove?.();
const cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.03,90);G.renderer.setPixelRatio(1);G.renderer.setSize(innerWidth,innerHeight,false);
window.P={THREE,cam,list:G.people.list,
 look(p,t,fov=50){cam.position.set(...p);cam.lookAt(...t);cam.fov=fov;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);G.body.head.copy(cam.position);G.sun.position.set(t[0]+1.1,5.6,t[2]+.9);G.sun.target.position.set(...t);G.sun.target.updateMatrixWorld();},
 /* the world, n frames of dt */
 step(n=1,dt=1/72){for(let i=0;i<n;i++){G.time+=dt;G.physics.step(dt);for(const k of[...G.items])k.kind!=='weapon'&&k.update(dt);G.range.update(dt);G.people.update(dt);G.fx.update(dt);this.each?.();}},
 draw(){G.panel.root.visible=false;G.scene.updateMatrixWorld();G.renderer.render(G.scene,cam);},png(){this.draw();return document.getElementById('view').toDataURL('image/jpeg',.9);},
 /* shoot person i in a part of the body, from a place */
 shoot(i,bone,from=[0,1.5,0],power=.5,off=[0,0,0]){const p=this.list[i],f=p.fig,s=f.look.seg[bone],a=f.toWorld(bone,s.a.clone().lerp(s.b,.5),V()),o=V().set(...from);a.add(V().set(...off));const d=a.sub(o).normalize();G.shoot(o,d,power);return G.lastHit?.bone??null;},
 only(i,place){G.people.on=[this.list[i]];this.list.forEach((p,k)=>{p.fig.mesh.visible=k===i;p.shown=k===i;if(k!==i)p.dispose()});if(place)Object.assign(this.list[i].place,{path:undefined,area:undefined},place);this.list[i].reset();return this.list[i]}};`;
