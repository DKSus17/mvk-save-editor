"""Draws the MVK installer's wizard images (installer/*.bmp) from assets/icon-512.png: graphite with the MVK accents."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'installer'
BG, PINK, CORAL, VIOLET, SILVER = (0x15, 0x14, 0x1E), (0xFF, 0x86, 0xBF), (0xFF, 0xA1, 0x8F), (0xBD, 0x9A, 0xFF), (0xD8, 0xD6, 0xE2)
FONT = 'C:/Windows/Fonts/bahnschrift.ttf'
ICON = Image.open(ROOT / 'assets' / 'icon-512.png').convert('RGBA')


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def glow(img, cx, cy, r, color, strength):
    layer = Image.new('RGB', img.size, (0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(r, 0, -max(1, r // 60)):
        t = (1 - i / r) ** 2 * strength
        d.ellipse((cx - i, cy - i, cx + i, cy + i), fill=tuple(int(c * t) for c in color))
    return ImageChops.add(img, layer)


def big(w, h):
    s = w / 164
    img = Image.new('RGB', (w, h), BG)
    d = ImageDraw.Draw(img)
    for y in range(h):                                    # graphite, a little lighter at the top
        d.line((0, y, w, y), fill=lerp((0x22, 0x20, 0x2E), BG, y / h))
    img = glow(img, int(w * 0.15), int(h * 0.82), int(110 * s), PINK, 0.35)
    img = glow(img, int(w * 0.95), int(h * 0.62), int(100 * s), VIOLET, 0.30)
    img = glow(img, int(w * 0.5), int(h * 0.28), int(90 * s), CORAL, 0.12)
    d = ImageDraw.Draw(img)
    for i in range(int(3 * s)):                           # accent stripe on the right edge
        d.line((w - 1 - i, 0, w - 1 - i, h), fill=lerp(PINK, VIOLET, i / max(1, 3 * s)))
    ic = int(96 * s)
    icon = ICON.resize((ic, ic), Image.LANCZOS)
    img.paste(icon, ((w - ic) // 2, int(58 * s)), icon)
    f1 = ImageFont.truetype(FONT, int(30 * s)); f1.set_variation_by_axes([700, 100])
    f2 = ImageFont.truetype(FONT, int(13 * s)); f2.set_variation_by_axes([400, 100])
    f3 = ImageFont.truetype(FONT, int(9 * s)); f3.set_variation_by_axes([350, 100])
    def center(y, text, font, fill):
        tw = d.textlength(text, font=font)
        d.text(((w - tw) / 2, y), text, font=font, fill=fill)
    center(int(170 * s), 'MVK', f1, (255, 255, 255))
    center(int(206 * s), 'SAVE EDITOR', f2, SILVER)
    d.line((w * 0.32, int(230 * s), w * 0.68, int(230 * s)), fill=PINK, width=max(1, int(2 * s)))
    center(int(286 * s), 'GNU GPL v3', f3, (0x8A, 0x87, 0x9C))
    return img


def small(n):
    img = Image.new('RGB', (n, n), BG)
    ic = int(n * 0.86)
    icon = ICON.resize((ic, ic), Image.LANCZOS)
    img.paste(icon, ((n - ic) // 2, (n - ic) // 2), icon)
    return img


OUT.mkdir(exist_ok=True)
big(164, 314).save(OUT / 'wizard-164.bmp')
big(328, 628).save(OUT / 'wizard-328.bmp')
small(55).save(OUT / 'small-55.bmp')
small(110).save(OUT / 'small-110.bmp')
print('ok')
