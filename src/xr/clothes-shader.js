// Clothes on a body: the shirt, the sleeves, the trousers and the shoes of the one body model take the colours and patterns of what you put on. No extra model, no extra draw.
import * as THREE from 'three';

const col = new THREE.Color(), set = (v, c, w) => { col.set(c); v.set(col.r, col.g, col.b, w); };
export const uniforms = () => ({ cTop: { value: new THREE.Vector4() }, cTop2: { value: new THREE.Vector4() }, cArm: { value: new THREE.Vector4() }, cLeg: { value: new THREE.Vector4() }, cLeg2: { value: new THREE.Vector4() }, cShoe: { value: new THREE.Vector4() }, cSole: { value: new THREE.Vector4() }, cSkin: { value: new THREE.Vector4(0, 0, 0, 0) }, cCell: { value: new THREE.Vector4(0, 0, 0, 0) }, cPic: { value: null } });
/** which part of the body every point belongs to: 1 shirt, 2 trousers, 3 bare arm, 4 shoe */
export function zones(g, names) {
  const n = g.attributes.position.count, P = g.attributes.position, K = g.attributes.kind, T = g.attributes.tint, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, z = new Float32Array(n), ARM = new Set([12, 13, 14, 15, 16, 17]); names.forEach((k, i) => { if (/^(sh|el)/.test(k ?? '')) ARM.add(i); });
  for (let i = 0; i < n; i++) { let m = 0, w = -1; for (let j = 0; j < 4; j++) { const q = SW.getComponent(i, j); if (q > w) { w = q; m = SI.getComponent(i, j); } } const k = K.getX(i), y = P.getY(i), r = T.getX(i) ** 2, b = T.getZ(i) ** 2; z[i] = k < 150 ? 4 : k > 225 ? ARM.has(m) && y > .98 ? 3 : 0 : y < .3 && r > .3 ? 0 : b < r * 1.6 + .01 && y > .93 ? 1 : 2; } g.setAttribute('zone', new THREE.BufferAttribute(z, 1));
}
/** ws = the `w` of each thing worn (src/shop/clothes.js) */
export function dress(mat, ws, picture, cell, ids, sheet) {
  const u = mat.userData.wear; if (!u) return; for (const [i, w] of ws.entries()) {
    if (w.slot === 'top') { set(u.cTop.value, w.a, 1 + (w.k ?? 0)); set(u.cTop2.value, w.b ?? w.a, 0); set(u.cArm.value, w.arm ?? w.a, w.sleeve ?? 0); if (w.print) { const [a, b] = cell(ids[i]); u.cPic.value = picture; u.cCell.value.set(a, b, 1 / sheet[0], 1 / sheet[1]); } else u.cCell.value.z = 0; u.cPic.value ??= picture; }
    else if (w.slot === 'legs') { set(u.cLeg.value, w.a, 1 + (w.k ?? 0)); set(u.cLeg2.value, w.b ?? w.a, 0); } else { set(u.cShoe.value, w.a, 1); set(u.cSole.value, w.b ?? w.a, 1); }
  }
}
export const VERT = 'attribute float zone;varying float vZone;uniform vec4 cArm;', PUSH = 'vZone=zone;if(zone>2.5&&zone<3.5&&cArm.w>0.01&&position.y>mix(1.4,0.985,cArm.w))transformed+=normalize(normal)*0.0055;';
export const FRAG = 'varying float vZone;uniform vec4 cTop,cTop2,cArm,cLeg,cLeg2,cShoe,cSole,cSkin,cCell;uniform sampler2D cPic;';
/** changes `base` (the colour) and `kind` before the weave is worked out */
export const PAINT = `
if(vZone>0.5&&vZone<1.5||vZone>2.5&&vZone<3.5&&cArm.w>0.01&&vBp.y>mix(1.4,0.985,cArm.w)){bool arm=vZone>2.0;int k=int(cTop.w+0.5)-1;base=arm?cArm.rgb:cTop.rgb;
if(k==1){float a=fwidth(vBp.y)*22.0;float s=abs(fract(vBp.y*22.0)-0.5);base=mix(base,cTop2.rgb,1.0-smoothstep(0.21-a,0.21+a,s));}
if(k==2){float q=arm?atan(vBp.z+0.03,abs(vBp.x)-0.24)*0.045:vBp.x;vec2 a=vec2(fwidth(q),fwidth(vBp.y))*15.0,s=abs(fract(vec2(q,vBp.y)*15.0)-0.5);vec2 m=1.0-smoothstep(vec2(0.24)-a,vec2(0.24)+a,s);base=mix(base,cTop2.rgb,(m.x+m.y)*0.46);vec2 t=abs(fract(vec2(q,vBp.y)*15.0+0.22)-0.5);base=mix(base,vec3(0.8,0.7,0.5),0.4*max(1.0-smoothstep(0.02,0.02+a.x*2.0,t.x),1.0-smoothstep(0.02,0.02+a.y*2.0,t.y)));}
if(arm){float e=vBp.y-mix(1.4,0.985,cArm.w);base*=e<0.03?0.72:1.0;kind=2.0;}
else if(cCell.z>0.0&&vBp.z<-0.0){vec2 q=vec2(0.5-vBp.x/0.34,0.5+(vBp.y-1.325)/0.34);if(q.x>0.17&&q.x<0.83&&q.y>0.29&&q.y<0.77)base=texture2D(cPic,cCell.xy+vec2(q.x,0.094+q.y*0.906)*cCell.zw).rgb;}
}else if(vZone>1.5&&vZone<2.5){int k=int(cLeg.w+0.5)-1;float l=clamp(dot(vTint.rgb,vec3(0.33))*8.0,0.75,1.7);base=cLeg.rgb*(k==5?mix(1.0,l,0.8):1.0);if(k==5){float w=vn(vec3(vBp.x*9.0,vBp.y*3.5,vBp.z*9.0));base=mix(base*0.88,base*1.3+vec3(0.05,0.06,0.07),w*w*l*0.62);}if(k==4){float s=abs(vBp.z+0.035-(vBp.y-0.6)*0.05);if(abs(vBp.x)>0.12&&s<0.016)base=cLeg2.rgb;}}
else if(vZone>3.5){float l=dot(vTint.rgb,vec3(0.33));base=vBp.y<0.158?cSole.rgb*(l<0.52?0.55:1.0):cShoe.rgb*clamp(l/0.8,0.55,1.08);}
else if(cSkin.w>0.5&&(vZone>2.5||kind>2.25)){base=cSkin.rgb;kind=1.0;}
`;
