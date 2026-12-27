// Runs before anything is drawn. Every page already carries its content (scripts/build.mjs), so it shows without waiting for the
// other scripts. When the address asks for something else than this file's page ("#/bag", or a link from before the pages had
// files of their own), keep the page hidden until the right one is ready.
if (/^#\/./.test(location.hash)) document.documentElement.classList.add("opening");
// A link straight to a section of a page ("help/#privacy"): lines above it break differently once the shop's font is there, and the section would
// jump. So wait for the font, at most 0.6 seconds. "font-wait" is a class of its own, so nobody else takes it away early.
if (/^#[a-z]/.test(location.hash) && location.hash !== "#main" && document.fonts) {
  const root = document.documentElement, show = () => root.classList.remove("font-wait");
  root.classList.add("font-wait");
  setTimeout(show, 600);
  document.fonts.load("1rem ShopSans").then(show, show);
}
// Links and pictures are relative to the front page. Fix that address now: it must not move along when the address bar changes.
for (const base of document.querySelectorAll("base")) base.href = base.href;
