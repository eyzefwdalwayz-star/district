// The hand skeleton. Pure maths, no rendering, so the game and the grip tool share it.
//
// Hand space: wrist at 0, fingers toward -z, back of the hand +y, little finger side +x. This is a right hand;
// a left hand is the same hand mirrored in x.
//
// A pose is 20 angles in radians, bend toward the palm is positive:
//   0..3 thumb: [across the palm, away from the palm, middle joint, end joint]
//   4..7 index, 8..11 middle, 12..15 ring, 16..19 little: [knuckle, middle joint, end joint, sideways]
import { Matrix4, Quaternion, Vector3 } from 'three';

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
const q1 = new Quaternion(), q2 = new Quaternion(), m1 = new Matrix4();

export class HandRig {
  constructor(joints) {
    this.names = joints.map(j => j.name).filter(n => !/arm$/.test(n)); this.count = this.names.length;     // the two arm bones are placed by hand-model.js
    this.bind = joints.slice(0, this.count).map(j => new Matrix4().fromArray(j.m)); this.inv = this.bind.map(m => m.clone().invert());
    const ix = n => this.names.indexOf(n);
    this.parent = this.names.map((n, i) => {
      if (n === 'wrist') return -1;
      if (n.endsWith('metacarpal')) return ix('wrist');
      const f = n.replace(/-(metacarpal|phalanx-.*|tip)$/, ''), chain = [f + '-metacarpal', f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal', f + '-tip'].map(ix).filter(k => k >= 0);
      return chain[chain.indexOf(i) - 1];
    });
    this.order = [...this.names.keys()].sort((a, b) => this.depth(a) - this.depth(b));
    this.rest = this.bind.map((m, i) => this.parent[i] < 0 ? m.clone() : this.inv[this.parent[i]].clone().multiply(m));
    /** which angles turn which joint: [bend angle, sideways angle or -1] */
    this.drive = this.names.map(n => {
      if (n === 'thumb-metacarpal') return [0, 1]; if (n === 'thumb-phalanx-proximal') return [2, -1]; if (n === 'thumb-phalanx-distal') return [3, -1];
      const f = ['index', 'middle', 'ring', 'pinky'].findIndex(k => n.startsWith(k)); if (f < 0) return null;
      const b = 4 + f * 4; return n.endsWith('proximal') ? [b, b + 3] : n.endsWith('intermediate') ? [b + 1, -1] : n.endsWith('distal') ? [b + 2, -1] : null;
    });
    /** joints of each finger from the palm outward */
    this.chain = FINGERS.map(f => this.names.map((n, i) => n.startsWith(f) ? i : -1).filter(i => i >= 0));
  }
  depth(i) { let d = 0; while ((i = this.parent[i]) >= 0) d++; return d; }
  index(name) { return this.names.indexOf(name); }
  /** joint matrices in hand space for a pose; fingers limits the work to one finger */
  solve(pose, out, only = null) {
    for (const i of this.order) {
      if (only && !only.includes(i)) continue;
      const p = this.parent[i]; if (p < 0) { out[i].copy(this.bind[i]); continue; }
      out[i].multiplyMatrices(out[p], this.rest[i]);
      const d = this.drive[i]; if (!d) continue;
      q1.setFromAxisAngle(X, -pose[d[0]]); if (d[1] >= 0) { q2.setFromAxisAngle(Y, pose[d[1]]); q1.premultiply(q2); }
      out[i].multiply(m1.makeRotationFromQuaternion(q1));
    }
    return out;
  }
  matrices() { return this.names.map(() => new Matrix4()); }
}

/** how far each angle can go */
export const LIMITS = [[-.35, .95], [-.75, .75], [-.25, 1.0], [-.25, 1.35], ...[0, 1, 2, 3].flatMap(() => [[-.35, 1.6], [-.05, 1.85], [-.12, 1.25], [-.3, .3]])];

export const lerpPose = (a, b, t, out = new Float32Array(20)) => { for (let i = 0; i < 20; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };

/** hands with nothing in them */
export const POSES = {
  relaxed: [.12, .05, .1, .15, .25, .35, .18, .0, .34, .42, .22, 0, .42, .48, .24, 0, .48, .5, .26, .02],
  open: [-.1, -.25, 0, 0, .0, .05, .03, .06, 0, .05, .03, 0, .0, .05, .03, -.05, .02, .05, .03, -.12],
  fist: [.55, .35, .5, .7, 1.35, 1.6, .9, 0, 1.4, 1.65, .95, 0, 1.4, 1.65, .95, 0, 1.4, 1.6, .9, 0],
  palm: [.05, -.35, .05, .1, .06, .1, .06, .05, .08, .1, .06, 0, .1, .12, .07, -.04, .14, .16, .08, -.1],       // flat, ready to push
  cloth: [.5, .25, .45, .6, 1.05, 1.35, .7, 0, 1.1, 1.4, .75, 0, 1.12, 1.4, .75, 0, 1.12, 1.35, .7, 0],         // a handful of shirt
  hold: [.45, -.1, .35, .45, .62, .8, .45, .05, .66, .85, .45, 0, .7, .85, .45, -.03, .74, .85, .45, -.08],     // round an arm
  point: [.5, .3, .5, .6, .02, .08, .04, 0, 1.4, 1.65, .95, 0, 1.4, 1.65, .95, 0, 1.4, 1.6, .9, 0],
};
