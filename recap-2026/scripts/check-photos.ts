/**
 * npm run check-photos
 * Vérifie chaque photo déclarée dans src/config.ts :
 *  - trop petite pour le plein écran (petit côté < 1080 px)
 *  - probablement floue (variance du Laplacien trop faible)
 * Les photos signalées sont écrites dans src/photo-report.generated.ts :
 * elles restent dans les vignettes et la mosaïque, mais ne sont plus utilisées en grand.
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { PHOTOS } from "../src/config";

const root = path.resolve(__dirname, "..");
const MIN_SIDE = 900; // en dessous, la photo est signalée (agrandie, elle sera moins nette)
const BLUR_THRESHOLD = 45;

(async () => {
  const flagged: string[] = [];
  const used = new Set<string>();
  for (const [id, def] of Object.entries(PHOTOS)) {
    if (!def.src || def.src.endsWith(".mp4")) continue;
    const file = path.join(root, "public", def.src);
    used.add(path.resolve(file));
    if (!fs.existsSync(file)) {
      console.error(`✗ ${id} : fichier introuvable (${def.src})`);
      process.exitCode = 1;
      continue;
    }
    const meta = await sharp(file).rotate().metadata();
    const w = meta.autoOrient?.width ?? meta.width ?? 0;
    const h = meta.autoOrient?.height ?? meta.height ?? 0;
    const { data } = await sharp(file)
      .rotate()
      .resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
      .greyscale()
      .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0], offset: 128 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    let sum = 0;
    let sq = 0;
    for (const v of data) {
      sum += v;
      sq += v * v;
    }
    const variance = sq / data.length - (sum / data.length) ** 2;
    const problems: string[] = [];
    if (Math.min(w, h) < MIN_SIDE) problems.push(`trop petite (${w}×${h}, il faut au moins ${MIN_SIDE} px sur le petit côté)`);
    if (variance < BLUR_THRESHOLD) problems.push(`semble floue (netteté ${variance.toFixed(0)} < ${BLUR_THRESHOLD})`);
    if (problems.length) {
      flagged.push(id);
      console.warn(`⚠️  ${id} (${def.src}) : ${problems.join(", ")} → elle sera un peu moins nette en plein écran`);
    } else {
      console.log(`✓ ${id} (${def.src}) ${w}×${h}, netteté ${variance.toFixed(0)}`);
    }
  }
  const dir = path.join(root, "public/photos");
  const unused = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => !f.startsWith(".") && !used.has(path.resolve(dir, f)))
    : [];
  if (unused.length) console.log(`ℹ️  Fichiers non utilisés dans public/photos : ${unused.join(", ")}`);
  if (used.size === 0) console.log("Aucune photo déclarée (src: null partout) : la vidéo utilise les visuels de remplacement.");
  fs.writeFileSync(
    path.join(root, "src/photo-report.generated.ts"),
    `// Fichier généré par \`npm run check-photos\` : ne pas modifier à la main.\n// Photos trop petites ou floues : affichées en plus petit, sur un fond flou.\nexport const NOT_FOR_LARGE: string[] = ${JSON.stringify(flagged)};\n`,
  );
})();
