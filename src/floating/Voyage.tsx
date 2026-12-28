import gsap from "gsap";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { COUPLE_DATE } from "./text";
import { WEDDING } from "../wedding";
import { Dragonflies } from "./dragonflies";
import { Particles } from "./particles";
import InviteTitle from "../title/InviteTitle";

type Props = { onArrive: () => void; onDone: () => void };

const ESSENTIAL = ["scroll-closed", "seal", "ribbon-tail", "ribbon-loop-l", "ribbon-loop-r", "ribbon-knot", "scroll-open", "roller"];
const src = (name: string) => `/floating/${name}.webp`;

// Measured on the artwork, as fractions of each image
const LEAF = { x: 465, y: 772, w: 716 }; // the great leaf, in pixels of the portrait pond picture
const STEM = 1030; // where its stem meets the water
const CLOSED = 0.463; // middle of the rolled scroll, of its picture's height
const ROLL = 133 / 1448; // centre of the top roller on the open scroll
const ROLL_TRAVEL = 1211 / 1448; // from the top roller to the bottom roller
const KNOT_TO_TIP = 0.79; // of the ribbon's height

/** Dragonflies carry the scroll (sannasa) down to a lotus leaf; the guest unties its ribbon. */
export default function Voyage({ onArrive, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<{ down(e: PointerEvent): void; move(e: PointerEvent): void; up(): void; tap(): void; skip(): void } | null>(null);
  const [ready, setReady] = useState(false); // the scroll lies on the leaf and the ribbon can be pulled

  useEffect(() => {
    const el = root.current!;
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vessel = $(".fl-vessel");
    const ribbon = $(".fl-ribbon");
    const open = $(".fl-open");
    const paper = $(".fl-paper");
    const roller = $(".fl-roller");
    const particles = calm ? null : new Particles($<HTMLCanvasElement>(".fl-particles"));

    const swarm = new Dragonflies($<HTMLCanvasElement>(".fl-swarm"));
    let still = false; // sprites are ready and less motion is wanted: draw them once

    let phase: "sailing" | "ready" | "opening" | "leaving" = "sailing";
    let dead = false;
    const sail = { p: 0 };
    const unroll = { u: 0 };
    const pull = { d: 0 };

    const place = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const wide = window.matchMedia("(min-aspect-ratio: 1/1)").matches;
      // Where the pond picture lies on screen (object-fit: cover, centred). The wide one is the
      // middle band of the portrait one, carried on at both sides.
      const [iw, ih, ox, oy] = wide ? [1563, 880, 311, 380] : [941, 1672, 0, 0];
      const k = Math.max(W / iw, H / ih);
      const art = { x: (W - iw * k) / 2 + ox * k, y: (H - ih * k) / 2 - oy * k, k };
      // The rolled scroll is 66% of the vessel: nearly as wide as the leaf, never wider than the screen
      const w = Math.min(LEAF.w * k * 0.98, W * 0.92, H * 0.76) / 0.66;
      el.style.setProperty("--boat", `${w}px`);
      el.style.setProperty("--open", `${Math.min(W * 0.94, H * 0.66)}px`);
      gsap.set(".fl-rings", { x: art.x + LEAF.x * k, y: art.y + STEM * k, width: 620 * k });
      const closed = $(".fl-closed");
      const rest = { x: art.x + LEAF.x * k, y: art.y + LEAF.y * k };
      const away = 1 - sail.p; // still in the air
      const s = 1 - 0.22 * away;
      const x = rest.x + Math.sin(sail.p * 7.5) * W * 0.09 * away;
      const y = rest.y - (rest.y + w * 0.3) * away;
      gsap.set(vessel, { x: x - w / 2, y: y - (closed.offsetTop + closed.offsetHeight * CLOSED), scale: s, rotation: Math.cos(sail.p * 7.5) * 5 * Math.min(1, away * 3), opacity: 1 });
      gsap.set(".fl-shade", { opacity: Math.max(0, 1 - away * 6), scale: 1 + away * 2 });
      Object.assign(swarm.load, { x, y, w: w * 0.66 * s });
      return art;
    };

    const setPull = () => {
      const length = ribbon.offsetHeight * KNOT_TO_TIP;
      const p = Math.min(1, pull.d / reach());
      gsap.set(".fl-tail", { scaleY: 1 + pull.d / length, scaleX: 1 - 0.42 * p });
      gsap.set(".fl-loop-l", { scale: 1 - 0.86 * p, rotation: -26 * p });
      gsap.set(".fl-loop-r", { scale: 1 - 0.86 * p, rotation: 26 * p });
      gsap.set(".fl-knot", { scale: 1 - 0.3 * p });
      gsap.set(".fl-seal", { rotation: 16 * p, scale: 1 + 0.12 * p, y: 3 * p });
      gsap.set(".fl-light", { opacity: 0.12 + 0.6 * p, scale: 0.7 + 0.35 * p });
      gsap.set(".fl-hint", { opacity: 1 - Math.min(1, p * 2.5) });
    };
    const reach = () => Math.max(84, Math.min(150, el.clientHeight * 0.14));

    const setUnroll = () => {
      const h = open.offsetHeight;
      const edge = ROLL + ROLL_TRAVEL * unroll.u;
      gsap.set(roller, { y: -h * ROLL_TRAVEL * (1 - unroll.u) });
      paper.style.clipPath = unroll.u >= 1 ? "none" : `inset(-5% -5% ${(1 - edge) * 100}% -5%)`;
    };

    const ctx = gsap.context(() => {
      gsap.set(vessel, { transformOrigin: "50% 46%" });
      gsap.set(open, { transformOrigin: `50% ${ROLL * 100}%`, autoAlpha: 0 });
      gsap.set(".fl-light", { opacity: 0 });
      gsap.set(".fl-hint", { opacity: 0 });
      if (!calm) {
        gsap.utils.toArray<HTMLElement>(".fl-rings i", el).forEach((w, i) => {
          gsap.fromTo(w, { scale: 0.2, opacity: 0 }, { keyframes: { scale: [0.2, 0.6, 1], opacity: [0, 0.6, 0] }, duration: 5.4, delay: i * 1.8, ease: "none", repeat: -1 });
        });
      }
    }, el);

    const arrived = () => {
      if (dead || phase !== "sailing") return;
      phase = "ready";
      setReady(true);
      ctx.add(() => {
        gsap.to(swarm.load, { hold: 0, duration: 0.7 }); // the threads are let go
        if (!calm) gsap.fromTo(".fl-bob", { y: 0 }, { keyframes: { y: [0, 5, -1.5, 0] }, duration: 0.9, ease: "sine.out" }); // the leaf takes the weight
        gsap.to(".fl-hint", { opacity: 1, duration: 0.8 });
        gsap.to(".fl-light", { opacity: 0.12, scale: 0.7, duration: 0.8 });
      });
    };

    const leave = (fade: number) => {
      if (phase === "leaving") return;
      phase = "leaving";
      onArrive();
      gsap.to(el, { opacity: 0, duration: fade, ease: "sine.inOut", onComplete: onDone });
    };

    /** The knot is undone: light, petals, and the scroll rises and unrolls. */
    const release = () => {
      if (phase !== "ready") return;
      phase = "opening";
      setReady(false);
      ctx.add(() => {
        const closed = $(".fl-closed").getBoundingClientRect();
        const cx = closed.left + closed.width / 2;
        const cy = closed.top + closed.height * 0.463;
        // Lay the bottom roller exactly over the closed scroll
        gsap.set(open, { x: 0, y: 0, scale: 1 });
        const home = open.getBoundingClientRect();
        const from = { x: cx - (home.left + home.width / 2), y: cy - (home.top + home.height * ROLL), scale: closed.width / home.width };
        const grow = Math.max(el.clientWidth / (home.width * 0.66), el.clientHeight / (home.height * 0.56)) * 1.12;
        setUnroll();

        if (calm) {
          unroll.u = 1;
          setUnroll();
          gsap.set(".fl-line", { opacity: 1 });
          gsap.timeline().to(".fl-hint, .fl-vessel", { opacity: 0, duration: 0.4 }).to(open, { autoAlpha: 1, duration: 0.5 }, 0.2).call(() => leave(0.6), [], 3.4);
          return;
        }

        particles?.burst(cx, cy, 30, 70);
        swarm.scatter();
        gsap.to(".fl-shade", { opacity: 0, duration: 0.6, delay: 0.5 });
        gsap.set(paper, { opacity: 0 });
        gsap
          .timeline()
          .to(".fl-hint", { opacity: 0, duration: 0.2 }, 0)
          // the ribbon slips away
          .to(".fl-loop-l, .fl-loop-r, .fl-knot", { scale: 0, duration: 0.35, ease: "power2.in" }, 0)
          .to(ribbon, { yPercent: 46, rotation: 7, duration: 1.3, ease: "power2.in" }, 0.08)
          .to(ribbon, { opacity: 0, duration: 0.6 }, 0.75)
          // the lotus seal lets go
          .to(".fl-seal", { y: "-=46", scale: 1.5, rotation: 34, duration: 0.6, ease: "power2.out" }, 0)
          .to(".fl-seal", { y: "+=130", x: 26, rotation: 120, opacity: 0, duration: 0.9, ease: "power1.in" }, 0.6)
          // golden light
          .to(".fl-light", { opacity: 1, scale: 1.7, duration: 1.1, ease: "power2.out" }, 0)
          .to(".fl-dim", { opacity: 1, duration: 1.6 }, 0.6)
          // the scroll floats up
          .set(open, { ...from, autoAlpha: 1 }, 0.5)
          .fromTo(roller, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "none" }, 0.5)
          .to(".fl-closed", { opacity: 0, duration: 0.4, ease: "none" }, 0.8)
          .to(open, { x: 0, y: 0, scale: 1, duration: 1.7, ease: "power2.inOut" }, 0.9)
          .to(".fl-light", { y: () => home.top + home.height * 0.42 - cy, scale: 2.5, duration: 1.9, ease: "power1.inOut" }, 1)
          // and unrolls
          .to(paper, { opacity: 1, duration: 0.45, ease: "none" }, 1.75)
          .to(unroll, { u: 1, duration: 2.1, ease: "power2.inOut", onUpdate: setUnroll }, 1.8)
          .to(roller, { scaleY: 0.93, duration: 0.18, yoyo: true, repeat: 9, ease: "sine.inOut" }, 1.9)
          .call(() => particles?.burst(home.left + home.width / 2, home.top + home.height * 0.5, 14, 40), [], 2.5)
          .to(".fl-line", { opacity: 1, duration: 0.9, stagger: 0.28, ease: "sine.out" }, 2.6)
          .to(".fl-light", { opacity: 0.45, duration: 1.2 }, 3.4)
          // a moment to read, then through the ivory paper into the page
          .addLabel("through", 6.5)
          .to(".fl-line", { opacity: 0, duration: 0.7 }, "through")
          .to(open, { scale: grow, y: () => el.clientHeight / 2 - (home.top + home.height * ROLL) - home.height * (0.5 - ROLL) * grow, duration: 2, ease: "power2.in" }, "through")
          .to(".fl-light, .fl-particles", { opacity: 0, duration: 1.2 }, "through+=0.5")
          .call(() => leave(0.9), [], "through+=1.75");
      });
    };

    const settle = () => gsap.to(pull, { d: 0, duration: 0.7, ease: "elastic.out(1,0.55)", onUpdate: setPull });
    const auto = () => {
      if (phase !== "ready") return;
      if (calm) return release();
      gsap.to(pull, { d: reach(), duration: 1, ease: "power1.inOut", overwrite: true, onUpdate: setPull, onComplete: release });
    };

    let start: { y: number; d: number; onRibbon: boolean; far: number } | null = null;
    api.current = {
      down(e) {
        if (phase !== "ready") return;
        gsap.killTweensOf(pull);
        start = { y: e.clientY, d: pull.d, far: 0, onRibbon: !!(e.target as Element).closest(".fl-pull") };
        el.setPointerCapture(e.pointerId);
      },
      move(e) {
        if (!start || phase !== "ready") return;
        const dy = e.clientY - start.y;
        start.far = Math.max(start.far, Math.abs(dy));
        pull.d = Math.max(0, start.d + dy);
        setPull();
        if (pull.d >= reach()) {
          start = null;
          release();
        }
      },
      up() {
        if (!start || phase !== "ready") return;
        const s = start;
        start = null;
        if ((s.far < 8 && s.onRibbon) || pull.d > reach() * 0.6) auto();
        else settle();
      },
      tap: auto,
      skip: () => leave(0.6),
    };

    const tick = (_: number, ms: number) => {
      const dt = Math.min(0.05, ms / 1000);
      swarm.draw(dt);
      particles?.draw(dt);
    };
    const onResize = () => {
      particles?.resize();
      swarm.resize(place());
      if (still) swarm.draw(0);
      setUnroll();
    };
    swarm.resize(place());
    setUnroll();
    window.addEventListener("resize", onResize);
    
    // The dragonflies set off once every layer is ready to draw; a missing file never traps the guest
    const loaded = Promise.allSettled(
      ESSENTIAL.map((n) => {
        const i = new Image();
        i.src = src(n);
        return i.decode();
      }).concat(swarm.ready())
    );
    void loaded.then(() => {
      if (dead || phase !== "sailing") return;
      ctx.add(() => {
        if (calm) {
          sail.p = 1;
          place();
          swarm.load.hold = 0;
          still = true;
          swarm.draw(0);
          arrived();
        } else {
          gsap.ticker.add(tick);
          gsap.to(sail, { p: 1, duration: 5.6, delay: 0.4, ease: "sine.inOut", onUpdate: place, onComplete: arrived });
        }
      });
    });

    return () => {
      dead = true;
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(tick);
      gsap.killTweensOf([pull, sail, unroll, el, swarm.load]);
      ctx.revert();
      api.current = null;
    };
  }, [onArrive, onDone]);

  const { bride, groom } = WEDDING;
  return (
    <div
      ref={root}
      className="fl-voyage"
      role="region"
      aria-label="Wedding invitation opening"
      data-ready={ready}
      onPointerDown={(e) => !(e.target as Element).closest(".fl-skip") && api.current?.down(e)}
      onPointerMove={(e) => api.current?.move(e)}
      onPointerUp={() => api.current?.up()}
      onPointerCancel={() => api.current?.up()}
    >
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcSet={src("pond-wide")} />
        <img className="fl-lake" src={src("pond")} alt="" draggable={false} />
      </picture>
      <div className="fl-rings"><i /><i /><i /></div>
      <canvas className="fl-swarm" aria-hidden="true" />

      <div className="fl-vessel">
        <div className="fl-shade" />
        <div className="fl-bob">
          <div className="fl-light" />
          <img className="fl-closed" src={src("scroll-closed")} alt="" draggable={false} />
          <div className="fl-ribbon">
            {["tail", "loop-l", "loop-r", "knot"].map((n) => (
              <img key={n} className={`fl-${n}`} src={src(`ribbon-${n}`)} alt="" draggable={false} />
            ))}
          </div>
          <img className="fl-seal" src={src("seal")} alt="" draggable={false} />
          <span className="fl-gesture" />
          {/* Tap or press Enter as an alternative to dragging */}
          <button type="button" className="fl-pull" disabled={!ready} aria-label="Untie the ribbon and open the invitation" onClick={(e) => e.detail === 0 && api.current?.tap()} />
        </div>
      </div>

      <p className="fl-hint">
        <InviteTitle />
        Pull the ribbon to discover our forever.
      </p>
      <div className="fl-dim" />

      <div className="fl-open">
        <div className="fl-paper">
          <img src={src("scroll-open")} alt="" draggable={false} />
          <div className="fl-words">
            <p className="fl-line">Together with our families</p>
            <p className="fl-line fl-names">
              {bride.name} <i>&amp;</i> {groom.name}
            </p>
            <p className="fl-line">Invite you to celebrate our wedding</p>
            <p className="fl-line fl-when">{COUPLE_DATE}</p>
          </div>
        </div>
        <img className="fl-roller" src={src("roller")} alt="" draggable={false} />
      </div>

      <canvas className="fl-particles" aria-hidden="true" />
      <button type="button" className="fl-skip" onClick={() => api.current?.skip()}>
        Skip intro
      </button>
    </div>
  );
}
