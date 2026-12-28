/**
 * Single source of truth for the Dineka & Roshen wedding invitation.
 * Change the names, dates, venues and photos here; the page follows.
 */

export const WEDDING = {
  // Names in the order printed on the card ("ANN and NISHIKA")
  bride: { name: "Dineka", relation: "Daughter of", parents: ["Mr. Roshantha Perera", "& Mrs. Ashanthi Fernando"] },
  groom: { name: "Roshen", relation: "Son of", parents: ["Mrs. Kamini De Silva", "& the Late Mr. Nishantha De Silva"] },

  // Photos. Put new files in /public/photos and list them here.
  // The bride's and groom's portraits are used by /1, /2 and /3; the couple's photo by the first design.
  bridePhoto: "/photos/bride.webp",
  groomPhoto: "/photos/groom.webp",
  couplePhoto: "/photos/couple.webp",
  // One square photo for each chapter of the love story in /2
  storyPhotos: ["/photos/story-1.webp", "/photos/story-2.webp", "/photos/story-3.webp", "/photos/story-4.webp"],

  // One gallery for each design. The first photo is the largest; with an even number, the last one is wide.
  galleries: {
    mirror: [
      { src: "/photos/garden-1.webp", alt: "The couple walking barefoot in the evening sun" },
      { src: "/photos/garden-2.webp", alt: "The couple together at the garden gate" },
      { src: "/photos/garden-3.webp", alt: "Holding hands on the garden path" },
      { src: "/photos/garden-4.webp", alt: "Dancing in the golden light" },
    ],
    floating: [
      { src: "/photos/lake-1.webp", alt: "A laughing embrace by the lake" },
      { src: "/photos/lake-2.webp", alt: "Hand in hand along the tree-lined path" },
      { src: "/photos/lake-3.webp", alt: "Sitting together at the water's edge" },
      { src: "/photos/lake-4.webp", alt: "A quiet moment under the trees" },
      { src: "/photos/lake-5.webp", alt: "Holding each other beside the lake" },
    ],
    pearl: [
      { src: "/photos/tower-1.webp", alt: "The couple side by side, holding hands" },
      { src: "/photos/tower-2.webp", alt: "Looking at each other by the old brick tower" },
      { src: "/photos/tower-3.webp", alt: "Reaching for each other's hands" },
      { src: "/photos/tower-4.webp", alt: "A helping hand up the old steps" },
    ],
    silk: [
      { src: "/photos/sunset-1.webp", alt: "Walking hand in hand at sunset" },
      { src: "/photos/sunset-2.webp", alt: "A dance on the lakeside path" },
      { src: "/photos/sunset-3.webp", alt: "Side by side under the willows" },
      { src: "/photos/sunset-4.webp", alt: "Strolling towards the evening light" },
    ],
  },

  // One song for each design (files in /public/music)
  songs: {
    mirror: "/music/dutu-heena.mp3", // Dutu Heena: Nadun Gimhana & Dilki Uresha
    floating: "/music/hiru-mal-kiniththak.mp3", // Hiru Mal Kiniththak Dara: Ruwan Hettiarachchi & Umaria Sinhawansa
    pearl: "/music/aaley-wandanawak.mp3", // Aaley Wandanawak: Dilki Uresha & Nadun Gimhana
    silk: "/music/mama-pathuwe.mp3", // Mama Pathuwe: Minura Halwathura
  },

  // Monday, 15 March 2027 – 3.45 PM (Sri Lanka time)
  ceremonyDateTimeISO: "2027-03-15T15:45:00+05:30",
  dayName: "Monday",
  dayNumber: "15",
  monthName: "March",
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
    intro: "Like a lotus, our love opened one petal at a time.",
    moments: [
      {
        year: "2023",
        title: "First Meet",
      },
      {
        year: "2024–2026",
        title: "Long Distance",
      },
      {
        year: "2026",
        title: "The Proposal",
      },
      {
        year: "2027",
        title: "Our Wedding",
      },
    ],
  },

  // Used by the Floating Lotus (/1) and Royal Lotus Pearl (/2) designs
  floating: {
    quote: "Two hearts, one gentle current, and a lifetime of blossoms ahead.",
    // SAMPLE times, except the reception: confirm them with the couple. An empty time shows as "Time to be confirmed"
    timeline: [
      { title: "Arrival of Guests", time: "3.15 PM" as string },
      { title: "Poruwa Ceremony", time: "3.45 PM" as string },
      { title: "Ring Exchange", time: "4.30 PM" as string },
      { title: "Wedding Reception", time: "7.00 PM" as string },
      { title: "Bride and Groom Departure", time: "11.00 PM" as string },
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
    // SAMPLES: put the real numbers here (10 digits, e.g. "0712345678") and they become tap-to-call links
    contacts: [
      { name: "Bride", phone: "07* *** ****" },
      { name: "Groom", phone: "07* *** ****" },
    ],
  },
} as const;

export const COUPLE = `${WEDDING.bride.name} & ${WEDDING.groom.name}`;

// Google Apps Script Web App URL (deployment of /code.ts)
export const GOOGLE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwHUygVQWgcCVnGw4e--RVHt6-3vCwIrMiCLkKr4wNQMFUI18V6ZM7sV_Hs743qBy5M1A/exec";

export const directionsLink = (query: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

/** `church: false` leaves the church out (the Royal Lotus Mirror page does not show it). */
export function calendarLink(church = true) {
  const start = new Date(WEDDING.ceremonyDateTimeISO);
  const end = new Date(start.getTime() + 7 * 3600 * 1000);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const { ceremony, reception } = WEDDING;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Wedding of ${COUPLE}`,
    dates: `${f(start)}/${f(end)}`,
    location: church ? `${ceremony.venue}, ${ceremony.city}` : `${reception.venue}, ${reception.city}`,
    details: `Ceremony ${ceremony.time}${church ? ` at ${ceremony.venue}, ${ceremony.city}` : ""}. Reception ${reception.time} at ${reception.venue}, ${reception.city}.`,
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
