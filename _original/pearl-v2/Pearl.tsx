import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import "../floating/floating.css";
import { Countdown, Gallery, RsvpForm, Timeline, Venues } from "../floating/sections";
import { COUPLE_DATE } from "../floating/text";
import Credit from "../Credit";
import { COUPLE, parseGuestSlug, WEDDING } from "../wedding";
import "./pearl.css";
import PearlIntro from "./PearlIntro";

const Wildlife = lazy(() => import("../birds/Wildlife"));

/** The Royal Lotus Pearl: design 3, at /2 */
export default function Pearl() {
  const guest = parseGuestSlug(useParams().guest);
  const hero = useRef<HTMLElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const [direct] = useState(() => window.location.hash.slice(1)); // …/2#rsvp goes straight to the section
  const [entered, setEntered] = useState(!!direct);
  const [introOn, setIntroOn] = useState(!direct);

  useEffect(() => {
    document.title = `The Royal Lotus Pearl: the wedding of ${COUPLE}`;
    if (direct) document.getElementById(direct)?.scrollIntoView();
  }, [direct]);

  useEffect(() => {
    document.documentElement.classList.toggle("intro-lock", !entered);
    if (!entered) {
      window.history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
    }
    return () => document.documentElement.classList.remove("intro-lock");
  }, [entered]);

  const arrive = useCallback(() => {
    setEntered(true);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }, []);
  const done = useCallback(() => setIntroOn(false), []);

  return (
    <>
      {introOn && <PearlIntro heroRef={hero} onArrive={arrive} onDone={done} />}
      <div ref={main} className="fl pr" tabIndex={-1} inert={!entered} data-entered={entered}>
        <main>
          <header ref={hero} className="pr-hero">
            <div className="pr-names">
              <p>Together with our families</p>
              <h1>
                <span>{WEDDING.bride.name}</span>
                <i>&amp;</i>
                <span>{WEDDING.groom.name}</span>
              </h1>
              <p>{COUPLE_DATE}</p>
            </div>
            <img className="pr-bloom" src="/lotus/w-lotus.webp" alt="" width={679} height={1009} />
            <button
              type="button"
              className="pr-scroll"
              onClick={() => {
                const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
                document.querySelector(".pr-invite")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
              }}
            >
              Scroll down
              <img src="/lotus/c-petal.webp" alt="" width={385} height={547} />
            </button>
          </header>

          <section className="pr-invite" aria-labelledby="pr-guest">
            <p className="fl-dear">Dear</p>
            <h2 id="pr-guest" className="fl-guest">
              {guest || "Family & Friends"}
            </h2>
            <p>
              With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin
              our journey together.
            </p>
            <p className="pr-wish">Your presence would truly mean the world to us.</p>
          </section>

          <Couple />
          <Story />
          <div className="pr-count">
            <Countdown />
          </div>
          <div className="pr-day">
            <Timeline icons={["/pearl/pearl.webp"]} />
          </div>
          <div className="pr-venue">
            <Venues places={[WEDDING.reception]} />
          </div>
          <div className="pr-photos">
            <Gallery photos={WEDDING.galleries.pearl} />
          </div>
          <div className="pr-reply">
            <img src="/lotus/c-lily.webp" alt="" loading="lazy" width={598} height={658} />
            <RsvpForm guest={guest} />
          </div>
        </main>
        <div role="contentinfo" className="fl-end pr-end">
          <p className="fl-end-names">Thank you</p>
          <p>For your love, your blessings and for being part of our story.</p>
          <p className="pr-signed">{COUPLE}</p>
          <img className="pr-bloom" src="/lotus/w-lotus.webp" alt="" loading="lazy" width={679} height={1009} />
        </div>
        <Credit />
      </div>
      {!introOn && (
        <Suspense fallback={null}>
          <Wildlife kind="kingfisher" />
        </Suspense>
      )}
    </>
  );
}

/** A picture held inside the crystal sphere. */
const Orb = ({ src, alt = "" }: { src: string; alt?: string }) => (
  <span className="pr-orb">
    <img src={src} alt={alt} loading="lazy" width={360} height={360} />
    <img src="/pearl/glass.webp" alt="" loading="lazy" width={360} height={360} />
  </span>
);

/** A string of pearls from one chapter to the next. */
const Strand = ({ flip }: { flip: boolean }) => (
  <svg className="pr-strand" viewBox="0 0 320 90" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    {["#b98f4a", "#f3e3dc", "#ffffff"].map((c, i) => (
      <path key={c} d="M62 4C62 74 258 10 258 86" stroke={c} strokeWidth={[9.5, 8.2, 3][i]} transform={i === 2 ? "translate(-1.4 -1.6)" : undefined} />
    ))}
  </svg>
);

function Couple() {
  const { bride, groom } = WEDDING;
  const people = [
    { ...bride, photo: WEDDING.bridePhoto, role: "The Bride" },
    { ...groom, photo: WEDDING.groomPhoto, role: "The Groom" },
  ];
  return (
    <section aria-label="The bride and groom">
      <div className="fl-couple">
        {people.map((p) => (
          <div key={p.role}>
            <div className="pr-seat">
              <Orb src={p.photo} alt={p.name} />
              <img src="/lotus/c-pink.webp" alt="" loading="lazy" width={547} height={408} />
            </div>
            <p className="fl-role">{p.role}</p>
            <h2>{p.name}</h2>
            <p>
              {p.relation}
              {p.parents.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Story() {
  const { story } = WEDDING;
  return (
    <section aria-labelledby="pr-story">
      <h2 id="pr-story">Our love story</h2>
      <p>{story.intro}</p>
      <ol className="pr-story">
        {story.moments.map((m, i) => (
          <li key={m.title}>
            <Orb src={i === story.moments.length - 1 ? WEDDING.storyPhoto : `/pearl/story-${(i % 4) + 1}.webp`} />
            <div>
              <p className="fl-role">{m.year}</p>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </div>
            {i < story.moments.length - 1 && <Strand flip={i % 2 === 1} />}
          </li>
        ))}
      </ol>
    </section>
  );
}
