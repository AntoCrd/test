import { loadFont } from "@remotion/fonts";
import { registerRoot, staticFile } from "remotion";
import { Root } from "./Root";

for (const file of ["inter-latin-wght-normal.woff2", "inter-latin-ext-wght-normal.woff2"]) {
  loadFont({ family: "Inter", url: staticFile(`fonts/${file}`), weight: "100 900" });
}

registerRoot(Root);
