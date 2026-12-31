import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * Caméra 3D dans une photo : la carte de profondeur (public/media/depth/<id>.png, blanc = proche)
 * fait bouger le premier plan plus vite que le fond, comme un vrai travelling.
 */
export type DollyView = {
  /** Position et taille de la photo dans le cadre (px), sans relief. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Point visé par la caméra (0..1 dans la photo). */
  focus: [number, number];
  /** Avancée de la caméra : 0 = photo à plat, 0.15 = le premier plan grossit de 15 % de plus que le fond. */
  push: number;
  /** Glissement latéral du premier plan (fraction de la largeur de la photo). */
  slide: number;
};

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D img, dep; uniform vec2 res, off, size, focus; uniform float push, slide; out vec4 o;
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 p = (px - off) / size;
  vec2 s = p;
  for (int i = 0; i < 9; i++) {
    float d = texture(dep, clamp(s, 0., 1.)).r;
    vec2 q = focus + (p - focus - vec2(slide * (d - .45), 0.)) / (1. + push * d);
    s = mix(s, q, .8);
  }
  o = vec4(texture(img, clamp(s, .001, .999)).rgb, 1.);
}`;

type GL = { gl: WebGL2RenderingContext; u: Record<string, WebGLUniformLocation | null> };

const setup = (canvas: HTMLCanvasElement, img: TexImageSource, dep: TexImageSource): GL => {
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error("WebGL2 indisponible");
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  [img, dep].forEach((source, k) => {
    gl.activeTexture(gl.TEXTURE0 + k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, k === 0 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (k === 0) gl.generateMipmap(gl.TEXTURE_2D);
  });
  const u: GL["u"] = {};
  for (const n of ["img", "dep", "res", "off", "size", "focus", "push", "slide"]) u[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(u.img, 0);
  gl.uniform1i(u.dep, 1);
  return { gl, u };
};

const load = async (src: string) => {
  const im = new Image();
  im.src = src;
  await im.decode();
  return im;
};

export const Dolly: React.FC<{ src: string; W: number; H: number; view: DollyView }> = ({ src, W, H, view }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const ctx = useRef<GL | null>(null);
  const [handle] = useState(() => delayRender(`photo ${src}`));
  const [ready, setReady] = useState(false);
  const cw = Math.max(2, Math.round(W));
  const ch = Math.max(2, Math.round(H));

  useEffect(() => {
    let live = true;
    const depth = src.replace("/photos/", "/depth/").replace(/\.jpg$/, ".png");
    Promise.all([load(staticFile(src)), load(staticFile(depth))]).then(([img, dep]) => {
      if (!live || !ref.current) return;
      ctx.current = setup(ref.current, img, dep);
      setReady(true);
    });
    return () => {
      live = false;
      ctx.current?.gl.getExtension("WEBGL_lose_context")?.loseContext();
      ctx.current = null;
      continueRender(handle);
    };
  }, [src, handle]);

  useLayoutEffect(() => {
    if (!ready || !ctx.current) return;
    const { gl, u } = ctx.current;
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(u.res, cw, ch);
    gl.uniform2f(u.off, view.x, view.y);
    gl.uniform2f(u.size, view.w, view.h);
    gl.uniform2f(u.focus, view.focus[0], view.focus[1]);
    gl.uniform1f(u.push, view.push);
    gl.uniform1f(u.slide, view.slide);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
    continueRender(handle);
  });

  return <canvas ref={ref} width={cw} height={ch} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};
