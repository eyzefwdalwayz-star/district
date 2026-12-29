"""The bottle with a rag in it: see bottle.py."""
from bottle import build
if __name__ == "__main__":
    import sys; build(sys.argv[-1])
