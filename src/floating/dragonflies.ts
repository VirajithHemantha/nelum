/** Where the pond picture lies on screen (object-fit: cover, centred). */
export type Art = { x: number; y: number; k: number };
type Pt = { x: number; y: number };
type Pose = "fly" | "hover" | "rest";

// The drawn dragonflies: size in the original artwork, and the middle of the body
const SPRITES = {
  fly: { w: 449, h: 458, cx: 292, cy: 249, frames: 6 },
  hover: { w: 641, h: 412, cx: 321, cy: 164, frames: 6 },
  rest: { w: 346, h: 358, cx: 262, cy: 180, frames: 1 },
};
const FEET = { x: -2, y: 74 };
const LEVEL = 16; // degrees that bring the drawn flyer level

// Buds and flower hearts a dragonfly can stand on, in pixels of the portrait picture
const SEATS: Pt[] = [
  { x: 878, y: 712 }, { x: 345, y: 1216 }, { x: 745, y: 516 }, { x: 165, y: 446 }, { x: 28, y: 540 },
  { x: 890, y: 1078 }, { x: 118, y: 1312 }, { x: 512, y: 1622 },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (t: number) => t * t * (3 - 2 * t);

type Fly = Pt & {
  size: number; dir: number; tilt: number; pose: Pose; wing: number;
  from: Pt; via: Pt; to: Pt; t: number; time: number; pause: number;
  seat: number; carrier: number; phase: number;
};

/** A few dragonflies over the pond on one canvas. The first four carry the scroll. */
export class Dragonflies {
  private ctx: CanvasRenderingContext2D;
  private img = {} as Record<Pose, HTMLImageElement>;
  private flies: Fly[] = [];
  private seats: Pt[] = [];
  private W = 0;
  private H = 0;
  private clock = 0;
  private gone = false;
  /** The scroll while it is carried: middle, width and how firmly it is held (1 = on the threads, 0 = let go). */
  load = { x: 0, y: 0, w: 0, hold: 1 };

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
  }

  async ready() {
    await Promise.all(
      (["fly", "hover", "rest"] as Pose[]).map((p) => {
        const i = new Image();
        i.src = `/birds/d-${p}.webp`;
        this.img[p] = i;
        return i.decode();
      })
    );
  }

  resize(art: Art) {
    this.W = this.canvas.clientWidth;
    this.H = this.canvas.clientHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = this.W * d;
    this.canvas.height = this.H * d;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.seats = SEATS.map((s) => ({ x: art.x + s.x * art.k, y: art.y + s.y * art.k })).filter(
      (s) => s.x > 24 && s.x < this.W - 24 && s.y > 60 && s.y < this.H * 0.97
    );
    if (!this.flies.length) this.fill();
    for (const f of this.flies) if (f.seat >= 0) this.takeOff(f);
  }

  private fill() {
    const many = this.W > 700 ? 10 : 8;
    const base = Math.min(92, 30 + this.W * 0.055);
    for (let i = 0; i < many; i++) {
      const carrier = i < 4 ? i : -1;
      const depth = carrier >= 0 ? 0.95 : [0.5, 0.66, 0.85, 1.1][i % 4] * rand(0.9, 1.1);
      const p = this.spot(depth);
      this.flies.push({
        ...p, size: base * depth, dir: Math.random() < 0.5 ? 1 : -1, tilt: 0, pose: "hover", wing: rand(0, 6),
        from: p, via: p, to: p, t: 1, time: 1, pause: rand(0, 2.2), seat: -1, carrier, phase: rand(0, 6.3),
      });
    }
    this.flies.sort((a, b) => a.size - b.size); // the far ones are drawn first
  }

  /** A free place over the water: the smaller (further) ones keep to the upper part of the picture. */
  private spot(depth: number): Pt {
    let p = { x: 0, y: 0 };
    for (let i = 0; i < 12; i++) {
      p = { x: rand(0.05, 0.95) * this.W, y: (depth < 0.75 ? rand(0.08, 0.55) : rand(0.12, 0.86)) * this.H };
      const l = this.load;
      if (Math.abs(p.x - l.x) > l.w * 0.6 || Math.abs(p.y - l.y) > l.w * 0.35) break; // not behind the scroll
    }
    return p;
  }

  private go(f: Fly, to: Pt, pace = 1) {
    const d = Math.hypot(to.x - f.x, to.y - f.y);
    f.from = { x: f.x, y: f.y };
    f.to = to;
    f.via = { x: (f.x + to.x) / 2 + rand(-0.22, 0.22) * d, y: (f.y + to.y) / 2 - rand(-0.05, 0.3) * d };
    f.t = 0;
    f.time = Math.max(0.45, d / (f.size * rand(3.4, 5.2) * pace));
    f.pose = "fly";
  }
  private takeOff(f: Fly) {
    f.seat = -1;
    f.pause = 0;
    f.pose = "hover";
  }

  /** The knot is undone: they all dart away. */
  scatter() {
    this.gone = true;
    for (const f of this.flies) {
      f.seat = -1;
      const a = Math.atan2(f.y - this.load.y, f.x - this.load.x) + rand(-0.4, 0.4), r = Math.max(this.W, this.H) * 0.8;
      f.pause = 0;
      this.go(f, { x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r }, 1.5);
    }
  }

  draw(dt: number) {
    this.clock += dt;
    const c = this.ctx, l = this.load;
    c.clearRect(0, 0, this.W, this.H);
    for (const f of this.flies) {
      f.wing = (f.wing + dt * 32) % 6;
      if (f.carrier >= 0 && l.hold >= 1) this.carry(f);
      else this.wander(f, dt);
    }
    // the golden threads
    if (l.hold > 0)
      for (const f of this.flies) {
        if (f.carrier < 0) continue;
        const end = { x: l.x + [-0.44, -0.4, 0.4, 0.44][f.carrier] * l.w, y: l.y - l.w * 0.03 };
        c.strokeStyle = `rgba(255,226,150,${0.85 * Math.min(1, l.hold)})`;
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.quadraticCurveTo((f.x + end.x) / 2, (f.y + end.y) / 2 + 4, end.x, end.y);
        c.stroke();
      }
    for (const f of this.flies) this.paint(f);
  }

  private carry(f: Fly) {
    const l = this.load, i = f.carrier;
    f.x = l.x + [-0.5, -0.2, 0.2, 0.5][i] * l.w + Math.sin(this.clock * 2.3 + f.phase) * 4;
    f.y = l.y - [0.33, 0.47, 0.47, 0.33][i] * l.w + Math.cos(this.clock * 2.9 + f.phase) * 4;
    f.pose = "hover";
    f.dir = i < 2 ? 1 : -1;
    f.tilt = i < 2 ? -7 : 7;
    f.pause = rand(0.1, 0.9);
    f.t = 1;
  }

  private wander(f: Fly, dt: number) {
    if (f.t < 1) {
      f.t = Math.min(1, f.t + dt / f.time);
      const t = smooth(f.t), u = 1 - t, ox = f.x, oy = f.y;
      f.x = u * u * f.from.x + 2 * u * t * f.via.x + t * t * f.to.x;
      f.y = u * u * f.from.y + 2 * u * t * f.via.y + t * t * f.to.y;
      const vx = f.x - ox, vy = f.y - oy;
      if (Math.abs(vx) > 0.15) f.dir = Math.sign(vx);
      const want = LEVEL + Math.max(-26, Math.min(26, (Math.atan2(vy, Math.abs(vx) + 0.01) * 180) / Math.PI * 0.6));
      f.tilt += (want - f.tilt) * 0.2;
      if (f.t >= 1) {
        f.pose = f.seat >= 0 ? "rest" : "hover";
        f.tilt = 0;
        f.pause = f.seat >= 0 ? rand(3, 8) : rand(0.4, 2.4);
      }
      return;
    }
    if (f.pose === "hover") {
      f.x += Math.sin(this.clock * 3 + f.phase) * 0.22;
      f.y += Math.cos(this.clock * 4.1 + f.phase) * 0.3;
    }
    f.pause -= dt;
    if (f.pause > 0 || this.gone) return;
    f.seat = -1;
    const free = this.seats.map((_, i) => i).filter((i) => !this.flies.some((o) => o.seat === i));
    if (free.length && Math.random() < 0.3) {
      f.seat = free[Math.floor(Math.random() * free.length)];
      const s = this.seats[f.seat], k = f.size / SPRITES.fly.w;
      const dir = s.x > f.x ? 1 : -1;
      this.go(f, { x: s.x - dir * FEET.x * k, y: s.y - FEET.y * k });
    } else this.go(f, this.spot(f.size / Math.min(92, 30 + this.W * 0.055)));
  }

  private paint(f: Fly) {
    const s = SPRITES[f.pose], i = this.img[f.pose], k = f.size / SPRITES.fly.w, fw = i.naturalWidth / s.frames;
    if (!fw) return;
    const c = this.ctx;
    c.save();
    c.translate(f.x, f.y);
    c.scale(f.dir, 1);
    c.rotate((f.tilt * (f.pose === "hover" ? f.dir : 1) * Math.PI) / 180);
    c.drawImage(i, Math.floor(f.wing % s.frames) * fw, 0, fw, i.naturalHeight, -s.cx * k, -s.cy * k, s.w * k, s.h * k);
    c.restore();
  }
}
