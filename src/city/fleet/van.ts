import * as T from "three";
import { sideGlass } from "./controls";
import { glazing as windowGlass, interior } from "./interiors";

// 2022 Toyota Sienna Hybrid XLE FWD, CarMax Fort Wayne #70084676 (white).
// https://www.carmax.com/car/70084676
// https://www.toyota.com/content/dam/toyota/brochures/pdf/2022/sienna_ebrochure.pdf#page=20
// https://www.edmunds.com/toyota/sienna/2022/pictures/
// 203.7 x 78.5 in, 69.7 in tall with rails; 120.5 in wheelbase, 67.7/68.5 in
// tracks. Overhang split estimated from the profile. Standard P235/65R17s.

type P = [number, number, number];
type UV = [number, number];
type Project = (u: number, v: number, offset: number) => P;
type Finish = T.MeshStandardMaterial | T.MeshBasicMaterial;

const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const between = (a: P, b: P, t: number): P =>
  [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const last = <A,>(a: A[]) => a[a.length-1];
const range = (n: number) => Array.from({length:n}, (_,i) => i);
function sample(table: number[][], x: number) {
  let i = 1;
  while (i < table.length-1 && x > table[i][0]) i++;
  const a = table[i-1], b = table[i], t = (x-a[0])/(b[0]-a[0]);
  return a.map((v,j) => lerp(v,b[j],t));
}

// Each grid is smooth internally; starting another grid leaves a crisp fold.
// Mirror the half-shell in the buffers, including winding and centreline normals.
function coachwork() {
  const parts = new Map<Finish, { xyz: number[]; faces: number[] }>();
  function part(m: Finish) {
    let data = parts.get(m);
    if (!data) parts.set(m, data = {xyz:[],faces:[]});
    return data;
  }
  function grid(m: Finish, rows: P[][], reverse = false) {
    const {xyz,faces} = part(m);
    const width = rows[0].length;
    for (let i = 0; i < rows.length; i++) {
      for (let j = 0; j < width; j++) {
        const c = xyz.length/3;
        xyz.push(...rows[i][j]);
        if (i && j) {
          const a = c-width-1, b = c-width, d = c-1;
          if (reverse) faces.push(a,c,b, a,d,c);
          else faces.push(a,b,c, a,c,d);
        }
      }
    }
  }
  const strip = (m: Finish, a: P[], b: P[], reverse = false) => grid(m,[a,b],reverse);
  function fan(m: Finish, rim: P[], center: P, reverse = false) {
    const {xyz,faces} = part(m), start = xyz.length/3;
    xyz.push(...center);
    rim.forEach(p => xyz.push(...p));
    for (let i = start+1; i < start+rim.length; i++) {
      if (reverse) faces.push(start,i+1,i);
      else faces.push(start,i,i+1);
    }
  }
  // The arch, hood edge and glass have different sampling densities.
  function join(m: Finish, a: P[], b: P[]) {
    let i = 0, j = 0;
    while (i+1 < a.length || j+1 < b.length) {
      if (j+1 === b.length || (i+1 < a.length && a[i+1][0] < b[j+1][0])) {
        fan(m,[a[i],a[i+1]],b[j]);
        i++;
      } else {
        fan(m,[b[j+1],b[j]],a[i]);
        j++;
      }
    }
  }
  function mount(parent: T.Group, sides: number[]) {
    for (const [material,{xyz,faces}] of parts) {
      const pos: number[] = [], idx: number[] = [];
      for (const s of sides) {
        const base = pos.length/3;
        for (let i = 0; i < xyz.length; i += 3) pos.push(xyz[i],xyz[i+1],s*xyz[i+2]);
        for (let i = 0; i < faces.length; i += 3)
          idx.push(base+faces[i],base+faces[i+(s>0 ? 1:2)],base+faces[i+(s>0 ? 2:1)]);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const n = g.getAttribute("normal");
      if (sides.length === 2) {
        for (let i = 0; i < n.count; i++) {
          if (pos[i*3+2] !== 0) continue;
          const x = n.getX(i), y = n.getY(i), len = Math.hypot(x,y);
          if (len > .001) n.setXYZ(i,x/len,y/len,0);
        }
      }
      parent.add(new T.Mesh(g,material));
    }
  }
  return {grid,strip,fan,join,mount};
}

export function van(): T.Group {
  const car = new T.Group(), shell = coachwork();
  const {grid,strip,fan,join} = shell;
  const finish = (color: number, roughness = .45, metalness = .16) =>
    new T.MeshStandardMaterial({color,roughness,metalness});
  const paint = finish(0xe8e9e6,.29,.32);
  paint.name = "paint";
  const led = new T.MeshBasicMaterial({color:0xe5f7ff,name:"LED"});
  const brake = new T.MeshBasicMaterial({color:0xf32334});
  const signal = new T.MeshBasicMaterial({color:0xff9924});
  brake.name = "brake";
  signal.name = "signal";
  const glass = finish(0x294453,.16,.33), privacy = finish(0x182c3b,.18,.28);
  windowGlass(glass);
  windowGlass(privacy,.57);
  const black = finish(0x10161c,.38), shadow = finish(0x080b10,.88,0);
  const gunmetal = finish(0x414953,.39,.36), silver = finish(0xbcc7d0,.26,.48);
  const chrome = finish(0xdce6eb,.2,.54), ruby = finish(0x85091e,.24);
  const tire = finish(0x202328,.9,0), blue = finish(0x287cb9,.24,.32);
  const front = -1.62, rear = 1.441, radius = .36865;
  const nose = -2.214, tail = 2.274, arch = .465;

  // Stations at the upper fold and glass sill, then the lower swept crease.
  // The return above that crease gets deeper as it climbs onto the rear hip.
  // x, brow y/z, sill y/z, swage y/z, hollow depth, skirt width, floor y.
  const stations = [
    [nose,.805,.934,.902,.916,.543,.939,.004,.928,.215],
    [-2.085,.842,.964,.941,.925,.52,.968,.003,.955,.208],
    [-1.87,.893,.98,.992,.929,.52,.976,.002,.965,.207],
    [front,.923,.981,1.026,.93,.569,.98,.002,.972,.205],
    [-1.35,.937,.976,1.05,.927,.49,.97,.005,.959,.204],
    [-1.155,.943,.967,1.055,.925,.419,.958,.012,.938,.202],
    [-1.06,.944,.965,1.054,.924,.386,.949,.015,.927,.20],
    [-.74,.947,.966,1.051,.923,.36,.939,.022,.921,.198],
    [-.31,.953,.969,1.05,.923,.357,.936,.026,.918,.197],
    [.035,.96,.971,1.054,.924,.37,.938,.031,.92,.197],
    [.36,.969,.973,1.06,.925,.414,.945,.036,.924,.197],
    [.61,.977,.975,1.068,.927,.499,.957,.041,.93,.198],
    [.805,.986,.976,1.076,.928,.615,.973,.043,.94,.2],
    [.976,.995,.978,1.085,.929,.737,.985,.041,.963,.202],
    [1.13,1.004,.98,1.092,.93,.842,.992,.035,.977,.204],
    [1.29,1.014,.982,1.099,.931,.91,.996,.028,.983,.206],
    [rear,1.021,.983,1.105,.932,.937,.996,.02,.984,.21],
    [1.69,1.031,.981,1.114,.931,.94,.991,.015,.977,.22],
    [1.906,1.041,.973,1.12,.929,.914,.982,.011,.969,.246],
    [2.086,1.049,.958,1.123,.923,.885,.967,.006,.956,.274],
    [tail,1.051,.939,1.124,.91,.856,.945,.004,.929,.298],
  ];
  const sill = (x: number): P => {
    const s = sample(stations,x);
    return [x,s[3],s[4]];
  };
  function flank(x: number, rise: number) {
    const [,b,w,h,z,f,k,d,foot,floor] = sample(stations,x);
    const span = Math.min(1,rise/arch);
    const y = radius + rise - Math.max(0,.105-Math.max(0,Math.abs(x+.09)-.86)*.72)*(1-span);
    const base = lerp(foot,.983,Math.sqrt(span));
    const fold = Math.max(y+.027,f);
    const crest = lerp(k,base,Math.min(1,Math.max(0,(fold-f)*6)));
    const notch = crest-d*Math.min(1,(b-fold)*9);
    const low: P[] = [
      [x,floor,foot-.061],[x,lerp(floor,y,.28),foot+.004],
      [x,lerp(floor,y,.62),foot+.008],[x,y,base],
    ];
    const high: P[] = [
      last(low), [x,lerp(y,fold,.46),lerp(base,crest,.54)+.006],
      [x,fold,crest], [x,lerp(fold,b,.24),notch],
      [x,lerp(fold,b,.69),lerp(notch,w,.7)+.009], [x,b,w],
      [x,lerp(b,h,.19),w-.002], [x,lerp(b,h,.65),lerp(w,z,.52)+.003], [x,h,z],
    ];
    return {x,low,high};
  }
  const spans = [[nose,front-arch],[front+arch,rear-arch],[rear+arch,tail]];
  const columns: ReturnType<typeof flank>[] = [];
  const floorLine: UV[] = [[nose,.215],[front-arch,.192],[front+arch,.162],
    [rear-arch,.162],[rear+arch,.222],[2.086,.274],[tail,.298]];
  const underside = (p: P): P => [p[0],sample(floorLine,p[0])[1],.606];
  for (const [l,r] of spans) {
    const xs = [l,...stations.map(s=>s[0]).filter(x=>x>l+.001 && x<r-.001),r];
    const run = xs.map(x => flank(x,0));
    columns.push(...run);
    const levels = range(4).map(j => run.map(c=>c.low[j]));
    strip(black,levels[0],levels[1]);
    grid(paint,levels.slice(1));
    strip(shadow,levels[0].map(underside),levels[0]);
  }
  strip(shadow,floorLine.map(([x,y])=>[x,y,0]),floorLine.map(([x,y])=>[x,y,.606]));
  for (const hub of [front,rear]) {
    // The skin ends at the opening. Roll a painted flange inward to a dark
    // vault and back wall, leaving room for both steering and wheel spin.
    const steps = range(17).map(i=>Math.PI*i/16);
    const ends = [-1,1].map(s=>columns.find(c=>c.x===hub+s*arch)!.low);
    const arc = steps.slice(1,-1).map(t=>flank(hub-arch*Math.cos(t),arch*Math.sin(t)));
    columns.push(...arc);
    const boundary = [...ends[0],...arc.map(c=>c.high[0]),...ends[1].slice().reverse()];
    const rim = (r: number,z: number) => boundary.map(([,y],i): P => {
      const a = steps[Math.min(16,Math.max(i-3,0))];
      const drop = Math.max(0,radius-y);
      return [hub-r*Math.cos(a),radius+r*Math.sin(a)-drop,z-.97*drop*drop];
    });
    const lip = rim(.405,.987), roll = rim(.417,.99695), bevel = rim(.448,.992);
    const vault = lip.map(([x,y]): P => [x,y,.606]);
    grid(paint,[roll,bevel,boundary]);
    strip(paint,lip,roll);
    strip(shadow,vault,lip);
    fan(shadow,[...vault,vault[0]],[hub,radius,.606],true);
    for (const j of [0,boundary.length-1]) {
      const base = underside(boundary[j]);
      fan(shadow,[boundary[j],bevel[j],roll[j],lip[j],vault[j]],base,j===0);
    }
    strip(shadow,[underside(boundary[0]),underside(last(boundary))],[vault[0],last(vault)]);
  }
  columns.sort((a,b)=>a.x-b.x);
  const bands = range(9).map(i=>columns.map(c=>c.high[i]));
  grid(paint,bands.slice(0,3));
  grid(paint,bands.slice(2,6));
  grid(paint,bands.slice(5));

  // Sample the same side sections for fittings rather than laying flat decals
  // across the wheel blisters or the hollow in the sliding door.
  function section(c: typeof columns[number]) {
    return [...c.low.slice(0,3),...c.high];
  }
  function atHeight(points: P[], y: number) {
    let j = 1;
    while (j < points.length-1 && points[j][1] < y) j++;
    const a = points[j-1], b = points[j];
    return lerp(a[2],b[2],(y-a[1])/(b[1]-a[1]));
  }
  const side: Project = (x,y,d) => {
    let i = 1;
    while (i < columns.length-1 && columns[i].x < x) i++;
    const a = section(columns[i-1]), b = section(columns[i]);
    const t = (x-a[0][0])/(b[0][0]-a[0][0]);
    return [x,y,atHeight(a.map((p,j)=>between(p,b[j],t)),y)+d];
  };

  // Horizontal slices of the two bumpers. The last span turns nearly 90
  // degrees to carry the lamps around the corners into the quarter panels.
  const us = [0,.22,.41,.535,.625,.706,.78,.844,.903,.948,.983,1];
  const sweep = [0,.014,.052,.096,.15,.213,.292,.389,.515,.66,.83,1].map((v,i)=>[us[i],v]);
  function fascia(back: boolean, contour: UV[]) {
    const border = section(back ? last(columns):columns[0]);
    const end = border[0][0], dir = back ? 1:-1;
    const point: Project = (u,y,d) => {
      const center = dir*sample(contour,y)[1];
      const turn = sample(sweep,u)[1];
      return [lerp(center,end,turn)+dir*d*(1-u**9),y,u*atHeight(border,y)+d*u**3];
    };
    const ys = [...contour.map(p=>p[0]),...border.map(p=>p[1])]
      .sort((a,b)=>a-b).filter((v,i,a)=>!i || v-a[i-1]>.001);
    const skin = ys.map(y=>us.map(u=>point(u,y,0)));
    const lip = back ? 2:1;
    grid(black,skin.slice(0,lip+1),back);
    grid(paint,skin.slice(lip),back);
    fan(shadow,skin[0],[end,border[0][1],0],!back);
    return {point,edge:last(skin)};
  }
  const frontFace = fascia(false,[
    [.215,2.487],[.249,2.54],[.281,2.558],[.312,2.555],[.39,2.551],
    [.596,2.555],[.674,2.556],[.731,2.557],[.845,2.523],[.902,2.498],
  ]);
  const rearFace = fascia(true,[
    [.298,2.411],[.352,2.526],[.447,2.584],[.506,2.587],[.556,2.566],
    [.582,2.486],[.756,2.48],[.877,2.521],[.947,2.535],[1.045,2.531],[1.124,2.496],
  ]);
  const f = frontFace.point, r = rearFace.point;

  // Cheeks, recessed channels and high fender ridges on the short hood.
  const hood = [frontFace.edge,...[
    [-2.085,.982,-.277,.55],[-1.87,1.034,-.249,1],
    [-1.62,1.078,-.21,1],[-1.35,1.1,-.192,.59],
    [-1.155,1.106,-.184,0],
  ].map(([x,h,bow,k]) => {
    const [,y,w] = sill(x);
    return us.map((u,i): P => [
      x+bow*(1-u*u),lerp(h,y,u**3)+k*[0,0,.002,-.002,-.017,-.02,-.005,.016,.02,.013,.006,0][i],w*u,
    ]);
  })];
  grid(paint,hood.map(row=>row.slice(0,-1)));
  const hoodSide = bands[8].filter(p=>p[0]<=front+arch);
  const fold = hood.map(row=>row[us.length-2]);
  join(paint,hoodSide,fold);

  // Outer eave x/y/z, centreline height and bow. The low cowl leads into
  // a wide curved screen; the tail glass is much steeper and tucked under a lip.
  const canopy = [
    [-1.155,1.055,.925,1.106,-.184],
    [-1.099,1.095,.917,1.146,-.178],
    [-.922,1.222,.889,1.277,-.163],
    [-.68,1.391,.852,1.451,-.128],
    [-.49,1.511,.826,1.577,-.096],
    [-.359,1.586,.806,1.65,-.072],
    [-.31,1.608,.8,1.67,-.062],
    [-.213,1.643,.792,1.698,-.048],
    [-.169,1.653,.789,1.709,-.043],
    [.06,1.677,.784,1.732,-.019],
    [.365,1.686,.784,1.739,0],
    [.391,1.686,.784,1.739,0],
    [.83,1.689,.786,1.74,0],
    [1.38,1.682,.788,1.733,.013],
    [1.855,1.665,.789,1.714,.042],
    [2.036,1.642,.792,1.695,.074],
    [2.086,1.604,.805,1.623,.102],
    [2.106,1.568,.816,1.585,.107],
    [2.177,1.399,.861,1.423,.159],
    [2.253,1.171,.903,1.177,.211],
    [tail,1.124,.91,1.124,.222],
  ];
  const hoops = canopy.map(([x,y,w,h,bow])=>us.map((u): P =>
    [x+bow*(1-u*u),lerp(h,y,.68*u*u+.32*u**7),w*u]));
  hoops[0] = last(hood);
  hoops[hoops.length-1] = rearFace.edge;
  function glazing(start: number, end: number, pane: Finish, stop: number) {
    const rows = hoops.slice(start,end+1);
    grid(pane,rows.slice(1,-1).map(row=>row.slice(0,stop+1)));
    grid(black,rows.map(row=>row.slice(stop,stop+2)));
    for (const i of [start,end-1])
      strip(black,hoops[i].slice(0,stop+1),hoops[i+1].slice(0,stop+1));
    grid(paint,rows.map(row=>row.slice(stop+1)));
  }
  glazing(0,6,glass,8);
  glazing(7,11,privacy,4);
  glazing(16,20,privacy,9);
  grid(paint,hoops.slice(6,8));
  grid(paint,hoops.slice(11,17));

  // Raked A-post with a small fixed quarterlight, paired B and C posts,
  // privacy glass and the kick in the lower edge of the rear quarter window.
  const eave = (x: number): P => {
    const [,y,z] = sample(canopy,x);
    return [x,y,z];
  };
  const windows = [
    // x, header depth, sill kick
    [-.922,.083,0],[-.868,.084,0],[-.792,.082,0],[-.756,.08,0],
    [-.68,.078,0],[-.49,.078,0],[-.359,.079,0],[-.31,.08,0],
    [-.213,.083,0],[-.169,.084,0],[-.058,.086,0],[.06,.087,0],
    [.365,.087,0],[.83,.087,0],[1.106,.087,0],[1.215,.086,0],
    [1.38,.087,0],[1.68,.09,0],[1.855,.097,.006],[1.964,.103,.021],
    [2.036,.119,.053],[2.086,.143,.11],[2.106,.178,.168],
  ];
  const frames = windows.map(([x,head,kick])=>{
    const a = sill(x), b = eave(x), h = b[1]-a[1];
    const at = (v: number, inset = 0): P => {
      const [u,y,z] = between(a,b,v/h);
      return [u,y,z+.013*Math.sin(Math.PI*v/h)-inset];
    };
    return [a,at(kick+.012),at(kick+.034,.005),at(h-head-.024,.006),at(h-head),b];
  });
  const paneRows = range(6).map(k=>frames.map(row=>row[k]));
  join(silver,[frames[0][0],...bands[8].filter(([x])=>x>-.922 && x<2.106),last(frames)[0]],paneRows[1]);
  strip(black,paneRows[1],paneRows[2]);
  strip(black,paneRows[3],paneRows[4]);
  strip(paint,paneRows[4],paneRows[5]);
  for (let i = 1; i < frames.length; i++) {
    const post = [1,3,11,15,22].includes(i);
    strip(post ? black : i<11 ? glass:privacy,frames[i].slice(2,4),frames[i-1].slice(2,4));
  }
  fan(paint,[sill(-1.155),sill(-1.06),...frames[0]],eave(-1.099));
  fan(paint,[...last(frames).slice().reverse(),sill(tail),eave(2.253),eave(2.177),eave(2.106)],
    [2.172,1.233,.892]);

  // A band follows a surface in (u, lower v, upper v) sections. Seal the
  // perimeter of deep bezels to the panel; leave centreline joins open.
  function band(on: Project, m: Finish, d: number, shape: P[], edge?: Finish, base = -.003) {
    const line = (k: number,h: number)=>shape.map(p=>on(p[0],p[k],h));
    const lo = line(1,d), hi = line(2,d), flip = on===r;
    strip(m,lo,hi,flip);
    if (!edge) return;
    const a = line(1,base), b = line(2,base);
    strip(edge,a,lo,flip);
    strip(edge,hi,b,flip);
    if (shape[0][0]!==0) strip(edge,[a[0],lo[0]],[b[0],hi[0]],flip);
    strip(edge,[last(lo),last(a)],[last(hi),last(b)],flip);
  }
  const seam = (path: P[], width: number, m = black) => {
    const a = path.map(([x,y,z]): P => [x+width,y,z+.003]);
    const b = path.map(([x,y,z]): P => [x-width,y,z+.003]);
    strip(m,a,b);
  };
  for (const x of [-1.06,.035]) {
    const c = columns.find(p=>p.x===x)!;
    seam(section(c).slice(2),.0035);
  }
  // The sliding panel cuts across the haunch, then hooks around the arch.
  const dogleg: UV[] = [[.926,.274],[.935,.37],[.957,.506],[1.01,.62],
    [1.075,.702],[1.132,.763],[1.154,.828],[1.16,.859],[1.16,.904],
    [1.16,.969],[1.16,1.006],[1.16,1.024],[1.16,1.064],[1.16,1.093]];
  seam(dogleg.map(([x,y])=>side(x,y,.001)),.004);
  const rocker = columns.filter(c=>c.x>=-1.06 && c.x<=.926);
  const run = [...rocker.map(c=>c.low[2]),side(.926,.274,.002)];
  strip(black,run,run.map(([x,y,z])=>[x,y+.008,z+.002]));
  const track = [1.162,1.21,1.38,1.69,1.906,2.068,2.146];
  const rail = (h: number,d: number) => track.map(x=>side(x,sill(x)[1]-h,d));
  strip(black,rail(.045,.004),rail(.004,.005));
  strip(gunmetal,rail(.031,.009),rail(.022,.009));
  strip(silver,rail(.012,.008),rail(.006,.008));
  for (const x of [-.116,.196]) {
    const handle = (z: number,h: number) => [-.1,-.071,.064,.094].map((dx,i)=>
      side(x+dx,.936+(x+dx)*.018+h*(i===0 || i===3 ? .36:1),i===0 || i===3 ? .005:z));
    strip(black,handle(.009,-.03),handle(.01,.021));
    strip(paint,handle(.013,-.021),handle(.026,-.009));
    strip(paint,handle(.026,-.009),handle(.025,.014));
    strip(chrome,handle(.025,.014),handle(.003,.026));
  }

  // Door-mounted mirrors with a painted cap, amber repeater and inset glass.
  const stem: P[] = [[-.878,1.037,.917],[-.763,1.034,.916],
    [-.737,1.091,.9],[-.843,1.113,.899],[-.878,1.037,.917]];
  const socket = stem.map(([x,y]): P => [x+.028,y+.057,.998]);
  strip(black,stem,socket);
  fan(black,socket,[-.783,1.121,1.026]);
  const mirror = (x: number,w: number,h: number): P[] =>
    [[-.95,-.49],[-.63,-1],[.59,-.92],[.96,-.52],[1,.34],[.81,.81],
      [.37,1],[-.7,.95],[-1,.42],[-.95,-.49]].map(([u,v])=>
        [x-.026*u,1.166+h*v,1.047+w*u]);
  const cap = mirror(-.858,.089,.052), surround = mirror(-.752,.119,.079);
  const edge = mirror(-.725,.116,.076), lens = mirror(-.73,.101,.065);
  fan(paint,cap,[-.889,1.169,1.046]);
  strip(paint,cap,surround,true);
  strip(black,surround,edge,true);
  strip(black,edge,lens,true);
  fan(sideGlass(),lens,[-.718,1.166,1.047],true);
  strip(signal,[[-.893,1.15,1.042],[-.89,1.15,1.128],[-.803,1.145,1.165]],
    [[-.894,1.164,1.042],[-.89,1.166,1.132],[-.803,1.158,1.167]]);

  // Low raised luggage rails. The extrusions tuck into moulded feet at
  // either end, leaving a gap over the crowned sheet metal.
  const rack = [[-.274,1.635,1.652],[-.19,1.661,1.717],[.045,1.704,1.761],
    [.47,1.732,1.77],[1.32,1.724,1.763],[1.794,1.684,1.737],[1.972,1.632,1.677]];
  const bar = (u: number,z: number): P[] => rack.map(([x,y,h])=>[x,lerp(y,h,u),z]);
  strip(black,bar(0,.721),bar(.68,.721));
  strip(gunmetal,bar(.68,.721),bar(1,.712));
  strip(black,bar(1,.712),bar(1,.674));
  strip(black,bar(1,.674),bar(0,.674));
  strip(black,bar(0,.674),bar(0,.721));

  // Overhanging spoiler with a dark underside and high centre brake light.
  const spoiler = (x: number,y: number,z: number): P[] =>
    [0,.27,.62,.92,1].map(u=>[x-.094*u*u,y-.036*u*u,z*u]);
  const top = spoiler(2.367,1.665,.789), lip = spoiler(2.349,1.608,.791);
  const root = spoiler(2.095,1.692,.782), under = spoiler(2.108,1.588,.789);
  strip(paint,root,top);
  strip(paint,under,root);
  strip(paint,top,lip);
  strip(black,lip,under);
  strip(paint,[last(under),last(lip)],[last(root),last(top)]);
  strip(ruby,[[2.359,1.619,0],[2.351,1.619,.226]],[[2.37,1.65,0],[2.362,1.647,.226]],true);
  strip(brake,[[2.366,1.624,0],[2.358,1.624,.205]],[[2.373,1.645,0],[2.365,1.642,.205]],true);

  // XLE front: bowed horizontal shutters below a narrow wing grille.
  // The upper brightwork splits at the nested blue hybrid medallion.
  band(f,shadow,.012,[[0,.287,.685],[.22,.29,.679],[.41,.301,.667],
    [.514,.308,.649],[.543,.31,.621],[.625,.317,.478],[.692,.332,.36]],black);
  for (let i=0; i<8; i++) {
    const y = .32+i*.044, w = .666-i*.023;
    const slat = (h: number,d: number) => [0,.22,.41,.518,w].filter(u=>u<=w)
      .map(u=>f(u,y+h+(.014-.0036*i)*u*u,d));
    strip(black,slat(0,.01),slat(0,.029));
    strip(gunmetal,slat(0,.029),slat(.011,.029));
    strip(i===0 ? silver:gunmetal,slat(.011,.029),slat(.018,.013));
  }
  band(f,silver,.029,[[0,.281,.293],[.22,.285,.297],[.41,.294,.307],
    [.535,.301,.315],[.628,.309,.324],[.704,.321,.341]]);
  band(f,black,.013,[[.605,.596,.627],[.705,.394,.624],[.78,.356,.617],
    [.844,.345,.597],[.895,.373,.553],[.91,.429,.485]],shadow);
  band(f,gunmetal,.02,[[.631,.591,.599],[.78,.544,.561],[.844,.523,.54],[.89,.5,.512]]);
  band(f,chrome,.024,[[.722,.394,.419],[.78,.386,.424],[.844,.398,.439],[.865,.41,.433]]);
  band(f,led,.03,[[.748,.402,.416],[.78,.399,.418],[.838,.41,.429]]);
  band(f,black,.012,[[0,.724,.859],[.115,.743,.856],[.22,.774,.855],
    [.41,.801,.851],[.535,.82,.856]],black);
  band(f,silver,.022,[[0,.718,.734],[.117,.738,.757],[.22,.769,.788],
    [.41,.798,.819],[.535,.814,.832]]);
  band(f,chrome,.019,[[0,.853,.867],[.22,.849,.863],[.41,.847,.861],
    [.535,.849,.864],[.625,.852,.865],[.706,.857,.87],[.78,.864,.875],[.844,.874,.884]]);
  band(f,black,.012,[[.39,.804,.847],[.47,.775,.853],[.535,.722,.855],
    [.625,.705,.86],[.706,.707,.867],[.78,.723,.873],[.844,.742,.881],
    [.903,.765,.888],[.948,.786,.893],[.983,.813,.897],[1,.828,.898]],gunmetal);
  band(f,silver,.022,[[.491,.789,.812],[.535,.753,.821],[.625,.744,.833],
    [.706,.754,.838],[.78,.765,.846],[.844,.779,.853],[.903,.807,.862]]);
  band(f,led,.026,[[.45,.796,.811],[.535,.733,.753],[.625,.717,.74],
    [.706,.72,.744],[.78,.733,.755],[.844,.753,.772],[.905,.779,.79]]);
  for (const u of [.546,.655,.755]) {
    const y = .758+.104*(u-.546);
    band(f,gunmetal,.027,[[u,y,y+.056],[u+.089,y+.008,y+.062]]);
    band(f,led,.032,[[u+.011,y+.009,y+.05],[u+.068,y+.016,y+.055]]);
  }
  band(f,signal,.026,[[.866,.819,.848],[.903,.793,.872],[.948,.81,.883],
    [.983,.836,.887],[1,.848,.889]]);
  band(side,black,.009,[[nose,.827,.9],[-2.085,.854,.919],[-1.967,.927,.936]]);
  band(side,signal,.017,[[nose,.847,.891],[-2.085,.873,.91],[-2.012,.91,.92]]);
  const bonnetLine = hood.map(row=>row[8]);
  strip(black,bonnetLine.map(([x,y,z])=>[x,y+.002,z-.006]),bonnetLine.map(([x,y,z])=>[x,y+.002,z]),true);

  // Rear gate: the red blade wraps onto the side and folds down below
  // the lamp. A scythe-shaped black fin continues the outer edge.
  band(r,black,.011,[[.325,1.038,1.048],[.41,.977,1.067],[.535,.945,1.078],
    [.625,.93,1.085],[.706,.923,1.09],[.78,.907,1.096],[.844,.88,1.098],
    [.903,.857,1.1],[.948,.866,1.1],[.983,.907,1.1],[1,.938,1.1]],black);
  band(r,black,.012,[[.814,.886,.932],[.86,.745,.932],[.903,.65,.962],
    [.948,.732,.948],[.966,.876,.935]]);
  band(r,ruby,.02,[[.351,1.034,1.045],[.41,.994,1.061],[.535,.96,1.072],
    [.625,.957,1.078],[.706,.936,1.084],[.78,.913,1.088],[.844,.878,1.09],
    [.903,.803,1.092],[.948,.892,1.092],[.983,.935,1.091],[1,.948,1.09]]);
  band(r,brake,.028,[[.367,1.032,1.042],[.41,1.025,1.052],[.535,1.027,1.063],
    [.625,1.031,1.07],[.706,1.033,1.074],[.78,1.034,1.079],[.844,1.033,1.081],
    [.903,1.033,1.083],[.948,1.027,1.082],[.983,1.023,1.08],[1,1.021,1.079]]);
  band(r,brake,.028,[[.493,.976,.987],[.625,.967,.985],[.706,.945,.978],
    [.78,.919,.971],[.844,.889,.96],[.903,.813,.996],[.948,.935,1.036]]);
  band(r,chrome,.028,[[.435,1.004,1.018],[.535,.99,1.017],[.625,.992,1.02]]);
  band(r,signal,.03,[[.655,.992,1.019],[.78,.984,1.021],[.845,.977,1.018]]);
  band(side,black,.012,[[1.905,1.076,1.086],[2.017,1.03,1.096],
    [2.086,.993,1.099],[2.184,.94,1.1],[tail,.934,1.1]],black);
  band(side,ruby,.02,[[1.921,1.076,1.082],[2.086,1.005,1.091],[2.184,.957,1.092],[tail,.948,1.09]]);
  band(side,brake,.028,[[1.952,1.071,1.078],[2.086,1.045,1.081],[tail,1.021,1.079]]);
  band(r,black,.01,[[0,.352,.397],[.22,.352,.398],[.41,.353,.4],[.535,.355,.405],
    [.625,.357,.407],[.706,.362,.414],[.78,.371,.424],[.844,.385,.43],[.903,.411,.424]],black);
  band(r,ruby,.015,[[.63,.419,.438],[.706,.423,.45],[.78,.434,.46],
    [.844,.444,.464],[.865,.448,.46]]);
  band(r,black,.008,[[0,.575,.582],[.22,.575,.582],[.41,.575,.582],[.535,.578,.585],
    [.625,.588,.596],[.673,.616,.625]]);
  const hatch = (offset: number) => [[.669,.62],[.692,.657],[.705,.707],[.705,.756],
    [.706,.877],[.707,.952]].map(([u,y])=>r(u+offset,y,.006));
  strip(black,hatch(-.004),hatch(.004));
  band(r,gunmetal,.009,[[0,.628,.854],[.214,.628,.85],[.269,.808,.844]]);
  band(r,black,.017,[[0,.81,.851],[.217,.81,.845],[.26,.826,.842]]);
  // A flat plate sits on the sloped stamping, just below the latch.
  const plate: Project = (z,y,d)=>[2.514+.1*(y-.65)+d,y,-z];
  band(plate,silver,.003,[[0,.645,.8],[.145,.645,.8],[.153,.653,.792]],black,-.045);
  band(plate,blue,.005,[[0,.769,.79],[.146,.769,.79]]);
  band(plate,black,.005,[[.085,.777,.786],[.094,.777,.786]]);

  for (const [on,y] of [[f,.803],[r,1.041]] as const) {
    const oval = (w: number,h: number,dy: number,d: number) => range(11).map(i=>{
      const a = Math.PI*i/10;
      return on(w*Math.sin(a),y+dy-h*Math.cos(a),d);
    });
    const flipped = on===r;
    const outer = oval(.095,.061,0,.019), inner = oval(.083,.052,0,.03);
    strip(black,oval(.095,.061,0,-.003),outer,flipped);
    strip(chrome,outer,inner,flipped);
    fan(blue,inner,on(0,y,.031),flipped);
    strip(chrome,oval(.026,.051,0,.036),oval(.016,.04,0,.036),flipped);
    strip(chrome,oval(.075,.025,.02,.038),oval(.064,.016,.02,.038),flipped);
  }
  shell.mount(car,[1,-1]);

  // Spaced hatch lettering is drawn only once, viewed from +X with -Z
  // to the right. The rear wiper parks just above the glass frit.
  const trim = coachwork();
  const two: UV[] = [[0,1],[1,1],[1,.54],[0,.46],[0,0],[1,0]];
  const zero: UV[] = [[0,0],[1,0],[1,1],[0,1],[0,0]];
  [two,zero,two,two].forEach((digits,i)=>{
    for (let j=1; j<digits.length; j++) {
      const [a,b] = digits[j-1], [u,v] = digits[j];
      const dx = a===u ? .005:0, dy = dx ? 0:.006;
      const z = -.102+i*.057;
      const at = (x: number,y: number) =>
        [plate(z+x*.033-dx,.674+y*.065-dy,.006),plate(z+x*.033+dx,.674+y*.065+dy,.006)];
      trim.strip(gunmetal,at(a,b),at(u,v),dx ? v<b:u>a);
    }
  });
  const letters: UV[][] = [
    [[1,1],[0,1],[0,.53],[1,.47],[1,0],[0,0]],
    [[.5,0],[.5,1]],[[1,1],[0,1],[0,0],[1,0]],
    [[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[1,0],[1,1]],
    [[0,0],[.5,1],[1,0]],
  ];
  letters.forEach((letter,i)=>{
    const strokes = letter.slice(1).map((p,j)=>[letter[j],p]);
    if (i===2) strokes.push([[0,.5],[.86,.5]]);
    if (i===5) strokes.push([[.22,.36],[.78,.36]]);
    for (const [[x,y],[u,v]] of strokes) {
      const a = Math.atan2(v-y,u-x), dx = .091*Math.sin(a), dy = .091*Math.cos(a);
      const at = (h: number,k: number): P[] => [-1,1].map(s=>{
        const z = .107*(2.5-i)+.049*(.5-h+s*dx);
        const [px,py] = r(Math.abs(z),.902+.046*(k+s*dy),.008);
        return [px,py,z];
      });
      trim.strip(gunmetal,at(x,y),at(u,v),true);
    }
  });
  trim.strip(black,[[2.462,1.205,.126],[2.433,1.216,-.49]],
    [[2.458,1.228,.126],[2.428,1.238,-.49]]);
  trim.strip(black,[[2.47,1.195,.136],[2.468,1.199,.041]],
    [[2.453,1.236,.136],[2.452,1.235,.041]]);
  // Small XLE and blue-accented hybrid plaques on the passenger side.
  const badge = (z: number,y: number) => {
    const [x] = r(z,y,.011);
    return [x,y,-z] as P;
  };
  for (const [a,b,h,k] of [[.521,.547,.732,.755],[.521,.547,.755,.732],
      [.556,.556,.732,.755],[.556,.576,.732,.732],[.588,.588,.732,.755],
      [.588,.612,.755,.755],[.588,.606,.744,.744],[.588,.612,.732,.732]]) {
    const d = a===b ? .005:0, v = d ? 0:.005;
    trim.strip(silver,[badge(a,h),badge(b,k)],[badge(a-d,h+v),badge(b-d,k+v)]);
  }
  trim.strip(gunmetal,[badge(.465,.676),badge(.614,.676)],[badge(.465,.703),badge(.614,.703)]);
  for (let i=0; i<6; i++) {
    const z = .477+i*.022;
    trim.strip(silver,[badge(z,.682),badge(z+.012,.682)],[badge(z,.696),badge(z+.012,.696)]);
  }
  trim.strip(blue,[badge(.613,.676),badge(.636,.676)],[badge(.613,.703),badge(.636,.703)]);
  trim.mount(car,[1]);

  // Revolved sidewalls and stepped 17-inch barrel, ten tapered blades,
  // recessed brake disc, five lugs. Everything below is in hub space.
  const wheel = coachwork();
  const ring = (rad: number,z: number,n = 24) => range(n+1).map((i): P=>{
    const a = Math.PI*2*i/n;
    return [rad*Math.cos(a),rad*Math.sin(a),z];
  });
  const inner = ring(.289,-.109), bead = ring(.225,.106);
  wheel.fan(shadow,inner,[0,0,-.109],true);
  wheel.grid(tire,[inner,ring(.352,-.099),ring(radius,-.079),ring(radius,.079),
    ring(.359,.104),ring(.327,.116),ring(.278,.1175),ring(.241,.112),bead]);
  wheel.grid(silver,[bead,ring(.22,.114),ring(.207,.115)]);
  wheel.strip(gunmetal,ring(.207,.115),ring(.199,.058));
  wheel.strip(black,ring(.199,.058),ring(.163,.059));
  wheel.fan(gunmetal,ring(.163,.059),[0,0,.059]);
  for (let i = 0; i < 5; i++) {
    const a = 2*Math.PI*i/5;
    const point = (x: number,y: number,z: number): P =>
      [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z];
    for (const s of [-1,1]) {
      const rail = (d: number,h: number) => [point(.047,s*.012+d*.016,.104+h),
        point(.105,s*.031+d*.018,.112+h),point(.205,s*.05+d*.014,.114+h)];
      const l = rail(-1,0), u = rail(1,0);
      wheel.strip(silver,l,u);
      wheel.strip(gunmetal,rail(-1,-.024),l);
      wheel.strip(gunmetal,u,rail(1,-.024));
    }
    const lug = ring(.009,.115,6).map(([x,y,z])=>point(x+.046,y,z));
    wheel.fan(black,lug,point(.046,0,.115));
  }
  wheel.strip(gunmetal,ring(.071,.064,15),ring(.061,.106,15));
  wheel.strip(silver,ring(.061,.106,15),ring(.029,.116,15));
  wheel.fan(black,ring(.029,.116,15),[0,0,.117]);
  for (const s of [-1,1]) {
    const hub = new T.Group();
    hub.name = "wheel";
    wheel.mount(hub,[s]);
    hub.position.set(front,radius,s*.85979);
    const aft = hub.clone();
    aft.position.set(rear,radius,s*.86995);
    car.add(hub,aft);
  }
  interior(car,"sienna");
  return car;
}
