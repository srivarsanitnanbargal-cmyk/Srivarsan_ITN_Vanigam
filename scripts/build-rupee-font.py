#!/usr/bin/env python3
"""
Builds public/fonts/itn-rupee.woff2 — a single-glyph font containing only the
Indian rupee sign (U+20B9).

Why this exists: DM Mono has no rupee glyph in ANY subset. The type system in
the spec reserves DM Mono for verifiable facts, which includes every price on
the site, so without this the rupee falls back to whatever the operating system
supplies and sits visibly wrong beside the mono digits. DM Sans and Newsreader
do have the glyph, but only in their latin-ext subset — pulling that whole file
in costs ~40 KB for one character.

So we subset the rupee out of DM Sans (same foundry and design language as DM
Mono), keep the weight axis so it tracks 400 and 500, and register it in the
font stacks behind a `unicode-range: U+20B9` @font-face. Browsers fall through
per character, so this file is fetched only when a rupee is actually rendered.

Metrics are left alone: DM Sans's rupee advance is 639/1000 against DM Mono's
600/1000 cell. Since every amount begins with the rupee, the offset is uniform
down a column and mono alignment between rows is unaffected.

This is a one-off developer tool, not part of the Vercel build. Its output is
committed. Re-run it only when @fontsource/dm-sans is upgraded:

    pip install fonttools brotli && python3 scripts/build-rupee-font.py
"""
from fontTools import subset
from fontTools.ttLib import TTFont
import os

SRC = 'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-ext-wght-normal.woff2'
OUT = 'public/fonts/itn-rupee.woff2'

opts = subset.Options()
opts.flavor = 'woff2'
opts.desubroutinize = False
opts.layout_features = []          # no kerning or ligatures needed for one glyph
opts.name_IDs = [1, 2, 3, 4, 6]    # keep family/subfamily/unique/full/postscript
opts.notdef_outline = True
opts.recalc_bounds = True
opts.drop_tables = ['GSUB', 'GPOS', 'GDEF']

font = subset.load_font(SRC, opts)
subsetter = subset.Subsetter(options=opts)
subsetter.populate(unicodes=[0x20B9])
subsetter.subset(font)

# Rename so the face can never be confused with the real DM Sans in the stack.
name = font['name']
for rec in name.names:
    if rec.nameID in (1, 3, 4, 6, 16):
        try:
            value = rec.toUnicode()
        except Exception:
            continue
        rec.string = value.replace('DM Sans', 'ITN Rupee')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
subset.save_font(font, OUT, opts)

check = TTFont(OUT, lazy=True)
assert 0x20B9 in check.getBestCmap(), 'rupee glyph missing from output'
assert 'fvar' in check, 'weight axis was dropped'
print(f"wrote {OUT}  {os.path.getsize(OUT)} bytes")
print(f"  glyph: {check.getBestCmap()[0x20B9]}")
print(f"  axes:  {[(a.axisTag, a.minValue, a.maxValue) for a in check['fvar'].axes]}")
