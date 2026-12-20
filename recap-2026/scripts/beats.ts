/**
 * npm run beats
 * Analyse l'extrait de musique (MUSIC.src à partir de MUSIC.startFrom) et écrit
 * src/beats.generated.ts. Les coupes de photos sont ensuite calées sur les beats
 * (CUTS.snapToBeats dans src/config.ts).
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { MUSIC, TIMELINE } from "../src/config";

const root = path.resolve(__dirname, "..");
const out = path.join(root, "src/beats.generated.ts");
const write = (bpm: number | null, beats: number[], strong: number[]) =>
  fs.writeFileSync(
    out,
    `// Fichier généré par \`npm run beats\` : ne pas modifier à la main.\n// Instants des beats (en secondes, relatifs au début de l'extrait).\nexport const BEATS: { bpm: number | null; beats: number[]; strong: number[] } = ${JSON.stringify({ bpm, beats, strong })};\n`,
  );

if (!MUSIC.src) {
  console.log("Pas de musique (MUSIC.src = null) : coupes régulières.");
  write(null, [], []);
  process.exit(0);
}

const SR = 22050;
const pcm = execFileSync(
  "ffmpeg",
  ["-v", "error", "-ss", String(MUSIC.startFrom), "-t", String(TIMELINE.end), "-i", path.join(root, "public", MUSIC.src), "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"],
  { maxBuffer: 1 << 28 },
);
const x = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
const HOP = 256;
const WIN = 1024;
const n = Math.floor((x.length - WIN) / HOP);
const hopT = HOP / SR;

// Enveloppe d'attaque : différence positive de log-énergie sur 3 bandes grossières.
const bands = [0.0, 0.0, 0.0];
const prev = [0, 0, 0];
const env = new Float32Array(n);
let lp1 = 0;
let lp2 = 0;
for (let i = 0; i < n; i++) {
  const e = [0, 0, 0];
  for (let j = 0; j < WIN; j++) {
    const s = x[i * HOP + j];
    lp1 += 0.08 * (s - lp1); // graves
    lp2 += 0.35 * (s - lp2); // médiums
    e[0] += lp1 * lp1;
    e[1] += (lp2 - lp1) * (lp2 - lp1);
    e[2] += (s - lp2) * (s - lp2); // aigus
  }
  let flux = 0;
  for (let b = 0; b < 3; b++) {
    bands[b] = Math.log(1e-9 + e[b]);
    flux += Math.max(0, bands[b] - prev[b]) * (b === 0 ? 1.5 : 1);
    prev[b] = bands[b];
  }
  env[i] = i === 0 ? 0 : flux;
}

// Tempo par autocorrélation (70–180 BPM).
let bestLag = 0;
let bestScore = -1;
for (let bpm = 70; bpm <= 180; bpm += 0.5) {
  const lag = 60 / bpm / hopT;
  let s = 0;
  for (let i = 0; i + lag * 2 < n; i++) s += env[i] * (env[Math.round(i + lag)] + 0.5 * env[Math.round(i + 2 * lag)]);
  const w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2)); // préférence douce autour de 120
  if (s * w > bestScore) {
    bestScore = s * w;
    bestLag = lag;
  }
}
const period = bestLag * hopT;

// Phase : décalage qui maximise l'énergie sur la grille.
let bestOff = 0;
let bestSum = -1;
for (let off = 0; off < period; off += hopT) {
  let s = 0;
  for (let t = off; t < TIMELINE.end; t += period) s += env[Math.round(t / hopT)] ?? 0;
  if (s > bestSum) {
    bestSum = s;
    bestOff = off;
  }
}
const beats: number[] = [];
for (let t = bestOff; t < TIMELINE.end; t += period) {
  // affinage local ±40 ms sur le pic d'attaque
  const c = Math.round(t / hopT);
  const r = Math.round(0.04 / hopT);
  let k = c;
  for (let i = Math.max(0, c - r); i <= Math.min(n - 1, c + r); i++) if (env[i] > env[k]) k = i;
  beats.push(Number((k * hopT).toFixed(3)));
}
// Temps forts : la position modulo 4 la plus énergique.
const sums = [0, 0, 0, 0];
beats.forEach((b, i) => (sums[i % 4] += env[Math.round(b / hopT)] ?? 0));
const phase = sums.indexOf(Math.max(...sums));
const strong = beats.filter((_, i) => i % 4 === phase);
write(Number((60 / period).toFixed(1)), beats, strong);
console.log(`Tempo ≈ ${(60 / period).toFixed(1)} BPM, ${beats.length} beats détectés → src/beats.generated.ts`);
