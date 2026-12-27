import gsap from "gsap";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Particles } from "../floating/particles";
import { WEDDING } from "../wedding";
import { Curtain } from "./curtain";

type Props = { onArrive: () => void; onDone: () => void };

// The path the needle follows, measured on the artwork as fractions of the wreath:
// a half ellipse from the top petal, down the right side, to the bottom lotus
const PATH = { cx: 0.5, cy: 0.49, rx: 0.37, ry: 0.36 };
const point = (p: number, w: number, h: number) => {
  const a = Math.PI * p;
  return { x: w * (PATH.cx + PATH.rx * Math.sin(a)), y: h * (PATH.cy - PATH.ry * Math.cos(a)), dx: w * PATH.rx * Math.cos(a), dy: h * PATH.ry * Math.sin(a) };
};

const load = async (name: string) => {
  const i = new Image();
  i.src = `/silk/${name}.webp`;
  await i.decode();
  return i;
};

/** The guest guides a golden needle to finish the lotus embroidery; then the silk parts. */
export default function SilkIntro({ onArrive, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<{ down(e: PointerEvent): void; move(e: PointerEvent): void; up(): void; tap(): void; skip(): void } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hoop = $(".em-hoop");
    const particles = calm ? null : new Particles($<HTMLCanvasElement>(".em-dust"));
    let curtain: Curtain | null = null;
    let phase: "loading" | "ready" | "opening" | "leaving" = "loading";
    let dead = false;
    const sew = { p: 0 };
    const veil = { open: 0 };

    const setSew = () => {
      const w = hoop.offsetWidth;
      const h = hoop.offsetHeight;
      const { x, y, dx, dy } = point(sew.p, w, h);
      hoop.style.setProperty("--sewn", `${sew.p * 180}deg`);
      // the needle leans along its path; its thread trails away to the lower right
      gsap.set(".em-needle", { x, y, rotation: (Math.atan2(dy, dx) * 180) / Math.PI });
      const k = hoop.getBoundingClientRect();
      const len = w * 0.25;
      const m = Math.hypot(dx, dy);
      const eye = { x: k.left + x - (dx / m) * len, y: k.top + y - (dy / m) * len };
      const W = el.clientWidth;
      const H = el.clientHeight;
      const slack = 1 - sew.p;
      const end = { x: W / 2 + Math.min(W * 0.46, w * 0.62), y: H + 20 };
      const d = `M${eye.x} ${eye.y}C${eye.x - (dx / m) * w * 0.25} ${eye.y - (dy / m) * w * 0.25 + 40 * slack} ${end.x + 10} ${eye.y + (H - eye.y) * (0.35 + 0.25 * slack)} ${end.x} ${end.y}`;
      el.querySelectorAll(".em-thread path").forEach((p) => p.setAttribute("d", d));
      gsap.set(".em-hint", { opacity: ready_ ? Math.max(0, 1 - sew.p * 3) : 0 });
    };
    let ready_ = false;

    const leave = (fade: number) => {
      if (phase === "leaving") return;
      phase = "leaving";
      onArrive();
      gsap.to(el, { opacity: 0, duration: fade, ease: "sine.inOut", onComplete: onDone });
    };

    const finish = () => {
      if (phase !== "ready") return;
      phase = "opening";
      setReady(false);
      sew.p = 1;
      setSew();
      const tl = gsap.timeline();
      tl.to(".em-hint", { opacity: 0, duration: 0.2 }, 0)
        .to(".em-whole", { opacity: 1, duration: 0.8 }, 0)
        .to(".em-needle, .em-thread", { opacity: 0, duration: 0.5 }, 0)
        .to(".em-names > *", { opacity: 1, duration: calm ? 0.3 : 0.9, stagger: calm ? 0 : 0.22, ease: "sine.out" }, 0.35);
      if (calm) {
        tl.call(() => leave(0.7), [], 2.6);
        return;
      }
      const r = hoop.getBoundingClientRect();
      particles?.burst(r.left + r.width / 2, r.top + r.height * 0.45, 22, 80);
      tl.fromTo(".em-glow", { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1.15, duration: 1.3, ease: "power2.out" }, 0)
        .to(".em-glow", { opacity: 0.35, duration: 1.2 }, 1.3)
        .to(hoop, { scale: 1.04, duration: 2.6, ease: "sine.inOut" }, 0)
        .addLabel("part", 3.3)
        .to(hoop, { opacity: 0, scale: 1.16, duration: 0.9, ease: "power1.in" }, "part")
        .call(() => particles?.burst(r.left + r.width / 2, r.top + r.height / 2, 26, 40), [], "part+=0.5");
      if (curtain) {
        // the cloth has its own transparency, so the still picture behind it goes first
        tl.set(".em-still", { autoAlpha: 0 }, "part").to(veil, { open: 1, duration: 3, ease: "power1.inOut" }, "part+=0.35");
        tl.call(() => leave(0.7), [], "part+=2.9");
      } else tl.call(() => leave(1.1), [], "part+=0.7");
    };

    const auto = () => {
      if (phase !== "ready") return;
      if (calm) return finish();
      gsap.to(sew, { p: 1, duration: 0.5 + 2 * (1 - sew.p), ease: "sine.inOut", overwrite: true, onUpdate: setSew, onComplete: finish });
    };

    let last: { x: number; y: number; far: number } | null = null;
    api.current = {
      down(e) {
        if (phase !== "ready") return;
        gsap.killTweensOf(sew);
        last = { x: e.clientX, y: e.clientY, far: 0 };
        el.setPointerCapture(e.pointerId);
      },
      move(e) {
        if (!last || phase !== "ready") return;
        const mx = e.clientX - last.x;
        const my = e.clientY - last.y;
        last = { x: e.clientX, y: e.clientY, far: last.far + Math.hypot(mx, my) };
        // Movement along the path pulls the needle forward, wherever on the screen the finger is
        const { dx, dy } = point(sew.p, hoop.offsetWidth, hoop.offsetHeight);
        const m = Math.hypot(dx, dy);
        const along = (mx * dx + my * dy) / m;
        sew.p = Math.min(1, Math.max(0, sew.p + (along * 1.15) / (Math.PI * m)));
        setSew();
        if (sew.p > 0.97) {
          last = null;
          finish();
        }
      },
      up() {
        if (!last || phase !== "ready") return;
        const tapped = last.far < 8;
        last = null;
        if (tapped || sew.p > 0.8) auto();
      },
      tap: auto,
      skip: () => leave(0.6),
    };

    const t0 = performance.now();
    const tick = (_: number, ms: number) => {
      if (curtain) {
        curtain.open = veil.open;
        curtain.draw((performance.now() - t0) / 1000);
      }
      particles?.draw(Math.min(0.05, ms / 1000));
    };
    const onResize = () => {
      curtain?.resize();
      particles?.resize();
      setSew();
    };
    setSew();
    window.addEventListener("resize", onResize);
    if (!calm) gsap.ticker.add(tick);

    // A missing file or missing WebGL never traps the guest
    void Promise.allSettled([load("silk"), load("unfinished"), load("finished")]).then(([silk]) => {
      if (dead || phase !== "loading") return;
      if (!calm && silk.status === "fulfilled") {
        try {
          curtain = new Curtain($<HTMLCanvasElement>(".em-cloth"), silk.value);
        } catch {
          curtain = null;
        }
      }
      phase = "ready";
      ready_ = true;
      setReady(true);
      setSew();
      gsap.fromTo(".em-hint", { opacity: 0 }, { opacity: 1, duration: 0.8 });
      gsap.to(".em-work", { opacity: 1, duration: 0.8 });
    });

    return () => {
      dead = true;
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(tick);
      gsap.killTweensOf([sew, veil, el, hoop]);
      curtain?.dispose();
      api.current = null;
    };
  }, [onArrive, onDone]);

  const { bride, groom } = WEDDING;
  return (
    <div
      ref={root}
      className="em-intro"
      role="region"
      aria-label="Wedding invitation opening"
      data-ready={ready}
      onPointerDown={(e) => !(e.target as Element).closest(".em-skip") && api.current?.down(e)}
      onPointerMove={(e) => api.current?.move(e)}
      onPointerUp={() => api.current?.up()}
      onPointerCancel={() => api.current?.up()}
    >
      <img className="em-still" src="/silk/silk.webp" alt="" draggable={false} />
      <canvas className="em-cloth" aria-hidden="true" />
      <div className="em-work">
        <div className="em-hoop">
          <div className="em-glow" />
          <img src="/silk/unfinished.webp" alt="" draggable={false} />
          <img className="em-sewn" src="/silk/finished.webp" alt="" draggable={false} />
          <img className="em-whole" src="/silk/finished.webp" alt="" draggable={false} />
          <p className="em-names">
            <span>{bride.name}</span>
            <i>&amp;</i>
            <span>{groom.name}</span>
          </p>
          <div className="em-path" />
          <svg className="em-needle" viewBox="0 0 100 10" aria-hidden="true">
            <defs>
              <linearGradient id="em-gold" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.5" stopColor="#fbe7ae" />
                <stop offset="1" stopColor="#c08a2c" />
              </linearGradient>
            </defs>
            <path d="M100 5L62 2.6C40 1.4 14 .6 6 1.2C1 1.6 1 8.4 6 8.8C14 9.4 40 8.6 62 7.4ZM8 3.6H20C22 3.6 22 6.4 20 6.4H8C6 6.4 6 3.6 8 3.6Z" fill="url(#em-gold)" fillRule="evenodd" />
          </svg>
          {/* Tap or press Enter as an alternative to dragging */}
          <button type="button" className="em-key" disabled={!ready} aria-label="Finish the lotus embroidery and open the invitation" onClick={(e) => e.detail === 0 && api.current?.tap()} />
        </div>
        <svg className="em-thread" aria-hidden="true">
          <path />
          <path />
        </svg>
      </div>
      <p className="em-hint">Guide the golden needle to finish our lotus.</p>
      <canvas className="em-dust" aria-hidden="true" />
      <button type="button" className="em-skip" onClick={() => api.current?.skip()}>
        Skip intro
      </button>
    </div>
  );
}
