// The car, stepped by exact frames: hands follow places given in the car's own space, the head sits in the seat. Used by drive.mjs and for looking closely.
import { handsRig } from './hands-rig.mjs';
export async function driveRig(o) { const r = await handsRig(o); await r.p.addScriptTag({ type: 'module', content: LIB }); await r.p.waitForFunction(() => window.R); return r; }
const LIB = `import * as THREE from 'three';const G=window.game,H=window.H,V3=THREE.Vector3,Qn=THREE.Quaternion,M4=THREE.Matrix4,DT=1/(window.FPS??72),ONE=new V3(1,1,1),E=new THREE.Euler(),c=G.garage.home;
const R=window.R={car:c,free:false,look:new Qn(),lean:new V3(),stick:[0,0],
 /* a place in the car, in the world */
 at(x,y,z){return c.root.localToWorld(new V3(x,y,z));},
 /* where a handle wants the hand's own frame, in the world */
 frame(node,h,side,turn=0){const w=node.matrixWorld.clone().multiply(new M4().makeRotationZ(turn)).multiply(h.frame[side]),p=new V3(),q=new Qn();w.decompose(p,q,new V3());return{p,q};},
 /* hands that ride along: { left: {p,q} } in car space, or null for wherever H puts them */
 ride:{left:null,right:null},
 rim(side,a){const w=c.wheel,h=w.handles[side],f=R.frame(w.root,h,side,a-(side==='left'?Math.PI:0));return R.local(f);},
 local(f){return{p:c.root.worldToLocal(f.p.clone()),q:c.root.quaternion.clone().invert().multiply(f.q)};},
 set(side,f){const h=H.hand[side],q=c.root.quaternion.clone().multiply(f.q);h.p.copy(c.root.localToWorld(f.p.clone()));h.q.copy(q);},
 hold(side,a){R.ride[side]=()=>R.rim(side,a());H.hand[side].g=1;},
 frameStep(){const B=G.body;H.t+=DT;G.realDt=DT;G.time+=DT;
  const deck=G.garage.deck,me=G.garage.list.some(v=>v.seated)||deck;if(!me){G.rig.position.set(0,0,0);G.rig.quaternion.identity();G.rig.updateMatrixWorld(true);G.headL.compose(H.eye,H.gaze??H.turn(-.12),ONE);}else{const p=R.base;if(p)G.headL.compose(p.p.clone().add(R.lean.clone().applyQuaternion(p.y)),p.y.clone().multiply(R.look),ONE);}
  G.headM.multiplyMatrices(G.rig.matrixWorld,G.headL);B.head.setFromMatrixPosition(G.headM);const L=G.hands.left.input;[L.x,L.y]=R.stick;const was=me;if(!was){const e=G.headL.elements;R.base={p:new V3(e[12],e[13],e[14]),y:new Qn().setFromEuler(E.set(0,Math.atan2(e[8],e[10]),0))};}
  G.garage.drive(DT,DT);if(G.garage.deck){const D=G.garage.deck,q=new V3();D.carry();q.setFromMatrixPosition(G.headM.multiplyMatrices(G.rig.matrixWorld,G.headL));const w=q.clone();D.hold(q);G.rig.position.add(q.sub(w));G.rig.updateMatrixWorld(true);B.head.setFromMatrixPosition(G.headM.multiplyMatrices(G.rig.matrixWorld,G.headL));}else if(!me&&!R.free){const p=H.eye.clone();G.range.lot.keep(p,.35,{x:20,far:-66});G.garage.block(p,Math.hypot(...R.stick)>.3);H.eye.x=p.x;H.eye.z=p.z;}
  for(const s of['left','right'])if(R.ride[s])R.set(s,R.ride[s]());H.feed();B.update(G.headM,DT);for(const v of G.garage.list)if(v.seated)B.yaw=v.move.yaw;for(const s of['right','left'])G.hands[s].think(DT);G.physics.step(DT);for(const i of[...G.items])i.update(DT);G.range.update(DT);G.range.lot.update(G.garage.list);G.people.update(DT);G.garage.update(DT,DT);G.fx.update(DT);for(const s of['left','right'])G.hands[s].show(DT);G.avatar.update(DT,true);R.each?.();},
 step(n=1){for(let i=0;i<n;i++)R.frameStep();},
 /* straight into the seat */
 sit(){c.doors.L.a=1;c.doors.L.shut=false;H.eye.copy(R.at(-1.5,1.65,.2)).setY(1.65);c.root.updateMatrixWorld();H.yaw=c.move.yaw;R.step(2);c.seat.sit();R.step(40);c.doors.L.slam(1);R.step(8);return c.seated;},
 cam(p,t,fov=50){P.cam.position.copy(p.isVector3?p:R.at(...p));P.cam.lookAt(t.isVector3?t:R.at(...t));P.cam.fov=fov;P.cam.near=.03;P.cam.far=320;P.cam.updateProjectionMatrix();P.cam.updateMatrixWorld(true);},
 eye(fov=80){G.headM.decompose(P.cam.position,P.cam.quaternion,new V3());P.cam.fov=fov;P.cam.near=.03;P.cam.far=320;P.cam.updateProjectionMatrix();P.cam.updateMatrixWorld(true);},
};`;
