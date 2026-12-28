# The Royal Lotus Mirror

Mobile-first wedding invitation. Guests swipe an enchanted lotus mirror to enter the garden, then scroll a normal page.

Four designs share the same wedding details:

| Page | Design | Guest links made at |
| --- | --- | --- |
| `/` | The Royal Lotus Mirror | `/admin` |
| `/1` | The Floating Lotus | `/1/admin` |
| `/2` | The Royal Lotus Pearl | `/2/admin` |
| `/3` | The Royal Lotus Embroidery | `/3/admin` |

- `npm run dev` / `npm run build`
- **Wedding details, gallery photos, RSVP contacts:** `src/wedding.ts`
- **Personal links:** `/admin` creates them (`/Guest%20Name`). Adding `#rsvp` skips the mirror and opens the RSVP form.
- **RSVP:** replies go to the Google Sheet through `code.ts` (setup steps are in that file)
- **Mirror opening:** `src/intro/` (WebGL scene, ripple simulation, still fallback for reduced motion or no WebGL)
- **Images:** optimised copies are in `public/lotus`; the source artwork is in `public/1`
- **Photos:** `public/photos` (listed in `src/wedding.ts`); the full-size originals are in `public/pre`
- **Songs:** `public/music`, one for each design (listed in `src/wedding.ts`); the round button at the bottom left turns the music on and off
- **Birds and dragonflies:** `src/birds/Wildlife.tsx`; dragonflies on `/`, kingfishers on `/1`, ivory and pink songbirds on `/2`, none on `/3`
- `_original/` holds the previous design's source files
