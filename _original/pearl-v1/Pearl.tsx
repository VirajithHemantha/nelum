import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import "../floating/floating.css";
import { Countdown, Divider, Gallery, RsvpForm, Timeline, Venues } from "../floating/sections";
import { COUPLE_DATE } from "../floating/text";
import { COUPLE, parseGuestSlug, WEDDING } from "../wedding";
import "./pearl.css";
import PearlIntro from "./PearlIntro";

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
            <picture>
              <source media="(min-aspect-ratio: 1/1)" srcSet="/pearl/garden-wide.webp" />
              <img src="/pearl/garden.webp" alt="The bride and groom in their royal lotus garden" />
            </picture>
            <div>
              <h1>
                {WEDDING.bride.name} <i>&amp;</i> {WEDDING.groom.name}
              </h1>
              <p>{COUPLE_DATE}</p>
            </div>
          </header>

          <section aria-labelledby="pr-guest">
            <p className="fl-dear">Dear</p>
            <h2 id="pr-guest" className="fl-guest">
              {guest || "Family & Friends"}
            </h2>
            <Divider />
            <p>
              With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin
              our journey together.
            </p>
            <p>Your presence would truly mean the world to us.</p>
          </section>

          <Couple />
          <Story />
          <Countdown />
          <Timeline icons={["/pearl/pearl.webp"]} />
          <Venues />
          <Gallery photos={WEDDING.pearl.gallery} />
          <RsvpForm guest={guest} />
        </main>
        <div role="contentinfo" className="fl-end pr-end">
          <img src="/pearl/pedestal.webp" alt="" loading="lazy" width={1400} height={619} />
          <p className="fl-end-names">Thank you</p>
          <p>For your love, your blessings and for being part of our story.</p>
          <p>{COUPLE}</p>
        </div>
      </div>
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

function Couple() {
  const { bride, groom, floating } = WEDDING;
  const people = [
    { ...bride, photo: floating.bridePhoto || "/pearl/bride.webp", role: "The Bride" },
    { ...groom, photo: floating.groomPhoto || "/pearl/groom.webp", role: "The Groom" },
  ];
  return (
    <section aria-label="The bride and groom">
      <div className="fl-couple">
        {people.map((p) => (
          <div key={p.role}>
            <Orb src={p.photo} alt={p.name} />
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
      <img className="pr-lotus" src="/lotus/bloom.webp" alt="" loading="lazy" width={640} height={551} />
      <h2 id="pr-story">Our love story</h2>
      <p>{story.intro}</p>
      <ol className="pr-story">
        {story.moments.map((m, i) => (
          <li key={m.title}>
            <Orb src={`/pearl/story-${(i % 4) + 1}.webp`} />
            <div>
              <p className="fl-role">{m.year}</p>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
