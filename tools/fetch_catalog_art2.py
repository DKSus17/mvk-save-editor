"""Second pass of fetch_catalog_art.py: for the vehicles the gallery lookup missed, searches gta.wiki by name (the wiki
often names a vehicle differently, e.g. "Dozer" for the Bulldozer) and takes its GTA VI picture. Run after the first."""
import io, json, re, sys, urllib.request, urllib.parse
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'engine')); sys.path.insert(0, str(ROOT / 'tools'))
import garage
import importlib.util
from PIL import Image
BASE = 'https://gta.wiki'
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'MVKSaveEditor-art/1.0'}), timeout=60).read()
cd = ROOT / 'ui' / 'art' / 'catalog'; idx = json.loads((cd / 'index.json').read_text()); tier = json.loads((cd / 'tier.json').read_text())
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
BAD = re.compile(r'Unknown|Logo|Icon|Bumper|Livery|Wheel|Spoiler|Hood|Grille|Exhaust|Skirt|Plate|Horn|Lights|Armor|Wiki\.png|Roof|Fender|Engine|Turbo|Suspension|Brakes|Transmission|Window|Tint|Trim|Hydraulics|Neon|Mirror|Paint|Seat', re.I)
def imgs(html):
    out = []
    for m in re.finditer(r'<img src="(/images/(?:thumb/)?([^/"?]+)[^"]*)"[^>]*?(?:srcset="([^ "]+) 2x")?[^>]*/?>', html):
        url = m.group(3) or m.group(1)
        if url.startswith('/images/thumb/') and not m.group(3): url = url.replace('/300px-', '/600px-')
        out.append((urllib.parse.unquote(m.group(2)), url))
    return list(dict.fromkeys(out))
def ok(t, plain):
    a, b = norm(t), norm(plain); return len(a) >= 4 and (a in b or b in a)
n = 0
for mh, v in garage.MODELS.items():
    hx = '%08x' % mh
    if mh in garage.HELD_BACK or not v['label'] or tier.get(hx) in ('render', 'game'): continue
    plain = re.sub(r"^'\d\d\s+|\s+'\d\d$", '', v['label'])
    if len(norm(plain)) < 4 or plain.lower() in ('trailer', 'trailers') or '_' in plain: continue
    best = None
    try:
        r = json.loads(get(BASE + '/api.php?action=query&format=json&list=search&srlimit=5&srsearch=' + urllib.parse.quote(plain)))
        for t in [x['title'] for x in r['query']['search'] if ok(x['title'], plain) and not x['title'].startswith('Vehicles in')]:
            h = get(BASE + '/w/' + urllib.parse.quote(t.replace(' ', '_'), safe='_()%\'')).decode('utf8')
            c = [x for x in imgs(h) if 'GTAVI' in x[0] and not BAD.search(x[0]) and re.search(r'\.(png|jpg|jpeg|webp)$', x[0], re.I)]
            fq = next((x for x in c if 'FrontQuarter' in x[0]), None)
            if fq or (c and not best): best = fq or c[0]
            if fq: break
    except Exception as e:
        print('ERR', plain, str(e)[:50]); continue
    if best and (hx not in idx or 'FrontQuarter' in best[0]):
        try:
            im = Image.open(io.BytesIO(get(BASE + best[1]))).convert('RGB'); im.thumbnail((480, 270)); im.save(cd / (hx + '.webp'), 'WEBP', quality=80)
            idx[hx] = hx + '.webp'; tier[hx] = 'render' if 'FrontQuarter' in best[0] else 'shot'; n += 1; print('+', v['label'], best[0])
        except Exception as e: print('ERR', plain, str(e)[:50])
(cd / 'index.json').write_text(json.dumps(idx)); (cd / 'tier.json').write_text(json.dumps(tier)); print(n, 'added;', len(idx), 'total')
