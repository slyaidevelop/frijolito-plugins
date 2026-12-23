"""Draws the one Frijolito icon every plugin carries: the clean bean, no dot.

The PNGs beside this file came from it (needs Pillow). kit/sync.mjs copies them
into every plugin, so an icon changes in one place. You only need to run this
again if the bean itself changes:  python3 kit/icon/draw.py
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
START = (49.3, 48)
CURVES = [((52, 43), (52.5, 38), (52.3, 33)), ((52, 22), (47.5, 14), (44, 11)), ((40.5, 8.5), (36.5, 8), (33.1, 8)),
          ((24, 8), (17.5, 15), (16.3, 22.9)), ((15.5, 28), (14.5, 31), (12.5, 34.5)), ((10.5, 38), (10.4, 42), (11, 45)),
          ((12.5, 52), (20, 58), (30, 58)), ((35, 58), (39, 56.5), (42.4, 54.1))]
LOOKS = {  # background (top, bottom), corner, line, scale at 512, line width, eye width
    "tile": (("#F7F4ED", "#EAE5DF"), 116, "#171614", 8.17, 4.04, 5.1),
    "ink": (("#171614", "#171614"), 100, "#F7F3EC", 7, 3.6, 4.6),
    "light": (("#F7F3EC", "#F7F3EC"), 0, "#171614", 5.8, 3, 3.81),
    "dark": (("#171614", "#171614"), 0, "#F7F3EC", 5.8, 3, 3.81),
}
OUT = [("tile", 512), ("ink", 128), ("ink", 48), ("ink", 32), ("ink", 16), ("light", 1024), ("light", 256), ("dark", 1024)]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def bezier(p, n=160):
    for i in range(n + 1):
        t, u = i / n, 1 - i / n
        if len(p) == 4:
            w = (u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3)
        elif len(p) == 3:
            w = (u * u, 2 * u * t, t * t)
        else:
            w = (u, t)
        yield tuple(sum(a * q[k] for a, q in zip(w, p)) for k in (0, 1))


def draw(look, size):
    (top, bottom), corner, line, scale, width, eye = LOOKS[look]
    big = max(size * 4, 1024)
    f = big / 512
    img = Image.new("RGBA", (big, big))
    g = ImageDraw.Draw(img)
    a, b = rgb(top), rgb(bottom)
    for y in range(big):
        g.line([(0, y), (big, y)], fill=tuple(round(m + (n - m) * y / big) for m, n in zip(a, b)) + (255,))
    if corner:
        mask = Image.new("L", (big, big), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, big - 1, big - 1), corner * f, fill=255)
        img.putalpha(mask)

    def stroke(points, w):
        r = w * scale * f / 2
        for x, y in points:
            cx, cy = (256 + (x - 31.4) * scale) * f, (256 + (y - 33) * scale) * f
            g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=rgb(line) + (255,))

    at = START
    for c in CURVES:
        stroke(bezier((at,) + c), width)
        at = c[-1]
    stroke(bezier(((29.1, 35.7), (33.2, 39.5), (37.3, 35.7))), width)
    for x in (24.3, 42.4):
        stroke(bezier(((x, 29.6), (x, 32.5))), eye)
    img = img.resize((size, size), Image.LANCZOS)
    return img if corner else img.convert("RGB")


if __name__ == "__main__":
    for look, size in OUT:
        draw(look, size).save(os.path.join(HERE, f"{look}-{size}.png"), optimize=True)
