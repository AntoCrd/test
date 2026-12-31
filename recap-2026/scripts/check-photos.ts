/**
 * npm run check-photos
 * Vérifie chaque image utilisée dans STORY (src/config.ts) : fichier présent, et assez grande
 * pour chaque format (agrandie plus de 1,8 fois, elle sera un peu moins nette).
 */
import fs from "fs";
import path from "path";
import { MEDIA } from "../src/media.generated";
import { SHOTS } from "../src/lib/story";
import { LAYOUTS } from "../src/layout";

const root = path.resolve(__dirname, "..");
const MAX_UPSCALE = 1.8;
let ok = 0;
for (const { step } of SHOTS) {
  const m = MEDIA[step.id];
  if (!fs.existsSync(path.join(root, "public", m.src))) {
    console.error(`✗ ${step.id} : fichier introuvable (public/${m.src})`);
    process.exitCode = 1;
    continue;
  }
  const soft = Object.entries(LAYOUTS)
    .map(([f, L]) => ({ f, up: Math.max(L.W / m.w, L.H / m.h) }))
    .filter((x) => x.up > MAX_UPSCALE);
  if (soft.length) console.warn(`⚠️  ${step.id} (${m.w}×${m.h}) : ${soft.map((x) => `agrandie ${x.up.toFixed(1)}× en ${x.f}`).join(", ")}`);
  else ok++;
}
console.log(`${ok} plans sur ${SHOTS.length} sont nets dans les deux formats.`);
