import { ART, camera, frameRect, isWide, OPENING, type Rect } from "./layout";
import { Ripple } from "./ripple";
import { DUST_FRAG, DUST_VERT, SCENE_FRAG, SCENE_VERT } from "./shaders";

const DISSOLVE = 1.7; // seconds for the last of the liquid to clear
const ZOOM_DELAY = 1.05;
const ZOOM = 3.4;
const SWIPE_NEEDED = 0.75; // of the mirror's width

const loadImage = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

const easeInOut = (t: number) => {
  // gentle start, long soft landing
  const s = t * t * (3 - 2 * t);
  return s * 0.55 + (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) * 0.45;
};
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

type Options = {
  canvas: HTMLCanvasElement;
  /** Where the hero image sits on screen: the zoom has to land exactly on it. */
  heroRect: () => Rect;
  onReady: () => void;
  onOpening: () => void;
  onArrive: () => void;
  onFail: () => void;
};

export class MirrorScene {
  private gl: WebGL2RenderingContext;
  private scene!: WebGLProgram;
  private dust!: WebGLProgram;
  private uniforms = new Map<string, WebGLUniformLocation | null>();
  private textures: Record<string, WebGLTexture> = {};
  private mirror = new Ripple(84, 116, 0.986);
  private lake = new Ripple(96, 220, 0.98);
  private art = ART.tall;
  private W = 0;
  private H = 0;
  private quality = 1;
  private raf = 0;
  private last = 0;
  private time = 0;
  private carry = 0;
  private nextDrop = 0.6;
  private openedAt = -1;
  private arrived = false;
  private dead = false;
  private swiped = 0;
  private pointer: { x: number; y: number } | null = null;
  private touch: [number, number] = [0, 0];
  private slow = 0;
  private artRequest = 0;

  constructor(private o: Options) {
    const gl = o.canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    o.canvas.addEventListener("webglcontextlost", this.lost);
  }

  async start() {
    const gl = this.gl;
    this.scene = this.program(SCENE_VERT, SCENE_FRAG);
    this.dust = this.program(DUST_VERT, DUST_FRAG);
    this.resize();
    const [frame, pond] = await Promise.all([loadImage("/lotus/frame.webp"), loadImage("/lotus/pond.webp"), this.loadArt()]);
    if (this.dead) return;
    this.textures.frame = this.texture(frame, true);
    this.textures.pond = this.texture(pond, false, true);
    this.textures.mirrorSim = this.simTexture(this.mirror);
    this.textures.lakeSim = this.simTexture(this.lake);

    const seeds = new Float32Array(56 * 4).map(() => Math.random());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    window.addEventListener("resize", this.resize);
    this.last = performance.now();
    this.frame(this.last);
    this.o.onReady();
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.o.canvas.removeEventListener("webglcontextlost", this.lost);
    for (const t of Object.values(this.textures)) this.gl.deleteTexture(t);
  }

  /* ---------------- input ---------------- */

  /** `pressed` is true for touch and for a held mouse button; hovering only stirs the water. */
  move(x: number, y: number, pressed: boolean) {
    const from = this.pointer ?? { x, y };
    this.pointer = { x, y };
    if (this.openedAt >= 0) return;
    const dist = Math.hypot(x - from.x, y - from.y);
    const f = frameRect(this.W, this.H);
    const a = f.w * OPENING.a;
    const b = f.h * OPENING.b;
    const cx = f.x + f.w * OPENING.cx;
    const cy = f.y + f.h * OPENING.cy;
    const steps = Math.min(24, Math.max(1, Math.ceil(dist / (a / 14))));
    const push = pressed ? 0.16 : 0.05;
    for (let i = 1; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      const qx = (px - cx) / a;
      const qy = (py - cy) / b;
      if (qx * qx + qy * qy < 1.05) {
        this.mirror.drop(qx / 2.08 + 0.5, qy / 2.08 + 0.5, 2.6, push, pressed ? 0.17 : 0, 11);
        if (pressed) {
          this.swiped += dist / steps / (2 * a);
          this.touch = [qx, qy];
        }
      } else if (py > this.horizonY()) {
        this.lake.drop(px / this.W, py / this.H, 2.2, push * 0.7);
      }
    }
    if (pressed && this.swiped > SWIPE_NEEDED) this.open();
  }

  press(x: number, y: number) {
    this.pointer = null;
    this.move(x, y, true);
    const f = frameRect(this.W, this.H);
    const qx = (x - f.x) / f.w - OPENING.cx;
    const qy = (y - f.y) / f.h - OPENING.cy;
    if (Math.hypot(qx / OPENING.a, qy / OPENING.b) < 1) {
      this.swiped += 0.2; // patient tapping works too
      this.mirror.drop(qx / OPENING.a / 2.08 + 0.5, qy / OPENING.b / 2.08 + 0.5, 4, 0.7);
    }
  }

  release() {
    this.pointer = null;
  }

  /** Dissolve the glass and travel through it. */
  open() {
    if (this.openedAt >= 0 || this.arrived) return;
    this.openedAt = this.time;
    this.mirror.drop(this.touch[0] / 2.08 + 0.5, this.touch[1] / 2.08 + 0.5, 6, 0.9);
    this.o.onOpening();
  }

  /* ---------------- drawing ---------------- */

  private frame = (now: number) => {
    if (this.dead) return;
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.05, Math.max(0, raw));
    this.time += dt;
    this.adapt(raw);

    if (this.openedAt < 0 && this.time > this.nextDrop) {
      this.nextDrop = this.time + 2.2 + Math.random() * 1.6;
      this.mirror.drop(0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4, 3.4, 0.42);
      this.lake.drop(0.1 + Math.random() * 0.8, 0.62 + Math.random() * 0.34, 2.4, 0.3);
    }
    this.carry += dt * 120;
    const healing = this.openedAt < 0 ? 0.9975 : 1;
    while (this.carry >= 1) {
      this.mirror.step(healing);
      if (Math.floor(this.carry) % 2 === 0) this.lake.step();
      this.carry--;
    }
    if (this.openedAt < 0) this.swiped = Math.max(0, this.swiped - dt * 0.06);
    this.mirror.pack();
    this.lake.pack();

    const since = this.openedAt < 0 ? 0 : this.time - this.openedAt;
    const zoomT = clamp01((since - ZOOM_DELAY) / ZOOM);
    this.draw(clamp01(since / DISSOLVE), clamp01(since / 0.9), easeInOut(zoomT));
    if (zoomT >= 1 && !this.arrived) {
      this.arrived = true;
      this.o.onArrive();
      return; // the last frame equals the hero image, so there is nothing left to animate
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private draw(reveal: number, glow: number, zoom: number) {
    const { gl, W, H, textures: t } = this;
    const cam = camera(W, H, this.o.heroRect(), this.art, zoom);
    const scale = this.o.canvas.width / W;
    gl.viewport(0, 0, this.o.canvas.width, this.o.canvas.height);

    this.upload(t.mirrorSim, this.mirror);
    this.upload(t.lakeSim, this.lake);

    gl.useProgram(this.scene);
    const names = ["lake", "frame", "garden", "pond", "mirrorSim", "lakeSim"];
    const samplers = ["uLakeTex", "uFrameTex", "uGardenTex", "uPondTex", "uMirrorSim", "uLakeSim"];
    names.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t[n]);
      gl.uniform1i(this.u(this.scene, samplers[i]), i);
    });
    const rect = (name: string, r: Rect) => gl.uniform4f(this.u(this.scene, name), r.x, r.y, r.w, r.h);
    rect("uLake", cam.lake);
    rect("uFrame", cam.frame);
    rect("uGarden", cam.garden);
    gl.uniform4f(this.u(this.scene, "uOpen"), cam.opening.x, cam.opening.y, cam.opening.a, cam.opening.b);
    gl.uniform2f(this.u(this.scene, "uTouch"), ...this.touch);
    gl.uniform2f(this.u(this.scene, "uSun"), ...this.art.sun);
    gl.uniform1f(this.u(this.scene, "uHorizon"), this.art.horizon);
    gl.uniform1f(this.u(this.scene, "uReveal"), reveal);
    this.common(this.scene, scale, glow, zoom);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(this.dust);
    this.common(this.dust, scale, glow, zoom);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, 56);
  }

  private common(p: WebGLProgram, scale: number, glow: number, zoom: number) {
    const gl = this.gl;
    gl.uniform2f(this.u(p, "uView"), this.W, this.H);
    gl.uniform1f(this.u(p, "uScale"), scale);
    gl.uniform1f(this.u(p, "uTime"), this.time);
    gl.uniform1f(this.u(p, "uGlow"), glow);
    gl.uniform1f(this.u(p, "uZoom"), zoom);
  }

  /* ---------------- plumbing ---------------- */

  private lost = (e: Event) => {
    e.preventDefault();
    this.destroy();
    this.o.onFail();
  };

  private horizonY() {
    const cam = camera(this.W, this.H, this.o.heroRect(), this.art, 0);
    return cam.lake.y + cam.lake.h * this.art.horizon;
  }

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
    this.o.canvas.width = Math.round(this.W * dpr);
    this.o.canvas.height = Math.round(this.H * dpr);
  }

  private resize = () => {
    this.W = this.o.canvas.clientWidth;
    this.H = this.o.canvas.clientHeight;
    this.size();
    const art = ART[isWide(window.innerWidth, window.innerHeight) ? "wide" : "tall"];
    if (art !== this.art && this.textures.garden) void this.loadArt().catch(() => undefined);
  };

  /** Lake and garden come in a portrait and a landscape version. */
  private async loadArt() {
    const request = ++this.artRequest;
    const art = ART[isWide(window.innerWidth, window.innerHeight) ? "wide" : "tall"];
    const [lake, garden] = await Promise.all([loadImage(art.lake), loadImage(art.garden)]);
    if (this.dead || request !== this.artRequest) return;
    if (this.textures.lake) this.gl.deleteTexture(this.textures.lake);
    if (this.textures.garden) this.gl.deleteTexture(this.textures.garden);
    this.textures.lake = this.texture(lake);
    this.textures.garden = this.texture(garden);
    this.art = art;
  }

  private texture(img: HTMLImageElement, alpha = false, mirrored = false) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const wrap = mirrored ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }

  private simTexture(r: Ripple) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    // Half-float textures can be filtered on every WebGL2 device; the driver converts the floats
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, r.cols, r.rows, 0, gl.RGBA, gl.FLOAT, r.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }

  private upload(t: WebGLTexture, r: Ripple) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, r.cols, r.rows, gl.RGBA, gl.FLOAT, r.data);
  }

  private u(p: WebGLProgram, name: string) {
    const key = (p === this.scene ? "s:" : "d:") + name;
    if (!this.uniforms.has(key)) this.uniforms.set(key, this.gl.getUniformLocation(p, name));
    return this.uniforms.get(key)!;
  }

  private program(vert: string, frag: string) {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
      throw new Error(`Shader failed: ${gl.getProgramInfoLog(p)}\n${log}`);
    }
    return p;
  }
}
