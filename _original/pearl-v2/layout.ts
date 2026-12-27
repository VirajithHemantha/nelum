import { coverRect, isWide, type Rect } from "../intro/layout";

/** Geometry of the pearl scene, shared by the WebGL and still versions. CSS pixels. */

export type PearlArt = {
  lake: string;
  lakeSize: [number, number];
  horizon: number;
  sun: [number, number];
  garden: string;
  gardenSize: [number, number];
  /** Circle of the garden picture seen inside the sphere: centre x, centre y, radius (image pixels). */
  world: [number, number, number];
};

const TALL: PearlArt = {
  lake: "/pearl/lake.webp",
  lakeSize: [941, 1672],
  horizon: 0.425,
  sun: [0.21, 0.24],
  garden: "/pearl/garden.webp",
  gardenSize: [1300, 1720],
  world: [647, 890, 618],
};
const WIDE: PearlArt = {
  lake: "/pearl/lake-wide.webp",
  lakeSize: [1760, 989],
  horizon: 0.66,
  sun: [0.21, 0.08],
  garden: "/pearl/garden-wide.webp",
  gardenSize: [1778, 1000],
  world: [1172, 500, 498],
};
export const artFor = (w: number, h: number) => (isWide(w, h) ? WIDE : TALL);

// The pedestal picture is 1552 x 686 artwork units; the sphere is measured in the same units
const PED = { w: 1552, h: 686 };
const RADIUS = 520;
const CENTRE_UP = 975; // sphere centre above the pedestal's base

export function stage(W: number, H: number) {
  const wide = isWide(W, H);
  const u = Math.min((W * 1.02) / PED.w, (H * (wide ? 0.72 : 0.66)) / (CENTRE_UP + RADIUS));
  const base = H * (wide ? 0.82 : 0.755);
  const pedestal: Rect = { x: W / 2 - (PED.w * u) / 2, y: base - PED.h * u, w: PED.w * u, h: PED.h * u };
  return { pedestal, base, x: W / 2, y: base - CENTRE_UP * u, r: RADIUS * u };
}

/** `e` runs from 0 (sphere at rest) to 1 (the garden lies exactly over the hero picture). */
export function pearlCamera(W: number, H: number, hero: Rect, art: PearlArt, e: number, bob: number) {
  const s = stage(W, H);
  const y0 = s.y + bob * (1 - e);
  const kEnd = (Math.hypot(W / 2, H / 2) / s.r) * 1.16;
  const k = Math.pow(kEnd, e);
  const r = s.r * k;
  const x = s.x + (W / 2 - s.x) * e;
  const y = y0 + (H / 2 - y0) * e;
  // only the sphere floats: the pedestal and the lake stay still beneath it
  const still = y - bob * (1 - e) * (1 - e);
  const about = (a: Rect, by: number): Rect => ({ x: x - (s.x - a.x) * by, y: still - (s.y - a.y) * by, w: a.w * by, h: a.h * by });

  const [gw0, gh0] = art.gardenSize;
  const end = coverRect(hero, art.gardenSize);
  const from = (s.r / art.world[2]) * gw0;
  // never smaller than the part of the sphere that is on screen
  const left = Math.max(0, x - r);
  const right = Math.min(W, x + r);
  const top = Math.max(0, y - r);
  const bottom = Math.min(H, y + r);
  const w = Math.max(from * Math.pow(end.w / from, e), right - left, ((bottom - top) * gw0) / gh0);
  const h = (w * gh0) / gw0;
  const mix = (a: number, b: number) => a + (b - a) * e;
  const fx = mix(art.world[0] / gw0, (W / 2 - end.x) / end.w);
  const fy = mix(art.world[1] / gh0, (H / 2 - end.y) / end.h);
  const garden: Rect =
    e >= 1
      ? end
      : {
          x: Math.max(Math.min(x - fx * w, left), right - w),
          y: Math.max(Math.min(y - fy * h, top), bottom - h),
          w,
          h,
        };
  const lake = coverRect({ x: 0, y: 0, w: W, h: H }, art.lakeSize);
  return { sphere: { x, y, r }, pedestal: about(s.pedestal, k), garden, lake: about(lake, Math.pow(kEnd, e * 0.3)) };
}
