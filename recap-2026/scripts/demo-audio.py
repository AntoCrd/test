"""
Musique de démo et bruitages, entièrement synthétisés (aucun sample externe, aucun droit d'auteur).

  python3 scripts/demo-audio.py      (nécessite numpy et scipy ; ffmpeg pour le mp3)

Écrit :
  public/music/demo.mp3   musique de 30 s, 120 BPM, calée sur TIMELINE (config.ts)
  public/sfx/*.wav        bruitages courts, placés par la vidéo à chaque transition
"""

import os
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
ROOT = os.path.join(os.path.dirname(__file__), "..")
rng = np.random.default_rng(7)

# repères (doivent correspondre à TIMELINE dans src/config.ts)
OPEN, WALL, FINAL, CLOSE, END = 3.0, 19.0, 23.0, 25.0, 30.0
BEAT = 0.5  # 120 BPM
BAR = 2.0


# ---------------------------------------------------------------- outils
def secs(n):
    return int(round(n * SR))


def tl(dur):
    return np.arange(secs(dur)) / SR


def filt(x, kind, f, order=2):
    if kind == "bp":
        sos = butter(order, [max(20, f[0]), min(SR / 2 - 100, f[1])], "bandpass", fs=SR, output="sos")
    else:
        sos = butter(order, min(SR / 2 - 100, f), kind, fs=SR, output="sos")
    return sosfilt(sos, x, axis=0)


def noise(dur):
    return rng.standard_normal(secs(dur))


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def saw(f, t, nh=None):
    nh = nh or max(1, min(40, int(16000 / f)))
    out = np.zeros_like(t)
    for k in range(1, nh + 1):
        out += np.sin(2 * np.pi * k * f * t) / k
    return out * 0.6


def stereo(x, pan=0.0):
    # pan -1 (gauche) .. 1 (droite)
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)


def add(buf, x, at):
    i = secs(at)
    if x.ndim == 1:
        x = stereo(x)
    j = min(len(buf), i + len(x))
    if j > i:
        buf[i:j] += x[: j - i]


def make_ir(dur=2.2, decay=0.55, bright=6000):
    t = tl(dur)
    ir = np.stack([noise(dur), noise(dur)], axis=1) * np.exp(-t / decay)[:, None]
    ir = filt(ir, "lowpass", bright)
    ir[: secs(0.01)] *= np.linspace(0, 1, secs(0.01))[:, None]
    return ir / np.sqrt((ir**2).sum() / 2)


IR = make_ir()


def reverb(x, mix=0.25, ir=IR):
    if x.ndim == 1:
        x = stereo(x)
    wet = np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], axis=1)
    return x * (1 - mix) + wet * mix * 0.35


def sweep_noise(dur, f0, f1, curve=None, bands=28, path=None):
    """Bruit filtré dont la fréquence centrale glisse de f0 à f1 (banque de filtres).
    `path` (optionnel) donne directement la fréquence centrale à chaque échantillon."""
    n = noise(dur)
    t = tl(dur) / dur
    if path is None:
        c = curve(t) if curve else t
        path = np.exp(np.log(f0) + (np.log(f1) - np.log(f0)) * c)
    logc = np.log(path)
    lo, hi = path.min(), path.max()
    centers = np.geomspace(lo * 0.7, hi * 1.4, bands)
    out = np.zeros_like(n)
    for fc in centers:
        band = filt(n, "bp", (fc / 1.25, fc * 1.25))
        w = np.exp(-((logc - np.log(fc)) ** 2) / (2 * 0.18**2))
        out += band * w
    return out


def env_peak(dur, peak=0.5, attack_pow=2.0, release_pow=2.0):
    t = tl(dur) / dur
    up = np.clip(t / peak, 0, 1) ** attack_pow
    down = np.clip((1 - t) / (1 - peak), 0, 1) ** release_pow
    return np.where(t < peak, up, down)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def write_wav(path, x):
    from scipy.io import wavfile

    if x.ndim == 1:
        x = stereo(x)
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


# ---------------------------------------------------------------- instruments
def kick(level=1.0):
    t = tl(0.45)
    f = 44 + 120 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7)
    click = filt(noise(0.45), "highpass", 2500) * np.exp(-t * 300) * 0.3
    return (body + click) * level


def clap(level=1.0):
    t = tl(0.35)
    n = filt(noise(0.35), "bp", (900, 3500))
    e = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        e += (t >= d) * np.exp(-np.clip(t - d, 0, None) * (180 if d < 0.02 else 18))
    return n * e * 0.5 * level


def hat(open_=False, level=1.0):
    dur = 0.25 if open_ else 0.06
    t = tl(dur)
    n = filt(noise(dur), "highpass", 7500)
    return n * np.exp(-t * (14 if open_ else 70)) * 0.35 * level


def snare(level=1.0):
    t = tl(0.2)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    n = filt(noise(0.2), "bp", (1500, 7000)) * np.exp(-t * 25)
    return (0.5 * tone + n) * 0.6 * level


def crash():
    t = tl(2.5)
    n = filt(noise(2.5), "highpass", 4500) * np.exp(-t * 1.8)
    return reverb(n * 0.35, 0.4)


def pluck(m, dur=0.6, bright=1.0):
    t = tl(dur)
    f = mtof(m)
    out = np.zeros_like(t)
    for k in range(1, 9):
        out += np.sin(2 * np.pi * k * f * t) / k * np.exp(-t * (3 + k * 2.5 / bright))
    return out * np.minimum(1, t / 0.003) * 0.35


def pad(notes, dur, lp, level=1.0):
    t = tl(dur)
    out = np.zeros((len(t), 2))
    for m in notes:
        f = mtof(m)
        for det, pan in ((-0.12, -0.6), (0.0, 0.0), (0.11, 0.6)):
            v = saw(f * 2 ** (det / 12), t + rng.random(), nh=min(25, int(9000 / f)))
            out += stereo(v, pan)
    out = filt(out, "lowpass", lp)
    a = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.3)
    return out * a[:, None] * 0.05 * level


def bass(m, dur, level=1.0):
    t = tl(dur)
    f = mtof(m)
    v = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    a = np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.03)
    return v * a * 0.45 * level


def bell(f, dur=3.0, level=1.0):
    t = tl(dur)
    I = 2.2 * np.exp(-t * 2.5)
    v = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * 1.4 * t))
    return v * np.exp(-t * 1.4) * np.minimum(1, t / 0.002) * 0.35 * level


# ---------------------------------------------------------------- morceau
# Am9 - Fmaj7 - C - G, une mesure (2 s) par accord
CHORDS = [
    ([57, 60, 64, 67, 71], 33),
    ([53, 57, 60, 64, 69], 29),
    ([55, 60, 64, 67, 72], 36),
    ([55, 59, 62, 67, 71], 31),
]
ARP = [0, 2, 4, 3, 1, 3, 4, 2]


def chord_at(t):
    i = int(np.floor((t - OPEN) / BAR)) % 4
    return CHORDS[i]


def music():
    N = secs(END)
    drums = np.zeros((N, 2))
    harm = np.zeros((N, 2))  # pad + basse (avec compression par la grosse caisse)
    lead = np.zeros((N, 2))
    kicks = []

    # intro : nappe qui monte doucement pendant le calendrier
    add(harm, pad(CHORDS[0][0], OPEN + 0.2, 700, 0.8) * np.linspace(0, 1, secs(OPEN + 0.2))[:, None] ** 1.5, 0.0)

    # sections : (début, fin, intensité)
    sections = [
        (OPEN, 11.0, "verse"),
        (11.0, 17.0, "groove"),
        (17.0, WALL, "build"),
        (WALL, FINAL, "drop"),
        (FINAL, CLOSE, "break"),
    ]
    for s0, s1, kind in sections:
        b = s0
        while b < s1 - 1e-6:
            notes, root = chord_at(b)
            bar_len = min(BAR, s1 - b)
            lp = {"verse": 1600, "groove": 3200, "build": 2500, "drop": 6500, "break": 900}[kind]
            lvl = {"verse": 0.9, "groove": 1.0, "build": 0.9, "drop": 1.25, "break": 0.8}[kind]
            if kind == "build":
                # la nappe s'ouvre pendant la montée
                p = pad(notes, bar_len, lp, lvl)
                p = filt(p, "highpass", 250)
                add(harm, p, b)
            else:
                add(harm, pad(notes, bar_len + (0.6 if kind == "break" else 0), lp, lvl), b)
            # basse
            if kind in ("verse", "break"):
                add(harm, bass(root, bar_len, 0.42 if kind == "verse" else 0.35), b)
            elif kind in ("groove", "drop"):
                for i in range(8):
                    add(harm, bass(root + (12 if i % 4 == 3 else 0), 0.22), b + i * 0.25)
            # arpège
            step = 0.25 if kind in ("verse", "break") else 0.125
            if kind != "build":
                for i in range(int(round(bar_len / step))):
                    if kind == "break" and i % 2:
                        continue
                    m = notes[ARP[i % 8] % len(notes)] + 12
                    v = {"verse": 0.55, "groove": 0.6, "drop": 0.75, "break": 0.5}[kind]
                    add(lead, stereo(pluck(m, 0.5, 1.3 if kind == "drop" else 1.0) * v, 0.35 if i % 2 else -0.35), b + i * step)
            # batterie
            for i in range(4):
                tb = b + i * BEAT
                if tb >= s1:
                    break
                if kind == "verse":
                    if i in (0, 2):
                        add(drums, kick(0.75), tb)
                        kicks.append(tb)
                    if tb >= 7.0:
                        add(drums, hat(level=0.7), tb + 0.25)
                elif kind in ("groove", "drop"):
                    add(drums, kick(1.0 if kind == "groove" else 1.15), tb)
                    kicks.append(tb)
                    if i in (1, 3):
                        add(drums, clap(1.0 if kind == "drop" else 0.85), tb)
                    add(drums, hat(level=0.8), tb + 0.25)
                    add(drums, hat(level=0.35), tb + 0.125)
                    if kind == "drop":
                        add(drums, hat(True, 0.5), tb + 0.25)
            b += BAR

    # montée : roulement de caisse claire qui accélère
    t = 17.0
    while t < WALL - 0.16:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.5 else 0.0625
        lvl = 0.35 + 0.65 * (t - 17.0) / 1.85
        add(drums, snare(lvl), t)
        if t < 18.0 and abs((t - 17.0) % BEAT) < 1e-6:
            add(drums, kick(0.9), t)
            kicks.append(t)
        t += rate
    riser = sweep_noise(1.9, 300, 7000, lambda x: x**1.6) * env_peak(1.9, 0.97, 2.2, 1) * 0.5
    add(drums, reverb(riser, 0.3), 17.0)

    # le drop : grosse caisse + crash + boom
    add(drums, crash(), WALL)
    add(drums, boom(1.2), WALL)

    # fin : accord final tenu, cloche quand le rond devient le 1er janvier
    notes, root = CHORDS[1]
    tail = pad(notes, END - CLOSE, 1200, 0.9)
    tail *= np.clip(1 - (tl(END - CLOSE) - 2.0) / 2.6, 0, 1)[:, None] ** 1.5
    add(harm, tail, CLOSE)
    add(harm, bass(root, 2.5, 0.4) * np.exp(-tl(2.5) * 1.2), CLOSE)

    # compression par la grosse caisse (effet "pompe")
    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.35))
        x = tt[i:j] - k
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.55 * np.exp(-x / 0.09))
    harm *= duck[:, None]
    lead *= (0.6 + 0.4 * duck)[:, None]

    # le drop un peu plus fort que le reste
    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.2
    mix = (drums * 0.9 + reverb(harm, 0.3) + reverb(lead, 0.35)) * lift[:, None]
    mix = np.tanh(mix * 1.1)
    return mix


# ---------------------------------------------------------------- bruitages
def whoosh(dur, f0, f1, f2, peak=0.55, pan_from=-0.6, pan_to=0.6, level=1.0):
    """Souffle : la fréquence monte de f0 à f1 jusqu'au pic, puis redescend vers f2."""
    t = tl(dur) / dur
    up = np.clip(t / peak, 0, 1)
    down = np.clip((t - peak) / (1 - peak), 0, 1)
    lf = np.where(t < peak, np.log(f0) + (np.log(f1) - np.log(f0)) * up, np.log(f1) + (np.log(f2) - np.log(f1)) * down)
    n1 = sweep_noise(dur, f0, f1, path=np.exp(lf))
    e = env_peak(dur, peak, 2.0, 1.6)
    x = n1 * e
    t = tl(dur) / dur
    pan = pan_from + (pan_to - pan_from) * t
    a = (pan + 1) * np.pi / 4
    st = np.stack([x * np.cos(a), x * np.sin(a)], axis=1)
    return reverb(st, 0.2) * level


def boom(level=1.0):
    t = tl(2.0)
    f = 34 + 40 * np.exp(-t * 6)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    body = filt(noise(2.0), "lowpass", 400) * np.exp(-t * 6) * 0.6
    return reverb((sub + body) * 0.8 * level, 0.3)


def shutter():
    t = tl(0.12)
    out = np.zeros_like(t)
    for d, lv in ((0.0, 1.0), (0.055, 0.7)):
        tt = np.clip(t - d, 0, None)
        c = filt(noise(0.12), "bp", (1800, 9000)) * np.exp(-tt * 260) * (t >= d)
        tone = np.sin(2 * np.pi * 1400 * tt) * np.exp(-tt * 400) * (t >= d) * 0.4
        out += (c + tone) * lv
    return reverb(out * 0.5, 0.15)


def tick():
    t = tl(0.03)
    return (np.sin(2 * np.pi * 2900 * t) * 0.6 + filt(noise(0.03), "highpass", 4000) * 0.5) * np.exp(-t * 280) * 0.4


def calendar_scroll():
    """Petits « tics » de molette iOS pendant le défilement (même courbe que Calendar.tsx)."""
    dur = 2.7
    out = np.zeros((secs(dur), 2))
    # courbe de Bézier (0.62, 0, 0.12, 1), comme scrollEase
    u = np.linspace(0, 1, 4000)
    bx = 3 * (1 - u) ** 2 * u * 0.62 + 3 * (1 - u) * u**2 * 0.12 + u**3
    by = 3 * (1 - u) * u**2 + u**3
    rows = 62
    last = -1
    for k in range(1, rows):
        x = np.interp(k / rows, by, bx)
        tt = 0.35 + x * (2.55 - 0.35)
        if tt - last < 0.018:
            continue
        last = tt
        add(out, stereo(tick() * (0.6 + 0.4 * np.sin(np.pi * k / rows)), (k % 2) * 0.3 - 0.15), tt)
    return out


def pop():
    t = tl(0.25)
    f = 520 + 500 * (1 - np.exp(-t * 40))
    v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22)
    return reverb(v * 0.5, 0.25)


def swell(dur=0.7, level=1.0):
    # souffle inversé qui monte jusqu'au point d'arrivée
    x = sweep_noise(dur, 400, 5000, lambda x: x**2) * (tl(dur) / dur) ** 3
    return reverb(x * 0.6 * level, 0.35)


def ding():
    v = bell(880, 3.0, 1.0) + bell(1760, 3.0, 0.35) + bell(1318.5, 3.0, 0.25)
    return reverb(v * 0.8, 0.45)


def downlifter(dur=1.4):
    x = sweep_noise(dur, 5000, 300, lambda x: x**0.6) * env_peak(dur, 0.08, 1.0, 1.8)
    return reverb(x * 0.5, 0.35)


def main():
    os.makedirs(os.path.join(ROOT, "public", "music"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "sfx"), exist_ok=True)

    m = music()
    tmp = os.path.join(ROOT, "public", "music", "demo.wav")
    write_wav(tmp, norm(m, 0.89))
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", os.path.join(ROOT, "public", "music", "demo.mp3")],
        check=True,
    )
    os.remove(tmp)

    sfx = {
        "calendar-scroll": norm(calendar_scroll(), 0.6),
        "pop": norm(pop(), 0.6),
        "iris": norm(whoosh(0.9, 250, 3500, 800, 0.35, -0.3, 0.3) + boom(0.6)[: secs(0.9)], 0.9),
        "whoosh-zoom": norm(whoosh(0.6, 300, 4000, 900, 0.5), 0.8),
        "whoosh-soft": norm(whoosh(0.5, 500, 2500, 900, 0.5, 0.0, 0.0), 0.55),
        "whoosh-slide": norm(whoosh(0.55, 180, 1400, 400, 0.5, -0.2, 0.2), 0.8),
        "air": norm(whoosh(0.7, 2500, 6000, 3000, 0.5, -0.4, 0.4), 0.45),
        "whip": norm(whoosh(0.22, 600, 6000, 1500, 0.45), 0.9),
        "strips": norm(sum_shift([whoosh(0.16, 1200, 6000, 2000, 0.4, -0.6 + 0.3 * i, -0.3 + 0.3 * i) for i in range(5)], 0.05), 0.7),
        "shutter": norm(shutter(), 0.7),
        "riser-wall": norm(swell(0.5, 1.0), 0.8),
        "downlifter": norm(downlifter(), 0.6),
        "close-swell": norm(swell(0.65, 1.0), 0.7),
        "ding": norm(ding(), 0.8),
    }
    for name, x in sfx.items():
        write_wav(os.path.join(ROOT, "public", "sfx", f"{name}.wav"), x)
    print("ok")


def sum_shift(parts, gap):
    n = max(len(p) + secs(gap * i) for i, p in enumerate(parts))
    out = np.zeros((n, 2))
    for i, p in enumerate(parts):
        out[secs(gap * i) : secs(gap * i) + len(p)] += p
    return out


if __name__ == "__main__":
    main()
