// node tools/test/flow.mjs [seed]
// where does movement jump? sudden change of speed of any joint, frame by frame, through every change of behaviour
import { peopleRig } from './people-rig.mjs';
const r=await peopleRig({W:64,H:64,seed:+(process.argv[2]??1)});
const text = await r.run(()=>{
 const N=['pelvis','spine','chest','head','shL','shR','elL','elR','haL','haR','hipL','hipR','knL','knR','ftL','ftR'],V=P.THREE.Vector3,out=[];
 const cases={
  walkstop:p=>[[0,()=>{p.T_=new V(0,0,1.3)}],[1.6,()=>{p.T_=new V(0,0,0)}],[3,()=>{p.T_=new V(0,0,1.3)}]],
  walkrun:p=>[[0,()=>{p.T_=new V(0,0,1.3)}],[1.5,()=>{p.T_=new V(0,0,4)}],[3.2,()=>{p.T_=new V(0,0,1.3)}]],
  runstop:p=>[[0,()=>{p.T_=new V(0,0,4)}],[1.8,()=>{p.T_=new V(0,0,0)}]],
  turn:p=>[[0,()=>{p.T_=new V(0,0,1.3)}],[1.3,()=>{p.T_=new V(1.3,0,0)}],[2.6,()=>{p.T_=new V(0,0,-1.3)}]],
  handsup:p=>[[.3,()=>{p.threat=(p.threatV=p.pos.clone().add(new V(1,1.5,4)));p.nerve.surrender()}],[2.2,()=>{p.nerve.go('watch');p.nerve.drop()}]],
  uprun:p=>[[.2,()=>{p.threat=(p.threatV=p.pos.clone().add(new V(0,1.5,4)));p.nerve.surrender()}],[1.8,()=>{p.nerve.run()}]],
  cower:p=>[[.2,()=>{p.threat=(p.threatV=p.pos.clone().add(new V(0,1.5,4)));p.nerve.arrive()}],[2,()=>{p.nerve.surrender()}],[3.4,()=>{p.nerve.go('watch');p.nerve.drop()}]],
  hitchest:p=>[[.3,()=>P.shoot(P.list.indexOf(p),2,[p.pos.x,1.5,p.pos.z+5],.5)]],
  hitleg:p=>[[.3,()=>P.shoot(P.list.indexOf(p),10,[p.pos.x,1.5,p.pos.z+5],.5)]],
  hitarm:p=>[[.3,()=>P.shoot(P.list.indexOf(p),7,[p.pos.x,1.5,p.pos.z+5],.5)]],
  knee:p=>[[.2,()=>P.shoot(P.list.indexOf(p),12,[p.pos.x+.4,1.4,p.pos.z+5],.5,[0,.17,0])]],
  fidget:p=>[[.2,()=>{p.arm(p.arms[0],'hips',1.2,3.2);p.arm(p.arms[1],'neck',1.2,4.5)}],[2,()=>{p.arm(p.arms[0],'front',1,3);p.arm(p.arms[1],'front',1,3)}]],
  fallup:p=>[[.2,()=>{p.hp=65;p.shove.set(0,0,-2);p.fall('trip')}]],
  fallup2:p=>[[.2,()=>{p.hp=65;p.shove.set(0,0,2);p.push={h:{bone:2,point:p.fig.wp[2].clone()},dir:new V(0,0,1),J:26};p.fall('trip')}]],
 };
 let who=0;for(const [name,mk] of Object.entries(cases)){const p=P.only(who++%8,{x:-9,z:-12,yaw:Math.PI,stay:false});p.fadeIn=0;p.nextFidget=99;p.wait=99;if(/walk|run|turn/.test(name)&&name!=='uprun'){const st=p.nerve.steer;p.T_=new V();p.nerve.steer=w=>{w.copy(p.T_);if(w.length()>.1)p.turnTo=Math.atan2(-w.x,-w.z);p.fast=w.length()>2?1:0;return true}}
  P.step(60);const plan=mk(p),dur=/fallup|knee/.test(name)?11:4.6;let k=0,t=0;let a=null,b=null;const ev=[];let sum=0,n=0;const dt=1/72;
  while(t<dur){while(k<plan.length&&t>=plan[k][0])plan[k++][1]();P.step(1);t+=dt;const c=p.fig.wp.slice(0,16).map(x=>x.clone()),q=p.fig.wq.slice(0,16).map(x=>x.clone());if(a&&b){for(let i=0;i<16;i++){const v1=b.c[i].clone().sub(a.c[i]).divideScalar(dt),v2=c[i].clone().sub(b.c[i]).divideScalar(dt),j=v2.sub(v1).length();const w=Math.abs(b.q[i].angleTo(q[i])-a.q[i].angleTo(b.q[i]))/dt;const s=j+w*.12;sum+=s;n++;if(s>.7)ev.push([s,N[i],t,p.state,j,w])}}a=b;b={c,q};}
  delete p.nerve.steer;const g=[];ev.sort((x,y)=>y[0]-x[0]);for(const e of ev)if(!g.some(h=>Math.abs(h[2]-e[2])<.06))g.push(e);out.push(name.padEnd(9)+' avg '+(sum/n).toFixed(3)+' jumps '+g.length+'  '+g.slice(0,7).map(e=>`${e[1]}@${e[2].toFixed(2)}${e[3]==='up'?'':'('+e[3]+')'} ${e[4].toFixed(1)}m/s ${e[5].toFixed(0)}r/s`).join(' | '))}
 return out.join('\n')});
const worst = Math.max(...[...text.matchAll(/@[\d.]+(?:\((?:rise|sit)\))? ([\d.]+)m\/s/g)].map(m => +m[1])), turn = Math.max(...[...text.matchAll(/@[\d.]+(?:\((?:rise|sit)\))? [\d.]+m\/s (\d+)r\/s/g)].map(m => +m[1])), good = worst < 7 && turn < 22;
console.log(text); console.log(good ? 'all good' : 'FAIL', 'biggest jump', worst, 'm/s,', turn, 'r/s');
await r.close();
process.exit(good ? 0 : 1);
