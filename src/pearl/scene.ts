import type { Rect } from "../intro/layout";
import { Ripple } from "../intro/ripple";
import { SCENE_VERT } from "../intro/shaders";
import { artFor, pearlCamera, type PearlArt } from "./layout";
import { PEARL_FRAG } from "./shader";

/** What the opening is doing right now; the component animates it, the scene draws it. */
export type PearlState = { yaw: number; tilt: number; reveal: number; glow: number; zoom: number };

const loadImage = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

const UNITS = ["lake", "ped", "pearl", "glass", "garden", "sim"] as const;
const SAMPLERS = ["uLakeTex", "uPedTex", "uPearlTex", "uGlassTex", "uGardenTex", "uSim"];

export class PearlScene {
  private gl: WebGL2RenderingContext;
  private program!: WebGLProgram;
  private uniforms = new Map<string, WebGLUniformLocation | null>();
  private tex: Partial<Record<(typeof UNITS)[number], WebGLTexture>> = {};
  private water = new Ripple(96, 220, 0.98);
  private art: PearlArt;
  private W = 0;
  private H = 0;
  private quality = 1;
  private slow = 0;
  private time = 0;
  private carry = 0;
  private nextDrop = 1;
  private artRequest = 0;
  private dead = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private heroRect: () => Rect,
    private onLost: () => void
  ) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    this.art = artFor(window.innerWidth, window.innerHeight);
    canvas.addEventListener("webglcontextlost", this.lost);
  }

  async load() {
    const gl = this.gl;
    this.program = this.link(SCENE_VERT, PEARL_FRAG);
    this.resize();
    const [ped, pearl, glass] = await Promise.all([loadImage("/pearl/pedestal.webp"), loadImage("/pearl/pearl.webp"), loadImage("/pearl/glass.webp"), this.loadArt()]);
    if (this.dead) return;
    this.tex.ped = this.texture(ped, true);
    this.tex.pearl = this.texture(pearl, false);
    this.tex.glass = this.texture(glass, true);
    this.tex.sim = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex.sim);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.water.cols, this.water.rows, 0, gl.RGBA, gl.FLOAT, this.water.data);
    this.clamp();
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    for (const t of Object.values(this.tex)) this.gl.deleteTexture(t);
  }

  /** A fingertip on the water. */
  touch(x: number, y: number) {
    if (y > this.H * 0.45) this.water.drop(x / this.W, y / this.H, 2.4, 0.16);
  }

  resize = () => {
    this.W = this.canvas.clientWidth;
    this.H = this.canvas.clientHeight;
    this.size();
    if (this.tex.garden && artFor(window.innerWidth, window.innerHeight) !== this.art) void this.loadArt().catch(() => undefined);
  };

  draw(s: PearlState, bob: number, raw: number) {
    if (this.dead) return;
    const { gl, W, H, tex } = this;
    const dt = Math.min(0.05, raw);
    this.time += dt;
    this.adapt(raw);
    if (this.time > this.nextDrop) {
      this.nextDrop = this.time + 1.8 + Math.random() * 1.8;
      this.water.drop(0.1 + Math.random() * 0.8, 0.62 + Math.random() * 0.34, 2.4, 0.28);
    }
    for (this.carry += dt * 60; this.carry >= 1; this.carry--) this.water.step();
    this.water.pack();

    const hero = this.heroRect();
    const cam = pearlCamera(W, H, hero, this.art, s.zoom, bob);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    UNITS.forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[name]!);
      gl.uniform1i(this.u(SAMPLERS[i]), i);
    });
    // the ripple texture is still bound to the last unit
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.water.cols, this.water.rows, gl.RGBA, gl.FLOAT, this.water.data);
    const rect = (n: string, r: Rect) => gl.uniform4f(this.u(n), r.x, r.y, r.w, r.h);
    rect("uLake", cam.lake);
    rect("uPed", cam.pedestal);
    rect("uGarden", cam.garden);
    gl.uniform3f(this.u("uSphere"), cam.sphere.x, cam.sphere.y, cam.sphere.r);
    gl.uniform2f(this.u("uView"), W, H);
    gl.uniform2f(this.u("uSun"), ...this.art.sun);
    const f = (n: string, v: number) => gl.uniform1f(this.u(n), v);
    f("uScale", this.canvas.width / W);
    f("uHorizon", this.art.horizon);
    f("uTime", this.time);
    f("uYaw", s.yaw);
    f("uTilt", s.tilt);
    f("uReveal", s.reveal);
    f("uGlow", s.glow);
    f("uZoom", s.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private lost = (e: Event) => {
    e.preventDefault();
    this.destroy();
    this.onLost();
  };

  /** Lower the drawing resolution when a phone cannot keep up. */
  private adapt(raw: number) {
    if (raw > 0.2) return; // tab was hidden
    this.slow = raw > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow > 24 && this.quality > 0.5) {
      this.quality *= 0.78;
      this.slow = 0;
      this.size();
    }
  }

  private size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
  }

  private async loadArt() {
    const request = ++this.artRequest;
    const art = artFor(window.innerWidth, window.innerHeight);
    const [lake, garden] = await Promise.all([loadImage(art.lake), loadImage(art.garden)]);
    if (this.dead || request !== this.artRequest) return;
    if (this.tex.lake) this.gl.deleteTexture(this.tex.lake);
    if (this.tex.garden) this.gl.deleteTexture(this.tex.garden);
    this.tex.lake = this.texture(lake, false);
    this.tex.garden = this.texture(garden, false);
    this.art = art;
  }

  private texture(img: HTMLImageElement, alpha: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    this.clamp();
    return t;
  }

  private clamp() {
    const gl = this.gl;
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  }

  private u(name: string) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    return this.uniforms.get(name)!;
  }

  private link(vert: string, frag: string) {
    const gl = this.gl;
    const p = gl.createProgram()!;
    const shaders = ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const).map(([type, src]) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Shader failed: ${gl.getProgramInfoLog(p)}\n${shaders.map((s) => gl.getShaderInfoLog(s)).join("\n")}`);
    return p;
  }
}
