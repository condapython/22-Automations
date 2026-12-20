"""Render an Instagram reel (1080x1920, 30 fps) from a JSON spec, with Kokoro voiceover and music,
then add it to public/reels/queue.json.

    python3 tools/reels/make_reel.py tools/reels/specs/<id>.json [--stills]

Spec: {"id", "product": "rs3"|"pos", "accent": "cyan|gold|orange|green", "voice", "speed",
       "publish_at": ISO time, "caption", "sources": [urls], "topic",
       "scenes": [{"type", "vo", ...}]}   (scene types: see SCENES below)
"""
import json, math, os, subprocess, sys, wave
from multiprocessing import Pool
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
CACHE = os.path.join(HERE, ".cache")
sys.path.insert(0, HERE)
import render as R
import reelkit as K
import pos as P
import adkit as A
from render import (W, H, FPS, ANTON, INTER_BOLD, MONO, WHITE, MUTED, RED, font, ease_out, ease_in_out, prog,
                    add_mist, add_grid, map_point, draw_text, flash, ENCLOSED, LENS_ENCLOSED)

ACCENTS = {"cyan": (0, 240, 255), "gold": (255, 200, 90), "orange": (255, 150, 40), "green": (40, 230, 140)}
SPEC = None
AC = ACCENTS["cyan"]
SC = []  # [(t0, t1, scene)]
TIMES = []  # [(vo_start, vo_end)] per scene


# ---------------- voiceover ----------------
def voiceover(spec, out_wav):
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(CACHE, "kokoro-q8.onnx"), os.path.join(CACHE, "voices.npz"))
    sr, t, chunks, times = 24000, 0.35, [np.zeros(int(24000 * 0.35), np.float32)], []
    for sc in spec["scenes"]:
        a, sr = k.create(sc["vo"], voice=spec.get("voice", "am_michael"), speed=spec.get("speed", 1.1), lang="en-us")
        nz = np.nonzero(np.abs(a) > 0.01)[0]
        a = a[max(nz[0] - 600, 0): nz[-1] + 1200] if len(nz) else a
        times.append((t, t + len(a) / sr))
        chunks.append(a.astype(np.float32)); t += len(a) / sr
        gap = sc.get("gap", 0.3)
        chunks.append(np.zeros(int(sr * gap), np.float32)); t += gap
    chunks.append(np.zeros(int(sr * 0.4), np.float32)); t += 0.4
    sf.write(out_wav, np.concatenate(chunks), sr)
    return times, t


# ---------------- helpers ----------------
def headline(img, t, t0, lines, accent_line=1, top=200, glitch=False, t_out=None):
    for i, ln in enumerate(lines[:3]):
        size = int(min(170, 990 / max(1, 0.47 * len(ln))))
        acc = i == accent_line
        col = (RED if glitch else AC) if acc else WHITE
        draw_text(img, ln, ANTON, size, col, W / 2, top + sum(int(min(170, 990 / max(1, 0.47 * len(l)))) + 12 for l in lines[:i]),
                  t0 + 0.25 * i, t, align="center", glow=col if acc else None, glitch=glitch and acc, t_out=t_out)


def background(img, t, t0, kind):
    lt = t - t0
    if kind == "door":
        add_mist(img, t, 0.5, tint=(120, 110, 90)); K.door_frame(img, t, AC, ease_out(prog(lt, 0.1, 0.5)))
        K.headlight_sweep(img, t, t0 + 0.4, 1.5); K.shadow_person(img, int(300 + lt * 60), 760, 680, opacity=ease_out(prog(lt, 0.3, 0.5)), skew=-0.25)
    elif kind == "gate":
        add_mist(img, t, 2.0, tint=(170, 130, 90)); K.gate(img, t, ease_in_out(prog(lt, 0.2, 1.2)), AC)
    elif kind == "rain":
        add_grid(img, t, 0.8); K.rain(img, t, 1.0)
    elif kind == "blueprint":
        K.blueprint(img, t)
        K.draw_path(img, K.DOOR, prog(lt, 0.2, 1.0), AC, 6); K.draw_path(img, K.WINDOW, prog(lt, 0.6, 1.0), AC, 5); K.draw_path(img, K.PATIO, prog(lt, 1.0, 1.0), AC, 5)
    elif kind == "counter":
        add_grid(img, t, 0.7); add_mist(img, t, 0.4)
        M = P.terminal(img, P.TERM_IDLE, t, -12 + 4 * math.sin(t), 18, W / 2, 1230, 0.62)
        for i, tp in enumerate([t0 + 0.3, t0 + 1.5, t0 + 2.7]):
            P.card_tap(img, t, tp, W / 2, 1050, 0.62); P.nfc_waves(img, t, tp + 0.45, map_point(M, (P.SX0 + P.SX1) / 2, 560), AC)
    else:
        add_grid(img, t, 0.8); add_mist(img, t, 0.4)


# ---------------- scenes ----------------
def sc_hook(img, t, t0, t1, s):
    background(img, t, t0, s.get("bg", "grid"))
    headline(img, t, t0, s.get("lines", []), s.get("accent_line", 1), glitch=s.get("alert", False))


def sc_text(img, t, t0, t1, s):
    add_grid(img, t, 0.8); add_mist(img, t, 0.4)
    headline(img, t, t0, s.get("lines", []), s.get("accent_line", 1), top=s.get("top", 520), glitch=s.get("alert", False))


# product angle: (yaw start, yaw end, pitch start, pitch end, scale start, scale end)
ANGLES = {"left": (-50, -10, 36, 28, 0.50, 0.75), "right": (50, 10, 36, 28, 0.50, 0.75),
          "front": (-14, 0, 24, 18, 0.55, 0.72), "high": (-30, -12, 52, 42, 0.50, 0.72),
          "low": (-30, -12, 14, 8, 0.50, 0.72), "orbit": (-60, 40, 32, 28, 0.62, 0.70),
          "closeup": (-24, -8, 30, 24, 0.80, 0.92)}


def sc_product(img, t, t0, t1, s):
    lt = t - t0
    add_grid(img, t, 0.9, speed=1.2)
    if s.get("rain"): K.rain(img, t, 1.0)
    y0, y1, p0, p1, s0, s1 = ANGLES.get(s.get("angle", "left"), ANGLES["left"])
    p = ease_out(prog(lt, 0, 1.2)) if s.get("angle") != "orbit" else ease_in_out(prog(lt, 0, max(1.2, t1 - t0)))
    M = R.product(img, ENCLOSED, lt, y0 + (y1 - y0) * p, p0 + (p1 - p0) * p, W / 2, 1060, s0 + (s1 - s0) * p, sweep=prog(lt, 0.6, 0.8), opacity=ease_out(prog(lt, 0, 0.3)))
    if s.get("radar", True): R.radar_rings(img, t, map_point(M, *LENS_ENCLOSED), t0 + 0.6, every=0.8, count=4)
    headline(img, t, t0, s.get("lines", ["INDUSEYE RS3"]), s.get("accent_line", 1))
    flash(img, t, t0, 0.18)


def sc_sensors(img, t, t0, t1, s):
    d = t1 - t0
    add_grid(img, t, 0.6)
    ls = s.get("lines", ["THREE SENSES.", "ONE DECISION."])
    draw_text(img, ls[0], ANTON, 120, WHITE, W / 2, 200, t0, t, align="center")
    if len(ls) > 1: draw_text(img, ls[1], ANTON, 120, AC, W / 2, 330, t0 + 0.2, t, align="center", glow=AC)
    labels = s.get("labels", {})
    K.sensor_panel(img, t, "radar", 80, 560, 920, 230, AC, t0, "RADAR", labels.get("radar", "Senses motion"))
    K.sensor_panel(img, t, "ir", 80, 830, 920, 230, AC, t0 + 0.33 * d, "INFRARED", labels.get("ir", "Reads body heat"))
    K.sensor_panel(img, t, "camera", 80, 1100, 920, 230, AC, t0 + 0.66 * d, "HD CAMERA", labels.get("camera", "Confirms who's there"))


def sc_pcb(img, t, t0, t1, s):
    add_grid(img, t, 0.7)
    K.pcb_shot(img, t, t0, AC, [(K.PCB_RELAY, "10A RELAY → 1,000 LB MAG-LOCK", t0 + 0.5, "right", 660),
                                (K.PCB_ESP32, "ESP32-S3 CONTROLLER", t0 + 1.2, "left", 1560)], cy=1120, scale=0.40)
    headline(img, t, t0, s.get("lines", ["1,000 LB", "MAG-LOCK. HELD."]), s.get("accent_line", 0))


def sc_truck(img, t, t0, t1, s):
    lt = t - t0; d = t1 - t0
    add_grid(img, t, 0.8); K.rain(img, t, 0.6)
    op = ease_in_out(prog(t, t0 + d * 0.75, 1.0))
    box = K.truck(img, -700 + ease_out(prog(lt, 0, 1.4)) * 760 + op * 300, 1330, 1.0, AC)
    K.gate(img, t, op, AC)
    if lt > 1.0: K.brackets(img, *box, WHITE, ease_out(prog(lt, 1.0, 0.3)), "TRUCK CONFIRMED", t, t0 + 1.2)
    headline(img, t, t0, s.get("lines", ["RADAR", "INFRARED", "HD CAMERA"]), 1)


def sc_stat(img, t, t0, t1, s):
    add_grid(img, t, 1.0); add_mist(img, t, 0.4)
    big = s["big"]; size = int(min(420, 980 / max(1, 0.55 * len(big))))
    draw_text(img, big, ANTON, size, AC, W / 2, 300, t0, t, align="center", glow=AC, scale_from=1.6)
    for i, ln in enumerate(s.get("lines", [])[:2]):
        draw_text(img, ln, ANTON, 120 if i == 0 else 100, WHITE if i == 0 else AC, W / 2, 360 + size + i * 150, t0 + 0.3 + 0.4 * i, t, align="center")
    if s.get("source"):
        draw_text(img, s["source"][:60], INTER_BOLD, 40, MUTED, W / 2, 1450, t0 + 1.0, t, align="center", scale_from=1.0, rise=15)
    flash(img, t, t0, 0.15)


def sc_pos_rates(img, t, t0, t1, s):
    d = t1 - t0; lt = t - t0
    add_grid(img, t, 0.9, speed=1.2)
    p = ease_out(prog(lt, 0, 1.2))
    P.terminal(img, P.TERM_IDLE, lt, -50 + 38 * p, 30 - 12 * p, W / 2, 1330, 0.42 + 0.12 * p, sweep=prog(lt, 0.5, 0.8), opacity=ease_out(prog(lt, 0, 0.3)))
    draw_text(img, "PAYMENTS POWERED BY HELCIM", MONO, 34, MUTED, W / 2, 150, t0, t, align="center", scale_from=1.0, tracking=3, rise=10)
    draw_text(img, "FROM", MONO, 40, MUTED, W / 2, 230, t0 + 0.2 * d, t, align="center", scale_from=1.0, rise=10)
    draw_text(img, "9¢", ANTON, 300, AC, W / 2, 270, t0 + 0.2 * d, t, align="center", glow=AC, scale_from=1.6)
    draw_text(img, "INTERAC DEBIT", ANTON, 100, WHITE, W / 2, 590, t0 + 0.28 * d, t, align="center")
    draw_text(img, "CREDIT: INTERCHANGE-PLUS", INTER_BOLD, 46, AC, W / 2, 730, t0 + 0.55 * d, t, align="center", scale_from=1.0, rise=15)
    draw_text(img, "Every fee on your statement", INTER_BOLD, 42, WHITE, W / 2, 800, t0 + 0.7 * d, t, align="center", scale_from=1.0, rise=15)


def sc_pos_exploded(img, t, t0, t1, s):
    add_grid(img, t, 0.7)
    P.exploded(img, t, t0, t1 - t0)
    draw_text(img, s.get("title", "ONE TERMINAL."), ANTON, 140, WHITE, W / 2, 190, t0, t, align="center")
    P.method_pills(img, t, t0 + 0.4)


def sc_pos_pricing(img, t, t0, t1, s):
    d = t1 - t0
    add_grid(img, t, 0.6)
    draw_text(img, "SIMPLE PRICING.", ANTON, 140, WHITE, W / 2, 200, t0, t, align="center")
    P.price_row(img, t, t0 + 0.05, 470, "$1,199", "HARDWARE\nOne-time", AC)
    P.price_row(img, t, t0 + 0.40 * d, 760, "$599", "SOFTWARE\nOne-time", AC)
    draw_text(img, "OR", ANTON, 70, MUTED, W / 2, 1010, t0 + 0.62 * d, t, align="center", scale_from=1.0, rise=10)
    P.price_row(img, t, t0 + 0.68 * d, 1110, "$49.92/mo", "SOFTWARE\n12 months", AC, big_size=120)


def sc_pos_guarantee(img, t, t0, t1, s):
    add_grid(img, t, 0.8)
    P.shield(img, W / 2, 1180, 260, AC, ease_out(prog(t - t0, 0.1, 0.5)))
    draw_text(img, "1-YEAR", ANTON, 220, AC, W / 2, 200, t0, t, align="center", glow=AC, scale_from=1.5)
    draw_text(img, "Hardware replacement", INTER_BOLD, 56, WHITE, W / 2, 500, t0 + 0.3, t, align="center", scale_from=1.0, rise=15)
    draw_text(img, "+ software support", INTER_BOLD, 56, WHITE, W / 2, 575, t0 + 0.5, t, align="center", scale_from=1.0, rise=15)
    draw_text(img, "with hardware + software", MONO, 30, MUTED, W / 2, 680, t0 + 0.7, t, align="center", scale_from=1.0, rise=10)


def sc_cta(img, t, t0, t1, s):
    lt = t - t0
    add_grid(img, t, 0.9)
    if SPEC.get("product") == "pos":
        P.terminal(img, P.TERM_OK, lt, -14 + 8 * math.sin(lt), 20, W / 2, 760, 0.40, opacity=ease_out(prog(lt, 0, 0.3)))
    else:
        R.product(img, ENCLOSED, lt, -18 + 10 * math.sin(lt), 30, W / 2, 820, 0.46, reflect=False, opacity=ease_out(prog(lt, 0, 0.3)))
    if s.get("lines"):
        headline(img, t, t0, s["lines"][:2], 1, top=210)
    K.cta(img, t, t0, s["word"].upper(), s.get("sub", "and we'll DM you the details"), AC)
    if SPEC.get("product") == "pos":
        draw_text(img, "Payments powered by Helcim", INTER_BOLD, 38, MUTED, W / 2, 1540, t0 + 0.9, t, align="center", scale_from=1.0, rise=10)


# ---- "ad" style scenes (adkit.py): brand grounds, UI cards, checkmark CTA ----
def sc_ad_product(img, t, t0, t1, s):  A.product_shot(img, t, t0, t1, s, SPEC.get("product", "rs3"))
def sc_ad_timeline(img, t, t0, t1, s): A.timeline(img, t, t0, t1, s, SPEC.get("product", "rs3"))
def sc_ad_screen(img, t, t0, t1, s):   A.screen(img, t, t0, t1, s, SPEC.get("product", "rs3"))
def sc_ad_checks(img, t, t0, t1, s):   A.checks_cta(img, t, t0, t1, s, SPEC.get("product", "rs3"))


SCENES = {"ad_product": sc_ad_product, "ad_timeline": sc_ad_timeline, "ad_screen": sc_ad_screen, "ad_checks": sc_ad_checks,
          "hook": sc_hook, "text": sc_text, "product": sc_product, "sensors": sc_sensors, "pcb": sc_pcb,
          "truck": sc_truck, "stat": sc_stat, "pos_rates": sc_pos_rates, "pos_exploded": sc_pos_exploded,
          "pos_pricing": sc_pos_pricing, "pos_guarantee": sc_pos_guarantee, "cta": sc_cta}


# ---------------- camera ----------------
# Virtual camera applied to the finished scene frame. Moves are small on purpose so text
# (max ~990 px wide) never leaves the 1080 px frame. Edges are filled by reflecting the background.
CAMERAS = ("static", "push_in", "pull_out", "pan_left", "pan_right", "tilt_up", "tilt_down", "dutch", "handheld", "whip")


def camera(img, t, t0, t1, move):
    if not move or move == "static":
        return img
    d = max(t1 - t0, 0.1); p = ease_in_out(min(max((t - t0) / d, 0.0), 1.0))
    z, dx, dy, rot = 1.0, 0.0, 0.0, 0.0
    if move == "push_in":   z = 1.0 + 0.06 * p
    elif move == "pull_out": z = 1.06 - 0.06 * p
    elif move == "pan_left":  z, dx = 1.06, 28 - 56 * p
    elif move == "pan_right": z, dx = 1.06, -28 + 56 * p
    elif move == "tilt_up":   z, dy = 1.06, -50 + 100 * p
    elif move == "tilt_down": z, dy = 1.06, 50 - 100 * p
    elif move == "dutch":     z, rot = 1.05, 2.5 - 1.0 * p
    elif move == "handheld":
        z = 1.04; dx = 9 * math.sin(t * 2.3) + 5 * math.sin(t * 5.1); dy = 7 * math.sin(t * 1.7 + 1) + 4 * math.sin(t * 4.3)
        rot = 0.35 * math.sin(t * 1.3)
    elif move == "whip":
        w = 1.0 - ease_out(min((t - t0) / 0.35, 1.0)); z, dx = 1.0 + 0.04 * w, 260 * w
        if w > 0.02:
            k = max(1, int(60 * w)) | 1
            img = cv2.blur(img, (k, 1))
    else:
        return img
    M = cv2.getRotationMatrix2D((W / 2, H / 2), rot, z)
    M[0, 2] += dx; M[1, 2] += dy
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def frame(t, dur):
    img = R.BG.copy()
    ad = SPEC.get("style") == "ad"
    for i, (t0, t1, s) in enumerate(SC):
        if t0 <= t < t1:
            SCENES[s["type"]](img, t, t0, t1, s)
            img = camera(img, t, t0, t1, s.get("camera", "static"))
            if ad:
                # headline pill stays on the first scenes (like the reference ad); captions follow the voiceover
                if SPEC.get("pill") and s.get("pill", i < SPEC.get("pill_scenes", 3)):
                    A.headline_pill(img, t, 0.15, SPEC["pill"], SPEC.get("product", "rs3"))
                if s.get("captions", True) and s["type"] != "ad_checks":
                    A.caption(img, t, TIMES[i][0], TIMES[i][1], s.get("cap", s["vo"]))
            else:
                flash(img, t, t0, 0.12)
            break
    K.end_fade(img, t, dur)
    img += np.random.default_rng(int(t * 1000)).normal(0, 1.2 if ad else 2.5, (H, W, 1)).astype(np.float32)
    return np.clip(img, 0, 255).astype(np.uint8)


def setup(spec, times, dur):
    global SPEC, AC, SC, TIMES
    SPEC = spec; TIMES = times; AC = ACCENTS.get(spec.get("accent", "cyan"), ACCENTS["cyan"]); R.CYAN = AC
    starts = [a for a, _ in times]
    SC = [(0.0 if i == 0 else starts[i] - 0.15, (starts[i + 1] - 0.15) if i + 1 < len(starts) else dur, s) for i, s in enumerate(spec["scenes"])]


def render_part(args):
    spec, times, dur, a, b, path = args
    setup(spec, times, dur)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", path + ".tmp.mp4"]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        pr.stdin.write(frame(f / FPS, dur).tobytes())
    pr.stdin.close()
    assert pr.wait() == 0
    os.replace(path + ".tmp.mp4", path)


# ---------------- music ----------------
def music(times, dur, out):
    sr = 48000; n = int(sr * dur); t = np.arange(n) / sr; rng = np.random.default_rng(7)
    mix = np.zeros(n)
    def put(sig, at, g):
        i = int(at * sr)
        if 0 <= i < n: mix[i:i + len(sig)] += sig[: n - i] * g
    def boom(f0=44, dec=0.6):
        m = int(sr * 1.5); tt = np.arange(m) / sr
        return np.tanh(np.sin(2 * np.pi * np.cumsum(f0 + 80 * np.exp(-tt * 28)) / sr) * np.exp(-tt / dec) * 1.3)
    def whoosh(L=0.45):
        m = int(sr * L); s = rng.normal(0, 1, m); s = np.convolve(s, np.ones(8) / 8, "same") * np.linspace(0, 1, m) ** 2.5
        return s / (np.abs(s).max() + 1e-9)
    for f, g in ((65.4, 1), (98, .5), (130.8, .33)):
        mix += np.sin(2 * np.pi * f * t) * g * 0.09
    bt = times[1][0] if len(times) > 1 else 1.0
    while bt < dur - 0.4:
        put(boom(52, 0.16), bt, 0.42); bt += 0.5
    for a, _ in times[1:]:
        put(whoosh(), a - 0.45, 0.3); put(boom(), a, 0.7)
    mix *= np.interp(t, [0, 0.6, dur - 0.6, dur], [0, 1, 1, 0])
    mix = np.tanh(mix * 0.9); mix /= np.abs(mix).max() / 0.85
    st = np.stack([mix, mix], 1)
    with wave.open(out, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes())


def main():
    spec = json.load(open(sys.argv[1]))
    rid = spec["id"]
    work = os.path.join(HERE, "out", rid); os.makedirs(work, exist_ok=True)
    vo = os.path.join(work, "vo.wav")
    times, dur = voiceover(spec, vo)
    setup(spec, times, dur)
    if "--stills" in sys.argv:
        from PIL import Image
        for i, (t0, t1, s) in enumerate(SC):
            Image.fromarray(frame((t0 + t1) / 2 + 0.4, dur)).save(os.path.join(work, f"still_{i}_{s['type']}.jpg"), quality=85)
        print("stills in", work); return
    total = int(math.ceil(dur * FPS)); n = os.cpu_count() or 2
    parts = [(spec, times, dur, total * i // n, total * (i + 1) // n, os.path.join(work, f"p{i}.mp4")) for i in range(n)]
    with Pool(n) as pool:
        pool.map(render_part, parts)
    with open(os.path.join(work, "list.txt"), "w") as f:
        f.writelines(f"file '{p[5]}'\n" for p in parts)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(work, "list.txt"), "-c", "copy", os.path.join(work, "video.mp4")], check=True)
    music(times, dur, os.path.join(work, "music.wav"))
    out = os.path.join(REPO, "public", "reels", f"{rid}.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(work, "video.mp4"), "-i", vo, "-i", os.path.join(work, "music.wav"), "-filter_complex",
        "[1:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,equalizer=f=3500:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,volume=1.6,asplit=2[vo][sc];"
        "[2:a]volume=0.55[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[duck];"
        "[vo][duck]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-vf", "hqdn3d=1.5:1.5:4:4", "-pix_fmt", "yuv420p",
        "-profile:v", "high", "-level", "4.1", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-shortest", out], check=True)
    add_to_queue(spec, f"https://22automations.com/reels/{rid}.mp4")
    print("done", out, round(dur, 1), "s")


def add_to_queue(spec, url):
    qp = os.path.join(REPO, "public", "reels", "queue.json")
    q = json.load(open(qp)) if os.path.exists(qp) else {"paused": False, "items": []}
    q["items"] = [i for i in q["items"] if i["id"] != spec["id"]] + [{
        "id": spec["id"], "publish_at": spec["publish_at"], "video_url": url, "caption": spec["caption"],
        "topic": spec.get("topic", ""), "sources": spec.get("sources", [])}]
    seen = set()
    q["items"] = [i for i in q["items"] if not (i["id"] in seen or seen.add(i["id"]))]
    q["items"].sort(key=lambda i: i["publish_at"])
    json.dump(q, open(qp, "w"), indent=1)


if __name__ == "__main__":
    main()
