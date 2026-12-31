// Eight bearings clockwise from north. Keep the previous sector through a small
// dead band. Even an about-face passes through its intermediate profiles.
export const bearings = ["n","ne","e","se","s","sw","w","nw"];
const unit = Math.PI/4;
export const bearing = (x,y) => (Math.round(Math.atan2(x,-y)/unit)+8)%8;
export function turn(previous,x,y) {
  const desired = Math.atan2(x,-y)/unit;
  if (previous == null) return bearing(x,y);
  const delta = (desired-previous+12)%8-4;
  return Math.abs(delta) > .58 ? (previous+Math.sign(delta)+8)%8 : previous;
}

// Frame registration, in hundredths of the original tile. Scale the entire
// painting about its contact line, including the tail, paws and overalls.
// Pairs also compensate for the different aspect ratios of the drawn poses.
const frameScale = [
  [97,105],[98,105],[98,105],[98,105],
  [103,126],[103,126],[101,109],[101,109],
  [113,117],[113,117],[113,117],[113,117],
  [130],[127],[146],[122],
  [98,103],[98,103],[98,105],[98,105],
  [101,105],[101,105],[101,105],[101,105],
  [126,125],[122,130],[122,130],[126,125],
  [136,127],[120],[132,127],[122],
  [116,113],[114,115],[127],[142]
];
export function paintFrame(sprite,index) {
  const play = index>=20, tile = play ? index-20 : index;
  const [x,y=x] = frameScale[index-8];
  sprite.classList.toggle("play",play);
  sprite.style.transform = "translate("+(-25*(tile%4))+"%,"+(-100*Math.floor(tile/4)/(play?6:5))+"%)";
  sprite.parentElement.style.transform = "scale("+x/100+","+y/100+")";
}

// Geometry in hundredths of a tile. One atlas, independent joints. The order of
// the slots determines occlusion: far feet behind chest, rear view tail in front.
export function makeRig(cat) {
  const rig = document.createElement("div");
  rig.className = "fatty-rig";
  const slots = Array.from({length:9},() => {
    const part = document.createElement("b");
    part.append(document.createElement("em"));
    rig.append(part);
    return part;
  });
  cat.append(rig);
  const image = new Image();
  image.src = new URL("../css/companion-rig.webp",import.meta.url);
  image.decode().then(() => cat.classList.add("dressed")).catch(() => {});
  function put(n,tile,x,y,w,h,rotation=0,flip=1) {
    const part = slots[n];
    if (part.tile !== tile) {
      part.tile = tile;
      part.firstChild.style.transform = "translate("+(-20*(tile%5))+"%,"+(-20*Math.floor(tile/5))+"%)";
    }
    part.style.transform = "translate("+(x-50).toFixed(2)+"%,"+(y-50).toFixed(2)+"%) rotate("+
      rotation.toFixed(3)+"rad) scale("+(w*flip/100).toFixed(3)+","+(h/100).toFixed(3)+")";
  }
  function hide(...indices) {
    for (const i of indices) slots[i].style.transform = "scale(0)";
  }
  function sit(dx,dy,mood) {
    const dist = Math.hypot(dx,dy);
    const direction = dist < 7 ? 8 : bearing(dx,dy);
    const view = [16,15,17,18,19,18,17,15,20][direction];
    const flip = direction >= 5 && direction < 8 ? -1 : 1;
    cat.dataset.gaze = bearings[direction] || "center";
    hide(1,2,3,5,6,8);
    put(0,24,20,73,22,38,-.5,-1);
    put(4,14,52,73,64,48);
    const lean = Math.min(1,dist/85), u = dx/(dist||1), v = dy/(dist||1);
    put(7,mood ?? view,52+u*4*lean,34+v*2.6*lean,65,56,lean*u*.095,flip);
  }
  // A planted foot travels backwards by the distance traversed by the torso.
  // On the swing it lifts, moves ahead and touches down with the same velocity.
  function walk(dir,phase,run,lean=0,reach=1) {
    const angle = dir*unit, dx = Math.sin(angle), dy = -Math.cos(angle);
    const side = Math.abs(dx), sign = dx < -.01 ? -1 : 1;
    const view = Math.min(dir,8-dir), rear = view < 2;
    const cycle = phase*Math.PI*2;
    const wave = Math.sin(cycle-(run ? .8 : 0));
    const lift = run ? 3.6*wave : 1.4*Math.cos(2*cycle);
    const cx = 50-dx*3, cy = 62-lift;
    const tilt = dx*(lean*.12+(run ? .09*wave : .023*wave));
    hide(rear?0:8,rear?7:1);
    put(4,view+5,cx,cy,54+side*(run?20:14),45+side*2,tilt,sign);
    const tx = cx-dx*23, ty = cy-dy*9;
    const curl = .27*Math.sin(cycle-1.1)+lean*.26;
    const tailAngle = sign*((run?-1.03:-.4)*side+curl-.13);
    put(rear?8:0,13,tx+Math.sin(tailAngle)*13,ty-Math.cos(tailAngle)*13,19,39,tailAngle,sign);
    const offsets = run ? [0,.105,.46,.57] : [0,.5,.74,.24];
    const stride = run ? 110 : 43;
    for (let i=0;i<4;i++) {
      const front = i>=2, across = i%2 ? 1 : -1;
      const p = (phase+offsets[i])%1;
      const support = run ? .22 : .55;
      const swing = Math.max(0,(p-support)/(1-support));
      const along = stride*(support/2-p+swing*swing*(3-2*swing));
      const up = (run ? 12 : 8)*Math.sin(swing*Math.PI);
      const z = (front ? 1 : -1)*(run?17:15);
      const ax = cx+dx*z+across*(11*Math.abs(dy)+2);
      const ay = cy+z*dy*.4+across*side*2+1;
      const footX = ax+dx*along;
      // Keep the near paws on the same floor as the seated feet. Foreshorten
      // the far pair rather than moving the entire skeleton up to fit a tile.
      const depth = (front ? 1 : -1)*dy+across*side*.45;
      const footY = 90+Math.min(0,depth)*6+Math.min(0,dy*along*.34)-up;
      const length = Math.hypot(footX-ax,footY-ay);
      const near = Math.abs(dy)>.5 ? (rear ? !front : front) : across===1;
      const slot = (near ? 5 : 2)+(side>.9 ? Number(front) : i%2);
      const shape = side<.3 ? 10 : front ? 11 : 12;
      put(slot,shape,(ax+footX)/2,(ay+footY)/2,front?18:21,Math.max(20,length+12),
        Math.atan2(ax-footX,Math.max(8,footY-ay)),sign);
    }
    const headX = cx+dx*(run?27:25)*reach;
    const headY = 34+side*3+dy*2-lift*.68+lean*1.5;
    put(rear?1:7,view,headX,headY,view===2?60:65,56,tilt*.6,sign);
  }
  return {sit,walk};
}
