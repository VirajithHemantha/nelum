/**
 * Single source of truth for the Ann & Nishika wedding invitation.
 * Every detail here comes from the printed ceremony + reception cards.
 * Change the names, dates, venues and photos here; the page follows.
 */

export const WEDDING = {
  // Names in the order printed on the card ("ANN and NISHIKA")
  bride: { name: "Ann", relation: "Daughter of", parents: ["Mr. Roshantha Perera", "& Mrs. Ashanthi Fernando"] },
  groom: { name: "Nishika", relation: "Son of", parents: ["Mrs. Kamini De Silva", "& the Late Mr. Nishantha De Silva"] },

  // Photo gallery. Replace these with the couple's own photos: put the files in
  // /public/photos and list them here. The first is shown largest; the last is wide.
  gallery: [
    { src: "/lotus/portrait-close.webp", alt: "The bride and groom in Kandyan wedding dress" },
    { src: "/lotus/pavilion.webp", alt: "A lotus-lined path to the wedding pavilion at sunset" },
    { src: "/lotus/lake.webp", alt: "Sunrise over the lotus lake" },
    { src: "/lotus/lake-bloom.webp", alt: "A pink lotus in full bloom on the water" },
  ],

  // Saturday, 23 January 2027 – 3.45 PM (Sri Lanka time)
  ceremonyDateTimeISO: "2027-01-23T15:45:00+05:30",
  dayName: "Saturday",
  dayNumber: "23",
  monthName: "January",
  year: "2027",

  ceremony: {
    title: "Wedding Ceremony",
    time: "3.45 PM",
    venue: "St. Peter and Paul Church",
    city: "Ragama",
    image: "/a/church.webp",
    mapQuery: "St. Peter and Paul Church, Ragama",
  },

  reception: {
    title: "Wedding Reception",
    time: "7.00 PM Onwards",
    venue: "Jetwing Blue",
    city: "Negombo",
    image: "/a/reception.webp",
    mapQuery: "Jetwing Blue, Negombo",
  },

  story: {
    intro: "A few of the moments that brought us here.",
    moments: [
      {
        year: "2023",
        title: "First Met",
        text: "A gym, a little crush, a mutual friend playing Cupid, and a training session that turned into the beginning of something beautiful.",
      },
      {
        year: "2024–2026",
        title: "The Adventure",
        text: "From everyday moments together to loving each other across miles, distance became just another chapter in a love story that kept growing stronger.",
      },
      {
        year: "2026",
        title: "The Proposal",
        text: "Over dinner, a little box changed everything. No words needed, no questions asked — just the happiest little moment and a lifetime ahead.",
      },
      {
        year: "2027",
        title: "Forever Begins",
        text: "And now, surrounded by everyone we love, we begin our greatest adventure yet. Forever starts here.",
      },
    ],
  },

  // Used by the Floating Lotus (/1) and Royal Lotus Pearl (/2) designs
  floating: {
    quote: "Two hearts, one gentle current, and a lifetime of blossoms ahead.",
    // Portraits: put the files in /public/photos and set the paths, e.g. "/photos/ann.jpg".
    // While empty, a lotus is shown instead.
    bridePhoto: "" as string,
    groomPhoto: "" as string,
    // PLACEHOLDERS: an empty time shows as "Time to be confirmed"
    timeline: [
      { title: "Arrival of Guests", time: "" as string },
      { title: "Poruwa Ceremony", time: "" as string },
      { title: "Ring Exchange", time: "" as string },
      { title: "Wedding Reception", time: "7.00 PM" as string },
      { title: "Bride and Groom Departure", time: "" as string },
    ],
  },

  // Used by the Royal Lotus Pearl design (/2). It shares the portraits and timeline above.
  // Gallery: replace with the couple's own photos (put the files in /public/photos).
  pearl: {
    gallery: [
      { src: "/pearl/story-4.webp", alt: "The bride and groom before the wedding pavilion" },
      { src: "/pearl/story-1.webp", alt: "Pink lotuses on the garden pond" },
      { src: "/pearl/story-2.webp", alt: "Sunset over the misty hills" },
      { src: "/pearl/world.webp", alt: "The royal wedding garden" },
    ],
  },

  // PLACEHOLDERS: fill in the real bank details before sharing the site
  gift: {
    bank: "[Bank Name]",
    branch: "[Branch]",
    accountName: "[Account Name]",
    accountNumber: "[Account Number]",
  },

  dressCode: {
    title: "Formal Attire",
    note: "We would love to see you in beige, soft taupe, caramel, mocha or deep brown.",
    colors: [
      { name: "Beige", hex: "#d9bfb0" },
      { name: "Soft taupe", hex: "#c0a18f" },
      { name: "Caramel", hex: "#a6806b" },
      { name: "Mocha", hex: "#73574b" },
      { name: "Deep brown", hex: "#412d26" },
    ],
  },

  rsvp: {
    deadline: "16th January 2027",
    note: "Kindly RSVP (regrets only)",
    contacts: [
      { name: "Roshantha", phone: "0768733536" },
      { name: "Ashanthi", phone: "0770884889" },
    ],
  },
} as const;

export const COUPLE = `${WEDDING.bride.name} & ${WEDDING.groom.name}`;

// Google Apps Script Web App URL (deployment of /code.ts)
export const GOOGLE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwHUygVQWgcCVnGw4e--RVHt6-3vCwIrMiCLkKr4wNQMFUI18V6ZM7sV_Hs743qBy5M1A/exec";

export const directionsLink = (query: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

export function calendarLink() {
  const start = new Date(WEDDING.ceremonyDateTimeISO);
  const end = new Date(start.getTime() + 7 * 3600 * 1000);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const { ceremony, reception } = WEDDING;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Wedding of ${COUPLE}`,
    dates: `${f(start)}/${f(end)}`,
    location: `${ceremony.venue}, ${ceremony.city}`,
    details: `Ceremony ${ceremony.time} at ${ceremony.venue}, ${ceremony.city}. Reception ${reception.time} at ${reception.venue}, ${reception.city}.`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export type Rsvp = { fullName: string; attendance: "Attending" | "Regretfully Decline"; guests: string; message: string; invitedAs: string };

/** Sends a reply to the Google Sheet (see /code.ts). Rejects if it was not saved. */
export async function sendRsvp(reply: Rsvp) {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: "POST",
    // text/plain avoids a CORS preflight, which Apps Script cannot answer
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ type: "RSVP", ...reply }),
    signal: AbortSignal.timeout(25000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.status !== "success") throw new Error(json?.message ?? "The reply was not saved");
}

/* ------------------------------------------------------------------ */
/* Guest personalisation                                               */
/* ------------------------------------------------------------------ */

export const PREFIXES = ["Mr.", "Mrs.", "Miss", "Mr. & Mrs.", "Family", "Dear"] as const;
export type Prefix = (typeof PREFIXES)[number];

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Combines prefix + name into the name shown to the guest.
 * "Dear" is a greeting style, never part of the display name.
 */
export function buildDisplayName(prefix: Prefix, rawName: string): string {
  let name = clean(rawName);
  // Guard against the user typing the prefix into the name box too
  name = name.replace(/^dear\s+/i, "");
  if (!name) return "";

  switch (prefix) {
    case "Family":
      return /\band family$/i.test(name) ? name : `${name} and Family`;
    case "Dear":
      return name;
    default: {
      const lower = name.toLowerCase();
      return lower.startsWith(prefix.toLowerCase() + " ") ? name : `${prefix} ${name}`;
    }
  }
}

/** Greeting always starts with exactly one "Dear". */
export const buildGreeting = (displayName: string) => `Dear ${displayName} ❤️`;

/** `{baseURL}/{guestName}` – safely URL-encoded. */
export function buildInviteLink(baseUrl: string, displayName: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  // encodeURIComponent leaves "." untouched; encode it so the path never looks like a file
  const slug = encodeURIComponent(displayName).replace(/\./g, "%2E");
  return `${base}/${slug}`;
}

/** Reads the guest display name back from the URL path segment. */
export function parseGuestSlug(slug: string | undefined): string {
  if (!slug) return "";
  try {
    return clean(decodeURIComponent(slug));
  } catch {
    return "";
  }
}

export function buildInviteMessage(displayName: string, link: string): string {
  return `${buildGreeting(displayName)}

With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our journey together.

Please view our wedding invitation and all the event details through the link below 🌐:

${link}

Your presence would truly mean the world to us, and we would be honored to celebrate this beautiful moment together.

With love,
❤️ ${COUPLE}`;
}
