# Turns the two names into outlines of Onest at one weight, for wordmark.json.
# Needs fontTools and brotli. Run from the repository root:
#   python docs/design/logo/outline.py docs/design/stage/fonts/ 500 -0.02 > docs/design/logo/wordmark.json
# The font is Onest, SIL Open Font License 1.1 (docs/design/stage/fonts/OFL-Onest.txt).
import sys, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
D = sys.argv[1]
out = {}
for key, file, text in (("ru", "onest-wght-cyrillic.woff2", "Мышцы"), ("en", "onest-wght-latin.woff2", "Muscles")):
    f = instantiateVariableFont(TTFont(D + file), {"wght": int(sys.argv[2])})
    gs = f.getGlyphSet(); cmap = f.getBestCmap(); hmtx = f["hmtx"]
    kern = {}
    x = 0; parts = []; track = float(sys.argv[3]) * f["head"].unitsPerEm
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(gs, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        parts.append(pen.getCommands())
        x += hmtx[name][0] + track
    out[key] = {"d": "".join(parts), "width": x - track, "cap": f["OS/2"].sCapHeight, "x": f["OS/2"].sxHeight, "upm": f["head"].unitsPerEm, "desc": f["hhea"].descent}
json.dump(out, sys.stdout)
