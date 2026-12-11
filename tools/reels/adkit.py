"""'Product ad' reel style (spec "style": "ad"): clean brand-colour grounds, a persistent headline pill,
word-by-word captions, animated UI cards and a checkmark + CTA end card. Inspired by premium SaaS/POS ads:
light, calm, product-first. All shapes are drawn with PIL into cached RGBA layers and pasted onto the
float32 frame used by make_reel.py.
"""
import math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
import render as R
from render import W, H, INTER_BOLD, INTER_BLACK, ANTON, ease_out, ease_in_out, prog, font

BRANDS = {  # (top colour, bottom colour) of the brand ground
    "rs3": ((18, 104, 122), (8, 54, 70)),
    "pos": ((60, 140, 84), (30, 94, 56)),
}
INK = (24, 28, 32)
SOFT = (110, 118, 126)
_cache = {}


def _layer(key, fn):
    if key not in _cache:
        _cache[key] = fn()
    return _cache[key]


def paste(img, lay, x, y, opacity=1.0, center=False):
    if center:
        x, y = x - lay.shape[1] / 2, y - lay.shape[0] / 2
    R._paste(img, lay, int(x), int(y), opacity)


# ---------------- grounds ----------------
def brand_bg(img, product):
    top, bot = BRANDS.get(product, BRANDS["rs3"])
    def make():
        g = np.linspace(0, 1, H)[:, None, None]
        col = np.array(top, np.float32) * (1 - g) + np.array(bot, np.float32) * g
        yy, xx = np.mgrid[0:H, 0:W]
        light = np.clip(1.15 - ((xx - W * 0.3) ** 2 + (yy - H * 0.25) ** 2) ** 0.5 / 1800, 0.75, 1.15)[..., None]
        return (np.broadcast_to(col, (H, W, 3)) * light).astype(np.float32)
    img[:] = _layer(("bg", product), make)


def bokeh_bg(img, t, warm=True):
    """Blurred venue lights: a café counter / service bay at golden hour."""
    def make():
        base = Image.new("RGB", (W // 2, H // 2), (46, 34, 26) if warm else (24, 32, 40))
        d = ImageDraw.Draw(base)
        rng = np.random.default_rng(11)
        for _ in range(38):
            x, y = rng.uniform(0, W / 2), rng.uniform(0, H * 0.32)
            r = rng.uniform(10, 46)
            c = (255, rng.integers(170, 215), rng.integers(90, 140)) if warm else (150, 200, 230)
            d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(int(v) for v in c))
        d.rectangle([0, H * 0.34, W / 2, H / 2], fill=(70, 54, 42) if warm else (40, 46, 54))
        base = base.filter(ImageFilter.GaussianBlur(14)).resize((W, H))
        return np.asarray(base).astype(np.float32)
    img[:] = _layer(("bokeh", warm), make)
    img *= 0.92 + 0.04 * math.sin(t * 0.9)


# ---------------- type ----------------
def _text(txt, path, size, color):
    return _layer(("t", txt, path, size, color), lambda: R.text_layer(txt, path, size, color))


def headline_pill(img, t, t0, lines, product, opacity=1.0):
    """Solid brand-colour box with white caps, like 'MEET THE POS THAT BUILDS YOUR CUSTOMER NETWORK'."""
    top, _ = BRANDS.get(product, BRANDS["rs3"])
    def make():
        f = font(INTER_BLACK, 50)
        ws = [f.getbbox(l)[2] for l in lines]
        bw, bh = max(ws) + 64, 66 * len(lines) + 34
        im = Image.new("RGBA", (bw + 20, bh + 26), (0, 0, 0, 0))
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([10, 16, bw + 10, bh + 16], 16, fill=(0, 0, 0, 90))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(8)))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle([10, 6, bw + 10, bh + 6], 16, fill=tuple(min(255, int(c * 1.25)) for c in top) + (255,))
        for i, l in enumerate(lines):
            d.text((10 + (bw - ws[i]) / 2, 22 + 66 * i), l, font=f, fill=(255, 255, 255, 255))
        return np.asarray(im)
    lay = _layer(("pill", tuple(lines), product), make)
    p = ease_out(prog(t, t0, 0.35))
    paste(img, lay, W / 2, 250 + (1 - p) * 20, opacity * p, center=True)


def caption(img, t, words_t0, words_t1, text):
    """Word-by-word lower-third caption: shows the current 1-3 word chunk of the voiceover."""
    import re
    chunks = []
    for sent in re.split(r"(?<=[.!?,])\s+", text.replace("—", " ").strip()):
        ws = sent.split()
        chunks += [" ".join(ws[i:i + 3]) for i in range(0, len(ws), 3)]
    if not chunks or t < words_t0 or t > words_t1 + 0.25:
        return
    k = min(len(chunks) - 1, int((t - words_t0) / max(words_t1 - words_t0, 0.1) * len(chunks)))
    chunk = chunks[k].strip(",.")
    lay = _text(chunk, INTER_BOLD, 50, (255, 255, 255))
    sh = _layer(("csh", chunk), lambda: np.dstack([np.zeros(lay.shape[:2] + (3,), np.uint8),
                                                    cv2.GaussianBlur(lay[..., 3], (0, 0), 6)]))
    paste(img, sh, W / 2 + 2, 1604, 0.85, center=True)
    paste(img, lay, W / 2, 1600, 1.0, center=True)


# ---------------- UI cards ----------------
def _card(w, h, r=34, shadow=True):
    im = Image.new("RGBA", (w + 60, h + 70), (0, 0, 0, 0))
    if shadow:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([30, 44, w + 30, h + 44], r, fill=(0, 0, 0, 70))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(16)))
    ImageDraw.Draw(im).rounded_rectangle([30, 30, w + 30, h + 30], r, fill=(255, 255, 255, 255))
    return im


def _icon(d, cx, cy, r, kind, color):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    w = max(3, r // 6)
    if kind == "check":
        d.line([(cx - r * 0.42, cy + 0.02 * r), (cx - r * 0.1, cy + r * 0.32), (cx + r * 0.45, cy - r * 0.32)], fill=(255, 255, 255), width=w)
    elif kind == "radar":
        for k in (0.35, 0.62):
            d.arc([cx - r * k, cy - r * k, cx + r * k, cy + r * k], 200, 340, fill=(255, 255, 255), width=w)
        d.ellipse([cx - w, cy - w + r * 0.2, cx + w, cy + w + r * 0.2], fill=(255, 255, 255))
    elif kind == "card":
        d.rounded_rectangle([cx - r * 0.5, cy - r * 0.32, cx + r * 0.5, cy + r * 0.32], 4, outline=(255, 255, 255), width=w)
    elif kind == "bell":
        d.ellipse([cx - r * 0.35, cy - r * 0.4, cx + r * 0.35, cy + r * 0.3], outline=(255, 255, 255), width=w)
    else:  # dot
        d.ellipse([cx - r * 0.3, cy - r * 0.3, cx + r * 0.3, cy + r * 0.3], fill=(255, 255, 255))


def head_card(title, sub, product, icon="radar"):
    def make():
        tw = max(font(INTER_BOLD, 46).getbbox(title)[2], font(INTER_BOLD, 32).getbbox(sub)[2])
        im = _card(max(600, tw + 200), 150, r=75)
        d = ImageDraw.Draw(im)
        _icon(d, 30 + 78, 30 + 75, 54, icon, BRANDS[product][0])
        d.text((30 + 156, 30 + 34), title, font=font(INTER_BOLD, 46), fill=INK)
        d.text((30 + 156, 30 + 90), sub, font=font(INTER_BOLD, 32), fill=SOFT)
        return np.asarray(im)
    return _layer(("head", title, sub, product, icon), make)


def step_pill(text, product, icon="dot"):
    def make():
        f = font(INTER_BOLD, 36)
        tw = f.getbbox(text)[2]
        im = _card(tw + 120, 84, r=42)
        d = ImageDraw.Draw(im)
        _icon(d, 30 + 44, 30 + 42, 24, icon, BRANDS[product][0])
        d.text((30 + 84, 30 + 20), text, font=f, fill=INK)
        return np.asarray(im)
    return _layer(("step", text, product, icon), make)


def timeline(img, t, t0, t1, s, product):
    """A white profile card, then automated steps appearing one by one along a thin line."""
    brand_bg(img, product)
    d = t1 - t0
    hc = head_card(s["card"]["title"], s["card"]["sub"], product, s["card"].get("icon", "radar"))
    p = ease_out(prog(t, t0, 0.4))
    paste(img, hc, W / 2, 430 - (1 - p) * 40, p, center=True)
    steps = s.get("steps", [])[:5]
    y = 600
    for i, st in enumerate(steps):
        ta = t0 + 0.45 + i * max(0.45, (d - 0.9) / max(1, len(steps)))
        q = ease_out(prog(t, ta, 0.35))
        if q <= 0:
            break
        line_h = 46
        img[int(y):int(y + line_h * q), W // 2 - 2:W // 2 + 2] = img[int(y):int(y + line_h * q), W // 2 - 2:W // 2 + 2] * 0.4 + 255 * 0.6
        lab = _text(st["label"], INTER_BOLD, 32, (235, 245, 240))
        paste(img, lab, W / 2, y + line_h + 26, q, center=True)
        pl = step_pill(st["text"], product, st.get("icon", "dot"))
        paste(img, pl, W / 2, y + line_h + 110 - (1 - q) * 25, q, center=True)
        y += line_h + 170


def screen(img, t, t0, t1, s, product):
    """A countertop screen on a warm venue background showing one big live number."""
    bokeh_bg(img, t, warm=s.get("warm", True))
    sc = s["screen"]
    def make():
        w, h = 900, 600
        im = Image.new("RGBA", (w + 80, h + 420), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rectangle([w / 2 + 40 - 26, h + 40, w / 2 + 40 + 26, h + 300], fill=(120, 126, 132, 255))      # stand
        d.rounded_rectangle([w / 2 + 40 - 170, h + 290, w / 2 + 40 + 170, h + 330], 14, fill=(150, 156, 162, 255))
        d.rounded_rectangle([40, 40, w + 40, h + 40], 34, fill=(22, 24, 27, 255))                         # bezel
        d.rounded_rectangle([64, 64, w + 16, h + 16], 18, fill=(247, 248, 246, 255))                      # screen
        d.rounded_rectangle([100, 110, 480, h - 30], 22, fill=(255, 255, 255, 255), outline=(228, 232, 230), width=3)
        d.text((130, 150), sc.get("title", ""), font=font(INTER_BOLD, 34), fill=SOFT)
        d.text((130, 220), sc["big"], font=font(INTER_BLACK, 96), fill=BRANDS[product][1])
        d.text((130, 345), sc.get("small", ""), font=font(INTER_BOLD, 30), fill=SOFT)
        for i, row in enumerate(sc.get("rows", [])[:4]):
            yy = 130 + i * 110
            d.rounded_rectangle([520, yy, w - 20, yy + 88], 18, fill=(255, 255, 255, 255), outline=(228, 232, 230), width=3)
            d.ellipse([540, yy + 26, 576, yy + 62], fill=BRANDS[product][0])
            d.text((596, yy + 26), row, font=font(INTER_BOLD, 30), fill=INK)
        d.rounded_rectangle([100, h - 110, 480, h - 50], 30, fill=BRANDS[product][1])
        d.text((140, h - 100), sc.get("button", "Confirmed"), font=font(INTER_BOLD, 32), fill=(255, 255, 255))
        return np.asarray(im)
    lay = _layer(("screen", repr(sc), product), make)
    lt = t - t0
    z = 0.86 + 0.06 * ease_in_out(prog(lt, 0, max(1.0, t1 - t0)))
    lay2 = cv2.resize(lay, (int(lay.shape[1] * z), int(lay.shape[0] * z)), interpolation=cv2.INTER_AREA)
    paste(img, lay2, W / 2, 1080, ease_out(prog(lt, 0, 0.3)), center=True)


def product_shot(img, t, t0, t1, s, product):
    bokeh_bg(img, t, warm=s.get("warm", True))
    lt = t - t0
    p = ease_in_out(prog(lt, 0, max(1.2, t1 - t0)))
    if product == "pos":
        import pos as P
        P.terminal(img, P.TERM_OK if s.get("ok") else P.TERM_IDLE, lt, -30 + 20 * p, 22, W / 2, 1140, 0.58 + 0.08 * p,
                   sweep=prog(lt, 0.4, 0.8), opacity=ease_out(prog(lt, 0, 0.3)))
    else:
        R.product(img, R.ENCLOSED, lt, -34 + 24 * p, 28, W / 2, 1120, 0.62 + 0.08 * p, sweep=prog(lt, 0.4, 0.8),
                  opacity=ease_out(prog(lt, 0, 0.3)))


def checks_cta(img, t, t0, t1, s, product):
    brand_bg(img, product)
    lt = t - t0
    def check_line(txt):
        def make():
            f = font(INTER_BLACK, 62)
            tw = f.getbbox(txt)[2]
            im = Image.new("RGBA", (tw + 110, 96), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            d.ellipse([4, 18, 64, 78], fill=(255, 255, 255))
            d.line([(18, 49), (30, 62), (52, 34)], fill=BRANDS[product][1], width=7)
            d.text((90, 12), txt, font=f, fill=(255, 255, 255))
            return np.asarray(im)
        return _layer(("chk", txt, product), make)
    for i, ln in enumerate(s.get("checks", [])[:3]):
        q = ease_out(prog(lt, 0.1 + 0.25 * i, 0.35))
        paste(img, check_line(ln), W / 2, 260 + i * 100 - (1 - q) * 20, q, center=True)
    if product == "pos":
        import pos as P
        P.terminal(img, P.TERM_OK, lt, -10 + 6 * math.sin(lt), 18, W / 2, 1000, 0.42, opacity=ease_out(prog(lt, 0.2, 0.3)))
    else:
        R.product(img, R.ENCLOSED, lt, -16 + 8 * math.sin(lt), 26, W / 2, 1000, 0.46, reflect=False, opacity=ease_out(prog(lt, 0.2, 0.3)))
    def btn():
        f = font(INTER_BLACK, 52)
        txt = s.get("button", "COMMENT “PILOT”")
        tw = f.getbbox(txt)[2]
        im = _card(tw + 120, 120, r=60)
        d = ImageDraw.Draw(im)
        d.text((30 + 60, 30 + 30), txt, font=f, fill=BRANDS[product][1])
        return np.asarray(im)
    q = ease_out(prog(lt, 0.7, 0.35))
    pulse = 1 + 0.02 * math.sin(lt * 6)
    b = _layer(("btn", s.get("button"), product), btn)
    b2 = cv2.resize(b, (int(b.shape[1] * pulse), int(b.shape[0] * pulse)))
    paste(img, b2, W / 2, 1520, q, center=True)
    if s.get("sub"):
        paste(img, _text(s["sub"], INTER_BOLD, 38, (230, 240, 235)), W / 2, 1650, q, center=True)
