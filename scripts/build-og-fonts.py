#!/usr/bin/env python3
"""
Builds og-fonts/*.ttf — the faces used to draw the Open Graph cards.

CanvasKit (which astro-og-canvas uses) reads TTF/OTF, not woff2, so the two
web fonts have to be decompressed once. These live OUTSIDE public/ on purpose:
they are build-time inputs for image generation and must never be served to a
browser, which gets the much smaller woff2 versions instead.

One-off developer tool; its output is committed. Re-run when @fontsource is
upgraded:

    pip install fonttools brotli && python3 scripts/build-og-fonts.py
"""
from fontTools.ttLib import TTFont
import os

PAIRS = [
    ('node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2',
     'og-fonts/newsreader-latin.ttf'),
    ('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
     'og-fonts/dm-sans-latin.ttf'),
]

os.makedirs('og-fonts', exist_ok=True)
for src, dst in PAIRS:
    f = TTFont(src)
    f.flavor = None          # drop the woff2 wrapper
    f.flavorData = None
    f.save(dst)
    check = TTFont(dst, lazy=True)
    family = check['name'].getDebugName(1)
    print(f"  {dst:34} {os.path.getsize(dst)/1024:7.1f} KB   family={family!r}")
