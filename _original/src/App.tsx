import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams } from "react-router-dom";
import { MapPin, Calendar, Clock, Music, VolumeX, Phone, Church, Wine, Feather, Heart, Shirt, Image as ImageIcon } from "lucide-react";
import { WEDDING, COUPLE, GOOGLE_SCRIPT_URL, mapsLink, mapsEmbed, parseGuestSlug } from "./wedding";

/**
 * Wedding Invitation – Ann & Nishika
 * Saturday, 23 January 2027
 * Theme: cream, sand & pampas (images in /public/a)
 */

const IMG = {
  envelope: "/a/envelope.webp", // cut-out of the envelope photo (original: /a/envelope.jpeg)
  background: "/a/background.jpeg", // tall pampas background
  frame: "/a/frame.jpeg", // gold frame card (whole, for the small card inside the envelope)
  frameTop: "/a/frame-top.webp", // slices of frame.jpeg for the tall cards
  frameBottom: "/a/frame-bottom.webp",
  watercolor: "/a/bg-watercolor.jpg", // first-screen background
  cover: "/a/cover-babys-breath.png", // left cover panel with baby's breath
  sealInitials: "/a/seal-initials.png", // same seal with A&N pressed in (cover)
  seal: "/a/seal.png", // gold wax seal cut from envelope.jpeg
};

const PAPER = "#ede5da"; // sampled from the pampas background

async function postToSheet(payload: Record<string, string>) {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    // text/plain avoids a CORS preflight, which Apps Script cannot answer
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => null);
  if (json && json.status === "error") throw new Error(json.message);
}

/* ------------------------------------------------------------------ */
/* Background                                                          */
/* ------------------------------------------------------------------ */

function PampasBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ backgroundColor: PAPER }} aria-hidden="true">
      {/* Phones / portrait: the image fills the screen */}
      <img src={IMG.watercolor} alt="" className="absolute inset-0 w-full h-full object-cover" />
    </div>
  );
}

function FloatingPampas({ disabled = false }: { disabled?: boolean }) {
  const [bits, setBits] = useState<
    Array<{ id: number; x: number; size: number; rotation: number; duration: number; delay: number; color: string; drift: number }>
  >([]);

  useEffect(() => {
    if (disabled) {
      setBits([]);
      return;
    }
    const colors = ["#e9dccb", "#d9c4a8", "#c4a582", "#f4ede3"];
    setBits(
      Array.from({ length: 16 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        size: Math.random() * 7 + 8,
        rotation: Math.random() * 360,
        duration: Math.random() * 11 + 16,
        delay: Math.random() * 20,
        color: colors[Math.floor(Math.random() * colors.length)],
        drift: Math.random() * 24 - 12,
      }))
    );
  }, [disabled]);

  if (disabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-40">
      {bits.map((b) => (
        <motion.div
          key={b.id}
          className="absolute"
          style={{ color: b.color }}
          initial={{ x: `${b.x}vw`, y: "-10vh", rotate: b.rotation, opacity: 0 }}
          animate={{ y: "110vh", x: `${b.x + b.drift}vw`, rotate: b.rotation + 540, opacity: [0, 0.9, 0.8, 0] }}
          transition={{ duration: b.duration, repeat: Infinity, delay: b.delay, ease: "linear" }}
        >
          <svg width={b.size} height={b.size} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12,2C12,2 10,6 10,10C10,14 12,22 12,22C12,22 14,14 14,10C14,6 12,2 12,2Z" />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gold frame card                                                     */
/* ------------------------------------------------------------------ */

/**
 * frame.jpeg is split into three slices so the card can grow taller without
 * stretching the pampas: the flowered top and bottom keep their shape and the
 * plain middle strip (just the two gold lines) repeats in between.
 * Sizes use `cqw` (1% of card width) so the card scales like a printed card.
 */
function FramedCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="frame-card relative w-full bg-[#fbf1e5] shadow-[0_30px_70px_-25px_rgba(94,71,51,0.45)]">
      <div className="absolute inset-0 frame-middle" aria-hidden="true" />
      <img src={IMG.frameTop} alt="" aria-hidden="true" className="absolute top-0 left-0 w-full pointer-events-none" />
      <img src={IMG.frameBottom} alt="" aria-hidden="true" className="absolute bottom-0 left-0 w-full pointer-events-none" />
      {/* Text stays inside the clear area between the flowers */}
      <div className="relative z-10 flex flex-col items-center text-center px-[15cqw] pt-[26cqw] pb-[36cqw]">
        {children}
      </div>
    </div>
  );
}

const cardLine = "font-cinzel uppercase text-stone-600 tracking-[0.1em] leading-[1.6] text-[2.9cqw] [text-wrap:balance]";
const cardStrong = "font-cinzel uppercase text-stone-800 tracking-[0.08em] leading-[1.45] text-[3.3cqw] [text-wrap:balance]";

function CardDivider() {
  return (
    <div className="flex items-center justify-center gap-[2cqw] my-[4cqw] w-full" aria-hidden="true">
      <span className="h-px w-[12cqw] bg-gradient-to-r from-transparent to-[#c9a45c]" />
      <span className="w-[1.1cqw] h-[1.1cqw] rotate-45 bg-[#c9a45c]" />
      <span className="h-px w-[12cqw] bg-gradient-to-l from-transparent to-[#c9a45c]" />
    </div>
  );
}

function CardGuest({ guestName, fallback }: { guestName: string; fallback: string }) {
  return (
    <p className="font-playball text-theme-800 text-[6.6cqw] leading-[1.25] my-[1.8cqw] break-words">
      {guestName || fallback}
    </p>
  );
}

function CardDate() {
  return (
    <div className="w-full">
      <p className={cardLine}>{WEDDING.dayName}</p>
      <div className="flex items-center justify-center gap-[2.5cqw] w-full mt-[1cqw]">
        <span className="flex-1 border-y border-stone-400/70 py-[1cqw] font-cinzel uppercase tracking-[0.15em] text-[3cqw] text-stone-700">
          {WEDDING.monthName}
        </span>
        <span className="font-cinzel text-[11cqw] leading-none text-stone-800">{WEDDING.dayNumber}</span>
        <span className="flex-1 border-y border-stone-400/70 py-[1cqw] font-cinzel tracking-[0.15em] text-[3cqw] text-stone-700">
          {WEDDING.year}
        </span>
      </div>
    </div>
  );
}

/** "16th January 2027" → 16<sup>th</sup> January 2027 */
function Ordinal({ text }: { text: string }) {
  const m = text.match(/^(\d+)(st|nd|rd|th)\s(.*)$/i);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <sup className="text-[0.65em] lowercase">{m[2]}</sup> {m[3]}
    </>
  );
}

function ReceptionCard({ guestName }: { guestName: string }) {
  return (
    <FramedCard>
      <h2 className="font-cinzel uppercase text-stone-800 text-[8.6cqw] leading-[1.15] tracking-[0.14em]">
        Wedding
        <br />
        Reception
      </h2>

      <CardDivider />

      <p className={cardLine}>Join us to celebrate our special day at</p>
      <p className="font-cinzel uppercase text-stone-800 text-[6.4cqw] leading-[1.25] tracking-[0.12em] mt-[3cqw]">
        {WEDDING.reception.venue}
        <br />
        {WEDDING.reception.city}
      </p>
      <p className={`${cardLine} mt-[3cqw] mb-[4cqw]`}>{WEDDING.reception.time}</p>

      <CardDate />

      <CardDivider />

      <p className={cardLine}>We cordially invite</p>
      <CardGuest guestName={guestName} fallback="you" />
      <p className={cardLine}>
        Your presence will make our day even more memorable
      </p>

      <CardDivider />

      <p className={cardLine}>
        {WEDDING.rsvp.note}
        <br />
        by <Ordinal text={WEDDING.rsvp.deadline} />
      </p>
      <div className="mt-[2.5cqw] flex flex-col items-center gap-[0.8cqw]">
        {WEDDING.rsvp.contacts.map((c) => (
          <a key={c.phone} href={`tel:${c.phone}`} className={`${cardStrong} text-[3.2cqw] hover:text-theme-700`}>
            {c.name} {c.phone}
          </a>
        ))}
      </div>
    </FramedCard>
  );
}

/* ------------------------------------------------------------------ */
/* Gatefold opening: sand cover, pampas bouquet, gold strings + seal   */
/* ------------------------------------------------------------------ */

function StringLights({ fixed = true }: { fixed?: boolean }) {
  const bulbs = Array.from({ length: 13 });
  return (
    <div className={`pointer-events-none ${fixed ? "fixed" : "absolute"} top-0 inset-x-0 h-24 z-10`} aria-hidden="true">
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 90" preserveAspectRatio="none">
        <path d="M-10 18 Q 200 70 410 18" stroke="#b89b78" strokeWidth="0.8" fill="none" opacity="0.7" />
        <path d="M-10 4 Q 200 48 410 4" stroke="#b89b78" strokeWidth="0.8" fill="none" opacity="0.6" />
      </svg>
      {bulbs.map((_, i) => {
        const t = i / (bulbs.length - 1);
        const x = t * 100;
        const y1 = 18 + 4 * t * (1 - t) * 26; // on the first curve (viewBox units)
        const y2 = 4 + 4 * t * (1 - t) * 22;
        return (
          <React.Fragment key={i}>
            {[y1, y2].map((y, j) =>
              (i + j) % 2 === 0 ? (
                <span
                  key={j}
                  className="absolute w-2 h-2 rounded-full bg-[#ffe6a8] -translate-x-1/2 -translate-y-1/2 animate-pulse"
                  style={{
                    left: `${x}%`,
                    top: `${(y / 90) * 100}%`,
                    boxShadow: "0 0 10px 4px rgba(255,214,140,0.55)",
                    animationDelay: `${(i * 0.37) % 2}s`,
                    animationDuration: "2.6s",
                  }}
                />
              ) : null
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/** Arched photo frame, with a placeholder until a photo is set */
function PhotoFrame({ src }: { src: string }) {
  return (
    <div className="relative w-[min(78vw,340px)] aspect-[4/5] rounded-t-full rounded-b-2xl border border-[#d9c4a8] bg-gradient-to-br from-[#fbf6ee] to-[#e9dccb] p-3 shadow-[0_30px_60px_-20px_rgba(94,71,51,0.5)]">
      <div className="w-full h-full rounded-t-full rounded-b-lg border border-[#c9a45c]/70 overflow-hidden">
        {src ? (
          <img src={src} alt={COUPLE} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-[#ad8b64]">
            <ImageIcon className="w-8 h-8" strokeWidth={1.5} />
            <span className="font-cinzel uppercase tracking-[0.3em] text-xs">Your Photo</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** The invitation card itself: watercolour paper in a brown border. */
function InviteFace({ guestName }: { guestName: string }) {
  const name = "font-cinzel-deco text-[13cqw] leading-none";
  return (
    <div
      className="relative w-full h-full rounded-[6px] border-[5px] border-[#94724f] bg-[#fbf6ee] overflow-hidden shadow-[0_30px_60px_-20px_rgba(94,71,51,0.55)]"
      style={{ containerType: "inline-size" }}
    >
      <img src={IMG.watercolor} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-55" />
      <div className="relative h-full flex flex-col items-center justify-center text-center px-[9cqw]">
        <p className="font-cinzel uppercase text-[#94724f] tracking-[0.2em] text-[2.9cqw] whitespace-nowrap">Together with our families</p>

        <h1 className="mt-[5cqw] flex flex-col items-center text-[#86664a]">
          <span className={name}>{WEDDING.groomName}</span>
          <span className="font-playball text-[6cqw] leading-none my-[1.5cqw]">and</span>
          <span className={name}>{WEDDING.brideName}</span>
        </h1>

        <p className="font-cinzel uppercase text-[#5e4733] tracking-[0.12em] text-[3cqw] leading-[1.75] mt-[5cqw]">
          Request the honor
          <br />
          of {guestName ? <>the presence of <span className="text-theme-800 font-bold">{guestName}</span></> : "your presence"}
          <br />
          at the celebration
          <br />
          of our marriage
        </p>

        <CardDivider />

        <p className="font-cinzel uppercase text-[#7a5d40] tracking-[0.08em] text-[3.7cqw] whitespace-nowrap">
          {WEDDING.dayName}, {WEDDING.monthName} {WEDDING.dayNumber}rd {WEDDING.year}
        </p>

        {[WEDDING.families.first, WEDDING.families.second].map((f) => (
          <div key={f.relation} className="mt-[4.5cqw]">
            <p className="font-playball text-[#94724f] text-[5cqw] leading-none mb-[1.2cqw]">{f.relation}</p>
            {f.parents.map((p) => (
              <p key={p} className="font-cormorant font-semibold text-[#463527] text-[4.2cqw] leading-[1.3]">{p}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Small cream-and-gold bird drawn in SVG */
function Bird({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 64 48" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <path d="M8 30 C 14 18, 30 16, 40 22 C 46 18, 52 18, 56 21 L 62 22 L 56 25 C 54 34, 42 40, 28 38 C 20 37, 12 34, 8 30 Z" fill="#f4e6d6" stroke="#b39370" strokeWidth="1" />
      <path d="M8 30 L 0 24 L 2 33 Z" fill="#b39370" />
      <motion.path
        d="M26 26 C 30 10, 40 4, 50 2 C 46 12, 42 22, 34 28 Z"
        fill="#c9a45c"
        stroke="#9a7956"
        strokeWidth="0.8"
        style={{ transformOrigin: "30px 27px" }}
        animate={{ rotate: [0, 18, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
      />
      <circle cx="52" cy="22" r="1.4" fill="#463527" />
      <path d="M40 36 L 38 44 M44 35 L 44 43" stroke="#86664a" strokeWidth="1" />
    </svg>
  );
}

// Painted birds (transparent PNGs, see /public/a/birds)
const BIRD_IMAGES = [
  { src: "/a/birds/ivory.webp", facesRight: true },
  { src: "/a/birds/pink.webp", facesRight: true },
  { src: "/a/birds/sage.webp", facesRight: false },
  { src: "/a/birds/pink-glide.webp", facesRight: false },
];

/** One painted bird, turned to face the way it flies, with a gentle wing flutter */
function BirdImg({ n, goRight }: { n: number; goRight: boolean }) {
  const b = BIRD_IMAGES[n % BIRD_IMAGES.length];
  return (
    <div style={{ transform: b.facesRight === goRight ? undefined : "scaleX(-1)" }}>
      <img
        src={b.src}
        alt=""
        draggable={false}
        className="w-full h-auto bird-flutter drop-shadow-[0_4px_6px_rgba(60,40,20,0.25)]"
        style={{ animationDelay: `${(n * 0.13) % 0.6}s` }}
      />
    </div>
  );
}

/** Fired when the invitation opens: every bird scatters, then they return one by one */
const scatterBirds = () => window.dispatchEvent(new Event("birds-scatter"));

/** A bird that can be tapped: it darts up and away, then comes back */
function FlyingBird({ n, goRight, order = 0 }: { n: number; goRight: boolean; order?: number }) {
  const [state, setState] = useState<"fly" | "away" | "back">("fly");
  const [dir, setDir] = useState({ x: goRight ? "30vw" : "-30vw", y: "-60vh" });
  const timers = useRef<number[]>([]);

  const flyAway = (returnAfter: number, d = dir) => {
    timers.current.forEach(clearTimeout);
    setDir(d);
    setState("away");
    timers.current = [
      window.setTimeout(() => setState("back"), returnAfter),
      window.setTimeout(() => setState("fly"), returnAfter + 1200),
    ];
  };

  useEffect(() => {
    const onScatter = () => {
      // burst outward in a random direction, then come back one after another
      const angle = Math.random() * Math.PI * 2;
      flyAway(1600 + order * 700, { x: `${Math.cos(angle) * 120}vw`, y: `${Math.sin(angle) * 120}vh` });
    };
    window.addEventListener("birds-scatter", onScatter);
    return () => {
      window.removeEventListener("birds-scatter", onScatter);
      timers.current.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  return (
    <div
      className={`pointer-events-auto cursor-pointer ${state === "away" ? "bird-escape" : state === "back" ? "bird-return" : ""}`}
      style={{ touchAction: "manipulation", ["--escape-x" as string]: dir.x, ["--escape-y" as string]: dir.y }}
      onClick={(e) => {
        e.stopPropagation();
        if (state === "fly") flyAway(6000, { x: goRight ? "30vw" : "-30vw", y: "-60vh" });
      }}
    >
      <BirdImg n={n} goRight={goRight} />
    </div>
  );
}

function FlyingBirds() {
  const birds = [
    { cls: "left-[2%] top-[8%] w-20", flip: false, delay: 0 },
    { cls: "right-[14%] top-[8%] w-16", flip: true, delay: 0.6 },
    { cls: "right-[-1%] top-[24%] w-12", flip: true, delay: 1.2 },
    { cls: "right-[1%] top-[41%] w-14", flip: true, delay: 0.3 },
  ];
  return (
    <>
      {birds.map((b, i) => (
        <motion.div
          key={i}
          className={`pointer-events-none absolute z-40 ${b.cls}`}
          initial={{ opacity: 0, x: b.flip ? 60 : -60, y: -30 }}
          animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
          transition={{
            opacity: { duration: 0.8, delay: b.delay },
            x: { duration: 1.4, delay: b.delay, ease: "easeOut" },
            y: { duration: 3, delay: b.delay, repeat: Infinity, ease: "easeInOut" },
          }}
        >
          <BirdImg n={i} goRight={!b.flip} />
        </motion.div>
      ))}
    </>
  );
}

/** Birds flying across the whole screen, like a living background */
function BirdsAcrossScreen({ disabled = false }: { disabled?: boolean }) {
  const [birds, setBirds] = useState<
    Array<{ id: number; y: number; size: number; duration: number; delay: number; ltr: boolean; bob: number }>
  >([]);

  useEffect(() => {
    if (disabled) return setBirds([]);
    setBirds(
      Array.from({ length: 14 }).map((_, i) => ({
        id: i,
        y: 5 + Math.random() * 85,
        size: 34 + Math.random() * 34,
        duration: 14 + Math.random() * 12,
        delay: 1.2 + i * 0.9, // join one by one after the seal burst
        ltr: i % 3 !== 0,
        bob: 25 + Math.random() * 45, // height of the swoops (px)
      }))
    );
  }, [disabled]);

  if (disabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-40" aria-hidden="true">
      {birds.map((b) => (
        <div
          key={b.id}
          className="absolute"
          style={{
            top: `${b.y}vh`,
            width: b.size,
            ["--swoop" as string]: `${b.bob}px`,
            animation: `${b.ltr ? "bird-ltr" : "bird-rtl"} ${b.duration}s ease-in-out ${b.delay}s infinite backwards`,
          }}
        >
          <FlyingBird n={b.id} goRight={b.ltr} order={b.id} />
        </div>
      ))}
    </div>
  );
}

/** Birds bursting out of the wax seal when it is tapped */
function SealBurst({ at }: { at: { x: number; y: number } }) {
  const birds = useRef(
    Array.from({ length: 10 }).map((_, i) => {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 70 + Math.random() * 40; // vmax
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 10,
        size: 40 + Math.random() * 30,
        delay: Math.random() * 0.25,
        goRight: Math.cos(angle) >= 0,
      };
    })
  ).current;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      {birds.map((b, i) => (
        <div
          key={i}
          className="absolute seal-burst"
          style={{
            left: at.x,
            top: at.y,
            width: b.size,
            marginLeft: -b.size / 2,
            marginTop: -b.size / 2,
            animationDelay: `${b.delay}s`,
            ["--dx" as string]: `${b.dx}vmax`,
            ["--dy" as string]: `${b.dy}vmax`,
          }}
        >
          <BirdImg n={i} goRight={b.goRight} />
        </div>
      ))}
    </div>
  );
}

function GatefoldOpener({
  onStart,
  onOpened,
  quick,
  guestName,
}: {
  onStart: (sealCenter: { x: number; y: number }) => void;
  onOpened: () => void;
  quick: boolean;
  guestName: string;
}) {
  const [opening, setOpening] = useState(false);
  const sealRef = useRef<HTMLImageElement>(null);

  const open = () => {
    if (opening) return;
    setOpening(true);
    const r = sealRef.current?.getBoundingClientRect();
    onStart(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 });
    window.setTimeout(onOpened, quick ? 700 : 2600);
  };

  // Gold cords: from each side they gather at the seal (x 36, y 49)
  const strings = [
    "M -4 42 Q 20 47 38 48 Q 70 47 104 39",
    "M -4 49 Q 20 49.5 38 49 Q 70 50 104 50",
    "M -4 56 Q 20 51 38 50 Q 70 53 104 60",
  ];

  return (
    <div className="relative z-10 flex flex-col items-center w-full px-4">
      <div className="pointer-events-none absolute -inset-x-4 -inset-y-10 -z-10 bg-[radial-gradient(60%_55%_at_50%_50%,rgba(244,237,227,0.85),rgba(244,237,227,0.35)_70%,transparent)]" aria-hidden="true" />
      <p className="font-cormorant font-semibold text-[13px] md:text-sm uppercase tracking-[0.55em] text-theme-800 mb-6 [text-shadow:0_0_12px_#f4ede3,0_0_4px_#f4ede3]">The wedding of</p>

      {/* The card */}
      <div
        className="relative aspect-[5/7] cursor-pointer select-none"
        style={{ width: "min(86vw, 380px, calc((100dvh - 250px) * 5 / 7))", perspective: "1600px" }}
        onClick={open}
        role="button"
        tabIndex={0}
        aria-label="Open the invitation"
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open()}
      >
        {/* Inside card */}
        <div className="absolute inset-0">
          <InviteFace guestName={guestName} />
        </div>

        {/* Cover panel: swings open to the left */}
        <motion.div
          className="absolute top-0 bottom-0 left-0 w-[56%] z-20 rounded-l-[6px] overflow-hidden"
          style={{
            transformOrigin: "0% 50%",
            transformStyle: "preserve-3d",
            backfaceVisibility: "hidden",
            backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0.22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"), radial-gradient(130% 70% at 25% 15%, rgba(255,240,220,0.28), transparent 60%), linear-gradient(165deg, #b39370 0%, #9a7956 50%, #86664a 100%)`,
            boxShadow: "10px 0 28px -8px rgba(60,40,20,0.55), inset -2px 0 0 rgba(230,200,140,0.55), inset 0 0 40px rgba(60,40,20,0.25)",
          }}
          animate={opening ? { rotateY: -165, opacity: 0 } : { rotateY: 0, opacity: 1 }}
          transition={{ duration: quick ? 0.3 : 1.5, delay: quick ? 0 : 0.6, ease: [0.65, 0, 0.35, 1] }}
        >
          <img
            src={IMG.cover}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: "60% 50%" }}
          />
        </motion.div>

        {/* Gold strings across the card */}
        <motion.svg
          className="absolute left-[-3%] top-0 w-[106%] h-full z-30 pointer-events-none overflow-visible"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          animate={opening ? { opacity: 0, y: 30 } : { opacity: 1, y: 0 }}
          transition={{ duration: quick ? 0.2 : 0.6 }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cord" x1="0" x2="1">
              <stop offset="0" stopColor="#b8924f" />
              <stop offset="0.5" stopColor="#f1d99a" />
              <stop offset="1" stopColor="#b8924f" />
            </linearGradient>
          </defs>
          {strings.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="url(#cord)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" style={{ filter: "drop-shadow(0 1px 1px rgba(60,40,20,0.45))" }} />
          ))}
        </motion.svg>

        {/* Wax seal on the cover's edge */}
        <motion.img
          ref={sealRef}
          src={IMG.sealInitials}
          alt=""
          draggable={false}
          className="absolute z-40 left-[36%] top-[49%] w-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full drop-shadow-[0_8px_12px_rgba(60,40,20,0.45)]"
          animate={opening ? { scale: 1.25, opacity: 0, rotate: -20 } : { scale: [1, 1.04, 1], opacity: 1, rotate: 0 }}
          transition={opening ? { duration: quick ? 0.2 : 0.5 } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
        {!opening && (
          <span className="absolute z-30 left-[36%] top-[49%] -translate-x-1/2 -translate-y-1/2 w-[26%] aspect-square rounded-full pointer-events-none">
            <span className="absolute inset-0 rounded-full border-2 border-[#e6c88a] animate-ping opacity-50" />
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={open}
        className="mt-7 inline-flex items-center gap-3 bg-gradient-to-r from-[#9a7956] to-[#6e5238] text-white px-9 py-3.5 rounded-full font-cormorant font-bold uppercase tracking-[0.32em] text-[13px] shadow-[0_12px_25px_-10px_rgba(94,71,51,0.7)] hover:from-theme-800 hover:to-theme-900 transition-colors"
      >
        <Heart className="w-4 h-4" />
        Open Invitation
      </button>
      <p className="mt-3 font-cormorant italic text-theme-800 text-base [text-shadow:0_0_10px_#f4ede3,0_0_4px_#f4ede3]">Tap the seal to open</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */

function CountdownTimer() {
  const targetDate = new Date(WEDDING.ceremonyDateTimeISO).getTime();
  const [timeLeft, setTimeLeft] = useState(targetDate - Date.now());

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft(targetDate - Date.now()), 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const t = Math.max(0, timeLeft);
  const stats = [
    { label: "Days", value: Math.floor(t / 86400000) },
    { label: "Hours", value: Math.floor((t % 86400000) / 3600000) },
    { label: "Minutes", value: Math.floor((t % 3600000) / 60000) },
    { label: "Seconds", value: Math.floor((t % 60000) / 1000) },
  ];

  return (
    <div className="flex flex-wrap gap-3 sm:gap-5 md:gap-8 justify-center w-full max-w-4xl mx-auto mt-10 md:mt-14 px-2">
      {stats.map((stat, i) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.12, type: "spring", stiffness: 80 }}
          className="relative w-[4.6rem] h-[6.4rem] sm:w-24 sm:h-32 md:w-32 md:h-44 bg-[#fbf8f3]/90 rounded-t-full border border-theme-200 shadow-[0_15px_35px_-12px_rgba(94,71,51,0.25)] flex flex-col items-center justify-center"
        >
          <div className="absolute inset-1.5 md:inset-2.5 border-[0.5px] border-[#c9a45c]/60 rounded-t-full pointer-events-none" />
          <span className="font-cinzel text-2xl sm:text-3xl md:text-5xl text-theme-800 leading-none mt-4">
            {stat.value.toString().padStart(2, "0")}
          </span>
          <span className="mt-3 md:mt-5 text-[7px] sm:text-[8px] md:text-[9px] uppercase tracking-[0.25em] text-theme-600 font-bold">
            {stat.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function Ornament() {
  return (
    <div className="flex items-center gap-4 justify-center w-full opacity-80">
      <div className="h-px w-16 md:w-28 bg-gradient-to-r from-transparent to-[#c9a45c]" />
      <div className="w-1.5 h-1.5 rotate-45 bg-[#c9a45c] shrink-0" />
      <div className="h-px w-16 md:w-28 bg-gradient-to-l from-transparent to-[#c9a45c]" />
    </div>
  );
}

const sectionTitle = "font-cinzel uppercase text-theme-900 tracking-[0.2em] text-3xl md:text-5xl leading-tight";
const sectionKicker = "text-[10px] md:text-[11px] uppercase tracking-[0.5em] text-theme-600 font-bold";

/* ------------------------------------------------------------------ */
/* Inside sections: shared pieces                                       */
/* ------------------------------------------------------------------ */

const btnClass =
  "inline-flex items-center justify-center gap-3 bg-gradient-to-r from-[#9a7956] to-[#6e5238] text-white px-9 py-3.5 rounded-full font-cormorant font-bold uppercase tracking-[0.28em] text-[13px] shadow-[0_12px_25px_-10px_rgba(94,71,51,0.7)] hover:brightness-110 transition";

function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, delay }} className={className}>
      {children}
    </motion.div>
  );
}

function SmallDivider() {
  return (
    <div className="flex items-center justify-center gap-3 my-4" aria-hidden="true">
      <span className="h-px w-14 bg-gradient-to-r from-transparent to-[#b39370]" />
      <Heart className="w-3.5 h-3.5 text-[#ad8b64] fill-[#ad8b64]" />
      <span className="h-px w-14 bg-gradient-to-l from-transparent to-[#b39370]" />
    </div>
  );
}

function SectionHead({ kicker, title }: { kicker: string; title: string }) {
  return (
    <>
      <p className="font-cormorant font-semibold uppercase tracking-[0.45em] text-[12px] md:text-sm text-[#94724f]">{kicker}</p>
      <h2 className="font-cormorant font-medium text-4xl md:text-5xl text-[#463527] mt-3">{title}</h2>
      <SmallDivider />
    </>
  );
}

function MonthCalendar() {
  const d = new Date(WEDDING.ceremonyDateTimeISO);
  const y = d.getFullYear();
  const m = d.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const target = Number(WEDDING.dayNumber);
  return (
    <div className="grid grid-cols-7 gap-y-2 mt-5 font-cormorant text-[#5e4733]">
      {["S", "M", "T", "W", "T", "F", "S"].map((w, i) => (
        <span key={i} className="font-cinzel text-[11px] text-[#94724f]">{w}</span>
      ))}
      {cells.map((n, i) => (
        <span key={i} className="relative flex items-center justify-center h-9 text-lg">
          {n === target ? (
            <>
              <Heart className="absolute w-9 h-9 text-[#9a7956] fill-[#9a7956]" />
              <span className="relative text-white font-semibold text-base">{n}</span>
            </>
          ) : (
            n
          )}
        </span>
      ))}
    </div>
  );
}

/** Google Calendar link for the ceremony (+ reception in the details) */
function calendarLink() {
  const start = new Date(WEDDING.ceremonyDateTimeISO);
  const end = new Date(start.getTime() + 7 * 3600 * 1000);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Wedding of ${COUPLE}`,
    dates: `${f(start)}/${f(end)}`,
    location: `${WEDDING.ceremony.venue}, ${WEDDING.ceremony.city}`,
    details: `Ceremony ${WEDDING.ceremony.time} at ${WEDDING.ceremony.venue}, ${WEDDING.ceremony.city}. Reception ${WEDDING.reception.time} at ${WEDDING.reception.venue}, ${WEDDING.reception.city}.`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function SectionNav() {
  const links = [
    { href: "#hero", label: "Home" },
    { href: "#date", label: "Date" },
    { href: "#events", label: "Programme" },
    { href: "#venue", label: "Venue" },
    { href: "#rsvp", label: "RSVP" },
  ];
  return (
    <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex gap-1 bg-[#fbf6ee]/90 backdrop-blur border border-[#d9c4a8] rounded-full px-2 py-1.5 shadow-[0_10px_30px_-10px_rgba(94,71,51,0.5)]">
      {links.map((l) => (
        <a key={l.href} href={l.href} className="px-3 py-1.5 rounded-full font-cormorant font-semibold text-[13px] text-[#5e4733] hover:bg-[#e9dccb] transition">
          {l.label}
        </a>
      ))}
    </nav>
  );
}

export default function WeddingInvitation() {
  const { guest } = useParams();
  const guestName = parseGuestSlug(guest);

  const [isOpened, setIsOpened] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isLowPerformanceMode, setIsLowPerformanceMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // RSVP (regrets only, but attending guests may confirm too)
  const emptyRsvp = { fullName: guestName, attendance: "Regretfully Decline", guests: "1", message: "" };
  const [rsvpData, setRsvpData] = useState(emptyRsvp);
  const [rsvpStatus, setRsvpStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  // Wishes are only sent to the Google Sheet – never displayed on the site
  const [wishData, setWishData] = useState({ name: guestName, message: "" });
  const [wishStatus, setWishStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  useEffect(() => {
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(motionMedia.matches);
      setIsLowPerformanceMode(motionMedia.matches || window.innerWidth < 768);
    };
    update();
    motionMedia.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      motionMedia.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Start music on the tap that opens the envelope (counts as a user gesture)
  // Birds are hidden until the seal is tapped, then burst out of it
  const [burstAt, setBurstAt] = useState<{ x: number; y: number } | null>(null);

  const startMusic = () => {
    audioRef.current
      ?.play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  };

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play().catch(() => undefined);
    setIsPlaying(!isPlaying);
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpData.fullName.trim()) return;
    setRsvpStatus("loading");
    try {
      await postToSheet({
        type: "RSVP",
        ...rsvpData,
        guests: rsvpData.attendance === "Attending" ? rsvpData.guests : "0",
        invitedAs: guestName,
      });
      setRsvpStatus("success");
      setRsvpData(emptyRsvp);
    } catch {
      setRsvpStatus("error");
    }
  };

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishData.name.trim() || !wishData.message.trim()) return;
    setWishStatus("loading");
    try {
      await postToSheet({ type: "Wishes", ...wishData, invitedAs: guestName });
      setWishStatus("success");
      setWishData({ name: guestName, message: "" });
    } catch {
      setWishStatus("error");
    }
  };

  const inputClass =
    "w-full bg-white/70 border border-[#d9c4a8] rounded-xl px-4 py-3 text-[#463527] placeholder:text-[#b39d84] focus:outline-none focus:border-[#94724f] focus:bg-white transition font-cormorant text-lg";
  const labelClass = "font-cinzel text-[10px] uppercase tracking-[0.3em] text-[#94724f] ml-1";

  return (
    <main
      className={`h-[100dvh] w-full relative font-montserrat text-stone-800 ${
        isOpened ? "overflow-y-auto overflow-x-hidden smooth-mobile-scroll scroll-smooth" : "overflow-hidden flex items-center justify-center"
      }`}
    >
      <PampasBackground />
      <BirdsAcrossScreen disabled={reducedMotion || !burstAt} />
      {burstAt && !reducedMotion && <SealBurst at={burstAt} />}
      <audio ref={audioRef} src="/Ed Sheeran - Perfect.mp3" loop preload="none" />

      {(
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={toggleAudio}
          aria-label={isPlaying ? "Pause music" : "Play music"}
          className="fixed top-5 right-5 z-50 bg-gradient-to-br from-[#9a7956] to-[#6e5238] text-white p-3.5 ring-2 ring-white/70 rounded-full shadow-lg hover:brightness-110 transition"
        >
          {isPlaying ? <Music className="w-4 h-4 animate-pulse" /> : <VolumeX className="w-4 h-4" />}
        </motion.button>
      )}

      <AnimatePresence mode="wait">
        {!isOpened ? (
          <motion.div
            key="envelope-stage"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.12, transition: { duration: 0.7, ease: "easeInOut" } }}
            className="relative z-10 flex flex-col items-center justify-center w-full px-4"
          >
            <img src={IMG.watercolor} alt="" aria-hidden="true" className="pointer-events-none fixed inset-0 w-full h-full object-cover" />
            <StringLights />
            <GatefoldOpener quick={reducedMotion} guestName={guestName} onStart={(c) => { setBurstAt(c); startMusic(); }} onOpened={() => setIsOpened(true)} />
          </motion.div>
        ) : (
          <motion.div key="website-stage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="relative z-20 w-full">
            {/* Opened invitation (same card that was inside the gatefold) */}
            <section id="hero" className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center px-4 py-16">
              <img src={IMG.watercolor} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full object-cover" />
              <StringLights fixed={false} />
              <FlyingBirds />
              <p className="relative font-cormorant font-semibold text-[13px] md:text-sm uppercase tracking-[0.55em] text-theme-800 mb-6">The wedding</p>
              <div className="relative mb-12">
                <PhotoFrame src={WEDDING.couplePhoto} />
              </div>
              <motion.div
                initial={{ scale: 0.96 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="relative aspect-[5/7]"
                style={{ width: "min(92vw, 420px, calc((100dvh - 150px) * 5 / 7))" }}
              >
                <InviteFace guestName={guestName} />
              </motion.div>
              <div className="relative mt-6 flex flex-col items-center gap-2">
                <span className="text-[9px] uppercase tracking-widest text-theme-700 font-bold">Scroll</span>
                <div className="w-px h-10 relative overflow-hidden bg-theme-200">
                  <motion.div animate={{ y: [-40, 60] }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }} className="w-full h-8 bg-theme-600" />
                </div>
              </div>
            </section>

            {/* Our story */}
            <section id="story" className="py-20 md:py-28 flex flex-col items-center px-4">
              <Reveal className="w-full max-w-md flex flex-col items-center text-center">
                <SectionHead kicker="How It Began" title="Our Story" />
                <p className="font-cormorant text-xl text-[#5e4733] mt-5">{WEDDING.story.intro}</p>
                <div className="mt-10">
                  <PhotoFrame src={WEDDING.story.photo} />
                </div>
              </Reveal>
              <div className="w-full max-w-md mt-14 space-y-10 px-2">
                {WEDDING.story.moments.map((m, i) => (
                  <Reveal key={m.title} delay={i * 0.1}>
                    <div className="grid grid-cols-[4.5rem_1fr] gap-4 text-left">
                      <p className="font-cinzel text-xl leading-8 text-[#94724f]">{m.year}</p>
                      <div>
                        <h3 className="font-cormorant font-bold text-2xl leading-8 text-[#463527]">{m.title}</h3>
                        <p className="font-cormorant text-lg leading-relaxed text-[#5e4733] mt-1">{m.text}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </section>

            {/* Save the Date: calendar */}
            <section id="date" className="py-20 md:py-28 flex flex-col items-center px-4">
              <Reveal className="w-full max-w-md flex flex-col items-center text-center">
                <SectionHead kicker="The Day Awaits" title="Save the Date" />
                <div className="relative mt-10 w-full bg-[#fbf6ee]/95 rounded-[2rem] border border-[#d9c4a8] shadow-[0_25px_50px_-20px_rgba(94,71,51,0.35)] px-6 pt-14 pb-8">
                  <img src={IMG.seal} alt="" className="absolute -top-9 left-1/2 -translate-x-1/2 w-[72px] rounded-full drop-shadow-[0_6px_10px_rgba(60,40,20,0.4)]" />
                  <p className="font-playball text-3xl text-[#86664a]">{COUPLE}</p>
                  <p className="font-cinzel uppercase tracking-[0.35em] text-[#5e4733] text-sm mt-4">
                    {WEDDING.monthName} {WEDDING.year}
                  </p>
                  <MonthCalendar />
                  <p className="font-cormorant italic text-[#7a5d40] text-lg mt-5">
                    {WEDDING.dayName}, {WEDDING.dayNumber} {WEDDING.monthName} {WEDDING.year}
                  </p>
                </div>
              </Reveal>
            </section>

            {/* Countdown */}
            <section id="countdown" className="py-20 md:py-28 flex flex-col items-center px-4 bg-[#fbf6ee]/60">
              <Reveal className="flex flex-col items-center text-center">
                <SectionHead kicker="Counting the moments" title="Countdown" />
              </Reveal>
              <CountdownTimer />
            </section>

            {/* The wedding day: events */}
            <section id="events" className="py-20 md:py-28 flex flex-col items-center px-4">
              <Reveal className="flex flex-col items-center text-center">
                <SectionHead kicker="Celebrate With Us" title="The Wedding Day" />
              </Reveal>
              <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 mt-12">
                {[
                  { ...WEDDING.ceremony, Icon: Church },
                  { ...WEDDING.reception, Icon: Wine },
                ].map(({ title, time, venue, city, Icon }, i) => (
                  <Reveal key={title} delay={i * 0.15}>
                    <div className="relative h-full bg-[#fbf6ee]/95 rounded-t-[10rem] rounded-b-[2rem] border border-[#d9c4a8] shadow-[0_25px_50px_-20px_rgba(94,71,51,0.35)] px-7 pt-14 pb-10 text-center">
                      <div className="absolute inset-2 rounded-t-[10rem] rounded-b-[1.6rem] border border-[#c9a45c]/50 pointer-events-none" />
                      <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-[#b39370] to-[#86664a] flex items-center justify-center shadow-md">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="font-playball text-3xl md:text-4xl text-[#86664a] mt-5">{title}</h3>
                      <SmallDivider />
                      <div className="space-y-3 font-cormorant text-lg text-[#5e4733]">
                        <p className="flex items-center justify-center gap-2">
                          <Calendar className="w-4 h-4 text-[#ad8b64]" /> {WEDDING.dayNumber}
                          <sup className="-ml-1.5">rd</sup> {WEDDING.monthName} {WEDDING.year}
                        </p>
                        <p className="flex items-center justify-center gap-2">
                          <Clock className="w-4 h-4 text-[#ad8b64]" /> {time}
                        </p>
                        <p className="flex items-center justify-center gap-2 font-cinzel text-sm tracking-[0.15em] uppercase">
                          <MapPin className="w-4 h-4 text-[#ad8b64]" /> {venue}, {city}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
              <Reveal className="mt-12 flex flex-col items-center gap-3">
                <a href={calendarLink()} target="_blank" rel="noreferrer" className={btnClass}>
                  <Calendar className="w-4 h-4" /> Save the Date
                </a>
                <p className="font-cormorant italic text-[#7a5d40]">Add the wedding to your calendar</p>
              </Reveal>
            </section>

            {/* Dress code */}
            <section id="dress-code" className="py-20 md:py-28 flex flex-col items-center px-4">
              <Reveal className="w-full max-w-md flex flex-col items-center text-center">
                <SectionHead kicker="What to Wear" title="Dress Code" />
                <div className="relative mt-12 w-full bg-[#fbf6ee]/95 rounded-t-[14rem] rounded-b-[2rem] border border-[#d9c4a8] shadow-[0_25px_50px_-20px_rgba(94,71,51,0.35)] px-7 pt-16 pb-14">
                  <div className="absolute inset-2 rounded-t-[14rem] rounded-b-[1.6rem] border border-[#c9a45c]/50 pointer-events-none" />
                  <div className="mx-auto w-16 h-16 rounded-full border border-[#c9a45c] flex items-center justify-center">
                    <Shirt className="w-7 h-7 text-[#5e4733]" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-cinzel uppercase tracking-[0.12em] text-xl text-[#5e4733] mt-6">{WEDDING.dressCode.title}</h3>
                  <SmallDivider />
                  <p className="font-cormorant text-xl leading-relaxed text-[#5e4733] mt-4 [text-wrap:balance]">{WEDDING.dressCode.note}</p>
                  <div className="flex justify-center gap-3 mt-8">
                    {WEDDING.dressCode.colors.map((c) => (
                      <span
                        key={c.hex}
                        role="img"
                        aria-label={c.name}
                        title={c.name}
                        className="w-11 min-w-0 aspect-square rounded-full ring-1 ring-[#c9a45c]/50 shadow-[0_6px_12px_-4px_rgba(60,40,20,0.45)]"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </Reveal>
            </section>

            {/* The venues */}
            <section id="venue" className="py-20 md:py-28 flex flex-col items-center px-4 bg-[#fbf6ee]/60">
              <Reveal className="flex flex-col items-center text-center">
                <SectionHead kicker="Find Your Way" title="The Venue" />
              </Reveal>
              <div className="w-full max-w-4xl grid md:grid-cols-2 gap-12 mt-12">
                {[WEDDING.ceremony, WEDDING.reception].map((v, i) => (
                  <Reveal key={v.title} delay={i * 0.15} className="flex flex-col items-center text-center">
                    <div className="relative w-full max-w-[420px] aspect-[4/3] rounded-[2rem] border-[8px] border-[#fbf6ee] shadow-[0_30px_60px_-20px_rgba(94,71,51,0.4)] overflow-hidden bg-[#fbf6ee]">
                      <img src={v.image} alt={`Drawing of ${v.venue}, ${v.city}`} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                    <p className="mt-7 font-cinzel uppercase tracking-[0.4em] text-[10px] text-[#94724f]">{v.title}</p>
                    <h3 className="font-playball text-3xl text-[#86664a] mt-2">{v.venue}</h3>
                    <p className="font-cormorant text-lg text-[#5e4733]">{v.city} · {v.time}</p>
                    <div className="w-full max-w-[420px] aspect-[4/3] mt-6 rounded-[2rem] border-[8px] border-[#fbf6ee] shadow-[0_30px_60px_-20px_rgba(94,71,51,0.4)] overflow-hidden bg-[#e9dccb]">
                      <iframe title={`${v.venue} map`} src={mapsEmbed(v.mapQuery)} className="w-full h-full sepia-[0.3]" style={{ border: 0 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                    </div>
                    <a href={mapsLink(v.mapQuery)} target="_blank" rel="noreferrer" className={`${btnClass} mt-5`}>
                      <MapPin className="w-4 h-4" /> View on Map
                    </a>
                  </Reveal>
                ))}
              </div>
            </section>

            {/* RSVP */}
            <section id="rsvp" className="py-20 md:py-28 flex flex-col items-center px-4">
              <Reveal className="w-full max-w-xl flex flex-col items-center text-center">
                <SectionHead kicker="Kindly Reply" title="Will You Join Us?" />
                <p className="font-cormorant text-lg text-[#5e4733] mt-5 max-w-md">
                  We joyfully await your presence. {WEDDING.rsvp.note} by <Ordinal text={WEDDING.rsvp.deadline} />.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 mt-3">
                  {WEDDING.rsvp.contacts.map((c) => (
                    <a key={c.phone} href={`tel:${c.phone}`} className="inline-flex items-center justify-center gap-2 font-cinzel text-xs tracking-[0.2em] text-[#7a5d40] hover:text-[#463527]">
                      <Phone className="w-3.5 h-3.5" /> {c.name} {c.phone}
                    </a>
                  ))}
                </div>

                <div className="w-full mt-10 bg-[#fbf6ee]/95 p-6 sm:p-10 rounded-[2rem] border border-[#d9c4a8] shadow-[0_25px_50px_-20px_rgba(94,71,51,0.35)]">
                  {rsvpStatus === "success" ? (
                    <div className="py-10 space-y-3">
                      <h3 className="font-playball text-4xl text-[#86664a]">Thank You!</h3>
                      <p className="font-cormorant text-lg text-[#5e4733]">Your response has been received.</p>
                    </div>
                  ) : (
                    <form className="space-y-7 text-left" onSubmit={handleRsvpSubmit}>
                      <div className="space-y-2">
                        <label className={labelClass}>Full Name</label>
                        <input type="text" required value={rsvpData.fullName} onChange={(e) => setRsvpData({ ...rsvpData, fullName: e.target.value })} placeholder="Your name" className={inputClass} />
                      </div>
                      <div className="space-y-3">
                        <label className={labelClass}>Will you be attending?</label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { v: "Attending", t: "Joyfully Accept" },
                            { v: "Regretfully Decline", t: "Regretfully Decline" },
                          ].map((o) => (
                            <button
                              type="button"
                              key={o.v}
                              onClick={() => setRsvpData({ ...rsvpData, attendance: o.v })}
                              className={`rounded-full border px-3 py-3 font-cormorant text-base transition ${
                                rsvpData.attendance === o.v ? "bg-gradient-to-r from-[#9a7956] to-[#6e5238] text-white border-transparent" : "border-[#c4a582] text-[#5e4733] bg-white/60"
                              }`}
                            >
                              {o.t}
                            </button>
                          ))}
                        </div>
                      </div>
                      {rsvpData.attendance === "Attending" && (
                        <div className="space-y-3">
                          <label className={labelClass}>Number of Guests</label>
                          <div className="flex items-center justify-center gap-6">
                            <button type="button" aria-label="Fewer guests" onClick={() => setRsvpData({ ...rsvpData, guests: String(Math.max(1, +rsvpData.guests - 1)) })} className="w-10 h-10 rounded-full border border-[#c4a582] text-[#5e4733] text-xl">−</button>
                            <span className="font-cinzel text-3xl text-[#463527] w-10 text-center">{rsvpData.guests}</span>
                            <button type="button" aria-label="More guests" onClick={() => setRsvpData({ ...rsvpData, guests: String(Math.min(10, +rsvpData.guests + 1)) })} className="w-10 h-10 rounded-full border border-[#c4a582] text-[#5e4733] text-xl">+</button>
                          </div>
                        </div>
                      )}
                      <div className="space-y-2">
                        <label className={labelClass}>Note (optional)</label>
                        <input type="text" value={rsvpData.message} onChange={(e) => setRsvpData({ ...rsvpData, message: e.target.value })} placeholder="A short note to the couple" className={inputClass} />
                      </div>
                      <div className="pt-2 flex flex-col items-center gap-3">
                        <button disabled={rsvpStatus === "loading"} className={`${btnClass} disabled:opacity-50`}>
                          <Heart className="w-4 h-4" /> {rsvpStatus === "loading" ? "Sending..." : "Send RSVP"}
                        </button>
                        {rsvpStatus === "error" && <p className="text-red-700 text-xs">Failed to submit. Please try again or call us.</p>}
                      </div>
                    </form>
                  )}
                </div>
              </Reveal>
            </section>

            {/* Wishes – sent privately to the Google Sheet */}
            <section id="wishes" className="py-20 md:py-28 flex flex-col items-center px-4 bg-[#fbf6ee]/60">
              <Reveal className="w-full max-w-xl flex flex-col items-center text-center">
                <SectionHead kicker="With Love" title="Best Wishes" />
                <p className="font-cormorant text-lg text-[#5e4733] mt-5 max-w-md">
                  Leave a message for {COUPLE}. Your wishes will be delivered privately to the couple.
                </p>
                <div className="w-full mt-10 bg-[#fbf6ee]/95 p-6 sm:p-10 rounded-tr-[4rem] rounded-bl-[4rem] rounded-tl-xl rounded-br-xl border border-[#d9c4a8] shadow-[0_25px_50px_-20px_rgba(94,71,51,0.35)]">
                  {wishStatus === "success" ? (
                    <div className="py-10 space-y-3">
                      <h3 className="font-playball text-4xl text-[#86664a]">Thank You!</h3>
                      <p className="font-cormorant text-lg text-[#5e4733]">Your wishes have been delivered to {COUPLE}.</p>
                    </div>
                  ) : (
                    <form className="space-y-7 text-left" onSubmit={handleWishSubmit}>
                      <div className="space-y-2">
                        <label className={labelClass}>Your Name</label>
                        <input type="text" required value={wishData.name} onChange={(e) => setWishData({ ...wishData, name: e.target.value })} placeholder="Your name" className={inputClass} />
                      </div>
                      <div className="space-y-2">
                        <label className={labelClass}>Your Message</label>
                        <textarea rows={4} required value={wishData.message} onChange={(e) => setWishData({ ...wishData, message: e.target.value })} placeholder="Wishing you a lifetime of happiness..." className={`${inputClass} resize-none`} />
                      </div>
                      <div className="pt-2 flex flex-col items-center gap-3">
                        <button disabled={wishStatus === "loading"} className={`${btnClass} disabled:opacity-50`}>
                          <Feather className="w-4 h-4" /> {wishStatus === "loading" ? "Sending..." : "Send Wishes"}
                        </button>
                        {wishStatus === "error" && <p className="text-red-700 text-xs">Failed to submit. Please try again.</p>}
                      </div>
                    </form>
                  )}
                </div>
              </Reveal>
            </section>

            {/* Gift */}
            <section id="gift" className="pb-20 md:pb-28 flex flex-col items-center px-4">
              <Reveal className="w-full max-w-xl flex flex-col items-center text-center">
                <SectionHead kicker="With Gratitude" title="A Little Something for Our New Chapter" />
                <p className="font-cormorant text-lg text-[#5e4733] mt-5 max-w-md">
                  Your presence is our greatest present. If you wish to gift us something more, a contribution towards our future together would be sincerely appreciated.
                </p>
                <div className="w-full max-w-md mt-10 bg-[#fbf6ee]/95 px-6 py-9 rounded-[2rem] border border-[#d9c4a8] shadow-[0_25px_50px_-20px_rgba(94,71,51,0.35)]">
                  <h3 className="font-playball text-3xl text-[#86664a]">Our Bank Details</h3>
                  <SmallDivider />
                  <div className="font-cormorant font-semibold text-xl leading-relaxed text-[#463527] mt-4 break-words">
                    <p>{WEDDING.gift.bank} | {WEDDING.gift.branch}</p>
                    <p>{WEDDING.gift.accountName}</p>
                    <p className="select-all tracking-wide">{WEDDING.gift.accountNumber}</p>
                  </div>
                </div>
                <p className="font-cormorant italic text-xl text-[#7a5d40] mt-8">Thank you for your love and blessings.</p>
              </Reveal>
            </section>

            {/* Footer */}
            <footer className="relative pt-20 pb-28 px-4 flex flex-col items-center text-center bg-[#fbf6ee]/85 border-t border-[#d9c4a8]">
              <img src={IMG.seal} alt="" className="w-20 rounded-full drop-shadow-[0_6px_10px_rgba(60,40,20,0.4)]" />
              <p className="font-cormorant italic text-xl text-[#5e4733] mt-6">Thank you for being part of our wedding day.</p>
              <p className="font-playball text-5xl text-[#86664a] mt-4">{COUPLE}</p>
              <SmallDivider />
              <p className="font-cinzel uppercase tracking-[0.3em] text-sm text-[#5e4733]">Save the date</p>
              <p className="font-cinzel tracking-[0.2em] text-xl text-[#5e4733] mt-2">23. 01. 2027</p>
              <p className="font-cinzel uppercase tracking-[0.4em] text-[10px] text-[#94724f] mt-8">For enquiries</p>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 mt-2">
                {WEDDING.rsvp.contacts.map((c) => (
                  <a key={c.phone} href={`tel:${c.phone}`} className="font-cormorant text-lg text-[#5e4733] hover:text-[#463527]">
                    {c.name} · {c.phone}
                  </a>
                ))}
              </div>
            </footer>

            <SectionNav />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
