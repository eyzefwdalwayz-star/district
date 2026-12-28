// The light the weapons reflect: a neutral room with soft panels. Built once into an environment map.
import * as THREE from 'three';
export function studioEnv(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry();
  const add = (x, y, z, w, h, d, c, k = 1) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 9, 26), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
  const p = room.geometry.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const u = p.getY(i) > 0 ? .42 : .13; c.set([u, u * 1.01, u * 1.05], i * 3); } room.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(room);
  for (const x of [-5.2, 0, 5.2]) add(x, 4.3, 0, 1.1, .1, 20, '#fff4e6', 9);
  add(-9.8, 1.2, -2, .1, 3.2, 9, '#cfe0ff', 2.4); add(9.8, 1.2, 3, .1, 3.2, 7, '#ffdcb8', 2.2); add(0, .6, 12.8, 9, 2.4, .1, '#e8eefc', 1.6); add(0, 1, -12.8, 5, 1.6, .1, '#ffffff', 1.4);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .015, .1, 60).texture; g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}
