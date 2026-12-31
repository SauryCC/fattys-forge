// Record real text lines and controls when the page changes. Movement and ball
// physics work against these snapshot coordinates without reading layout.
export function playground(cat, yarn, hazards, mobile) {
  const width = innerWidth;
  const view=mobile && window.visualViewport;
  const height = view ? Math.min(innerHeight,view.height+view.offsetTop) : innerHeight;
  const inset = mobile ? parseFloat(getComputedStyle(cat).bottom) : 6;
  const bottom = height-inset;
  const maxScroll = Math.max(0,document.documentElement.scrollHeight-innerHeight);
  const blocks = [], reserved = [], range = document.createRange();
  const priority = "a,button,summary,label,input,textarea,select,[contenteditable],[role=button],[role=link],"+
    "video,canvas,.product-card,.price,.price-amount,h1,h2,h3,h4,h5,h6,[role=heading],dt,.eyebrow,.site-header,.cz-bar";
  function collect(parent) {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        range.selectNodeContents(node);
        const lines=range.getClientRects();
        blocks.push(...lines);
        if (mobile && /\$\s*\d/.test(node.data)) reserved.push(...lines);
      } else if (node.nodeType === Node.ELEMENT_NODE && node !== cat && node !== yarn) {
        if (node.matches("script,style,template,[hidden]")) continue;
        if (node.matches("section,footer")) {
          const r = node.getBoundingClientRect();
          if (r.top >= height || r.bottom <= 0) continue;
        }
        if (mobile && node.matches(priority)) {
          const rects=node.getClientRects();
          reserved.push(...rects);
          blocks.push(...rects);
        } else if (mobile && node.matches("img,svg,picture")) blocks.push(...node.getClientRects());
        else if (!mobile && node.matches(hazards)) blocks.push(...node.getClientRects());
        else collect(node);
      }
    }
  }
  collect(document.body);
  const visible = blocks.filter(r => r.width && r.height && r.bottom > 0 && r.top < height);
  function safe(x,y,r) {
    return y-r >= 74 && y+r <= bottom &&
      !reserved.some(b => b.width && b.height && b.left < x+r+1 && b.right > x-r-1 && b.top < y+r+1 && b.bottom > y-r-1);
  }
  function free(x,y,r) {
    return x-r >= 4 && x+r <= width-4 && y-r >= 74 && y+r <= bottom &&
      !visible.some(b => b.left < x+r+1 && b.right > x-r-1 && b.top < y+r+1 && b.bottom > y-r-1);
  }
  // Poses with a raised tail or an extended paw need space beyond the
  // resting hit target. Test their footprint once, before starting a clip.
  function room({x,y,size},pose) {
    const extra = {stretch:[.71,.83],spin:[.6,.66],roll:[.62,.5],
      tilt:[.5,.63],rub:[.5,.63],hammer:[.6,.65]}[pose];
    if (!extra) return true;
    const left=x-size*extra[0], right=x+size*extra[0], top=y-size*extra[1];
    return left>=2 && right<=width-2 && top>=74 && y+size/2<=bottom &&
      !(mobile?reserved:visible).some(b=>b.width && b.height && b.left<right+1 &&
        b.right>left-1 && b.top<y+size/2+1 && b.bottom>top-1);
  }
  function pair(x,y,size) {
    const r = size/2;
    if (x<size*.63 || x>width-size*.63 || !free(x,y,r)) return;
    const hand = x > width/2 ? -1 : 1;
    for (const s of [hand,-hand]) {
      const bx = x+s*(r+27), by = y+r-24;
      if ((!mobile || (bx>=44 && bx<=width-44)) && free(bx,by,24)) return {x,y,size,bx,by};
    }
    for (const s of [-1,1]) {
      const by = y+s*(r+27);
      if ((!mobile || (x>=44 && x<=width-44)) && free(x,by,24)) return {x,y,size,bx:x,by};
    }
  }
  // The 48px ball owns a real touch target. Keep its whole square out of the
  // OS back-swipe strips, not just the coloured circle inside it.
  function row(by,empty) {
    const fits = empty ? free : safe;
    for (const size of [60,56,54,48]) {
      const r=size/2, y=by+24-r;
      for (const side of [1,-1]) {
        const edge = n => side>0 ? n : width-n;
        for (const [bx,x] of [[edge(47+size),edge(20+r)],[edge(44),edge(71+r)]]) {
          if (fits(bx,by,24) && fits(x,y,r)) return {x,y,size,bx,by};
        }
        const bx=edge(44);
        if (fits(bx,by,24) && fits(edge(20+r),by-27-r,r))
          return {x:edge(20+r),y:by-27-r,size,bx,by};
      }
    }
  }
  function dock() {
    const low=bottom-24, high=Math.max(98,low-160);
    for (const empty of [true,false]) {
      for (let by=low;by>=high;by-=4) {
        const spot=row(by,empty);
        if (spot) return spot;
      }
    }
    // A full-width slider, card or native movie may fill the entire bottom
    // band. Stay at the side and clear the top of that obstacle first.
    for (let by=high-4;by>=98;by-=4) {
      const spot=row(by,false);
      if (spot) return spot;
    }
    // Narrow gaps: show Fatty's face peeking from the side of the ball.
    for (const bx of [44,width-44,10,width-10]) {
      const x=bx<width/2 ? 16 : width-16;
      const peek=bx<44 || bx>width-44;
      for (let by=low;by>=98;by-=4) {
        if (!safe(bx,by,24)) continue;
        for (const y of [by-46,by+46,...(peek ? [] : [by])]) {
          if (safe(x,y,18)) return {x,y,size:36,bx,by,peek};
        }
      }
    }
  }
  function near(x,y) {
    const size = 72;
    // Search increasingly distant rings rather than jumping between quadrants.
    for (let radius=0;radius<=Math.max(width,height);radius+=26) {
      const count = Math.max(1,Math.ceil(radius/7));
      for (let i=0;i<count;i++) {
        const a = i*2*Math.PI/count;
        const place = pair(x+radius*Math.cos(a),y+radius*Math.sin(a),size);
        if (place) return place;
      }
    }
  }
  // Prefer a lasting seat within a paw's reach. A remote patch of empty
  // space is not a useful answer to a tap on a picture or a line of text.
  function callAt(x,y,size) {
    for (let radius=0;radius<=60;radius+=6) {
      const count=Math.max(1,Math.ceil(radius));
      for (let i=0;i<count;i++) {
        const angle=i*2*Math.PI/count;
        const place=pair(x+radius*Math.cos(angle),y+radius*Math.sin(angle),size);
        if (place) return place;
      }
    }
  }
  function perch(start) {
    const side=start.x<width/2 ? 1 : -1;
    for(let y=Math.round(bottom*.28);y<bottom*.68;y+=8) {
      for(const dx of [48,78,width-48,width-78,width/2]) {
        const x=side===1 ? dx : width-dx;
        if(Math.hypot(start.x-x,start.y-y)<105) continue;
        const spot=pair(x,y,start.size);
        if(spot) return spot;
      }
    }
  }
  return {free,dock,near,width,bottom,room,pair,callAt,perch,inset,maxScroll,safe:mobile ? safe : free};
}
