import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import "../floating/floating.css";
import { Countdown, Gallery, RsvpForm, Timeline, Venues } from "../floating/sections";
import { COUPLE_DATE } from "../floating/text";
import Credit from "../Credit";
import { COUPLE, parseGuestSlug, WEDDING } from "../wedding";
import "./silk.css";
import SilkIntro from "./SilkIntro";

const Wildlife = lazy(() => import("../birds/Wildlife"));

/** The Royal Lotus Embroidery: design 4, at /3 */
export default function Silk() {
  const guest = parseGuestSlug(useParams().guest);
  const main = useRef<HTMLDivElement>(null);
  const [direct] = useState(() => window.location.hash.slice(1)); // …/3#rsvp goes straight to the section
  const [entered, setEntered] = useState(!!direct);
  const [introOn, setIntroOn] = useState(!direct);

  useEffect(() => {
    document.title = `The Royal Lotus Embroidery: the wedding of ${COUPLE}`;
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
      {introOn && <SilkIntro onArrive={arrive} onDone={done} />}
      <div ref={main} className="fl em" tabIndex={-1} inert={!entered}>
        <main>
          <Hero />
          <section className="em-invite" aria-labelledby="em-guest">
            <div className="em-wreath">
              <p className="fl-dear">Dear</p>
              <h2 id="em-guest" className="fl-guest">
                {guest || "Family & Friends"}
              </h2>
            </div>
            <p>
              With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin
              our journey together.
            </p>
            <p className="em-wish">Your presence would truly mean the world to us.</p>
          </section>
          <Couple />
          <Story />
          <div className="em-count">
            <Countdown />
          </div>
          <div className="em-day">
            <Timeline icons={["/silk/m-bud.webp"]} />
          </div>
          <div className="em-venue">
            <Venues places={[{ ...WEDDING.reception, image: "/silk/venue.webp" }]} />
          </div>
          <div className="em-photos">
            <Gallery photos={WEDDING.galleries.silk} />
          </div>
          <div className="em-reply">
            <img src="/silk/m-lotus.webp" alt="" loading="lazy" />
            <RsvpForm guest={guest} />
          </div>
        </main>
        <div role="contentinfo" className="em-end">
          <img className="em-curtain" src="/silk/curtain-l.webp" alt="" loading="lazy" />
          <img className="em-curtain right" src="/silk/curtain-r.webp" alt="" loading="lazy" />
          <div>
            <p className="em-initials" aria-hidden="true">
              {WEDDING.bride.name[0]}
              <i>&amp;</i>
              {WEDDING.groom.name[0]}
            </p>
            <h2>Thank you</h2>
            <p>For your love, your blessings and for being part of our story.</p>
            <p className="em-signed">{COUPLE}</p>
          </div>
        </div>
        <Credit tone="var(--deep)" />
      </div>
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
    <header className="em-hero">
      <img className="em-island" src="/silk/island.webp" alt="The bride and groom before their pavilion in a lotus garden" width={1100} height={1100} />
      <img className="em-curtain" src="/silk/curtain-l.webp" alt="" />
      <img className="em-curtain right" src="/silk/curtain-r.webp" alt="" />
      <div className="em-title">
        <p>Together with our families</p>
        <h1>
          {WEDDING.bride.name} <i>&amp;</i> {WEDDING.groom.name}
        </h1>
        <p className="em-date">{COUPLE_DATE}</p>
      </div>
      <button
        type="button"
        className="em-scroll"
        onClick={() => {
          const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
          document.querySelector(".em-invite")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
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
            <div className="em-ring">
              <img className="em-photo" src={p.photo} alt={p.name} loading="lazy" />
              <img className="em-crown" src="/silk/m-crown.webp" alt="" loading="lazy" />
              <img className="em-base" src="/silk/m-lotus.webp" alt="" loading="lazy" />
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

// One golden running stitch joins the chapters; each ends in a larger piece of embroidery
const MOTIFS = ["m-bud", "m-petal", "m-lotus", "finished"];

function Story() {
  const { story } = WEDDING;
  return (
    <section className="em-story" aria-labelledby="em-story">
      <h2 id="em-story">Our love story</h2>
      <p>{story.intro}</p>
      <ol>
        {story.moments.map((m, i) => (
          <li key={m.title}>
            <img src={`/silk/${MOTIFS[Math.min(i, MOTIFS.length - 1)]}.webp`} alt="" loading="lazy" />
            <p className="em-year">{m.year}</p>
            <h3>{m.title}</h3>
            <p>{m.text}</p>
            {i < story.moments.length - 1 && (
              <svg viewBox="0 0 200 90" aria-hidden="true">
                <path d={i % 2 ? "M100 2C100 34 178 20 160 48C146 70 100 54 100 88" : "M100 2C100 34 22 20 40 48C54 70 100 54 100 88"} />
              </svg>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
