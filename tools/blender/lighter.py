"""A flip lighter: steel case, hinged lid, a chimney with holes and a wheel."""
from kit import *


def build(path):
    g = Gun('lighter'); c = lambda h0, h1: front([(-18.5, h0, 2.5), (18.5, h0, 2.5), (18.5, h1), (-18.5, h1)] if h0 < 0 else [(-18.5, h0), (18.5, h0), (18.5, h1, 4), (-18.5, h1, 4)], -6, 6)
    g.add('body', c(-28, 8), 'blade', 1.1); g.add('lid', c(8.6, 28), 'blade', 1.1, pivot=(0, 8.4, -18)); g.add('lid', cyl(-4.5, 4.5, 1.7, h=8.4, x=-19, n=14), 'steel', .3)
    ch = front([(-9, 7), (9, 7), (9, 23, 1.5), (-9, 23, 1.5)], -4.6, 4.6); cut(ch, front([(-7.8, 9), (7.8, 9), (7.8, 24), (-7.8, 24)], -3.6, 3.6), *[cyl(-9, 9, 1.5, h=h, x=x, n=8) for h in (13, 18.4) for x in (-5, 0, 5)]); g.add('chimney', ch, 'steel', .3)
    g.add('chimney', cyl(-2.6, 2.6, 4.2, h=17, x=12.6, n=16), 'bright', .5); g.add('chimney', box(-1.8, 1.8, 7, 17, 5, x=12.6), 'steel', .4); g.add('chimney', cyl(9, 17, 1.6, x=-1, axis='h', n=10), 'rag', .3)
    for s in (1, -1): g.add('body', front([(-11, -20, 1.5), (11, -20, 1.5), (11, 0, 1.5), (-11, 0, 1.5)], *sorted((s * 5.9, s * 6.35))), 'accent', .2)
    g.anchor('grip', 0, -8); g.anchor('flame', 0, 21, -1); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
