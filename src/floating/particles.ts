/** Lotus petals and golden light for the opening, drawn on one canvas. */

type Bit = {
  petal: boolean;
  img: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  angle: number;
  phase: number;
  life: number; // seconds left; Infinity for the ambient ones
};

const PETALS = ["/lotus/petal.webp", "/lotus/petala.webp", "/lotus/petalb.webp"];

export class Particles {
  private ctx: CanvasRenderingContext2D;
  private bits: Bit[] = [];
  private petals = PETALS.map((src) => Object.assign(new Image(), { src }));
  private spark = document.createElement("canvas");
  private W = 0;
  private H = 0;
  private time = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.spark.width = this.spark.height = 32;
    const s = this.spark.getContext("2d")!;
    const g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,246,214,1)");
    g.addColorStop(0.18, "rgba(255,220,140,.85)");
    g.addColorStop(0.5, "rgba(230,170,70,.22)");
    g.addColorStop(1, "rgba(230,170,70,0)");
    s.fillStyle = g;
    s.fillRect(0, 0, 32, 32);
    this.resize();
    for (let i = 0; i < 12; i++) this.bits.push(this.ambient(true));
    for (let i = 0; i < 38; i++) this.bits.push(this.ambient(false));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = this.canvas.clientWidth;
    this.H = this.canvas.clientHeight;
    this.canvas.width = this.W * dpr;
    this.canvas.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private ambient(petal: boolean): Bit {
    return {
      petal,
      img: Math.floor(Math.random() * PETALS.length),
      x: Math.random() * this.W,
      y: Math.random() * this.H,
      vx: petal ? 6 + Math.random() * 10 : -4 + Math.random() * 8,
      vy: petal ? 14 + Math.random() * 16 : -8 - Math.random() * 12,
      size: petal ? 12 + Math.random() * 14 : 4 + Math.random() ** 2 * 12,
      spin: (Math.random() - 0.5) * 0.9,
      angle: Math.random() * 6.3,
      phase: Math.random() * 6.3,
      life: Infinity,
    };
  }

  /** Petals and light streaming out of the opening scroll. */
  burst(x: number, y: number, petals: number, sparks: number) {
    for (let i = 0; i < petals + sparks; i++) {
      const petal = i < petals;
      const a = Math.random() * Math.PI * 2;
      const v = (petal ? 70 : 50) + Math.random() * (petal ? 230 : 290);
      this.bits.push({
        ...this.ambient(petal),
        x: x + Math.cos(a) * 18,
        y: y + Math.sin(a) * 10,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.75 - (petal ? 70 : 40),
        size: petal ? 14 + Math.random() * 20 : 6 + Math.random() * 14,
        spin: (Math.random() - 0.5) * 4,
        life: 2.4 + Math.random() * 2.4,
      });
    }
  }

  /** A pinch of gold dust that falls from a moving point. */
  trail(x: number, y: number) {
    const a = Math.random() * Math.PI * 2;
    const v = 8 + Math.random() * 34;
    this.bits.push({ ...this.ambient(false), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 14, size: 5 + Math.random() * 11, life: 0.8 + Math.random() * 1.1 });
  }

  draw(dt: number) {
    const { ctx, W, H } = this;
    this.time += dt;
    ctx.clearRect(0, 0, W, H);
    for (const b of this.bits) {
      const free = b.life === Infinity;
      if (!free) {
        b.life -= dt;
        const drag = Math.exp(-dt * 1.5);
        b.vx *= drag;
        b.vy = b.vy * drag + (b.petal ? 34 : -6) * dt;
      }
      b.x += (b.vx + Math.sin(this.time * 0.8 + b.phase) * (b.petal ? 14 : 5)) * dt;
      b.y += b.vy * dt;
      b.angle += b.spin * dt;
      if (free) {
        if (b.y > H + 30) (b.y = -30), (b.x = Math.random() * W);
        if (b.y < -30) (b.y = H + 20), (b.x = Math.random() * W);
        if (b.x > W + 30) b.x = -30;
        if (b.x < -30) b.x = W + 30;
      }
      const fade = free ? 1 : Math.min(1, b.life / 1.1);
      if (fade <= 0) continue;
      if (b.petal) {
        const img = this.petals[b.img];
        if (!img.complete || !img.naturalWidth) continue;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(this.time * 0.9 + b.phase))); // tumbling
        const h = (b.size * img.naturalHeight) / img.naturalWidth;
        ctx.drawImage(img, -b.size / 2, -h / 2, b.size, h);
        ctx.restore();
      } else {
        ctx.globalAlpha = fade * (0.45 + 0.55 * Math.sin(this.time * 1.6 + b.phase) ** 2);
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(this.spark, b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
        ctx.globalCompositeOperation = "source-over";
      }
    }
    ctx.globalAlpha = 1;
    this.bits = this.bits.filter((b) => b.life > 0);
  }
}
