import gsap from "gsap";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { Particles } from "../floating/particles";
import { stage } from "./layout";
import { PearlScene, type PearlState } from "./scene";

type Props = { heroRef: RefObject<HTMLElement | null>; onArrive: () => void; onDone: () => void };

/** How far the pearl has to turn, in radians, before the shell is gone (about one and a half swipes). */
const FULL_TURN = 2.5;

/** A pearl above a golden lotus. Turning it dissolves the shell and opens the miniature wedding world inside. */
export default function PearlIntro({ heroRef, onArrive, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<{ down(e: PointerEvent): void; move(e: PointerEvent): void; up(): void; tap(): void; skip(): void } | null>(null);
  const [view, setView] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [live, setLive] = useState(false); // WebGL scene is drawing

  useEffect(() => {
    const el = root.current!;
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state: PearlState = { yaw: 0, tilt: 0, reveal: 0, glow: 0, zoom: 0 };
    const hint = $(".pr-hint");
    const shell = $(".pr-shell");
    const world = $(".pr-world");
    const particles = calm ? null : new Particles($<HTMLCanvasElement>(".pr-dust"));
    let scene: PearlScene | null = null;
    let phase: "turning" | "revealed" | "leaving" = "turning";
    let speed = 0; // radians per second, carried on after the finger lifts
    let turned = 0;
    let time = 0;
    let auto = false;
    let drag: { x: number; y: number; far: number; onPearl: boolean } | null = null;

    const radius = () => stage(el.clientWidth, el.clientHeight).r;

    const leave = (fade: number) => {
      if (phase === "leaving") return;
      phase = "leaving";
      onArrive();
      gsap.to(el, { opacity: 0, duration: fade, ease: "sine.inOut", onComplete: onDone });
    };

    /** The shell is gone: a moment to look, then the sphere opens around the guest. */
    const revealed = () => {
      if (phase !== "turning") return;
      phase = "revealed";
      drag = null;
      $(".pr-key").blur();
      const s = stage(el.clientWidth, el.clientHeight);
      particles?.burst(s.x, s.y, 12, 46);
      const t = gsap.timeline();
      t.to(state, { reveal: 1, duration: 0.7, ease: "sine.out" }, 0).to(state, { glow: 1, duration: 1.1, ease: "sine.inOut" }, 0).to(hint, { opacity: 0, duration: 0.4 }, 0);
      if (calm || !scene) {
        t.call(() => leave(0.9), [], 1.9);
        return;
      }
      // come to rest facing the couple by the shortest way round
      t.to(state, { yaw: Math.round(state.yaw / Math.PI) * Math.PI, tilt: 0, duration: 1.7, ease: "power2.out" }, 0)
        .to(state, { zoom: 1, duration: 3.8, ease: "sine.inOut" }, 1.7)
        .to(".pr-dust", { opacity: 0, duration: 1.4 }, 3.4)
        .to(state, { glow: 0, duration: 1.6, ease: "sine.inOut" }, 3.6)
        .call(() => leave(0.8), [], 5.55);
    };

    const turn = (by: number) => {
      state.yaw += by;
      turned += Math.abs(by);
      const p = Math.min(1, turned / FULL_TURN);
      state.reveal = p;
      state.glow = p * 0.55;
      hint.style.opacity = String(1 - Math.min(1, p * 2.2));
      if (p >= 1) revealed();
    };

    api.current = {
      down(e) {
        if (phase !== "turning" || auto) return;
        speed = 0;
        drag = { x: e.clientX, y: e.clientY, far: 0, onPearl: !!(e.target as Element).closest(".pr-key") };
        el.setPointerCapture(e.pointerId);
        scene?.touch(e.clientX, e.clientY);
      },
      move(e) {
        if (!drag || phase !== "turning") {
          if (phase === "turning") scene?.touch(e.clientX, e.clientY);
          return;
        }
        const by = (e.clientX - drag.x) / radius();
        state.tilt = gsap.utils.clamp(-0.5, 0.5, state.tilt - (e.clientY - drag.y) / radius() / 2);
        drag.far += Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
        drag.x = e.clientX;
        drag.y = e.clientY;
        speed = speed * 0.7 + by * 60 * 0.3;
        turn(by);
      },
      up() {
        if (!drag) return;
        if (drag.far < 8 && drag.onPearl) this.tap();
        drag = null;
      },
      tap() {
        if (phase !== "turning" || auto) return;
        auto = true;
        speed = 0;
        const rest = { v: 0 };
        let last = 0;
        const left = FULL_TURN - turned + 0.01;
        gsap.to(rest, {
          v: left,
          duration: calm ? 0.8 : Math.max(0.6, left * 0.8),
          ease: "sine.inOut",
          onUpdate: () => {
            turn(rest.v - last);
            last = rest.v;
          },
        });
      },
      skip: () => leave(0.6),
    };

    const tick = (_: number, ms: number) => {
      const dt = ms / 1000;
      time += Math.min(dt, 0.05);
      if (!drag && !auto && phase === "turning" && Math.abs(speed) > 0.02) {
        speed *= Math.exp(-Math.min(dt, 0.05) * 2.6);
        turn(speed * Math.min(dt, 0.05));
      }
      if (!drag && phase === "turning") state.tilt *= Math.exp(-Math.min(dt, 0.05) * 1.6);
      if (scene) scene.draw(state, calm ? 0 : Math.sin(time * 1.15) * radius() * 0.035, dt);
      else {
        shell.style.opacity = String(1 - state.reveal);
        shell.style.transform = `rotate(${state.yaw * 12}deg)`;
        world.style.backgroundPositionX = `calc(var(--at) + ${Math.sin(state.yaw) * 3}%)`;
      }
      particles?.draw(Math.min(0.05, dt));
    };

    const onResize = () => {
      setView({ w: el.clientWidth, h: el.clientHeight });
      scene?.resize();
      particles?.resize();
    };
    onResize();
    window.addEventListener("resize", onResize);

    let pending: PearlScene | null = null;
    const still = () => {
      scene = null;
      pending = null;
      setLive(false);
      if (phase === "revealed") leave(0.9);
    };
    if (!calm) {
      try {
        const s = new PearlScene(
          $<HTMLCanvasElement>(".pr-canvas"),
          () => {
            const r = heroRef.current?.getBoundingClientRect();
            return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
          },
          still
        );
        pending = s;
        s.load().then(
          () => {
            if (pending !== s) return;
            // if the guest already opened the still version, let that finish undisturbed
            if (phase !== "turning") return;
            scene = s;
            setLive(true);
          },
          (err) => {
            console.warn("Pearl animation unavailable, using the still scene.", err);
            if (pending === s) still();
          }
        );
      } catch {
        /* no WebGL2: the still scene stays */
      }
    }
    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(tick);
      gsap.killTweensOf([state, el, hint]);
      pending?.destroy();
      pending = null;
      scene = null;
      api.current = null;
    };
  }, [heroRef, onArrive, onDone]);

  const s = stage(view.w, view.h);
  const orb: CSSProperties = { left: s.x - s.r, top: s.y - s.r, width: s.r * 2, height: s.r * 2 };

  return (
    <div
      ref={root}
      className="pr-intro"
      role="region"
      aria-label="Wedding invitation opening"
      onPointerDown={(e) => !(e.target as Element).closest(".pr-skip") && api.current?.down(e)}
      onPointerMove={(e) => api.current?.move(e)}
      onPointerUp={() => api.current?.up()}
      onPointerCancel={() => api.current?.up()}
    >
      {/* Still scene: first paint, and the whole opening without WebGL or with reduced motion */}
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcSet="/pearl/lake-wide.webp" />
        <img className="pr-lake" src="/pearl/lake.webp" alt="" draggable={false} />
      </picture>
      <img className="pr-pedestal" src="/pearl/pedestal.webp" alt="" draggable={false} style={{ left: s.pedestal.x, top: s.pedestal.y, width: s.pedestal.w, height: s.pedestal.h }} />
      <div className="pr-still" style={orb}>
        <div className="pr-world" />
        <img src="/pearl/glass.webp" alt="" draggable={false} />
        <img className="pr-shell" src="/pearl/pearl.webp" alt="" draggable={false} />
      </div>

      <canvas className="pr-canvas" data-live={live} aria-hidden="true" />
      <canvas className="pr-dust" aria-hidden="true" />

      {/* Tap, or press Enter, as an alternative to turning the pearl */}
      <button type="button" className="pr-key" style={orb} aria-label="Turn the pearl and open the invitation" onClick={(e) => e.detail === 0 && api.current?.tap()} />
      <p className="pr-hint">Rotate to discover our forever.</p>
      <button type="button" className="pr-skip" onClick={() => api.current?.skip()}>
        Skip intro
      </button>
    </div>
  );
}
