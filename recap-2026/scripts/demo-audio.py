"""
Musique de démo (instru rap/trap ou pop/dance, 120 BPM) et bruitages, entièrement synthétisés (aucun sample externe, aucun droit d'auteur).

  python3 scripts/demo-audio.py          version « jeune » : jersey club / pop rebondissante (par défaut)
  python3 scripts/demo-audio.py rap      instru rap / trap
  python3 scripts/demo-audio.py pop      version pop / dance
  (nécessite numpy et scipy ; ffmpeg pour le mp3)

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
OPEN, WALL, FINAL, CLOSE, NEWYEAR, YEARVIEW, END = 3.0, 19.0, 23.0, 25.0, 26.4, 27.4, 30.0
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
# Pop / dance, 120 BPM, I-V-vi-IV en do majeur : C - G - Am - F (une mesure = 2 s)
CHORDS = [
    ([60, 64, 67, 72], 36),
    ([59, 62, 67, 71], 31),
    ([57, 60, 64, 69], 33),
    ([57, 60, 65, 69], 29),
]

FORMANTS = {"ah": (800, 1150, 2900), "oh": (450, 800, 2830), "ee": (300, 2200, 3000), "oo": (325, 700, 2530)}


def vox(m, dur, vowel="ah", level=1.0):
    """Voix découpée façon « vocal chop » (synthèse par formants, sans paroles)."""
    t = tl(dur)
    f = mtof(m) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.15))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = np.zeros_like(t)
    for k in range(1, 40):
        if k * f.max() > 12000:
            break
        src += np.sin(k * ph) / k
    src += filt(noise(dur), "highpass", 3000) * 0.08
    out = np.zeros_like(t)
    for F, g in zip(FORMANTS[vowel], (1.0, 0.6, 0.25)):
        out += filt(src, "bp", (F * 0.9, F * 1.1)) * g
    a = np.minimum(1, t / 0.012) * np.clip((dur - t) / 0.06, 0, 1)
    return out * a * 1.4 * level


def stab(notes, dur=0.2, lp=5000, level=1.0):
    """Accord court façon piano house."""
    t = tl(dur)
    out = np.zeros_like(t)
    for m in notes:
        f = mtof(m)
        for k in range(1, 7):
            out += np.sin(2 * np.pi * k * f * t) / (k**1.2) * np.exp(-t * (6 + k * 3))
    out = filt(out, "lowpass", lp)
    return out * np.minimum(1, t / 0.003) * 0.16 * level


def supersaw(notes, dur, lp, level=1.0):
    t = tl(dur)
    out = np.zeros((len(t), 2))
    for m in notes:
        f = mtof(m)
        for det, pan in ((-0.18, -0.9), (-0.07, -0.4), (0.0, 0.0), (0.07, 0.4), (0.18, 0.9)):
            out += stereo(saw(f * 2 ** (det / 12), t + rng.random(), nh=min(30, int(11000 / f))), pan)
    out = filt(out, "lowpass", lp)
    a = np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.05)
    return out * a[:, None] * 0.03 * level


def shaker(level=1.0):
    t = tl(0.05)
    return filt(noise(0.05), "bp", (6000, 12000)) * np.exp(-t * 90) * np.minimum(1, t / 0.006) * 0.22 * level


# accroche des voix : (temps en beats, degré dans l'accord, voyelle, durée en beats)
HOOK = [(0.0, 3, "ah", 0.5), (0.75, 2, "oh", 0.4), (1.5, 3, "ee", 0.4), (2.0, 1, "ah", 0.5), (2.75, 2, "oh", 0.4), (3.25, 3, "ah", 0.6)]


def chord_at(t):
    i = int(np.floor((t + 1e-6 - OPEN) / BAR)) % 4
    return CHORDS[i]


def music():
    N = secs(END)
    drums = np.zeros((N, 2))
    harm = np.zeros((N, 2))  # nappes, accords et basse (pompés par la grosse caisse)
    voc = np.zeros((N, 2))
    kicks = []

    def kick_at(tb, lvl=1.0, muffled=False):
        k = kick(lvl)
        if muffled:
            k = filt(k, "lowpass", 300)
        add(drums, k, tb)
        kicks.append(tb)

    # --- intro (calendrier) : nappe filtrée, voix lointaine, puis kick étouffé et montée
    notes0 = CHORDS[0][0]
    intro = pad(notes0, OPEN + 0.1, 900, 1.0) * np.linspace(0.2, 1, secs(OPEN + 0.1))[:, None]
    add(harm, intro, 0.0)
    for tb in (0.5, 1.25):
        add(voc, filt(vox(notes0[3] + 12, 0.35, "oh", 0.5), "lowpass", 1500), tb)
    for i in range(4):
        kick_at(1.0 + i * BEAT, 0.7, muffled=True)
    for i in range(8):
        add(drums, snare(0.25 + 0.08 * i), 2.0 + i * 0.125)
    add(drums, reverb(sweep_noise(1.4, 400, 6000, lambda x: x**1.5) * env_peak(1.4, 0.97, 2, 1) * 0.35, 0.3), 1.6)

    def groove(s0, s1, kind):
        b = s0
        while b < s1 - 1e-6:
            notes, root = chord_at(b)
            bl = min(BAR, s1 - b)
            lp = {"a": 4000, "b": 5500, "drop": 9000, "break": 800, "soft": 1100}[kind]
            # nappe
            if kind == "drop":
                add(harm, supersaw([n + 12 for n in notes[1:]] + notes, bl, 7000, 1.0), b)
            else:
                add(harm, pad(notes, bl + (0.4 if kind in ("break", "soft") else 0), min(lp, 2500), 0.8 if kind != "soft" else 0.7), b)
            # basse sur les contretemps + accords courts syncopés
            if kind in ("a", "b", "drop"):
                for i in range(4):
                    add(harm, bass(root + 12, 0.2, 0.75), b + i * BEAT + 0.25)
                    add(harm, bass(root, 0.12, 0.5), b + i * BEAT)
                for off in (0.75, 1.75, 2.5, 3.5):
                    add(harm, stab([n + 12 for n in notes], 0.22, lp, 1.0 if kind != "a" else 0.85), b + off * BEAT)
            elif kind == "break":
                add(harm, bass(root, bl, 0.35), b)
            # voix
            if kind in ("b", "drop", "break"):
                for tbeat, deg, vw, d in HOOK:
                    m = notes[deg % len(notes)] + 12
                    v = vox(m, d * BEAT, vw, 1.0 if kind == "drop" else 0.8)
                    if kind == "break":
                        v = filt(v, "lowpass", 1400)
                    add(voc, stereo(v, -0.25 if tbeat % 1 else 0.25), b + tbeat * BEAT)
            # batterie
            for i in range(4):
                tb = b + i * BEAT
                if tb >= s1 - 1e-6:
                    break
                if kind in ("a", "b", "drop"):
                    kick_at(tb, 1.05 if kind == "drop" else 1.0)
                    if i in (1, 3):
                        add(drums, clap(1.0), tb)
                    add(drums, hat(True if kind != "a" else False, 0.6 if kind != "a" else 0.8), tb + 0.25)
                    for j in range(4):
                        add(drums, shaker(1.0 if j % 2 else 0.5), tb + j * 0.125)
                elif kind == "break":
                    kick_at(tb, 0.7, muffled=True)
            b += BAR

    groove(OPEN, 11.0, "a")
    groove(11.0, 17.0, "b")
    # montée : basse et voix coupées, caisse claire qui accélère, nappe qui s'ouvre
    for b in (17.0, 18.0):
        notes, root = chord_at(17.0 if b == 17.0 else 18.0)
    notes, root = CHORDS[2][0], CHORDS[2][1]
    add(harm, filt(pad(notes, 1.0, 3000, 0.8), "highpass", 300), 17.0)
    notes, root = CHORDS[3][0], CHORDS[3][1]
    add(harm, filt(pad(notes, 0.85, 5000, 0.9), "highpass", 600), 18.0)
    t = 17.0
    while t < WALL - 0.16:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.5 else 0.0625
        add(drums, snare(0.35 + 0.65 * (t - 17.0) / 1.85), t)
        if t < 18.0 and abs((t - 17.0) % BEAT) < 1e-6:
            kick_at(t, 0.95)
        t += rate
    add(drums, reverb(sweep_noise(1.9, 300, 8000, lambda x: x**1.6) * env_peak(1.9, 0.97, 2.2, 1) * 0.55, 0.3), 17.0)
    add(voc, reverb(vox(CHORDS[0][0][3] + 12, 0.9, "oh", 0.9), 0.4), 18.1)

    groove(WALL, FINAL, "drop")
    add(drums, crash(), WALL)
    add(drums, boom(1.1), WALL)
    groove(FINAL, CLOSE, "break")
    groove(CLOSE, YEARVIEW, "soft")
    # petite montée vers la vue Année
    add(drums, reverb(sweep_noise(0.9, 500, 7000, lambda x: x**2) * env_peak(0.9, 0.98, 2.5, 1) * 0.4, 0.3), YEARVIEW - 0.9)

    # « 2027 » : impact, accord plein et voix tenue, puis tout s'éteint
    notes, root = CHORDS[0]
    add(drums, crash(), YEARVIEW)
    add(drums, boom(1.0), YEARVIEW)
    kick_at(YEARVIEW, 1.1)
    add(harm, stab([n + 12 for n in notes] + notes, 0.6, 7000, 1.6), YEARVIEW)
    tail_dur = END - YEARVIEW
    tail = supersaw(notes, tail_dur, 3500, 0.8) + pad(notes, tail_dur, 1800, 0.8)
    tail *= np.clip(1 - (tl(tail_dur) - 0.6) / 1.8, 0, 1)[:, None] ** 1.6
    add(harm, tail, YEARVIEW)
    add(harm, bass(root, 1.6, 0.6) * np.exp(-tl(1.6) * 1.5), YEARVIEW)
    add(voc, reverb(vox(notes[3] + 12, 1.1, "oh", 0.9) * np.exp(-tl(1.1) * 1.2), 0.5), YEARVIEW)

    # compression par la grosse caisse (effet « pompe »)
    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.35))
        x = tt[i:j] - k
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.6 * np.exp(-x / 0.1))
    harm *= duck[:, None]
    voc *= (0.7 + 0.3 * duck)[:, None]

    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.15
    mix = (drums * 0.95 + reverb(harm, 0.22) + reverb(voc, 0.3) * 0.65) * lift[:, None]
    return np.tanh(mix * 1.15)


# ---------------------------------------------------------------- instru rap / trap
# 120 BPM, la mineur : Am - F - Dm - E (une mesure = 2 s)
TRAP_CHORDS = [
    ([57, 60, 64], 33),
    ([53, 57, 60], 29),
    ([50, 53, 57], 38),
    ([52, 56, 59], 28),
]
STEP = BEAT / 4  # double croche
KICK_PATTERNS = [[0, 7, 10], [0, 3, 10, 14], [0, 7, 11], [0, 6, 10, 13]]
BELL_LINE = [2, None, 1, 0, None, 2, 1, None]


def eight08(m, dur, glide_from=None, level=1.0):
    """Basse 808 : sinus saturé, avec glissando depuis la note précédente."""
    t = tl(dur)
    f1 = mtof(m)
    f = np.full_like(t, f1)
    if glide_from is not None:
        f0 = mtof(glide_from)
        g = np.clip(t / 0.09, 0, 1)
        f = f0 + (f1 - f0) * (1 - (1 - g) ** 2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    v = np.sin(ph) + 0.15 * np.sin(2 * ph)
    a = np.minimum(1, t / 0.004) * np.exp(-t * 0.9) * np.clip((dur - t) / 0.03, 0, 1)
    return np.tanh(v * a * 2.4) * 0.42 * level


def trap_hat(level=1.0):
    t = tl(0.045)
    return filt(noise(0.045), "highpass", 8000) * np.exp(-t * 110) * 0.3 * level


def rim(level=1.0):
    t = tl(0.08)
    v = np.sin(2 * np.pi * 1700 * t) * np.exp(-t * 90) + filt(noise(0.08), "bp", (2000, 6000)) * np.exp(-t * 120) * 0.5
    return v * 0.25 * level


def piano(notes, dur, level=1.0, lp=6000):
    t = tl(dur)
    out = np.zeros_like(t)
    for m in notes:
        f = mtof(m)
        for k in range(1, 9):
            out += np.sin(2 * np.pi * k * f * t * (1 + 0.0004 * k * k)) / (k**1.5) * np.exp(-t * (0.9 + k * 0.7))
    out = filt(out, "lowpass", lp)
    return out * np.minimum(1, t / 0.004) * np.clip((dur - t) / 0.08, 0, 1) * 0.12 * level


def trap_chord_at(t):
    return TRAP_CHORDS[int(np.floor((t + 1e-6 - OPEN) / BAR)) % 4]


def music_trap():
    N = secs(END)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))  # 808
    mel = np.zeros((N, 2))  # piano, cloche, nappe
    kicks = []

    def k_at(tb, lvl=1.0):
        add(drums, kick(lvl), tb)
        kicks.append(tb)

    # intro : piano filtré + cloche, montée vers l'ouverture
    for i, b in enumerate((0.0, 1.0, 2.0)):
        notes, _ = TRAP_CHORDS[0] if i < 2 else TRAP_CHORDS[3]
        add(mel, filt(piano(notes, 1.1, 0.8), "lowpass", 1200), b)
    for i in range(6):
        idx = BELL_LINE[i]
        if idx is not None:
            add(mel, filt(bell(mtof(TRAP_CHORDS[0][0][idx] + 24), 1.2, 0.5), "lowpass", 2500), 0.25 + i * 0.25)
    add(drums, reverb(sweep_noise(1.2, 400, 7000, lambda x: x**1.6) * env_peak(1.2, 0.97, 2, 1) * 0.4, 0.3), 1.8)
    for i in range(8):
        add(drums, trap_hat(0.3 + 0.08 * i), 2.5 + i * 0.0625)

    def section(s0, s1, kind):
        b = s0
        bar_i = 0
        prev_root = None
        while b < s1 - 1e-6:
            notes, root = trap_chord_at(b)
            bl = min(BAR, s1 - b)
            lp = {"a": 4500, "b": 6000, "drop": 9000, "break": 900, "soft": 1500}[kind]
            # piano sur le premier temps, cloche en croches
            add(mel, piano(notes + [notes[0] + 12], bl + 0.3, 1.0 if kind != "soft" else 0.8, lp), b)
            if kind == "drop":
                add(mel, pad([n + 12 for n in notes], bl, 2500, 0.8), b)
            for i, idx in enumerate(BELL_LINE):
                if idx is None or (kind == "a" and i % 4 == 3):
                    continue
                bv = bell(mtof(notes[idx] + 24), 1.0, 0.55 if kind != "drop" else 0.7)
                if kind in ("break", "soft"):
                    bv = filt(bv, "lowpass", 2200)
                add(mel, stereo(bv, 0.3 if i % 2 else -0.3), b + i * 2 * STEP)
            if kind in ("a", "b", "drop"):
                pat = KICK_PATTERNS[bar_i % len(KICK_PATTERNS)]
                for j, st in enumerate(pat):
                    tb = b + st * STEP
                    k_at(tb, 1.0)
                    nxt = pat[j + 1] * STEP if j + 1 < len(pat) else BAR
                    m8 = root + (12 if (kind == "drop" and j == len(pat) - 1) else 0)
                    add(low, eight08(m8, nxt - st * STEP, prev_root if j == 0 and prev_root and prev_root != root else None), tb)
                    prev_root = m8
                for st in (4, 12):
                    add(drums, clap(1.0), b + st * STEP)
                    add(drums, snare(0.5), b + st * STEP)
                # charlestons : croches, puis doubles et rafales (triolets / triples croches)
                for beat in range(4):
                    tb = b + beat * BEAT
                    roll = (kind != "a" and beat in (1, 3)) or (kind == "a" and beat == 3 and bar_i % 2 == 1)
                    if roll:
                        div = 6 if (bar_i + beat) % 2 else 8
                        for r in range(div):
                            add(drums, stereo(trap_hat(0.55 + 0.45 * r / div), 0.15), tb + r * BEAT / div)
                    else:
                        sub = 2 if kind == "a" else 4
                        for r in range(sub):
                            add(drums, stereo(trap_hat(1.0 if r == 0 else 0.6), -0.1), tb + r * BEAT / sub)
                if kind in ("b", "drop"):
                    add(drums, rim(0.8), b + 14 * STEP)
            elif kind == "break":
                add(low, filt(eight08(root, bl, None, 0.6), "lowpass", 200), b)
                k_at(b, 0.6)
            b += BAR
            bar_i += 1

    section(OPEN, 11.0, "a")
    section(11.0, 17.0, "b")
    # montée : 808 coupée, charlestons qui accélèrent, caisse claire en roulement
    for b in (17.0, 18.0):
        notes, _ = TRAP_CHORDS[2] if b == 17.0 else TRAP_CHORDS[3]
        add(mel, filt(piano(notes, 1.0, 1.0), "highpass", 400), b)
    t = 17.0
    while t < WALL - 0.16:
        rate = 0.125 if t < 18.0 else 0.0625 if t < 18.5 else 0.04167
        add(drums, trap_hat(0.5 + 0.5 * (t - 17) / 1.85), t)
        t += rate
    t = 17.5
    while t < WALL - 0.16:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.5 else 0.0625
        add(drums, snare(0.3 + 0.7 * (t - 17.5) / 1.35), t)
        t += rate
    add(drums, reverb(sweep_noise(1.9, 300, 8000, lambda x: x**1.6) * env_peak(1.9, 0.97, 2.2, 1) * 0.5, 0.3), 17.0)

    section(WALL, FINAL, "drop")
    add(drums, crash(), WALL)
    add(drums, boom(1.1), WALL)
    section(FINAL, CLOSE, "break")
    section(CLOSE, YEARVIEW, "soft")
    add(drums, reverb(sweep_noise(0.9, 500, 7000, lambda x: x**2) * env_peak(0.9, 0.98, 2.5, 1) * 0.4, 0.3), YEARVIEW - 0.9)

    # « 2027 » : 808 longue, crash, accord, puis tout s'éteint
    notes, root = TRAP_CHORDS[0]
    add(drums, crash(), YEARVIEW)
    add(drums, boom(0.9), YEARVIEW)
    k_at(YEARVIEW, 1.1)
    add(low, eight08(root, END - YEARVIEW, None, 1.0) * np.clip(1 - (tl(END - YEARVIEW) - 0.8) / 1.6, 0, 1), YEARVIEW)
    tail = END - YEARVIEW
    add(mel, piano(notes + [notes[0] + 12, notes[2] + 12], tail, 1.2) * np.clip(1 - (tl(tail) - 1.0) / 1.5, 0, 1), YEARVIEW)
    add(mel, reverb(bell(mtof(notes[0] + 24), 2.5, 0.8), 0.5), YEARVIEW)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.25))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.35 * np.exp(-(tt[i:j] - k) / 0.08))
    mel *= duck[:, None]

    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.12
    mix = (drums * 0.9 + low * 1.0 + reverb(mel, 0.3)) * lift[:, None]
    return np.tanh(mix * 1.1)


# ---------------------------------------------------------------- version « jeune » (jersey club / pop)
# 120 BPM, do majeur (C - G - Am - F), grosse caisse rebondissante façon jersey club,
# mélodie pluck en boucle, vocal chops aigus, 808. Plus vif et plus « réseaux » que la trap.
J_STEP = BEAT / 4
J_KICKS = [[0, 4, 8, 10, 12, 14], [0, 4, 8, 11, 12, 14], [0, 4, 8, 10, 12, 13, 14], [0, 3, 6, 8, 10, 12, 14]]
# accroche sur 2 mesures : (pas de double croche, note MIDI)
J_HOOK = [
    [(0, 76), (3, 79), (6, 81), (8, 79), (10, 76), (12, 74), (14, 72)],
    [(0, 74), (3, 76), (6, 79), (8, 76), (11, 74), (12, 76), (14, 79)],
]
J_CHOPS = [(2, 2, "ee"), (6, 1, "ah"), (7, 3, "ee"), (10, 0, "oh"), (14, 2, "ah")]


def music_jeune():
    N = secs(END)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))
    harm = np.zeros((N, 2))
    lead = np.zeros((N, 2))
    voc = np.zeros((N, 2))
    kicks = []

    def k_at(tb, lvl=1.0):
        add(drums, kick(lvl), tb)
        kicks.append(tb)

    def hook(b, bar_i, lvl, lp=None, octave=0):
        for st, m in J_HOOK[bar_i % 2]:
            v = pluck(m + octave, 0.32, 1.6) * lvl
            if lp:
                v = filt(v, "lowpass", lp)
            add(lead, stereo(v, 0.2 if st % 2 else -0.2), b + st * J_STEP)

    def chops(b, notes, lvl, lp=None):
        for st, deg, vw in J_CHOPS:
            v = vox(notes[deg % len(notes)] + 24, 0.12, vw, lvl)
            if lp:
                v = filt(v, "lowpass", lp)
            add(voc, stereo(v, 0.35 if st % 2 else -0.35), b + st * J_STEP)

    # intro (calendrier) : accroche filtrée qui s'ouvre, chops lointains, montée
    for i, b in enumerate((0.0, 2.0 - 1e-9)):
        hook(b if b > 0 else 0.0, i, 0.7, 900 + 1800 * i)
    chops(1.0, CHORDS[0][0], 0.35, 2000)
    for i in range(8):
        add(drums, clap(0.25 + 0.09 * i), 2.0 + i * 0.125)
    add(drums, reverb(sweep_noise(1.4, 400, 7000, lambda x: x**1.5) * env_peak(1.4, 0.97, 2, 1) * 0.4, 0.3), OPEN - 1.4)

    def section(s0, s1, kind):
        b = s0
        bar_i = 0
        prev = None
        while b < s1 - 1e-6:
            notes, root = chord_at(b)
            bl = min(BAR, s1 - b)
            full = kind in ("b", "drop")
            # accords
            if kind == "drop":
                add(harm, supersaw([n + 12 for n in notes], bl, 8000, 1.0), b)
            elif kind in ("break", "soft"):
                add(harm, pad(notes, bl + 0.3, 1200, 0.8), b)
            else:
                for off in (0, 3, 6, 10, 12):
                    add(harm, stab([n + 12 for n in notes], 0.18, 6000, 0.8), b + off * J_STEP)
            # mélodie + chops
            if kind in ("a", "b", "drop"):
                hook(b, bar_i, 1.0 if kind != "a" else 0.85)
                if kind == "drop":
                    hook(b, bar_i, 0.5, None, 12)
            elif kind == "break":
                hook(b, bar_i, 0.6, 1500)
            if kind in ("b", "drop"):
                chops(b, notes, 0.9 if kind == "drop" else 0.75)
            elif kind == "soft":
                chops(b, notes, 0.4, 1600)
            # batterie
            if kind in ("a", "b", "drop"):
                pat = J_KICKS[bar_i % 4] if full else [0, 4, 8, 12]
                for j, st in enumerate(pat):
                    tb = b + st * J_STEP
                    k_at(tb, 1.0)
                    nxt = pat[j + 1] if j + 1 < len(pat) else 16
                    m8 = root + (12 if kind == "drop" and j % 3 == 2 else 0)
                    add(low, eight08(m8, (nxt - st) * J_STEP, prev if prev is not None and prev != m8 else None, 0.85), tb)
                    prev = m8
                for st in (4, 12):
                    add(drums, clap(1.1), b + st * J_STEP)
                if full and bar_i % 2 == 1:
                    add(drums, clap(0.7), b + 15 * J_STEP)
                for st in range(16):
                    roll = full and st == 14 and bar_i % 2 == 0
                    if roll:
                        for r in range(3):
                            add(drums, stereo(trap_hat(0.6 + 0.2 * r), 0.15), b + st * J_STEP + r * J_STEP * 2 / 3)
                    elif st != 15 or not roll:
                        add(drums, stereo(trap_hat(1.0 if st % 4 == 2 else 0.55), -0.1), b + st * J_STEP)
            elif kind == "break":
                k_at(b, 0.7)
                add(low, filt(eight08(root, bl, None, 0.6), "lowpass", 200), b)
            b += BAR
            bar_i += 1

    section(OPEN, 11.0, "a")
    section(11.0, 17.0, "b")
    # montée : basse coupée, accroche filtrée, claps qui accélèrent
    hook(17.0, 0, 0.8, 2500)
    hook(18.0, 1, 0.9, 5000)
    t = 17.0
    while t < WALL - 0.12:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.5 else 0.0625
        add(drums, clap(0.35 + 0.65 * (t - 17.0) / 1.9), t)
        t += rate
    add(drums, reverb(sweep_noise(1.9, 300, 9000, lambda x: x**1.6) * env_peak(1.9, 0.97, 2.2, 1) * 0.55, 0.3), 17.0)
    add(voc, reverb(vox(CHORDS[0][0][2] + 24, 0.5, "ee", 0.9), 0.4), 18.4)

    section(WALL, FINAL, "drop")
    add(drums, crash(), WALL)
    add(drums, boom(1.1), WALL)
    section(FINAL, CLOSE, "break")
    section(CLOSE, YEARVIEW, "soft")
    add(drums, reverb(sweep_noise(0.9, 500, 8000, lambda x: x**2) * env_peak(0.9, 0.98, 2.5, 1) * 0.45, 0.3), YEARVIEW - 0.9)

    # « 2027 » : impact, accord plein, accroche une dernière fois, puis tout s'éteint
    notes, root = CHORDS[0]
    add(drums, crash(), YEARVIEW)
    add(drums, boom(1.0), YEARVIEW)
    k_at(YEARVIEW, 1.1)
    for st in (4, 8, 10):
        k_at(YEARVIEW + st * J_STEP, 0.9)
    add(drums, clap(1.0), YEARVIEW + 4 * J_STEP)
    tail = END - YEARVIEW
    fade_t = np.clip(1 - (tl(tail) - 0.8) / 1.6, 0, 1)
    add(low, eight08(root, tail, None, 0.9) * fade_t, YEARVIEW)
    add(harm, supersaw([n + 12 for n in notes], tail, 5000, 0.9) * (fade_t**1.5)[:, None], YEARVIEW)
    hook(YEARVIEW, 0, 0.9)
    chops(YEARVIEW, notes, 0.8)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.2))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.5 * np.exp(-(tt[i:j] - k) / 0.07))
    harm *= duck[:, None]
    lead *= (0.75 + 0.25 * duck)[:, None]

    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.12
    mix = (drums * 0.95 + low * 0.95 + reverb(harm, 0.25) + reverb(lead, 0.22) * 1.1 + reverb(voc, 0.3) * 0.6) * lift[:, None]
    return np.tanh(mix * 1.1)


# ---------------------------------------------------------------- effets « tape / vinyle »
def crackle(dur, density=18, level=1.0):
    """Craquements de vinyle discrets."""
    n = np.zeros(secs(dur))
    idx = rng.integers(0, len(n), int(dur * density))
    n[idx] = rng.standard_normal(len(idx)) * rng.random(len(idx)) ** 3
    n = filt(n, "bp", (800, 7000)) * 3 + filt(noise(dur), "bp", (1500, 6000)) * 0.004
    return n * level


def wobble(x, depth=0.0025, rate=0.45):
    """Léger pleurage de cassette (vibrato lent) sur un bus stéréo."""
    t = np.arange(len(x)) / SR
    d = (depth * (1 + np.sin(2 * np.pi * rate * t)) + 0.6 * depth * (1 + np.sin(2 * np.pi * 1.7 * rate * t + 1))) * SR
    pos = np.arange(len(x)) - d
    out = np.empty_like(x)
    for c in range(x.shape[1]):
        out[:, c] = np.interp(pos, np.arange(len(x)), x[:, c], left=0)
    return out


def echo(x, time=0.375, fb=0.35, n=4, lp=3500):
    out = x.copy()
    tap = x
    for i in range(1, n + 1):
        tap = filt(tap, "lowpass", lp) * fb
        sh = secs(time * i)
        if sh >= len(x):
            break
        side = tap[:-sh] if sh else tap
        if side.ndim == 2:
            side = side[:, ::-1] if i % 2 else side
        out[sh:] += side
    return out


def epiano(notes, dur, level=1.0, lp=3500):
    """Piano électrique chaud (FM douce)."""
    t = tl(dur)
    out = np.zeros_like(t)
    for m in notes:
        f = mtof(m)
        I = 1.2 * np.exp(-t * 3)
        out += np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t)) * np.exp(-t * 1.2)
        out += 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    out = filt(out, "lowpass", lp)
    return out * np.minimum(1, t / 0.005) * np.clip((dur - t) / 0.1, 0, 1) * 0.09 * level


def sub(m, dur, level=1.0):
    t = tl(dur)
    v = np.sin(2 * np.pi * mtof(m) * t)
    return np.tanh(v * 1.6) * np.minimum(1, t / 0.006) * np.clip((dur - t) / 0.04, 0, 1) * 0.42 * level


# ---------------------------------------------------------------- version « Insta 22 ans » : UK garage / house émotionnelle
# 120 BPM, la mineur avec septièmes (Am7 - Fmaj7 - Cmaj7 - G6) : accords de piano chauds
# qui « pompent », batterie 2-step chaloupée, vocal chops découpés en rafales, sub, craquements de vinyle.
G_CHORDS = [
    ([57, 60, 64, 67, 72], 33),  # Am7 (add 9 haut)
    ([53, 57, 60, 64, 69], 29),  # Fmaj7
    ([48, 55, 59, 64, 67], 36),  # Cmaj7
    ([55, 59, 62, 64, 71], 31),  # G6
]
SWING = 0.035  # retard des doubles croches paires (chaloupé garage)
# chops : (pas, degré, voyelle, durée en pas) ; rafales = répétitions sur le même pas
G_CHOPS = [(0, 4, "oh", 2), (3, 3, "ah", 1), (6, 4, "ee", 1), (7, 4, "ee", 1), (10, 2, "oh", 2), (13, 3, "ah", 1), (14, 4, "ee", 2)]


def g_chord_at(t):
    return G_CHORDS[int(np.floor((t + 1e-6 - OPEN) / BAR)) % 4]


def music_garage():
    N = secs(END)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))
    keys = np.zeros((N, 2))
    voc = np.zeros((N, 2))
    kicks = []
    S = BEAT / 4

    def sw(st):
        return st * S + (SWING if st % 2 else 0)

    def k_at(tb, lvl=1.0):
        add(drums, kick(lvl), tb)
        kicks.append(tb)

    def chops(b, notes, lvl, lp=None, bar_i=0):
        for st, deg, vw, d in G_CHOPS:
            m = notes[deg % len(notes)] + 12
            v = vox(m, d * S * 0.9, vw, lvl)
            if lp:
                v = filt(v, "lowpass", lp)
            add(voc, stereo(v, -0.3 if st % 4 < 2 else 0.3), b + sw(st))
        if bar_i % 2 == 1:  # rafale en fin de mesure
            for r in range(4):
                add(voc, stereo(vox(notes[4] + 12, S * 0.45, "ee", lvl * (0.6 + 0.1 * r)), 0.0), b + 3 * BEAT + r * S / 1)

    def keys_bar(b, notes, bl, lvl, lp):
        # accords posés + relances syncopées
        add(keys, stereo(epiano(notes, bl + 0.2, lvl, lp), -0.1), b)
        for st in (6, 11):
            add(keys, stereo(epiano(notes[1:], 0.5, lvl * 0.55, lp), 0.15), b + sw(st))

    # intro : piano filtré + craquements, un chop lointain, montée
    notes = G_CHORDS[0][0]
    add(keys, stereo(filt(epiano(notes, 2.2, 1.0, 1200), "lowpass", 1200), 0), 0.0)
    add(keys, stereo(filt(epiano(G_CHORDS[3][0], 1.2, 0.9, 1600), "lowpass", 1600), 0), 2.0)
    add(voc, reverb(filt(vox(notes[4] + 12, 0.4, "oh", 0.6), "lowpass", 1800), 0.5), 0.6)
    add(voc, reverb(filt(vox(notes[3] + 12, 0.3, "ah", 0.5), "lowpass", 2000), 0.5), 1.35)
    add(drums, reverb(sweep_noise(1.3, 500, 7000, lambda x: x**1.6) * env_peak(1.3, 0.97, 2, 1) * 0.35, 0.3), OPEN - 1.3)
    for i in range(4):
        add(drums, rim(0.5 + 0.12 * i), 2.5 + i * S * 2)

    def section(s0, s1, kind):
        b = s0
        bar_i = 0
        while b < s1 - 1e-6:
            notes, root = g_chord_at(b)
            bl = min(BAR, s1 - b)
            lp = {"a": 2600, "b": 3500, "drop": 6000, "break": 1100, "soft": 1500}[kind]
            keys_bar(b, notes, bl, 1.0 if kind != "soft" else 0.8, lp)
            if kind == "drop":
                add(keys, pad([n + 12 for n in notes[1:4]], bl, 3500, 0.9), b)
            if kind in ("b", "drop"):
                chops(b, notes, 0.85 if kind == "drop" else 0.7, None, bar_i)
            elif kind in ("break", "soft"):
                chops(b, notes, 0.45, 1600, 0)
            if kind in ("a", "b", "drop"):
                # 2-step : grosse caisse décalée ; drop : quatre temps
                kpat = [0, 4, 8, 12] if kind == "drop" else ([0, 10] if bar_i % 2 == 0 else [0, 7, 10])
                for st in kpat:
                    k_at(b + sw(st), 1.0)
                # sub sur les grosses caisses (garage) ou en croches (drop)
                spat = [0, 3, 6, 10, 14] if kind == "drop" else kpat + [14]
                for j, st in enumerate(spat):
                    nxt = spat[j + 1] if j + 1 < len(spat) else 16
                    add(low, sub(root + (12 if kind == "drop" and j == 3 else 0), (nxt - st) * S * 0.9, 0.9), b + sw(st))
                for st in (4, 12):
                    add(drums, clap(0.9), b + sw(st))
                    add(drums, snare(0.35), b + sw(st))
                add(drums, rim(0.45), b + sw(15 if bar_i % 2 else 7))
                for st in range(16):
                    if st % 2 == 1 or kind != "a":
                        lvl = 0.9 if st % 4 == 2 else 0.45
                        add(drums, stereo(hat(False, lvl), 0.2 if st % 2 else -0.2), b + sw(st))
                    add(drums, stereo(shaker(0.5 if st % 2 else 0.25), 0.4), b + sw(st))
                if kind != "a":
                    add(drums, hat(True, 0.4), b + sw(10))
            elif kind == "break":
                k_at(b, 0.6)
                add(low, filt(sub(root, bl, 0.6), "lowpass", 150), b)
            b += BAR
            bar_i += 1

    section(OPEN, 11.0, "a")
    section(11.0, 17.0, "b")
    # montée : sub coupé, chops filtrés qui s'ouvrent, caisse claire qui accélère, puis silence avant le drop
    for b, idx in ((17.0, 2), (18.0, 3)):
        add(keys, stereo(filt(epiano(G_CHORDS[idx][0], 1.0, 1.0, 2500), "highpass", 300), 0), b)
    t = 17.0
    while t < WALL - 0.3:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.4 else 0.0625
        add(drums, snare(0.25 + 0.65 * (t - 17.0) / 1.7), t)
        t += rate
    for r in range(8):
        add(voc, stereo(filt(vox(G_CHORDS[0][0][4] + 12, S * 0.45, "ee", 0.5 + 0.06 * r), "lowpass", 1500 + 700 * r), 0), 17.5 + r * S * 2)
    add(drums, reverb(sweep_noise(1.6, 300, 9000, lambda x: x**1.7) * env_peak(1.6, 0.97, 2.2, 1) * 0.5, 0.3), 17.1)
    add(voc, reverb(vox(G_CHORDS[0][0][4] + 12, 0.35, "oh", 0.9), 0.5), WALL - 0.35)

    section(WALL, FINAL, "drop")
    add(drums, crash(), WALL)
    add(drums, boom(1.0), WALL)
    section(FINAL, CLOSE, "break")
    section(CLOSE, YEARVIEW, "soft")
    add(drums, reverb(sweep_noise(0.9, 500, 8000, lambda x: x**2) * env_peak(0.9, 0.98, 2.5, 1) * 0.4, 0.3), YEARVIEW - 0.9)

    # « 2027 » : accord ouvert, dernier chop, sub long, puis piano seul qui s'éteint
    notes, root = G_CHORDS[0]
    add(drums, crash(), YEARVIEW)
    add(drums, boom(0.9), YEARVIEW)
    k_at(YEARVIEW, 1.05)
    tail = END - YEARVIEW
    f = np.clip(1 - (tl(tail) - 0.9) / 1.6, 0, 1)
    add(keys, stereo(epiano(notes + [notes[2] + 12], tail, 1.3, 4500) * f, 0), YEARVIEW)
    add(keys, pad([n + 12 for n in notes[1:4]], tail, 3000, 0.9) * (f**1.5)[:, None], YEARVIEW)
    add(low, sub(root, tail, 0.9) * f, YEARVIEW)
    chops(YEARVIEW, notes, 0.8, None, 0)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.4))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.55 * np.exp(-(tt[i:j] - k) / 0.12))
    keys = wobble(keys) * duck[:, None]
    voc = echo(voc, 0.375, 0.3, 3) * (0.75 + 0.25 * duck)[:, None]
    vinyl = stereo(crackle(END, 14, 0.5))
    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.1
    mix = (drums * 0.85 + low + reverb(keys, 0.3) * 1.2 + reverb(voc, 0.3) * 0.75) * lift[:, None] + vinyl
    return np.tanh(mix * 1.1)


# ---------------------------------------------------------------- version « dreamy » : chill / bedroom pop, demi-tempo
def music_dreamy():
    N = secs(END)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))
    keys = np.zeros((N, 2))
    arp = np.zeros((N, 2))
    S = BEAT / 4
    kicks = []

    def k_at(tb, lvl=0.8):
        add(drums, filt(kick(lvl), "lowpass", 2500), tb)
        kicks.append(tb)

    def bar(b, kind, bar_i):
        notes, root = g_chord_at(b) if b >= OPEN else G_CHORDS[0]
        lp = {"intro": 1400, "a": 2400, "b": 3200, "drop": 5000, "break": 1200, "soft": 1500}[kind]
        add(keys, pad(notes[:4], BAR + 0.4, lp, 1.1), b)
        add(keys, stereo(epiano(notes, BAR, 0.8, lp), 0), b)
        if kind != "intro":
            seq = [notes[0] + 12, notes[2] + 12, notes[4], notes[3] + 12, notes[1] + 12, notes[4] + 12, notes[2] + 12, notes[3] + 12]
            for i, m in enumerate(seq):
                v = pluck(m, 0.5, 0.9 if kind != "drop" else 1.4) * (0.55 if kind in ("break", "soft") else 0.8)
                add(arp, stereo(filt(v, "lowpass", lp + 1500), -0.4 if i % 2 else 0.4), b + i * BEAT / 2)
        if kind in ("a", "b", "drop"):
            # demi-tempo : grosse caisse 1 et 3+, caisse claire sur le 3e temps
            for st in ([0, 10] if kind != "drop" else [0, 6, 10]):
                k_at(b + st * S)
            add(drums, reverb(snare(0.6), 0.35), b + 8 * S)
            add(drums, reverb(clap(0.4), 0.35), b + 8 * S)
            for st in range(0, 16, 2 if kind == "a" else 1):
                add(drums, stereo(hat(False, 0.5 if st % 4 == 0 else 0.3), 0.25), b + st * S)
            add(low, sub(root, 1.4, 0.8), b)
            add(low, sub(root, 0.6, 0.6), b + 10 * S)

    bar(0.0, "intro", 0)
    bar(2.0 - 1e-6, "intro", 1)
    add(drums, reverb(sweep_noise(1.3, 400, 6000, lambda x: x**1.6) * env_peak(1.3, 0.97, 2, 1) * 0.3, 0.4), OPEN - 1.3)
    for b0, b1, kind in ((OPEN, 11.0, "a"), (11.0, 17.0, "b"), (17.0, WALL, "break"), (WALL, FINAL, "drop"), (FINAL, CLOSE, "break"), (CLOSE, YEARVIEW, "soft")):
        b = b0
        i = 0
        while b < b1 - 1e-6:
            bar(b, kind, i)
            b += BAR
            i += 1
    add(drums, reverb(sweep_noise(1.8, 300, 7000, lambda x: x**1.8) * env_peak(1.8, 0.97, 2.2, 1) * 0.45, 0.35), WALL - 1.8)
    add(drums, crash(), WALL)
    notes, root = G_CHORDS[0]
    tail = END - YEARVIEW
    f = np.clip(1 - (tl(tail) - 0.9) / 1.6, 0, 1)
    add(drums, crash(), YEARVIEW)
    k_at(YEARVIEW, 0.9)
    add(keys, pad(notes, tail, 2500, 1.2) * (f**1.4)[:, None], YEARVIEW)
    add(keys, stereo(epiano(notes + [notes[2] + 12], tail, 1.2, 4000) * f, 0), YEARVIEW)
    add(low, sub(root, tail, 0.8) * f, YEARVIEW)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.4))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.35 * np.exp(-(tt[i:j] - k) / 0.12))
    keys = wobble(keys, 0.004, 0.35) * duck[:, None]
    arp = echo(wobble(arp, 0.003, 0.35), 0.375, 0.4, 4)
    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.1
    mix = (drums * 0.8 + low + reverb(keys, 0.4) * 1.3 + reverb(arp, 0.35) * 0.9) * lift[:, None] + stereo(crackle(END, 20, 0.7))
    return np.tanh(mix * 1.05)


# ---------------------------------------------------------------- version « rap Insta » : trap mélodique / pluggnb
# 120 BPM, accords rêveurs avec septièmes (Am7 - Fmaj7 - Cmaj7 - G6), 808 qui glisse, charlestons en rafales,
# claps secs, mélodie de synthé doux avec écho, ad-libs en vocal chops, souffle cassette.
P_MEL = [
    [(0, 76), (2, 79), (4, 81), (7, 79), (8, 76), (11, 74), (12, 76), (14, 72)],
    [(0, 74), (2, 76), (4, 79), (7, 81), (8, 84), (10, 81), (12, 79), (14, 76)],
]
P_KICKS = [[0, 7, 10], [0, 3, 10, 14], [0, 7, 11], [0, 6, 10, 13]]


def soft_lead(m, dur, level=1.0):
    """Synthé doux (carré filtré + sinus), typique du trap mélodique."""
    t = tl(dur)
    f = mtof(m) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / 0.2))
    ph = 2 * np.pi * np.cumsum(f) / SR
    v = np.sin(ph) + 0.3 * np.sin(3 * ph) / 3 + 0.15 * np.sin(5 * ph) / 5
    a = np.minimum(1, t / 0.01) * np.exp(-t * 2.2) * np.clip((dur - t) / 0.05, 0, 1)
    return v * a * 0.16 * level


def music_rap_insta():
    N = secs(END)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))
    keys = np.zeros((N, 2))
    lead = np.zeros((N, 2))
    voc = np.zeros((N, 2))
    kicks = []
    S = BEAT / 4

    def k_at(tb, lvl=1.0):
        add(drums, kick(lvl), tb)
        kicks.append(tb)

    def melody(b, bar_i, lvl, lp=None, octave=0):
        for st, m in P_MEL[bar_i % 2]:
            v = soft_lead(m + octave, 0.45, lvl)
            if lp:
                v = filt(v, "lowpass", lp)
            add(lead, stereo(v, -0.15 if st % 4 else 0.15), b + st * S)

    def adlib(b, notes, lvl):
        # petits « eh » / « oh » aigus en fin de mesure, comme des ad-libs
        add(voc, stereo(vox(notes[4] + 12, 0.14, "ee", lvl), 0.4), b + 14 * S)
        add(voc, stereo(vox(notes[3] + 12, 0.2, "oh", lvl * 0.8), -0.4), b + 15 * S)

    # intro (calendrier) : piano électrique filtré, mélodie lointaine, vinyle, rafale de charlestons
    add(keys, stereo(filt(epiano(G_CHORDS[0][0], 2.1, 1.0, 1300), "lowpass", 1300), 0), 0.0)
    add(keys, stereo(filt(epiano(G_CHORDS[3][0], 1.1, 1.0, 1700), "lowpass", 1700), 0), 2.0)
    melody(0.0, 0, 0.6, 1500)
    add(drums, reverb(sweep_noise(1.3, 400, 7000, lambda x: x**1.6) * env_peak(1.3, 0.97, 2, 1) * 0.35, 0.3), OPEN - 1.3)
    for i in range(12):
        add(drums, trap_hat(0.3 + 0.06 * i), OPEN - 0.75 + i * 0.0625)

    def section(s0, s1, kind):
        b = s0
        bar_i = 0
        prev = None
        while b < s1 - 1e-6:
            notes, root = g_chord_at(b)
            bl = min(BAR, s1 - b)
            lp = {"a": 2800, "b": 3800, "drop": 6000, "break": 1100, "soft": 1500}[kind]
            add(keys, stereo(epiano(notes, bl + 0.2, 1.0 if kind != "soft" else 0.8, lp), 0), b)
            if kind == "drop":
                add(keys, pad([n + 12 for n in notes[1:4]], bl, 3000, 0.8), b)
            if kind in ("a", "b", "drop"):
                melody(b, bar_i, 0.85 if kind == "a" else 1.0)
                if kind == "drop":
                    melody(b, bar_i, 0.4, None, 12)
            elif kind == "break":
                melody(b, bar_i, 0.6, 1400)
            if kind in ("b", "drop") and bar_i % 2 == 1:
                adlib(b, notes, 0.7)
            if kind in ("a", "b", "drop"):
                pat = P_KICKS[bar_i % 4]
                for j, st in enumerate(pat):
                    tb = b + st * S
                    k_at(tb)
                    nxt = pat[j + 1] if j + 1 < len(pat) else 16
                    m8 = root + (12 if kind == "drop" and j == len(pat) - 1 else 0)
                    glide = prev if prev is not None and prev != m8 else None
                    add(low, eight08(m8, (nxt - st) * S, glide, 1.0), tb)
                    prev = m8
                for st in (4, 12):
                    add(drums, clap(1.05), b + st * S)
                    add(drums, rim(0.4), b + st * S)
                for beat in range(4):
                    tb = b + beat * BEAT
                    roll = (kind != "a" and beat in (1, 3)) or (kind == "a" and beat == 3 and bar_i % 2 == 1)
                    if roll:
                        div = 6 if (bar_i + beat) % 2 else 8
                        for r in range(div):
                            add(drums, stereo(trap_hat(0.5 + 0.5 * r / div), 0.15), tb + r * BEAT / div)
                    else:
                        sub_ = 2 if kind == "a" else 4
                        for r in range(sub_):
                            add(drums, stereo(trap_hat(1.0 if r == 0 else 0.55), -0.1), tb + r * BEAT / sub_)
                if kind != "a":
                    add(drums, hat(True, 0.35), b + 14 * S)
            elif kind == "break":
                k_at(b, 0.6)
                add(low, filt(eight08(root, bl, None, 0.6), "lowpass", 200), b)
            b += BAR
            bar_i += 1

    section(OPEN, 11.0, "a")
    section(11.0, 17.0, "b")
    # montée : 808 coupée, mélodie filtrée, charlestons et caisse claire qui accélèrent, petit silence, drop
    melody(17.0, 0, 0.8, 2500)
    melody(18.0, 1, 0.9, 4500)
    for b, idx in ((17.0, 2), (18.0, 3)):
        add(keys, stereo(filt(epiano(G_CHORDS[idx][0], 1.0, 1.0, 3000), "highpass", 300), 0), b)
    t = 17.0
    while t < WALL - 0.25:
        rate = 0.125 if t < 18.0 else 0.0625 if t < 18.5 else 0.04167
        add(drums, trap_hat(0.5 + 0.5 * (t - 17) / 1.75), t)
        t += rate
    t = 17.5
    while t < WALL - 0.25:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.5 else 0.0625
        add(drums, snare(0.3 + 0.7 * (t - 17.5) / 1.25), t)
        t += rate
    add(drums, reverb(sweep_noise(1.8, 300, 9000, lambda x: x**1.6) * env_peak(1.8, 0.97, 2.2, 1) * 0.5, 0.3), 17.0)
    add(voc, reverb(vox(G_CHORDS[0][0][4] + 12, 0.25, "ee", 1.0), 0.45), WALL - 0.25)

    section(WALL, FINAL, "drop")
    add(drums, crash(), WALL)
    add(drums, boom(1.1), WALL)
    section(FINAL, CLOSE, "break")
    section(CLOSE, YEARVIEW, "soft")
    add(drums, reverb(sweep_noise(0.9, 500, 8000, lambda x: x**2) * env_peak(0.9, 0.98, 2.5, 1) * 0.4, 0.3), YEARVIEW - 0.9)

    # « 2027 » : 808 longue, crash, mélodie une dernière fois, puis tout s'éteint
    notes, root = G_CHORDS[0]
    add(drums, crash(), YEARVIEW)
    add(drums, boom(0.9), YEARVIEW)
    k_at(YEARVIEW, 1.1)
    add(drums, clap(0.9), YEARVIEW + BEAT)
    tail = END - YEARVIEW
    f = np.clip(1 - (tl(tail) - 1.0) / 1.5, 0, 1)
    add(low, eight08(root, tail, None, 1.0) * f, YEARVIEW)
    add(keys, stereo(epiano(notes + [notes[2] + 12], tail, 1.2, 4500) * f, 0), YEARVIEW)
    melody(YEARVIEW, 0, 0.9)
    adlib(YEARVIEW, notes, 0.6)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.25))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.35 * np.exp(-(tt[i:j] - k) / 0.08))
    keys = wobble(keys, 0.0025, 0.4) * duck[:, None]
    lead = echo(lead, 0.375, 0.32, 3) * duck[:, None]
    voc = echo(voc, 0.25, 0.3, 3)
    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.1
    mix = (drums * 0.9 + low + reverb(keys, 0.3) + reverb(lead, 0.25) * 1.1 + reverb(voc, 0.35) * 0.6) * lift[:, None] + stereo(crackle(END, 12, 0.4))
    return np.tanh(mix * 1.1)


# ---------------------------------------------------------------- version « cinématique moderne »
# 120 BPM, la mineur (Am - F - C - G). Pas d'orchestre ni de chœurs : une pulsation de synthé en doubles croches
# qui s'ouvre peu à peu, un tic-tac d'horloge sur le calendrier, des impacts graves, une batterie hybride
# (grosse caisse, claps larges, toms), des nappes larges sur le mur de photos.
C_CHORDS = [
    ([45, 57, 60, 64], 33),  # Am
    ([41, 57, 60, 65], 29),  # F
    ([48, 55, 60, 64], 36),  # C
    ([43, 55, 59, 62], 31),  # G
]


def c_chord_at(t):
    return C_CHORDS[int(np.floor((t + 1e-6 - OPEN) / BAR)) % 4]


def osc_pulse(m, dur, cutoff, level=1.0):
    """Note courte de synthé en dents de scie, filtrée (ostinato)."""
    t = tl(dur)
    v = saw(mtof(m), t, nh=min(30, int(9000 / mtof(m))))
    v = filt(v, "lowpass", cutoff)
    return v * np.minimum(1, t / 0.003) * np.exp(-t * 14) * 0.35 * level


def tom(f0=110, level=1.0):
    t = tl(0.6)
    f = f0 * (1 + 0.6 * np.exp(-t * 18))
    v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) + filt(noise(0.6), "lowpass", 900) * np.exp(-t * 25) * 0.4
    return v * 0.55 * level


def hit(level=1.0):
    """Impact grave moderne : sub qui tombe + corps + souffle, avec réverbe."""
    t = tl(3.0)
    f = 30 + 70 * np.exp(-t * 5)
    s_ = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.3)
    body = filt(noise(3.0), "lowpass", 600) * np.exp(-t * 4) * 0.5
    air = filt(noise(3.0), "highpass", 3000) * np.exp(-t * 3) * 0.12
    return reverb((s_ + body + air) * 0.9 * level, 0.35)


def reverse_swell(dur, notes, level=1.0):
    """Nappe inversée qui monte jusqu'à un point d'impact."""
    x = pad(notes, dur, 3000, 1.6)
    x = reverb(x, 0.6)[::-1].copy()
    return x * level


def music_cine():
    N = secs(END)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))
    ost = np.zeros((N, 2))
    wide = np.zeros((N, 2))
    fx = np.zeros((N, 2))
    kicks = []
    S = BEAT / 4

    def k_at(tb, lvl=1.0):
        add(drums, kick(lvl), tb)
        kicks.append(tb)

    def ostinato(b, notes, bl, cutoff, lvl, octave=0, rate=1):
        # motif en doubles croches : fondamentale, quinte, octave, tierce…
        pat = [0, 0, 2, 0, 3, 0, 2, 1]
        step = S / rate
        n = int(round(bl / step))
        for i in range(n):
            m = notes[[1, 1, 2, 1, 3, 1, 2, 1][i % 8]] + octave
            acc = 1.0 if i % 4 == 0 else 0.7
            add(ost, stereo(osc_pulse(m, step * 0.95, cutoff, lvl * acc), -0.25 if i % 2 else 0.25), b + i * step)

    # --- intro (calendrier) : drone grave, tic-tac d'horloge qui s'accélère avec le défilement, nappe inversée, impact
    notes, root = C_CHORDS[0]
    drone = pad([root, root + 7, root + 12], OPEN + 0.5, 500, 1.4) * np.linspace(0.3, 1, secs(OPEN + 0.5))[:, None]
    add(wide, drone, 0.0)
    add(low, sub(root, OPEN, 0.5) * np.linspace(0, 1, secs(OPEN)), 0.0)
    t = 0.2
    i = 0
    while t < OPEN - 0.05:
        add(fx, stereo(tick() * (1.4 if i % 4 == 0 else 0.9), 0.2 if i % 2 else -0.2), t)
        rate = 0.5 if t < 1.0 else 0.25 if t < 2.0 else 0.125 if t < 2.5 else 0.0625
        t += rate
        i += 1
    for k in range(int((OPEN - 1.0) / S)):  # pulsation filtrée qui s'ouvre
        tb = 1.0 + k * S
        cutoff = 300 + 2200 * ((tb - 1.0) / (OPEN - 1.0)) ** 2
        add(ost, stereo(osc_pulse(notes[1], S * 0.9, cutoff, 0.7 if k % 4 else 1.0), 0), tb)
    add(wide, reverse_swell(1.6, [n + 12 for n in notes[1:]], 0.9), OPEN - 1.6)
    add(fx, reverb(sweep_noise(1.2, 300, 8000, lambda x: x**1.8) * env_peak(1.2, 0.98, 2.2, 1) * 0.4, 0.3), OPEN - 1.2)

    add(drums, hit(1.2), OPEN)
    add(drums, crash(), OPEN)

    def section(s0, s1, kind):
        b = s0
        bar_i = 0
        while b < s1 - 1e-6:
            notes, root = c_chord_at(b)
            bl = min(BAR, s1 - b)
            frac = (b - s0) / max(1e-6, s1 - s0)
            if kind == "a":
                ostinato(b, notes, bl, 1600 + 2200 * frac, 0.95)
                add(wide, pad(notes[1:], bl, 1400, 0.9), b)
            elif kind == "b":
                ostinato(b, notes, bl, 2500 + 2000 * frac, 1.0)
                ostinato(b, notes, bl, 1800, 0.45, -12)
                add(wide, pad(notes[1:], bl, 2200, 1.0), b)
            elif kind == "drop":
                ostinato(b, notes, bl, 5500, 1.0)
                ostinato(b, notes, bl, 2500, 0.5, 12)
                add(wide, supersaw([n + 12 for n in notes[1:]] + notes[1:], bl, 7000, 1.1), b)
            elif kind == "break":
                ostinato(b, notes, bl, 900, 0.55)
                add(wide, pad(notes[1:], bl + 0.4, 1200, 1.0), b)
                add(wide, stereo(epiano([notes[3] + 12], bl, 1.2, 3000), 0), b)
                add(wide, stereo(epiano([notes[2] + 12], bl - BEAT, 0.9, 3000), 0.2), b + 2 * BEAT)
            elif kind == "soft":
                ostinato(b, notes, bl, 1200 + 2500 * frac, 0.75)
                add(wide, pad(notes[1:], bl, 1300, 0.9), b)
            # basse / sub
            if kind in ("a", "b", "drop"):
                for st in (0, 6, 8, 14) if kind != "a" else (0, 6, 8, 14):
                    add(low, sub(root + 12 if root < 40 else root, S * (6 if st in (0, 8) else 2) * 0.95, 0.9), b + st * S)
            elif kind in ("break", "soft"):
                add(low, sub(root + 12 if root < 40 else root, bl, 0.5), b)
            # batterie hybride, plus dense à chaque partie
            if kind in ("a", "b", "drop"):
                kp = {"a": [0, 6, 8, 11], "b": [0, 3, 6, 8, 10, 14], "drop": [0, 4, 8, 10, 12, 14]}[kind]
                for st in kp:
                    k_at(b + st * S, 1.0 if st % 4 == 0 else 0.85)
                for st in (4, 12):
                    add(drums, reverb(clap(1.1), 0.3), b + st * S)
                    add(drums, snare(0.55), b + st * S)
                if kind != "a":
                    add(drums, snare(0.25), b + 7 * S)
                    add(drums, snare(0.3), b + 15 * S)
                for st in range(16):
                    lv = 0.85 if st % 4 == 2 else 0.45 if kind != "a" or st % 2 == 0 else 0
                    if lv:
                        add(drums, stereo(hat(False, lv), 0.2 if st % 2 else -0.2), b + st * S)
                if kind == "drop":
                    for st in (2, 6, 10, 14):
                        add(drums, stereo(hat(True, 0.45), 0.3), b + st * S)
                    for st in range(0, 16, 2):
                        add(drums, stereo(shaker(0.7), -0.4), b + st * S + S / 2)
                if bar_i % 2 == 1 or kind == "drop":  # roulement de toms en fin de mesure
                    for j, f0 in enumerate((180, 150, 120, 95)):
                        add(drums, stereo(tom(f0, 0.9), 0.4 - 0.25 * j), b + (12 + j) * S)
            elif kind in ("break", "soft"):
                # le groove ne s'arrête pas : grosse caisse étouffée en noires, charlestons légers
                if kind == "break" and bar_i == 0:
                    add(drums, hit(0.7), b)
                for i in range(4):
                    k = filt(kick(0.8), "lowpass", 400)
                    add(drums, k, b + i * BEAT)
                    kicks.append(b + i * BEAT)
                    add(drums, stereo(hat(False, 0.35), 0.2), b + i * BEAT + 2 * S)
                if kind == "soft":
                    add(drums, reverb(clap(0.6), 0.4), b + 4 * S)
                    add(drums, reverb(clap(0.6), 0.4), b + 12 * S)
            b += BAR
            bar_i += 1

    section(OPEN, 11.0, "a")
    section(11.0, 17.0, "b")
    # montée : la pulsation passe en triples croches, toms et caisse claire qui accélèrent, coupure, drop
    notes, root = C_CHORDS[2]
    ostinato(17.0, notes, 1.0, 3000, 0.9, 0, 1)
    notes, root = C_CHORDS[3]
    ostinato(18.0, notes, 0.85, 4500, 1.0, 0, 2)
    add(wide, filt(pad(notes[1:], 1.85, 6000, 1.2), "highpass", 400), 17.0)
    t = 17.0
    while t < WALL - 0.15:
        rate = 0.25 if t < 18.0 else 0.125 if t < 18.5 else 0.0625
        g = 0.4 + 0.6 * (t - 17.0) / 1.85
        add(drums, snare(g), t)
        if t < 18.0:
            add(drums, stereo(tom(100, 0.7), 0), t)
        t += rate
    add(fx, reverb(sweep_noise(1.9, 200, 9000, lambda x: x**1.7) * env_peak(1.9, 0.98, 2.2, 1) * 0.55, 0.3), 17.0)
    add(wide, reverse_swell(1.0, [n + 12 for n in C_CHORDS[0][0][1:]], 0.8), WALL - 1.0)

    section(WALL, FINAL, "drop")
    add(drums, hit(1.3), WALL)
    add(drums, crash(), WALL)
    section(FINAL, CLOSE, "break")
    section(CLOSE, YEARVIEW, "soft")
    # le tic-tac revient : on approche de minuit
    t = CLOSE + 0.3
    i = 0
    while t < YEARVIEW - 0.05:
        add(fx, stereo(tick() * (1.3 if i % 2 == 0 else 0.8), 0.2 if i % 2 else -0.2), t)
        t += 0.25 if t < YEARVIEW - 0.8 else 0.125
        i += 1
    add(wide, reverse_swell(1.2, [n + 12 for n in C_CHORDS[0][0][1:]], 0.9), YEARVIEW - 1.2)
    add(fx, reverb(sweep_noise(1.0, 400, 8000, lambda x: x**2) * env_peak(1.0, 0.98, 2.5, 1) * 0.45, 0.3), YEARVIEW - 1.0)

    # « 2027 » : impact, accord large, pulsation une dernière mesure, puis tout s'éteint
    notes, root = C_CHORDS[0]
    add(drums, hit(1.3), YEARVIEW)
    add(drums, crash(), YEARVIEW)
    k_at(YEARVIEW, 1.1)
    tail = END - YEARVIEW
    f = np.clip(1 - (tl(tail) - 0.8) / 1.7, 0, 1)
    add(wide, supersaw([n + 12 for n in notes[1:]] + notes[1:], tail, 5000, 1.0) * (f**1.4)[:, None], YEARVIEW)
    add(low, sub(root + 12, tail, 0.9) * f, YEARVIEW)
    ostinato(YEARVIEW, notes, 1.0, 3500, 0.8)
    for st in (4, 12):
        add(drums, reverb(clap(0.9), 0.4), YEARVIEW + st * S)
    k_at(YEARVIEW + 8 * S, 0.9)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = secs(k)
        j = min(N, i + secs(0.3))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.45 * np.exp(-(tt[i:j] - k) / 0.1))
    wide *= duck[:, None]
    ost = echo(ost, 0.375, 0.25, 2, 4000) * (0.8 + 0.2 * duck)[:, None]
    lift = np.ones(N)
    lift[secs(WALL) : secs(FINAL)] = 1.1
    mix = (drums * 0.9 + low + reverb(ost, 0.2) * 1.0 + reverb(wide, 0.35) * 1.1 + fx * 0.8) * lift[:, None]
    return np.tanh(mix * 1.1)


# ---------------------------------------------------------------- musique du film (50 s)
# 120 BPM, la mineur. Un seul thème, qui revient : au piano dès le début avec une batterie qui s'installe vite,
# en grands accords pour les courses, en grand au drop, puis au piano seul sur la dernière image.
# Les repères suivent STORY dans src/config.ts.
FILM_END = 50.5
THEME = [  # (temps en secondes, note, durée), 4 mesures Am - F - C - G
    (0.0, 76, 1.2), (1.0, 72, 0.7), (1.5, 74, 0.7),
    (2.0, 72, 1.7), (3.5, 69, 0.7),
    (4.0, 67, 1.2), (5.0, 72, 0.7), (5.5, 74, 0.7),
    (6.0, 74, 1.2), (7.0, 71, 1.2),
]


def music_film():
    N = secs(FILM_END)
    drums, low, ost, wide, keys, fx = (np.zeros((N, 2)) for _ in range(6))
    kicks = []
    S = BEAT / 4

    def k_at(tb, lvl=1.0, soft=False):
        add(drums, filt(kick(lvl), "lowpass", 380) if soft else kick(lvl), tb)
        kicks.append((tb, 0.25 if soft else 0.45))

    def theme(s0, dur, level=1.0, inst="piano", octave=0, offset=0.0):
        for (tb, m, d) in THEME:
            at = tb - offset
            if at < -1e-6 or at >= dur - 1e-6:
                continue
            m += octave
            if inst == "piano":
                add(keys, stereo(piano([m], d + 1.4, 3.0 * level, 3200) + piano([m - 12], d + 1.4, 1.3 * level, 1800), 0.08), s0 + at)
            elif inst == "pluck":
                add(keys, stereo(pluck(m, 0.7, 1.3) * 0.42 * level, -0.2), s0 + at)
            else:
                add(keys, stereo(soft_lead(m, d + 0.25, 2.1 * level), 0.0), s0 + at)

    def ostinato(b, notes, bl, cutoff, lvl, octave=0, rate=1):
        step = S / rate
        for i in range(int(round(bl / step))):
            m = notes[[1, 1, 2, 1, 3, 1, 2, 1][i % 8]] + octave
            add(ost, stereo(osc_pulse(m, step * 0.95, cutoff, lvl * (1.0 if i % 4 == 0 else 0.7)), -0.25 if i % 2 else 0.25), b + i * step)

    def ticks(t0, t1, r0=0.5, r1=0.125, lvl=1.0):
        t, i = t0, 0
        while t < t1 - 0.03:
            add(fx, stereo(tick() * lvl * (1.3 if i % 2 == 0 else 0.8), 0.2 if i % 2 else -0.2), t)
            f = (t - t0) / (t1 - t0)
            t += r0 if f < 0.4 else (r0 + r1) / 2 if f < 0.7 else r1
            i += 1

    def riser(at, dur, lvl=0.5):
        add(fx, reverb(sweep_noise(dur, 250, 8500, lambda x: x**1.7) * env_peak(dur, 0.98, 2.3, 1) * lvl, 0.3), at - dur)

    def swell_to(at, dur, notes, lvl=0.8):
        add(wide, reverse_swell(dur, [n + 12 for n in notes[1:]], lvl), at - dur)

    def bars(s0, s1, first=0):
        b, i = s0, 0
        while b < s1 - 1e-6:
            notes, root = C_CHORDS[(first + i) % 4]
            yield b, min(BAR, s1 - b), notes, root, i, (b - s0) / (s1 - s0)
            b += BAR
            i += 1

    def groove(b, bl, kicks_, claps=(4, 12), hats=0.0, ghosts=False, open_hats=False, shake=False, toms=False):
        for st in kicks_:
            if st * S < bl - 1e-6:
                k_at(b + st * S, 1.0 if st % 4 == 0 else 0.85)
        for st in claps:
            if st * S < bl - 1e-6:
                add(drums, reverb(clap(1.0), 0.3), b + st * S)
                add(drums, snare(0.5), b + st * S)
        for st in range(int(round(bl / S))):
            lv = 0.85 if st % 4 == 2 else 0.45
            if hats:
                add(drums, stereo(hat(False, lv * hats), 0.2 if st % 2 else -0.2), b + st * S)
            if open_hats and st % 4 == 2:
                add(drums, stereo(hat(True, 0.42), 0.3), b + st * S)
            if shake and st % 2 == 0:
                add(drums, stereo(shaker(0.65), -0.4), b + st * S + S / 2)
            if ghosts and st in (7, 15):
                add(drums, snare(0.27), b + st * S)
        if toms and bl >= BAR - 1e-6:
            for j, f0 in enumerate((180, 150, 120, 95)):
                add(drums, stereo(tom(f0, 0.85), 0.4 - 0.25 * j), b + (12 + j) * S)

    lowroot = lambda r: r + 12 if r < 40 else r

    # 0 - 3 : calendrier, tic-tac qui s'accélère
    notes, root = C_CHORDS[0]
    add(wide, pad([root, root + 7, root + 12], 3.4, 500, 1.3) * np.linspace(0.3, 1, secs(3.4))[:, None], 0.0)
    ticks(0.2, 3.0, 0.5, 0.0625)
    for k in range(int(2.0 / S)):
        tb = 1.0 + k * S
        add(ost, stereo(osc_pulse(notes[1], S * 0.9, 300 + 1900 * ((tb - 1.0) / 2.0) ** 2, 0.6), 0), tb)
    swell_to(3.0, 1.6, notes, 0.8)

    def calendar(s0, s1, level=1.0, down=False):
        """Passage par le calendrier : la batterie s'efface, tic-tac, puis ça remonte jusqu'au plan suivant."""
        notes, root = C_CHORDS[3]
        ostinato(s0, notes, s1 - s0, 800, 0.6 * level)
        add(wide, pad(notes[1:], s1 - s0 + 0.1, 1000, 1.0 * level), s0)
        if down:
            add(fx, downlifter(1.4) * 0.6, s0)
        ticks(s0 + 0.1, s1, 0.25, 0.125, 0.85)
        riser(s1, 1.3, 0.45)
        swell_to(s1, 1.1, C_CHORDS[0][0], 0.75)

    # 3 - 5,5 : première image et premier passage par le calendrier. Piano, pulsation douce, ça monte
    add(drums, hit(0.9), 3.0)
    theme(3.0, 2.5, 1.0)
    for b, bl, notes, root, i, f in bars(3.0, 5.5):
        ostinato(b, notes, bl, 800 + 1400 * f, 0.65)
        add(wide, pad(notes[1:], bl, 1100, 0.95), b)
        add(low, sub(lowroot(root), bl, 0.5), b)
        for q in range(int(round(bl / BEAT))):
            k_at(b + q * BEAT, 0.85, True)
            add(drums, stereo(hat(False, 0.35), 0.2), b + q * BEAT + 2 * S)
    ticks(4.1, 5.5, 0.25, 0.125, 0.7)
    riser(5.5, 1.3, 0.4)

    # 5,5 - 10,5 : le début d'année. La batterie entre
    add(drums, hit(0.9), 5.5)
    theme(5.5, 5.0, 0.95)
    for b, bl, notes, root, i, f in bars(5.5, 10.5):
        ostinato(b, notes, bl, 1600 + 1800 * f, 0.9)
        add(wide, pad(notes[1:], bl, 1500, 0.9), b)
        for st in (0, 6, 8, 14):
            if st * S < bl:
                add(low, sub(lowroot(root), S * (6 if st == 0 or (st == 8 and bl > 1.5) else 2) * 0.95, 0.85), b + st * S)
        groove(b, bl, [0, 6, 8, 11] if i == 0 else [0, 6, 8, 10, 11], hats=0.8, ghosts=i >= 1, toms=i == 1)
    calendar(10.5, 12.0)

    # 12 - 16 : les courses, le plus serré
    add(drums, hit(1.1), 12.0)
    add(drums, crash() * 0.8, 12.0)
    for b, bl, notes, root, i, f in bars(12.0, 16.0):
        ostinato(b, notes, bl, 3200 + 1500 * f, 1.0)
        ostinato(b, notes, bl, 1800, 0.45, -12)
        add(wide, pad(notes[1:], bl, 2200, 1.0), b)
        for st in (0, 3, 6, 8, 11, 14):
            add(low, sub(lowroot(root), S * 2 * 0.95, 0.9), b + st * S)
        groove(b, bl, [0, 3, 6, 8, 10, 14], hats=1.0, ghosts=True)
    for j in range(8):  # roulement juste avant les grands accords
        add(drums, snare(0.35 + 0.07 * j), 15.5 + j * S / 2)

    # 16 - 19,5 : la ligne d'arrivée. Grands accords
    add(drums, hit(1.2), 16.0)
    add(drums, crash(), 16.0)
    theme(16.0, 3.5, 1.0, "lead", 0, 4.0)
    for b, bl, notes, root, i, f in bars(16.0, 19.5, 2):
        add(wide, supersaw([n + 12 for n in notes[1:]] + notes[1:], bl, 4800, 0.95), b)
        ostinato(b, notes, bl, 3200, 0.75)
        for st in (0, 6, 8):
            add(low, sub(lowroot(root), S * (6 if st == 0 else 2 if st == 6 else 4) * 0.95, 0.85), b + st * S)
        groove(b, bl, [0, 6, 10], hats=0.8, open_hats=i == 1)
    calendar(19.5, 21.0, 1.0, True)

    # 21 - 25,5 : l'été. On respire, puis ça remonte
    add(drums, hit(0.7), 21.0)
    theme(21.0, 4.5, 1.1)
    for b, bl, notes, root, i, f in bars(21.0, 25.5):
        add(wide, pad(notes[1:], bl + 0.3, 1200 + 1200 * f, 1.1), b)
        ostinato(b, notes, bl, 900 + 3200 * f, 0.55 + 0.4 * f)
        add(low, sub(lowroot(root), bl, 0.5), b)
        for q in range(int(round(bl / BEAT))):
            k_at(b + q * BEAT, 0.85, True)
            add(drums, stereo(hat(False, 0.35 + 0.25 * f), 0.2), b + q * BEAT + 2 * S)
            if i >= 1 and q % 2 == 1:
                add(drums, reverb(clap(0.6), 0.4), b + q * BEAT)

    # 25,5 - 27,5 : on suspend tout. Presque rien : le vrai son du vol, une nappe, deux battements, puis le vide
    notes, root = C_CHORDS[3]
    add(wide, filt(pad(notes[1:] + [notes[3] + 12], 1.8, 5000, 1.2), "highpass", 350), 25.5)
    for tb in (25.5, 25.75, 26.5, 26.75):
        k_at(tb, 0.75, True)
    riser(27.35, 1.7, 0.5)
    swell_to(27.35, 1.5, C_CHORDS[0][0], 0.9)

    # 27,5 - 35,5 : le drop. Le thème en grand
    add(drums, hit(1.35), 27.5)
    add(drums, crash(), 27.5)
    add(drums, crash() * 0.8, 31.5)
    theme(27.5, 8.0, 1.25, "lead")
    theme(27.5, 8.0, 0.8, "pluck", 12)
    for b, bl, notes, root, i, f in bars(27.5, 35.5):
        ostinato(b, notes, bl, 5500, 0.95)
        ostinato(b, notes, bl, 2500, 0.4, 12)
        add(wide, supersaw([n + 12 for n in notes[1:]] + notes[1:], bl, 7000, 1.1), b)
        for st in (0, 6, 8, 14):
            add(low, sub(lowroot(root), S * (6 if st in (0, 8) else 2) * 0.95, 0.95), b + st * S)
        groove(b, bl, [0, 4, 8, 12, 14] if i % 2 else [0, 4, 8, 10, 12, 14], hats=1.0, ghosts=True, open_hats=True, shake=True, toms=i in (1, 3))
    calendar(35.5, 37.0, 1.1, True)

    # 37 - 43,5 : l'automne et l'hiver. Le groove repart, puis s'allège
    add(drums, hit(1.0), 37.0)
    add(drums, crash() * 0.6, 37.0)
    theme(37.0, 6.5, 0.95, "pluck")
    for b, bl, notes, root, i, f in bars(37.0, 43.5):
        ostinato(b, notes, bl, 3000 - 1400 * f, 0.85)
        add(wide, pad(notes[1:], bl, 1700 - 400 * f, 1.0), b)
        for st in (0, 6, 8):
            if st * S < bl:
                add(low, sub(lowroot(root), S * (6 if st in (0, 8) else 2) * 0.95 if bl > 1 else S * 2, 0.8), b + st * S)
        groove(b, bl, [0, 6, 8, 11] if i < 2 else [0, 6, 10], hats=0.8 - 0.2 * f, ghosts=i < 2)

    # 43,5 - 47,5 : la dernière image. Le piano seul, puis le tic-tac jusqu'à minuit
    theme(43.5, 4.0, 1.15, "piano", 0, 4.0)
    for b, bl, notes, root, i, f in bars(43.5, 47.5, 2):
        add(wide, pad(notes[1:], bl + 0.6, 1000, 1.1), b)
        add(low, sub(lowroot(root), bl, 0.4), b)
        k_at(b, 0.65, True)
        k_at(b + 0.25, 0.4, True)
    ticks(45.5, 47.5, 0.5, 0.125, 1.0)
    riser(47.5, 1.3, 0.5)
    swell_to(47.5, 1.3, C_CHORDS[0][0], 0.95)

    # 47,5 : 2027. Impact, grand accord majeur (fa), qui s'éteint
    notes, root = C_CHORDS[1]
    add(drums, hit(1.25), 47.5)
    add(drums, crash() * 0.9, 47.5)
    k_at(47.5, 1.1)
    f = np.clip(1 - (tl(3.0) - 0.9) / 1.9, 0, 1)
    add(wide, supersaw([n + 12 for n in notes[1:]] + notes[1:], 3.0, 4500, 1.0) * (f**1.4)[:, None], 47.5)
    add(low, sub(lowroot(root), 3.0, 0.8) * f, 47.5)
    for tb, m in ((47.5, 76), (48.0, 72), (48.5, 81)):
        add(keys, stereo(piano([m, m - 12], 2.0, 2.4, 3500), 0.05), tb)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k, amt in kicks:
        i = secs(k)
        j = min(N, i + secs(0.3))
        duck[i:j] = np.minimum(duck[i:j], 1 - amt * np.exp(-(tt[i:j] - k) / 0.1))
    wide *= duck[:, None]
    ost = echo(ost, 0.375, 0.25, 2, 4000) * (0.8 + 0.2 * duck)[:, None]
    keys = echo(keys, 0.375, 0.28, 3, 3000)
    mix = filt(drums, "highpass", 32) * 0.72 + low * 0.5 + reverb(ost, 0.2) * 1.45 + reverb(wide, 0.35) * 1.7 + reverb(keys, 0.45) * 2.6 + fx * 1.0
    # nuances : les passages calmes restent en dessous, le drop au-dessus
    dyn = np.interp(tt, [0, 3, 5.4, 5.5, 10.4, 10.5, 11.9, 12, 19.4, 19.5, 20.9, 21, 23.5, 25.4, 25.5, 27.3, 27.5, 35.4, 35.5, 36.9, 37, 43.4, 43.5, 47.4, 47.5, 50.5],
                    [.7, .82, .9, .93, .95, 1.6, 1.4, 1, 1.02, 1.6, 1.3, .82, .9, .98, .98, 1.1, 1.12, 1.12, 1.7, 1.5, .98, .9, .78, .9, .95, .9])
    mix = mix * dyn[:, None]
    # le vide juste avant le drop
    g = np.ones(N)
    a, b = secs(27.35), secs(27.5)
    g[a:b] = np.linspace(1, 0.02, b - a) ** 2
    return np.tanh(mix * g[:, None] * 0.8)


# ---------------------------------------------------------------- musique du film, version dansante
# 132 BPM, do majeur (F - G - Am - C). House moderne : grosse caisse sur chaque temps, basse syncopée, accords
# graves qui « pompent », guitare funk, percussions, et une mélodie courte dans le médium. Mêmes repères que STORY (src/config.ts).
# Les instants sont écrits comme à 120 BPM (1 temps = 0,5 s, première image à 3 s) ; `real` les place au vrai tempo.
P_BPM = 132  # identique à BPM dans src/config.ts
P_CHORDS = [
    ([57, 60, 64, 69], 41),  # Fmaj7
    ([55, 59, 62, 69], 43),  # G9
    ([57, 60, 64, 67], 45),  # Am7
    ([55, 60, 64, 71], 36),  # Cmaj7
]
# mélodie : 4 mesures, (pas de double croche, note, durée en pas)
P_HOOK = [
    [(0, 81, 2.5), (3, 79, 2.5), (6, 76, 2), (8, 79, 2.5), (11, 76, 2.5), (14, 74, 2)],
    [(0, 74, 2.5), (3, 76, 2.5), (6, 79, 4), (11, 74, 2.5), (14, 76, 2)],
    [(0, 81, 2.5), (3, 79, 2.5), (6, 76, 2), (8, 79, 2.5), (11, 81, 2.5), (14, 84, 2)],
    [(0, 83, 2.5), (3, 79, 2.5), (6, 76, 4), (10, 79, 1.5), (12, 76, 1.5), (14, 74, 1.5)],
]
P_STABS = [(0, 2.2), (3, 2.2), (6, 1.6), (9, 1.6), (11, 1.6), (14, 1.8)]
P_STABS_DROP = [(0, 1.6), (2, 0.8), (3, 1.8), (6, 1.6), (8, 0.8), (10, 0.8), (11, 1.8), (14, 1.0), (15, 0.8)]


def house_kick(level=1.0):
    t = tl(0.34)
    f = 50 + 95 * np.exp(-t * 34) + 260 * np.exp(-t * 170)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5)
    click = filt(noise(0.34), "bp", (2000, 7000)) * np.exp(-t * 260) * 0.35
    return np.tanh((body * 1.5 + click)) * np.clip((0.34 - t) / 0.05, 0, 1) * level


def string(m, dur, damp=0.35, fb=0.996):
    """Corde pincée (Karplus-Strong), pour la guitare."""
    from scipy.signal import lfilter

    P = SR / mtof(m)
    n0 = int(P - 1)
    c = P - 1 - n0
    loop = np.convolve([1 - c, c], [damp / 2, 1 - damp, damp / 2]) * fb
    a = np.zeros(n0 + len(loop))
    a[0] = 1
    a[n0 : n0 + len(loop)] -= loop
    x = np.zeros(secs(dur))
    k = int(P)
    b = rng.standard_normal(k)
    x[:k] = b - np.roll(b, int(P * 0.18))  # attaque près du chevalet
    return lfilter([1.0], a, x)


def strum(notes, dur, muted=False, up=False, level=1.0):
    n = notes[::-1] if up else notes
    out = np.zeros(secs(dur + 0.06))
    for i, m in enumerate(n):
        s = string(m, dur, 0.8 if muted else 0.3, 0.9 if muted else 0.993)
        o = secs(i * 0.005)
        out[o : o + len(s)] += s
    t = np.arange(len(out)) / SR
    out = filt(filt(out, "highpass", 170), "lowpass", 3000)
    return np.tanh(out * 0.5) * np.clip((dur - t) / 0.025, 0, 1) * 0.3 * level


def saw_stab(notes, dur, bright=1.0, level=1.0):
    """Accord en dents de scie désaccordées dont le filtre se referme vite."""
    t = tl(dur + 0.08)
    out = np.zeros((len(t), 2))
    for m in notes:
        for det, pan in ((-0.13, -0.85), (-0.05, -0.3), (0.05, 0.3), (0.13, 0.85)):
            f = mtof(m + det)
            v = np.zeros_like(t)
            for k in range(1, min(26, int(12000 / f)) + 1):
                v += np.sin(2 * np.pi * (k * f * t + rng.random())) / k * np.exp(-t * (1.5 + 1.1 * k / bright))
            out += stereo(v, pan)
    a = np.minimum(1, t / 0.004) * np.clip((dur + 0.08 - t) / 0.08, 0, 1)
    return out * a[:, None] * 0.05 * level


def bounce_bass(m, dur, level=1.0):
    t = tl(dur)
    f = mtof(m)
    v = 1.3 * np.sin(2 * np.pi * f * t)
    for k in range(2, 16):
        v += np.sin(2 * np.pi * k * f * t) / k * np.exp(-t * (3 + 2.2 * k)) * 1.1
    a = np.minimum(1, t / 0.004) * np.clip((dur - t) / 0.02, 0, 1)
    return np.tanh(v * 1.2) * a * 0.45 * level


def drive_bass(m, dur, level=1.0):
    """Basse saturée : une fondamentale solide et un grain dans le bas-médium, audible sur un téléphone."""
    t = tl(dur)
    f = mtof(m)
    grit = np.zeros_like(t)
    for det in (-0.09, 0.09):
        for k in range(1, 15):
            grit += np.sin(2 * np.pi * k * mtof(m + det) * t + k) / k * np.exp(-t * (2 + 1.5 * k))
    grit = filt(np.tanh(grit * 1.6), "bp", (110, 1300))
    v = 1.1 * np.sin(2 * np.pi * f * t) + 0.75 * grit
    a = np.minimum(1, t / 0.004) * np.clip((dur - t) / 0.015, 0, 1)
    return np.tanh(v * 1.3) * a * 0.45 * level


def low_snare():
    """Caisse claire sourde pour les roulements."""
    t = tl(0.16)
    f = 175 * (1 + 0.5 * np.exp(-t * 70))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 24) * 0.55 + filt(noise(0.16), "bp", (450, 2300)) * np.exp(-t * 32) * 0.4


def conga(m, level=1.0):
    t = tl(0.28)
    f = mtof(m) * (1 + 0.25 * np.exp(-t * 60))
    v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 17) + filt(noise(0.28), "bp", (500, 2200)) * np.exp(-t * 110) * 0.5
    return np.tanh(v * 1.4) * 0.5 * level


def hook_note(m, dur, level=1.0):
    """Son de la mélodie : attaque de cloche, corps en dents de scie larges."""
    t = tl(dur + 0.18)
    f = mtof(m)
    out = np.zeros((len(t), 2))
    for det, pan in ((-0.1, -0.7), (0.0, 0.0), (0.1, 0.7)):
        ff = mtof(m + det)
        v = np.zeros_like(t)
        for k in range(1, min(14, int(13000 / ff)) + 1):
            v += np.sin(2 * np.pi * (k * ff * t + rng.random())) / k * np.exp(-t * (1.6 + 1.6 * k))
        out += stereo(v, pan)
    out += stereo(np.sin(2 * np.pi * f / 2 * t) * np.exp(-t * 2) * 0.7, 0)
    out = filt(out, "lowpass", 3200)
    a = np.minimum(1, t / 0.003) * np.clip((dur + 0.18 - t) / 0.18, 0, 1)
    return out * a[:, None] * 0.16 * level


def music_peps():
    from scipy.signal import sosfiltfilt

    ratio = 120 / P_BPM
    real = lambda x: OPEN + (np.asarray(x, float) - OPEN) * ratio
    N = secs(real(47.5) + 3.0)
    B = {k: np.zeros((N, 2)) for k in ("kick", "perc", "conga", "bass", "chords", "guitar", "hook", "piano", "fx")}
    S = BEAT / 4
    L = S * ratio  # durée réelle d'une double croche
    kicks = []
    swing = lambda st: 0.012 if st % 2 else 0.0
    cache = {}

    def put(buf, x, at):
        if real(at) >= 0:
            add(buf, x, real(at))

    def once(key, make):
        """Un son identique n'est synthétisé qu'une fois."""
        if key not in cache:
            cache[key] = make()
        return cache[key]

    def k_at(tb, lvl=1.0):
        put(B["kick"], once("kick", house_kick) * lvl, tb)
        kicks.append((float(real(tb)), lvl))

    def clap_at(tb, lvl=1.0):
        put(B["perc"], once("clap", lambda: reverb(clap(1.0), 0.18) + stereo(np.pad(snare(0.55), (0, secs(0.15))))) * lvl, tb)

    def bars(s0, s1, first=0):
        b, i = s0, 0
        while b < s1 - 1e-6:
            yield b, min(BAR, s1 - b), (first + i) % 4, i
            b += BAR
            i += 1

    def drums(b, bl, kick_=1.0, claps=1.0, hats=1.0, opens=1.0, shake=0.0, ride=0.0):
        for st in range(int(round(bl / S))):
            at = b + st * S + swing(st)
            if kick_ and st % 4 == 0:
                k_at(b + st * S, kick_)
            if claps and st % 8 == 4:
                clap_at(b + st * S, claps)
            if hats:
                v = (0.55, 0.3, 0.7, 0.4)[st % 4] * hats
                put(B["perc"], stereo(once("hat%d" % (st % 4), lambda: hat(False, 1.0)) * v, 0.25 if st % 2 else -0.25), at)
            if opens and st % 4 == 2:
                put(B["perc"], stereo(once("open", lambda: hat(True, 1.0)) * 0.75 * opens, 0.1), at)
            if shake:
                put(B["perc"], stereo(once("shake%d" % (st % 2), lambda: shaker(1.0)) * (1.0 if st % 4 == 2 else 0.6) * shake, -0.5), at)
            if ride and st % 2 == 0:
                put(B["perc"], stereo(once("ride", lambda: filt(noise(0.3), "bp", (5200, 11000)) * np.exp(-tl(0.3) * 11) * 0.22) * ride, 0.45), at)

    def congas(b, bl, lvl=1.0):
        for st, m, v in ((1, 57, 0.5), (3, 62, 0.9), (4, 50, 0.6), (6, 57, 1.0), (7, 57, 0.6), (9, 50, 0.8), (11, 62, 0.9), (12, 57, 0.5), (14, 50, 1.0), (15, 57, 0.8)):
            if st * S < bl - 1e-6:
                put(B["conga"], stereo(once((m, "c"), lambda: conga(m)) * v * lvl, {50: -0.5, 57: 0.35, 62: 0.6}[m]), b + st * S + swing(st))

    def fill(at, lvl=1.0):
        """Relance de batterie sur le dernier temps avant `at`."""
        for j, (f0, v) in enumerate(((170, 0.7), (170, 0.6), (135, 0.85), (100, 1.0))):
            put(B["conga"], stereo(tom(f0, v * lvl), 0.45 - 0.3 * j), at - (4 - j) * S)
        k_at(at - 2 * S, 0.8)
        k_at(at - S, 0.7)

    # basse : (pas, durée, demi-tons). « roll » laisse la place à la grosse caisse, « walk » porte les couplets
    BASS = {
        "walk": [(0, 1.6, 0), (2, 0.8, 0), (3, 1.7, 0), (6, 1.5, 12), (8, 0.8, 0), (10, 0.9, 0), (11, 1.7, 0), (13, 0.8, 7), (14, 1.6, 12)],
        "roll": [(1, 0.8, 0), (2, 1, 0), (3, 0.8, 12), (5, 0.8, 0), (6, 1, 0), (7, 0.8, 7), (9, 0.8, 0), (10, 1, 0), (11, 0.8, 12), (13, 0.8, 0), (14, 1, 7), (15, 0.8, 12)],
        "hold": [(0, 3.5, 0), (6, 1.6, 0), (8, 3.5, 0), (14, 1.6, 12)],
    }

    def bassline(b, bl, c, kind, lvl=1.0):
        root = P_CHORDS[c][1]
        for st, d, o in BASS[kind]:
            if st * S < bl - 1e-6:
                put(B["bass"], stereo(once((root + o, d, "b"), lambda: drive_bass(root + o, d * L * 0.92)) * lvl * (0.75 if st % 2 else 1.0)), b + st * S + swing(st))

    def stabs(b, bl, c, bright=1.0, lvl=1.0, big=False, dense=False):
        notes = P_CHORDS[c][0]
        notes = [notes[2] - 12] + notes if big else notes
        for st, d in P_STABS_DROP if dense else P_STABS:
            if st * S < bl - 1e-6:
                put(B["chords"], once((c, d, bright, big), lambda: saw_stab(notes, d * L, bright)) * lvl, b + st * S + swing(st))

    def guitar(b, bl, c, lvl=1.0):
        notes = P_CHORDS[c][0]
        for st, d, muted in ((0, 1.7, 0), (2, 0.8, 1), (3, 1.2, 0), (5, 0.7, 1), (6, 1.8, 0), (9, 0.7, 1), (10, 1.2, 0), (12, 0.7, 1), (13, 0.7, 1), (14, 1.6, 0)):
            if st * S < bl - 1e-6:
                g = once((c, st, "g"), lambda: strum(notes, d * L, bool(muted), st % 4 != 0, 0.6 if muted else 1.0))
                put(B["guitar"], stereo(g, 0.45) * lvl, b + st * S + swing(st))
                put(B["guitar"], stereo(g, -0.55) * 0.6 * lvl, b + st * S + swing(st) + 0.017)

    def hook(b, bl, c, lvl=1.0, inst="lead", octave=0):
        for st, m, d in P_HOOK[c]:
            if st * S >= bl - 1e-6:
                continue
            if inst == "piano":
                put(B["piano"], stereo(once((m, d, "p"), lambda: piano([m - 12, m - 24], d * L + 0.7, 2.2, 3000)), 0.08) * lvl, b + st * S)
            else:
                n = m - 12 + octave
                put(B["hook"], once((n, d, "h"), lambda: hook_note(n, d * L)) * lvl, b + st * S + swing(st))

    def roll(t0, t1, l0=0.25, l1=0.9):
        """Roulement de caisse claire qui accélère jusqu'au plan suivant."""
        t = t0
        while t < t1 - 0.02:
            f = (t - t0) / (t1 - t0)
            put(B["perc"], stereo(once("snare", low_snare) * (l0 + (l1 - l0) * f**1.5)), t)
            t += BEAT / 2 if f < 0.45 else BEAT / 4 if f < 0.8 else BEAT / 8

    def start(at, lvl=1.0):
        put(B["fx"], hit(0.55 * lvl), at)
        put(B["fx"], crash() * 0.9 * lvl, at)

    def jump(s0, s1, c=1):
        """Passage par le calendrier : le rythme continue, étouffé (voir le filtre plus bas), puis remonte."""
        for b, bl, ci, i in bars(s0, s1, c):
            stabs(b, bl, ci, 1.4, 1.0)
            guitar(b, bl, ci, 0.7)
            bassline(b, bl, ci, "hold", 0.8)
            drums(b, bl, 0.0, 0.0, 0.6, 0.0, 0.8)
        for q in range(int(round((s1 - s0) / BEAT)) - 1):
            k_at(s0 + q * BEAT, 0.55)
        roll(s0 + 0.5, s1)

    # 0 - 3 : calendrier. Les accords sont déjà là, étouffés, et s'ouvrent jusqu'à la première image
    for b, bl, c, i in bars(-1.0, 3.0, 2):
        stabs(b, bl, c, 1.4, 1.0, True)
        guitar(b, bl, c, 0.8)
    for q in range(5):
        k_at(q * BEAT, 0.5 + 0.06 * q)
    for q in range(12):
        put(B["perc"], stereo(shaker(0.5 + 0.05 * q), -0.4), q * BEAT / 2 + BEAT / 4)
    roll(1.5, 3.0, 0.15, 0.85)

    # 3 - 5,5 : première image, on est tout de suite dans le rythme, puis premier passage
    start(3.0, 0.9)
    drums(3.0, 1.0, 1.0, 1.0, 0.9, 0.9)
    stabs(3.0, 1.0, 0, 1.6)
    guitar(3.0, 1.0, 0)
    bassline(3.0, 1.0, 0, "walk")
    hook(3.0, 1.0, 0, 0.9)
    jump(4.0, 5.5)

    # 5,5 - 10,5 : le début d'année. Guitare, basse, mélodie
    start(5.5, 0.9)
    for b, bl, c, i in bars(5.5, 10.5):
        drums(b, bl, 1.0, 1.0, 1.0, 0.9, 0.5 if i else 0.0)
        bassline(b, bl, c, "walk")
        guitar(b, bl, c, 1.0)
        stabs(b, bl, c, 1.2, 0.8, True)
        congas(b, bl, 0.7 + 0.15 * i)
        hook(b, bl, c, 0.85 if i else 0.7)
    jump(10.5, 12.0, 3)

    # 12 - 16 : les courses, plus serré, la basse roule
    start(12.0)
    for b, bl, c, i in bars(12.0, 16.0):
        drums(b, bl, 1.05, 1.05, 1.2, 1.0, 0.9)
        bassline(b, bl, c, "roll", 1.05)
        stabs(b, bl, c, 1.6, 1.0, True)
        congas(b, bl, 1.1)
        guitar(b, bl, c, 0.8)
    roll(15.0, 16.0, 0.3, 0.9)

    # 16 - 19,5 : la ligne d'arrivée, la mélodie en grand
    start(16.0, 1.1)
    for b, bl, c, i in bars(16.0, 19.5, 2):
        drums(b, bl, 1.05, 1.1, 1.0, 1.1, 0.8, 0.8)
        bassline(b, bl, c, "roll", 1.05)
        stabs(b, bl, c, 1.8, 1.0, True, True)
        congas(b, bl, 1.0)
        hook(b, bl, c, 1.0)
    jump(19.5, 21.0, 1)

    # 21 - 25,5 : l'été. Plus d'air (guitare et piano devant), mais ça danse toujours
    start(21.0, 0.8)
    for b, bl, c, i in bars(21.0, 25.5):
        drums(b, bl, 0.95, 0.85, 0.8, 0.9, 0.8)
        bassline(b, bl, c, "walk", 0.9)
        guitar(b, bl, c, 1.15)
        hook(b, bl, c, 1.0, "piano")
        stabs(b, bl, c, 1.0 + 0.3 * i, 0.6 + 0.15 * i, True)
        congas(b, bl, 0.9)

    # 25,5 - 27,5 : l'envol. La grosse caisse s'arrête, tout monte, puis un blanc
    stabs(25.5, 2.0, 1, 2.4, 1.0, True)
    guitar(25.5, 1.75, 1, 0.8)
    hook(25.5, 1.75, 1, 0.8)
    for q in range(4):
        clap_at(25.5 + q * BEAT / 1, 0.7 + 0.08 * q)
    roll(25.5, 27.3, 0.3, 1.0)
    put(B["fx"], reverb(sweep_noise(1.75 * ratio, 250, 4500, lambda x: x**1.6) * env_peak(1.75 * ratio, 0.98, 2.2, 1) * 0.3, 0.3), 25.55)

    # 27,5 - 35,5 : le drop. Tout le monde
    start(27.5, 1.3)
    put(B["fx"], crash() * 0.8, 31.5)
    for b, bl, c, i in bars(27.5, 35.5):
        drums(b, bl, 1.1, 1.15, 1.2, 1.15, 1.0, 1.0 if i >= 2 else 0.5)
        bassline(b, bl, c, "roll", 1.1)
        stabs(b, bl, c, 2.0, 1.15, True, True)
        guitar(b, bl, c, 0.9)
        hook(b, bl, c, 1.1)
        congas(b, bl, 1.1)
        if i < 3:
            fill(b + bl, 0.8 if i != 1 else 1.1)
    jump(35.5, 37.0, 1)

    # 37 - 43,5 : l'automne et l'hiver, même énergie
    start(37.0, 1.0)
    for b, bl, c, i in bars(37.0, 43.5):
        drums(b, bl, 1.05, 1.0, 1.0, 1.0, 0.8, 0.5 if i >= 2 else 0.0)
        bassline(b, bl, c, "walk" if i < 1 else "roll", 1.0)
        guitar(b, bl, c, 1.05)
        stabs(b, bl, c, 1.5, 0.95, True, i >= 2)
        congas(b, bl, 1.0)
        hook(b, bl, c, 0.95)

    # 43,5 - 47,5 : la dernière image. La mélodie passe au piano, le rythme reste dessous, puis on compte jusqu'à minuit
    put(B["fx"], crash() * 0.6, 43.5)
    for b, bl, c, i in bars(43.5, 47.5):
        hook(b, bl, c, 1.15, "piano")
        stabs(b, bl, c, 1.3 + 0.8 * i, 0.7 + 0.25 * i, True)
        guitar(b, bl, c, 0.7)
        drums(b, bl, 0.0, 0.0, 0.5 + 0.3 * i, 0.0, 0.8)
        bassline(b, bl, c, "hold", 0.7)
    for q in range(7):
        k_at(43.5 + q * BEAT, 0.7 + 0.04 * q)
    roll(45.5, 47.4, 0.15, 1.0)

    # 47,5 : 2027. Une dernière mesure à fond, puis l'accord final
    start(47.5, 1.3)
    drums(47.5, 1.5, 1.1, 1.1, 1.1, 1.1, 1.0, 1.0)
    bassline(47.5, 1.5, 0, "roll", 1.1)
    stabs(47.5, 1.5, 0, 2.0, 1.15, True, True)
    congas(47.5, 1.5, 1.1)
    guitar(47.5, 1.5, 0, 0.9)
    hook(47.5, 1.5, 0, 1.1)
    k_at(49.0, 1.1)
    clap_at(49.0, 1.0)
    put(B["fx"], crash(), 49.0)
    put(B["chords"], saw_stab([36, 43, 48, 55, 60, 64], 1.35, 3.0, 2.0), 49.0)
    put(B["bass"], stereo(bounce_bass(36, 1.2) * np.exp(-tl(1.2) * 2)), 49.0)
    put(B["hook"], hook_note(72, 1.2, 1.2), 49.0)

    for at in (7.5, 9.5, 14.0, 18.0, 23.0, 25.5, 39.0, 41.0, 43.5):
        fill(at, 0.9)

    # mélange : chaque piste est réglée sur le drop, à un niveau cible (dB RMS)
    a, b = secs(real(27.5)), secs(real(35.5))
    target = {"kick": -16.5, "perc": -21.5, "conga": -21.0, "bass": -18.0, "chords": -16.0, "guitar": -22.0, "hook": -14.5}
    for k, db in target.items():
        B[k] *= 10 ** (db / 20) / np.sqrt((B[k][a:b] ** 2).mean() * 2 + 1e-12)
    pa, pb = secs(real(21.0)), secs(real(25.5))
    B["piano"] *= 10 ** (-15.5 / 20) / np.sqrt((B["piano"][pa:pb] ** 2).mean() * 2 + 1e-12)
    B["fx"] *= 0.2
    for k, keep in (("perc", 0.32), ("fx", 0.4)):  # cymbales et souffles assombris
        dark = filt(B[k], "lowpass", 4200, 1)
        B[k] = dark + keep * (B[k] - dark)

    # la grosse caisse creuse le reste (effet de pompe)
    tt = np.arange(N) / SR
    duck = np.ones(N)
    for k, lv in kicks:
        i = secs(k)
        j = min(N, i + secs(0.45))
        x = tt[i:j] - k
        duck[i:j] = np.minimum(duck[i:j], 1 - lv * np.clip(1 - x / 0.3, 0, 1) ** 1.3)
    duck = np.clip(duck, 0, 1)
    pump = lambda amt: (1 - amt * (1 - duck))[:, None]
    B["bass"] = filt(B["bass"] * pump(0.8), "highpass", 38)
    B["chords"] = filt(filt(B["chords"], "highpass", 110), "lowpass", 4500, 1)
    tonal = (
        reverb(B["chords"], 0.3) * pump(0.7) * 1.15
        + reverb(B["guitar"], 0.18) * pump(0.3)
        + reverb(echo(B["hook"], 3 * L, 0.25, 3, 4500), 0.28) * pump(0.4) * 1.15
        + reverb(echo(B["piano"], 3 * L, 0.2, 2, 4000), 0.3) * pump(0.4) * 1.15
    )

    # filtre qui se ferme sur le calendrier et se rouvre au plan suivant
    pts = [(0, 500), (1.2, 900), (2.95, 16000)]
    for s0, s1 in ((4.0, 5.5), (10.5, 12.0), (19.5, 21.0), (35.5, 37.0)):
        pts += [(s0 - 0.01, 16000), (s0 + 0.12, 900), (s0 + 0.6, 1100), (s1 - 0.03, 14000), (s1, 16000)]
    pts += [(43.49, 16000), (43.6, 2600), (45.5, 3200), (47.4, 15000), (47.5, 16000)]
    lc = np.interp(tt, real([p[0] for p in pts]), np.log([p[1] for p in pts]))
    freqs = [500, 900, 1600, 2900, 5200, 9500, 16000]
    lf = np.log(freqs)
    pos = np.interp(lc, lf, np.arange(len(freqs)))
    body = tonal + B["bass"]
    out = np.zeros_like(body)
    for i, fc in enumerate(freqs):
        w = np.clip(1 - np.abs(pos - i), 0, 1)
        y = body if i == len(freqs) - 1 else sosfiltfilt(butter(1, fc, "lowpass", fs=SR, output="sos"), body, axis=0)
        out += y * w[:, None]

    mix = B["kick"] + B["perc"] + B["conga"] + out + B["fx"]
    gain = np.interp(tt, real([0, 3, 3.01, 25.4, 25.5, 27.3, 27.5, 35.5, 37, 43.5, 43.6, 47.4, 47.5, 50.5]), [1.0, 1.1, 1, 1, 1.1, 1.25, 1.15, 1.15, 1.02, 1.02, 0.95, 1.05, 1.15, 1.15])
    g = np.ones(N)
    for x0, x1 in ((27.33, 27.5), (47.4, 47.5)):  # petit blanc avant le drop et avant 2027
        i, j = secs(real(x0)), secs(real(x1))
        g[i:j] = np.linspace(1, 0.03, j - i) ** 2
    mix = mix * (gain * g)[:, None]
    return np.tanh(mix / np.max(np.abs(mix)) * 1.7)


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


def scroll_short():
    """Quelques tics pour le petit défilement décembre -> janvier."""
    out = np.zeros((secs(0.9), 2))
    for k, tt in enumerate([0.08, 0.2, 0.3, 0.38, 0.46, 0.55, 0.66, 0.8]):
        add(out, stereo(tick() * 0.8, (k % 2) * 0.3 - 0.15), tt)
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


def lock():
    """Clic sec d'un écran qu'on verrouille : un petit « toc » grave, puis le retour du bouton."""
    t = tl(0.16)
    out = np.zeros_like(t)
    for d, lv, f in ((0.0, 1.0, 190), (0.042, 0.45, 320)):
        tt = np.clip(t - d, 0, None)
        out += lv * (t >= d) * (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 75) + filt(noise(0.16), "bp", (900, 4200)) * np.exp(-tt * 330) * 0.9)
    return reverb(out * 0.5, 0.1)


def downlifter(dur=1.4):
    x = sweep_noise(dur, 5000, 300, lambda x: x**0.6) * env_peak(dur, 0.08, 1.0, 1.8)
    return reverb(x * 0.5, 0.35)


def main():
    os.makedirs(os.path.join(ROOT, "public", "music"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "sfx"), exist_ok=True)

    import sys

    style = sys.argv[1] if len(sys.argv) > 1 else "peps"
    m = {"peps": music_peps, "film": music_film, "cine": music_cine, "rapinsta": music_rap_insta, "garage": music_garage, "dreamy": music_dreamy, "jeune": music_jeune, "rap": music_trap, "pop": music}[style]()
    name = style if style in ("film", "peps") else "demo"
    tmp = os.path.join(ROOT, "public", "music", f"{name}.wav")
    write_wav(tmp, norm(m, 0.89))
    norm_f = "loudnorm=I=-14:TP=-1.5:LRA=11"
    if style in ("film", "peps"):  # gain fixe + limiteur, pour garder les nuances
        out = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        lufs = float(out.split("Integrated loudness:")[1].split("I:")[1].split("LUFS")[0])
        norm_f = f"volume={-13.5 - lufs:.2f}dB,alimiter=limit=0.84:level=false:attack=3:release=80"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", norm_f, "-ar", "44100", "-b:a", "192k", os.path.join(ROOT, "public", "music", f"{name}.mp3")],
        check=True,
    )
    os.remove(tmp)
    if style == "peps":  # les bruitages ne changent pas
        return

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
        "lock": norm(lock(), 0.8),
        "tick": norm(stereo(tick(), 0.0), 0.6),
        "scroll-short": norm(scroll_short(), 0.55),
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
