// Keep the native pointer in charge. All coordinates and preferences die with this page.
const fine = matchMedia("(hover:hover) and (pointer:fine)");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer:coarse)");
const sheet = document.createElement("link");
sheet.rel = "stylesheet";
sheet.href = new URL("../css/companion.css", import.meta.url);
sheet.onload = mount;
document.head.append(sheet);

function mount() {
  const paw = '<path d="M5 17Q5 15 9 11Q12 8 15 11Q19 15 19 17Q19 21 15 20Q12 19 9 20Q5 21 5 17Z"/>' +
    '<ellipse cx="4" cy="10" rx="2.2" ry="3"/><ellipse cx="9" cy="5" rx="2.3" ry="3"/>' +
    '<ellipse cx="15" cy="6" rx="2.3" ry="3"/><ellipse cx="20" cy="11" rx="2.2" ry="3"/>';
  const toggle = document.createElement("button");
  toggle.id = "companion-switch";
  toggle.type = "button";
  toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + paw + '</svg>';
  const actions = document.querySelector(".header-actions");
  actions.prepend(toggle);
  // A bag count, a narrow screen or larger text can use up the gap beside the bag.
  const nav = document.querySelector(".primary-nav");
  const brand = document.querySelector(".site-header .wordmark");
  const resize = new ResizeObserver(() => {
    const edge = Math.max(brand.getBoundingClientRect().right,nav.getBoundingClientRect().right);
    const fits = actions.getBoundingClientRect().left - edge >= 44;
    const host = fits ? actions : document.querySelector(".site-footer .wrap > div");
    if (host && toggle.parentNode !== host) host.prepend(toggle);
  });
  for (const node of [actions,nav,brand,actions.parentNode]) resize.observe(node);
  const cat = document.createElement("div");
  cat.id = "companion";
  cat.hidden = true;
  cat.setAttribute("aria-hidden","true");
  const sprite = document.createElement("i");
  cat.appendChild(document.createElement("span")).append(sprite);
  document.body.append(cat);

  // Scalable SVG with a pale outer edge and a dark inner contour. The high toe stays at (12,1).
  function prepareCursors() {
    if (document.body.style.getPropertyValue("--paw")) return;
    const palette = getComputedStyle(document.documentElement);
    const color = name => palette.getPropertyValue("--"+name).trim();
    for (const spread of [false,true]) {
      const outline = spread
        ? "M8 22C1 20 0 11 4 10Q6 9 8 12C5 3 10 0 13 3Q15 4 15 8C16 1 23 2 22 11C29 4 34 17 25 22L23 29H10Z"
        : "M8 22C1 20 1 8 8 10C6 2 13 0 15 7C18 1 24 5 22 11C29 8 31 19 24 22L23 29H10Z";
      const toes = spread ? [[6,15],[11.5,7],[19,8],[26,14]] : [[7,14],[11.5,7],[18.5,9],[24,15]];
      const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
        <g stroke-linejoin="round" fill="${color("tabby")}">
          <path d="${outline}" stroke="${color("pop")}" stroke-width="4"/>
          <path d="${outline}" stroke="${color("stripe")}" stroke-width="1.8"/>
        </g>
        <path d="M9 18Q10 10 16 11Q23 11 23 18Q24 24 16 24Q8 24 9 18" fill="${color("fur")}"/>
        <g fill="${color("pads")}">
          ${toes.map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="2.5"/>`).join("")}
          <path d="M11 18Q16 7 21 18Q22 22 16 20Q10 22 11 18"/>
        </g>
        <path fill="${color("stripe")}" d="M9 22L16 24L10 25ZM24 22L18 25L23 25ZM10 26L17 28H10Z"/>
      </svg>`;
      document.body.style.setProperty(spread ? "--press" : "--paw", 'url("data:image/svg+xml,'+encodeURIComponent(icon)+'") 12 1');
    }
  }

  let on = true, active = false, keyboard = false, added = false;
  let pointer, pos, frame, fade, rest, sequence, lastTime, lastY, dock, lastScroll;
  const input = "input, textarea, select, [contenteditable], [data-crop-stage]";
  const occupied = "a, button, label, summary, img, canvas, svg, video, picture, [role=button], .hero-piece, .pdp-gallery, .cz-bar, .site-header, " + input;

  // Each pair selects a tile and the milliseconds to hold it. Sleep takes two breaths, then rests.
  const clips = {
    walk: [[0,130],[1,130],[2,130],[3,130]],
    run: [[4,78],[5,75],[6,85],[7,78]],
    sit: [[8,450],[9,220],[10,105],[9,300],[8,490],[11,520],[8,600],[9,320],[10,115],[8,700]],
    sleep: [[12,800],[13,820],[12,850],[13,850],[12,0]],
    paw: [[14,155],[15,245],[14,145]],
    hammer: [[16,155],[17,230],[18,85],[19,220],[17,190],[18,80],[19,250]]
  };
  function pose(name, repeat = false) {
    if (!active || (!repeat && cat.dataset.pose === name)) return;
    clearTimeout(sequence);
    cat.dataset.pose = name;
    let index = 0;
    function step() {
      if (index === clips[name].length) {
        if (name === "hammer") return stop();
        if (name === "sit") return pose("sleep");
        if (name === "paw") return pose("sit");
        index = 0;
      }
      const [tile,delay] = clips[name][index++];
      sprite.style.transform = "translate("+(-25*(tile%4))+"%,"+(-20*Math.floor(tile/4))+"%)";
      if (delay) sequence = setTimeout(step,delay);
    }
    step();
  }
  let strideEnd = 0;
  function moving(fast,left) {
    if (added || cat.dataset.pose === "paw") return;
    cat.classList.toggle("left",left);
    // A short flick still shows all four phases, including landing.
    const now = performance.now();
    if (fast && cat.dataset.pose !== "run") strideEnd = now+335;
    pose(fast || now < strideEnd ? "run" : "walk");
    clearTimeout(rest);
    rest = setTimeout(() => pose("sit"),Math.max(180,strideEnd-now));
  }
  function pat() {
    if (!active || added) return;
    clearTimeout(rest);
    pose("paw",true);
  }

  // A mouse move checks at most three destinations and one intermediate square, five points each.
  function clear(x,y,size) {
    if (x < 4 || y < 74 || x+size+4 > innerWidth || y+size+4 > innerHeight) return false;
    const end = size-1, mid = size/2;
    const points = [[mid,mid],[1,1],[end,1],[1,end],[end,end]];
    if (!fine.matches) points.push([1,mid],[end,mid]);
    for (const [dx,dy] of points) {
      const el = fine.matches ? document.elementFromPoint(x+dx,y+dy)
        : document.elementsFromPoint(x+dx,y+dy).find(node => node !== cat);
      if (!el || el.closest(occupied)) return false;
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.left < x+size+2 && r.right > x-2 && r.top < y+size+2 && r.bottom > y-2) return false;
        }
      }
    }
    return true;
  }
  function destination() {
    if (fine.matches) {
      if (!pointer) return;
      const {x,y} = pointer;
      if (document.elementFromPoint(x,y)?.closest(input)) return;
      const offsets = [[-36,30],[-36,-84],[24,14],[-90,14]];
      const first = pos?.slot ?? 0;
      const alternate = x > innerWidth/2 ? 3 : 2;
      for (const slot of first < 2 ? [first,1-first,alternate] : [first,0,1]) {
        const [dx,dy] = offsets[slot];
        if (clear(x+dx,y+dy,72)) return {x:x+dx,y:y+dy,size:72,slot};
      }
    } else {
      const edge = innerHeight-parseFloat(getComputedStyle(cat).bottom);
      // Keep a good foothold while scrolling, even when another gap becomes available.
      if (pos && pos.y+pos.size <= edge && pos.y >= edge-170 && clear(pos.x,pos.y,pos.size)) return pos;
      const row = added && document.querySelector("[data-new-design]")?.getBoundingClientRect();
      for (const size of [60,52]) {
        const right = innerWidth-size-8;
        if (row && clear(right,row.top-10,size)) return {x:right,y:row.top-10,size};
        for (const lift of [0,68,100]) {
          const y = edge-size-lift;
          for (const x of dock ? [right,8] : [8,right]) {
            if (clear(x,y,size)) {
              dock = x === right;
              return {x,y,size};
            }
          }
        }
      }
    }
  }
  function schedule() {
    if (active && !frame && !fade) frame = requestAnimationFrame(place);
  }
  function retreat() {
    if (!pos || fade) return;
    cat.classList.remove("visible");
    fade = setTimeout(() => {
      pos = fade = null;
      schedule();
    },120);
  }
  function place(now) {
    frame = 0;
    if (!active) return;
    const target = destination();
    if (!target) return retreat();
    if (pos) {
      const dx = target.x-pos.x, dy = target.y-pos.y;
      const distance = Math.hypot(dx,dy);
      if (target.slot !== pos.slot || (!fine.matches && distance > 1)) return retreat();
      if (fine.matches && distance > 1) {
        const travel = 1-Math.exp(-Math.min(36,now-lastTime)/86);
        target.x = pos.x+dx*travel;
        target.y = pos.y+dy*travel;
        if (!clear(target.x,target.y,target.size)) return retreat();
        if (distance > 5) moving(distance > (cat.dataset.pose === "run" ? 13 : 52),
          Math.abs(dx)>2 ? dx<0 : cat.classList.contains("left"));
        schedule();
      }
    } else {
      cat.style.width = cat.style.height = target.size+"px";
      cat.hidden = false;
      cat.classList.add("visible");
    }
    pos = target;
    lastTime = now;
    cat.style.transform = "translate("+target.x.toFixed(1)+"px,"+target.y.toFixed(1)+"px)";
  }
  function stop() {
    active = false;
    strideEnd = 0;
    pointer = pos = null;
    clearTimeout(rest);
    clearTimeout(sequence);
    clearTimeout(fade);
    cancelAnimationFrame(frame);
    fade = frame = 0;
    cat.hidden = true;
    cat.classList.remove("visible","left");
    delete cat.dataset.pose;
    document.body.classList.remove("with-paws");
  }
  function sync() {
    stop();
    const available = !still.matches && !navigator.connection?.saveData && (fine.matches || touch.matches);
    toggle.hidden = !available;
    toggle.setAttribute("aria-pressed",String(on));
    toggle.setAttribute("aria-label","Fatty companion");
    toggle.title = on ? "Hide Fatty" : "Show Fatty";
    added = !!document.querySelector('.cz[data-step="added"]');
    if (!available || !on || keyboard || document.hidden || location.hash.startsWith("#/bag") || document.activeElement?.matches(input) ||
        document.querySelector('dialog[open], [aria-modal="true"], .bag') ||
        document.querySelector(".cz") && !(added && !fine.matches)) return;
    active = true;
    if (fine.matches) prepareCursors();
    cat.classList.toggle("touch",!fine.matches && !added);
    document.body.classList.toggle("with-paws",fine.matches);
    lastY = scrollY;
    pose(added ? "hammer" : "sit");
    schedule();
  }
  toggle.onclick = () => { on = !on; sync(); };
  cat.onclick = pat;
  addEventListener("pointermove", e => {
    if (keyboard) { keyboard = false; sync(); }
    if (!active || !fine.matches || e.pointerType === "touch") return;
    const x = e.clientX, y = e.clientY;
    pointer = {x,y};
    schedule();
  }, {passive:true});
  addEventListener("pointerdown", e => {
    if (fine.matches && e.pointerType !== "touch") pat();
  }, {passive:true});
  document.documentElement.addEventListener("pointerleave", () => {
    if (fine.matches) { pointer = null; retreat(); }
  });
  addEventListener("scroll", e => {
    if (!active) return;
    if (!fine.matches) {
      const dt = Math.max(8,Math.min(45,e.timeStamp-(lastScroll ?? 0)));
      const speed = Math.abs(scrollY-lastY)/dt;
      moving(speed > (cat.dataset.pose === "run" ? .08 : .26),scrollY<lastY);
      lastScroll = e.timeStamp;
    }
    lastY = scrollY;
    schedule();
  }, {passive:true});
  addEventListener("keydown", e => { if (e.key === "Tab" && fine.matches) { keyboard = true; stop(); } });
  for (const type of ["focusin","focusout"]) document.addEventListener(type,e => {
    if (e.target.matches(input)) queueMicrotask(sync);
  });
  for (const query of [fine,still,touch]) query.addEventListener("change",sync);
  navigator.connection?.addEventListener?.("change",sync);
  document.addEventListener("visibilitychange",sync);
  addEventListener("shop:shown",() => { dock = null; sync(); });
  addEventListener("resize",schedule);
  const changes = new MutationObserver(sync);
  changes.observe(document.getElementById("app"), {attributes:true, subtree:true, attributeFilter:["open","aria-modal"]});
  sync();
}
