import os
"""IndusEye RS3 Instagram Reel — 1080x1920, 30 fps, 15 s.
Renders one mp4 per scene, then concat + sound design.
Usage: python3 render.py [stills t1 t2 ...] | [scene N] | all
"""
import math, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
DUR = 15.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)

CYAN = (0, 240, 255)
RED = (255, 59, 59)
WHITE = (245, 250, 255)
MUTED = (150, 190, 200)

ANTON = os.path.join(HERE, "fonts/Anton-Regular.ttf")
INTER_BLACK = os.path.join(HERE, "fonts/InterDisplay-Black.otf")
INTER_BOLD = os.path.join(HERE, "fonts/InterDisplay-Bold.otf")
MONO = os.path.join(HERE, "fonts/DejaVuSansMono-Bold.ttf")
_fonts = {}


def font(path, size):
    k = (path, size)
    if k not in _fonts:
        _fonts[k] = ImageFont.truetype(path, size)
    return _fonts[k]


# ---------- easing ----------
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    x = clamp(x)
    return 3 * x * x - 2 * x * x * x


def prog(t, start, dur):
    return clamp((t - start) / dur)


# ---------- assets ----------
ENCLOSED = np.asarray(Image.open(os.path.join(HERE, "assets/product-enclosed-cut.png")).convert("RGBA"))
EXPLODED = np.asarray(Image.open(os.path.join(HERE, "assets/product-exploded-cut.png")).convert("RGBA"))
LENS_ENCLOSED = (615, 112)

# background: radial gradient, precomputed
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.52) / H) ** 2)
base = np.clip(1 - r * 1.6, 0, 1)[..., None]
BG = (np.array([3, 6, 10]) + base * np.array([10, 32, 44])).astype(np.float32)
VIGNETTE = np.clip(1.15 - r * 1.1, 0.35, 1)[..., None].astype(np.float32)
BG = BG * VIGNETTE

# mist particles (deterministic)
rng = np.random.default_rng(22)
N_MIST = 70
MIST = [dict(x=rng.uniform(-100, W + 100), y=rng.uniform(0, H), r=rng.uniform(60, 220),
             vx=rng.uniform(-25, 25), vy=rng.uniform(-70, -20), a=rng.uniform(0.035, 0.11))
        for _ in range(N_MIST)]
_blob_cache = {}


def blob(rad):
    rad = int(rad)
    if rad not in _blob_cache:
        s = rad * 2 + 1
        g = cv2.getGaussianKernel(s, rad / 2.2)
        k = g @ g.T
        _blob_cache[rad] = (k / k.max()).astype(np.float32)
    return _blob_cache[rad]


def add_mist(img, t, strength=1.0, tint=(200, 230, 240)):
    if strength <= 0:
        return
    tint = np.array(tint, np.float32)
    for p in MIST:
        x = (p["x"] + p["vx"] * t) % (W + 400) - 200
        y = (p["y"] + p["vy"] * t) % (H + 400) - 200
        b = blob(p["r"])
        s = b.shape[0]
        x0, y0 = int(x - s / 2), int(y - s / 2)
        xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + s, W), min(y0 + s, H)
        if xa >= xb or ya >= yb:
            continue
        bb = b[ya - y0:yb - y0, xa - x0:xb - x0][..., None] * p["a"] * strength
        img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - bb) + tint * bb


def add_grid(img, t, strength=1.0, speed=1.0):
    """Perspective floor grid scrolling toward the camera."""
    if strength <= 0:
        return
    ov = np.zeros((H, W), np.float32)
    vx, vy = W / 2, 1060  # vanishing point
    floor_y = H + 40
    for i in range(-14, 15):
        x_far = vx + i * 18
        x_near = vx + i * 230
        cv2.line(ov, (int(x_far), vy), (int(x_near), floor_y), 1.0, 2, cv2.LINE_AA)
    z0 = (t * speed * 0.9) % 1.0
    for k in range(14):
        z = k + 1 - z0
        if z <= 0.05:
            continue
        y = vy + (floor_y - vy) * (1.0 / z) * 0.9
        if y > floor_y:
            continue
        fade = clamp(1.0 / z)
        cv2.line(ov, (0, int(y)), (W, int(y)), fade, 2, cv2.LINE_AA)
    # fade near the horizon
    hor = np.clip((yy[:, :1] - vy) / 500.0, 0, 1)
    ov = ov * hor[:, 0][:, None] * (yy[:, 0][:, None] > vy)
    a = (ov * 0.22 * strength)[..., None]
    img[:] = img * (1 - a) + np.array(CYAN, np.float32) * a


# ---------- product with 3D perspective ----------
def project_quad(w, h, yaw, pitch, cx, cy, scale, focal=1500.0):
    pts = np.array([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], np.float32)
    cyw, syw = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    Ry = np.array([[cyw, 0, syw], [0, 1, 0], [-syw, 0, cyw]], np.float32)
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]], np.float32)
    p = pts @ Ry.T @ Rx.T
    z = p[:, 2] + focal
    out = np.stack([cx + p[:, 0] * focal / z * scale, cy + p[:, 1] * focal / z * scale], 1)
    return out.astype(np.float32)


def warp_layer(src, yaw, pitch, cx, cy, scale):
    h, w = src.shape[:2]
    dst = project_quad(w, h, yaw, pitch, cx, cy, scale)
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), dst)
    out = cv2.warpPerspective(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    return out, M


def composite_rgba(img, layer, opacity=1.0):
    a = layer[..., 3:4].astype(np.float32) / 255.0 * opacity
    img[:] = img * (1 - a) + layer[..., :3].astype(np.float32) * a


def product(img, src, t_local, yaw, pitch, cx, cy, scale, sweep=None, reflect=True, glow=True, opacity=1.0):
    layer, M = warp_layer(src, yaw, pitch, cx, cy, scale)
    alpha = layer[..., 3].astype(np.float32) / 255.0
    # floor shadow
    ys, xs = np.nonzero(alpha > 0.5)
    if len(xs):
        bx0, bx1, by1 = xs.min(), xs.max(), ys.max()
        sh = np.zeros((H, W), np.float32)
        cv2.ellipse(sh, (int((bx0 + bx1) / 2), int(by1 + 60)), (int((bx1 - bx0) * 0.45), 38), 0, 0, 360, 1.0, -1)
        sh = cv2.GaussianBlur(sh, (0, 0), 28)[..., None] * 0.65 * opacity
        img[:] = img * (1 - sh)
        if reflect:
            refl = cv2.flip(layer, 0)
            shift = int(2 * by1 - H + 40)
            Mt = np.float32([[1, 0, 0], [0, 1, shift]])
            refl = cv2.warpAffine(refl, Mt, (W, H), borderValue=(0, 0, 0, 0))
            fade = np.clip(1 - (yy[:, 0] - (by1 + 40)) / 380.0, 0, 1) * (yy[:, 0] > by1 + 40)
            refl = refl.astype(np.float32)
            refl[..., 3] *= fade[:, None] * 0.22
            composite_rgba(img, refl, opacity)
    if glow:
        g = cv2.GaussianBlur(alpha, (0, 0), 40)[..., None] * 0.55 * opacity
        img[:] = img * (1 - g * 0.2) + np.array(CYAN, np.float32) * g * 0.35
    composite_rgba(img, layer, opacity)
    # rim light: bright edge on the product silhouette
    edge = cv2.GaussianBlur(alpha, (0, 0), 2) - cv2.GaussianBlur(alpha, (0, 0), 7)
    edge = np.clip(edge * 3.0, 0, 1)[..., None] * opacity
    img[:] = img + np.array([120, 230, 255], np.float32) * edge * 0.6
    if sweep is not None and 0 < sweep < 1:
        band_x = -400 + sweep * (W + 800)
        d = (xx + (yy - H / 2) * 0.45) - band_x
        band = np.exp(-(d / 70.0) ** 2)[..., None] * alpha[..., None] * 0.55 * opacity
        img[:] = img + 255 * band
    return M


def map_point(M, x, y):
    p = M @ np.array([x, y, 1.0])
    return p[0] / p[2], p[1] / p[2]


def radar_rings(img, t, origin, start, every=0.8, count=4, strength=1.0):
    ov = np.zeros((H, W), np.float32)
    ox, oy = origin
    for k in range(count):
        tk = t - start - k * every
        if tk < 0:
            continue
        tk = tk % (every * count)
        rr = 40 + tk * 900
        a = clamp(1 - tk / (every * count)) * strength
        if a <= 0:
            continue
        cv2.ellipse(ov, (int(ox), int(oy)), (int(rr), int(rr * 0.55)), 0, 200, 340, a, 4, cv2.LINE_AA)
    ov = cv2.GaussianBlur(ov, (0, 0), 1.5)[..., None]
    glow = cv2.GaussianBlur(ov[..., 0], (0, 0), 10)[..., None] * 0.8
    img[:] = img + np.array(CYAN, np.float32) * np.clip(ov + glow, 0, 1)


# ---------- text ----------
def text_layer(txt, path, size, color, tracking=0):
    f = font(path, size)
    bbox = f.getbbox(txt)
    w = bbox[2] - bbox[0] + tracking * len(txt) + 40
    h = bbox[3] + 40
    im = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if tracking:
        x = 20
        for ch in txt:
            d.text((x, 10), ch, font=f, fill=color + (255,))
            x += f.getlength(ch) + tracking
    else:
        d.text((20 - bbox[0], 10), txt, font=f, fill=color + (255,))
    return np.asarray(im)


_text_cache = {}


def draw_text(img, txt, path, size, color, x, y, t_in, t, dur_in=0.35, align="left", scale_from=1.25,
              opacity=1.0, rise=40, tracking=0, glitch=False, glow=None, t_out=None):
    """Kinetic text: scales down + fades in from t_in. x is the left edge (or centre if align=center)."""
    p = ease_out(prog(t, t_in, dur_in))
    if p <= 0:
        return
    if t_out is not None:
        p = p * (1 - ease_in_out(prog(t, t_out, 0.25)))
        if p <= 0:
            return
    key = (txt, path, size, color, tracking)
    if key not in _text_cache:
        _text_cache[key] = text_layer(txt, path, size, color, tracking)
    lay = _text_cache[key]
    s = scale_from + (1 - scale_from) * p
    lh, lw = lay.shape[:2]
    nw, nh = max(1, int(lw * s)), max(1, int(lh * s))
    l = cv2.resize(lay, (nw, nh), interpolation=cv2.INTER_LINEAR)
    cx = x if align == "left" else x - nw / 2
    cy = y + (1 - p) * rise - (nh - lh) / 2
    x0, y0 = int(cx), int(cy)
    if glow is not None:
        a = l[..., 3].astype(np.float32) / 255.0
        g = cv2.GaussianBlur(a, (0, 0), 18) * 0.9 * p * opacity
        _blend_alpha(img, g, glow, x0, y0)
    if glitch and p > 0.2:
        off = int(10 * math.sin(t * 90))
        _paste(img, l, x0 + off, y0, opacity * p * 0.6, tint=(255, 40, 60))
        _paste(img, l, x0 - off, y0, opacity * p * 0.6, tint=(0, 230, 255))
    _paste(img, l, x0, y0, opacity * p)


def _blend_alpha(img, a, color, x0, y0):
    h, w = a.shape
    xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + w, W), min(y0 + h, H)
    if xa >= xb or ya >= yb:
        return
    aa = a[ya - y0:yb - y0, xa - x0:xb - x0][..., None]
    img[ya:yb, xa:xb] = img[ya:yb, xa:xb] + np.array(color, np.float32) * aa * 0.6


def _paste(img, l, x0, y0, opacity, tint=None):
    h, w = l.shape[:2]
    xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + w, W), min(y0 + h, H)
    if xa >= xb or ya >= yb:
        return
    sub = l[ya - y0:yb - y0, xa - x0:xb - x0].astype(np.float32)
    a = sub[..., 3:4] / 255.0 * opacity
    col = sub[..., :3] if tint is None else np.array(tint, np.float32)
    img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - a) + col * a


def pill(img, x, y, w, h, color, alpha, fill_alpha=0.12):
    ov = np.zeros((H, W), np.float32)
    cv2.rectangle(ov, (x + h // 2, y), (x + w - h // 2, y + h), 1, -1)
    cv2.circle(ov, (x + h // 2, y + h // 2), h // 2, 1, -1, cv2.LINE_AA)
    cv2.circle(ov, (x + w - h // 2, y + h // 2), h // 2, 1, -1, cv2.LINE_AA)
    edge = cv2.morphologyEx(ov, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
    a = (ov * fill_alpha + edge * 0.9)[..., None] * alpha
    img[:] = img * (1 - a) + np.array(color, np.float32) * a


# ---------- scenes ----------
SCENES = [(0.0, 2.7), (2.7, 5.0), (5.0, 9.2), (9.2, 12.4), (12.4, 15.0)]


def flash(img, t, at, dur=0.18):
    d = abs(t - at)
    if d < dur:
        a = (1 - d / dur) ** 2 * 0.55
        img[:] = img * (1 - a) + np.array([200, 250, 255], np.float32) * a


def scene1(img, t):
    add_grid(img, t, 0.5)
    add_mist(img, t, 1.4)
    # photo-eye beam that flickers and breaks
    y = 1250
    ov = np.zeros((H, W), np.float32)
    broken = t > 1.45
    segs = [(80, 1000)] if not broken else [(80, 300), (420, 560), (700, 1000)]
    flick = 0.55 + 0.45 * abs(math.sin(t * 37)) if broken else 1.0
    for a, b in segs:
        cv2.line(ov, (a, y), (b, y), 1.0, 4, cv2.LINE_AA)
    cv2.circle(ov, (70, y), 14, 1.0, -1, cv2.LINE_AA)
    cv2.circle(ov, (1010, y), 14, 1.0, -1, cv2.LINE_AA)
    g = cv2.GaussianBlur(ov, (0, 0), 14)
    a = np.clip(ov + g * 1.5, 0, 1)[..., None] * flick * ease_out(prog(t, 0.0, 0.4))
    img[:] = img + np.array(RED, np.float32) * a * 0.9
    draw_text(img, "PHOTO-EYE", MONO, 34, MUTED, 80, 1190 - 70, 0.1, t, tracking=6, scale_from=1.0, rise=10)
    draw_text(img, "YOUR PHOTO-EYE", ANTON, 128, WHITE, 80, 420, 0.15, t, t_out=1.35)
    draw_text(img, "ISN'T BROKEN.", ANTON, 128, WHITE, 80, 580, 0.6, t, t_out=1.35)
    draw_text(img, "IT'S BLIND.", ANTON, 210, RED, W / 2, 560, 1.5, t, align="center", scale_from=1.6,
              glitch=True, glow=RED, dur_in=0.22)


def scene2(img, t):
    lt = t - 2.7
    add_grid(img, t, 0.5)
    add_mist(img, t, 2.2)
    words = [("FOAM.", 2.8), ("STEAM.", 3.2), ("GLARE.", 3.6)]
    for i, (w_, at) in enumerate(words):
        draw_text(img, w_, ANTON, 230, WHITE, 80, 360 + i * 270, at, t, scale_from=1.5, dur_in=0.25)
    draw_text(img, "= false stops.", INTER_BOLD, 66, RED, 84, 1210, 4.0, t, scale_from=1.0, rise=20)
    draw_text(img, "Wasted cycles.", INTER_BOLD, 66, MUTED, 84, 1295, 4.2, t, scale_from=1.0, rise=20)
    flash(img, t, 2.7)


def scene3(img, t):
    lt = t - 5.0
    add_grid(img, t, 1.0, speed=1.4)
    add_mist(img, t, 1.2)
    p = ease_out(prog(lt, 0.0, 1.6))
    yaw = -55 + 43 * p + 4 * math.sin(lt * 0.9)
    pitch = 38 - 8 * p
    scale = 0.5 + 0.28 * p
    cy = 1080 - 30 * math.sin(lt * 1.6)
    M = product(img, ENCLOSED, lt, yaw, pitch, W / 2, cy, scale, sweep=prog(lt, 1.3, 0.9), opacity=ease_out(prog(lt, 0, 0.4)))
    lx, ly = map_point(M, *LENS_ENCLOSED)
    radar_rings(img, t, (lx, ly), 6.0, every=0.8, count=4)
    draw_text(img, "24 GHz RADAR", ANTON, 150, CYAN, W / 2, 300, 5.5, t, align="center", glow=CYAN)
    draw_text(img, "SEES THROUGH IT.", ANTON, 120, WHITE, W / 2, 470, 5.9, t, align="center")
    draw_text(img, "FMCW  ·  STEAM & MIST IMMUNE", MONO, 34, MUTED, W / 2, 1480, 6.6, t, align="center", scale_from=1.0, rise=15, tracking=3)
    flash(img, t, 5.0)


CALLOUTS = [  # (anchor in exploded-cut px, label, appear time, label side, label y)
    ((590, 105), "HD CAT-EYE OPTICAL", 9.7, "right", 600),
    ((470, 560), "24 GHz FMCW RADAR", 10.2, "left", 1340),
    ((590, 660), "RELAY \u2192 1000 LB MAG-LOCK", 10.7, "right", 1420),
    ((545, 790), "PLC \u00b7 CAN \u00b7 RELAY I/O", 11.2, "left", 1500),
]


def scene4(img, t):
    lt = t - 9.2
    add_grid(img, t, 0.8, speed=0.8)
    add_mist(img, t, 0.6)
    p = ease_out(prog(lt, 0.0, 0.8))
    yaw = 14 - 10 * p + 3 * math.sin(lt * 1.1)
    pitch = 22 - 6 * p
    cy = 1010 - 20 * math.sin(lt * 1.4)
    pop = 0.70 + 0.10 * p
    # first 0.35 s: the closed unit, then it opens into the exploded view
    if lt < 0.45:
        product(img, ENCLOSED, lt, yaw, pitch, W / 2, cy, pop * 0.95, reflect=False, opacity=1 - prog(lt, 0.2, 0.25))
    M = product(img, EXPLODED, lt, yaw, pitch, W / 2, cy, pop, sweep=prog(lt, 0.5, 1.0), reflect=False,
                opacity=ease_out(prog(lt, 0.2, 0.3)))
    draw_text(img, "INSIDE", MONO, 40, CYAN, W / 2, 250, 9.35, t, align="center", scale_from=1.0, tracking=10, rise=10)
    draw_text(img, "INDUSEYE RS3", ANTON, 150, WHITE, W / 2, 300, 9.4, t, align="center")
    ov = np.zeros((H, W), np.float32)
    f = font(MONO, 32)
    for (ax, ay), label, at, side, ly in CALLOUTS:
        q = ease_out(prog(t, at, 0.4))
        if q <= 0:
            continue
        px, py = map_point(M, ax, ay)
        tw = f.getlength(label)
        if side == "left":
            ux0, ux1 = 60, 60 + tw + 10
            elbow = (ux1, ly)
        else:
            ux0, ux1 = W - 60 - tw - 10, W - 60
            elbow = (ux0, ly)
        # point -> elbow -> underline, drawn progressively
        ex = px + (elbow[0] - px) * min(1, q * 1.6)
        ey = py + (elbow[1] - py) * min(1, q * 1.6)
        cv2.circle(ov, (int(px), int(py)), 9, 1.0, -1, cv2.LINE_AA)
        cv2.circle(ov, (int(px), int(py)), int(18 + 6 * math.sin(t * 6)), 0.6, 2, cv2.LINE_AA)
        cv2.line(ov, (int(px), int(py)), (int(ex), int(ey)), 1.0, 2, cv2.LINE_AA)
        if q > 0.6:
            uq = (q - 0.6) / 0.4
            if side == "left":
                cv2.line(ov, (int(ux1), ly), (int(ux1 - (ux1 - ux0) * uq), ly), 1.0, 2, cv2.LINE_AA)
            else:
                cv2.line(ov, (int(ux0), ly), (int(ux0 + (ux1 - ux0) * uq), ly), 1.0, 2, cv2.LINE_AA)
        draw_text(img, label, MONO, 32, WHITE, ux0 - 20, ly - 56, at + 0.25, t, scale_from=1.0, rise=10)
    g = cv2.GaussianBlur(ov, (0, 0), 6)
    a = np.clip(ov + g, 0, 1)[..., None]
    img[:] = img + np.array(CYAN, np.float32) * a * 0.9
    flash(img, t, 9.2)


def scene5(img, t):
    lt = t - 12.4
    add_grid(img, t, 1.0, speed=1.0)
    add_mist(img, t, 0.5)
    yaw = -18 + 12 * math.sin(lt * 0.8)
    product(img, ENCLOSED, lt, yaw, 30, W / 2, 900, 0.6, sweep=prog(lt, 0.3, 0.9), opacity=ease_out(prog(lt, 0, 0.3)))
    draw_text(img, "INDUSEYE RS3", ANTON, 120, WHITE, W / 2, 230, 12.5, t, align="center")
    draw_text(img, "99.98% detection under heavy foam", INTER_BOLD, 46, CYAN, W / 2, 390, 12.8, t, align="center", scale_from=1.0, rise=15)
    draw_text(img, "in a 34-bay car wash rollout", INTER_BOLD, 40, MUTED, W / 2, 450, 12.9, t, align="center", scale_from=1.0, rise=15)
    # CTA
    q = ease_out(prog(t, 13.2, 0.35))
    if q > 0:
        pulse = 1 + 0.04 * math.sin((t - 13.2) * 7)
        bw, bh = int(760 * pulse), int(150 * pulse)
        pill(img, int(W / 2 - bw / 2), 1300, bw, bh, CYAN, q, fill_alpha=0.18)
    draw_text(img, "COMMENT “RADAR”", ANTON, 96, WHITE, W / 2, 1305, 13.2, t, align="center", scale_from=1.3, glow=CYAN)
    draw_text(img, "for a 30-day on-site pilot", INTER_BOLD, 46, WHITE, W / 2, 1480, 13.5, t, align="center", scale_from=1.0, rise=15)
    draw_text(img, "22-AUTOMATIONS  ·  BUILT IN THE GTA", MONO, 30, MUTED, W / 2, 1570, 13.8, t, align="center", scale_from=1.0, rise=10, tracking=2)
    flash(img, t, 12.4)


SCENE_FN = [scene1, scene2, scene3, scene4, scene5]


def frame(t):
    img = BG.copy()
    for (a, b), fn in zip(SCENES, SCENE_FN):
        if a <= t < b or (fn is scene5 and t >= a):
            fn(img, t)
            break
    # subtle film grain
    noise = np.random.default_rng(int(t * 1000)).normal(0, 3.0, (H, W, 1)).astype(np.float32)
    img += noise
    return np.clip(img, 0, 255).astype(np.uint8)


def render_scene(i):
    a, b = SCENES[i]
    n0, n1 = int(round(a * FPS)), int(round(b * FPS))
    tmp = f"{OUT}/scene{i + 1}.tmp.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", tmp]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for n in range(n0, n1):
        pr.stdin.write(frame(n / FPS).tobytes())
    pr.stdin.close()
    if pr.wait() == 0:
        os.replace(tmp, f"{OUT}/scene{i + 1}.mp4")
        print("scene", i + 1, "done", n1 - n0, "frames")
    else:
        raise SystemExit(f"scene {i + 1} failed")


if __name__ == "__main__":
    if sys.argv[1] == "stills":
        for s in sys.argv[2:]:
            Image.fromarray(frame(float(s))).save(f"{OUT}/still_{s}.jpg", quality=90)
            print("still", s)
    elif sys.argv[1] == "scene":
        render_scene(int(sys.argv[2]) - 1)
    elif sys.argv[1] == "all":
        for i in range(len(SCENES)):
            render_scene(i)
