import * as T from "three";
import { steeringWheel, sideGlass } from "./controls";

// 2017 Toyota Prius Two Eco (XW50 liftback), CarMax Brandywine, stock 70327628.
// https://www.carmax.com/car/70327628
// https://cdn.dealereprocess.org/cdn/brochures/toyota/2017-prius.pdf#page=22
// L/W/H 178.7/69.3/58.1 in, wheelbase 106.3, overhangs 37.4/35.0,
// tracks 60.2/60.6. Dimensions rounded to metric production sizes.
type P = [number, number, number];
type Finish = T.MeshStandardMaterial;
type Surface = (u: number, v: number, d: number) => P;
const front = -1.32, rear = 1.38, radius = .1905 + .195 * .65;
const tau = 2 * Math.PI;
const seq = <V,>(n: number, f: (i: number) => V) => Array.from({length:n}, (_,i) => f(i));
const mix = (a: P, b: P, t: number): P =>
  [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
const copy = (p: P): P => [...p];
const close = (path: P[]) => [...path,path[0]];
function sample(path: P[], x: number, axis = 0): P {
  let i = 1;
  while (i < path.length-1 && x > path[i][axis]) i++;
  const a = path[i-1], b = path[i];
  return mix(a,b,(x-a[axis])/(b[axis]-a[axis]));
}

// A reused point carries a continuous normal. A fresh rail makes a hard crease.
// Weld the two halves at z=0; reflect indices as well as positions for the GLB.
function skin() {
  const parts = new Map<Finish, { points: Map<P, number>; triangles: number[] }>();
  function strip(m: Finish, a: P[], b: P[], flip = false) {
    let part = parts.get(m);
    if (!part) parts.set(m, part = {points:new Map(), triangles:[]});
    const { points, triangles } = part;
    const id = (p: P) => {
      if (!points.has(p)) points.set(p,points.size);
      return points.get(p)!;
    };
    if (flip) [a,b] = [b,a];
    for (let i=1; i<a.length; i++) {
      const l = id(a[i-1]), r = id(a[i]), u = id(b[i-1]), v = id(b[i]);
      if (l !== r && l !== u && r !== u) triangles.push(l,r,u);
      if (v !== r && v !== u && r !== u) triangles.push(u,r,v);
    }
  }
  function fan(m: Finish, center: P, path: P[], flip = false) {
    strip(m,path,Array<P>(path.length).fill(center),flip);
  }
  function build(parent: T.Group, signs: number[]) {
    for (const [material,{points,triangles}] of parts) {
      const xyz: number[] = [], index: number[] = [];
      for (const [half,s] of signs.entries()) {
        const ids: number[] = [];
        for (const [[x,y,z],i] of points) {
          if (half && z === 0) ids.push(i);
          else {
            ids.push(xyz.length/3);
            xyz.push(x,y,s*z);
          }
        }
        for (let i=0; i<triangles.length; i+=3) {
          const a=ids[triangles[i]], b=ids[triangles[i+1]], c=ids[triangles[i+2]];
          if (s > 0) index.push(a,b,c);
          else index.push(a,c,b);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
      g.setIndex(index);
      g.computeVertexNormals();
      parent.add(new T.Mesh(g,material));
    }
  }
  return {strip,fan,build};
}

export function hatch(): T.Group {
  const car = new T.Group(), body = skin(), cabin = skin(), wheel = skin();
  const {strip,fan} = body;
  const finish = (color: number, roughness = .52, metalness = .12, name = "") =>
    new T.MeshStandardMaterial({color,roughness,metalness,name,side:T.DoubleSide});
  const paint = finish(0x94c9c1,.29,.33,"paint");
  const brake = finish(0xe21729,.22,.06,"brake"), signal = finish(0xff9623,.24,.04,"signal");
  const black = finish(0x10171d,.37), liner = finish(0x090c10,.95,0);
  const trim = finish(0x343d45), steel = finish(0x65717e,.36,.4);
  const silver = finish(0xc5d0d5,.27,.54), blue = finish(0x197ab8,.25,.32);
  const led = finish(0xe6f8ff,.16,.08,"LED"), red = finish(0x8a1022,.22);
  const rubber = finish(0x212327,.9,0), cloth = finish(0x909497,.97,0);
  const glass = finish(0x28485a,.14,.24), tint = finish(0x203645,.16,.28);
  // Cabin glazing has its own transparent pass. Use a lighter tint up front.
  for (const m of [glass,tint]) {
    m.transparent = true;
    m.opacity = m === glass ? .37 : .58;
    m.depthWrite = false;
  }
  led.emissive.setHex(0x93b7cc);
  brake.emissive.setHex(0x65000a);

  // Sill and fender break. The window base climbs sharply behind the back door.
  const sill: P[] = [
    [-1.8,.764,.813],[-1.56,.811,.82],[-1.32,.849,.823],[-1.09,.872,.815],
    [-.758,.87,.809],[-.183,.881,.807],[.375,.91,.807],[.901,.951,.805],
    [1.211,.984,.802],[1.52,1.034,.796],[1.86,1.048,.776],
  ];
  const crease: P[] = [
    [-1.8,.702,.842],[-1.56,.752,.865],[-1.32,.774,.87],[-.758,.792,.86],
    [-.38,.795,.855],[.39,.82,.859],[.65,.839,.864],[1.38,.933,.872],[1.86,.973,.838],
  ];
  function flank(x: number): P[] {
    const hip = sample(crease,x), [,y,z] = hip;
    const t = (x+1.8)/3.66, w = z-.008;
    return [[x,.145,w-.064],[x,.178,w-.017],[x,.22,w-.005],
      [x,.256+.046*t,w-.011],[x,.303+.092*t,w-.03],[x,.459+.059*t,w+.002],
      [x,.57+.106*t,w+.009],[x,y-.065,w-.005],hip];
  }
  function shoulder(x: number): P[] {
    const a = sample(crease,x), b = sample(sill,x);
    const p = mix(a,b,.27);
    p[2] += .013;
    return [a,p,b];
  }
  const side: Surface = (x,y,d) => {
    const rows = [...flank(x),...shoulder(x).slice(1)];
    return [x,y,sample(rows,y,1)[2]+d];
  };
  const xs: number[] = [];
  const floor = (x: number): P => [x,.13,.53];
  strip(liner,[floor(-1.8),floor(1.86)],[[-1.8,.13,0],[1.86,.13,0]],true);
  function doors(stops: number[]) {
    const rows = stops.map(flank);
    xs.push(...stops);
    for (let i=1; i<rows.length; i++) {
      const a=rows[i-1], b=rows[i];
      strip(liner,[floor(stops[i-1]),floor(stops[i])],[a[0],b[0]]);
      strip(black,b.slice(0,2),a.slice(0,2));
      strip(paint,b.slice(1,4),a.slice(1,4));
      strip(paint,b.slice(3).map(copy),a.slice(3).map(copy));
    }
  }
  const edge = .45;
  doors([-1.8,front-edge]);
  doors([front+edge,-.758,-.38,-.183,.12,.39,.65,rear-edge]);
  doors([rear+edge,1.86]);
  for (const axle of [front,rear]) {
    const left = axle-edge, right = axle+edge;
    const crown = seq(9,i => axle+(i-4)*.092);
    if (axle===front) crown[1] = -1.56;
    xs.push(...crown);
    const surround = [...flank(left),...crown.map(x => sample(crease,x)),...flank(right).reverse()];
    function arch(r: number, z: number): P[] {
      const leg = (s: number): P[] => [.145,.178,.211,.251,.287].map((y,i) =>
        [axle+s*(r+.05*(radius-y)),y,z-[.054,.025,.014,.008,.004][i]]);
      const arc = seq(17,(i): P => {
        const a = i*Math.PI/16;
        return [axle-r*Math.cos(a),radius+r*Math.sin(a),z+.003*Math.sin(a)];
      });
      return [...leg(-1),...arc,...leg(1).reverse()];
    }
    const roll = arch(.36,.877), rim = arch(.351,.87), flare = arch(.398,.866);
    const inner = rim.map(([x,y]): P => [x,y,.53]);
    strip(paint,flare,surround);
    strip(paint,roll,flare.map(copy));
    strip(paint,rim,roll);
    strip(liner,inner,rim);
    fan(liner,[axle,radius,.53],close(inner.map(copy)),true);
    const last = inner.length-1;
    strip(liner,[floor(left),inner[0]],[flank(left)[0],rim[0]]);
    strip(liner,[inner[last],floor(right)],[rim[last],flank(right)[0]]);
    strip(liner,[floor(left),floor(inner[0][0]),floor(inner[last][0]),floor(right)],
      [[left,.145,.53],inner[0],inner[last],[right,.145,.53]]);
  }
  const upper = [...new Set([...xs,...sill.map(p=>p[0]),...crease.map(p=>p[0])])].sort((a,b)=>a-b);
  const shoulders = upper.map(shoulder);
  strip(paint,shoulders.map(r=>r[0]),shoulders.map(r=>r[1]));
  strip(paint,shoulders.map(r=>copy(r[1])),shoulders.map(r=>r[2]));

  // Each fascia is swept from the centre out to the last fender section.
  // Sample the same net for the lamps, intake and tailgate step.
  const spans = [0,.22,.41,.55,.6,.675,.742,.78,.807,.829,.84];
  function bumper(back: boolean) {
    const end = back ? 1.86 : -1.8, dir = back ? 1 : -1;
    const edgeRows = [...flank(end),...shoulder(end).slice(1)];
    // Height, centreline X, amount of bow towards the corners.
    const profile: P[] = back ? [
      [.145,2.088,.4],[.22,2.17,.37],[.302,2.216,.34],[.395,2.25,.33],
      [.484,2.27,.33],[.542,2.26,.34],[.581,2.205,.33],[.605,2.18,.31],
      [.789,2.161,.3],[.837,2.192,.3],[.865,2.164,.32],[.996,2.101,.36],[1.048,2.087,.37],
    ] : [
      [.145,-2.174,.4],[.178,-2.224,.4],[.22,-2.236,.37],[.303,-2.217,.34],
      [.459,-2.242,.32],[.509,-2.27,.33],[.55,-2.254,.34],[.59,-2.233,.36],
      [.637,-2.182,.39],[.676,-2.122,.4],[.702,-2.06,.43],[.764,-1.906,.48],
    ];
    const ys = [...new Set([...profile.map(p=>p[0]),...edgeRows.map(p=>p[1])])].sort((a,b)=>a-b);
    const rows = ys.map(y => {
      const [,x,bow] = sample(profile,y), w = sample(edgeRows,y,1)[2];
      return spans.map((u): P => {
        const t = u/.84;
        return [x+(end-x)*(bow*t*t+(1-bow)*t**10),y,w*t];
      });
    });
    for (let i=1; i<ys.length; i++) {
      const bottom = ys[i] <= (back ? .32 : .178);
      const pane = back && ys[i-1]>=.865 && ys[i]<=.996;
      if (pane) {
        strip(tint,rows[i-1].slice(0,5),rows[i].slice(0,5),true);
        strip(black,rows[i-1].slice(4,6),rows[i].slice(4,6),true);
        strip(paint,rows[i-1].slice(5),rows[i].slice(5),true);
      } else {
        strip(bottom ? trim : paint,rows[i-1],rows[i],back);
      }
    }
    fan(liner,[end,.13,0],rows[0],back);
    fan(liner,edgeRows[0],[[end,.13,0],floor(end)],back);
    const face: Surface = (u,y,d) => {
      let i=1;
      while (i<spans.length-1 && spans[i]<u) i++;
      const [x,,z] = sample(rows.map(row=>mix(row[i-1],row[i],
        (u-spans[i-1])/(spans[i]-spans[i-1]))),y,1);
      const t = u/.84;
      return [x+dir*d*(1-.73*t**6),y,z+d*t**4];
    };
    return {face,top:rows[rows.length-1]};
  }
  const nose = bumper(false), tail = bumper(true);

  // Long, low cowl and the continuous arc up over the front occupants.
  // Edge X and Y, half span, crown rise, fore/aft bow at centre, hood swage.
  const stations = [
    [-1.8,.764,.813,0,0,0],[-1.56,.811,.82,-.007,-.107,1],
    [-1.32,.849,.823,-.003,-.139,1],[-1.09,.872,.815,.01,-.157,.42],
    [-1.03,.91,.794,.017,-.151,0],[-.758,1.07,.745,.031,-.124,0],
    [-.71,1.098,.738,.033,-.12,0],[-.462,1.228,.687,.041,-.088,0],
    [-.23,1.332,.649,.045,-.06,0],[-.183,1.349,.644,.045,-.055,0],
    [-.071,1.381,.631,.047,-.038,0],[.115,1.413,.619,.049,-.015,0],
    [.25,1.422,.615,.053,0,0],[.375,1.418,.618,.052,.01,0],
    [.66,1.393,.626,.05,.023,0],[.901,1.349,.64,.048,.036,0],
    [.947,1.339,.644,.048,.04,0],[1.127,1.295,.659,.047,.055,0],
    [1.211,1.273,.666,.046,.064,0],[1.38,1.222,.681,.044,.083,0],
    [1.52,1.176,.694,.041,.098,0],[1.81,1.067,.754,.03,.111,0],
    [1.86,1.048,.776,.023,.127,0],
  ];
  const roof = stations.map(([x,y,w,rise,bow,fold],i) => {
    if (i===0) return nose.top.map(copy);
    return spans.map((u,j): P => {
      const t=u/.84, rib = [0,0,.005,.02,.01,-.009,.002,.009,.007,.003,0][j];
      return [x+bow*(1-t*t),y+rise*(1-.57*t*t-.43*t**6)+fold*rib,w*t];
    });
  });
  for (let i=1; i<roof.length; i++) {
    const a=roof[i-1], b=roof[i];
    const windshield = i>=4 && i<=9, hatchGlass = i>=16;
    if (windshield || hatchGlass) {
      const frit = i===4 || i===9 || i===16 || i===22;
      const k = hatchGlass ? 6 : 7;
      strip(frit ? black : windshield ? glass : tint,a.slice(0,k+1),b.slice(0,k+1));
      strip(black,a.slice(k,k+2),b.slice(k,k+2));
      strip(paint,a.slice(k+1),b.slice(k+1));
    } else {
      strip(paint,a,b);
    }
  }
  const last = <V,>(a: V[]) => a[a.length-1];
  const hoodGap = (offset: number) => roof.slice(0,4).map((row,i): P => {
    const t = [.12,.35,.67,.93][i]+offset;
    const [x,y,z]=mix(row[4],row[5],t);
    return [x,y+.003,z];
  });
  strip(black,hoodGap(.07),hoodGap(0));
  const hatchEdge = last(roof);
  const rearSeal=tail.top.map(copy);
  rearSeal[rearSeal.length-1]=last(hatchEdge);
  strip(black,hatchEdge,rearSeal);

  // Recessed glass, front vent light, black pillars and floating rear roof.
  // Sweep the outer rubber and top seals right to the points of the daylight opening.
  const pillars = roof.slice(3).map((row,j) => {
    const top = last(row), x = top[0], base = sample(sill,x), h=top[1]-base[1];
    if (j===0 || j===19) return Array<P>(7).fill(top);
    const lip = (offset: number, inset: number): P => {
      const p = mix(base,top,offset/h);
      p[2] += .009*Math.sin(Math.PI*offset/h)-inset;
      return p;
    };
    const head = Math.min(h-.019, x>1.21 ? .065+(x-1.21)*.177 : .061);
    return [base,lip(.011,0),lip(.018,.006),lip(h-head,.006),
      lip(h-head+.012,0),lip(h-head+.019,0),top];
  });
  for (let j=1; j<pillars.length; j++) {
    const a=pillars[j-1], b=pillars[j], post = j===3 || j===10 || j===15;
    const pane = post || j===1 || j>=18 ? black : j<10 ? glass : tint;
    const finishes = [black,trim,pane,black,black,j>=18 ? black : paint];
    finishes.forEach((m,k) => strip(m,[a[k],b[k]],[a[k+1],b[k+1]]));
  }
  // Low spoiler bridges the upper hatch glass and the near-vertical lower pane.
  const wing = (dx: number, h: number): P[] => tail.top.map(([x,y,z],i) => {
    const t=spans[i]/.84;
    return [x+dx*(1-t**6),y+h*(1-.8*t**4),z];
  });
  const lip = wing(.118,.033), underside = wing(.115,-.002);
  strip(black,wing(-.092,.027),lip);
  strip(black,lip.map(copy),underside);
  strip(black,underside.map(copy),wing(-.01,-.023));
  strip(brake,[[2.21,1.056,0],[2.205,1.056,.16],[2.196,1.057,.243]],
    [[2.212,1.075,0],[2.207,1.075,.16],[2.198,1.072,.236]],true);
  strip(paint,[[.715,1.422,0],[.846,1.468,0],[.898,1.462,0],[.924,1.393,0]],
    [[.715,1.421,.006],[.827,1.392,.039],[.904,1.38,.032],[.924,1.389,.004]],true);

  // A ribbon is tabulated as [u, low, high] or [height, inner, outer].
  // The deeper inlays get return walls, so they hold up in grazing views.
  const f = nose.face, r = tail.face;
  function band(s: Surface, m: Finish, d: number, cuts: P[], vertical = false, wall?: Finish) {
    const flip = (s===r) !== vertical;
    const line = (j: number, h: number) => cuts.map(p =>
      vertical ? s(p[j],p[0],h) : s(p[0],p[j],h));
    const a = line(1,d), b = line(2,d);
    strip(m,a,b,flip);
    if (!wall) return;
    const lo=line(1,0), hi=line(2,0);
    strip(wall,lo,a.map(copy),flip);
    strip(wall,b.map(copy),hi,flip);
    if (cuts[0][0]!==0) strip(wall,[lo[0],a[0]],[hi[0],b[0]],flip);
    strip(wall,[last(a),last(lo)],[last(b),last(hi)],flip);
  }
  // Shutter grille under the solid beak. Split the grille at each bend in
  // the valance, rather than bridging it with a plane.
  const mouth = [[.184,.56],[.206,.625],[.22,.638],[.256,.612],[.303,.571],
    [.38,.514],[.459,.455],[.477,.433]];
  for (let i=1; i<mouth.length; i++) {
    const [y,w]=mouth[i-1], [h,v]=mouth[i];
    const rows = [0,.16,.31,.41,.49,.55,.6].filter(u=>u<Math.min(w,v));
    const lo=rows.map(u=>f(u,y,.009)), hi=rows.map(u=>f(u,h,.009));
    lo.push(f(w,y,.009));
    hi.push(f(v,h,.009));
    strip(liner,lo,hi);
    strip(black,[last(lo),last(hi)],[f(w+.018,y,0),f(v+.018,h,0)],true);
  }
  for (let i=0; i<6; i++) {
    const y=.222+i*.041, w=.626-i*.033;
    band(f,trim,.019,[0,.16,.31,.41,.49,.55,w].filter(u=>u<=w).map(u=>[u,y,y+.012]));
  }
  band(f,black,.019,[[0,.313,.471],[.16,.313,.471],[.172,.318,.468]],false,trim);
  band(f,silver,.023,[[0,.327,.461],[.152,.327,.461]]);
  band(f,black,.008,[[0,.531,.574],[.16,.55,.58],[.31,.585,.599],[.408,.609,.615]]);
  band(f,steel,.013,[[.066,.54,.55],[.16,.553,.564],[.31,.588,.596],[.403,.608,.613]]);
  band(f,black,.009,[[.606,.244,.252],[.65,.197,.312],[.7,.193,.39],[.742,.223,.456],
    [.78,.344,.472],[.791,.418,.46]],false,trim);
  band(f,trim,.015,[[.647,.235,.246],[.7,.219,.271],[.742,.259,.371],[.777,.406,.44]]);

  // Forked pre-facelift projector housings. The outer leg drops below
  // the bonnet crease; the other point runs back onto the front fender.
  band(f,black,.012,[[.338,.593,.606],[.41,.558,.628],[.49,.536,.647],[.55,.54,.657],
    [.6,.563,.672],[.65,.579,.69],[.7,.594,.705],[.742,.608,.721],[.78,.635,.736],
    [.81,.672,.747],[.83,.713,.754],[.84,.739,.758]],false,steel);
  band(f,black,.013,[[.399,.712,.72],[.466,.706,.747],[.541,.691,.768],
    [.59,.656,.77],[.621,.672,.764],[.654,.695,.748]],true);
  band(f,silver,.019,[[.367,.588,.6],[.41,.571,.592],[.49,.549,.584],
    [.55,.55,.593],[.6,.57,.619],[.65,.591,.641],[.7,.604,.648]]);
  band(f,led,.025,[[.376,.593,.603],[.41,.578,.59],[.49,.558,.574],[.55,.56,.577],
    [.6,.581,.598],[.65,.602,.62],[.7,.618,.631],[.741,.64,.645]]);
  band(f,led,.021,[[.424,.716,.724],[.496,.715,.741],[.55,.7,.747],
    [.59,.677,.72],[.624,.692,.706]],true);
  band(f,silver,.02,[[.551,.64,.648],[.6,.647,.664],[.65,.658,.679],
    [.7,.676,.694],[.742,.693,.709],[.78,.709,.726],[.81,.729,.741],[.83,.739,.748]]);
  band(f,signal,.028,[[.677,.648,.661],[.7,.648,.674],[.742,.657,.69],
    [.78,.675,.708],[.81,.71,.726]]);
  band(side,black,.005,[[-1.8,.738,.761],[-1.714,.758,.772],[-1.617,.79,.792]]);
  band(side,signal,.009,[[-1.8,.744,.754],[-1.714,.76,.768],[-1.665,.777,.78]]);
  function oval(s: Surface, u: number, y: number, a: number, b: number, d: number, n=12): P[] {
    return close(seq(n,i=>s(u+a*Math.cos(tau*i/n),y+b*Math.sin(tau*i/n),d)));
  }
  const optic = (k: number, d: number) => oval(f,.515,.607,.057*k,.041*k,d);
  strip(silver,optic(.79,.027),optic(1,.018),true);
  strip(steel,optic(.56,.031),optic(.79,.027),true);
  fan(led,f(.515,.607,.039),optic(.56,.031));

  // Lamp towers wrap from the blacked-out D-pillar to the bumper. The
  // long light guides are separate from the clear turn and reverse chambers.
  const tower: P[] = [[.32,.684,.694],[.396,.668,.722],[.484,.65,.735],[.542,.64,.742],
    [.581,.626,.74],[.689,.608,.736],[.758,.569,.757],[.837,.578,.787],
    [.886,.622,.799],[.938,.672,.803],[.997,.696,.783],[1.039,.714,.746]];
  const lensEdge = (t: number) => tower.map(([y,a,b])=>r(a+t*(b-a),y,.011));
  const ridge = lensEdge(.63);
  strip(red,lensEdge(0),ridge);
  strip(red,ridge,lensEdge(1));
  strip(black,tower.map(([y,a])=>r(a,y,0)),lensEdge(0));
  strip(black,lensEdge(1),tower.map(([y,,b])=>r(b,y,0)));
  band(r,brake,.022,[[.34,.686,.694],[.396,.681,.71],[.484,.669,.717],[.542,.652,.707],
    [.581,.641,.702],[.689,.628,.684],[.758,.603,.661],[.82,.615,.665],
    [.869,.656,.702],[.927,.702,.741],[.997,.724,.754],[1.026,.724,.735]],true);
  band(r,brake,.018,[[.749,.711,.744],[.789,.692,.765],[.837,.683,.771],
    [.884,.724,.789],[.923,.746,.791],[.978,.754,.775]],true);
  band(r,silver,.021,[[.596,.7,.725],[.676,.68,.729],[.758,.642,.727],
    [.816,.653,.709],[.844,.673,.697]],true);
  band(r,signal,.027,[[.714,.674,.722],[.76,.65,.721],[.806,.658,.706]],true);
  band(r,led,.026,[[.633,.698,.719],[.695,.682,.72]],true);
  band(r,red,.012,[[.755,.824,.931],[.78,.838,.967],[.81,.888,1.005],
    [.83,.93,1.027],[.84,.962,1.035]],false,red);
  band(r,brake,.021,[[.772,.874,.904],[.8,.904,.938],[.82,.942,.974],[.84,.984,1.018]]);
  band(side,red,.008,[[1.588,.998,1.005],[1.71,.967,1.026],[1.8,.95,1.035],[1.86,.962,1.035]]);
  band(side,brake,.014,[[1.637,.993,1.001],[1.71,.99,1.011],[1.8,.983,1.017],[1.86,.984,1.018]]);
  band(r,black,.007,[[0,.582,.589],[.16,.582,.589],[.31,.583,.59],[.41,.586,.593],
    [.49,.606,.614],[.55,.67,.687],[.59,.739,.752]]);
  band(r,black,.009,[[0,.792,.836],[.16,.792,.836],[.31,.801,.834],[.41,.819,.833],
    [.49,.847,.855],[.55,.856,.866],[.6,.858,.867]]);
  band(r,black,.012,[[0,.606,.778],[.16,.606,.778],[.19,.62,.773]],false,trim);
  band(r,silver,.022,[[0,.618,.769],[.154,.618,.769]]);
  band(r,trim,.025,[[0,.739,.748],[.123,.739,.748]]);
  for (const u of [.027,.064,.104]) band(r,steel,.026,[[u,.654,.71],[u+.023,.654,.71]]);
  band(r,trim,.009,[[0,.243,.319],[.31,.244,.319],[.55,.248,.33],[.65,.274,.34],
    [.742,.311,.353],[.79,.337,.351]]);
  band(r,red,.015,[[.54,.337,.348],[.6,.339,.364],[.65,.351,.369]]);

  // Blue-backed, three-ellipse hybrid medallions. Build only the positive half.
  for (const s of [f,r]) {
    const y = s===f ? .621 : .906;
    const badge = (w: number,h: number,dy: number,d: number) => seq(9,i => {
      const a=i*Math.PI/8;
      return s(i===8 ? 0 : w*Math.sin(a),y+dy-h*Math.cos(a),d);
    });
    const rim = badge(.077,.049,0,.014), inset=badge(.068,.042,0,.02);
    strip(silver,inset,rim,s===f);
    fan(blue,s(0,y,.023),inset,s===r);
    fan(black,s(0,y,.025),badge(.059,.037,0,.024),s===r);
    strip(silver,badge(.05,.014,.013,.029),badge(.061,.021,.013,.027),s===f);
    strip(silver,badge(.012,.029,0,.032),badge(.021,.041,0,.03),s===f);
  }

  // Shut lines trace the flanks, including the dogleg ahead of the rear wheel.
  for (const [foot,top] of [[-.815,-.81],[.24,.302],[.81,1.164]]) {
    const line = flank(foot).slice(2).map(([,y],i) => {
      const t = Math.max(0,(y-.33)/.55);
      return foot+(top-foot)*t*t+(i===0 ? (foot<0 ? .043 : foot>.7 ? -.04 : 0) : 0);
    });
    const path = line.map((x,i)=>flank(x)[i+2]);
    path.push(...shoulder(top).slice(1));
    strip(black,path.map(([x,y,z])=>[x+.003,y,z+.003]),path.map(([x,y,z])=>[x-.003,y,z+.003]));
  }
  band(side,black,.003,[-.81,-.38,.12,.39,.765].map(x=>[x,.217,.223]));
  for (const x of [.102,.972]) {
    const [,h]=sample(crease,x), y=h-.048;
    const grip = (rise: number,d: number): P[] => [-.091,-.063,.051,.079,.094].map((u,i)=>
      side(x+u,y+.093*u+rise*[.38,1,1,.94,.4][i],i===0 || i===4 ? .004 : d));
    strip(black,grip(-.023,.012),grip(.02,.012));
    strip(paint,grip(-.015,.012),grip(-.01,.037));
    strip(paint,grip(-.01,.037),grip(.011,.037));
    strip(paint,grip(.011,.037),grip(.017,.011));
  }
  band(side,silver,.005,[[-.981,.691,.711],[-.857,.694,.714]]);
  band(side,blue,.008,[[-.982,.691,.71],[-.958,.691,.712]]);
  const fuel = (a: number) => oval(side,1.489,.834,a,a,.004,16);
  cabin.strip(black,fuel(.079),fuel(.075));

  // Colour-keyed caps on swept door-mounted stalks.
  const mirror = (x: number,y: number,z: number,w: number,h: number): P[] =>
    close([[-1,.183],[-.752,.91],[.25,1],[.83,.74],[1,.15],[.94,-.52],[.64,-.86],
      [-.57,-1],[-.94,-.62]].map(([u,v])=>[x-.21*u*w,y+v*h,z+u*w]));
  strip(black,mirror(-.647,.879,.794,.061,.034),mirror(-.594,.965,.908,.044,.033));
  const bowl = mirror(-.641,1.014,.938,.068,.043), cap = mirror(-.567,1.015,.949,.099,.066);
  const rim = mirror(-.535,1.016,.951,.098,.064);
  fan(paint,[-.66,1.016,.931],bowl,true);
  strip(paint,bowl,cap);
  strip(black,cap,rim);
  const inset = mirror(-.534,1.016,.951,.087,.055);
  strip(black,rim,inset);
  fan(sideGlass(),[-.53,1.015,.946],inset);
  // Wipers follow the bow at the base of the windscreen.
  const blade = (t: number) => roof[4].slice(0,7).map((p,i): P => {
    const q=mix(p,roof[5][i],t+.072*(1-spans[i]));
    return [q[0],q[1]+.006,q[2]];
  });
  strip(black,blade(.017),blade(.068));
  strip(black,blade(-.125).slice(2,4),blade(.04).slice(2,4));
  body.build(car,[1,-1]);

  // The cabin is asymmetric (US driver's side is +Z). Sections are
  // [height, centre X, half length, half width], with clipped corners.
  type Section = [number,number,number,number];
  let parts=cabin;
  function pad(m: Finish,z: number,cut: number,...levels: Section[]) {
    const rows = levels.map(([y,x,l,w]): P[] => {
      const c=Math.min(cut,w*.8,l*.8);
      return close(c ? [
        [x-l,y,z-w+c],[x-l,y,z+w-c],[x-l+c,y,z+w],[x+l-c,y,z+w],
        [x+l,y,z+w-c],[x+l,y,z-w+c],[x+l-c,y,z-w],[x-l+c,y,z-w],
      ] : [[x-l,y,z-w],[x-l,y,z+w],[x+l,y,z+w],[x+l,y,z-w]]);
    });
    for (let i=1; i<rows.length; i++) parts.strip(m,rows[i-1],rows[i]);
    for (const i of [0,rows.length-1]) {
      const row=rows[i].slice(0,-1).map(copy);
      parts.fan(m,row[0],row.slice(1),i===0);
    }
  }
  function box(m: Finish,x: number,y: number,z: number,l: number,h: number,w: number) {
    pad(m,z,0,[y-h/2,x,l/2,w/2],[y+h/2,x,l/2,w/2]);
  }
  box(liner,.176,.218,0,2.23,.047,1.45);
  box(trim,1.62,.691,0,.84,.053,1.32);
  pad(trim,0,.053,[.41,-.831,.175,.675],[.766,-.836,.29,.727],[.854,-.865,.316,.717]);
  pad(black,0,.046,[.84,-.861,.338,.73],[.886,-.836,.256,.726]);
  pad(black,0,.036,[.88,-.815,.159,.342],[.953,-.854,.109,.279]);
  box(steel,-.67,.9,0,.02,.029,.47);
  box(blue,-.658,.903,.096,.008,.019,.134);
  // Centre instrument binnacle, stacked vents, Entune display and blue selector.
  pad(trim,0,.013,[.53,-.507,.114,.133],[.826,-.565,.061,.168]);
  box(black,-.45,.722,0,.081,.187,.292);
  box(steel,-.405,.716,0,.012,.125,.219);
  box(blue,-.396,.718,0,.007,.107,.194);
  box(black,-.398,.587,0,.045,.062,.25);
  pad(blue,.056,.008,[.558,-.376,.024,.018],[.592,-.348,.025,.025]);
  pad(trim,0,.025,[.246,-.103,.351,.104],[.494,-.091,.323,.117]);
  pad(black,0,.022,[.49,.074,.16,.113],[.533,.079,.147,.102]);
  box(black,-.251,1.325,0,.027,.09,.029);
  pad(black,0,.009,[1.243,-.242,.019,.102],[1.306,-.252,.019,.119]);
  box(steel,-.22,1.274,0,.009,.049,.192);
  for (const sign of [-1,1]) {
    const z=.369*sign;
    pad(trim,.751*sign,.022,[.246,.12,.963,.041],[.736,.155,1.024,.048],[.861,.162,1.018,.044]);
    box(black,-.021,.582,.683*sign,.64,.043,.093);
    box(silver,-.347,.743,.699*sign,.121,.025,.018);
    box(black,-.568,.781,.62*sign,.091,.067,.119);
    box(steel,-.519,.784,.62*sign,.012,.007,.109);
    pad(trim,z,.052,[.279,-.077,.198,.18],[.421,-.107,.249,.238]);
    pad(cloth,z,.047,[.407,-.103,.237,.211],[.471,-.12,.216,.2]);
    pad(trim,z,.038,[.393,.085,.093,.237],[.737,.166,.085,.242],[1.049,.244,.056,.185]);
    pad(cloth,z,.026,[.464,.018,.061,.155],[.747,.099,.057,.159],[1.036,.213,.039,.148]);
    for (const q of [-.07,.07]) box(steel,.255,1.084,z+q,.015,.097,.015);
    pad(cloth,z,.032,[1.093,.257,.063,.131],[1.222,.279,.071,.128],[1.279,.283,.044,.097]);
    pad(trim,.409*sign,.029,[.427,1.046,.091,.28],[.993,1.208,.077,.257]);
    pad(cloth,.409*sign,.028,[.492,.992,.06,.187],[.982,1.151,.047,.185]);
    pad(cloth,.414*sign,.025,[.99,1.209,.059,.116],[1.131,1.237,.051,.096]);
  }
  pad(cloth,0,.048,[.294,.828,.225,.681],[.477,.829,.23,.677]);
  pad(trim,0,.017,[.465,1.046,.087,.147],[.993,1.208,.072,.15]);
  pad(cloth,0,.022,[.982,1.212,.064,.103],[1.069,1.221,.05,.104]);
  box(black,-.472,.758,.366,.243,.086,.098);
  const steering = (r: number,d: number) => close(seq(16,(i): P => {
    const h = r*Math.cos(tau*i/16);
    return [-.354-.35*h+d,.778+h,.366+r*Math.sin(tau*i/16)];
  }));
  parts=skin();
  const grip = [steering(.16,-.019),steering(.18,0),steering(.16,.019),steering(.14,0)];
  for (let i=0; i<4; i++) parts.strip(black,grip[i],grip[(i+1)%4]);
  box(trim,-.354,.775,.366,.03,.038,.302);
  box(black,-.332,.767,.366,.051,.115,.129);
  pad(steel,.366,0,[.627,-.3,.013,.026],[.74,-.338,.02,.048]);
  steeringWheel(car,[-.354,.778,.366],.35,rim=>parts.build(rim,[1]));
  cabin.build(car,[1]);

  // P195/65R15. Revolve the casing and wheel barrel about local Z, then
  // fit the Two Eco's two-tone aero covers and five swept silver blades.
  const polar = (a: number,r: number,z: number): P => [r*Math.cos(a),r*Math.sin(a),z];
  const circle = (r: number,z: number) => close(seq(24,i=>polar(tau*i/24,r,z)));
  const section: [number,number,Finish][] = [
    [.225,-.087,black],[.298,-.0975,rubber],[radius,-.067,rubber],
    [radius,.067,rubber],[.31,.084,rubber],[.275,.0975,rubber],
    [.213,.09,rubber],[.203,.088,black],[.193,.093,silver],
    [.18,.088,trim],[.169,.059,black],[.073,.059,black],[.055,.096,steel],
    [.026,.097,silver],[.022,.1,trim],
  ];
  const rings = section.map(([r,z])=>circle(r,z));
  wheel.fan(black,[0,0,-.087],rings[0],true);
  for (let i=1; i<rings.length; i++) wheel.strip(section[i][2],rings[i-1],rings[i]);
  wheel.fan(silver,[0,0,.101],last(rings));
  for (let i=0; i<5; i++) {
    const a=tau*i/5;
    const rail = (k: number,h: number): P[] =>
      [[.048,0,.44,.097],[.093,.044,.335,.099],[.148,.139,.233,.097],[.198,.148,.258,.092]]
        .map(([r,b,w,z])=>polar(a+b+k*w,r,z+h));
    const l=rail(-1,0), mid=rail(.28,.004), right=rail(1,0);
    wheel.strip(silver,l,mid);
    wheel.strip(silver,mid,right);
    wheel.strip(steel,rail(-1,-.032),l);
    wheel.strip(steel,right,rail(1,-.032));
    const edge = (k: number): P[] => [[.086,.4,.092],[.144,.57,.093],[.191,.54,.095]]
      .map(([r,t,z])=>polar(a+t+k*.115,r,z));
    wheel.strip(trim,edge(-1),edge(1));
    const [x,y]=polar(a,.042,0);
    const lug = (r: number,z: number) => close(seq(6,(j): P =>
      [x+r*Math.cos(tau*j/6),y+r*Math.sin(tau*j/6),z]));
    wheel.strip(steel,lug(.011,.098),lug(.008,.102));
    wheel.fan(black,[x,y,.1],lug(.008,.102));
  }
  for (const sign of [-1,1]) {
    const pivot = new T.Group();
    pivot.name = "wheel";
    pivot.position.set(front,radius,.765*sign);
    wheel.build(pivot,[sign]);
    const aft = pivot.clone();
    aft.position.set(rear,radius,.77*sign);
    car.add(pivot,aft);
  }
  return car;
}
