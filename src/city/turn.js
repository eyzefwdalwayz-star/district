// Everything that builds a house builds it along x. This turns what they make by a quarter, for streets that run the other way.
/** a front toward smaller z ends up facing `to` (E or W), its left end (x = 0, z = 0 before turning) at ox, oz */
export class Turn {
  constructor(k, ox, oz, to) { Object.assign(this, { k, ox, oz, s: to === 'E' ? 1 : -1 }); this.map = to === 'E' ? { z: 'X', Z: 'x', x: 'z', X: 'Z', y: 'y', Y: 'Y' } : { z: 'x', Z: 'X', x: 'Z', X: 'z', y: 'y', Y: 'Y' }; }
  get inside() { return this.k.inside; }
  P([u, y, v]) { return [this.ox - this.s * v, y, this.oz + this.s * u]; }
  rect(x0, x1, z0, z1) { const { ox, oz, s } = this; return s > 0 ? [ox - z1, ox - z0, oz + x0, oz + x1] : [ox + z0, ox + z1, oz - x1, oz - x0]; }
  quad(m, a, b, c, d, ...r) { this.k.quad(m, this.P(a), this.P(b), this.P(c), this.P(d), ...r); }
  box(m, x0, x1, y0, y1, z0, z1, color, faces = 'xXYzZ', plain = false) { const [a, b, c, d] = this.rect(x0, x1, z0, z1); this.k.box(m, a, b, y0, y1, c, d, color, [...faces].map(f => this.map[f]).join(''), plain); }
  tube(m, p, q, ...r) { this.k.tube(m, this.P(p), this.P(q), ...r); }
  /** the street, for something that is built turned: what it makes solid is turned as well */
  street(st) { const o = Object.create(st); o.solid = (x0, x1, z0, z1, ...r) => st.solid(...this.rect(x0, x1, z0, z1), ...r); return o; }
}
