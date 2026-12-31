import { Config } from "@remotion/cli/config";

// Dans le conteneur, on réutilise le Chromium headless déjà installé.
// Sur ta machine, supprime cette ligne : Remotion téléchargera le sien.
if (process.env.REMOTION_BROWSER ?? "/opt/pw-browsers/chromium_headless_shell") {
  const fs = require("fs");
  const p = process.env.REMOTION_BROWSER ?? "/opt/pw-browsers/chromium_headless_shell";
  if (fs.existsSync(p)) Config.setBrowserExecutable(p);
}
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setChromiumOpenGlRenderer("angle"); // caméra 3D dans les photos
