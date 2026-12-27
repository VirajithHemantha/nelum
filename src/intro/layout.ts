/** Geometry shared by the WebGL scene and the static (no-WebGL / reduced-motion) scene. All values are CSS pixels. */

export type Rect = { x: number; y: number; w: number; h: number };

/** Clear opening of frame.webp (1064 x 1478), as fractions of the image. */
export const OPENING = { cx: 0.4953, cy: 0.4594, a: 0.3045, b: 0.3011 };
const FRAME_ASPECT = 1064 / 1478;

/** Must match the media query that chooses the hero <picture> source. */
export const isWide = (w: number, h: number) => w >= h;

export type SceneArt = {
  lake: string;
  garden: string;
  lakeSize: [number, number];
  gardenSize: [number, number];
  /** Where the water starts and where the sun sits, as fractions of the lake image. */
  horizon: number;
  sun: [number, number];
  /** Part of the garden seen in the mirror at rest: centre point and share of the image width. */
  focus: [number, number];
  span: number;
};

export const ART: Record<"tall" | "wide", SceneArt> = {
  tall: {
    lake: "/lotus/lake.webp",
    garden: "/lotus/garden.webp",
    lakeSize: [941, 1672],
    gardenSize: [941, 1671],
    horizon: 0.47,
    sun: [0.605, 0.322],
    focus: [0.44, 0.6],
    span: 0.84,
  },
  wide: {
    lake: "/lotus/lake-wide.webp",
    garden: "/lotus/garden-wide.webp",
    lakeSize: [1760, 989],
    gardenSize: [1760, 989],
    horizon: 0.6,
    sun: [0.605, 0.145],
    focus: [0.713, 0.505],
    span: 0.4,
  },
};

export function coverRect(box: Rect, [iw, ih]: [number, number]): Rect {
  const s = Math.max(box.w / iw, box.h / ih);
  const w = iw * s;
  const h = ih * s;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** Mirror at rest. */
export function frameRect(W: number, H: number): Rect {
  const h = Math.min(H * 0.72, (W * 0.96) / FRAME_ASPECT);
  const w = h * FRAME_ASPECT;
  return { x: W / 2 - OPENING.cx * w, y: H * 0.44 - h / 2, w, h };
}

const smoothMax = (a: number, b: number, k: number) => {
  if (k <= 0) return Math.max(a, b);
  const t = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + t * t * k * 0.25;
};

/**
 * Camera position for zoom `e` (0 = mirror at rest, 1 = garden fills the hero exactly).
 * The frame grows faster than the garden, which gives the feeling of passing through it.
 */
export function camera(W: number, H: number, hero: Rect, art: SceneArt, e: number) {
  const f0 = frameRect(W, H);
  const a0 = f0.w * OPENING.a;
  const b0 = f0.h * OPENING.b;
  const c0 = { x: f0.x + f0.w * OPENING.cx, y: f0.y + f0.h * OPENING.cy };

  // Final scale: the oval must clear all four corners of the screen
  const kEnd = Math.hypot(W / 2 / a0, H / 2 / b0) * 1.12;
  const k = Math.pow(kEnd, e);
  const c = { x: c0.x + (W / 2 - c0.x) * e, y: c0.y + (H / 2 - c0.y) * e };
  const a = a0 * k;
  const b = b0 * k;
  const frame: Rect = { x: c.x - f0.w * k * OPENING.cx, y: c.y - f0.h * k * OPENING.cy, w: f0.w * k, h: f0.h * k };

  // Garden: move from the framed close-up to the hero's object-fit: cover position
  const [iw, ih] = art.gardenSize;
  const end = coverRect(hero, art.gardenSize);
  const w0 = (2 * a0) / art.span;
  const left = Math.max(0, c.x - a);
  const right = Math.min(W, c.x + a);
  const top = Math.max(0, c.y - b);
  const bottom = Math.min(H, c.y + b);
  const need = Math.max(right - left, ((bottom - top) * iw) / ih);
  let gw = w0 * Math.pow(end.w / w0, e);
  gw = smoothMax(gw, need, need * 0.12 * e * (1 - e) * 4);
  const gh = (gw * ih) / iw;
  const uEnd = (W / 2 - end.x) / end.w;
  const vEnd = (H / 2 - end.y) / end.h;
  const u = art.focus[0] + (uEnd - art.focus[0]) * e;
  const v = art.focus[1] + (vEnd - art.focus[1]) * e;
  let gx = c.x - u * gw;
  let gy = c.y - v * gh;
  if (e < 1) {
    gx = Math.max(Math.min(gx, left), right - gw);
    gy = Math.max(Math.min(gy, top), bottom - gh);
  }
  const garden: Rect = e >= 1 ? end : { x: gx, y: gy, w: gw, h: gh };

  // The lake drifts closer, more slowly than the frame
  const l0 = coverRect({ x: 0, y: 0, w: W, h: H }, art.lakeSize);
  const lk = Math.pow(kEnd, e * 0.35);
  const lake: Rect = { x: c.x - (c0.x - l0.x) * lk, y: c.y - (c0.y - l0.y) * lk, w: l0.w * lk, h: l0.h * lk };

  return { frame, opening: { x: c.x, y: c.y, a, b }, garden, lake };
}
