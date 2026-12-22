// Runs before anything is drawn. The built index.html already contains the home page (scripts/build.mjs), so it shows without
// waiting for the other scripts. When the address asks for another page, keep the home page hidden until that page is ready.
if (/^#\/./.test(location.hash)) document.documentElement.classList.add("opening");
