"""
Prépare une vraie musique (Mixkit) pour le montage : télécharge le morceau, le met au tempo du film,
et cale ses parties sur STORY.

  python3 scripts/mixkit.py              tous les morceaux
  python3 scripts/mixkit.py forbidden    un seul
  python3 scripts/mixkit.py titre.mp3 140 0.055 8
      un fichier à soi : tempo, premier temps du morceau (s), mesure qui tombe sur la première image
      -> public/music/perso.mp3 (non versionné), à rendre avec REMOTION_BPM=<tempo> --music=music/perso.mp3

Écrit public/music/mixkit-<nom>.mp3 (non versionné : la licence Mixkit autorise la musique dans une vidéo
publiée sur les réseaux, pas la redistribution du fichier seul). Licence : https://mixkit.co/license/#musicFree
Nécessite numpy, scipy et ffmpeg.
"""

import os
import subprocess
import sys
import tempfile
import urllib.request

import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
BPM = 125  # tempo du film par défaut (BPM dans src/config.ts) ; film=140 : à rendre avec REMOTION_BPM=140
OPEN = 3.0
BEATS = 101.5  # durée du film après la première image, en temps
ROOT = os.path.join(os.path.dirname(__file__), "..")

# parts : (temps du film où la partie commence, mesure du morceau). La 1re partie commence sur la première image,
# ce qui précède (le calendrier) est joué juste avant. first : premier temps du morceau, une fois au tempo du film (s). shelf : aigu retiré au-dessus de 4 kHz (dB).
TRACKS = {
    "forbidden": dict(id=1061, title="Forbidden, Michael Ramir C.", bpm=125, first=0.2445, parts=[(0, 2), (32, 22)], shelf=0),
    "tomorrow": dict(id=1095, title="Dance Like There's No Tomorrow, Michael Ramir C.", bpm=126, first=0.0045, parts=[(0, 8), (32, 20)], shelf=-3),
    "newyear": dict(id=927, title="This Our Year! (Happy New Year!), Michael Ramir C.", bpm=120, first=0.0395, parts=[(0, 5)], shelf=-3),
    "speed": dict(id=369, title="Need for speed, Arulo", bpm=140, film=140, first=0.0, parts=[(0, 8), (44, 39)], shelf=-2),
    "trizzy": dict(id=431, title="Young Trizzy 02, Arulo", bpm=140, film=140, first=0.0, parts=[(0, 8), (44, 31)], shelf=-2),
}


def ffmpeg(*a):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)


def load(path, af="anull"):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-af", af, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


def build(name):
    T = TRACKS[name]
    bpm = T.get("film", BPM)
    beat = 60 / bpm
    ratio = bpm / T["bpm"]
    with tempfile.TemporaryDirectory() as tmp:
        src = T.get("file")
        if not src:
            src = os.path.join(tmp, "src.mp3")
            req = urllib.request.Request(f"https://assets.mixkit.co/music/{T['id']}/{T['id']}.mp3", headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=60) as r, open(src, "wb") as f:
                f.write(r.read())
        y = load(src, "anull" if ratio == 1 else f"rubberband=tempo={ratio:.6f}:transients=crisp")
        n = int((OPEN + BEATS * beat) * SR)
        out = np.zeros((n, 2))
        x = int(0.008 * SR)  # fondu très court aux raccords
        for k, (b, bar) in enumerate(T["parts"]):
            at = 0 if k == 0 else int(round((OPEN + b * beat) * SR))
            s0 = int(round((T["first"] + bar * 4 * beat) * SR)) - int(round((OPEN + b * beat) * SR))
            i0 = max(0, at - x, -s0)
            seg = y[i0 + s0 : n + s0]
            g = np.ones(len(seg))
            if k:
                g[:x] = np.linspace(0, 1, x)
                out[i0 : i0 + x] *= np.linspace(1, 0, x)[:, None]
                out[i0 + x :] = 0
            out[i0 : i0 + len(seg)] += seg * g[:, None]
        if T["shelf"]:
            low = sosfilt(butter(1, 4000, "lowpass", fs=SR, output="sos"), out, axis=0)
            out = low + 10 ** (T["shelf"] / 20) * (out - low)
        out[: int(0.15 * SR)] *= np.linspace(0, 1, int(0.15 * SR))[:, None]
        wav = os.path.join(tmp, "mix.wav")
        ffmpeg("-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", _raw(out, tmp), "-c:a", "pcm_f32le", wav)
        info = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        lufs = float(info.split("Integrated loudness:")[1].split("I:")[1].split("LUFS")[0])
        dst = os.path.join(ROOT, "public", "music", "perso.mp3" if T.get("file") else f"mixkit-{name}.mp3")
        ffmpeg("-i", wav, "-af", f"volume={-13.8 - lufs:.2f}dB,alimiter=limit=0.84:level=false:attack=3:release=80", "-ar", str(SR), "-b:a", "256k", dst)
    print(f"{name} : {T['title']}, gain {-13.8 - lufs:.1f} dB")


def _raw(x, tmp):
    p = os.path.join(tmp, "mix.raw")
    x.astype(np.float32).tofile(p)
    return p


if __name__ == "__main__":
    if len(sys.argv) == 5 and os.path.isfile(sys.argv[1]):
        f, bpm, first, bar = sys.argv[1:]
        TRACKS["perso"] = dict(file=f, title=os.path.basename(f), bpm=float(bpm), film=float(bpm), first=float(first), parts=[(0, int(bar))], shelf=0)
        build("perso")
    else:
        for n in sys.argv[1:] or TRACKS:
            build(n)
