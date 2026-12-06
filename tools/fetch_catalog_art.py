"""Downloads the GTA VI vehicle pictures of the gta.wiki gallery for the Vehiculos catalogue (ui/art/catalog/*.webp)
and writes ui/art/catalog/index.json {model hex: file}. Third-party pictures (see NOTICE: GTA VI artwork belongs to
Rockstar Games / Take-Two Interactive). Run: python tools/fetch_catalog_art.py"""
import io, json, re, sys, urllib.request, urllib.parse
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'engine'))
import garage
from PIL import Image
BASE = 'https://gta.wiki'
UA = {'User-Agent': 'MVKSaveEditor-art/1.0'}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60) as r:
        return r.read()
html = get(BASE + '/w/Vehicles_in_GTA_VI/images').decode('utf8')
rows = []
for m in re.finditer(r'resource="/w/File:([^"]+)"[^>]*?srcset="([^" ]+) 2x".*?wiki-flexi-gallery-caption-text">\s*([^<]*?)\s*</span>', html, re.S):
    rows.append((m.group(3).strip(), m.group(2)))
def yr(y):
    y = int(y); return y + (1900 if y >= 40 else 2000)
def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower())
def keys_wiki(n):
    m = re.match(r'(.*?)\s*\((\d{4})\)$', n)
    return (norm(m.group(1)), m.group(2)) if m else (norm(n), None)
def keys_ours(l):
    m = re.match(r"^'(\d\d)\s+(.*)$", l) or None
    if m: return norm(m.group(2)), str(yr(m.group(1)))
    m = re.match(r"^(.*?)\s+'(\d\d)$", l)
    if m: return norm(m.group(1)), str(yr(m.group(2)))
    return norm(l), None
exact, bare = {}, {}
for n, u in rows:
    b, y = keys_wiki(n)
    exact.setdefault((b, y), u); bare.setdefault(b, []).append(u)
out = ROOT / 'ui' / 'art' / 'catalog'; idx = {}; miss = []
for mh, v in garage.MODELS.items():
    if mh in garage.HELD_BACK or not v['label']: continue
    b, y = keys_ours(v['label'])
    u = exact.get((b, y)) or exact.get((b, None)) or (bare[b][0] if len(bare.get(b, [])) == 1 else None)
    if not u: miss.append(v['label']); continue
    hx = '%08x' % mh
    try:
        im = Image.open(io.BytesIO(get(BASE + urllib.parse.quote(u, safe='/%?=:')))).convert('RGB')
        im.thumbnail((480, 270)); im.save(out / (hx + '.webp'), 'WEBP', quality=80)
        idx[hx] = hx + '.webp'
    except Exception as e:
        miss.append(v['label'] + ' ' + str(e)[:40])
(out / 'index.json').write_text(json.dumps(idx), encoding='utf8')
print(len(idx), 'pictures;', len(miss), 'without one:'); print(miss)
