import { useEffect, useRef, useState } from "react";
import "./music.css";

const VOLUME = 0.6;

/**
 * The design's song. Browsers only allow sound after a touch, click or key press,
 * so it begins with the guest's first one (opening the invitation) and fades in.
 */
export default function Music({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const wanted = useRef(true); // false once the guest has turned the music off
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = audio.current!;
    let fade = 0;
    const start = () => {
      if (!a.paused || !wanted.current) return;
      a.volume = 0;
      a.play().then(
        () => {
          stopWaiting();
          clearInterval(fade);
          fade = window.setInterval(() => {
            a.volume = Math.min(VOLUME, a.volume + 0.03);
            if (a.volume >= VOLUME) clearInterval(fade);
          }, 80);
        },
        () => { /* not allowed yet: the next touch tries again */ }
      );
    };
    const gestures = ["pointerdown", "pointerup", "click", "keydown"] as const;
    const first = (e: Event) => { if (!button.current?.contains(e.target as Node)) start(); };
    const stopWaiting = () => gestures.forEach((g) => removeEventListener(g, first, true));
    gestures.forEach((g) => addEventListener(g, first, true));

    // Silent while the guest is in another tab or app
    let resume = false;
    const visibility = () => {
      if (document.hidden) { resume = !a.paused; a.pause(); }
      else if (resume && wanted.current) a.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stopWaiting();
      clearInterval(fade);
      document.removeEventListener("visibilitychange", visibility);
      a.pause();
    };
  }, []);

  const toggle = () => {
    const a = audio.current!;
    wanted.current = a.paused;
    if (a.paused) {
      a.volume = VOLUME;
      a.play().catch(() => {});
    } else a.pause();
  };

  return (
    <>
      <audio ref={audio} src={src} loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button ref={button} type="button" className="music" data-playing={playing} aria-label={playing ? "Turn the music off" : "Turn the music on"} onClick={toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 18V6l10-2v12" />
          <ellipse cx="6.6" cy="18" rx="2.6" ry="2.1" />
          <ellipse cx="16.6" cy="16" rx="2.6" ry="2.1" />
          {!playing && <path d="M4 3l16 18" />}
        </svg>
      </button>
    </>
  );
}
