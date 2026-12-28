import { useEffect, useRef } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import "./birds.css";

gsap.registerPlugin(MotionPathPlugin);

type Pt = { x: number; y: number };
type Box = { l: number; t: number; r: number; b: number };
type Pose = "fly" | "hover" | "rest";

/** What sets one creature apart from the other. Lengths are pixels of the original drawing, measured from the middle of the body. */
const KINDS = {
  kingfisher: {
    files: ["fly", "hover", "rest"],
    looks: [""],
    follows: false,
    frames: 6,
    unit: 530, // width of the flying picture
    fps: 24,
    glide: 5, // the frame held while gliding: wings half open
    level: 13, // the drawn creature climbs a little; this many degrees brings it level
    size: (w: number) => gsap.utils.clamp(64, 150, 52 + w * 0.085),
    smallest: 44,
    pace: [2, 2.9], // its own widths per second
    glides: 0.45, hovers: 0.35, rests: 0.6,
    feet: { x: 26, y: 67 },
    seat: { back: 115, front: 204, up: 153, down: 150 },
  },
  dragonfly: {
    files: ["d-fly", "d-hover", "d-rest"],
    looks: [""],
    follows: false,
    frames: 6,
    unit: 449,
    fps: 32,
    glide: 0,
    level: 16,
    size: (w: number) => gsap.utils.clamp(52, 92, 40 + w * 0.045),
    smallest: 38,
    pace: [2.3, 3.7],
    glides: 0.12, hovers: 0.7, rests: 0.7,
    feet: { x: -2, y: 74 },
    seat: { back: 262, front: 84, up: 180, down: 163 },
  },
  // Ivory and pink birds, always on the wing: they have no feet to land on. One of each look at a time.
  songbird: {
    files: ["s-ivory", "s-blush", "s-rose"],
    looks: ["ivory", "blush", "rose"],
    follows: true, // keeps its place on the screen while the guest scrolls
    frames: 12,
    unit: 340,
    fps: 26,
    glide: 11, // wings raised and open
    level: 12,
    size: (w: number) => gsap.utils.clamp(84, 165, 68 + w * 0.085),
    smallest: 54,
    pace: [1.1, 1.6],
    glides: 0.4, hovers: 0.2, rests: 0,
    feet: { x: 0, y: 0 },
    seat: { back: 0, front: 0, up: 0, down: 0 },
  },
};
type Kind = keyof typeof KINDS;

/** Where a bird can stand on each lotus picture: fractions of its width and height. */
const PERCHES: Record<string, [number, number][]> = {
  "w-lotus": [[0.75, 0.42], [0.1, 0.215], [0.3, 0.02]],
  "c-pink": [[0.47, 0.37]],
  "c-lily": [[0.46, 0.52]],
  "c-bloom": [[0.48, 0.26]],
  "c-gilt": [[0.5, 0.02]],
  "c-divider": [[0.5, 0.1]],
  royal: [[0.5, 0.02]],
  divider: [[0.5, 0.12]],
  "m-lotus": [[0.5, 0.03]],
  "m-bud": [[0.56, 0.02]],
  "m-crown": [[0.5, 0.03]],
  boat: [[0.5, 0.03], [0.115, 0.16], [0.885, 0.16]],
  "c-stem": [[0.5, 0.27]],
  buds: [[0.5, 0.01], [0.92, 0.58]],
  budleaf: [[0.66, 0.01]],
  lotusleaf: [[0.48, 0.28]],
};

/** Where the couple stand in the full-screen garden pictures (left, top, right, bottom as fractions). */
const COUPLE_IN: Record<string, [number, number, number, number]> = {
  garden: [0.24, 0.33, 0.76, 0.94],
  "garden-wide": [0.53, 0.17, 0.9, 1],
};

const rand = gsap.utils.random as (a: number, b: number) => number;
const name = (img: HTMLImageElement) => img.currentSrc.split("/").pop()?.replace(".webp", "") ?? "";
const chance = (p: number) => Math.random() < p;
const hits = (a: Box, list: Box[]) => list.some((b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);
const around = (p: Pt, w: number, up: number, down: number): Box => ({ l: p.x - w, r: p.x + w, t: p.y - up, b: p.y + down });

/** Everything a bird must not cover, in page coordinates: each line of words, controls and pictures of people. */
function keepClear(): Box[] {
  const from = -innerHeight, to = innerHeight * 2, sx = scrollX, sy = scrollY;
  const out: Box[] = [];
  const add = (r: DOMRect) => {
    if (r.width > 1 && r.height > 1 && r.bottom > from && r.top < to)
      out.push({ l: r.left + sx - 5, t: r.top + sy - 3, r: r.right + sx + 5, b: r.bottom + sy + 3 });
  };
  const root = document.getElementById("root")!;
  const range = document.createRange();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue?.trim()) continue;
    if (n.parentElement!.closest("[inert]")) continue; // the page still hidden behind an opening
    const near = n.parentElement!.getBoundingClientRect();
    if (near.bottom < from || near.top > to) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) add(r);
  }
  root.querySelectorAll("button, a, input, select, textarea, label, .pair, .em-photo, .pr-orb").forEach((e) => {
    // birds may pass in front of the great pearl of the opening (.pr-key)
    if (!e.closest("[inert]") && !e.matches(".pr-key")) add(e.getBoundingClientRect());
  });
  root.querySelectorAll<HTMLImageElement>('img[alt]:not([alt=""])').forEach((e) => {
    if (e.closest("[inert]")) return;
    const r = e.getBoundingClientRect();
    const zone = COUPLE_IN[name(e)];
    if (r.width * r.height < innerWidth * innerHeight * 0.7) add(r);
    else if (zone && e.naturalWidth) {
      // a full-screen scene is open sky, apart from the couple themselves (object-fit: cover, centred)
      const k = Math.max(r.width / e.naturalWidth, r.height / e.naturalHeight), w = e.naturalWidth * k, h = e.naturalHeight * k;
      const x = r.left + (r.width - w) / 2, y = r.top + (r.height - h) / 2;
      add(new DOMRect(x + w * zone[0], y + h * zone[1], w * (zone[2] - zone[0]), h * (zone[3] - zone[1])));
    }
  });
  return out;
}

/** Lotuses on screen now, as places for a bird's feet. */
function perches() {
  const out: (Pt & { key: string; home?: number })[] = []; // home: how wide the flower's picture is
  document.querySelectorAll<HTMLImageElement>("#root img").forEach((img, i) => {
    const read = (v?: string) => (v ? [v.split(" ").map(Number) as [number, number]] : []);
    const home = read(img.dataset.home); // the flower a bird keeps coming back to
    const spots = img.dataset.perch ? [...home, ...read(img.dataset.perch)] : PERCHES[name(img)];
    if (!spots || !img.naturalWidth || !img.offsetWidth) return;
    const style = getComputedStyle(img);
    const r = img.getBoundingClientRect();
    const mid = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const turned = new DOMMatrix(style.transform === "none" ? "" : style.transform); // tilted or mirrored flowers
    let width = img.offsetWidth, height = img.offsetHeight;
    let left = -width / 2, top = -height / 2; // measured from the middle of the picture
    if (style.objectFit === "contain") {
      const k = Math.min(width / img.naturalWidth, height / img.naturalHeight);
      const [px, py] = style.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      left += (width - img.naturalWidth * k) * px;
      top += (height - img.naturalHeight * k) * py;
      width = img.naturalWidth * k;
      height = img.naturalHeight * k;
    }
    if (width < 44) return;
    spots.forEach(([x, y], j) => {
      const u = left + width * x, v = top + height * y;
      const p = { x: mid.x + turned.a * u + turned.c * v, y: mid.y + turned.b * u + turned.d * v };
      if (p.y > innerHeight * 0.2 && p.y < innerHeight * 0.86 && p.x > 20 && p.x < innerWidth - 20)
        out.push({ x: p.x + scrollX, y: p.y + scrollY, key: `${i}.${j}`, home: j < home.length ? r.width : undefined });
    });
  });
  return out;
}

type Route = { raw: ReturnType<typeof MotionPathPlugin.arrayToRawPath>; length: number };

function route(points: Pt[]): Route {
  const raw = MotionPathPlugin.arrayToRawPath(points, { curviness: 1.25 });
  MotionPathPlugin.cacheRawPathMeasurements(raw);
  return { raw, length: (raw as unknown as { totalLength: number }).totalLength };
}
const at = (r: Route, t: number) => MotionPathPlugin.getPositionOnPath(r.raw, t) as Pt;

class Bird {
  el = document.createElement("div");
  tl = gsap.timeline();
  x = 0; y = 0; dir = 1; tilt = 0; s = 0.2;
  base = 0; // for birds that follow the guest: where the page was scrolled to when the flight was planned
  routes: Route[] = [];
  private wing = 0; private beat = 0; private gliding = false; private frame = -1;
  pose: Pose = "fly"; landed = false; home = false;
  fly: HTMLElement; hover: HTMLElement;

  constructor(layer: HTMLElement, public size: number, private k: (typeof KINDS)[Kind], look: string) {
    this.s = size / k.unit;
    this.el.className = `kf-bird ${look}`;
    this.el.style.setProperty("--s", `${this.s}px`);
    this.el.innerHTML = '<i class="fly"></i><i class="hover"></i><i class="rest"></i>';
    this.fly = this.el.querySelector(".fly")!;
    this.hover = this.el.querySelector(".hover")!;
    this.setPose("fly");
    this.el.style.visibility = "hidden";
    layer.append(this.el);
  }
  setPose(p: Pose) { this.pose = p; this.el.dataset.pose = p; this.frame = -1; }

  /** Called on every tick with the seconds since the last one. */
  draw(dt: number, falling: boolean) {
    if (this.pose !== "rest") {
      this.beat -= dt;
      if (this.beat <= 0) {
        // a few quick wingbeats, then a short glide, longer when losing height
        this.gliding = this.pose === "fly" && !this.gliding && chance(this.k.glides * (falling ? 2 : 1));
        this.beat = this.gliding ? rand(0.25, falling ? 0.95 : 0.5) : rand(0.5, 1.5);
      }
      if (this.pose === "hover") this.gliding = false;
      this.wing = (this.wing + dt * this.k.fps) % this.k.frames;
      const f = this.gliding ? this.k.glide : Math.floor(this.wing);
      if (f !== this.frame) {
        this.frame = f;
        (this.pose === "fly" ? this.fly : this.hover).style.backgroundPosition = `${(f * 100) / (this.k.frames - 1)}% 0`;
      }
    }
    this.el.style.transform = `translate3d(${this.x.toFixed(2)}px,${(this.y - this.base).toFixed(2)}px,0) scaleX(${this.dir}) rotate(${this.tilt.toFixed(2)}deg)`;
    this.el.style.visibility = "visible";
  }

  /** Adds a flight along a route to the bird's timeline. */
  follow(r: Route, seconds: number, ease: string) {
    if (!this.tl.duration()) Object.assign(this, at(r, 0)); // it starts where its first route starts
    this.routes.push(r);
    const p = { t: 0 };
    this.tl.to(p, {
      t: 1, duration: seconds, ease,
      onStart: () => this.setPose("fly"),
      onUpdate: () => {
        const a = at(r, p.t), k = Math.min(p.t, 0.985), b = at(r, k), c = at(r, k + 0.015);
        this.x = a.x; this.y = a.y;
        const vx = c.x - b.x, vy = c.y - b.y;
        if (Math.abs(vx) > 0.4) this.dir = Math.sign(vx);
        const want = this.k.level + gsap.utils.clamp(-24, 24, (Math.atan2(vy, Math.abs(vx) + 0.01) * 180) / Math.PI * 0.7);
        this.tilt += (want - this.tilt) * 0.14;
      },
    });
  }
  /** Holds the bird in the air on quick wings. */
  hang(at: Pt, seconds: number) {
    const p = { t: 0 };
    this.tl.to(p, {
      t: 1, duration: seconds, ease: "none",
      onStart: () => this.setPose("hover"),
      onUpdate: () => {
        const e = Math.sin(Math.PI * p.t);
        this.x = at.x + Math.sin(p.t * 5) * 3 * e;
        this.y = at.y - Math.sin(p.t * 9) * 4 * e;
        this.tilt *= 0.85;
      },
    });
  }
}

/** Kingfishers, dragonflies or songbirds that cross the garden, hover, and now and then rest on a lotus. Two at a time, or one of each look. */
export default function Wildlife({ kind, front = false }: { kind: Kind; front?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const K = KINDS[kind], pace = () => rand(K.pace[0], K.pace[1]);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const host = layer.current!;
    const page = K.follows ? document.body : host; // as tall as the whole invitation
    const birds = new Set<Bird>();
    const waits = new Map<number, gsap.core.Tween>();
    const most = Math.max(2, K.looks.length);
    let lastPerch = "", ready = false, gone = false, moving = false;

    const size = (near: boolean) =>
      K.size(innerWidth) * (near ? rand(0.95, 1.2) : rand(0.58, 0.78));
    const clearOf = (r: Route, w: number, from: number, to: number, list: Box[]) => {
      const n = Math.max(24, Math.ceil(r.length / 14));
      for (let i = 0; i <= n; i++) if (hits(around(at(r, from + ((to - from) * i) / n), w * 0.5, w * 0.52, w * 0.38), list)) return false;
      return true;
    };
    /** Most of a flight should happen where the guest is looking. */
    const inView = (parts: Route[]) => {
      let seen = 0, all = 0;
      for (const r of parts) for (let i = 0; i <= 12; i++, all++) {
        const y = at(r, i / 12).y - scrollY;
        if (y > innerHeight * 0.03 && y < innerHeight * 0.97) seen++;
      }
      return seen / all > 0.6;
    };
    const wait = (slot: number, s: number) => {
      waits.get(slot)?.kill();
      if (!calm.matches && !gone) waits.set(slot, gsap.delayedCall(s, launch, [slot]));
    };
    const remove = (b: Bird, slot: number) => {
      b.tl.kill();
      b.el.remove();
      birds.delete(b);
      wait(slot, K.follows ? rand(0.1, 0.9) : slot ? rand(7, 17) : b.home ? rand(2, 4) : rand(2.5, 7));
    };

    /** A flight right across the page, sometimes sloping into the next section. */
    function crossing(b: Bird, list: Box[]): boolean {
      const W = document.documentElement.clientWidth, H = innerHeight, F = b.size;
      for (let k = 0; k < 140; k++) {
        const dir = chance(0.5) ? 1 : -1, wide = k < 70; // first try grand curves, then flatter ones between the words
        const y0 = scrollY + rand(0.06, 0.94) * H, slope = rand(-1, 1) * H * (wide ? 0.75 : 0.12), wave = rand(0.05, 1) * (wide ? H * 0.16 : 16);
        const n = W > 900 ? 4 : 3, turn = rand(0, 6.3), pts: Pt[] = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = -F + (W + 2 * F) * t;
          pts.push({ x: dir > 0 ? x : W - x, y: y0 + slope * t + Math.sin(turn + t * 5) * wave });
        }
        if (pts.some((p) => p.y < F * 0.6 || p.y > page.offsetHeight - F * 0.5)) continue;
        const mid = chance(K.hovers) ? Math.floor(n / 2) : 0; // where it stops to hover
        if (mid && hits(around(pts[mid], F * 0.62, F * 0.52, F * 0.42), list)) continue;
        const parts = mid ? [pts.slice(0, mid + 1), pts.slice(mid)].map(route) : [route(pts)];
        if (!inView(parts) || !parts.every((r) => clearOf(r, F, 0, 1, list))) continue;
        const speed = F * pace();
        if (mid) {
          b.follow(parts[0], (parts[0].length / speed) * 1.25, "sine.out");
          b.hang(pts[mid], rand(0.9, 1.9));
          b.follow(parts[1], (parts[1].length / speed) * 1.25, "sine.in");
        } else b.follow(parts[0], parts[0].length / speed, "none");
        return true;
      }
      return false;
    }

    /** Slips in from one side, hangs in an open space, and slips out again. */
    function visit(b: Bird, list: Box[]): boolean {
      const W = document.documentElement.clientWidth, H = innerHeight, F = b.size;
      for (let k = 0; k < 90; k++) {
        const left = chance(0.5), side = left ? -F : W + F;
        const p = { x: rand(0.14, 0.86) * W, y: scrollY + rand(0.08, 0.92) * H };
        if (p.y < F || hits(around(p, F * 0.62, F * 0.52, F * 0.42), list)) continue;
        const a = route([{ x: side, y: p.y + rand(-0.16, 0.16) * H }, { x: (side + p.x) / 2, y: p.y + rand(-0.05, 0.05) * H }, p]);
        const c = route([p, { x: (side + p.x) / 2, y: p.y - rand(0, 0.08) * H }, { x: side, y: p.y - rand(0, 0.25) * H }]);
        if (!clearOf(a, F, 0, 1, list) || !clearOf(c, F, 0, 1, list)) continue;
        const speed = F * pace() * 0.85;
        b.follow(a, (a.length / speed) * 1.4, "sine.out");
        b.hang(p, rand(1, 2.2));
        b.follow(c, (c.length / speed) * 1.4, "sine.in");
        return true;
      }
      return false;
    }

    /** Life on the home flower: breathing, looking about, small hops to face the other way. */
    function linger(b: Bird, p: Pt, body: Element | null) {
      const facing = b.tl.totalDuration();
      let turns = 0;
      while (b.tl.totalDuration() - facing < rand(11, 19)) {
        const what = Math.random();
        if (what < 0.45) b.tl.to(body, { scaleY: 1.016, duration: rand(0.7, 1), ease: "sine.inOut", yoyo: true, repeat: 3 });
        else if (what < 0.75) b.tl.to(body, { rotation: rand(-7, 8), duration: 0.22, ease: "power2.out", yoyo: true, repeat: 1, repeatDelay: rand(0.5, 1.4) });
        else {
          turns++;
          const s = b.s;
          b.tl.to(b, { y: p.y - (K.feet.y + 46) * s, duration: 0.13, ease: "sine.out" }, "+=0.3");
          b.tl.call(() => { b.dir *= -1; b.x = p.x - b.dir * K.feet.x * s; });
          b.tl.to(b, { y: p.y - K.feet.y * s, duration: 0.15, ease: "sine.in" });
        }
      }
      return turns;
    }

    /** Comes in from the side, settles on a lotus, rests, and leaves. */
    function landing(b: Bird, list: Box[], home = false): boolean {
      const W = document.documentElement.clientWidth, H = innerHeight, F = b.size, s = b.s;
      const taken = [...birds].map((o) => around(o, F, F, F));
      for (const p of gsap.utils.shuffle(perches())) {
        if (home !== !!p.home || (!home && p.key === lastPerch)) continue;
        for (let k = 0; k < 40; k++) {
          const dir = chance(0.5) ? 1 : -1, side = dir > 0 ? -F : W + F;
          const seat = { x: p.x - dir * K.feet.x * s, y: p.y - K.feet.y * s };
          const rest: Box = { l: seat.x - (dir > 0 ? K.seat.back : K.seat.front) * s, r: seat.x + (dir > 0 ? K.seat.front : K.seat.back) * s, t: seat.y - K.seat.up * s, b: seat.y + K.seat.down * s };
          if (hits(rest, list) || hits(rest, taken) || rest.l < 0 || rest.r > W) continue;
          const over = { x: seat.x - dir * F * 0.12, y: seat.y - F * rand(0.3, 0.5) };
          const y0 = seat.y + rand(-0.4, 0.25) * H, y1 = seat.y - rand(0.05, 0.5) * H;
          if (Math.min(y0, y1, over.y) < F * 0.6 || hits(around(over, F * 0.6, F * 0.5, F * 0.42), list)) continue;
          const back = chance(0.45), out = back ? side : W - side; // usually flies on, sometimes turns back
          const arrive = route([{ x: side, y: y0 }, { x: (side + over.x) / 2, y: (y0 + over.y) / 2 + rand(-0.09, 0.05) * H }, over]);
          const leave = route([seat, { x: seat.x + (out - seat.x) * 0.3, y: seat.y - F * rand(0.4, 0.8) }, { x: out, y: y1 }]);
          if (!clearOf(arrive, F, 0, 1, list) || !clearOf(leave, F, 0.04, 1, list)) continue;
          lastPerch = p.key;
          b.landed = true;
          b.home = home;
          const speed = F * pace() * 0.88;
          b.follow(arrive, (arrive.length / speed) * 1.35, "sine.out");
          b.hang(over, rand(0.45, 0.9));
          b.tl.to(b, { x: seat.x, y: seat.y, tilt: 0, duration: 0.42, ease: "sine.inOut" });
          b.tl.call(() => b.setPose("rest"));
          const body = b.el.querySelector(".rest");
          b.tl.fromTo(body, { scaleY: 0.93 }, { scaleY: 1, duration: 0.5, ease: "back.out(2)" }); // knees bend as it lands
          b.tl.to(body, { scaleY: 1.014, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: 2 * Math.round(rand(1, 2.4)) - 1 }); // breathing
          b.tl.to(body, { rotation: 5, duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: 1, repeatDelay: rand(0.3, 0.9) }); // a look down at the water
          if (home) linger(b, p, body);
          b.tl.to(body, { scaleY: 0.92, duration: 0.18, ease: "sine.in" }, `+=${rand(0.2, 1.1).toFixed(2)}`);
          b.follow(leave, (leave.length / speed) * 1.3, "power1.in");
          return true;
        }
      }
      return false;
    }

    function launch(slot: number) {
      const busy = document.querySelector("dialog[open]") || document.activeElement?.matches("input, textarea, select");
      if (!ready || busy || document.hidden || birds.size >= most) return wait(slot, 1.5);
      const first = size(slot === 0 ? chance(0.75) : chance(0.25));
      const list = moving ? [] : keepClear(); // while the page runs past there are no words to read; settle() tidies up
      const attempt = (px: number, ...plans: ((b: Bird, list: Box[]) => boolean)[]) => {
        const b = new Bird(host, px, K, K.looks[slot % K.looks.length]);
        if (K.follows) b.base = scrollY;
        if (plans.some((plan) => plan(b, list))) return b;
        b.el.remove();
        return null;
      };
      // The first bird belongs to the home flower whenever that is on screen.
      const home = slot === 0 && K.rests ? perches().find((p) => p.home) : undefined;
      const resident = home && attempt(home.home! * 0.215, (b, l) => landing(b, l, true));
      // Little room between the words? A bird further away may still fit.
      const small = Math.max(K.smallest, first * 0.64);
      const b =
        resident ||
        (chance(K.rests) && (attempt(first, landing) ?? attempt(small, landing))) ||
        attempt(first, crossing, visit) ||
        attempt(small, crossing, visit) ||
        (K.follows && attempt(K.smallest * 0.8, crossing, visit));
      if (!b?.landed) lastPerch = ""; // never the same flower twice running
      if (!b) return wait(slot, K.follows ? rand(0.3, 0.7) : rand(1.2, 2.4));
      b.tl.call(() => remove(b, slot));
      birds.add(b);
      slots.set(b, slot);
    }
    const slots = new WeakMap<Bird, number>();

    const lastY = new WeakMap<Bird, number>();
    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms, 60) / 1000;
      for (const b of birds) {
        if (!K.follows && (b.y < scrollY - innerHeight || b.y > scrollY + innerHeight * 2)) { remove(b, slots.get(b)!); continue; } // the guest has scrolled on
        b.draw(dt, b.y > (lastY.get(b) ?? b.y) + 0.15);
        lastY.set(b, b.y);
      }
    };
    /** The guest has stopped at new words: birds whose way now crosses them turn off to a clear side. */
    const settle = () => {
      moving = false;
      if (!birds.size || document.hidden) return;
      const list = keepClear(), W = document.documentElement.clientWidth, H = innerHeight;
      for (const b of birds) {
        const F = b.size, moved = scrollY - b.base;
        const here = list.map((w) => ({ l: w.l, r: w.r, t: w.t - moved, b: w.b - moved }));
        if (b.routes.every((r) => clearOf(r, F, 0, 1, here))) continue;
        const from = { x: b.x, y: b.y + moved };
        let away: Route | undefined;
        for (let k = 0; k < 60 && !away; k++) {
          const dir = k < 40 ? b.dir : -b.dir, side = dir > 0 ? W + F : -F, y = scrollY + rand(0.04, 0.96) * H;
          const r = route([from, { x: from.x + (side - from.x) * 0.45, y: from.y + (y - from.y) * 0.75 }, { x: side, y }]);
          if (clearOf(r, F, 0.3, 1, list)) away = r;
        }
        if (!away) { b.tl.timeScale(1.5); continue; } // no clear way: it hurries on
        const slot = slots.get(b)!;
        b.tl.kill();
        b.tl = gsap.timeline();
        b.routes = [];
        b.base = scrollY;
        b.y = from.y;
        b.follow(away, away.length / (F * pace()), "none");
        b.tl.call(() => remove(b, slot));
      }
    };
    let still = 0;
    const scrolled = () => {
      if (!moving) {
        moving = true;
        // whoever is waiting comes in at once, one after the other
        let next = 0;
        for (const [slot, w] of waits) if (w.isActive() || w.progress() < 1) wait(slot, 0.02 + 0.35 * next++);
      }
      clearTimeout(still); still = window.setTimeout(settle, 180);
    };
    const clear = () => { for (const b of [...birds]) remove(b, slots.get(b)!); };
    const begin = () => { wait(0, 0.5); wait(1, most > 2 ? rand(2, 4) : rand(6, 11)); if (most > 2) wait(2, rand(5, 8)); };
    const visibility = () => {
      for (const b of birds) b.tl.paused(document.hidden);
      for (const w of waits.values()) w.paused(document.hidden);
      if (document.hidden) gsap.ticker.remove(tick);
      else gsap.ticker.add(tick);
    };
    const motion = () => {
      if (!calm.matches) { load(); return begin(); }
      for (const b of birds) { b.tl.kill(); b.el.remove(); }
      birds.clear();
      for (const w of waits.values()) w.kill();
    };
    let width = innerWidth;
    const resize = () => { if (innerWidth !== width) { width = innerWidth; clear(); } }; // not when a phone's address bar slides
    // The page can change shape (a form error, "thank you"): flights planned for the old shape are dropped.
    let height = page.offsetHeight;
    const shape = new ResizeObserver(() => { if (Math.abs(page.offsetHeight - height) > 2) { height = page.offsetHeight; if (!K.follows) clear(); } });
    const load = () => {
      if (ready) return;
      Promise.all(K.files.map((n) => { const i = new Image(); i.src = `/birds/${n}.webp`; return i.decode(); }))
        .then(() => { ready = true; }, () => { /* no pictures, no birds: the invitation is complete without them */ });
    };

    gsap.ticker.add(tick);
    document.addEventListener("visibilitychange", visibility);
    calm.addEventListener("change", motion);
    addEventListener("resize", resize);
    if (K.follows) addEventListener("scroll", scrolled, { passive: true });
    shape.observe(page);
    motion();
    return () => {
      gone = true;
      gsap.ticker.remove(tick);
      document.removeEventListener("visibilitychange", visibility);
      calm.removeEventListener("change", motion);
      removeEventListener("resize", resize);
      removeEventListener("scroll", scrolled);
      clearTimeout(still);
      shape.disconnect();
      for (const b of birds) { b.tl.kill(); b.el.remove(); }
      for (const w of waits.values()) w.kill();
    };
  }, [kind]);

  return <div ref={layer} className={`kf ${kind}${front ? " front" : ""}`} aria-hidden="true" />;
}
