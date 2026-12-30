// How a door or a drawer is described; fittings.js makes them move.
/** a door: u from, u to, bottom, top, z of its front, which way it faces (-1: toward the windows), hinge at the first or the last u, how deep the cupboard is */
export const door = (u0, u1, y0, y1, z, n, h, deep, o) => ({ k: 'door', u0, u1, y0, y1, z, n, h, deep, ...o });
export const drawer = (u0, u1, y0, y1, z, n, deep, o) => ({ k: 'drawer', u0, u1, y0, y1, z, n, deep, ...o });
