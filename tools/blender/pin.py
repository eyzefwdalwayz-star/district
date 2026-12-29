"""The ring, once it is out."""
from fuse import *
if __name__ == '__main__':
    import sys; g = Gun('pin'); pin(g, 0, 'body'); g.anchor('grip', 23, 0); g.finish(sys.argv[-1])
