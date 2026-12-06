"""Downloads GTA VI vehicle pictures from gta.wiki for the Vehiculos catalogue (ui/art/catalog/*.webp) and writes
ui/art/catalog/index.json {model hex: file} and tier.json {model hex: 'vi'|'old'}. Third-party pictures (see NOTICE:
GTA VI artwork belongs to Rockstar Games / Take-Two Interactive). Order per vehicle: a GTA VI picture from the
gallery, then any GTA VI picture on the vehicle's own page, then (marked 'old') the same vehicle in an earlier game.
Run: python tools/fetch_catalog_art.py"""
import io, json, re, sys, urllib.request, urllib.parse, html as H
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
def page(name):
    try: return get(BASE + '/w/' + urllib.parse.quote(name.replace(' ', '_'), safe='_()%\'')).decode('utf8')
    except Exception: return ''
def imgs(html):
    """[(file name, url)] of the pictures in a page, the 2x (about 600 px) version when there is one."""
    out = []
    for m in re.finditer(r'<img src="(/images/(?:thumb/)?([^/"?]+)[^"]*)"[^>]*?(?:srcset="([^ "]+) 2x")?[^>]*/?>', html):
        name = urllib.parse.unquote(m.group(2)); url = m.group(3) or m.group(1)
        if url.startswith('/images/thumb/') and not m.group(3): url = url.replace('/300px-', '/600px-')
        out.append((name, url))
    return list(dict.fromkeys(out))
BAD = re.compile(r'Unknown|Logo|Icon|Bumper|Livery|Wheel|Spoiler|Hood|Grille|Exhaust|Skirt|Plate|Horn|Lights|Armor|Wiki\.png|Roof|Fender|Engine|Turbo|Suspension|Brakes|Transmission|Window|Tint|Trim|Hydraulics|Neon|Mirror|Paint|Seat', re.I)
def good(f, tag): return tag in f and not BAD.search(f) and re.search(r'\.(png|jpg|jpeg|webp)$', f, re.I)
def pick(fs, tags):
    for tag in tags:
        c = [x for x in fs if good(x[0], tag)]
        r = next((x for x in c if 'FrontQuarter' in x[0]), None) or next((x for x in c if 'front' in x[0].lower()), None) or (c[0] if c else None)
        if r: return r
def yr(y): y = int(y); return y + (1900 if y >= 40 else 2000)
def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower())
def split_wiki(n):
    m = re.match(r'(.*?)\s*\((\d{4})\)$', n); return (norm(m.group(1)), m.group(2)) if m else (norm(n), None)
def split_ours(l):
    m = re.match(r"^'(\d\d)\s+(.*)$", l)
    if m: return norm(m.group(2)), str(yr(m.group(1))), m.group(2)
    m = re.match(r"^(.*?)\s+'(\d\d)$", l)
    if m: return norm(m.group(1)), str(yr(m.group(2))), m.group(1)
    return norm(l), None, l
gal = get(BASE + '/w/Vehicles_in_GTA_VI/images').decode('utf8')
rows = []   # (title, href-title, file)
for b in gal.split('wiki-flexi-gallery-image')[1:]:
    f = (imgs(b) or [None])[0]; t = re.search(r'caption-text">\s*([^<]*?)\s*</span>', b); a = re.search(r'<a href="/w/([^"#]+)', b)
    if f and t: rows.append((H.unescape(t.group(1)).strip(), urllib.parse.unquote(a.group(1)) if a else '', f))
exact, bare = {}, {}
for t, link, f in rows:
    k = split_wiki(t); exact.setdefault(k, (link, f)); bare.setdefault(k[0], []).append((link, f))
out = ROOT / 'ui' / 'art' / 'catalog'; out.mkdir(parents=True, exist_ok=True)
idx, tier, miss = {}, {}, []
def save(url, hx):
    for i in range(3):
        try:
            im = Image.open(io.BytesIO(get(BASE + url))).convert('RGB'); im.thumbnail((480, 270)); im.save(out / (hx + '.webp'), 'WEBP', quality=80); return
        except Exception:
            if i == 2: raise
VI = ('GTAVI',); OLD = ('GTAV-', 'GTAOe', 'GTAIV', 'GTACW', 'GTAV', 'GTASA', 'GTAVC', 'GTAIII', 'GTAL', 'GTAO')
for mh, v in garage.MODELS.items():
    if mh in garage.HELD_BACK or not v['label']: continue
    hx = '%08x' % mh; b, y, plain = split_ours(v['label'])
    hit = exact.get((b, y)) or exact.get((b, None)) or (bare[b][0] if len(bare.get(b, [])) == 1 else None)
    link = hit[0] if hit else None
    f = hit[1] if hit and not BAD.search(hit[1][0]) else None; t = 'vi'
    pages = [p for p in dict.fromkeys([link, '%s (%s)' % (plain, y) if y else None, plain]) if p]
    htmls = {}
    for p in pages:
        if f: break
        htmls[p] = page(p); f = pick(imgs(htmls[p]), VI)
    if f and 'FrontQuarter' not in f[0]:
        # the gallery picture is a screenshot: look for a clean render (FrontQuarter) on the vehicle's own pages
        for p in pages:
            htmls.setdefault(p, page(p)); r = next((x for x in imgs(htmls[p]) if 'GTAVI' in x[0] and 'FrontQuarter' in x[0] and not BAD.search(x[0])), None)
            if r: f = r; break
    if f: t = 'render' if 'FrontQuarter' in f[0] else 'shot'
    if not f: miss.append(v['label']); continue
    try: save(f[1], hx); idx[hx] = hx + '.webp'; tier[hx] = t
    except Exception as e: miss.append(v['label'] + ' ' + str(e)[:40])
(out / 'index.json').write_text(json.dumps(idx), encoding='utf8'); (out / 'tier.json').write_text(json.dumps(tier), encoding='utf8')
print(len(idx), 'pictures;', sum(1 for x in tier.values() if x == 'old'), 'from earlier games;', len(miss), 'without one:'); print(miss)
