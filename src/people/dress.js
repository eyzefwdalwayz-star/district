// Changing how somebody looks while they are there.
/** somebody gets another head of hair, while they stand there */
export function dress(p, look) { if (p.look === look) return; p.look = look; p.fig.look = look; p.fig.mesh.geometry = look.lods[p.fig.lod]; look.used = true; }
