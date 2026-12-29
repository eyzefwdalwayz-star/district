"""A brick with three holes through it, rough on every face. It stands on end: long side up."""
from kit import *


def build(path):
    g = Gun('brick'); o = box(-50, 50, -104, 104, 64); cut(o, *[cyl(-60, 60, 13, h=h, axis='x', n=24) for h in (-58, 0, 58)])
    m = o.modifiers.new('b', 'BEVEL'); m.width = 2.6; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = .6; import kit; kit._apply(o)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 4.2; kit._apply(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .28; kit._apply(o)
    from mathutils import noise
    for v in o.data.vertices:
        p = v.co; k = noise.noise(p * .045) * 1.7 + noise.noise(p * .16) * .9; edge = (abs(p.x) > 27) + (abs(p.y) > 45) + (abs(p.z) > 99); chip = max(0, noise.noise(p * .06 + Vector((9, 3, 1))) - .18) * 9 * (edge > 1); v.co = p + v.normal * (k - chip)
    g.add('body', o, 'brick', 0, smooth=True); g.anchor('grip', 0, 0); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
