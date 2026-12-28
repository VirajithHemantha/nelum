import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { frameRect, OPENING } from "./layout";
import { MirrorScene } from "./scene";
import InviteTitle from "../title/InviteTitle";

type Phase = "waiting" | "opening" | "leaving";

type Props = {
  heroRef: RefObject<HTMLElement | null>;
  /** The garden fills the screen: show the hero text and allow scrolling. */
  onArrive: () => void;
  /** The intro has faded away and can be removed. */
  onDone: () => void;
};

const FADE = 700;

/** Full-screen lotus lake with the enchanted mirror. */
export default function MirrorIntro({ heroRef, onArrive, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MirrorScene | null>(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [view, setView] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const left = useRef(false);
  const loading = useRef(false); // the animated scene is still on its way
  const wanted = useRef(false); // the guest swiped before it arrived
  const pressed = useRef(false);
  const travelled = useRef(0);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    setPhase("leaving");
    onArrive();
    window.setTimeout(onDone, FADE + 60);
  }, [onArrive, onDone]);

  // Without WebGL, or when less motion is preferred, the still scene cross-fades into the garden
  const open = useCallback(() => {
    wanted.current = true;
    if (scene.current) scene.current.open();
    else if (!loading.current) leave();
  }, [leave]);

  useEffect(() => {
    const onResize = () => setView({ w: root.current?.clientWidth ?? window.innerWidth, h: root.current?.clientHeight ?? window.innerHeight });
    onResize();
    window.addEventListener("resize", onResize);

    let active: MirrorScene | null = null;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const drop = () => {
        active?.destroy();
        active = null;
        scene.current = null;
        loading.current = false;
        setReady(false);
        if (wanted.current) leave();
      };
      loading.current = true;
      try {
        const s = new MirrorScene({
          canvas: canvas.current!,
          heroRect: () => {
            const r = heroRef.current?.getBoundingClientRect();
            return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
          },
          onReady: () => setReady(true),
          onOpening: () => {
            wanted.current = true;
            setPhase("opening");
          },
          onArrive: leave,
          onFail: drop,
        });
        active = s;
        s.start().then(
          () => {
            if (active !== s) return;
            scene.current = s;
            loading.current = false;
            if (wanted.current) s.open();
          },
          (err) => {
            console.warn("Mirror animation unavailable, using the still scene.", err);
            if (active === s) drop();
          }
        );
      } catch {
        loading.current = false; // no WebGL2: the still scene stays
      }
    }
    return () => {
      window.removeEventListener("resize", onResize);
      active?.destroy();
      scene.current = null;
    };
  }, [heroRef, leave]);

  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest("[data-skip]")) return;
    pressed.current = true;
    travelled.current = 0;
    lastPoint.current = { x: e.clientX, y: e.clientY };
    root.current?.setPointerCapture(e.pointerId);
    scene.current?.press(e.clientX, e.clientY);
  };
  const move = (e: PointerEvent) => {
    if (scene.current) {
      const native = e.nativeEvent;
      const points = native.getCoalescedEvents?.() ?? [];
      for (const p of points.length ? points : [native]) scene.current.move(p.clientX, p.clientY, pressed.current);
      return;
    }
    if (!pressed.current || !lastPoint.current) return;
    travelled.current += Math.hypot(e.clientX - lastPoint.current.x, e.clientY - lastPoint.current.y);
    lastPoint.current = { x: e.clientX, y: e.clientY };
    if (travelled.current > 70) open();
  };
  const up = () => {
    pressed.current = false;
    scene.current?.release();
  };

  const f = frameRect(view.w, view.h);
  const glass: CSSProperties = {
    left: f.x + f.w * (OPENING.cx - OPENING.a),
    top: f.y + f.h * (OPENING.cy - OPENING.b),
    width: f.w * OPENING.a * 2,
    height: f.h * OPENING.b * 2,
  };

  return (
    <div
      ref={root}
      className="intro"
      data-phase={phase}
      role="region"
      aria-label="Wedding invitation opening"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => !pressed.current && up()}
    >
      {/* Still scene: first paint, and the whole intro when WebGL or motion is not available */}
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcSet="/lotus/lake-wide.webp" />
        <img className="intro-lake" src="/lotus/lake.webp" alt="" draggable={false} />
      </picture>
      <div className="intro-glass" style={glass} />
      <img className="intro-frame" src="/lotus/frame.webp" alt="" draggable={false} style={{ left: f.x, top: f.y, width: f.w, height: f.h }} />

      <canvas ref={canvas} className="intro-canvas" data-ready={ready} aria-hidden="true" />

      {/* Keyboard and screen-reader way through the mirror; pointers use the swipe above */}
      <button
        type="button"
        className="intro-key"
        style={glass}
        aria-label="Open the lotus mirror and enter the wedding garden"
        onClick={(e) => e.detail === 0 && open()}
      />

      <p className="intro-hint" style={{ top: (f.y + f.h + view.h) / 2 }}>
        <InviteTitle />
        Swipe to discover our love story.
      </p>
      <button type="button" className="intro-skip" data-skip onClick={leave}>
        Skip intro
      </button>
    </div>
  );
}
