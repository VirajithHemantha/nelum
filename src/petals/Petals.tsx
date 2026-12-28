import type { CSSProperties } from "react";
import "./petals.css";

const IMAGES = ["/lotus/petal.webp", "/lotus/petala.webp", "/lotus/petalb.webp"];
const COUNT = 16; // phones show the first 9 (petals.css)

// Golden-ratio steps spread the petals evenly without a visible pattern
const spread = (i: number, step: number) => (i * step) % 1;

const PETALS = Array.from({ length: COUNT }, (_, i) => {
  const fall = 13 + spread(i, 0.755) * 10;
  return {
    src: IMAGES[i % IMAGES.length],
    style: {
      "--x": `${(spread(i + 1, 0.618) * 96).toFixed(1)}%`,
      "--size": `${(0.9 + spread(i, 0.382) * 1).toFixed(2)}rem`,
      "--fall": `${fall.toFixed(1)}s`,
      // negative: the petals are already on their way down when the page opens
      "--delay": `${(-fall * spread(i, 0.57)).toFixed(1)}s`,
      "--sway": `${(3 + spread(i, 0.43) * 2.5).toFixed(1)}s`,
      "--turn": `${(9 + spread(i, 0.67) * 8).toFixed(1)}s`,
    } as CSSProperties,
  };
});

/** Lotus petals drifting down over the invitation, in every design. */
export default function Petals() {
  return (
    <div className="petals" aria-hidden="true">
      {PETALS.map((p, i) => (
        <span key={i} style={p.style}>
          <i>
            <img src={p.src} alt="" />
          </i>
        </span>
      ))}
    </div>
  );
}
