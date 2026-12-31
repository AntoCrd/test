#!/usr/bin/env bash
# Étalonnage « ciné » commun à toutes les images : noirs légèrement relevés, contraste doux,
# ombres un peu bleu-vert, hautes lumières chaudes (le vignettage est ajouté par la vidéo).
#   public/media-src/photos/*.jpg  ->  public/photos/*.jpg
#   public/media-src/videos/*.mp4  ->  public/videos/*.mp4
# Usage : bash scripts/grade-media.sh   (relance-le après avoir ajouté ou remplacé une image)
set -euo pipefail
cd "$(dirname "$0")/.."
GRADE="curves=master='0/0.035 0.22/0.19 0.5/0.5 0.8/0.84 1/0.97',colorbalance=rs=-0.05:gs=-0.005:bs=0.06:rm=0.01:bm=-0.01:rh=0.06:gh=0.015:bh=-0.06,eq=saturation=1.06"
mkdir -p public/photos public/videos
for f in public/media-src/photos/*.jpg; do
  ffmpeg -v error -y -i "$f" -vf "$GRADE" -q:v 2 "public/photos/$(basename "$f")"
done
for f in public/media-src/videos/*.mp4; do
  ffmpeg -v error -y -i "$f" -vf "$GRADE" -an -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p -movflags +faststart "public/videos/$(basename "$f")"
done
echo "ok"
