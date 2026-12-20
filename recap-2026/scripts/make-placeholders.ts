// Génère les visuels de remplacement (public/placeholders/<id>.jpg) à partir de PHOTOS.
// À relancer seulement si tu ajoutes une entrée à PHOTOS sans photo.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { PHOTOS } from "../src/config";
import { placeholderSvg } from "../src/lib/placeholder";

const main = async () => {
  mkdirSync("public/placeholders", { recursive: true });
  for (const [id, def] of Object.entries(PHOTOS)) {
    await sharp(Buffer.from(placeholderSvg(def.placeholder))).jpeg({ quality: 90 }).toFile(`public/placeholders/${id}.jpg`);
    console.log(`public/placeholders/${id}.jpg`);
  }
};
main();
