import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Credit from "../Credit";
import Music from "../music/Music";
import Petals from "../petals/Petals";
import { COUPLE, parseGuestSlug, WEDDING } from "../wedding";
import "./floating.css";
import "./river.css";
import { Countdown, Divider, Gallery, RsvpForm, Timeline, Venues } from "./sections";
import { COUPLE_DATE } from "./text";
import Voyage from "./Voyage";

const Wildlife = lazy(() => import("../birds/Wildlife"));

/** The Floating Lotus: design 2, at /1 */
export default function Floating() {
  const guest = parseGuestSlug(useParams().guest);
  const main = useRef<HTMLDivElement>(null);
  const [direct] = useState(() => window.location.hash.slice(1)); // …/1#rsvp goes straight to the section
  const [entered, setEntered] = useState(!!direct);
  const [introOn, setIntroOn] = useState(!direct);

  useEffect(() => {
    document.title = `The Floating Lotus: the wedding of ${COUPLE}`;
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
      {introOn && <Voyage onArrive={arrive} onDone={done} />}
      <div ref={main} className="fl rv" tabIndex={-1} inert={!entered}>
        <main>
          <Hero />
          <section className="rv-letter" aria-labelledby="fl-guest">
            <div className="rv-paper">
              <p className="fl-dear">Dear</p>
              <h2 id="fl-guest" className="fl-guest">
                {guest || "Family & Friends"}
              </h2>
              <p>
                With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin
                our journey together.
              </p>
              <p className="rv-wish">Your presence would truly mean the world to us.</p>
              <img className="rv-bloom" src="/lotus/c-bloom.webp" alt="" loading="lazy" width={637} height={687} />
              <img className="rv-lily" src="/lotus/c-lily.webp" alt="" loading="lazy" width={598} height={658} />
            </div>
          </section>
          <Couple />
          <div className="rv-count">
            <Countdown />
          </div>
          <div className="rv-day">
            <Timeline />
          </div>
          <div className="rv-venue">
            <Venues places={[WEDDING.reception]} />
          </div>
          <div className="rv-photos">
            <Gallery photos={WEDDING.galleries.floating} />
          </div>
          <div className="rv-reply">
            <img src="/lotus/c-gilt.webp" alt="" loading="lazy" width={640} height={509} />
            <RsvpForm guest={guest} />
          </div>
        </main>
        <div role="contentinfo" className="rv-end">
          <p className="fl-end-names">{COUPLE}</p>
          <p>Thank you for being part of our beautiful beginning.</p>
          <div className="rv-boat">
            <img src="/floating/boat.webp" alt="" loading="lazy" width={1200} height={800} />
            {/* The sannasa from the opening, tied again and resting on the deck */}
            <div className="rv-sannasa">
              <img src="/floating/scroll-closed.webp" alt="" loading="lazy" width={1200} height={400} />
              {["loop-l", "loop-r", "knot"].map((n) => (
                <img key={n} className="rv-bow" src={`/floating/ribbon-${n}.webp`} alt="" loading="lazy" width={560} height={840} />
              ))}
              <img className="rv-seal" src="/floating/seal.webp" alt="" loading="lazy" width={234} height={234} />
            </div>
          </div>
        </div>
        <Credit />
      </div>
      {!introOn && <Petals />}
      <Music src={WEDDING.songs.floating} />
      {!introOn && (
        <Suspense fallback={null}>
          <Wildlife kind="kingfisher" />
        </Suspense>
      )}
    </>
  );
}

function Hero() {
  return (
    <header className="fl-hero">
      <p>Wedding Invitation</p>
      <h1>
        <span>{WEDDING.bride.name}</span>
        <i>&amp;</i>
        <span>{WEDDING.groom.name}</span>
      </h1>
      <p className="fl-date">{COUPLE_DATE}</p>
      <Divider />
      <p className="fl-quote">{WEDDING.floating.quote}</p>
      <button
        type="button"
        className="rv-scroll"
        onClick={() => {
          const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
          document.querySelector(".rv-letter")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
        }}
      >
        Scroll down
        <img src="/lotus/c-petal.webp" alt="" width={385} height={547} />
      </button>
    </header>
  );
}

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
            <div className="rv-oval">
              <img src={p.photo} alt={p.name} loading="lazy" />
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
