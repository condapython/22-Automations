"""POS + payments reel (powered by Helcim). Animated terminal drawn in code, no photos.
Usage: python3 pos.py stills t1 t2 ... | part i n
"""
import math, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R
import reelkit as K
from render import (W, H, FPS, ANTON, INTER_BOLD, INTER_BLACK, MONO, WHITE, MUTED, RED, font, clamp, ease_out,
                    ease_in_out, prog, add_mist, add_grid, product, map_point, draw_text, pill, flash, warp_layer,
                    composite_rgba)

GREEN = (40, 230, 140)
R.CYAN = GREEN
try:
    T, DUR = K.load_timing("pos")
except Exception:
    T, DUR = {}, 0.0
s = lambda k: T[k][0]
e = lambda k: T[k][1]
yy, xx = R.yy, R.xx

TW, TH = 720, 1160          # terminal canvas
SX0, SY0, SX1, SY1 = 70, 110, 650, 900   # screen rect on the terminal


# ---------------- drawn parts ----------------
def rrect(d, box, r, **kw):
    d.rounded_rectangle(box, r, **kw)


def contactless(d, cx, cy, size, color, width=10):
    for i in range(4):
        r = size * (0.35 + i * 0.22)
        d.arc([cx - r, cy - r, cx + r, cy + r], -50, 50, fill=color, width=width)


def make_shell():
    im = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rrect(d, [10, 10, TW - 10, TH - 10], 70, fill=(30, 34, 40, 255))
    rrect(d, [10, 10, TW - 10, TH - 10], 70, outline=(90, 100, 112, 255), width=4)
    rrect(d, [40, 40, TW - 40, 960], 46, fill=(12, 14, 18, 255))      # bezel
    # chip slot + label strip at the bottom
    rrect(d, [200, 1040, 520, 1066], 13, fill=(4, 5, 7, 255))
    rrect(d, [200, 1040, 520, 1066], 13, outline=(70, 78, 88, 255), width=2)
    for i in range(3):
        d.ellipse([320 + i * 30, 1000, 334 + i * 30, 1014], fill=(70, 78, 88, 255))
    a = np.asarray(im).astype(np.float32)
    g = np.linspace(1.15, 0.8, TH)[:, None, None]
    a[..., :3] = np.clip(a[..., :3] * g, 0, 255)
    return a.astype(np.uint8)


def make_display(state):
    im = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rrect(d, [SX0, SY0, SX1, SY1], 24, fill=(8, 18, 22, 255))
    cx = (SX0 + SX1) // 2
    if state == "idle":
        f1 = font(INTER_BOLD, 40); f2 = font(INTER_BLACK, 120); f3 = font(INTER_BOLD, 38)
        d.text((cx, 180), "TOTAL", font=f1, fill=(150, 190, 200, 255), anchor="mm")
        d.text((cx, 290), "$24.50", font=f2, fill=(245, 250, 255, 255), anchor="mm")
        contactless(d, cx - 40, 560, 160, GREEN + (255,), 14)
        d.text((cx, 790), "TAP, INSERT OR PAY", font=f3, fill=(245, 250, 255, 255), anchor="mm")
    elif state == "approved":
        f2 = font(INTER_BLACK, 76); f3 = font(INTER_BOLD, 40)
        d.ellipse([cx - 150, 270, cx + 150, 570], fill=GREEN + (255,))
        d.line([(cx - 70, 420), (cx - 15, 480), (cx + 80, 360)], fill=(8, 18, 22, 255), width=30, joint="curve")
        d.text((cx, 680), "APPROVED", font=f2, fill=(245, 250, 255, 255), anchor="mm")
        d.text((cx, 770), "$24.50", font=f3, fill=(150, 190, 200, 255), anchor="mm")
    return np.asarray(im)


def make_glass():
    im = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rrect(d, [40, 40, TW - 40, 960], 46, fill=(160, 220, 255, 34), outline=(200, 240, 255, 160), width=3)
    a = np.asarray(im).astype(np.float32)
    diag = (np.arange(TW)[None, :] + np.arange(TH)[:, None] * 0.6)
    streak = np.exp(-((diag - 520) / 60.0) ** 2) * 60
    m = a[..., 3] > 0
    a[..., 3] = np.where(m, np.clip(a[..., 3] + streak, 0, 255), 0)
    a[..., :3] = np.where(m[..., None], 230, a[..., :3])
    return a.astype(np.uint8)


def make_nfc():
    im = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(7):
        k = i * 22
        rrect(d, [150 + k, 260 + k, 570 - k, 680 - k], 40, outline=(214, 140, 70, 255), width=8)
    rrect(d, [120, 230, 600, 710], 50, outline=(214, 140, 70, 90), width=3)
    return np.asarray(im)


def make_board():
    im = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rrect(d, [60, 80, TW - 60, 1080], 30, fill=(18, 60, 52, 255), outline=(40, 120, 100, 255), width=4)
    rng = np.random.default_rng(3)
    for _ in range(40):  # traces
        x0, y0 = rng.integers(90, TW - 90), rng.integers(110, 1050)
        x1 = x0 + rng.integers(-200, 200)
        d.line([(x0, y0), (x1, y0), (x1, y0 + rng.integers(-120, 120))], fill=(200, 170, 80, 200), width=3)
    rrect(d, [250, 380, 470, 600], 12, fill=(22, 24, 28, 255), outline=(120, 130, 140, 255), width=3)  # SoC
    rrect(d, [120, 160, 260, 280], 10, fill=(22, 24, 28, 255))
    rrect(d, [470, 160, 610, 260], 10, fill=(22, 24, 28, 255))
    rrect(d, [180, 1010, 540, 1076], 10, fill=(170, 175, 182, 255))  # chip-reader contacts block
    for i in range(8):
        d.rectangle([200 + i * 42, 1022, 222 + i * 42, 1064], fill=(212, 175, 55, 255))
    return np.asarray(im)


def make_back():
    a = make_shell().copy()
    a[..., :3] = (a[..., :3] * 0.8).astype(np.uint8)
    return a


SHELL, BACK = make_shell(), make_back()
DISP_IDLE, DISP_OK = make_display("idle"), make_display("approved")
GLASS, NFC, BOARD = make_glass(), make_nfc(), make_board()


def stack(*layers):
    out = np.zeros((TH, TW, 4), np.float32)
    for L in layers:
        a = L[..., 3:4].astype(np.float32) / 255.0
        out[..., :3] = out[..., :3] * (1 - a) + L[..., :3] * a
        out[..., 3:4] = out[..., 3:4] + a * (255 - out[..., 3:4])
    return out.astype(np.uint8)


TERM_IDLE = stack(SHELL, DISP_IDLE, GLASS)
TERM_OK = stack(SHELL, DISP_OK, GLASS)


def make_card():
    cw, ch = 540, 340
    im = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rrect(d, [0, 0, cw - 1, ch - 1], 28, fill=(255, 255, 255, 255))
    a = np.asarray(im).astype(np.float32)
    gx = np.linspace(0, 1, cw)[None, :, None]; gy = np.linspace(0, 1, ch)[:, None, None]
    col = np.array([20, 90, 80]) * (1 - gx) + np.array([30, 40, 70]) * gx + 40 * gy
    a[..., :3] = col
    im = Image.fromarray(a.astype(np.uint8))
    d = ImageDraw.Draw(im)
    rrect(d, [50, 110, 140, 180], 12, fill=(212, 175, 55, 255))
    contactless(d, 450, 140, 60, (255, 255, 255, 200), 6)
    d.text((50, 240), "••••  ••••  ••••  4021", font=font(MONO, 34), fill=(235, 240, 245, 255))
    return np.asarray(im)


CARD = make_card()


# ---------------- scene helpers ----------------
def terminal(img, src, lt, yaw, pitch, cx, cy, scale, opacity=1.0, sweep=None):
    return product(img, src, lt, yaw, pitch, cx, cy, scale, sweep=sweep, reflect=False, opacity=opacity)


def card_tap(img, t, t0, cx, cy, scale=0.55):
    """Card swoops in to the screen, touches, and leaves. Returns tap progress (1 at touch)."""
    p = prog(t, t0, 1.0)
    if p <= 0 or p >= 1:
        return 0.0
    k = math.sin(p * math.pi)
    x = cx + 380 * (1 - k) + 40
    y = cy - 520 * (1 - k) - 120
    rot = -25 * (1 - k) + 8
    layer, _ = warp_layer(CARD, rot, 25, x, y, scale)
    a = layer[..., 3].astype(np.float32) / 255.0
    sh = cv2.GaussianBlur(a, (0, 0), 22)[..., None]
    img[:] = img * (1 - sh * 0.45)
    composite_rgba(img, layer, clamp(k * 3))
    return k


def nfc_waves(img, t, t0, c, color):
    lt = t - t0
    if lt < 0 or lt > 0.8:
        return
    ov = np.zeros((H, W), np.float32)
    for k in range(3):
        r = 40 + (lt * 380 + k * 60)
        if r < 300:
            cv2.ellipse(ov, (int(c[0]), int(c[1])), (int(r), int(r * 0.6)), 0, 0, 360, clamp(1 - r / 300), 4, cv2.LINE_AA)
    g = cv2.GaussianBlur(ov, (0, 0), 6)
    img[:] = img + np.array(color, np.float32) * np.clip(ov + g, 0, 1)[..., None]


def fee_chip(img, t, t0, x, y, label):
    p = prog(t, t0, 1.1)
    if p <= 0 or p >= 1:
        return
    q = ease_out(p)
    yy_ = int(y - 340 * q)
    xx_ = int(x + 120 * math.sin(p * 3))
    a = clamp(1 - (p - 0.6) / 0.4) if p > 0.6 else clamp(p * 5)
    f = font(ANTON, 64)
    tw = int(f.getlength(label))
    pill(img, xx_ - tw // 2 - 30, yy_, tw + 60, 100, RED, a, fill_alpha=0.25)
    draw_text(img, label, ANTON, 64, WHITE, xx_, yy_ + 8, t0, t, align="center", scale_from=1.0, rise=0, opacity=a, dur_in=0.01)


def shield(img, cx, cy, size, color, q):
    if q <= 0:
        return
    ov = np.zeros((H, W), np.float32)
    s_ = size * (0.8 + 0.2 * q)
    pts = np.array([[cx, cy - s_], [cx + s_ * 0.8, cy - s_ * 0.65], [cx + s_ * 0.72, cy + s_ * 0.2], [cx, cy + s_],
                    [cx - s_ * 0.72, cy + s_ * 0.2], [cx - s_ * 0.8, cy - s_ * 0.65]], np.int32)
    cv2.polylines(ov, [pts], True, 1.0, 10, cv2.LINE_AA)
    fill = np.zeros((H, W), np.float32)
    cv2.fillPoly(fill, [pts], 1.0, cv2.LINE_AA)
    cv2.polylines(ov, [np.array([[cx - s_ * 0.32, cy], [cx - s_ * 0.05, cy + s_ * 0.3], [cx + s_ * 0.38, cy - s_ * 0.28]], np.int32)], False, 1.0, 18, cv2.LINE_AA)
    g = cv2.GaussianBlur(ov, (0, 0), 14)
    img[:] = img + np.array(color, np.float32) * (fill * 0.12 + np.clip(ov + g, 0, 1))[..., None] * q


def price_row(img, t, t0, y, big, small, color, big_size=150):
    q = ease_out(prog(t, t0, 0.35))
    if q <= 0:
        return
    pill(img, 90, y, W - 180, 230, color, q * 0.9, fill_alpha=0.10)
    draw_text(img, big, ANTON, big_size, WHITE, 140, y + 20, t0, t, scale_from=1.3, glow=color)
    f = font(INTER_BOLD, 40)
    for i, line in enumerate(small.split("\n")):
        tw = f.getlength(line)
        draw_text(img, line, INTER_BOLD, 40, color if i == 0 else MUTED, W - 140 - tw, y + 62 + i * 56, t0 + 0.15, t, scale_from=1.0, rise=10)


EXPLODE = [(BACK, "back"), (BOARD, "board"), (NFC, "nfc"), (DISP_IDLE, "display"), (GLASS, "glass")]


def exploded(img, t, t0, d):
    lt = t - t0
    p = ease_in_out(prog(lt, 0.2, 1.2))
    yaw = -30 + 8 * math.sin(lt * 0.8)
    pitch = 52
    cx, cy0, sc = W / 2 - 70, 1260, 0.56
    gap = 125 * p
    Ms = {}
    for i, (L, nm) in enumerate(EXPLODE):
        cy = cy0 - (i - 2) * gap
        layer, M = warp_layer(L, yaw, pitch, cx, cy, sc)
        a = layer[..., 3].astype(np.float32) / 255.0
        if i > 0 and p > 0.05:
            sh = cv2.GaussianBlur(a, (0, 0), 20)[..., None] * 0.35 * p
            img[:] = img * (1 - sh)
        composite_rgba(img, layer, ease_out(prog(lt, 0, 0.3)))
        edge = np.clip(cv2.GaussianBlur(a, (0, 0), 3) - cv2.GaussianBlur(a, (0, 0), 9), 0, 1) * 2.5
        img[:] = img + np.array(GREEN, np.float32) * np.clip(edge, 0, 1)[..., None] * 0.35 * p
        Ms[nm] = M
    # callouts
    ov = np.zeros((H, W), np.float32)
    items = [("glass", (TW * 0.82, 150), "TOUCHSCREEN", 0.30, 760),
             ("nfc", (570, 470), "NFC ANTENNA · TAP", 0.50, 1060),
             ("board", (360, 1040), "CHIP READER", 0.70, 1360)]
    for nm, anchor, label, at, ly in items:
        q = ease_out(prog(t, t0 + at * d, 0.4))
        if q <= 0:
            continue
        px, py = map_point(Ms[nm], *anchor)
        f = font(MONO, 34)
        tw = f.getlength(label)
        ux0, ux1 = W - 60 - tw, W - 60
        ex = px + (ux0 - px) * min(1, q * 1.6)
        ey = py + (ly - py) * min(1, q * 1.6)
        cv2.circle(ov, (int(px), int(py)), 10, 1.0, -1, cv2.LINE_AA)
        cv2.line(ov, (int(px), int(py)), (int(ex), int(ey)), 1.0, 2, cv2.LINE_AA)
        if q > 0.6:
            cv2.line(ov, (int(ux0), ly), (int(ux0 + (ux1 - ux0) * (q - 0.6) / 0.4), ly), 1.0, 2, cv2.LINE_AA)
        draw_text(img, label, MONO, 34, WHITE, ux0 - 6, ly - 52, t0 + at * d + 0.25, t, scale_from=1.0, rise=10)
    g = cv2.GaussianBlur(ov, (0, 0), 6)
    img[:] = img + np.array(GREEN, np.float32) * np.clip(ov + g, 0, 1)[..., None] * 0.9


def method_pills(img, t, t0):
    labels = ["TAP", "CHIP", "APPLE PAY", "GOOGLE PAY"]
    f = font(INTER_BOLD, 40)
    widths = [f.getlength(l) + 60 for l in labels]
    rows = [labels[:2], labels[2:]]
    k = 0
    for r, row in enumerate(rows):
        ws = [f.getlength(l) + 60 for l in row]
        x = W / 2 - (sum(ws) + 24 * (len(row) - 1)) / 2
        for l, w in zip(row, ws):
            at = t0 + 0.15 * k
            q = ease_out(prog(t, at, 0.3))
            if q > 0:
                pill(img, int(x), 380 + r * 100, int(w), 80, GREEN, q, fill_alpha=0.15)
                draw_text(img, l, INTER_BOLD, 40, WHITE, x + w / 2, 391 + r * 100, at, t, align="center", scale_from=1.0, rise=8)
            x += w + 24
            k += 1


# ---------------- the reel ----------------
def reel(img, t):
    if t < s("l3"):
        add_grid(img, t, 0.7)
        add_mist(img, t, 0.4)
        cx, cy, sc = W / 2, 1230, 0.62
        taps = [0.5, 1.7, 2.9]
        M = terminal(img, TERM_IDLE, t, -12 + 4 * math.sin(t), 18, cx, cy, sc, opacity=ease_out(prog(t, 0, 0.4)))
        for i, tp in enumerate(taps):
            card_tap(img, t, tp, cx, cy - 180, 0.62)
            nfc_waves(img, t, tp + 0.45, map_point(M, (SX0 + SX1) / 2, 560), GREEN)
            fee_chip(img, t, tp + 0.5, 300 + i * 240, 1000, ["FEE?", "+ FEE?", "FEE?"][i])
        draw_text(img, "EVERY TAP", ANTON, 160, WHITE, W / 2, 200, s("l1"), t, align="center", t_out=s("l2") - 0.05)
        draw_text(img, "HAS A FEE.", ANTON, 160, GREEN, W / 2, 380, s("l1") + 0.35, t, align="center", glow=GREEN, t_out=s("l2") - 0.05)
        draw_text(img, "DO YOU KNOW", ANTON, 140, WHITE, W / 2, 200, s("l2"), t, align="center")
        draw_text(img, "WHAT YOURS IS?", ANTON, 140, RED, W / 2, 360, s("l2") + 0.3, t, align="center", glitch=True, glow=RED)
    elif t < s("l4"):
        lt = t - s("l3")
        d = e("l3") - s("l3")
        add_grid(img, t, 0.9, speed=1.2)
        p = ease_out(prog(lt, 0, 1.2))
        terminal(img, TERM_IDLE, lt, -50 + 38 * p, 30 - 12 * p, W / 2, 1330, 0.42 + 0.12 * p, sweep=prog(lt, 0.5, 0.8), opacity=ease_out(prog(lt, 0, 0.3)))
        draw_text(img, "PAYMENTS POWERED BY HELCIM", MONO, 34, MUTED, W / 2, 150, s("l3"), t, align="center", scale_from=1.0, tracking=3, rise=10)
        draw_text(img, "OUR POS", ANTON, 150, WHITE, W / 2, 260, s("l3"), t, align="center", t_out=s("l3") + 0.27 * d)
        draw_text(img, "RUNS ON HELCIM.", ANTON, 120, GREEN, W / 2, 430, s("l3") + 0.25, t, align="center", glow=GREEN, t_out=s("l3") + 0.27 * d)
        draw_text(img, "FROM", MONO, 40, MUTED, W / 2, 230, s("l3") + 0.30 * d, t, align="center", scale_from=1.0, rise=10)
        draw_text(img, "9¢", ANTON, 300, GREEN, W / 2, 270, s("l3") + 0.30 * d, t, align="center", glow=GREEN, scale_from=1.6)
        draw_text(img, "INTERAC DEBIT", ANTON, 100, WHITE, W / 2, 590, s("l3") + 0.36 * d, t, align="center")
        draw_text(img, "CREDIT: INTERCHANGE-PLUS", INTER_BOLD, 46, GREEN, W / 2, 730, s("l3") + 0.62 * d, t, align="center", scale_from=1.0, rise=15)
        draw_text(img, "Every fee on your statement", INTER_BOLD, 42, WHITE, W / 2, 800, s("l3") + 0.78 * d, t, align="center", scale_from=1.0, rise=15)
        flash(img, t, s("l3"), 0.15)
    elif t < s("l5"):
        add_grid(img, t, 0.7)
        exploded(img, t, s("l4"), e("l4") - s("l4"))
        draw_text(img, "ONE TERMINAL.", ANTON, 140, WHITE, W / 2, 190, s("l4"), t, align="center")
        method_pills(img, t, s("l4") + 0.4)
        flash(img, t, s("l4"), 0.12)
    elif t < s("l6"):
        d = e("l5") - s("l5")
        add_grid(img, t, 0.6)
        draw_text(img, "SIMPLE PRICING.", ANTON, 140, WHITE, W / 2, 200, s("l5"), t, align="center")
        price_row(img, t, s("l5") + 0.05, 470, "$1,199", "HARDWARE\nOne-time", GREEN)
        price_row(img, t, s("l5") + 0.40 * d, 760, "$599", "SOFTWARE\nOne-time", GREEN)
        draw_text(img, "OR", ANTON, 70, MUTED, W / 2, 1010, s("l5") + 0.62 * d, t, align="center", scale_from=1.0, rise=10)
        price_row(img, t, s("l5") + 0.68 * d, 1110, "$49.92/mo", "SOFTWARE\n12 months", GREEN, big_size=120)
        flash(img, t, s("l5"), 0.12)
    elif t < s("l7"):
        lt = t - s("l6")
        add_grid(img, t, 0.8)
        shield(img, W / 2, 1180, 260, GREEN, ease_out(prog(lt, 0.1, 0.5)))
        draw_text(img, "1-YEAR", ANTON, 220, GREEN, W / 2, 200, s("l6"), t, align="center", glow=GREEN, scale_from=1.5)
        draw_text(img, "Hardware replacement", INTER_BOLD, 56, WHITE, W / 2, 500, s("l6") + 0.3, t, align="center", scale_from=1.0, rise=15)
        draw_text(img, "+ software support", INTER_BOLD, 56, WHITE, W / 2, 575, s("l6") + 0.5, t, align="center", scale_from=1.0, rise=15)
        draw_text(img, "with hardware + software", MONO, 30, MUTED, W / 2, 680, s("l6") + 0.7, t, align="center", scale_from=1.0, rise=10)
        flash(img, t, s("l6"), 0.15)
    else:
        lt = t - s("l7")
        add_grid(img, t, 0.9)
        terminal(img, TERM_OK, lt, -14 + 8 * math.sin(lt), 20, W / 2, 760, 0.40, opacity=ease_out(prog(lt, 0, 0.3)))
        K.cta(img, t, s("l7"), "POS", "and we'll DM you the details", GREEN)
        draw_text(img, "Payments powered by Helcim", INTER_BOLD, 38, MUTED, W / 2, 1540, s("l7") + 0.9, t, align="center", scale_from=1.0, rise=10)
        flash(img, t, s("l7"), 0.12)
    K.end_fade(img, t, DUR)


def frame(t):
    img = R.BG.copy()
    reel(img, t)
    img += np.random.default_rng(int(t * 1000)).normal(0, 2.5, (H, W, 1)).astype(np.float32)
    return np.clip(img, 0, 255).astype(np.uint8)


def render_part(i, n):
    total = int(math.ceil(DUR * FPS))
    a, b = total * i // n, total * (i + 1) // n
    tmp = f"/home/claude/reel/out/pos_p{i}.tmp.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", tmp]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        pr.stdin.write(frame(f / FPS).tobytes())
    pr.stdin.close()
    if pr.wait() == 0:
        os.replace(tmp, f"/home/claude/reel/out/pos_p{i}.mp4")
        print("pos part", i, "done", b - a)


if __name__ == "__main__":
    if sys.argv[1] == "stills":
        for s_ in sys.argv[2:]:
            Image.fromarray(frame(float(s_))).save(f"/home/claude/reel/out/pos_{s_}.jpg", quality=88)
        print("ok")
    else:
        render_part(int(sys.argv[2]), int(sys.argv[3]))
