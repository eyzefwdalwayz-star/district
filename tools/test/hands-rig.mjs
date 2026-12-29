// People and the player's own hands, stepped by exact frames: hands follow a path you give, buttons are pressed on cue. Used by touch.mjs and for looking closely.
import { peopleRig } from './people-rig.mjs';
export async function handsRig(o) { const r = await peopleRig(o); await r.p.addScriptTag({ type: 'module', content: LIB }); await r.p.waitForFunction(() => window.H); return r; }
const LIB = `import * as THREE from 'three';const G=window.game,V3=THREE.Vector3,Qn=THREE.Quaternion,DT=1/(window.FPS??72),E=new THREE.Euler();
G.people.touch.solid=true;const H=window.H={V3,Qn,eye:new V3(0,1.65,0),yaw:0,t:0,
 hand:{left:{p:new V3(-.25,1.1,-.25),q:new Qn(),g:0,tr:0},right:{p:new V3(.25,1.1,-.25),q:new Qn(),g:0,tr:0}},moves:[],
 /* a place seen from the player: x right, y up from the floor, z back */
 at(x,y,z){return new V3(x,0,z).applyAxisAngle(new V3(0,1,0),this.yaw).add(new V3(this.eye.x,y,this.eye.z));},
 /* how the hand points: pitch up, yaw left, roll */
 turn(p=0,y=0,r=0){return new Qn().setFromEuler(E.set(p,this.yaw+y,r,'YXZ'));},
 stand(p,d=.75,side=0){const f=new V3(-Math.sin(p.yaw),0,-Math.cos(p.yaw)).applyAxisAngle(new V3(0,1,0),side);this.eye.set(p.pos.x+f.x*d,1.65,p.pos.z+f.z*d);this.yaw=Math.atan2(f.x,f.z);for(const s of['left','right']){const h=this.hand[s];h.p.copy(this.at(s==='left'?-.2:.2,1.15,-.12));h.q.copy(this.turn(.3));h.g=h.tr=0;}this.moves=[];},
 /* takes a hand to a place in s seconds; ease: 'hit' speeds up all the way */
 go(side,to,q,s,kind='smooth'){const h=this.hand[side];this.moves=this.moves.filter(m=>m.side!==side);this.moves.push({side,a:h.p.clone(),b:to.clone(),qa:h.q.clone(),qb:(q??h.q).clone(),s,t:0,kind});},
 grip(side,v){this.hand[side].g=v;},
 feed(){for(const m of[...this.moves]){m.t+=DT;const u=Math.min(1,m.t/m.s),k=m.kind==='hit'?u*u*(2.2-1.2*u):m.kind==='line'?u:u*u*(3-2*u),h=this.hand[m.side];h.p.lerpVectors(m.a,m.b,k);h.q.slerpQuaternions(m.qa,m.qb,Math.min(1,u*1.3));if(u>=1)this.moves.splice(this.moves.indexOf(m),1);}
  for(const s of['left','right']){const h=this.hand[s],i=G.hands[s].input;i.on=true;i.pos.copy(h.p);i.quat.copy(h.q);i.matrix.compose(h.p,h.q,new V3(1,1,1));i.trail.push({t:this.t*1000,p:h.p.clone(),q:h.q.clone()});if(i.trail.length>7)i.trail.shift();for(const[k,v]of[['grip',h.g],['trigger',h.tr],['a',h.a??0]]){const b=i[k],was=b.down;b.v=v;b.touch=v>0;b.down=v>(was?.3:.55);b.hit=b.down&&!was;b.up=was&&!b.down;}}},
 /* one frame of the whole game, in the order the game does it */
 frame(){this.t+=DT;G.realDt=DT;G.time+=DT;this.feed();G.headM.compose(this.eye,this.gaze??this.turn(-.12),new V3(1,1,1));G.body.head.copy(this.eye);G.body.update(G.headM,DT);for(const s of['right','left'])G.hands[s].think(DT);G.physics.step(DT);for(const i of G.items)i.update(DT);G.people.update(DT);G.blast.update(DT);G.supply.update(DT);G.fx.update(DT);G.fire.update(DT,DT);for(const s of['left','right'])G.hands[s].show(DT);G.avatar.update(DT,true);this.each?.();},
 step(n=1){for(let i=0;i<n;i++)this.frame();},
 /* third person */
 cam(p,t,fov=46){const b=G.body.head.clone();P.look(p,t,fov);G.body.head.copy(b);},
 first(){P.cam.position.copy(this.eye);P.cam.quaternion.copy(this.turn(-.3));P.cam.fov=80;P.cam.updateProjectionMatrix();P.cam.updateMatrixWorld(true);},
 person(i,yaw=Math.PI){/* the player waits out of reach meanwhile */this.moves=[];this.eye.set(-9,1.65,-3);for(const s of['left','right']){const h=this.hand[s];h.g=h.tr=0;h.p.set(s==='left'?-9.2:-8.8,1.1,-3.2);}this.step(3);const p=P.only(i,{x:-9,z:-9,yaw,area:[-14,-4.8,-20,-4.6]});p.fadeIn=0;p.nextFidget=99;for(let k=0;k<30;k++){G.time+=DT;G.people.update(DT);}return window.p=p;},
 /* how deep the shown hand is inside somebody, in metres */
 inside(side,p){const h=G.hands[side].model,o={d:0,bone:0,n:new V3(),rest:new V3()};let m=0;for(const n of['middle-finger-phalanx-proximal','index-finger-tip','middle-finger-tip','pinky-finger-tip','index-finger-phalanx-proximal']){const f=p.fig.near(h.jointWorld(n,new V3()),.1,o);if(f)m=Math.max(m,-f.d);}return m;}};`;
