# The shirts: 512 x 256, plus a plain white strip at the bottom for everything that has no print. The folds come from the shirt the cut was taken from, the colours from people-cast.mjs.
# python3 tools/bake-people-shirts.py <folder with the JSON files> [name,name]
import sys, json, base64, io, os, subprocess
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'assets', 'people'); only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
CAST = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ CAST }} from '{here}/people-cast.mjs'; console.log(JSON.stringify(CAST))"], capture_output=True, text=True, check=True).stdout)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
for name, k in CAST.items():
    if only and name not in only: continue
    j = json.load(open(f"{sys.argv[1]}/ray.json")); im = np.asarray(Image.open(io.BytesIO(base64.b64decode(j['shell']['tex'].split(',')[1]))).convert('L').resize((512, 256), Image.LANCZOS), float)
    fold = np.clip(im / np.median(im), .74, 1.12) ** .8; kind, *c = k['shirt']; c = [rgb(q) for q in c]; y, x = np.mgrid[0:256, 0:512]; a = np.broadcast_to(c[0], (256, 512, 3)).copy()
    if kind == 'stripe': a[(y // 26) % 2 == 1] = c[1]
    if kind == 'check':
        for v, w, q, m in ((x, 32, c[2], .75), (y, 32, c[2], .75)): a = np.where(((v % w) < w * .42)[..., None], a * (1 - m) + q * m, a)
        a = np.where((((x + 9) % 32 < 2) | ((y + 9) % 32 < 2))[..., None], a * .35 + c[1] * .65, a)
    a = np.clip(a * fold[..., None], 0, 255).astype(np.uint8); t = Image.new('RGB', (512, 264), (255, 255, 255)); t.paste(Image.fromarray(a), (0, 0)); t.paste(Image.fromarray(a).crop((0, 255, 512, 256)), (0, 256)); f = f"{out}/{name}.webp"; t.save(f, quality=88, method=6); print(name, os.path.getsize(f) // 1024, 'KB', end='  ')
