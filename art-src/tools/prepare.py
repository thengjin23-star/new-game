# The sheets as they were made (art-src/*.webp) → what the other scripts read: raw/<sheet>.png, up/<sheet>.png (twice as large) and,
# for the sheets of twelve, up/<sheet>@3.png. The lines come from the enlarger, a little of the painting's own grain is kept.
#   python prepare.py [sheet …]        (about a minute a sheet and size)
import sys, os, time
sys.path.insert(0, '.')
from PIL import Image, ImageDraw
from esr import up4
from sheets import SHEETS

FINE = ('hero', 'folk1', 'folk2', 'folk3', 'folk4', 'folk5', 'folk6', 'folk7')


def touch(f, im):
    """What is painted out on the sheet itself, in the pixels of the doubled sheet."""
    if f == 'people4':  # 拾骨人 has no fins: he has forgotten what he was
        d = ImageDraw.Draw(im)
        P = lambda pts: [(1820 + x / 2, 220 + y / 2) for x, y in pts]
        d.polygon(P([(100, 185), (180, 172), (232, 160), (279, 141), (272, 170), (273, 205), (284, 243), (305, 266), (330, 282), (352, 300), (372, 316), (352, 330), (318, 318), (300, 348), (262, 350), (238, 335), (228, 312), (180, 292), (100, 240)]), fill=(254, 254, 254))
        d.polygon(P([(842, 158), (852, 185), (853, 215), (849, 262), (832, 300), (822, 322), (850, 335), (905, 320), (940, 215), (900, 185), (862, 160)]), fill=(254, 254, 254))
    return im


for d in ('raw', 'up', 'fig'):
    os.makedirs(d, exist_ok=True)
for f in sys.argv[1:] or SHEETS:
    if not os.path.exists(f'raw/{f}.png'):
        Image.open(f'../{f}.webp').convert('RGB').save(f'raw/{f}.png')
    im = Image.open(f'raw/{f}.png').convert('RGB')
    t = time.time()
    a = up4(im)
    for k, name in ((2, f'up/{f}.png'), (3, f'up/{f}@3.png')):
        if k == 3 and f not in FINE:
            continue
        size = (im.width * k, im.height * k)
        out = Image.blend(im.resize(size, Image.LANCZOS), a.resize(size, Image.LANCZOS), 0.78)
        (touch(f, out) if k == 2 else out).save(name)
    print(f, round(time.time() - t), 's', flush=True)
