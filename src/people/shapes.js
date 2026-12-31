// How the points of a person are stored, and how light the two shapes for far away are (triangles at most, how far off the outline may be). Used by the game and by tools/bake-far-people.mjs.
export const RAW = 1 / 16000, T = { i1: Int8Array, i2: Int16Array, u1: Uint8Array, u2: Uint16Array }, FAR = [[2900, .05], [1500, .1]];
