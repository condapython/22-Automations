"""Three segment reels for IndusEye RS3, timed to Kokoro voiceover.
Usage: python3 reelkit.py <reel> stills t1 t2 ... | <reel> part <i> <n> | <reel> join
"""
import json, math, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R
from render import (W, H, FPS, ANTON, INTER_BOLD, MONO, WHITE, MUTED, RED, font, clamp, ease_out, ease_in_out, prog,
                    add_mist, add_grid, product, map_point, radar_rings, draw_text, pill, flash, warp_layer,
                    composite_rgba, ENCLOSED, EXPLODED, LENS_ENCLOSED)

PCB = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets/pcb-cut.png")).convert("RGBA"))
PCB_SCALE = 1.6  # pcb-cut is the photo crop at 1.6x
# features in the original photo (995x759), crop offset (7,2)
def pcb_pt(x, y):
    return ((x - 7) * PCB_SCALE, (y - 2) * PCB_SCALE)
PCB_ESP32 = pcb_pt(490, 250)
PCB_RELAY = pcb_pt(860, 140)
PCB_USB = pcb_pt(475, 655)
PCB_BUZZER = pcb_pt(320, 625)

GOLD = (255, 200, 90)
ORANGE = (255, 150, 40)
CYAN = (0, 240, 255)
yy, xx = R.yy, R.xx


# ---------------- timing ----------------
def load_timing(name):
    d = json.load(open(f"/home/claude/reel/vo/{name}.json"))
    T = {l["id"]: (l["start"], l["end"]) for l in d["lines"]}
    return T, d["duration"]


# ---------------- new visual elements ----------------
def person_mask(h_px):
    """Standing person silhouette, float mask (h_px tall)."""
    w = int(h_px * 0.42)
    m = np.zeros((h_px, w), np.float32)
    cx = w // 2
    head_r = int(h_px * 0.075)
    cv2.circle(m, (cx, head_r + 4), head_r, 1.0, -1, cv2.LINE_AA)
    sh_y = int(h_px * 0.2)
    torso = np.array([[cx - w * 0.36, sh_y], [cx + w * 0.36, sh_y], [cx + w * 0.30, h_px * 0.56], [cx - w * 0.30, h_px * 0.56]], np.int32)
    cv2.fillPoly(m, [torso], 1.0, cv2.LINE_AA)
    cv2.ellipse(m, (cx, sh_y + 6), (int(w * 0.36), int(h_px * 0.04)), 0, 180, 360, 1.0, -1, cv2.LINE_AA)
    for sx in (-1, 1):
        arm = np.array([[cx + sx * w * 0.36, sh_y + 5], [cx + sx * w * 0.47, h_px * 0.5], [cx + sx * w * 0.40, h_px * 0.52], [cx + sx * w * 0.28, sh_y + 30]], np.int32)
        cv2.fillPoly(m, [arm], 1.0, cv2.LINE_AA)
        leg = np.array([[cx + sx * w * 0.02, h_px * 0.55], [cx + sx * w * 0.29, h_px * 0.55], [cx + sx * w * 0.24, h_px * 0.99], [cx + sx * w * 0.08, h_px * 0.99]], np.int32)
        cv2.fillPoly(m, [leg], 1.0, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), 1.2)


_person_cache = {}


def get_person(h_px):
    if h_px not in _person_cache:
        _person_cache[h_px] = person_mask(h_px)
    return _person_cache[h_px]


def paste_mask_color(img, mask, x0, y0, color_img, opacity=1.0):
    h, w = mask.shape
    xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + w, W), min(y0 + h, H)
    if xa >= xb or ya >= yb:
        return
    m = mask[ya - y0:yb - y0, xa - x0:xb - x0][..., None] * opacity
    c = color_img[ya - y0:yb - y0, xa - x0:xb - x0] if color_img.ndim == 3 else np.array(color_img, np.float32)
    img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - m) + c * m


def thermal_person(img, x, y, h_px, t, opacity=1.0):
    """Person seen by an infrared camera: hot core, warm edges."""
    m = get_person(h_px)
    heat = cv2.GaussianBlur(m, (0, 0), h_px * 0.035)
    heat = heat * (0.85 + 0.15 * math.sin(t * 3))
    heat8 = np.clip(heat * 255, 0, 255).astype(np.uint8)
    col = cv2.applyColorMap(heat8, cv2.COLORMAP_INFERNO)[..., ::-1].astype(np.float32)
    glow = cv2.GaussianBlur(m, (0, 0), 18)
    paste_mask_color(img, glow * 0.5, x, y, np.array([255, 90, 30], np.float32), opacity)
    paste_mask_color(img, m, x, y, col, opacity)


def shadow_person(img, x, y, h_px, opacity=1.0, skew=0.0):
    m = get_person(h_px)
    if skew:
        M = np.float32([[1, skew, -skew * h_px * 0.5], [0, 1, 0]])
        m = cv2.warpAffine(m, M, (m.shape[1] + int(abs(skew) * h_px), m.shape[0]))
    m = cv2.GaussianBlur(m, (0, 0), 6)
    paste_mask_color(img, m * 0.85, x, y, np.array([2, 3, 5], np.float32), opacity)


def brackets(img, x0, y0, x1, y1, color, alpha, label=None, t=0.0, t_in=0.0):
    ov = np.zeros((H, W), np.float32)
    L = int(min(x1 - x0, y1 - y0) * 0.22)
    for (cx, cy, dx, dy) in [(x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)]:
        cv2.line(ov, (int(cx), int(cy)), (int(cx + dx * L), int(cy)), 1.0, 4, cv2.LINE_AA)
        cv2.line(ov, (int(cx), int(cy)), (int(cx), int(cy + dy * L)), 1.0, 4, cv2.LINE_AA)
    g = cv2.GaussianBlur(ov, (0, 0), 5)
    a = np.clip(ov + g, 0, 1)[..., None] * alpha
    img[:] = img + np.array(color, np.float32) * a * 0.9
    if label:
        draw_text(img, label, MONO, 36, color, int(x0), int(y1) + 16, t_in, t, scale_from=1.0, rise=8)


def door_frame(img, t, color, alpha=1.0):
    """Glass double door of a storefront, drawn in light lines."""
    ov = np.zeros((H, W), np.float32)
    x0, x1, y0, y1 = 240, 840, 640, 1480
    cv2.rectangle(ov, (x0, y0), (x1, y1), 1.0, 5, cv2.LINE_AA)
    cv2.line(ov, (540, y0), (540, y1), 1.0, 4, cv2.LINE_AA)
    for hx in (515, 565):
        cv2.line(ov, (hx, 1000), (hx, 1120), 1.0, 6, cv2.LINE_AA)
    cv2.rectangle(ov, (x0 - 40, y0 - 70), (x1 + 40, y0 - 20), 0.6, 3, cv2.LINE_AA)
    g = cv2.GaussianBlur(ov, (0, 0), 8)
    a = np.clip(ov * 0.9 + g * 0.8, 0, 1)[..., None] * alpha
    img[:] = img + np.array(color, np.float32) * a * 0.75
    # glass tint
    glass = np.zeros((H, W), np.float32)
    glass[y0:y1, x0:x1] = 0.06
    img[:] = img + np.array([120, 160, 200], np.float32) * glass[..., None] * alpha


def headlight_sweep(img, t, t0, dur=1.4):
    p = prog(t, t0, dur)
    if p <= 0 or p >= 1:
        return
    bx = -500 + p * (W + 1000)
    d = (xx - bx) + (yy - 1000) * 0.25
    band = np.exp(-(d / 170.0) ** 2) * np.clip(1 - np.abs(yy - 1050) / 700, 0, 1)
    img[:] = img + np.array([255, 240, 210], np.float32) * band[..., None] * 0.55


def rain(img, t, strength=1.0, color=(170, 200, 230)):
    ov = np.zeros((H, W), np.float32)
    rng = np.random.default_rng(5)
    for i in range(140):
        x = rng.uniform(-200, W + 200)
        y0 = rng.uniform(0, H)
        sp = rng.uniform(1600, 2400)
        y = (y0 + sp * t) % (H + 200) - 100
        xx_ = x + (y - y0) * 0.0
        cv2.line(ov, (int(xx_), int(y)), (int(xx_ - 14), int(y + 60)), rng.uniform(0.3, 0.8), 2, cv2.LINE_AA)
    img[:] = img + np.array(color, np.float32) * ov[..., None] * 0.35 * strength


def gate(img, t, open_p, color):
    """Sliding site gate: vertical bars, slides right by open_p (0..1)."""
    ov = np.zeros((H, W), np.float32)
    off = int(open_p * 760)
    x0, x1, y0, y1 = 120 + off, 960 + off, 900, 1420
    cv2.rectangle(ov, (x0, y0), (x1, y1), 1.0, 6, cv2.LINE_AA)
    for x in range(x0 + 60, x1, 60):
        cv2.line(ov, (x, y0), (x, y1), 0.85, 4, cv2.LINE_AA)
    cv2.line(ov, (x0, (y0 + y1) // 2), (x1, (y0 + y1) // 2), 0.85, 4, cv2.LINE_AA)
    cv2.line(ov, (60, y1 + 4), (W - 60, y1 + 4), 0.5, 3, cv2.LINE_AA)  # rail
    cv2.rectangle(ov, (60, y0 - 60), (110, y1 + 4), 1.0, -1)  # post
    g = cv2.GaussianBlur(ov, (0, 0), 6)
    a = np.clip(ov * 0.9 + g * 0.6, 0, 1)[..., None]
    img[:] = img * (1 - a * 0.5) + np.array(color, np.float32) * a * 0.8


def truck(img, x, y, scale, color):
    ov = np.zeros((H, W), np.float32)
    s = scale
    cv2.rectangle(ov, (int(x), int(y - 260 * s)), (int(x + 430 * s), int(y)), 1.0, -1)  # trailer
    cab = np.array([[x + 440 * s, y], [x + 440 * s, y - 210 * s], [x + 560 * s, y - 210 * s], [x + 620 * s, y - 120 * s], [x + 620 * s, y]], np.int32)
    cv2.fillPoly(ov, [cab], 1.0, cv2.LINE_AA)
    body = cv2.GaussianBlur(ov, (0, 0), 1.5)
    img[:] = img * (1 - body[..., None] * 0.92) + np.array([34, 40, 52], np.float32) * body[..., None] * 0.92
    edge = np.clip(cv2.GaussianBlur(body, (0, 0), 2) - cv2.GaussianBlur(body, (0, 0), 6), 0, 1) * 3
    img[:] = img + np.array(color, np.float32) * np.clip(edge, 0, 1)[..., None] * 1.0
    wl = np.zeros((H, W), np.float32)
    for wx in (x + 90 * s, x + 340 * s, x + 540 * s):
        cv2.circle(wl, (int(wx), int(y + 6)), int(42 * s), 1.0, -1, cv2.LINE_AA)
    img[:] = img * (1 - wl[..., None]) + np.array([20, 20, 24], np.float32) * wl[..., None]
    hl = np.zeros((H, W), np.float32)
    cv2.circle(hl, (int(x + 612 * s), int(y - 50 * s)), int(12 * s), 1.0, -1, cv2.LINE_AA)
    hl = hl + cv2.GaussianBlur(hl, (0, 0), 30) * 3
    img[:] = img + np.array([255, 240, 200], np.float32) * np.clip(hl, 0, 1)[..., None] * 0.8
    return (int(x - 20), int(y - 280 * s), int(x + 640 * s), int(y + 50 * s))


def blueprint(img, t, alpha=1.0):
    ov = np.zeros((H, W), np.float32)
    for x in range(0, W, 60):
        cv2.line(ov, (x, 0), (x, H), 0.35 if x % 240 else 0.7, 1)
    for y in range(0, H, 60):
        cv2.line(ov, (0, y), (W, y), 0.35 if y % 240 else 0.7, 1)
    img[:] = img + np.array([40, 140, 220], np.float32) * ov[..., None] * 0.18 * alpha


def draw_path(img, pts, p, color, width=5, alpha=1.0):
    """Progressively draw a polyline (p from 0 to 1)."""
    if p <= 0:
        return
    pts = np.array(pts, np.float32)
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    total = seg.sum() * clamp(p)
    ov = np.zeros((H, W), np.float32)
    acc = 0.0
    for i, L in enumerate(seg):
        if acc >= total:
            break
        a, b = pts[i], pts[i + 1]
        f = min(1.0, (total - acc) / L)
        e = a + (b - a) * f
        cv2.line(ov, tuple(map(int, a)), tuple(map(int, e)), 1.0, width, cv2.LINE_AA)
        acc += L
    g = cv2.GaussianBlur(ov, (0, 0), 6)
    img[:] = img + np.array(color, np.float32) * np.clip(ov + g * 0.8, 0, 1)[..., None] * alpha


def rect_pts(x0, y0, x1, y1):
    return [(x0, y1), (x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def sensor_panel(img, t, kind, x, y, w, h, color, t_in, label, sub):
    """A small 'sensor view' card: radar / infrared / camera."""
    q = ease_out(prog(t, t_in, 0.4))
    if q <= 0:
        return
    # card background
    card = np.zeros((H, W), np.float32)
    cv2.rectangle(card, (x, y), (x + w, y + h), 1.0, -1)
    img[:] = img * (1 - card[..., None] * 0.55 * q) + np.array([6, 10, 16], np.float32) * card[..., None] * 0.55 * q
    edge = np.zeros((H, W), np.float32)
    cv2.rectangle(edge, (x, y), (x + w, y + h), 1.0, 2, cv2.LINE_AA)
    img[:] = img + np.array(color, np.float32) * edge[..., None] * 0.8 * q
    cx, cy = x + 120, y + h // 2
    if kind == "radar":
        ov = np.zeros((H, W), np.float32)
        for k in range(3):
            rr = ((t * 90 + k * 30) % 90) + 10
            cv2.circle(ov, (cx, cy), int(rr), clamp(1 - rr / 100), 3, cv2.LINE_AA)
        cv2.circle(ov, (cx, cy), 8, 1.0, -1, cv2.LINE_AA)
        img[:] = img + np.array(CYAN, np.float32) * ov[..., None] * q
    elif kind == "ir":
        m = get_person(150)
        ys0, xs0 = cy - 75, cx - m.shape[1] // 2
        heat = cv2.GaussianBlur(m, (0, 0), 5)
        col = cv2.applyColorMap(np.clip(heat * 255, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO)[..., ::-1].astype(np.float32)
        paste_mask_color(img, m, xs0, ys0, col, q)
    elif kind == "camera":
        ov = np.zeros((H, W), np.float32)
        cv2.circle(ov, (cx, cy), 52, 1.0, 5, cv2.LINE_AA)
        cv2.circle(ov, (cx, cy), 30, 0.8, 3, cv2.LINE_AA)
        cv2.circle(ov, (cx - 10, cy - 10), 8, 1.0, -1, cv2.LINE_AA)
        if int(t * 2) % 2 == 0:
            cv2.circle(ov, (cx + 70, cy - 48), 7, 1.0, -1, cv2.LINE_AA)
        img[:] = img + np.array(WHITE, np.float32) * ov[..., None] * 0.8 * q
    draw_text(img, label, ANTON, 64, WHITE, x + 230, y + 22, t_in + 0.05, t, scale_from=1.0, rise=10)
    draw_text(img, sub, INTER_BOLD, 34, color, x + 232, y + 106, t_in + 0.15, t, scale_from=1.0, rise=10)


def pcb_shot(img, t, t0, color, callouts, yaw0=-28, scale=0.5, cy=1050):
    lt = t - t0
    p = ease_out(prog(lt, 0, 0.9))
    yaw = yaw0 + (-yaw0 - 8) * p + 3 * math.sin(lt * 1.2)
    pitch = 34 - 10 * p
    layer, M = warp_layer(PCB, yaw, pitch, W / 2, cy - 18 * math.sin(lt * 1.5), scale + 0.08 * p)
    alpha = layer[..., 3].astype(np.float32) / 255.0
    sh = cv2.GaussianBlur(alpha, (0, 0), 30)[..., None]
    img[:] = img * (1 - sh * 0.6)
    g = cv2.GaussianBlur(alpha, (0, 0), 36)[..., None]
    img[:] = img + np.array(color, np.float32) * g * 0.25
    composite_rgba(img, layer, ease_out(prog(lt, 0, 0.3)))
    sw = prog(lt, 0.5, 1.0)
    if 0 < sw < 1:
        bx = -400 + sw * (W + 800)
        d = (xx + (yy - H / 2) * 0.45) - bx
        img[:] = img + 255 * np.exp(-(d / 60.0) ** 2)[..., None] * alpha[..., None] * 0.35
    ov = np.zeros((H, W), np.float32)
    for (ax, ay), label, at, side, ly in callouts:
        q = ease_out(prog(t, at, 0.4))
        if q <= 0:
            continue
        px, py = map_point(M, ax, ay)
        f = font(MONO, 32)
        tw = f.getlength(label)
        if side == "left":
            ux0, ux1 = 60, 60 + tw + 10
            elbow = (ux1, ly)
        else:
            ux0, ux1 = W - 60 - tw - 10, W - 60
            elbow = (ux0, ly)
        ex = px + (elbow[0] - px) * min(1, q * 1.6)
        ey = py + (elbow[1] - py) * min(1, q * 1.6)
        cv2.circle(ov, (int(px), int(py)), 10, 1.0, -1, cv2.LINE_AA)
        cv2.circle(ov, (int(px), int(py)), int(20 + 6 * math.sin(t * 6)), 0.6, 2, cv2.LINE_AA)
        cv2.line(ov, (int(px), int(py)), (int(ex), int(ey)), 1.0, 2, cv2.LINE_AA)
        if q > 0.6:
            uq = (q - 0.6) / 0.4
            a_, b_ = (ux1, ux1 - (ux1 - ux0) * uq) if side == "left" else (ux0, ux0 + (ux1 - ux0) * uq)
            cv2.line(ov, (int(a_), ly), (int(b_), ly), 1.0, 2, cv2.LINE_AA)
        draw_text(img, label, MONO, 32, WHITE, ux0 - 20, ly - 56, at + 0.25, t, scale_from=1.0, rise=10)
    g = cv2.GaussianBlur(ov, (0, 0), 6)
    img[:] = img + np.array(color, np.float32) * np.clip(ov + g, 0, 1)[..., None] * 0.9
    return M


def cta(img, t, t0, word, sub, color):
    q = ease_out(prog(t, t0 + 0.1, 0.35))
    if q > 0:
        pulse = 1 + 0.035 * math.sin((t - t0) * 7)
        bw, bh = int(820 * pulse), int(160 * pulse)
        pill(img, int(W / 2 - bw / 2), 1180, bw, bh, color, q, fill_alpha=0.2)
    draw_text(img, f"COMMENT “{word}”", ANTON, 104, WHITE, W / 2, 1186, t0 + 0.1, t, align="center", scale_from=1.3, glow=color)
    draw_text(img, sub, INTER_BOLD, 48, WHITE, W / 2, 1375, t0 + 0.4, t, align="center", scale_from=1.0, rise=15)
    draw_text(img, "22-AUTOMATIONS  ·  22AUTOMATIONS.COM", MONO, 30, MUTED, W / 2, 1460, t0 + 0.7, t, align="center", scale_from=1.0, rise=10, tracking=2)


def end_fade(img, t, dur):
    a = prog(t, dur - 0.4, 0.4)
    if a > 0:
        img *= (1 - a * 0.85)


# ---------------- REEL 1: jewellery ----------------
def reel_jewellery(img, t, T, dur):
    R.CYAN = GOLD
    s = lambda k: T[k][0]
    e = lambda k: T[k][1]
    if t < s("l5"):
        add_mist(img, t, 0.5, tint=(120, 110, 90))
        door_frame(img, t, GOLD, ease_out(prog(t, 0.1, 0.5)))
        headlight_sweep(img, t, s("l2") + 0.1, 1.5)
        headlight_sweep(img, t, s("l3") + 0.6, 1.2)
        if t > s("l2"):
            shadow_person(img, int(300 + (t - s("l2")) * 60), 760, 680, opacity=ease_out(prog(t, s("l2"), 0.5)), skew=-0.25)
        draw_text(img, "2:14 AM", ANTON, 230, GOLD, W / 2, 260, s("l1"), t, align="center", glow=GOLD, t_out=s("l2") - 0.05)
        draw_text(img, "SOMETHING", ANTON, 150, WHITE, W / 2, 240, s("l2"), t, align="center", t_out=s("l3") - 0.1)
        draw_text(img, "MOVES.", ANTON, 150, GOLD, W / 2, 400, s("l2") + 0.2, t, align="center", glow=GOLD, t_out=s("l3") - 0.1)
        draw_text(img, "BURGLAR?", ANTON, 170, RED, W / 2, 240, s("l3"), t, align="center", glitch=True, t_out=s("l4") - 0.1)
        draw_text(img, "OR HEADLIGHTS?", ANTON, 120, WHITE, W / 2, 430, s("l3") + 0.7, t, align="center", t_out=s("l4") - 0.1)
        draw_text(img, "MOST SENSORS", ANTON, 140, WHITE, W / 2, 260, s("l4"), t, align="center", t_out=s("l5"))
        draw_text(img, "CAN'T TELL.", ANTON, 170, RED, W / 2, 420, s("l4") + 0.3, t, align="center", glitch=True, glow=RED, t_out=s("l5"))
        flash(img, t, s("l3"), 0.12)
    elif t < s("l6"):
        lt = t - s("l5")
        add_grid(img, t, 0.8, speed=1.2)
        add_mist(img, t, 0.4, tint=(120, 110, 90))
        p = ease_out(prog(lt, 0, 1.2))
        product(img, ENCLOSED, lt, -50 + 40 * p, 36 - 8 * p, W / 2, 1050, 0.5 + 0.25 * p, sweep=prog(lt, 0.6, 0.8), opacity=ease_out(prog(lt, 0, 0.3)))
        draw_text(img, "INDUSEYE RS3", ANTON, 150, WHITE, W / 2, 300, s("l5"), t, align="center")
        draw_text(img, "CAN.", ANTON, 200, GOLD, W / 2, 470, s("l5") + 0.5, t, align="center", glow=GOLD)
        flash(img, t, s("l5"), 0.18)
    elif t < s("l7"):
        d6 = e("l6") - s("l6")
        add_grid(img, t, 0.6)
        draw_text(img, "THREE SENSES.", ANTON, 120, WHITE, W / 2, 200, s("l6"), t, align="center")
        draw_text(img, "ONE DECISION.", ANTON, 120, GOLD, W / 2, 330, s("l6") + 0.2, t, align="center")
        sensor_panel(img, t, "radar", 80, 560, 920, 230, GOLD, s("l6") + 0.0 * d6, "RADAR", "Senses motion")
        sensor_panel(img, t, "ir", 80, 830, 920, 230, GOLD, s("l6") + 0.33 * d6, "INFRARED", "Reads body heat")
        sensor_panel(img, t, "camera", 80, 1100, 920, 230, GOLD, s("l6") + 0.68 * d6, "HD CAMERA", "Confirms who's there")
        flash(img, t, s("l6"), 0.12)
    elif t < s("l8"):
        add_grid(img, t, 0.7)
        pcb_shot(img, t, s("l7"), GOLD, [
            (PCB_RELAY, "10A RELAY → MAG-LOCK", s("l7") + 0.4, "right", 700),
            (PCB_ESP32, "ESP32-S3 · WI-FI + BLUETOOTH", s("l7") + 1.0, "left", 1560),
        ], cy=1120, scale=0.40)
        draw_text(img, "1,000 LB", ANTON, 190, GOLD, W / 2, 230, s("l7"), t, align="center", glow=GOLD)
        draw_text(img, "MAG-LOCK. HELD.", ANTON, 110, WHITE, W / 2, 440, s("l7") + 0.4, t, align="center")
        flash(img, t, s("l7"), 0.12)
    else:
        lt = t - s("l8")
        add_grid(img, t, 0.9)
        product(img, ENCLOSED, lt, -18 + 10 * math.sin(lt), 30, W / 2, 820, 0.48, opacity=ease_out(prog(lt, 0, 0.3)))
        draw_text(img, "AFTER HOURS,", ANTON, 110, WHITE, W / 2, 210, s("l8"), t, align="center")
        draw_text(img, "LOCKED DOWN.", ANTON, 110, GOLD, W / 2, 330, s("l8") + 0.2, t, align="center")
        cta(img, t, s("l8"), "SECURE", "for a 30-day on-site pilot", GOLD)
        flash(img, t, s("l8"), 0.12)
    end_fade(img, t, dur)


# ---------------- REEL 2: construction ----------------
def reel_construction(img, t, T, dur):
    R.CYAN = ORANGE
    s = lambda k: T[k][0]
    e = lambda k: T[k][1]
    if t < s("l4"):
        add_mist(img, t, 2.0, tint=(170, 130, 90))
        open_p = ease_in_out(prog(t, 0.2, 1.2))
        gate(img, t, open_p, ORANGE)
        draw_text(img, "GATE OPENED.", ANTON, 160, WHITE, W / 2, 260, s("l1"), t, align="center", t_out=s("l3"))
        draw_text(img, "FOR DUST.", ANTON, 210, ORANGE, W / 2, 470, s("l2"), t, align="center", glitch=True, glow=ORANGE, t_out=s("l3"))
        d3 = e("l3") - s("l3")
        if t >= s("l3"):
            rain(img, t, ease_out(prog(t, s("l3"), 0.3)))
        for i, w_ in enumerate(["RAIN.", "DUST.", "FROST."]):
            draw_text(img, w_, ANTON, 190, WHITE, 90, 200 + i * 210, s("l3") + i * 0.42, t, scale_from=1.5, dur_in=0.22, t_out=s("l3") + d3 * 0.55)
        draw_text(img, "GROUND LOOPS", ANTON, 130, WHITE, W / 2, 260, s("l3") + d3 * 0.58, t, align="center", t_out=s("l4"))
        draw_text(img, "FAIL EVERY THAW.", ANTON, 120, ORANGE, W / 2, 410, s("l3") + d3 * 0.66, t, align="center", glow=ORANGE, t_out=s("l4"))
        cp = prog(t, s("l3") + d3 * 0.6, 0.8)
        if cp > 0:
            pts = [(80, 1600), (260, 1570), (330, 1620), (520, 1585), (610, 1640), (800, 1600), (1000, 1630)]
            draw_path(img, pts, cp, ORANGE, 4)
        flash(img, t, s("l2"), 0.12)
    elif t < s("l5"):
        lt = t - s("l4")
        add_grid(img, t, 1.0, speed=1.4)
        rain(img, t, 1.0)
        p = ease_out(prog(lt, 0, 1.2))
        M = product(img, ENCLOSED, lt, -50 + 40 * p, 36 - 8 * p, W / 2, 1060, 0.5 + 0.25 * p, sweep=prog(lt, 0.6, 0.8), opacity=ease_out(prog(lt, 0, 0.3)))
        radar_rings(img, t, map_point(M, *LENS_ENCLOSED), s("l4") + 0.6, every=0.7, count=4)
        draw_text(img, "SEES THROUGH", ANTON, 140, WHITE, W / 2, 260, s("l4"), t, align="center")
        draw_text(img, "THE WEATHER.", ANTON, 150, ORANGE, W / 2, 410, s("l4") + 0.3, t, align="center", glow=ORANGE)
        flash(img, t, s("l4"), 0.18)
    elif t < s("l6"):
        lt = t - s("l5")
        d5 = e("l5") - s("l5")
        add_grid(img, t, 0.8)
        rain(img, t, 0.6)
        open_p = ease_in_out(prog(t, s("l5") + d5 * 0.8, 1.0))
        tx = -700 + ease_out(prog(lt, 0, 1.4)) * 760 + open_p * 300
        box = truck(img, tx, 1330, 1.0, ORANGE)
        gate(img, t, open_p, ORANGE)
        if lt > 1.0:
            brackets(img, box[0], box[1], box[2], box[3], WHITE, ease_out(prog(lt, 1.0, 0.3)), "TRUCK CONFIRMED", t, s("l5") + 1.2)
        for i, (lab, at) in enumerate([("RADAR", 0.0), ("INFRARED", 0.3), ("HD CAMERA", 0.55)]):
            draw_text(img, lab, ANTON, 120, ORANGE if i == 1 else WHITE, W / 2, 220 + i * 150, s("l5") + at * d5, t, align="center", glow=ORANGE if i == 1 else None)
        flash(img, t, s("l5"), 0.12)
    elif t < s("l7"):
        add_grid(img, t, 1.0)
        add_mist(img, t, 0.4, tint=(200, 220, 240))
        draw_text(img, "0", ANTON, 520, ORANGE, W / 2, 260, s("l6"), t, align="center", glow=ORANGE, scale_from=1.6)
        draw_text(img, "MISFIRES", ANTON, 150, WHITE, W / 2, 900, s("l6") + 0.3, t, align="center")
        draw_text(img, "DOWN TO -35°C", ANTON, 120, ORANGE, W / 2, 1080, s("l6") + 0.9, t, align="center")
        draw_text(img, "Fleet depot perimeter gate rollout", INTER_BOLD, 44, MUTED, W / 2, 1250, s("l6") + 1.3, t, align="center", scale_from=1.0, rise=15)
        flash(img, t, s("l6"), 0.18)
    else:
        lt = t - s("l7")
        add_grid(img, t, 0.9)
        product(img, ENCLOSED, lt, -18 + 10 * math.sin(lt), 30, W / 2, 820, 0.48, opacity=ease_out(prog(lt, 0, 0.3)))
        draw_text(img, "OPENS FOR TRUCKS.", ANTON, 110, WHITE, W / 2, 210, s("l7"), t, align="center")
        draw_text(img, "NOT FOR DUST.", ANTON, 110, ORANGE, W / 2, 330, s("l7") + 0.2, t, align="center")
        cta(img, t, s("l7"), "GATE", "for a 30-day on-site pilot", ORANGE)
        flash(img, t, s("l7"), 0.12)
    end_fade(img, t, dur)


# ---------------- REEL 3: installers ----------------
DOOR = rect_pts(150, 720, 450, 1380)
WINDOW = rect_pts(560, 720, 930, 1000) + [(745, 1000), (745, 720)]
PATIO = rect_pts(560, 1080, 930, 1380) + [(745, 1380), (745, 1080)]


def reel_installers(img, t, T, dur):
    R.CYAN = CYAN
    s = lambda k: T[k][0]
    e = lambda k: T[k][1]
    blueprint(img, t, 1.0)
    if t < s("l3"):
        draw_path(img, DOOR, prog(t, 0.2, 1.0), CYAN, 6)
        draw_path(img, WINDOW, prog(t, 0.7, 1.0), CYAN, 5)
        draw_path(img, PATIO, prog(t, 1.1, 1.0), CYAN, 5)
        draw_text(img, "DOOR", MONO, 30, MUTED, 160, 1400, 0.6, t, scale_from=1.0, rise=8)
        draw_text(img, "WINDOW", MONO, 30, MUTED, 570, 1015, 1.0, t, scale_from=1.0, rise=8)
        draw_text(img, "PATIO DOOR", MONO, 30, MUTED, 570, 1395, 1.4, t, scale_from=1.0, rise=8)
        draw_text(img, "YOU INSTALL", ANTON, 150, WHITE, W / 2, 230, s("l1"), t, align="center", t_out=s("l2") - 0.1)
        draw_text(img, "THE DOOR.", ANTON, 150, WHITE, W / 2, 400, s("l1") + 0.3, t, align="center", t_out=s("l2") - 0.1)
        draw_text(img, "WHY NOT THE", ANTON, 130, WHITE, W / 2, 230, s("l2"), t, align="center")
        draw_text(img, "BRAINS?", ANTON, 190, CYAN, W / 2, 380, s("l2") + 0.25, t, align="center", glow=CYAN)
        if t > s("l2"):
            q = ease_out(prog(t, s("l2"), 0.4))
            ov = np.zeros((H, W), np.float32)
            cv2.circle(ov, (420, 1050), 26, 1.0, -1, cv2.LINE_AA)
            g = cv2.GaussianBlur(ov, (0, 0), 30) * 3
            img[:] = img + np.array(CYAN, np.float32) * np.clip(ov + g, 0, 1)[..., None] * q
    elif s("l3") <= t < s("l4"):
        lt = t - s("l3")
        d3 = e("l3") - s("l3")
        p = ease_out(prog(lt, 0, 1.0))
        product(img, ENCLOSED, lt, -45 + 35 * p, 34 - 8 * p, W / 2, 560, 0.38 + 0.12 * p, sweep=prog(lt, 0.5, 0.8), reflect=False, opacity=ease_out(prog(lt, 0, 0.3)))
        sensor_panel(img, t, "radar", 80, 860, 920, 200, CYAN, s("l3") + 0.25 * d3, "RADAR", "Motion through steam & dust")
        sensor_panel(img, t, "ir", 80, 1085, 920, 200, CYAN, s("l3") + 0.45 * d3, "INFRARED", "Body heat, not shadows")
        sensor_panel(img, t, "camera", 80, 1310, 920, 200, CYAN, s("l3") + 0.62 * d3, "HD CAMERA", "Visual confirmation")
        draw_text(img, "ENTRY DOORS & GATES", MONO, 34, MUTED, W / 2, 200, s("l3"), t, align="center", scale_from=1.0, tracking=4, rise=10)
        flash(img, t, s("l3"), 0.15)
    elif s("l4") <= t < s("l5"):
        pcb_shot(img, t, s("l4"), CYAN, [
            (PCB_RELAY, "10A RELAY → 1,000 LB MAG-LOCK", s("l4") + 0.6, "right", 640),
            (PCB_ESP32, "ESP32-S3 CONTROLLER", s("l4") + 1.4, "left", 1560),
        ], cy=1100, scale=0.40)
        draw_text(img, "WIRES INTO", ANTON, 120, WHITE, W / 2, 220, s("l4"), t, align="center")
        draw_text(img, "RELAYS & PLCs.", ANTON, 120, CYAN, W / 2, 360, s("l4") + 0.4, t, align="center", glow=CYAN)
        flash(img, t, s("l4"), 0.12)
    elif s("l5") <= t < s("l6"):
        lt = t - s("l5")
        p = ease_out(prog(lt, 0, 0.9))
        product(img, EXPLODED, lt, 12 - 8 * p + 3 * math.sin(lt), 22 - 6 * p, W / 2, 1040, 0.7 + 0.06 * p, sweep=prog(lt, 0.4, 0.9), reflect=False, opacity=ease_out(prog(lt, 0, 0.3)))
        draw_text(img, "BUILT IN THE GTA.", ANTON, 130, WHITE, W / 2, 230, s("l5"), t, align="center")
        draw_text(img, "Local parts · Engineering support", INTER_BOLD, 50, CYAN, W / 2, 400, s("l5") + 0.5, t, align="center", scale_from=1.0, rise=15)
        flash(img, t, s("l5"), 0.12)
    elif t >= s("l6"):
        lt = t - s("l6")
        product(img, ENCLOSED, lt, -18 + 10 * math.sin(lt), 30, W / 2, 820, 0.46, reflect=False, opacity=ease_out(prog(lt, 0, 0.3)))
        draw_text(img, "ADD IT TO", ANTON, 110, WHITE, W / 2, 210, s("l6"), t, align="center")
        draw_text(img, "EVERY INSTALL.", ANTON, 110, CYAN, W / 2, 330, s("l6") + 0.2, t, align="center")
        cta(img, t, s("l6"), "PARTNER", "and we'll DM you the details", CYAN)
        flash(img, t, s("l6"), 0.12)
    end_fade(img, t, dur)


REELS = {"jewellery": reel_jewellery, "construction": reel_construction, "installers": reel_installers}


def frame(name, t, T, dur):
    img = R.BG.copy()
    REELS[name](img, t, T, dur)
    noise = np.random.default_rng(int(t * 1000)).normal(0, 2.5, (H, W, 1)).astype(np.float32)
    img += noise
    return np.clip(img, 0, 255).astype(np.uint8)


def render_part(name, i, n):
    T, dur = load_timing(name)
    total = int(math.ceil(dur * FPS))
    a, b = total * i // n, total * (i + 1) // n
    tmp = f"/home/claude/reel/out/{name}_p{i}.tmp.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", tmp]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        pr.stdin.write(frame(name, f / FPS, T, dur).tobytes())
    pr.stdin.close()
    if pr.wait() == 0:
        os.replace(tmp, f"/home/claude/reel/out/{name}_p{i}.mp4")
        print(name, "part", i, "done", b - a)


if __name__ == "__main__":
    name, mode = sys.argv[1], sys.argv[2]
    T, dur = load_timing(name)
    if mode == "stills":
        for s_ in sys.argv[3:]:
            Image.fromarray(frame(name, float(s_), T, dur)).save(f"/home/claude/reel/out/{name}_{s_}.jpg", quality=88)
        print("ok")
    elif mode == "part":
        render_part(name, int(sys.argv[3]), int(sys.argv[4]))
