// Runs before anything is drawn. Every page already carries its content (scripts/build.mjs), so it shows without waiting for the
// other scripts. When the address asks for something else than this file's page ("#/bag", or a link from before the pages had
// files of their own), keep the page hidden until the right one is ready.
if (/^#\/./.test(location.hash)) document.documentElement.classList.add("opening");
// Links and pictures are relative to the front page. Fix that address now: it must not move along when the address bar changes.
for (const base of document.querySelectorAll("base")) base.href = base.href;
