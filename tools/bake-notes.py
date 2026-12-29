# The bank notes of this city: engraved the way real ones are, in lines whose width carries the shade. Four values with a portrait each, one back, the cut edge of a stack and the paper band round it.
#   python3 tools/bake-notes.py <folder with portraits p5.jpg p10.jpg p20.jpg p100.jpg>
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui', 'notes.webp'); S = 2; W, H = 1024 * S, 436 * S; R = np.random.default_rng(7); FD = '/usr/share/fonts/truetype/'
SERIF = FD + 'liberation/LiberationSerif-Bold.ttf'; ITAL = FD + 'liberation/LiberationSerif-BoldItalic.ttf'; MONO = FD + 'liberation/LiberationSans-Bold.ttf'; font = lambda f, s: ImageFont.truetype(f, int(s * S))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / S
def noise(h, w, k): a = Image.fromarray((R.random((h // k + 2, w // k + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); return np.asarray(a, np.float32) / 255 - .5
def paper(h, w, tint):
    p = np.ones((h, w, 3), np.float32) * np.array(tint, np.float32); p += noise(h, w, 60)[..., None] * .05 + noise(h, w, 5)[..., None] * .035
    return p
def fibres(d, n):
    for _ in range(n): x, y, a = R.random() * W, R.random() * H, R.random() * 6.3; l = 7 * S; b = a + R.normal() * .8; d.line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l), (x + np.cos(a) * l + np.cos(b) * l, y + np.sin(a) * l + np.sin(b) * l)], fill=(170, 60, 60, 120) if R.random() < .5 else (60, 80, 170, 120), width=S)
def rosette(cx, cy, r, lobes, n, k=.32): # turned line work: many shifted waves round a circle
    P = []
    for j in range(n): t = np.linspace(0, 2 * np.pi, 720); q = r * (1 - k * j / n) * (1 + .085 * np.sin(lobes * t + j * 2 * np.pi / n) + .03 * np.sin(lobes * 2 * t - j)); P.append([(float((cx + q[i] * np.cos(t[i])) * S), float((cy + q[i] * np.sin(t[i])) * S)) for i in range(720)])
    return P
def engrave(lum, x0, y0, per=3.1, tilt=.35): # lum 0 dark .. 1 light -> ink coverage by line width
    h, w = lum.shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32) / S; ph = (y + tilt * x + 1.6 * np.sin(x * .045)) / per; tri = np.abs((ph % 1) * 2 - 1); ink = 1 / (1 + np.exp(-(1.06 * (1 - lum) - tri) * 9)); ph2 = (y - .9 * x) / per; tri2 = np.abs((ph2 % 1) * 2 - 1); deep = np.clip((.42 - lum) * 2.4, 0, 1); return np.clip(ink + deep / (1 + np.exp(-(1.1 * deep - tri2) * 9)), 0, 1)
def curve(d, txt, f, x, y, fill, anchor='mm', sp=0):
    if not sp: d.text((x * S, y * S), txt, font=f, fill=fill, anchor=anchor); return
    w = sum(d.textlength(c, font=f) + sp * S for c in txt) - sp * S; q = x * S - w / 2
    for c in txt: d.text((q, y * S), c, font=f, fill=fill, anchor='lm'); q += d.textlength(c, font=f) + sp * S
def front(v, word, name, serial, seal, tint):
    P = paper(H, W, (.865, .875, .79)); g = np.exp(-((xx - 512) / 330) ** 2 - ((yy - 218) / 190) ** 2)[..., None]; P = P * (1 - g * .3) + P * g * .3 * np.array(tint) * 1.18
    wave = np.zeros((H, W), np.float32) # a net of fine lines behind everything
    for a, k in ((.9, 5.5), (-.9, 5.5)): wave += np.abs((((yy + a * 14 * np.sin(xx * .021)) / k + xx * .004 * a) % 1) * 2 - 1) > .86
    P -= wave[..., None] * np.array([.1, .07, .1]) * .6
    im = Image.fromarray((np.clip(P, 0, 1) * 255).astype(np.uint8)).convert('RGBA'); L = Image.new('RGBA', im.size); d = ImageDraw.Draw(L); ink = (34, 46, 38, 255); ink2 = (44, 78, 58, 255); soft = (52, 84, 64, 190); fibres(d, 34)
    for r, w in ((13, 5), (20, 1), (24, 1), (43, 1), (47, 3)): d.rounded_rectangle([r * S, r * S, W - r * S, H - r * S], 8 * S, outline=ink, width=w * S)
    t = np.linspace(0, 1, 2600) # the woven border
    for ph in np.linspace(0, np.pi, 5)[:-1]:
        for top in (0, 1): d.line([(float((26 + u * 972) * S), float(((33.5 if not top else 402.5) + 8 * np.sin(u * 230 + ph)) * S)) for u in t], fill=ink2, width=S)
        for side in (0, 1): d.line([(float(((33.5 if not side else 990.5) + 8 * np.sin(u * 98 + ph)) * S), float((26 + u * 384) * S)) for u in t], fill=ink2, width=S)
    for cx, cy, r in ((108, 92, 66), (916, 92, 66), (108, 344, 66), (916, 344, 66)):
        d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=(214, 220, 196, 255))
        for q in rosette(cx, cy, r, 12, 9): d.line(q, fill=ink2, width=S)
        d.ellipse([(cx - 43) * S, (cy - 43) * S, (cx + 43) * S, (cy + 43) * S], fill=ink); d.ellipse([(cx - 39) * S, (cy - 39) * S, (cx + 39) * S, (cy + 39) * S], outline=(214, 220, 196, 255), width=S); curve(d, str(v), font(SERIF, 50 if v < 100 else 40), cx, cy + 1, (228, 232, 212, 255))
    curve(d, 'GREAT LAKES RESERVE NOTE', font(SERIF, 28), 512, 68, ink, sp=2.2); curve(d, word + ' DOLLARS', font(SERIF, 20), 512, 377, ink, sp=3.5)
    col = (seal[0], seal[1], seal[2], 255); fs = font(MONO, 25); curve(d, serial, fs, 270, 152, col, sp=2.4); curve(d, serial, fs, 722, 318, col, sp=2.4)
    cx, cy = 262, 246 # the bank's seal, black, and the treasury's, in colour
    for j in range(40): a = j * np.pi / 20; d.polygon([((cx + np.cos(a + s) * r) * S, (cy + np.sin(a + s) * r) * S) for r, s in ((44, -.05), (52, 0), (44, .05))], fill=ink)
    d.ellipse([(cx - 45) * S, (cy - 45) * S, (cx + 45) * S, (cy + 45) * S], outline=ink, width=3 * S); d.ellipse([(cx - 31) * S, (cy - 31) * S, (cx + 31) * S, (cy + 31) * S], outline=ink, width=S); curve(d, 'L', font(SERIF, 46), cx, cy, ink)
    for k, c in enumerate('LAKE CITY RESERVE BANK · '): a = -np.pi / 2 + k * 2 * np.pi / 25; g_ = Image.new('RGBA', (20 * S, 20 * S)); ImageDraw.Draw(g_).text((10 * S, 10 * S), c, font=font(SERIF, 10.5), fill=ink, anchor='mm'); g_ = g_.rotate(-np.degrees(a) - 90, Image.BICUBIC); L.alpha_composite(g_, (int((cx + np.cos(a) * 38 - 10) * S), int((cy + np.sin(a) * 38 - 10) * S)))
    cx, cy = 762, 226; big = Image.new('RGBA', L.size); e = ImageDraw.Draw(big); curve(e, word, font(SERIF, 62 if len(word) < 7 else 38), cx, cy + 4, (70, 92, 78, 105), sp=2); L.alpha_composite(big)
    for q in rosette(cx, cy, 58, 30, 3, .16): d.line(q, fill=col, width=S)
    d.ellipse([(cx - 44) * S, (cy - 44) * S, (cx + 44) * S, (cy + 44) * S], outline=col, width=2 * S); d.polygon([((cx + a) * S, (cy + b) * S) for a, b in ((-20, -24), (20, -24), (20, 4), (0, 28), (-20, 4))], outline=col, width=2 * S); d.line([((cx - 20) * S, (cy - 8) * S), ((cx + 20) * S, (cy - 8) * S)], fill=col, width=3 * S); 
    for q in (-10, 0, 10): d.line([((cx + q) * S, (cy - 22) * S), ((cx + q) * S, (cy - 10) * S)], fill=col, width=2 * S)
    x = np.linspace(0, 1, 200) # two signatures
    for (sx, sy, sd), lab in zip(((196, 338, 1), (700, 352, 5)), ('Treasurer of the City', 'Secretary')): r2 = np.random.default_rng(sd + v); y = sum(r2.normal() * np.sin(x * f_ + r2.random() * 6) for f_ in (12, 25, 41, 60)) * 4 * (1 - x * .6); d.line([(float((sx + u * 118) * S), float((sy + q) * S)) for u, q in zip(x, y)], fill=ink, width=2 * S); d.text(((sx + 60) * S, (sy + 17) * S), lab, font=font(ITAL, 9.5), fill=ink, anchor='mm')
    im.alpha_composite(L); A = np.asarray(im.convert('RGB'), np.float32) / 255
    # the portrait in its oval
    src = Image.open(f'{SRC}/p{v}.jpg').convert('L'); pw, ph = 214 * S, 270 * S; q = src.crop((82, 0, 796, 900)); q = q.resize((pw, ph), Image.LANCZOS); l = np.asarray(q, np.float32) / 255; bg = np.asarray(q.filter(ImageFilter.GaussianBlur(1)), np.float32) / 255 > .985; m = l[~bg]; lo, hi = np.percentile(m, 3), np.percentile(m, 97); l = np.clip((l - lo) / (hi - lo), 0, 1) ** .85 * .93 + .05
    y, x = np.mgrid[0:ph, 0:pw].astype(np.float32); ex, ey = (x - pw / 2) / (pw / 2 - 2), (y - ph / 2) / (ph / 2 - 2); rr = np.sqrt(ex ** 2 + ey ** 2); back = .5 + .28 * ey + .2 * ex; l = np.where(bg, np.clip(back, .22, .8), l); edge = np.abs(np.gradient(np.asarray(q.filter(ImageFilter.GaussianBlur(1.2)), np.float32))[0]) + np.abs(np.gradient(np.asarray(q.filter(ImageFilter.GaussianBlur(1.2)), np.float32))[1]); inkm = np.maximum(engrave(l, 0, 0), np.clip(edge / 26 - .25, 0, 1)); inkm = np.where(bg, engrave(l, 0, 0, 2.6, 0) * .75, inkm); X0, Y0 = W // 2 - pw // 2, 221 * S - ph // 2
    T = A[Y0:Y0 + ph, X0:X0 + pw]; base = np.ones_like(T) * np.array([.87, .885, .8]); por = base * (1 - inkm[..., None]) + np.array([.13, .18, .15]) * inkm[..., None]; a = np.clip((1 - rr) * 60, 0, 1)[..., None]; T[:] = T * (1 - a) + por * a; ring = ((rr > .965) & (rr < .985)) | ((rr > .935) & (rr < .945)); T[ring] = [.13, .18, .15]
    im = Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); w = d.textlength(name, font=font(SERIF, 15)); d.rounded_rectangle([W / 2 - w / 2 - 12 * S, 341 * S, W / 2 + w / 2 + 12 * S, 361 * S], 5 * S, fill=(222, 226, 204), outline=(34, 46, 38), width=S); d.text((W / 2, 351 * S), name, font=font(SERIF, 14), fill=(34, 46, 38), anchor='mm'); return wear(im)
def wear(im): # carried about: a soft fold, dirt towards the edges
    A = np.asarray(im, np.float32) / 255; e = np.minimum(np.minimum(xx, 1024 - xx), np.minimum(yy, 436 - yy)); A = A * (1 - .1 * np.exp(-e / 16))[..., None]; A *= (1 + noise(H, W, 90) * .09)[..., None]; A *= (1 - .06 * np.exp(-((xx - 505) / 2.2) ** 2))[..., None]; return Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8))
def back():
    P = paper(H, W, (.87, .88, .8)); im = Image.fromarray((np.clip(P, 0, 1) * 255).astype(np.uint8)).convert('RGBA'); L = Image.new('RGBA', im.size); d = ImageDraw.Draw(L); g = (46, 94, 66, 255); 
    for r, w in ((13, 6), (22, 1), (26, 1), (60, 2)): d.rounded_rectangle([r * S, r * S, W - r * S, H - r * S], 10 * S, outline=g, width=w * S)
    t = np.linspace(0, 1, 3000)
    for ph in np.linspace(0, 2 * np.pi, 9)[:-1]:
        for top in (43, 393): d.line([(float((28 + u * 968) * S), float((top + 14 * np.sin(u * 150 + ph) * np.cos(u * 40)) * S)) for u in t], fill=g, width=S)
        for sd in (43, 981): d.line([(float((sd + 14 * np.sin(u * 64 + ph) * np.cos(u * 17)) * S), float((28 + u * 380) * S)) for u in t], fill=g, width=S)
    # the skyline over the lake, in lines
    lum = np.full((240 * S, 700 * S), .8, np.float32); hh, ww = lum.shape; r3 = np.random.default_rng(3); lum -= np.linspace(0, .25, hh)[::-1, None]; bx = 20
    while bx < 660:
        w, h = int(r3.integers(18, 44)), int(r3.integers(50, 175) * (1 - abs(bx - 340) / 520)); sh = r3.uniform(.18, .5); y0 = 176 - h; lum[y0 * S:176 * S, bx * S:(bx + w) * S] = sh; lum[y0 * S:176 * S, (bx + int(w * .62)) * S:(bx + w) * S] = sh * .45
        for q in range(y0 + 5, 172, 7): lum[q * S:(q + 3) * S, (bx + 3) * S:(bx + int(w * .58)) * S:4] = .85
        if r3.random() < .4: lum[(y0 - 16) * S:y0 * S, (bx + w // 2) * S:(bx + w // 2 + 2) * S] = .1
        bx += w + int(r3.integers(1, 7))
    q = np.arange(176 * S, hh); lum[176 * S:] = (.55 + .3 * np.sin(q[:, None] * .4 + 3 * np.sin(np.arange(ww)[None] * .02)))
    ink = engrave(lum, 0, 0, 2.7, 0); A = np.asarray(im, np.float32).copy(); X0, Y0 = 162 * S, 112 * S; T = A[Y0:Y0 + hh, X0:X0 + ww, :3]; T[:] = T * (1 - ink[..., None]) + np.array(g[:3]) * ink[..., None]; im = Image.fromarray(A.astype(np.uint8)); d.rectangle([160 * S, 110 * S, 864 * S, 354 * S], outline=g, width=3 * S)
    d.rectangle([250 * S, 64 * S, 774 * S, 106 * S], fill=(222, 226, 204, 255)); curve(d, 'GREAT LAKES RESERVE', font(SERIF, 33), 512, 86, g, sp=3); d.rectangle([300 * S, 358 * S, 724 * S, 378 * S], fill=(222, 226, 204, 255)); curve(d, 'WATER · STEEL · WORK', font(SERIF, 16), 512, 368, g, sp=5); im.alpha_composite(L); return wear(im.convert('RGB'))
def edge(w, h): # a hundred sheets seen from the side
    y = np.arange(h)[:, None]; x = np.arange(w)[None]; r = R.random((h // 3 + 1, 1)).repeat(3, 0)[:h]; A = .74 + .2 * (r - .5) + .035 * np.sin(x * .012 + r * 30) - .3 * (R.random((h // 3 + 1, 1)).repeat(3, 0)[:h] > .74) * (y % 3 == 0); A = np.stack([A * 1.0, A * 1.015, A * .9], -1); A[..., 1] += .02 * (r > .6); return Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8))
def band(w, h): # the paper strap
    P = paper(h, w, (.80, .69, .47)); im = Image.fromarray((np.clip(P, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); c = (96, 44, 34); k = h / 150
    for y in (8, 14, 136, 142): d.line([(0, y * k), (w, y * k)], fill=c, width=max(1, int(2 * k)))
    d.text((w * .5, 52 * k), 'LAKE CITY RESERVE BANK', font=ImageFont.truetype(SERIF, int(21 * k)), fill=c, anchor='mm'); d.text((w * .5, 92 * k), '$500', font=ImageFont.truetype(SERIF, int(42 * k)), fill=c, anchor='mm'); d.ellipse([w * .83, 62 * k, w * .95, 106 * k], outline=(60, 60, 110), width=2); return im
at = Image.new('RGB', (1024, 2048), (200, 205, 180)); N = [(5, 'FIVE', 'WALTER ORME', 'LC 4830 1177 B', (58, 104, 62), (.86, .84, .9)), (10, 'TEN', 'OTIS FARRELL', 'LD 2094 6612 A', (58, 104, 62), (.98, .88, .72)), (20, 'TWENTY', 'NIA BELL', 'LK 7718 0425 C', (58, 104, 62), (.8, .92, .82)), (100, 'ONE HUNDRED', 'GWEN HARTIGAN', 'LA 0061 3390 D', (58, 104, 62), (.78, .88, .95))]
for i, n in enumerate(N): at.paste(front(*n).resize((1024, 436), Image.LANCZOS), (0, i * 436))
at.paste(back().resize((704, 300), Image.LANCZOS), (0, 1746)); at.paste(edge(320, 150), (704, 1746)); at.paste(band(640, 300).resize((320, 150), Image.LANCZOS), (704, 1897)); at.save(OUT, quality=82, method=6); print(OUT, os.path.getsize(OUT))
