import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { COUPLE, parseGuestSlug, WEDDING } from "../wedding";
import "./floating.css";
import { Countdown, Divider, Gallery, RsvpForm, Timeline, Venues } from "./sections";
import { COUPLE_DATE } from "./text";
import Voyage from "./Voyage";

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
      <div ref={main} className="fl" tabIndex={-1} inert={!entered}>
        <main>
          <Hero />
          <section aria-labelledby="fl-guest">
            <p className="fl-dear">Dear</p>
            <h2 id="fl-guest" className="fl-guest">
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
          <Countdown />
          <Timeline />
          <Venues />
          <Gallery />
          <RsvpForm guest={guest} />
        </main>
        <div role="contentinfo" className="fl-end">
          <img src="/lotus/divider.webp" alt="" loading="lazy" width={720} height={161} />
          <p className="fl-end-names">{COUPLE}</p>
          <p>Thank you for being part of our beautiful beginning.</p>
        </div>
      </div>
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
    </header>
  );
}

function Couple() {
  const { bride, groom, floating } = WEDDING;
  const people = [
    { ...bride, photo: floating.bridePhoto, flower: "/lotus/lotusleaf.webp", role: "The Bride" },
    { ...groom, photo: floating.groomPhoto, flower: "/lotus/lotusfull.webp", role: "The Groom" },
  ];
  return (
    <section aria-label="The bride and groom">
      <div className="fl-couple">
        {people.map((p) => (
          <div key={p.role}>
            {p.photo ? <img className="fl-portrait" src={p.photo} alt={p.name} loading="lazy" /> : <img className="fl-flower" src={p.flower} alt="" loading="lazy" width={500} height={390} />}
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
