"""Build the monochrome ULSOME logo SVGs from exact geometry.

Writes to public/images/ (and the same paths into src/components/Logo.tsx):
  ulsome-logo-full-mono.svg   badge + wordmark
  ulsome-logo-icon-mono.svg   badge only, square viewBox
  ulsome-logo-text-mono.svg   wordmark only

Every shape is a straight-edged polygon: verticals, horizontals, 45 degree
chamfers (wordmark) and 30 degree edges (hexagons). One <path>, one fill.

Run:  python scripts/build-logo-mono.py
"""

import math
import os

FILL = "#142C4A"
SQ2 = math.sqrt(2)
TAN30 = math.tan(math.radians(30))
COS30 = math.cos(math.radians(30))

# ---------------------------------------------------------------- wordmark
H = 110.0            # cap height (baseline at y=H, cap line at y=0)
T = 15.0             # stroke width of U L S M E (all directions)
C = 15.0             # 45 degree chamfer leg, outer edge (U and S share it)
K = C + T * (SQ2 - 1)  # matching inner chamfer leg, keeps the diagonal T thick
M1 = (H - T) / 2     # top of middle bar (S, E)
M2 = (H + T) / 2     # bottom of middle bar

O_WALL = round(T * 1.13, 2)   # hexagon O is ~13% heavier than the letters
O_OVERSHOOT = 0.04 * H        # O tips pass cap line / baseline by 4% each

KERN_UL = 34.0       # reference gap between two flat verticals (U|L)
KERN_DEPTH = 12.0    # how deep open counters count toward the gap


def glyph_U(w=108.0):
    return [[
        (0, 0), (T, 0), (T, H - K), (K, H - T), (w - K, H - T), (w - T, H - K),
        (w - T, 0), (w, 0), (w, H - C), (w - C, H), (C, H), (0, H - C),
    ]], w


def glyph_L(w=82.0):
    return [[(0, 0), (T, 0), (T, H - T), (w, H - T), (w, H), (0, H)]], w


def glyph_S(w=104.0):
    return [[
        (C, 0), (w, 0), (w, T), (K, T), (T, K), (T, M2 - K), (K, M1),
        (w - C, M1), (w, M1 + C), (w, H - C), (w - C, H), (0, H), (0, H - T),
        (w - K, H - T), (w - T, H - K), (w - T, M1 + K), (w - K, M2),
        (C, M2), (0, M2 - C), (0, C),
    ]], w


def glyph_M(w=112.0):
    v = w / 2 - T                  # depth of the V's upper edge
    d = T * SQ2                    # vertical thickness of a 45 degree stroke
    return [[
        (0, 0), (T, 0), (w / 2, v), (w - T, 0), (w, 0), (w, H), (w - T, H),
        (w - T, d), (w / 2, v + d), (T, d), (T, H), (0, H),
    ]], w


def glyph_E(w=88.0, arm=67.0):
    return [[
        (0, 0), (w, 0), (w, T), (T, T), (T, M1), (arm, M1), (arm, M2),
        (T, M2), (T, H - T), (w, H - T), (w, H), (0, H),
    ]], w


def hexagon(cx, cy, r):
    a = r * COS30
    return [(cx, cy - r), (cx + a, cy - r / 2), (cx + a, cy + r / 2),
            (cx, cy + r), (cx - a, cy + r / 2), (cx - a, cy - r / 2)]


def glyph_O():
    r = H / 2 + O_OVERSHOOT
    a = r * COS30
    ri = r - O_WALL / COS30
    return [hexagon(a, H / 2, r), hexagon(a, H / 2, ri)], 2 * a


# ---------------------------------------------------------------- spacing
def row_extent(polys, y):
    """Leftmost / rightmost ink of a glyph along the horizontal line y."""
    xs = []
    for p in polys:
        n = len(p)
        for i in range(n):
            (x1, y1), (x2, y2) = p[i], p[(i + 1) % n]
            if (y1 <= y < y2) or (y2 <= y < y1):
                xs.append(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
    return (min(xs), max(xs)) if xs else None


def profile(polys, w, side, rows=440):
    """Mean depth of the open space on one side within the cap zone."""
    total = 0.0
    for i in range(rows):
        y = (i + 0.5) * H / rows
        ext = row_extent(polys, y)
        if ext is None:
            depth = KERN_DEPTH
        else:
            depth = ext[0] if side == "L" else w - ext[1]
        total += min(depth, KERN_DEPTH)
    return total / rows


def build_wordmark():
    glyphs = [glyph_U(), glyph_L(), glyph_S(), glyph_O(), glyph_M(), glyph_E()]
    ref = profile(*glyphs[0], "R") + profile(*glyphs[1], "L")
    target = KERN_UL + ref         # equal "white area" between every pair
    paths, x, gaps = [], 0.0, []
    for i, (polys, w) in enumerate(glyphs):
        if i:
            prev = glyphs[i - 1]
            gap = target - profile(*prev, "R") - profile(polys, w, "L")
            gaps.append(round(gap, 2))
            x += gap
        paths += [[(px + x, py) for px, py in p] for p in polys]
        x += w
    return paths, x, gaps


# ---------------------------------------------------------------- badge
# The original badge, made exact: every stroke B_WALL thick, every gap
# (frame to U / L, and U to L) B_GAP wide. The asymmetries are deliberate:
# the U|L split sits right of the axis, and the U's two arm tops differ in
# height (the right arm was raised by one B_GAP above its original 12.5).
B_R = 238.5          # outer circumradius of the badge hexagon
B_WALL = 28.0        # frame wall, and the U / L strokes (perpendicular)
B_GAP = 32.0         # frame-to-letter gap, and the U|L gap
B_SPLIT = 11.5       # x of the U|L gap centre (badge centre = 0)
U_TOP_LEFT = 4.5     # y of the outer top corner of the U's left arm
U_TOP_RIGHT = 12.5 - B_GAP  # y of the outer top corner of the U's right arm


def build_badge(cx=0.0, cy=0.0):
    ri = B_R - B_WALL / COS30
    ac = ri * COS30 - B_GAP         # content hexagon (inner frame minus gap)
    rc = ac / COS30
    dv = B_WALL / COS30             # vertical thickness of a 30 degree stroke
    ux = B_SPLIT - B_GAP / 2        # right edge of the U
    lx = B_SPLIT + B_GAP / 2        # left edge of the L
    cut = B_WALL * TAN30            # drop across an arm's 30 degree top cut

    def ll(x):  # lower-left content edge
        return rc + x * TAN30

    def lr(x):  # lower-right content edge
        return rc - x * TAN30

    def ur(x):  # upper-right content edge
        return -rc + x * TAN30

    # Arm tops slope down toward the letter's inside, parallel to frame edges.
    u = [
        (-ac, U_TOP_LEFT), (-ac + B_WALL, U_TOP_LEFT + cut),
        (-ac + B_WALL, ll(-ac + B_WALL) - dv), (ux - B_WALL, ll(ux - B_WALL) - dv),
        (ux - B_WALL, U_TOP_RIGHT + cut), (ux, U_TOP_RIGHT),
        (ux, ll(ux)), (-ac, ll(-ac)),
    ]
    l = [
        (lx, ur(lx)), (lx + B_WALL, ur(lx + B_WALL)),
        (lx + B_WALL, lr(lx + B_WALL) - dv), (ac, lr(ac) - dv),
        (ac, lr(ac)), (lx, lr(lx)),
    ]
    polys = [hexagon(0, 0, B_R), hexagon(0, 0, ri), u, l]
    return [[(x + cx, y + cy) for x, y in p] for p in polys]


# The badge as first drawn (hexagon frame + U L), recentred on (0, 0), kept
# for reference. BADGE_STYLE "exact" uses build_badge() above.
BADGE_STYLE = "exact"
_OX, _OY = 512.0, 411.5
ORIGINAL_BADGE = [[(x - _OX, y - _OY) for x, y in p] for p in [
    [(512, 173), (718.5, 292.2), (718.5, 530.8), (512, 650), (305.5, 530.8),
     (305.5, 292.2)],
    [(512, 205.2), (333.3, 308.3), (333.3, 514.7), (512, 617.8), (690.7, 514.7),
     (690.7, 308.3)],
    [(367, 416), (367, 497), (508, 578.4), (508, 424), (480, 440.2), (480, 530),
     (395, 481), (395, 432.2)],
    [(539, 270), (539, 567), (657, 499), (657, 466), (567, 518), (567, 286.2)],
]]


def badge(cx=0.0, cy=0.0):
    if BADGE_STYLE != "original":
        return build_badge(cx, cy)
    return [[(x + cx, y + cy) for x, y in p] for p in ORIGINAL_BADGE]


def badge_half_extent():
    xs = [x for p in badge() for x, _ in p]
    ys = [y for p in badge() for _, y in p]
    return max(xs), max(ys)


# ---------------------------------------------------------------- output
def fmt(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def path_d(polys):
    return " ".join(
        "M" + " L".join(f"{fmt(x)} {fmt(y)}" for x, y in p) + "Z" for p in polys
    )


def svg(polys, vb):
    vbs = " ".join(fmt(v) for v in vb)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vbs}">'
        f'<path fill="{FILL}" fill-rule="evenodd" d="{path_d(polys)}"/></svg>\n'
    )


def main():
    out = os.path.join(os.path.dirname(__file__), "..", "public", "images")
    text, tw, gaps = build_wordmark()
    print("letter gaps U-L, L-S, S-O, O-M, M-E:", gaps, "width", round(tw, 2))

    ov = O_OVERSHOOT
    text_vb = (0, -ov, tw, H + 2 * ov)

    badge_vb = (-256, -256, 512, 512)

    bw, bh = badge_half_extent()
    gap = round(0.36 * H)                     # badge tip -> cap line
    by = -(gap + bh)                          # badge centre above the cap line
    full = badge(tw / 2, by) + text
    full_vb = (0, by - bh, tw, (H + ov) - (by - bh))

    files = {
        "ulsome-logo-full-mono.svg": svg(full, full_vb),
        "ulsome-logo-icon-mono.svg": svg(badge(), badge_vb),
        "ulsome-logo-text-mono.svg": svg(text, text_vb),
    }
    for name, body in files.items():
        with open(os.path.join(out, name), "w", newline="\n") as f:
            f.write(body)
        print("wrote", name)

    variants = {
        "icon": ((-bw, -bh, 2 * bw, 2 * bh), badge()),
        "text": (text_vb, text),
        "full": (full_vb, full),
    }
    comp = os.path.join(os.path.dirname(__file__), "..", "src", "components",
                        "Logo.tsx")
    with open(comp, "w", newline="\n") as f:
        f.write(logo_tsx(variants))
    print("wrote src/components/Logo.tsx")


def logo_tsx(variants):
    def block(name, ind):
        vb, polys = variants[name]
        p = " " * ind
        return (
            f"{p}<svg\n{p}  xmlns=\"http://www.w3.org/2000/svg\"\n"
            f"{p}  viewBox=\"{' '.join(fmt(v) for v in vb)}\"\n"
            f"{p}  className={{className}}\n{p}  fill=\"none\"\n{p}>\n"
            f"{p}  <path\n{p}    d=\"{path_d(polys)}\"\n"
            f"{p}    fill={{color}}\n{p}    fillRule=\"evenodd\"\n{p}  />\n{p}</svg>"
        )
    return f'''import React from "react";

// Monochrome ULSOME logo. Generated by scripts/build-logo-mono.py (same paths
// as public/images/ulsome-logo-*-mono.svg): edit the script, not this file.

interface LogoProps {{
  className?: string;
  variant?: "icon" | "text" | "full";
  color?: string; // single fill colour, defaults to currentColor
}}

export default function Logo({{
  className = "",
  variant = "full",
  color = "currentColor",
}}: LogoProps) {{
  if (variant === "icon") {{
    // Tight to the badge; the square, padded version is the .svg file.
    return (
{block("icon", 6)}
    );
  }}

  if (variant === "text") {{
    return (
{block("text", 6)}
    );
  }}

  return (
{block("full", 4)}
  );
}}
'''


if __name__ == "__main__":
    main()
