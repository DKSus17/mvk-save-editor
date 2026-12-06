# Renders assets/icon-*.png and assets/icon.ico from the MVK monogram (needs Pillow, dev only).
from PIL import Image, ImageDraw
import os
S = 1024
im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.rounded_rectangle((0, 0, S - 1, S - 1), radius=S * 112 // 512, fill=(23, 25, 29, 255), outline=(58, 62, 69, 255), width=8)
k = S / 512
pts = [(120, 380), (120, 148), (164, 148), (256, 272), (348, 148), (392, 148), (392, 380), (344, 380), (344, 236), (256, 354), (168, 236), (168, 380)]
d.polygon([(x * k, y * k) for x, y in pts], fill=(222, 226, 232, 255))
out = os.path.join(os.path.dirname(__file__), '..', 'assets')
for n in (16, 32, 48, 64, 128, 256, 512):
    im.resize((n, n), Image.LANCZOS).save(os.path.join(out, 'icon-%d.png' % n))
im.save(os.path.join(out, 'icon.ico'), sizes=[(n, n) for n in (16, 32, 48, 64, 128, 256)])
