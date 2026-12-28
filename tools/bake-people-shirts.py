# The printed shirts: 512 x 256, plus a plain white strip at the bottom for everything that has no print.
import sys, json, base64, io, glob, os
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'people')
for f in sorted(glob.glob(sys.argv[1] + '/*.json')):
    j = json.load(open(f)); im = Image.open(io.BytesIO(base64.b64decode(j['shell']['tex'].split(',')[1]))).convert('RGB').resize((512, 256), Image.LANCZOS)
    t = Image.new('RGB', (512, 264), (255, 255, 255)); t.paste(im, (0, 0)); t.paste(im.crop((0, 255, 512, 256)), (0, 256)); t.save(f"{out}/{j['name']}.webp", quality=88, method=6); print(j['name'], os.path.getsize(f"{out}/{j['name']}.webp") // 1024, 'KB')
