"""The rubber on a handlebar with its lever in front. The hand goes round 0,0,0; the bar runs to the right, its end is on the right."""
from ride import *


def pieces(add):
    P = [(-62, 0), (-62, 15.6)]
    for i in range(13): f = -56 + i * 9; P += [(f, 15.4), (f + 1.2, 16.7), (f + 6, 16.7), (f + 7.2, 15.4)]
    add(lathe(P + [(62, 16), (62, 0)], 0, 0, 26, 'x'), 'rubber', 0); add(lathe([(-68, 0), (-68, 21), (-62, 22), (-61, 0)], 0, 0, 26, 'x'), 'rubber', 0); add(lathe([(61, 0), (61, 15), (66, 17), (82, 17), (88, 13), (89, 0)], 0, 0, 26, 'x'), 'bright', 0)
    add(sweep(curve([(34, 4, -92), (58, 2, -66), (66, 0, -20), (64, -2, 40), (70, -4, 74)], 7), 5, 8.5, 3, 12, (0, 1, 0)), 'bright', 0); add(move(lathe([(-9, 0), (-7, 7), (0, 9), (7, 7), (9, 0)], 0, 0, 16, 'x'), 71, -4, 78), 'bright', 0)
    add(prof([(-24, -22, 9), (24, -20, 9), (46, -9, 8), (46, 13, 8), (22, 22, 9), (-24, 21, 9)], 30, -88), 'black', 3, 3)


def build(path):
    g = Gun('bar', 60.0); pieces(lambda o, m, b=0, *a: g.add('grip', o, m, b, *a)); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
