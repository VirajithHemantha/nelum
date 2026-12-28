/**
 * Loading order for slow phones: the opening first, the page behind it next, and
 * then every picture further down, quietly, so that nothing is still blank when the guest scrolls to it.
 */
const OPENING_READY = '.intro-canvas[data-ready="true"], .fl-voyage[data-ready="true"], .pr-canvas[data-live="true"], .em-intro[data-ready="true"]';

export function warm() {
  if (/\/admin\/?$/.test(location.pathname)) return;
  const html = document.documentElement;
  // index.css holds back what is under the hero; a link straight to a section (#rsvp) has no opening
  if (location.hash.length < 2) html.classList.add("opening-first");
  let open = 0;
  const began = performance.now();
  const timer = window.setInterval(() => {
    open = document.querySelector("main") && !html.classList.contains("intro-lock") ? open + 1 : 0;
    if (open < 2 && !document.querySelector(OPENING_READY) && performance.now() - began < 5000) return;
    clearInterval(timer);
    html.classList.remove("opening-first");
    window.setTimeout(fetchRest, 600);
  }, 150);
}

async function fetchRest() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const queue = [...document.querySelectorAll<HTMLImageElement>('#root img[loading="lazy"]')];
  const next = async (): Promise<void> => {
    const img = queue.shift();
    if (!img) return;
    img.decoding = "async"; // decoded away from the scrolling
    img.loading = "eager";
    if (!img.complete) await new Promise((done) => { img.onload = img.onerror = done; });
    return next();
  };
  await Promise.all([next(), next(), next()]);
}
