# Which points of a head are hair or hat (1) and which are skull (2), written as runs: python3 tools/bake-hair.py <folder made by HAIR=folder node tools/bake-people.mjs>
import sys, struct
N = ['ray', 'tow', 'otis', 'dre', 'june', 'rosa', 'nia', 'walt', 'kit', 'lena', 'mira']; out = b''; head = b''
for n in N:
    d = open(f'{sys.argv[1]}/{n}.top', 'rb').read(); r = []; i = 0
    while i < len(d):
        j = i
        while j < len(d) and d[j] == d[i]: j += 1
        r.append((j - i) << 2 | d[i]); i = j
    b = struct.pack('<%dI' % len(r), *r); head += n.encode().ljust(8, b' ') + struct.pack('<II', len(out) // 4, len(r)); out += b
open('assets/people/hair.bin', 'wb').write(struct.pack('<I', len(N)) + head + out); print(len(out))
