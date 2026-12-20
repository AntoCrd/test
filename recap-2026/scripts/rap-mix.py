"""
Mixe la voix rappée (public/music/voix.mp3) sur un beat trap synthétisé à 75 BPM, ligne par ligne,
et cale la vidéo dessus.

  python3 scripts/rap-mix.py
  (nécessite numpy et scipy ; ffmpeg)

Chaque ligne de la voix est posée sur le premier temps d'une mesure (1 mesure = 3,2 s = 1 ligne),
pour que le flow tombe sur le beat. Les lignes un peu longues sont légèrement accélérées (sans changer la hauteur).

Écrit :
  public/music/recap-rap.mp3   voix + beat, mixé (-14 LUFS)
  src/beats.generated.ts       grille de beats du morceau (pour caler les coupes photo)

Si tu changes de voix : mets le fichier dans public/music/voix.mp3, puis ajuste LINES ci-dessous
(début et fin de chaque phrase en secondes dans le fichier, la mesure où elle doit tomber).
Les repères de la vidéo (TIMELINE dans src/config.ts) doivent correspondre à ceux d'ici.
"""

import importlib.util
import json
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("demo", os.path.join(HERE, "demo-audio.py"))
d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(d)

SR = d.SR
ROOT = d.ROOT
BPM = 75
BEAT = 60 / BPM  # 0,8 s
BAR = 4 * BEAT  # 3,2 s
STEP = BEAT / 4

# repères vidéo (= TIMELINE dans src/config.ts)
OPEN = 1 * BAR  # 3,2   les photos démarrent avec le couplet
WALL = 9 * BAR  # 28,8  refrain = mur de photos
FINAL = 11 * BAR  # 35,2  « Dernière image… »
CLOSE = 36.3  # « …minuit » : l'iris se ferme
NEWYEAR = 12 * BAR  # 38,4  « Deux-mille-vingt-sept »
YEARVIEW = 12 * BAR + 2 * BEAT  # 40,0  vue année 2027
END = 13.5 * BAR  # 43,2

# (début, fin) dans voix.mp3 -> instant où la phrase démarre dans la vidéo
LINES = [
    ((0.00, 1.66), 0.55),  # intro « Douze mois… on rembobine »
    ((2.46, 5.36), 1 * BAR),  # couplet, 8 lignes
    ((5.58, 8.94), 2 * BAR),
    ((9.20, 11.84), 3 * BAR),
    ((12.04, 14.84), 4 * BAR),
    ((15.10, 18.12), 5 * BAR),
    ((18.34, 21.04), 6 * BAR),
    ((21.30, 23.92), 7 * BAR),
    ((24.16, 27.56), 8 * BAR),
    ((27.74, 30.38), 9 * BAR),  # refrain
    ((30.70, 33.92), 10 * BAR),
    ((34.30, 36.58), 11 * BAR),  # outro « Dernière image… minuit »
    ((36.96, 41.12), 37.9),  # « Deux-mille-vingt-sept… »
]
MAX_LINE = BAR - 0.1


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def stretch(x, factor):
    """Accélère x d'un facteur (ffmpeg atempo, hauteur conservée)."""
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={factor:.4f}", "-f", "f64le", "-"],
        input=x.astype(np.float64).tobytes(),
        capture_output=True,
        check=True,
    )
    return np.frombuffer(p.stdout, np.float64)


def fade(x, a=0.01, r=0.04):
    n = len(x)
    e = np.ones(n)
    ia, ir = min(n, d.secs(a)), min(n, d.secs(r))
    e[:ia] = np.linspace(0, 1, ia)
    e[n - ir :] = np.minimum(e[n - ir :], np.linspace(1, 0, ir))
    return x * e


def vocal_track(src):
    v = load(src)
    out = np.zeros(d.secs(END + 1))
    for (a, b), at in LINES:
        seg = v[d.secs(a) : d.secs(b) + d.secs(0.06)]
        dur = len(seg) / SR
        limit = MAX_LINE if at >= OPEN and at < FINAL else 99
        if dur > limit:
            seg = stretch(seg, dur / limit)
        seg = fade(seg)
        i = d.secs(at)
        out[i : i + len(seg)] += seg[: len(out) - i]
    # voix : coupe les graves, un peu de présence, compression douce
    out = d.filt(out, "highpass", 95)
    out = out + 0.35 * d.filt(out, "bp", (2500, 6000))
    env = np.sqrt(np.convolve(out**2, np.ones(d.secs(0.03)) / d.secs(0.03), "same")) + 1e-6
    target = np.percentile(env[env > 1e-3], 90)
    gain = np.clip((target / env) ** 0.35, 0.6, 2.0)
    out = out * gain
    return out / (np.max(np.abs(out)) or 1) * 0.9


def beat_track():
    """Beat trap 75 BPM, la mineur (Am - F - Dm - E), une mesure = une ligne."""
    # les instruments de demo-audio lisent ces variables globales
    d.BEAT, d.BAR, d.STEP, d.OPEN = BEAT, BAR, STEP, OPEN
    CH = d.TRAP_CHORDS
    N = d.secs(END + 1)
    drums = np.zeros((N, 2))
    low = np.zeros((N, 2))
    mel = np.zeros((N, 2))
    kicks = []

    def k_at(tb, lvl=1.0):
        d.add(drums, d.kick(lvl), tb)
        kicks.append(tb)

    def chord(t):
        return CH[int(np.floor((t + 1e-6) / BAR)) % 4]

    def bells(b, notes, lvl, lp=None):
        for i, idx in enumerate(d.BELL_LINE):
            if idx is None:
                continue
            bv = d.bell(d.mtof(notes[idx] + 24), 1.2, lvl)
            if lp:
                bv = d.filt(bv, "lowpass", lp)
            d.add(mel, d.stereo(bv, 0.3 if i % 2 else -0.3), b + i * 2 * STEP)

    # mesure 0 : piano filtré + cloches, montée vers le couplet
    notes, _ = CH[0]
    d.add(mel, d.filt(d.piano(notes + [notes[0] + 12], BAR, 0.9), "lowpass", 1400), 0.0)
    bells(0.0, notes, 0.4, 2500)
    d.add(drums, d.reverb(d.sweep_noise(1.6, 400, 7000, lambda x: x**1.6) * d.env_peak(1.6, 0.97, 2, 1) * 0.35, 0.3), OPEN - 1.6)
    for i in range(8):
        d.add(drums, d.trap_hat(0.3 + 0.08 * i), OPEN - 0.8 + i * 0.1)

    def section(s0, s1, kind):
        b = s0
        bar_i = 0
        prev = None
        while b < s1 - 1e-6:
            notes, root = chord(b)
            bl = min(BAR, s1 - b)
            lp = {"a": 4000, "b": 5500, "drop": 9000, "break": 900}[kind]
            d.add(mel, d.piano(notes + [notes[0] + 12], bl + 0.3, 0.9, lp), b)
            if kind == "drop":
                d.add(mel, d.pad([n + 12 for n in notes], bl, 2500, 0.7), b)
            bells(b, notes, {"a": 0.4, "b": 0.5, "drop": 0.6, "break": 0.4}[kind], 2200 if kind == "break" else None)
            if kind == "break":
                d.add(low, d.filt(d.eight08(root, bl, None, 0.6), "lowpass", 200), b)
                k_at(b, 0.6)
            else:
                pat = d.KICK_PATTERNS[bar_i % 4]
                for j, st in enumerate(pat):
                    tb = b + st * STEP
                    k_at(tb)
                    nxt = pat[j + 1] * STEP if j + 1 < len(pat) else BAR
                    m8 = root + (12 if kind == "drop" and j == len(pat) - 1 else 0)
                    d.add(low, d.eight08(m8, nxt - st * STEP, prev if j == 0 and prev and prev != root else None), tb)
                    prev = m8
                for st in (8,):  # clap sur le 3e temps (half-time trap)
                    d.add(drums, d.clap(1.0), b + st * STEP)
                    d.add(drums, d.snare(0.45), b + st * STEP)
                for beat in range(4):
                    tb = b + beat * BEAT
                    roll = (kind != "a" and beat == 3) or (kind == "a" and beat == 3 and bar_i % 2 == 1)
                    if roll:
                        div = 6 if bar_i % 2 else 8
                        for r in range(div):
                            d.add(drums, d.stereo(d.trap_hat(0.5 + 0.45 * r / div), 0.15), tb + r * BEAT / div)
                    else:
                        sub = 2 if kind == "a" else 4
                        for r in range(sub):
                            d.add(drums, d.stereo(d.trap_hat(0.9 if r == 0 else 0.55), -0.1), tb + r * BEAT / sub)
                if kind in ("b", "drop"):
                    d.add(drums, d.rim(0.7), b + 14 * STEP)
            b += BAR
            bar_i += 1

    section(OPEN, 5 * BAR, "a")
    section(5 * BAR, WALL - BAR / 2, "b")
    # fin du couplet : demi-mesure de montée (charlestons qui accélèrent, 808 coupée)
    t = WALL - BAR / 2
    while t < WALL - 0.12:
        rate = 0.1 if t < WALL - 0.8 else 0.05
        d.add(drums, d.trap_hat(0.5 + 0.5 * (t - (WALL - BAR / 2)) / (BAR / 2)), t)
        t += rate
    k_at(WALL - BAR / 2)
    d.add(drums, d.reverb(d.sweep_noise(1.6, 300, 8000, lambda x: x**1.6) * d.env_peak(1.6, 0.97, 2.2, 1) * 0.45, 0.3), WALL - 1.6)

    section(WALL, FINAL, "drop")
    d.add(drums, d.crash(), WALL)
    d.add(drums, d.boom(1.0), WALL)
    section(FINAL, NEWYEAR, "break")
    # « 2027 » : retour du beat, crash, 808 longue, puis tout s'éteint
    d.add(drums, d.reverb(d.sweep_noise(1.2, 500, 7000, lambda x: x**2) * d.env_peak(1.2, 0.98, 2.5, 1) * 0.4, 0.3), NEWYEAR - 1.2)
    d.add(drums, d.crash(), NEWYEAR)
    k_at(NEWYEAR)
    notes, root = CH[0]
    d.add(low, d.eight08(root, 2 * BEAT, None, 0.9), NEWYEAR)
    for beat in range(2):
        for r in range(4):
            d.add(drums, d.stereo(d.trap_hat(0.8 if r == 0 else 0.5), -0.1), NEWYEAR + beat * BEAT + r * BEAT / 4)
    d.add(drums, d.clap(0.8), NEWYEAR + BEAT)
    tail = END + 1 - YEARVIEW
    d.add(drums, d.crash(), YEARVIEW)
    d.add(drums, d.boom(0.9), YEARVIEW)
    k_at(YEARVIEW, 1.1)
    d.add(low, d.eight08(root, tail, None, 1.0) * np.clip(1 - (d.tl(tail) - 1.2) / 1.8, 0, 1), YEARVIEW)
    d.add(mel, d.piano(notes + [notes[0] + 12, notes[2] + 12], tail, 1.1) * np.clip(1 - (d.tl(tail) - 1.6) / 1.6, 0, 1), YEARVIEW)
    d.add(mel, d.reverb(d.bell(d.mtof(notes[0] + 24), 2.5, 0.7), 0.5), YEARVIEW)

    duck = np.ones(N)
    tt = np.arange(N) / SR
    for k in kicks:
        i = d.secs(k)
        j = min(N, i + d.secs(0.25))
        duck[i:j] = np.minimum(duck[i:j], 1 - 0.35 * np.exp(-(tt[i:j] - k) / 0.08))
    mel *= duck[:, None]
    lift = np.ones(N)
    lift[d.secs(WALL) : d.secs(FINAL)] = 1.12
    return np.tanh((drums * 0.9 + low + d.reverb(mel, 0.3)) * lift[:, None] * 1.1)


def main():
    voice = vocal_track(os.path.join(ROOT, "public", "music", "voix.mp3"))
    beat = beat_track()
    N = d.secs(END)
    voice, beat = voice[:N], beat[:N]
    # le beat s'efface un peu sous la voix (sidechain)
    env = np.sqrt(np.convolve(voice**2, np.ones(d.secs(0.08)) / d.secs(0.08), "same"))
    duck = 1 - 0.3 * np.clip(env / (np.percentile(env, 95) or 1), 0, 1)
    v = d.reverb(d.stereo(voice), 0.12)
    mix = beat * duck[:, None] * 0.95 + v * 1.0
    fade_out = np.clip((END - np.arange(N) / SR) / 0.6, 0, 1)
    mix *= fade_out[:, None]
    tmp = os.path.join(ROOT, "public", "music", "recap-rap.wav")
    d.write_wav(tmp, d.norm(mix, 0.89))
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", os.path.join(ROOT, "public", "music", "recap-rap.mp3")],
        check=True,
    )
    os.remove(tmp)

    beats = [round(OPEN + i * BEAT / 2, 4) for i in range(int((END - OPEN) / (BEAT / 2)) + 1)]
    strong = [round(OPEN + i * BAR, 4) for i in range(int((END - OPEN) / BAR) + 1)]
    with open(os.path.join(ROOT, "src", "beats.generated.ts"), "w") as f:
        f.write(
            "// Fichier généré par scripts/rap-mix.py (ou `npm run beats`) : ne pas modifier à la main.\n"
            "// Instants des beats (en secondes, relatifs au début de l'extrait).\n"
            f"// Morceau rap à {BPM} BPM : grille à la croche, pour caler aussi les coupes rapides.\n"
            f"export const BEATS: {{ bpm: number | null; beats: number[]; strong: number[] }} = {json.dumps({'bpm': BPM, 'beats': beats, 'strong': strong})};\n"
        )
    print("ok", round(END, 2), "s")


if __name__ == "__main__":
    main()
