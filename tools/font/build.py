# Builds assets/fonts/pixel.woff2 from glyphs.py (needs Python with fontTools and brotli).
# Latin letters, digits and punctuation only: other scripts fall back to the system font.
import os, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glyphs import G

PX = 100  # font units per pixel; 9 pixel rows to the em
ASC, DESC = 7 * PX, 2 * PX
names, cmap, glyphs, metrics = ['.notdef'], {}, {}, {}

def draw(rows):
    pen = TTGlyphPen(None)
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if row[x] != 'X':
                x += 1
                continue
            end = x
            while end < len(row) and row[end] == 'X':
                end += 1
            top, bottom = ASC - y * PX, ASC - (y + 1) * PX
            pen.moveTo((x * PX, bottom)); pen.lineTo((x * PX, top)); pen.lineTo((end * PX, top)); pen.lineTo((end * PX, bottom)); pen.closePath()
            x = end
    return pen.glyph()

glyphs['.notdef'] = draw([])
metrics['.notdef'] = (4 * PX, 0)
for ch, rows in G.items():
    name = 'uni%04X' % ord(ch)
    names.append(name)
    cmap[ord(ch)] = name
    glyphs[name] = draw(rows)
    metrics[name] = ((len(rows[0]) + 1) * PX, 0)

fb = FontBuilder(9 * PX, isTTF=True)
fb.setupGlyphOrder(names)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=ASC, descent=-DESC)
fb.setupNameTable({'familyName': 'Pixel Island', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=ASC, sTypoDescender=-DESC, sTypoLineGap=0, usWinAscent=ASC, usWinDescent=DESC)
fb.setupPost()
out = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'fonts', 'pixel.woff2'))
os.makedirs(os.path.dirname(out), exist_ok=True)
fb.font.flavor = 'woff2'
fb.save(out)
print('wrote', out, os.path.getsize(out), 'bytes')
