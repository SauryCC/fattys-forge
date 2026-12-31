import {makeRig, paintFrame, bearing, bearings, turn} from "./companion-rig.js";
import {playground} from "./companion-space.js";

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

  const rig = makeRig(cat);
  const body = cat.querySelector(".fatty-rig");
  const input = "input, textarea, select, [contenteditable], [data-crop-stage]";
  const control = "a,button,label,summary,video,[role=button],[role=link],[role=slider],.product-card,.cmp,[data-view3d]," + input;
  const occupied = "a, button, label, summary, img, canvas, svg, video, picture, [role=button], .hero-piece, .pdp-gallery, .cz-bar, .site-header, " + input;
  const yarn = document.createElement("button");
  yarn.type = "button";
  yarn.id = "companion-yarn";
  yarn.hidden = true;
  yarn.setAttribute("aria-label","Play ball with Fatty");
  yarn.innerHTML = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5">' +
    '<circle cx="18" cy="18" r="16" fill="var(--accent)" stroke="var(--accent-hover)"/>' +
    '<path d="M4 12Q16 11 24 4M3 16Q18 15 28 6M4 20Q20 19 31 9M6 24Q16 24 23 19M9 28Q19 27 25 23M13 31Q22 30 28 26M20 17Q24 25 30 28M24 15Q29 22 33 23M28 12Q31 16 34 17"/>' +
    '<path d="M7 8L11 10M11 5L16 8M15 3L19 6"/></svg>';
  document.body.append(yarn);
  let on = true, active = false, keyboard = false, added = false, introduced = false;
  let pos, pointer, home, field, drag, game, frame, sequence, blink, pause, scrollEnd, refresh;
  let scrolling = false, waking = false, chasing = false, step = 0, direction, lastTurn = 0;
  let speed = 0, lastTime = 0, ready = 0, lastMove = 0, gaze, tease, goal;
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const translate = (x,y) => "translate("+x.toFixed(2)+"px,"+y.toFixed(2)+"px)";
  const showCat = p => {
    if (pos?.size !== p.size) cat.style.width = cat.style.height = p.size+"px";
    pos = p;
    cat.hidden = false;
    cat.classList.add("visible");
    cat.style.transform = translate(p.x-p.size/2,p.y-p.size/2);
  };
  function showBall(x,y,angle=0) {
    yarn.hidden = false;
    yarn.style.transform = translate(x-24,y-24)+" rotate("+angle+"rad)";
  }
  function animate(node,frames,duration) {
    return node.animate(frames,{duration,easing:"ease-in-out"});
  }
  function resetMotion() {
    clearTimeout(sequence);
    clearTimeout(blink);
    clearTimeout(pause);
    for (const a of body.getAnimations({subtree:true})) a.cancel();
    body.style.transform = "";
  }
  function namePose(name) {
    if (cat.dataset.pose === name) return;
    cat.dataset.pose = name;
    cat.classList.toggle("articulated",["sit","walk","run","coil","spring","brake","alert"].includes(name));
  }
  // The second sheet is optional. Keep the old frame until the new image is decoded.
  const extra = new Image();
  let loaded = false;
  function requestPlay() {
    if (extra.src) return;
    extra.src = new URL("../css/companion-play.webp",import.meta.url);
    extra.decode().then(() => { loaded = true; }).catch(() => {});
  }
  const clips = {
    sleep: [[12,800],[13,820],[12,850],[13,850],[12,0]],
    paw: [[14,155],[15,245],[14,145]],
    hammer: [[16,155],[17,230],[18,85],[19,220],[17,190],[18,80],[19,250]],
    stretch: [[20,155],[21,180],[22,430],[21,125],[23,205]],
    yawn: [[24,165],[25,155],[26,440],[25,120],[27,215]],
    wash: [[28,130],[29,240],[30,145],[31,190],[30,115],[29,180],[30,130],[31,160]],
    roll: [[32,155],[33,130],[34,345],[35,190],[34,155],[33,130],[32,155]],
    spin: [[36,185],[37,170],[38,160],[39,165],[8,215]],
    tilt: [[40,510],[41,160],[40,315]],
    rub: [[40,110],[41,245],[40,130],[41,290]],
    ready: [[42,0]], pounce: [[43,175],[42,365]]
  };
  const tricks = ["stretch","yawn","wash","roll","spin","tilt"];
  const deck = [];

  let lastTrick, lastPet;
  function clip(name,done) {
    resetMotion();
    // A narrow dock still permits the seated actions without clipping.
    if (!field.room(pos,name)) name = "yawn";
    namePose(name);
    let index = 0;
    function next() {
      if (index === clips[name].length) return done?.();
      const [tile,delay] = clips[name][index++];
      paintFrame(sprite,!loaded && tile>=20 ? 8 : tile);
      if (delay) sequence = setTimeout(next,delay);
    }
    next();
  }
  function look(mood) {
    if (!pos) return;
    const at = fine.matches ? pointer : gaze;
    rig.sit(at ? at.x-pos.x : 0,at ? at.y-pos.y : 0,mood);
  }
  function wiggle() {
    // A single invitation. The ball stays in its checked landing square.
    animate(yarn.firstChild,[{transform:"none"},{transform:"translateX(3px) rotate(21deg)"},
      {transform:"translateX(-2px) rotate(-12deg)"},{transform:"none"}],520);
  }
  function bat() {
    // Auto play stays in a checked strip. The live button follows its picture.
    const {bx,by,x,y} = home;
    const dx=Math.sign(bx-x), dy=dx ? 0 : Math.sign(by-y);
    if ([12,24,36,48,60].every(d=>field.free(bx+d*dx,by+d*dy,24) &&
      (fine.matches || (bx+d*dx>=44 && bx+d*dx<=field.width-44)))) {
      animate(yarn,[0,60,39,48,0].map(d=>({
        transform:translate(bx+dx*d-24,by+dy*d-24)
      })),920);
      animate(yarn.firstChild,[0,60,39,48,0].map(d=>({transform:"rotate("+((dx||dy)*d/18)+"rad)"})),920);
    } else wiggle();
  }
  function rest(count=4) {
    if (!active || !pos || scrolling || added || game || drag) return;
    resetMotion();
    chasing = false;
    speed = 0;
    goal = null;
    namePose("sit");
    paintFrame(sprite,8);
    cat.classList.toggle("touch",!fine.matches && !home?.peek && pos.size>=48);
    look();
    if (home?.peek || pos.size<48) return;
    {
      const span = 850+Math.random()*545;
      animate(body,[{transform:"none"},{transform:"scale(.995,1.032)"},{transform:"none"}],span);
      animate(body.firstChild,[{rotate:"0deg"},{rotate:"-10deg"},{rotate:"4deg"},{rotate:"0deg"}],span+165);
      blink = setTimeout(() => {
        look(Math.random()<.21 ? 23 : 21);
        blink = setTimeout(() => look(),90+Math.random()*115);
      },300+Math.random()*840);
    }
    if (!introduced && !fine.matches) {
      introduced = true;
      pause = setTimeout(() => {
        if (game || drag || cat.dataset.pose !== "sit") return;
        wiggle();
        cat.classList.toggle("left",home.bx<pos.x);
        clip("paw",() => rest());
      },430);
    }
    sequence = setTimeout(function idle() {
      // Do not flash an idle tile during eye contact or a tease.
      if (fine.matches && performance.now()-lastMove<680) {
        sequence=setTimeout(idle,750);
        return;
      }
      if (!count) return clip("sleep");
      if (!fine.matches && count===3 && !returnTo) {
        const spot=field.perch(pos);
        if (spot) {
          returnTo=home;
          return depart(spot,count,"explore");
        }
      }
      if (returnTo && count===2) {
        const back=returnTo;
        returnTo=null;
        if (field.safe(back.x,back.y,back.size/2) && field.safe(back.bx,back.by,24))
          return depart(back,count,"back");
      }
      requestPlay();
      const choose = () => {
        if (!loaded) return clip("sleep");
        if (count===3 && Math.random()<.4) {
          cat.classList.toggle("left",home.bx<pos.x);
          bat();
          return clip("paw",() => rest(count-1));
        }
        const fits = action => action!==lastTrick && field.room(pos,action);
        if (!deck.some(fits)) deck.splice(0,deck.length,...tricks);
        const choices = deck.filter(fits);
        lastTrick = choices[Math.floor(Math.random()*choices.length)];
        deck.splice(deck.indexOf(lastTrick),1);
        clip(lastTrick,() => rest(count-1));
      };
      if (loaded) choose();
      else sequence=setTimeout(choose,710);
    },count ? 1680+Math.random()*305 : 1190);
  }
  function pet() {
    if (!active || !pos || added || game || chasing || scrolling) return;
    requestPlay();
    waking = false;
    if (fine.matches) return clip("paw",() => rest(2));
    const actions = ["paw","rub","roll"].filter(a => a!==lastPet && field.room(pos,a));
    lastPet = actions[Math.floor(Math.random()*actions.length)] || "paw";
    rest();
    look(22);
    pause = setTimeout(() => clip(lastPet,() => rest(2)),100);
  }
  function wake(done) {
    waking = true;
    requestPlay();
    clip("stretch",() => {
      waking = false;
      if (active) done();
    });
  }

  // A mobile trip carries the yarn along. Only the resting pair can receive
  // taps. The final approach after a scroll stays short, even across the screen.
  let trip, returnTo, touchStart, call, rolling, rollFrame, viewport;
  function depart(target,count,reason) {
    if (!pos || !target) return;
    resetMotion();
    // The outer element owns the screen translation. Scaling that element
    // also scales the translation and can push the cat out of the viewport.
    if (reason==="landing" && pos.size!==target.size) {
      animate(body,[{scale:String(pos.size/target.size)},{scale:"1"}],175);
    }
    cat.classList.remove("touch");
    yarn.disabled=true;
    yarn.dataset.state=reason;
    chasing=true;
    waking=false;
    speed=0;
    lastTime=performance.now();
    const ball=rolling || trip?.currentBall || home;
    trip={target,count,reason,at:lastTime,from:pos,ball,currentBall:{bx:ball.bx,by:ball.by}};
    rolling=null;
    schedule();
  }
  function travel(now,dt) {
    const {target,count,at,from,ball,reason}=trip;
    const dock=reason==="landing";
    let done, progress;
    if (dock) {
      const t=clamp((now-at)/175,0,1);
      progress=1-(1-t)**2;
      const dx=target.x-from.x, dy=target.y-from.y;
      if (Math.hypot(dx,dy)>4) {
        direction=turn(direction,dx,dy);
        cat.dataset.direction=bearings[direction];
        rig.walk(direction,step=(step+.12)%1,true);
      }
      showCat({x:from.x+dx*progress,y:from.y+dy*progress,size:target.size});
      done=t===1;
    } else {
      done=advance(now,dt,target,reason==="called"?510:325);
      progress=clamp(1-distance(pos,target)/Math.max(1,distance(from,target)),0,1);
    }
    const bx=ball.bx+(target.bx-ball.bx)*progress;
    const by=ball.by+(target.by-ball.by)*progress;
    // When the yarn swaps sides, roll around the paws instead of across
    // the face. Arc upward only when both endpoints are near the floor.
    const moving=ball.bx!==target.bx || ball.by!==target.by;
    const swap=moving && (ball.bx-from.x)*(target.bx-target.x)<0;
    const bow=swap ? Math.sin(progress*Math.PI)*64 : 0;
    const offset=(ball.by+target.by)/2>field.bottom-95 ? -bow : bow;
    const ballY=clamp(by+offset,24,field.bottom-24);
    trip.currentBall.bx=bx;
    trip.currentBall.by=ballY;
    if (moving) showBall(bx,ballY,progress*Math.PI*4);
    if (!done) return schedule();
    if (target.visit) {
      // No safe room for a live pair here. Leave the yarn at home and
      // keep the whole visit transparent to shopping and text selection.
      yarn.dataset.state="visit";
      showCat(target);
      cat.classList.toggle("left",gaze.x<pos.x);
      namePose("sit");
      look();
      pause=setTimeout(()=>clip("paw",()=>{
        namePose("sit");
        look();
        pause=setTimeout(()=>depart(home,4,"back"),1120);
      }),320);
      return;
    }
    trip=null;
    home=target;
    showCat(home);
    park();
    gaze={x:home.bx,y:home.by};
    rest(count);
  }
  // The rotating hero is a rectangular canvas with large transparent corners.
  // Test one pixel only on a completed tap. Never interfere with a drag.
  function onProduct(node,x,y) {
    if (!node.matches("canvas")) return false;
    if (!node.closest("[data-spin]")) return true;
    const box=node.getBoundingClientRect();
    const u=(x-box.left)*node.width/box.width, v=(y-box.top)*node.height/box.height;
    return node.getContext("2d").getImageData(u,v,1,1).data[3]>0;
  }
  function invite(e) {
    if (!touchStart || e.pointerId!==touchStart.id) return;
    const start=touchStart;
    touchStart=null;
    const x=e.clientX, y=e.clientY;
    if (!active || scrolling || game || !home || e.timeStamp-start.at>275 ||
        Math.hypot(x-start.x,y-start.y)>8 || !getSelection()?.isCollapsed ||
        e.target.closest(control) || onProduct(start.node,x,y)) return;
    // Acknowledge the first tap immediately, even in the middle of a trick.
    // Delay travel only until a second press can cancel the invitation.
    gaze={x,y};
    if (!trip) {
      waking=false;
      rest();
    }
    call=setTimeout(()=>{
      call=null;
      if (!active || !home || scrolling || game || drag || added || !getSelection()?.isCollapsed) return;
      const size=Math.max(48,pos.size);
      const dest=field.callAt(x,y,size);
      const pad=size*.63;
      returnTo=null;
      gaze={x,y};
      for (const a of yarn.getAnimations({subtree:true})) a.cancel();
      depart(dest && distance(pos,dest)>8 ? dest : {
        x:clamp(x,pad,viewport.width-pad), y:clamp(y,viewport.top+size/2,viewport.bottom-size/2),
        size,bx:home.bx,by:home.by,visit:true
      },4,"called");
    },305);
  }
  addEventListener("pointerup",invite,{passive:true});
  addEventListener("pointercancel",()=>{touchStart=null;},{passive:true});

  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(place);
  }
  function desired() {
    return {x:clamp(pointer.x,46,field.width-46),y:clamp(pointer.y+63,118,field.bottom-36)};
  }
  function dockBall() {
    if (!home) return;
    yarn.disabled = !!home.peek;
    showBall(home.bx,home.by);
  }
  function arrive() {
    showCat(home);
    park();
    rest();
    // Compress on landing and rebound once. The tail takes longer to settle.
    animate(body,[{transform:"skewX("+((direction||0)>4?6:-6)+"deg) scale(1.025,.965)"},
      {transform:"scale(.99,1.02)"},{transform:"none"}],235);
  }
  function startChase(now,shock=false) {
    if (chasing || !pos) return;
    resetMotion();
    chasing = true;
    ready = now+(shock?178:82);
    lastTime = now;
    speed = 0;
    namePose(shock ? "alert" : "coil");
    look(shock ? 22 : undefined);
    animate(body,shock ? [{transform:"none"},{transform:"scale(.97,1.035)"},{transform:"scale(1.025,.96)"}]
      : [{transform:"none"},{transform:"scale(1.025,.96)"}],ready-now);
    yarn.hidden = true;
    schedule();
  }
  function advance(now,dt,target,limit) {
    const dx=target.x-pos.x, dy=target.y-pos.y, d=Math.hypot(dx,dy);
    if (d < 1) return true;
    if (now-lastTurn >= 38) {
      const next=turn(direction,dx,dy);
      if (next!==direction) lastTurn=now;
      direction=next;
    }
    const turning = turn(direction,dx,dy)!==direction;
    const max = turning ? 14 : Math.min(limit,Math.sqrt(2*2400*d),d*9+55);
    const old = speed;
    speed = clamp(max,speed-3400*dt,speed+2700*dt);
    const length = Math.min(d,dt*(turning ? Math.min(16,speed) : speed));
    const fast = speed > (cat.dataset.pose==="run" ? 118 : 175);
    const {size} = pos;
    step = (step+length/size/(fast ? 1.1 : .43))%1;
    namePose(fast ? "run" : "walk");
    if (cat.dataset.direction!==bearings[direction]) cat.dataset.direction=bearings[direction];
    cat.classList.toggle("left",direction>4);
    rig.walk(direction,step,fast,clamp((old-speed)/36,-1,1),.55+.45*Math.min(1,speed/175));
    showCat({x:pos.x+dx*length/d,y:pos.y+dy*length/d,size});
    return d-length < .8;
  }
  function place(now) {
    frame = 0;
    if (!active || !pos || drag || scrolling) return;
    const dt = clamp((now-lastTime)/1000,.001,.034);
    lastTime = now;
    if (trip) return travel(now,dt);
    if (game) return play(now,dt);
    if (!chasing || waking) return;
    if (now<ready) return schedule();
    const settled = now-lastMove>96;
    if (settled && !goal) {
      const want = desired();
      goal = field.near(want.x,want.y) || home;
    }
    const target = goal || desired();
    if (advance(now,dt,target,412) && settled) {
      home = target;
      arrive();
    } else schedule();
  }
  function ambush(x,y) {
    requestPlay();
    resetMotion();
    chasing = true;
    namePose("coil");
    look();
    const start = pos;
    const pad=start.size*.72;
    const dx=clamp(x,pad,field.width-pad)-pos.x;
    const dy=clamp(y,pad+9,field.bottom-start.size*.5)-pos.y;
    cat.classList.toggle("left",dx<0);
    animate(body,[0,-5,5,-5,4,0].map(a => ({transform:"scale(1.04,.92) skewX("+a+"deg)"})),350);
    pause = setTimeout(() => {
      clip("pounce",() => {
        chasing = false;
        startChase(performance.now());
      });
      cat.animate([{transform:translate(clamp(start.x,pad,field.width-pad)-start.size/2,start.y-start.size/2)},
        {transform:translate(start.x+dx-start.size/2,start.y+dy-start.size/2-9),offset:.4},
        {transform:translate(start.x-start.size/2,start.y-start.size/2)}],
        {duration:520,easing:"ease-in-out"});
    },340);
  }
  function watch(x,y) {
    const now=performance.now(), previous=pointer;
    pointer={x,y};
    if (game || scrolling || drag || added) return;
    if (!pos) return settle();
    if (waking) return;
    if (cat.dataset.pose==="sleep") return wake(() => {
      rest();
      if (distance(pos,pointer)>86) startChase(performance.now());
    });
    if (chasing) {
      if (frame) { goal=null; lastMove=now; }
      return;
    }
    const d=distance(pos,pointer);
    if (d>88 && Math.hypot(x-home.bx,y-home.by)>28) {
      const jump = previous && distance(previous,pointer);
      const shock = jump>150 || (jump>26 && jump/Math.max(6,now-lastMove)>1.85);
      lastMove = now;
      tease = null;
      return startChase(now,shock);
    }
    // A close pointer gets a curious lean. Alternating sides is a play invitation.
    if (d<72 && d>8 && Math.hypot(x-home.bx,y-home.by)>24) {
      const sign = Math.sign(x-pos.x);
      if (Math.abs(x-pos.x)>17 && (!tease || sign!==tease.sign)) {
        tease = {sign,time:now,count:tease && now-tease.time<470 ? tease.count+1 : 1};
        if (tease.count>=4) {
          tease=null;
          return ambush(x,y);
        }
      }
    }
    lastMove=now;
    if (cat.dataset.pose!=="sit") rest();
    look();
    const fraction = clamp((58-d)/40,0,1);
    body.style.transform=translate((x-pos.x)*fraction*.21,(y-pos.y)*fraction*.1)+" scale("+(1+.012*fraction)+")";
  }

  function enterGame() {
    resetMotion();
    waking = chasing = false;
    speed = 0;
    goal = null;
    cat.classList.remove("touch");
    for (const a of [...cat.getAnimations(),...yarn.getAnimations({subtree:true})]) a.cancel();
    requestPlay();
  }
  // A tap launches into the page. An actual throw keeps the release vector
  // (including vertical throws) and its speed. During flight both are transparent to hits.
  function launch(vx=0,vy=0,x=home.bx,y=home.by) {
    if (!active || game || added || scrolling) return false;
    enterGame();
    if (!vx && !vy) {
      vx=(x<field.width/2 ? 1 : -1)*(fine.matches ? 585 : 395);
      vy=y>field.bottom/2 ? -615 : 375;
    }
    yarn.disabled = true;
    lastTime = performance.now();
    game = {x,y,vx,vy,angle:0,start:lastTime};
    yarn.dataset.throw = bearings[bearing(vx,vy)];
    yarn.dataset.state = "flight";
    showBall(x,y);
    namePose("coil");
    rig.sit(x-pos.x,y-pos.y);
    animate(body,[{transform:"none"},{transform:"scale(1.035,.94)"},{transform:"none"}],175);
    schedule();
    return true;
  }
  function play(now,dt) {
    const g=game;
    if (g.back) {
      const t=clamp((now-g.back)/740,0,1), u=1-(1-t)**3;
      showBall(g.x+(home.bx-g.x)*u,g.y+(home.by-g.y)*u-65*Math.sin(t*Math.PI),g.angle+u*9);
      const done=advance(now,dt,home,705);
      if (done && t===1) {
        game=null;
        arrive();
      } else schedule();
      return;
    }
    const age=now-g.start;
    const decay = Math.exp(-1.65*dt);
    g.x+=g.vx*dt;
    g.y+=g.vy*dt;
    if (g.x<24 || g.x>field.width-24) {
      g.x=clamp(g.x,24,field.width-24);
      g.vx*=-.78;
    }
    if (g.y<28 || g.y>field.bottom-24) {
      g.y=clamp(g.y,28,field.bottom-24);
      g.vy*=-.78;
    }
    g.angle+=Math.sign(g.vx||1)*Math.hypot(g.vx,g.vy)*dt/18;
    g.vx*=decay;
    g.vy*=decay;
    showBall(g.x,g.y,g.angle);
    if (age>165) {
      const d=distance(pos,g), reach=pos.size*.32;
      if (d>reach) {
        // At screen edges let the paw reach past the centre of gravity.
        const pad=pos.size*.63;
        advance(now,dt,{
          x:clamp(g.x+(pos.x-g.x)*reach/d,pad,field.width-pad),
          y:clamp(g.y+(pos.y-g.y)*reach/d,pad,field.bottom-pos.size*.5)
        },600);
      }
      if (d<reach+10 && age>460) {
        namePose("pounce");
        cat.classList.add("articulated");
        rig.walk(direction ?? 2,.7,true,.8);
        animate(body,[{transform:"scale(.99,.96)"},{transform:"translateY(-10%) scale(1.025,1.02)"},
          {transform:"scale(1.035,.94)"}],255);
        yarn.dataset.state="caught";
        pause=setTimeout(() => {
          cat.classList.toggle("left",home.bx<pos.x);
          clip("paw");
          pause=setTimeout(() => {
            yarn.dataset.state="return";
            g.back=lastTime=performance.now();
            speed=0;
            schedule();
          },265);
        },250);
        return;
      }
    }
    schedule();
  }
  function park() {
    if (!home || added) return;
    dockBall();
    yarn.dataset.state="parked";
  }
  yarn.oncontextmenu=e => e.preventDefault();
  yarn.addEventListener("pointerdown",e => {
    if (!active || !e.isPrimary || e.button!==0 || game || scrolling) return;
    e.preventDefault();
    yarn.setPointerCapture(e.pointerId);
    enterGame();
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};
    yarn.dataset.state="held";
    namePose("sit");
    rig.sit(home.bx-pos.x,home.by-pos.y);
  });
  yarn.addEventListener("pointermove",e => {
    if (!drag || drag.id!==e.pointerId) return;
    showBall(clamp(e.clientX,24,field.width-24),clamp(e.clientY,28,field.bottom-24));
    rig.sit(e.clientX-pos.x,e.clientY-pos.y);
  });
  yarn.addEventListener("pointerup",e => {
    if (!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const rate=1000/Math.max(45,e.timeStamp-drag.t);
    drag=null;
    const dist=Math.hypot(dx,dy);
    if (dist<7) return launch();
    const scale=clamp(dist*rate,460,1780)/dist;
    launch(dx*scale,dy*scale,e.clientX,e.clientY);
  });
  yarn.addEventListener("lostpointercapture",() => {
    if (!drag) return;
    drag=null;
    park();
    rest();
  });
  yarn.onclick=e => { if (e.detail===0 && !game) launch(); };

  let lastY, stretch;
  function measure() {
    field = playground(cat,yarn,occupied,!fine.matches);
    viewport={width:field.width,bottom:field.bottom,top:74+(window.visualViewport?.offsetTop || 0)};
  }
  function settle() {
    if (!active || (fine.matches && !pointer)) return;
    if (!field) measure();
    if (added) {
      const row = document.querySelector("[data-new-design]")?.getBoundingClientRect();
      const x=field.width-34;
      for (const y of [row?.top+16,field.bottom-27,field.bottom-95]) {
        if (field.free(x,y,26) && field.room({x,y,size:52},"hammer")) {
          showCat({x,y,size:52});
          clip("hammer",stop);
          return;
        }
      }
      return;
    }
    home = fine.matches ? field.near(desired().x,desired().y) : field.dock();
    if (!home) return retreat();
    if (rolling && pos) return depart(home,4,"landing");
    showCat(home);
    park();
    if (stretch) {
      stretch=false;
      wake(() => rest());
    } else rest();
  }
  function retreat() {
    resetMotion();
    for (const a of [...cat.getAnimations(),...yarn.getAnimations({subtree:true})]) a.cancel();
    cancelAnimationFrame(frame);
    frame=0;
    cancelAnimationFrame(rollFrame);
    rollFrame=0;
    clearTimeout(call);
    call=touchStart=trip=rolling=returnTo=null;
    drag=game=pos=home=goal=tease=null;
    waking=chasing=false;
    cat.hidden=yarn.hidden=true;
    cat.classList.remove("visible","left","touch");
    delete cat.dataset.pose;
  }
  function stop() {
    active=scrolling=stretch=false;
    clearTimeout(scrollEnd);
    clearTimeout(refresh);
    pointer=gaze=field=null;
    direction=undefined;
    retreat();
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
    if (!available || !on || keyboard || document.hidden || document.querySelector('#menu-btn[aria-expanded=true]') || location.hash.startsWith("#/bag") || document.activeElement?.matches(input) ||
        document.querySelector('dialog[open], [aria-modal="true"], .bag') ||
        document.querySelector(".cz") && !(added && !fine.matches)) return;
    active = true;
    if (fine.matches) prepareCursors();
    document.body.classList.toggle("with-paws",fine.matches);
    lastY = Math.max(0,scrollY);
    settle();
  }
  toggle.onclick = () => { on = !on; sync(); };
  cat.onclick = () => { if (!fine.matches) pet(); };
  cat.oncontextmenu=e => e.preventDefault();
  addEventListener("pointermove", e => {
    if (touchStart && e.pointerId===touchStart.id && Math.hypot(e.clientX-touchStart.x,e.clientY-touchStart.y)>8)
      touchStart=null;
    if (keyboard) { keyboard = false; sync(); }
    if (!active || !fine.matches || e.pointerType === "touch") return;
    if (e.target.closest(input)) return retreat();
    watch(e.clientX,e.clientY);
  }, {passive:true});
  addEventListener("pointerdown", e => {
    const second=!!call;
    clearTimeout(call);
    call=touchStart=null;
    if (!active || game || scrolling || added || e.button !== 0 || !e.isPrimary || toggle.contains(e.target) ||
        yarn.contains(e.target) || e.target.closest(input)) return;
    if (fine.matches && e.pointerType !== "touch") {
      if (!pos) watch(e.clientX,e.clientY);
      pet();
    } else if (!fine.matches && !second && !cat.contains(e.target) && !e.target.closest(control)) {
      touchStart={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp,node:e.target};
    }
  }, {passive:true});
  // Only suppress selection on the second press of a successful blank throw.
  addEventListener("mousedown",e => {
    if (!active || !fine.matches || !pos || !home || e.button !== 0 || e.detail !== 2 || e.defaultPrevented ||
        e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.target.closest(occupied)) return;
    if (field.free(e.clientX,e.clientY,22) && launch(0,0,e.clientX,e.clientY)) e.preventDefault();
  });
  document.documentElement.addEventListener("pointerleave", () => {
    if (fine.matches && !drag && !game) { pointer = null; retreat(); }
  });
  function roll() {
    rollFrame=0;
    if (!scrolling || !rolling) return;
    const r=rolling, size=r.size;
    const now=performance.now();
    const dt=clamp(now-r.time,8,50);
    r.time=now;
    const delta=r.delta;
    r.delta=0;
    if (delta) r.dir=delta>0 ? 4 : 0;
    direction=turn(direction,0,r.dir===4?1:-1);
    const floor=viewport.bottom-size/2, ceiling=Math.min(floor,viewport.top+size/2);
    // Stay visible even during the rubber-band overshoot at either end.
    const edge=r.side>0 ? 12+size/2 : viewport.width-12-size/2;
    const x=clamp(pos.x+clamp(edge-pos.x,-dt*.8,dt*.8),size/2,viewport.width-size/2);
    const y=clamp(pos.y+clamp(delta*.55,-dt*.47,dt*.47),ceiling,floor);
    const pace=Math.min(Math.abs(delta)*.7,dt*.52);
    const fast=pace/dt>.16;
    step=(step+pace/size/(fast?1.1:.43))%1;
    namePose(fast?"run":"walk");
    if (cat.dataset.direction!==bearings[direction]) cat.dataset.direction=bearings[direction];
    rig.walk(direction,step,fast);
    showCat({x,y,size});
    r.angle+=delta/22;
    r.bx=clamp(x+r.side*(size/2+27),24,viewport.width-24);
    r.by=clamp(y,viewport.top+24,viewport.bottom-24);
    showBall(r.bx,r.by,r.angle);
  }
  function finishScroll() {
    scrolling=false;
    cancelAnimationFrame(rollFrame);
    rollFrame=0;
    field=null;
    settle();
  }
  function onScroll() {
    if (!active || added || !field) return;
    clearTimeout(scrollEnd);
    scrollEnd=setTimeout(finishScroll,fine.matches?155:205);
    if (fine.matches) {
      if (!scrolling) {
        stretch=cat.dataset.pose==="sleep";
        retreat();
        scrolling=true;
      }
      return;
    }
    const y=clamp(scrollY,0,field.maxScroll);
    const delta=y-lastY;
    lastY=y;
    if (!scrolling) {
      if (!pos) return;
      scrolling=true;
      resetMotion();
      clearTimeout(call);
      call=null;
      cancelAnimationFrame(frame);
      frame=0;
      touchStart=game=trip=drag=returnTo=null;
      waking=chasing=false;
      cat.classList.remove("touch");
      for (const a of [...cat.getAnimations(),...yarn.getAnimations({subtree:true})]) a.cancel();
      yarn.disabled=true;
      yarn.dataset.state="rolling";
      rolling={size:Math.max(48,pos.size),side:pos.x<field.width/2?1:-1,dir:delta<0?0:4,
        time:performance.now()-16,delta:0,angle:0,bx:home.bx,by:home.by};
    }
    rolling.delta+=delta;
    if (!rollFrame) rollFrame=requestAnimationFrame(roll);
  }
  addEventListener("scroll",onScroll,{passive:true});
  // Safari resizes its visual viewport as the address bar moves. A resize
  // with the same layout width is part of that motion, not a fresh mount.
  function changeViewport() {
    if (!active || added) return;
    if (fine.matches || !field || innerWidth!==field.width) return sync();
    const view=window.visualViewport;
    const top=view?.offsetTop || 0;
    viewport={width:field.width,top:74+top,bottom:Math.min(innerHeight,top+(view?.height || innerHeight))-field.inset};
    if (scrolling) onScroll();
    else {
      clearTimeout(scrollEnd);
      scrollEnd=setTimeout(()=>{if(active && !drag && !game && !trip) finishScroll();},210);
    }
  }
  window.visualViewport?.addEventListener("resize",changeViewport,{passive:true});
  addEventListener("resize",changeViewport,{passive:true});
  addEventListener("keydown",e => {
    if (e.key==="Tab" && fine.matches) { keyboard=true; stop(); }
  });
  for (const type of ["focusin","focusout"]) document.addEventListener(type,e => {
    if (e.target.matches(input)) queueMicrotask(sync);
  });
  for (const query of [fine,still,touch]) query.addEventListener("change",sync);
  navigator.connection?.addEventListener?.("change",sync);
  document.addEventListener("visibilitychange",sync);
  addEventListener("shop:shown",sync);
  const changes = new MutationObserver(sync);
  changes.observe(document.getElementById("app"), {attributes:true, subtree:true, attributeFilter:["open","aria-modal","aria-expanded"]});
  // Invalidate the cached landing zone on late content, never on a gait frame.
  function recheck() {
    if (!active || scrolling || added || !home) return;
    measure();
    if (trip) {
      if (trip.target.visit) {
        home=field.dock();
        if (!home) retreat();
        return;
      }
      const {x,y,size,bx,by}=trip.target;
      if (field.safe(x,y,size/2) && field.safe(bx,by,24)) return;
      retreat();
      return settle();
    }
    if (!field.safe(home.bx,home.by,24) || !field.safe(home.x,home.y,home.size/2) ||
        (!game && !chasing && !field.room(home,cat.dataset.pose))) {
      for (const a of yarn.getAnimations()) a.cancel();
      if (game || chasing || drag) {
        home = fine.matches ? field.near(home.x,home.y) : field.dock();
        if (!home) retreat();
      } else settle();
    }
  }
  const late = new MutationObserver(records => {
    if (records.some(r => [...r.addedNodes,...r.removedNodes].some(el =>
      el.nodeType===1 && (el.matches(occupied) || el.querySelector(occupied))))) {
      clearTimeout(refresh);
      refresh=setTimeout(recheck,12);
    }
  });
  late.observe(document.body,{childList:true,subtree:true});
  new ResizeObserver(recheck).observe(document.getElementById("app"));
  sync();
}
