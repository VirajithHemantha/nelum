import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import MirrorIntro from "./intro/MirrorIntro";
import Credit from "./Credit";
import Music from "./music/Music";
import Petals from "./petals/Petals";
import { calendarLink, COUPLE, directionsLink, parseGuestSlug, sendRsvp, WEDDING } from "./wedding";

const Wildlife = lazy(() => import("./birds/Wildlife"));

const DATE = `${WEDDING.dayName}, ${WEDDING.dayNumber} ${WEDDING.monthName} ${WEDDING.year}`;

export default function App() {
  const guest = parseGuestSlug(useParams().guest);
  const hero = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  // Links straight to a section (…/#rsvp) skip the mirror
  const direct = window.location.hash.length > 1;
  const [entered, setEntered] = useState(direct);
  const [introOn, setIntroOn] = useState(!direct);

  useEffect(() => {
    document.documentElement.classList.toggle("intro-lock", !entered);
    if (!entered) {
      window.history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
    }
    return () => document.documentElement.classList.remove("intro-lock");
  }, [entered]);

  useEffect(() => {
    if (direct) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [direct]);

  const arrive = useCallback(() => {
    setEntered(true);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }, []);
  const done = useCallback(() => setIntroOn(false), []);

  return (
    <>
      {introOn && <MirrorIntro heroRef={hero} onArrive={arrive} onDone={done} />}
      <main ref={main} tabIndex={-1} inert={!entered} className="site" data-entered={entered}>
        <Hero ref={hero} />
        <Invitation guest={guest} />
        <Couple />
        <Story />
        <Countdown />
        <Day />
        <Venues />
        <Gallery />
        <RsvpForm guest={guest} />
      </main>
      <Footer hidden={!entered} />
      <Credit tone="#0a2d22" hidden={!entered} />
      {!introOn && <Petals />}
      <Music src={WEDDING.songs.mirror} />
      {!introOn && (
        <Suspense fallback={null}>
          <Wildlife kind="dragonfly" />
        </Suspense>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

function Hero({ ref }: { ref: React.Ref<HTMLElement> }) {
  return (
    <header ref={ref} className="hero">
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcSet="/lotus/garden-wide.webp" />
        <img src="/lotus/garden.webp" alt="The bride and groom in a lotus garden at sunset" />
      </picture>
      <div className="hero-text">
        <p>Together with our families</p>
        <h1>
          {WEDDING.bride.name} <i>&amp;</i> {WEDDING.groom.name}
        </h1>
        <p className="hero-date">
          <span>{WEDDING.dayName}</span>
          <b>{WEDDING.dayNumber}</b>
          <span>
            {WEDDING.monthName} {WEDDING.year}
          </span>
        </p>
      </div>
      <button
        type="button"
        className="scroll-down"
        onClick={() => {
          const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
          document.querySelector(".invitation")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
        }}
      >
        Scroll down
        <img src="/lotus/c-petal.webp" alt="" width={385} height={547} />
      </button>
    </header>
  );
}

function Invitation({ guest }: { guest: string }) {
  return (
    <section className="invitation" aria-label="Your invitation">
      <div className="oval">
        <p className="dear">Dear</p>
        <h2 className="guest">{guest || "Family & Friends"}</h2>
        <p>
          With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our
          journey together.
        </p>
      </div>
      <p className="presence">Your presence would truly mean the world to us.</p>
    </section>
  );
}

function Couple() {
  return (
    <section className="couple" aria-labelledby="couple-title">
      <h2 id="couple-title">The bride and groom</h2>
      <div className="couple-stage">
        <div className="couple-lotus">
          <img className="halo" src="/lotus/c-top.webp" alt="" loading="lazy" width={671} height={666} />
          <img className="pads" src="/lotus/leaves.webp" alt="" loading="lazy" width={640} height={633} />
          <img className="pads right" src="/lotus/leaves.webp" alt="" loading="lazy" width={640} height={633} />
          <img className="pair" src={WEDDING.couplePhoto} alt="The bride and groom" loading="lazy" />
          <img className="seat" src="/lotus/c-pink.webp" alt="" loading="lazy" width={547} height={408} />
        </div>
        {[WEDDING.bride, WEDDING.groom].map((p) => (
          <div key={p.name} className="person">
            <h3>{p.name}</h3>
            <p className="relation">{p.relation}</p>
            <p>
              {p.parents.map((x) => (
                <span key={x}>{x.replace(/(Mrs?\.) /g, "$1\u00a0")}</span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// One lotus plant winds through the story, opening a little further with every chapter
const BLOOMS = [
  { src: "/lotus/buds.webp", w: 153, h: 389 },
  { src: "/lotus/budleaf.webp", w: 401, h: 458 },
  { src: "/lotus/lotusleaf.webp", w: 438, h: 341 },
  { src: "/lotus/c-gilt.webp", w: 640, h: 509 },
];

function Story() {
  const { moments, intro } = WEDDING.story;
  return (
    <section className="story" aria-labelledby="story-title">
      <h2 id="story-title">Our love story</h2>
      <p className="lead">{intro}</p>
      <ol>
        {moments.map((m, i) => {
          const b = BLOOMS[Math.min(i, BLOOMS.length - 1)];
          const last = i === moments.length - 1;
          return (
            <li key={m.title}>
              <div className="plant">
                <img src={b.src} width={b.w} height={b.h} alt="" loading="lazy" />
                {!last && (
                  <svg viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M20 0C32 30 8 65 20 100" />
                  </svg>
                )}
              </div>
              <div className="chapter">
                <p className="year">{m.year}</p>
                <h3>{m.title}</h3>
              </div>
              {!last && (
                <div className="vine" aria-hidden="true">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M18 0C18 62 82 38 82 100" />
                  </svg>
                  <img src="/lotus/leafone.webp" alt="" loading="lazy" />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Countdown() {
  const target = useMemo(() => new Date(WEDDING.ceremonyDateTimeISO).getTime(), []);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const s = Math.max(0, Math.floor((target - now) / 1000));
  const parts: [string, number][] = [
    ["Days", Math.floor(s / 86400)],
    ["Hours", Math.floor(s / 3600) % 24],
    ["Minutes", Math.floor(s / 60) % 60],
    ["Seconds", s % 60],
  ];
  const over = now - target > 12 * 3600 * 1000;

  return (
    <section className="countdown" aria-labelledby="count-title">
      <h2 id="count-title">{s > 0 ? "Until we say “I do”" : over ? "Happily ever after" : "Today is the day"}</h2>
      {s > 0 ? (
        <div className="fan">
          {[-26, 0, 26].map((a) => (
            <i key={a} style={{ "--a": `${a}deg` } as CSSProperties} />
          ))}
          <dl role="timer">
            {parts.map(([label, n], i) => (
              <div key={label} style={{ "--a": `${[-39, -13, 13, 39][i]}deg` } as CSSProperties}>
                <dt>{label}</dt>
                <dd>{String(n).padStart(2, "0")}</dd>
              </div>
            ))}
          </dl>
          <img src="/lotus/c-pink.webp" alt="" loading="lazy" width={547} height={408} />
        </div>
      ) : (
        <p className="lead">{over ? "Thank you for celebrating with us." : "We cannot wait to see you."}</p>
      )}
      <p className="count-date">{DATE}</p>
      {s > 0 && (
        <a className="text-link" href={calendarLink(false)} target="_blank" rel="noreferrer">
          Add to calendar
        </a>
      )}
    </section>
  );
}

function Day() {
  const { dressCode } = WEDDING;
  return (
    <section className="day" aria-labelledby="day-title">
      <h2 id="day-title">The wedding day</h2>
      <p className="lead">{DATE}</p>
      <ol>
        {[WEDDING.ceremony, WEDDING.reception].map((e) => (
          <li key={e.title}>
            <p className="time">{e.time}</p>
            <h3>{e.title}</h3>
            {e === WEDDING.reception && (
              <p>
                {e.venue}, {e.city}
              </p>
            )}
          </li>
        ))}
      </ol>
      <div className="dress">
        <h3>{dressCode.title}</h3>
        <p>{dressCode.note}</p>
        <ul aria-label="Suggested colours">
          {dressCode.colors.map((c) => (
            <li key={c.name} title={c.name} style={{ "--c": c.hex } as CSSProperties}>
              <span className="sr-only">{c.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// A lotus-petal arch, 400 wide and 440 tall
const ARCH = "M16 432V205C16 128 84 112 136 74C172 48 190 28 200 8C210 28 228 48 264 74C316 112 384 128 384 205V432Z";

function Venues() {
  return (
    <section className="venues" aria-labelledby="venue-title">
      <h2 id="venue-title">Where to find us</h2>
      <div className="venue-list">
        {[WEDDING.reception].map((v) => (
          <article key={v.venue}>
            <div className="arch">
              <svg viewBox="0 0 400 440" role="img" aria-label={`Drawing of ${v.venue}`}>
                <defs>
                  <clipPath id="arch">
                    <path d={ARCH} />
                  </clipPath>
                  <linearGradient id="sky" x2="0" y2="1">
                    <stop offset="0" stopColor="#f4b9c4" />
                    <stop offset="0.45" stopColor="#fbdcc8" />
                    <stop offset="1" stopColor="#fff6e4" />
                  </linearGradient>
                </defs>
                <g clipPath="url(#arch)">
                  <rect width="400" height="440" fill="url(#sky)" />
                  <image href={v.image} x="0" y="190" width="400" height="226" />
                </g>
                <path className="arch-line" d={ARCH} />
                <path className="arch-line thin" d={ARCH} transform="translate(200 230) scale(1.045) translate(-200 -230)" />
              </svg>
              <img className="arch-lotus" src="/lotus/c-lily.webp" alt="" loading="lazy" />
            </div>
            <h3>{v.venue}</h3>
            <p>
              {v.city} · {v.title}, {v.time}
            </p>
            <a className="button" href={directionsLink(v.mapQuery)} target="_blank" rel="noreferrer" aria-label={`Get directions to ${v.venue}`}>
              Get directions
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

function Gallery() {
  const photos = WEDDING.galleries.mirror;
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const swipe = useRef<number | null>(null);
  const go = (by: number) => setOpen((i) => (i + by + photos.length) % photos.length);

  return (
    <section className="gallery" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Moments in bloom</h2>
      <div className="mosaic">
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            aria-label={`View photo: ${p.alt}`}
            onClick={() => {
              setOpen(i);
              dialog.current?.showModal();
            }}
          >
            <img src={p.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="viewer"
        aria-label="Photo viewer"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          const dx = e.clientX - (swipe.current ?? e.clientX);
          if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
          swipe.current = null;
        }}
      >
        <img src={photos[open].src} alt={photos[open].alt} draggable={false} />
        <div className="viewer-bar">
          <button type="button" onClick={() => go(-1)}>
            Previous
          </button>
          <span>
            {open + 1} of {photos.length}
          </span>
          <button type="button" onClick={() => go(1)}>
            Next
          </button>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
    </section>
  );
}

function RsvpForm({ guest }: { guest: string }) {
  const [name, setName] = useState(guest);
  const [attendance, setAttendance] = useState<"" | "Attending" | "Regretfully Decline">("");
  const [guests, setGuests] = useState("1");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [asked, setAsked] = useState(false);
  const thanks = useRef<HTMLHeadingElement>(null);
  const coming = attendance === "Attending";
  const { rsvp } = WEDDING;

  useEffect(() => {
    if (status === "sent") thanks.current?.focus();
  }, [status]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    setAsked(true);
    if (!name.trim() || !attendance) {
      e.currentTarget.querySelector<HTMLInputElement>(!name.trim() ? "#rsvp-name" : "[name=attendance]")?.focus();
      return;
    }
    setStatus("sending");
    try {
      await sendRsvp({ fullName: name.trim(), attendance, guests: coming ? guests : "0", message: message.trim(), invitedAs: guest });
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <section className="rsvp" id="rsvp" aria-labelledby="rsvp-title">
      <img className="spray" src="/lotus/c-stem.webp" alt="" loading="lazy" width={560} height={651} />
      <img className="spray right" src="/lotus/c-bloom.webp" alt="" loading="lazy" width={637} height={687} />
      {status === "sent" ? (
        <div className="rsvp-done">
          <h2 id="rsvp-title" ref={thanks} tabIndex={-1}>
            Thank you, {name.trim()}
          </h2>
          <p className="lead">{coming ? "Your reply is with us. We cannot wait to celebrate with you." : "Your reply is with us. You will be missed, and in our hearts on the day."}</p>
        </div>
      ) : (
        <>
          <h2 id="rsvp-title">RSVP</h2>
          <p className="lead">
            {rsvp.note}
            <br />
            by {rsvp.deadline}
          </p>
          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="rsvp-name">Your name</label>
              <input
                id="rsvp-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={120}
                aria-invalid={asked && !name.trim()}
                aria-describedby="name-error"
              />
              <p id="name-error" className="error">{asked && !name.trim() && "Please enter your name."}</p>
            </div>

            <fieldset className="field answers" aria-describedby="answer-error">
              <legend>Will you join us?</legend>
              {(
                [
                  ["Attending", "Joyfully accept", "/lotus/c-gilt.webp"],
                  ["Regretfully Decline", "Regretfully decline", "/lotus/buds.webp"],
                ] as const
              ).map(([value, label, flower]) => (
                <label key={value} className="choice">
                  <input type="radio" name="attendance" value={value} checked={attendance === value} onChange={() => setAttendance(value)} />
                  <img src={flower} alt="" />
                  <span>{label}</span>
                </label>
              ))}
              <p id="answer-error" className="error">{asked && !attendance && "Please choose one."}</p>
            </fieldset>

            {coming && (
              <div className="field">
                <label htmlFor="rsvp-guests">Number of guests, including you</label>
                <select id="rsvp-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                  {Array.from({ length: 8 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label htmlFor="rsvp-message">A message for the couple (optional)</label>
              <textarea id="rsvp-message" rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>

            <button className="button" type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send reply"}
            </button>
            <p className="error" role="alert">
              {status === "failed" && "Your reply could not be sent. Please try again, or call one of the numbers below."}
            </p>
          </form>
        </>
      )}
      <p className="contacts">
        {rsvp.contacts.map((c) => (
          <a key={c.name} href={/^\d+$/.test(c.phone) ? `tel:${c.phone}` : undefined}>
            {c.name} {c.phone.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3")}
          </a>
        ))}
      </p>
    </section>
  );
}

function Footer({ hidden }: { hidden: boolean }) {
  return (
    <footer inert={hidden}>
      <h2>Thank you</h2>
      <p>For your love, your blessings and for being part of our story.</p>
      <img src="/lotus/c-divider.webp" alt="" loading="lazy" width={900} height={193} />
      <p className="signed">{COUPLE}</p>
    </footer>
  );
}
