// Runs the game in an emulated headset: moves the hands, presses buttons, takes pictures.
// IWER=path/to/iwer.min.js points at the WebXR emulator (npm i -D iwer)
import { createRequire } from 'module'; import { serve } from './view.mjs'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../../', import.meta.url).pathname;
export const IWER = process.env.IWER ?? root + 'node_modules/iwer/build/iwer.min.js';
/** the clock of the page runs as fast as this computer can, in steps of 28 ms */
const FAST = `{let now=0,id=0;const q=new Map(),c=new MessageChannel();window.requestAnimationFrame=f=>{q.set(++id,f);if(q.size===1)c.port2.postMessage(0);return id;};window.cancelAnimationFrame=i=>q.delete(i);c.port1.onmessage=()=>{now+=/*STEP*/28;const l=[...q.values()];q.clear();for(const f of l)f(now);};performance.now=()=>now;}`;
export async function rig({ W = 900, H = 900, stub = true, fast = false, query = process.env.ROOM === 'town' ? '' : '?room=hall' } = {}) {
  const [s, u] = await serve(), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on('console', m => /error|warn/.test(m.type()) && !/GL Driver|GPU stall/.test(m.text()) && errs.push(m.text().slice(0, 900))); p.on('pageerror', e => errs.push('ERR ' + e.stack.slice(0, 900)));
  await p.addInitScript({ content: fs.readFileSync(IWER, 'utf8') + `;const I=window.IWER??IWER;window.xr=new I.XRDevice(I.metaQuest3,{stereoEnabled:false});xr.installRuntime({forceInstall:true});xr.ipd=0;` });
  await p.addInitScript('window.testing=true'); /* tests stay out of the real city */ if (fast || process.env.FAST) await p.addInitScript({ content: FAST.replace("/*STEP*/28", process.env.STEP ?? "28") });
  p.setDefaultTimeout(8000); await p.goto(u + '/index.html' + query); await p.waitForFunction(() => window.game?.ready || !document.getElementById('error').hidden, null, { timeout: 60000, polling: 100 }).catch(() => {}); if (errs.length) console.log(errs.splice(0).join('\n'));
  await p.addScriptTag({ type: 'module', content: LIB }); await p.waitForFunction(() => window.T, null, { polling: 50 }); if (stub) await p.evaluate(() => T.manual()); await p.evaluate(() => document.getElementById('enter').click()); await p.waitForTimeout(400);
  if (process.env.FAST) await p.evaluate(() => { game.draw_ ??= game.renderer.render; game.renderer.render = () => {}; }); // FAST=1: nothing is drawn, for tests without pictures
  return { p, errs, run: (f, a) => p.evaluate(f, a), shot: f => p.screenshot({ path: f, type: 'jpeg', quality: 88 }), close: async () => { if (errs.length) console.log('errors:\n' + errs.join('\n')); await b.close(); s.close(); } };
}
// In the page. T.step(seconds) advances the game by exact frames, so tests don't depend on how fast this computer draws.
export const LIB = `import * as THREE from 'three';
const G=window.game,V=new THREE.Vector3(),Q=new THREE.Quaternion(),M=new THREE.Matrix4();let now=1000,queue=[];const real=window.requestAnimationFrame;
const T=window.T={THREE,
 manual(){ },
 async frames(n){for(let i=0;i<n;i++){const f=G.frames??0;let k=0;while((G.frames??0)===f&&k++<400)await new Promise(r=>setTimeout(r,2));}},
 async step(s){const t=G.time;let k=0;while(G.time-t<s&&k++<4000)await new Promise(r=>setTimeout(r,2));},
 /* put a hand's fist at p, pointing along d, with up u */
 hand(side,p,d=[0,0,-1],u=[0,1,0]){const z=new THREE.Vector3(...d).normalize().negate(),x=new THREE.Vector3(...u).cross(z).normalize(),y=new THREE.Vector3().crossVectors(z,x);M.makeBasis(x,y,z);Q.setFromRotationMatrix(M);T.at(side,p,Q);},
 at(side,p,q){const c=xr.controllers[side],r=G.rig;V.set(...(p.toArray?.()??p)).applyMatrix4(M.copy(r.matrixWorld).invert());const rq=r.quaternion.clone().invert().multiply(q);T.want[side]={p:V.clone(),q:rq};T.put(side);},
 want:{},put(side){const c=xr.controllers[side],w=T.want[side];/* the emulator moves the grip; the pointing ray sits at a fixed angle from it */const o=T.off[side];const q=w.q.clone().multiply(o.q),p=w.p.clone().add(o.p.clone().applyQuaternion(q));c.position.set(p.x,p.y,p.z);c.quaternion.set(q.x,q.y,q.z,q.w);},
 off:{left:{q:new THREE.Quaternion(),p:new THREE.Vector3()},right:{q:new THREE.Quaternion(),p:new THREE.Vector3()}},
 btn(side,id,v){const c=xr.controllers[side];c.updateButtonValue(id,v);},stick(side,x,y){xr.controllers[side].updateAxes('thumbstick',x,y);},
 head(p,look){const z=new THREE.Vector3(...p).sub(new THREE.Vector3(...look)).normalize(),x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=new THREE.Vector3().crossVectors(z,x);Q.setFromRotationMatrix(M.makeBasis(x,y,z));xr.position.set(...p);xr.quaternion.set(Q.x,Q.y,Q.z,Q.w);},
 /* the frame a hand needs for a handle */
 frame(h,side){const w=h.item.root.matrixWorld.clone().multiply(h.item.partShift(h,new THREE.Matrix4())).multiply(h.frame[side]);const p=new THREE.Vector3(),q=new THREE.Quaternion();w.decompose(p,q,new THREE.Vector3());return{p,q};},
 async calibrate(){for(const s of['left','right']){T.want[s]={p:new THREE.Vector3(s==='left'?-.2:.2,1.2,-.3),q:new THREE.Quaternion()};T.put(s);}await T.frames(3);for(const s of['left','right']){const i=G.hands[s].input,c=xr.controllers[s];const cq=new THREE.Quaternion(c.quaternion.x,c.quaternion.y,c.quaternion.z,c.quaternion.w),cp=new THREE.Vector3(c.position.x,c.position.y,c.position.z);const iq=G.rig.quaternion.clone().invert().multiply(i.quat),ip=G.rig.worldToLocal(i.pos.clone());T.off[s]={q:iq.clone().invert().multiply(cq),p:cp.clone().sub(ip).applyQuaternion(cq.clone().invert())};T.put(s);}await T.frames(3);},
 /* glide a hand to a place */
 async move(side,p,q,s=.2){const a=T.want[side],p0=a.p.clone(),q0=a.q.clone();T.at(side,p,q);const p1=T.want[side].p.clone(),q1=T.want[side].q.clone(),t0=G.time;for(;;){const u=Math.min(1,(G.time-t0)/s);T.want[side]={p:p0.clone().lerp(p1,u),q:q0.clone().slerp(q1,u)};T.put(side);await T.frames(1);if(u>=1)break;}await T.frames(2);},
 async grab(side,h){if(G.hands[side].held){T.btn(side,'squeeze',0);await T.frames(3);}const f=T.frame(h,side);await T.move(side,f.p,f.q);T.btn(side,'squeeze',1);await T.step(.25);return G.hands[side].held;},
 async press(side,id,s=.08){T.btn(side,id,1);await T.step(s);T.btn(side,id,0);await T.step(.05);},
 /* the first of its kind. In the city it comes off the wall of the gun store: paid for, unless the test is about paying */item:(kind,id)=>{const i=[...G.items].find(i=>i.kind===kind&&(!id||i.id===id));if(i?.of==='arms'&&!T.shop)G.armory.own(i);return i;},
};`;
