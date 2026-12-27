import { useEffect, useRef, useState, type FormEvent } from "react";
import { directionsLink, GOOGLE_SCRIPT_URL, sendRsvp, WEDDING } from "../wedding";
import { COUPLE_DATE } from "./text";

/** Page sections shared by the Floating Lotus (/1) and the Royal Lotus Pearl (/2). Styled in floating.css. */

export const Divider = () => <img className="fl-divider" src="/lotus/divider.webp" alt="" loading="lazy" width={720} height={161} />;

export function Countdown() {
  const target = new Date(WEDDING.ceremonyDateTimeISO).getTime();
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
  return (
    <section aria-labelledby="fl-count">
      <h2 id="fl-count">{s > 0 ? "Our forever begins in" : "Our forever has begun"}</h2>
      {s > 0 && (
        <dl className="fl-count" role="timer">
          {parts.map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{String(n).padStart(2, "0")}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

const ICONS = ["buds", "budleaf", "lotusleaf", "royal", "bloom"].map((n) => `/lotus/${n}.webp`);

export function Timeline({ icons = ICONS }: { icons?: string[] }) {
  return (
    <section aria-labelledby="fl-day">
      <h2 id="fl-day">The wedding day</h2>
      <ol className="fl-stem">
        {WEDDING.floating.timeline.map((e, i) => (
          <li key={e.title}>
            <img src={icons[i % icons.length]} alt="" loading="lazy" />
            <div>
              <h3>{e.title}</h3>
              {e.time ? <p className="fl-time">{e.time}</p> : <p className="fl-tbc">Time to be confirmed</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Venues() {
  return (
    <section aria-labelledby="fl-venue">
      <h2 id="fl-venue">The venue</h2>
      <div className="fl-venues">
        {[WEDDING.ceremony, WEDDING.reception].map((v) => (
          <article key={v.venue}>
            <img src={v.image} alt={`Drawing of ${v.venue}`} loading="lazy" width={1000} height={600} />
            <h3>{v.venue}</h3>
            <p>{v.city}</p>
            <p>
              {v.title}
              <br />
              {COUPLE_DATE}, {v.time}
            </p>
            <a className="fl-button" href={directionsLink(v.mapQuery)} target="_blank" rel="noreferrer" aria-label={`Get directions to ${v.venue}`}>
              Get Directions
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Gallery({ photos = WEDDING.gallery }: { photos?: readonly { src: string; alt: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);
  const go = (by: number) => setOpen((i) => (i + by + photos.length) % photos.length);
  return (
    <section aria-labelledby="fl-photos">
      <h2 id="fl-photos">Our gallery</h2>
      <div className="fl-gallery">
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            aria-label={`Enlarge photo: ${p.alt}`}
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
        className="fl-viewer"
        aria-label="Photo viewer"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        <img src={photos[open].src} alt={photos[open].alt} />
        <div>
          <button type="button" onClick={() => go(-1)}>
            Previous
          </button>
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

export function RsvpForm({ guest }: { guest: string }) {
  const { rsvp } = WEDDING;
  const [name, setName] = useState(guest);
  const [attendance, setAttendance] = useState<"" | "Attending" | "Regretfully Decline">("");
  const [guests, setGuests] = useState("1");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [asked, setAsked] = useState(false);
  const thanks = useRef<HTMLHeadingElement>(null);
  const coming = attendance === "Attending";

  useEffect(() => {
    if (status === "sent") thanks.current?.focus();
  }, [status]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    setAsked(true);
    if (!name.trim() || !attendance) {
      e.currentTarget.querySelector<HTMLInputElement>(!name.trim() ? "#fl-name" : "[name=attendance]")?.focus();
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

  const contacts = (
    <p className="fl-contacts">
      {rsvp.contacts.map((c) => (
        <a key={c.phone} href={`tel:${c.phone}`}>
          {c.name} {c.phone.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3")}
        </a>
      ))}
    </p>
  );

  if (status === "sent")
    return (
      <section id="rsvp" className="fl-sent">
        <img className="fl-flower" src="/lotus/royal.webp" alt="" width={560} height={443} />
        <h2 ref={thanks} tabIndex={-1}>
          Thank you, {name.trim()}
        </h2>
        <p>{coming ? "Your place is waiting. We cannot wait to celebrate with you." : "We will miss you, and you will be in our hearts on the day."}</p>
      </section>
    );

  return (
    <section id="rsvp" aria-labelledby="fl-rsvp">
      <h2 id="fl-rsvp">RSVP</h2>
      <p>
        {rsvp.note}
        <br />
        by {rsvp.deadline}
      </p>
      {GOOGLE_SCRIPT_URL ? (
        <form className="fl-form" onSubmit={submit} noValidate>
          <label htmlFor="fl-name">Guest name</label>
          <input id="fl-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} aria-invalid={asked && !name.trim()} aria-describedby="fl-name-error" />
          <p id="fl-name-error" className="fl-error">{asked && !name.trim() && "Please enter your name."}</p>

          <fieldset aria-describedby="fl-answer-error">
            <legend>Will you attend?</legend>
            {(
              [
                ["Attending", "Joyfully accept"],
                ["Regretfully Decline", "Regretfully decline"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="fl-choice">
                <input type="radio" name="attendance" value={value} checked={attendance === value} onChange={() => setAttendance(value)} />
                {label}
              </label>
            ))}
            <p id="fl-answer-error" className="fl-error">{asked && !attendance && "Please choose one."}</p>
          </fieldset>

          {coming && (
            <>
              <label htmlFor="fl-guests">Number of guests, including you</label>
              <select id="fl-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                {Array.from({ length: 8 }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </>
          )}

          <label htmlFor="fl-message">Message (optional)</label>
          <textarea id="fl-message" rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />

          <button className="fl-button" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : attendance === "Regretfully Decline" ? "Send Reply" : "Confirm Attendance"}
          </button>
          <p className="fl-error" role="alert">
            {status === "failed" && "Your reply could not be sent. Please try again, or call one of the numbers below."}
          </p>
        </form>
      ) : (
        <p>Online replies are not open yet. Please call us instead.</p>
      )}
      {contacts}
    </section>
  );
}
