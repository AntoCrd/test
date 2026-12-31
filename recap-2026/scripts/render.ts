/**
 * npm run render                -> out/recap-2026-vertical.mp4 + out/recap-2026-horizontal.mp4
 * npm run render -- vertical    -> un seul format
 * npm run render -- --no-music  -> versions sans musique (bruitages gardés), pour ajouter un son dans l'appli
 * npm run render -- vertical --audio -> refait seulement le son d'une vidéo déjà rendue (images inchangées)
 * npm run render -- vertical --audio --music=music/x.mp3 -> idem avec une autre musique du même tempo
 * npm run stills                -> une image toutes les 2 s dans out/stills/<format>/
 */
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { TIMELINE } from "../src/config";

const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const stills = args.includes("--stills");
const noMusic = args.includes("--no-music");
const audioOnly = args.includes("--audio");
const musicFile = args.find((a) => a.startsWith("--music="))?.split("=")[1];
const every = Number(args.find((a) => a.startsWith("--every="))?.split("=")[1] ?? 2);
const at = args.find((a) => a.startsWith("--at="))?.split("=")[1];
const formats = (["vertical", "horizontal"] as const).filter((f) => args.includes(f) || !args.some((a) => a === "vertical" || a === "horizontal"));
const browserExecutable = [process.env.REMOTION_BROWSER, "/opt/pw-browsers/chromium_headless_shell"].find((p) => p && fs.existsSync(p)) ?? null;

(async () => {
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
  for (const format of formats) {
    const inputProps = { format, music: noMusic ? false : (musicFile ?? true) };
    const composition = await selectComposition({ serveUrl, id: "Recap", inputProps, browserExecutable });
    if (stills) {
      const dir = path.join(root, "out/stills", format);
      fs.mkdirSync(dir, { recursive: true });
      const times = at ? at.split(",").map(Number) : Array.from({ length: Math.floor(TIMELINE.end / every) }, (_, i) => i * every);
      for (const s of times) {
        const frame = Math.min(composition.durationInFrames - 1, Math.round(s * TIMELINE.fps));
        const output = path.join(dir, `t${s.toFixed(2).padStart(5, "0")}.png`);
        await renderStill({ serveUrl, composition, inputProps, frame, output, browserExecutable, scale: 0.5 });
        console.log(`${format} ${s}s -> ${path.relative(root, output)}`);
      }
    } else {
      const outputLocation = path.join(root, `out/recap-2026-${format}${noMusic ? "-sans-musique" : ""}.mp4`);
      if (audioOnly) {
        const wav = outputLocation.replace(".mp4", ".wav");
        const tmp = outputLocation.replace(".mp4", ".tmp.mp4");
        await renderMedia({ serveUrl, composition, inputProps, codec: "wav", outputLocation: wav, browserExecutable });
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", outputLocation, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", tmp]);
        fs.renameSync(tmp, outputLocation);
        fs.rmSync(wav);
        console.log(`✓ son refait : ${path.relative(root, outputLocation)}`);
        continue;
      }
      let last = -1;
      await renderMedia({
        serveUrl,
        composition,
        inputProps,
        codec: "h264",
        crf: 16,
        pixelFormat: "yuv420p",
        colorSpace: "bt709",
        audioCodec: "aac",
        outputLocation,
        browserExecutable,
        offthreadVideoCacheSizeInBytes: 1024 * 1024 * 1024, // évite de saturer la mémoire (beaucoup de vidéos)
        onProgress: ({ progress }) => {
          const p = Math.floor(progress * 20);
          if (p !== last) {
            last = p;
            console.log(`${format}: ${Math.round(progress * 100)}%`);
          }
        },
      });
      console.log(`✓ ${path.relative(root, outputLocation)}`);
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
