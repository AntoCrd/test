/**
 * npm run render                -> out/recap-2026-vertical.mp4 + out/recap-2026-horizontal.mp4
 * npm run render -- vertical    -> un seul format
 * npm run render -- --no-music  -> versions sans musique (bruitages gardés), pour ajouter un son dans l'appli
 * npm run render -- vertical --audio -> refait seulement le son d'une vidéo déjà rendue (images inchangées)
 * npm run render -- vertical --audio --music=music/x.mp3 -> idem avec une autre musique du même tempo
 * --name=xxx ajoute un suffixe au nom du fichier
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
// REMOTION_BPM=140 npm run render -- vertical --no-music : film réglé sur le tempo d'un titre à ajouter dans l'appli
// REMOTION_END=days | lock : choix de la fin (ENDING dans src/config.ts)
const envVariables: Record<string, string> = Object.fromEntries(["REMOTION_BPM", "REMOTION_END"].flatMap((k) => (process.env[k] ? [[k, process.env[k] as string]] : [])));
const name = args.find((a) => a.startsWith("--name="))?.split("=")[1];
// --frames=a-b : seulement ces images, sans le son (pour ne refaire qu'un bout, à recoller avec ffmpeg concat puis --audio)
const range = args.find((a) => a.startsWith("--frames="))?.split("=")[1].split("-").map(Number) as [number, number] | undefined;
const every = Number(args.find((a) => a.startsWith("--every="))?.split("=")[1] ?? 2);
const at = args.find((a) => a.startsWith("--at="))?.split("=")[1];
const formats = (["vertical", "horizontal"] as const).filter((f) => args.includes(f) || !args.some((a) => a === "vertical" || a === "horizontal"));
const browserExecutable = [process.env.REMOTION_BROWSER, "/opt/pw-browsers/chromium_headless_shell"].find((p) => p && fs.existsSync(p)) ?? null;

/** Niveau final (environ -14 LUFS) et limiteur, sans toucher aux images. */
const master = (video: string, audio: string) => {
  const tmp = video.replace(".mp4", ".tmp.mp4");
  const af = "volume=2.2dB,alimiter=limit=0.87:level=false:attack=3:release=60";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", tmp]);
  fs.renameSync(tmp, video);
};

(async () => {
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
  for (const format of formats) {
    const inputProps = { format, music: noMusic ? false : (musicFile ?? true) };
    const composition = await selectComposition({ serveUrl, id: "Recap", inputProps, browserExecutable, envVariables });
    if (stills) {
      const dir = path.join(root, "out/stills", format);
      fs.mkdirSync(dir, { recursive: true });
      const times = at ? at.split(",").map(Number) : Array.from({ length: Math.floor(TIMELINE.end / every) }, (_, i) => i * every);
      for (const s of times) {
        const frame = Math.min(composition.durationInFrames - 1, Math.round(s * TIMELINE.fps));
        const output = path.join(dir, `t${s.toFixed(2).padStart(5, "0")}.png`);
        await renderStill({ serveUrl, envVariables, composition, inputProps, frame, output, browserExecutable, scale: 0.5 });
        console.log(`${format} ${s}s -> ${path.relative(root, output)}`);
      }
    } else {
      const outputLocation = path.join(root, `out/recap-2026-${format}${name ? `-${name}` : ""}${noMusic ? "-sans-musique" : ""}.mp4`);
      if (audioOnly) {
        const wav = outputLocation.replace(".mp4", ".wav");
        await renderMedia({ serveUrl, envVariables, composition, inputProps, codec: "wav", outputLocation: wav, browserExecutable });
        master(outputLocation, wav);
        fs.rmSync(wav);
        console.log(`✓ son refait : ${path.relative(root, outputLocation)}`);
        continue;
      }
      let last = -1;
      await renderMedia({
        serveUrl,
        envVariables,
        composition,
        inputProps,
        codec: "h264",
        ...(range ? { frameRange: [range[0], Math.min(range[1], composition.durationInFrames - 1)] as [number, number], muted: true } : {}),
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
      if (!noMusic && !range) master(outputLocation, outputLocation);
      console.log(`✓ ${path.relative(root, outputLocation)}`);
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
