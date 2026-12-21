"""Generate a print-ready 105x148mm acrylic sign design for 오들리굿즈.
All text is converted to vector outlines so the print shop needs no fonts.
Units: mm. Canvas includes 3mm bleed on every side (111 x 154)."""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONTS = sys.argv[1]
OUT = sys.argv[2]

W, H, B = 105, 148, 3          # trim size and bleed
CW, CH = W + 2 * B, H + 2 * B   # canvas

INK = "#26232E"
CREAM = "#F5EEE2"
ACCENT = "#FF6B4A"
SOFT = "#FFD9C9"


def text_path(font_file, text, size_mm, x, y, anchor="middle", tracking=0.0, fill=INK, rotate=0):
    """Return (svg <path>, width) for text with baseline at y. size_mm = em size."""
    font = TTFont(font_file)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    s = size_mm / upm
    hmtx = font["hmtx"]
    names = [cmap[ord(c)] for c in text]
    adv = [hmtx[n][0] * s for n in names]
    total = sum(adv) + tracking * (len(names) - 1)
    start = {"middle": x - total / 2, "start": x, "end": x - total}[anchor]
    pen = SVGPathPen(gs)
    cx = start
    for n, a in zip(names, adv):
        tp = TransformPen(pen, (s, 0, 0, -s, cx, y))
        gs[n].draw(tp)
        cx += a + tracking
    d = pen.getCommands()
    tr = f' transform="rotate({rotate} {x} {y})"' if rotate else ""
    return f'<path d="{d}" fill="{fill}"{tr}/>', total


BHS = f"{FONTS}/BlackHanSans-Regular.ttf"
N7 = f"{FONTS}/NotoKR-700.ttf"
N5 = f"{FONTS}/NotoKR-500.ttf"

ox, oy = B, B          # trim origin
mx = ox + W / 2        # horizontal center

parts = []
# Background (to bleed edge)
parts.append(f'<rect x="0" y="0" width="{CW}" height="{CH}" fill="{CREAM}"/>')

# Inner frame (8mm inside trim, safely within the 5mm safe zone)
parts.append(f'<rect x="{ox+8}" y="{oy+8}" width="{W-16}" height="{H-16}" rx="6" '
             f'fill="none" stroke="{INK}" stroke-width="0.6"/>')

# Top label
p, _ = text_path(N7, "GOODS SHOP", 4.2, mx, oy + 22, tracking=1.4)
parts.append(p)
parts.append(f'<line x1="{mx-22}" y1="{oy+25.5}" x2="{mx+22}" y2="{oy+25.5}" stroke="{INK}" stroke-width="0.4"/>')

# Accent blob behind the wordmark
parts.append(f'<ellipse cx="{mx+4}" cy="{oy+66}" rx="34" ry="30" fill="{SOFT}" transform="rotate(-12 {mx+4} {oy+66})"/>')

# Main wordmark, stacked & slightly tilted for an "oddly" feel
p, _ = text_path(BHS, "오들리", 25, mx - 2, oy + 60, rotate=-4)
parts.append(p)
p, _ = text_path(BHS, "굿즈", 25, mx + 6, oy + 88, rotate=-4, fill=ACCENT)
parts.append(p)

# Little sparkle accents
def sparkle(cx, cy, r, fill):
    k = r * 0.28
    return (f'<path d="M{cx} {cy-r} Q{cx+k} {cy-k} {cx+r} {cy} Q{cx+k} {cy+k} {cx} {cy+r} '
            f'Q{cx-k} {cy+k} {cx-r} {cy} Q{cx-k} {cy-k} {cx} {cy-r}Z" fill="{fill}"/>')

parts.append(sparkle(mx + 30, oy + 40, 5, ACCENT))
parts.append(sparkle(mx + 37, oy + 49, 2.4, INK))
parts.append(sparkle(mx - 33, oy + 92, 3.2, INK))

# English sub-title
p, _ = text_path(N7, "ODDLY GOODS", 5.2, mx, oy + 108, tracking=1.6)
parts.append(p)

# Tagline
p, _ = text_path(N5, "오묘하게 좋은 것들", 4.4, mx, oy + 118, tracking=0.3)
parts.append(p)

# Bottom dot row
for i in range(5):
    parts.append(f'<circle cx="{mx - 8 + i*4}" cy="{oy+128}" r="0.8" fill="{ACCENT if i == 2 else INK}"/>')

body = "\n".join(parts)

# Print file: bleed canvas, no guides
print_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{CW}mm" height="{CH}mm" '
             f'viewBox="0 0 {CW} {CH}">\n{body}\n</svg>\n')
open(f"{OUT}/odlygoods_sign_105x148_print.svg", "w").write(print_svg)

# Guide file: shows trim (red), 3mm safe zone (blue dashed) over the design
guides = (f'<rect x="{ox}" y="{oy}" width="{W}" height="{H}" fill="none" stroke="red" stroke-width="0.3"/>'
          f'<rect x="{ox+3}" y="{oy+3}" width="{W-6}" height="{H-6}" fill="none" stroke="#1E6BFF" '
          f'stroke-width="0.25" stroke-dasharray="1.5 1"/>')
guide_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{CW}mm" height="{CH}mm" '
             f'viewBox="0 0 {CW} {CH}">\n{body}\n{guides}\n</svg>\n')
open(f"{OUT}/odlygoods_sign_105x148_guide.svg", "w").write(guide_svg)
print("ok")
