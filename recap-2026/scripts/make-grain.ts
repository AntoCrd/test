// Génère 8 textures de grain (bruit gris, 512×512) dans public/grain/.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

mkdirSync("public/grain", { recursive: true });
const S = 512;
const main = async () => {
for (let k = 0; k < 8; k++) {
  let s = 1234567 + k * 7919;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const buf = Buffer.alloc(S * S);
  for (let i = 0; i < S * S; i++) {
    // somme de 3 tirages : bruit à peu près gaussien centré sur 128
    buf[i] = Math.max(0, Math.min(255, Math.round(128 + (rnd() + rnd() + rnd() - 1.5) * 110)));
  }
  await sharp(buf, { raw: { width: S, height: S, channels: 1 } }).png().toFile(`public/grain/${k}.png`);
}
};
main().then(() => console.log("ok"));
