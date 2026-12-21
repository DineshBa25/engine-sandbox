import * as T from "three";
import { sideGlass } from "./controls";
import { glazing, interior } from "./interiors";

type Point = [number, number, number];
type Surface = T.MeshStandardMaterial | T.MeshBasicMaterial;

// Author the right half, including the returns inside the arches. Reflect
// vertices and winding rather than leaving negative scales for the batcher.
function panels() {
  const parts = new Map<Surface, { positions: number[]; indices: number[] }>();
  function strip(mat: Surface, a: Point[], b: Point[], reverse = false) {
    let p = parts.get(mat);
    if (!p) {
      p = { positions: [], indices: [] };
      parts.set(mat, p);
    }
    // A rail can converge to a point at a panel tip or fan center.
    const { positions, indices } = p;
    function vertex(q: Point, last: number) {
      const j = last*3;
      if (positions[j] === q[0] && positions[j+1] === q[1] && positions[j+2] === q[2]) return last;
      positions.push(...q);
      return positions.length/3-1;
    }
    let left = -1, right = -1;
    for (let i = 0; i < a.length; i++) {
      const x = vertex(a[i],left);
      const y = a[i].every((v,j) => v === b[i][j]) ? x : vertex(b[i],right);
      if (i && left !== right && left !== x) {
        if (reverse) indices.push(left,right,x);
        else indices.push(left,x,right);
      }
      if (i && x !== y && y !== right) {
        if (reverse) indices.push(x,right,y);
        else indices.push(x,y,right);
      }
      left = x;
      right = y;
    }
  }
  function build(parent: T.Group, side: number) {
    for (const [mat, { positions, indices }] of parts) {
      const g = new T.BufferGeometry();
      const xyz = new Float32Array(positions);
      const faces = indices.slice();
      if (side < 0) {
        for (let i = 2; i < xyz.length; i += 3) xyz[i] *= -1;
        for (let i = 0; i < faces.length; i += 3) {
          [faces[i], faces[i+1]] = [faces[i+1], faces[i]];
        }
      }
      g.setAttribute("position", new T.BufferAttribute(xyz, 3));
      g.setIndex(faces);
      g.computeVertexNormals();
      parent.add(new T.Mesh(g, mat));
    }
  }
  return { strip, build };
}

function mix(a: Point, b: Point, t: number): Point {
  return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
}

export function sedan(): T.Group {
  const car = new T.Group();
  const body = panels(), wheel = panels();
  const { strip } = body;
  const metal = (color: number, roughness = .54, metalness = .12) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const light = (color: number) => new T.MeshBasicMaterial({ color });
  const paint = metal(0x94a9bf, .32, .36);
  paint.name = "paint";
  const brake = light(0xd82032);
  brake.name = "brake";
  const glass = metal(0x233947, .19, .28), seal = metal(0x11171d);
  glazing(glass);
  const chrome = metal(0xb8c4ca, .28, .56), graphite = metal(0x39424b, .39, .36);
  const rubber = metal(0x202226, .92, 0), well = metal(0x0d1014, .95, 0);
  const led = light(0xe2f5ff), amber = light(0xff9e35), garnet = metal(0x770d20, .25);
  led.name="LED";
  amber.name="signal";
  const front = -1.47, rear = 1.354, radius = .335;
  const nose = -2.105, tail = 2.11;

  // Longitudinal stations: x, shoulder height, glass sill, half breadth
  // at sill, cantrail height and breadth, crown, sweep of the centerline.
  const sections = [
    [nose, .758, .783, .835, .783, .835, .783, 0],
    [-1.91,.793, .826, .839, .826, .839, .821, 0],
    [-1.47,.832, .882, .837, .882, .837, .867, -.05],
    [-1.04,.854, .913, .825, .924, .821, .932, -.132],
    [-.85, .862, .917, .824, 1.046,.775, 1.071,-.118],
    [-.55, .873, .924, .823, 1.227,.708, 1.272,-.084],
    [-.315,.88,  .93,  .822, 1.339,.668, 1.386,-.051],
    [-.16, .885, .934, .822, 1.378,.652, 1.426,-.024],
    [.045, .891, .939, .821, 1.395,.647, 1.443, 0],
    [.175, .895, .942, .821, 1.397,.646, 1.445, 0],
    [.55,  .906, .952, .82,  1.385,.651, 1.433, .015],
    [.81,  .914, .96,  .819, 1.352,.663, 1.402, .036],
    [1.06, .922, .97,  .818, 1.291,.684, 1.34,  .068],
    [1.10, .923, .972, .818, 1.279,.688, 1.328, .07],
    [1.34, .93,  .986, .817, 1.194,.72,  1.232, .09],
    [1.52, .934, .999, .817, 1.121,.753, 1.15,  .103],
    [1.77, .927, 1.005,.82,  1.015,.816, 1.037, .11],
    [1.98, .91,  .998, .828, .998, .828, 1.018, .046],
    [tail, .882, .986, .835, .986, .835, .986, 0],
  ];
  const sill: Point[] = sections.map(([x,,y,z]) => [x,y,z]);
  const eave: Point[] = sections.map(([x,,,,y,z]) => [x,y,z]);
  function shoulder(x: number): Point {
    const i = sections.findIndex(s => s[0] >= x - 1e-6);
    const a = sections[Math.max(0,i-1)], b = sections[i];
    const t = a === b ? 0 : (x-a[0])/(b[0]-a[0]);
    return [x, a[1]+(b[1]-a[1])*t, .894 - .024*Math.max(0,Math.abs(x)-1.78)/.33];
  }
  const levels = [.15,.199,.256,.335,.475,.63,.727];
  const widths = [.808,.876,.89,.884,.898,.902,.91];
  function flank(x: number, i: number): Point {
    if (i === levels.length) return shoulder(x);
    const taper = .04*Math.max(0,Math.abs(x)-1.78)/.33;
    return [x,levels[i],widths[i]-taper];
  }
  const rows = [...levels,0].map((_,i) => i);
  const cross = (x: number) => rows.map(i => flank(x,i));
  const edge = .445;
  const belt: Point[] = [];
  for (const [start,end] of [[nose,front-edge],[front+edge,rear-edge],[rear+edge,tail]]) {
    const xs = [start,...sections.map(s => s[0]).filter(x => x > start && x < end),end];
    belt.push(...xs.map(shoulder));
    for (let i = 0; i < levels.length; i++) {
      strip(i === 0 ? graphite : paint, xs.map(x => flank(x,i)), xs.map(x => flank(x,i+1)));
    }
    strip(well,xs.map(x => [x,.15,.62]),xs.map(x => flank(x,0)));
  }
  strip(well,[[nose,.15,0],[tail,.15,0]],[[nose,.15,.62],[tail,.15,.62]]);

  // A rolled lip, painted flare and inset liner meet a rectangular opening
  // in the side skin. The tire remains clear of the entire arch when spun.
  for (const axle of [front,rear]) {
    const top = Array.from({length:7},(_,i) => shoulder(axle+(i-3)*edge/4));
    belt.push(...top);
    const boundary = [...cross(axle-edge),...top,...cross(axle+edge).reverse()];
    function arch(r: number, z: number): Point[] {
      const leg = (s: number): Point[] => levels.slice(0,3).map((y,i) =>
        [axle+s*r,y,z-[.068,.022,.009][i]]);
      const arc = Array.from({length:17},(_,i): Point => {
        const t = i*Math.PI/16;
        return [axle-r*Math.cos(t), radius+r*Math.sin(t), z];
      });
      return [...leg(-1),...arc,...leg(1).reverse()];
    }
    const inset = arch(.369,.62).map(([x,y]): Point => [x,y,.62]);
    const lip = arch(.369,.911), roll = arch(.378,.92), flare = arch(.413,.91);
    strip(well,inset,lip);
    strip(paint,lip,roll);
    strip(paint,roll,flare);
    strip(paint,flare,boundary);
    const wall = inset.slice(3,-3);
    strip(well,wall.map(([x]) => [x,.15,.62]),wall);
    for (const sign of [-1,1]) {
      const x = axle+sign*edge, j = sign < 0 ? 0 : lip.length-1;
      strip(well, [inset[j],[x,.15,.62]], [lip[j],flank(x,0)], sign < 0);
    }
  }
  belt.sort((a,b) => a[0]-b[0]);
  function along(path: Point[], x: number) {
    const i = path.findIndex(p => p[0] >= x-1e-6);
    if (i <= 0) return path[i === 0 ? 0 : path.length-1];
    return mix(path[i-1],path[i],(x-path[i-1][0])/(path[i][0]-path[i-1][0]));
  }
  const hips = [...new Set([...belt,...sill].map(p => p[0]))].sort((a,b) => a-b);
  const lower = hips.map(x => along(belt,x)), upper = hips.map(x => along(sill,x));
  const ridge = lower.map((p,i): Point => {
    const [x,y,z] = mix(p,upper[i],.31);
    return [x,y,z+.014];
  });
  strip(paint,lower,ridge);
  strip(paint,ridge,upper);

  // Continuous hood, bowed windscreen, roof and backlight. The outer
  // strips form stamped hood ridges and the painted A and C pillars.
  const spans = [0,.32,.56,.69,.78,.85,.91,.94,1];
  const roof = sections.map(([, , , , , , crown,sweep],i) => {
    const [x,y,z] = eave[i];
    return spans.map((u,k): Point => {
      const fold = i === 1 || i === 2 ? [0,0,.004,.021,.023,.009,.011,.009,0][k] : 0;
      return [x+sweep*(1-u*u),crown+(y-crown)*u**3+fold,z*u];
    });
  });
  function roofPanel(a: Point[], b: Point[], glazed: boolean) {
    if (!glazed) return strip(paint,a,b);
    strip(glass,a.slice(0,7),b.slice(0,7));
    strip(seal,a.slice(6,8),b.slice(6,8));
    strip(paint,a.slice(7),b.slice(7));
  }
  for (let i = 0; i < roof.length-1; i++) {
    const a = roof[i], b = roof[i+1];
    const glazed = (i >= 3 && i < 6) || (i >= 11 && i < 16);
    const start = i === 3 || i === 11, end = i === 5 || i === 15;
    if (start || end) {
      const join = a.map((p,j) => mix(p,b[j],start ? .095 : .91));
      const rim = start ? a : b;
      strip(seal,rim.slice(0,8),join.slice(0,8),end);
      strip(paint,rim.slice(7),join.slice(7),end);
      roofPanel(start ? join : a, end ? join : b,true);
    } else roofPanel(a,b,glazed);
  }

  const windows = sill.slice(3,16).map((p,j) => {
    const q = eave[j+3], height = q[1]-p[1];
    const head = [0,.044,.059,.055,.049,.045,.045,.046,.049,.062,.065,.079,.101][j];
    const at = (d: number) => mix(p,q,d/height);
    if (!j) return [p,p,p,p,p,p,q];
    return [p,at(.009),at(.018),at(height-head-.014),at(height-head-.006),at(height-head),q];
  });
  for (let j = 0; j < windows.length-1; j++) {
    const a = windows[j], b = windows[j+1];
    const pane = j === 5 || j === 9 ? seal : glass;
    [chrome,seal,pane,seal,chrome,paint].forEach((m,k) =>
      strip(m,[a[k],b[k]],[a[k+1],b[k+1]]));
  }
  strip(paint,sill.slice(15,18),eave.slice(15,18));
  strip(paint,sill.slice(2,4),eave.slice(2,4));

  // The shut lines follow the door stamping rather than a flat decal.
  for (const [bottom,top] of [[-.96,-.902],[.102,.12],[.758,1.08]]) {
    const path = levels.slice(1).map((y,i): Point => {
      const x = bottom+(top-bottom)*Math.max(0,(y-.36)/.56);
      return [x,y,widths[i+1]+.002];
    });
    path.push(along(lower,top),along(ridge,top),along(upper,top));
    const line = (d: number): Point[] => path.map(([x,y,z]) => [x+d,y+.001,z+.002]);
    strip(seal,line(.003),line(-.003));
  }
  for (const x of [-.086,.824]) {
    const y = shoulder(x)[1]-.068;
    const grip = (h: number, z: number): Point[] =>
      [[x-.094,y,.895],[x-.067,y+h,z],[x+.066,y+h,z],[x+.094,y,.895]];
    strip(seal,grip(-.019,.918),grip(.019,.918));
    strip(paint,grip(-.011,.939),grip(.009,.939));
    strip(chrome,grip(.009,.939),grip(.017,.914));
    strip(graphite,grip(-.018,.914),grip(-.011,.939));
  }

  // Horizontal sections of each bumper roll into the front and rear
  // fenders. Fascia inlays use the same contour as the underlying skin.
  for (const back of [false,true]) {
    const end = back ? tail : nose, dir = back ? 1 : -1;
    const side = [...cross(end),sill[back ? sill.length-1 : 0]];
    const depths = back ? [.255,.302,.324,.337,.334,.301,.303,.302,.29]
                        : [.313,.342,.33,.324,.326,.332,.319,.303,.277];
    const curve = [1,.993,.958,.903,.831,.735,.572,.47,0];
    function face(u: number, y: number, lift = 0): Point {
      const j = Math.max(1,side.findIndex(p => p[1] >= y-1e-6));
      const k = Math.max(1,spans.findIndex(v => v >= u));
      const v = (y-side[j-1][1])/(side[j][1]-side[j-1][1]);
      const t = (u-spans[k-1])/(spans[k]-spans[k-1]);
      const f = curve[k-1]+(curve[k]-curve[k-1])*t;
      const d = depths[j-1]+(depths[j]-depths[j-1])*v-(back ? .013 : .019);
      const w = side[j-1][2]+(side[j][2]-side[j-1][2])*v;
      return [end+dir*(f*d+lift),y,(w+lift*u*u)*u];
    }
    const skin = side.map(([,y]) => spans.map(u => face(u,y)));
    for (let j = 1; j < skin.length; j++)
      strip(j === 1 ? graphite : paint,skin[j-1],skin[j],back);
    strip(paint,skin[8],roof[back ? roof.length-1 : 0],back);
    strip(well,skin[0],skin[0].map(([,y,z]) => [end,y,z]),!back);
    const band = (mat: Surface, lift: number, points: Point[]) => {
      const line = (k: number, offset = lift) => points.map(p => face(p[0],p[k],offset));
      const lo = line(1), hi = line(2);
      strip(mat,lo,hi,back);
      // Return the edges of the grille blades and raised bezels to the skin.
      if (mat === graphite || mat === seal || mat === garnet || mat === well) {
        const a = line(1,0), b = line(2,0), n = lo.length-1;
        strip(mat,a,lo,back);
        strip(mat,hi,b,back);
        if (points[0][0] > 0) strip(mat,[a[0],lo[0]],[b[0],hi[0]],back);
        if (points[n][0] < 1) strip(mat,[lo[n],a[n]],[hi[n],b[n]],back);
      }
    };
    if (!back) {
      band(seal,.009,[[0,.184,.535],[.32,.187,.53],[.515,.192,.522],
        [.56,.194,.484],[.69,.2,.325],[.78,.209,.244],[.792,.219,.225]]);
      for (let i = 0; i < 7; i++) {
        const y = .224+i*.044, limit = .753-i*.042;
        band(graphite,.024,[0,.32,.56,.69,limit].filter(u => u <= limit)
          .map(u => [u,y+.017*u*u,y+.013+.017*u*u]));
      }
      band(well,.01,[[.704,.471,.52],[.78,.357,.537],[.85,.258,.544],
        [.91,.251,.51],[.929,.269,.416]]);
      band(graphite,.016,[[.765,.471,.489],[.85,.456,.475],[.91,.45,.469]]);
      band(led,.018,[[.833,.318,.343],[.85,.317,.342],[.893,.313,.337]]);
      band(seal,.01,[[0,.555,.688],[.13,.569,.687],[.32,.617,.679],[.48,.655,.68]]);
      band(chrome,.017,[[0,.555,.566],[.13,.569,.581],[.32,.617,.628],[.46,.65,.663]]);
      band(seal,.008,[[.357,.66,.68],[.56,.581,.7],[.69,.592,.722],
        [.78,.606,.732],[.85,.635,.737],[.91,.68,.743],[.94,.698,.745],[.997,.74,.75]]);
      band(chrome,.014,[[.446,.65,.675],[.56,.604,.682],[.69,.613,.701],
        [.78,.629,.717],[.85,.656,.721],[.91,.702,.73]]);
      band(led,.021,[[.435,.647,.663],[.56,.597,.62],[.69,.606,.63],
        [.78,.622,.643],[.85,.649,.667],[.91,.694,.704]]);
      for (const u of [.57,.69,.78]) {
        const y = .636+(u-.57)*.121;
        band(led,.022,[[u,y,y+.044],[u+.064,y+.009,y+.05]]);
      }
      band(amber,.021,[[.85,.673,.696],[.91,.698,.73],[.94,.715,.736],[.98,.737,.743]]);
    } else {
      band(graphite,.013,[[0,.198,.34],[.32,.198,.34],[.56,.198,.346],
        [.69,.199,.364],[.78,.2,.39],[.85,.209,.411],[.91,.248,.408],[.94,.31,.364]]);
      band(garnet,.016,[[.65,.373,.401],[.78,.396,.428],[.85,.424,.448],[.91,.444,.45]]);
      band(seal,.009,[[0,.505,.72],[.22,.509,.719],[.32,.553,.711],[.403,.697,.705]]);
      band(chrome,.017,[[0,.537,.688],[.181,.537,.688]]);
      band(graphite,.021,[[0,.652,.667],[.177,.652,.667]]);
      band(seal,.024,[[.025,.566,.62],[.044,.566,.62]]);
      band(seal,.024,[[.061,.566,.62],[.092,.566,.62]]);
      band(seal,.024,[[.111,.566,.62],[.131,.566,.62]]);
      band(garnet,.011,[[.271,.774,.799],[.32,.732,.811],[.56,.69,.831],
        [.69,.693,.845],[.78,.692,.851],[.85,.675,.857],[.91,.676,.862],[.94,.7,.864],[1,.751,.87]]);
      band(brake,.018,[[.295,.779,.793],[.32,.76,.802],[.56,.776,.819],
        [.69,.788,.832],[.78,.797,.84],[.85,.802,.845],[.91,.803,.85],[.94,.806,.852],[1,.813,.856]]);
      band(brake,.019,[[.47,.716,.727],[.56,.704,.737],[.69,.705,.742],
        [.78,.706,.761],[.85,.692,.817],[.91,.693,.821],[.94,.72,.825],[1,.767,.829]]);
      band(chrome,.02,[[.377,.746,.754],[.56,.743,.762]]);
      band(amber,.021,[[.56,.743,.773],[.69,.75,.786],[.774,.767,.789]]);
      band(seal,.01,[[.886,.672,.697],[.91,.53,.718],[.94,.459,.739],[.958,.704,.751]]);
      // Wrap the tail light onto the quarter panel and roll the deck lip.
      strip(garnet,[[1.828,.854,.897],[1.98,.776,.895],face(1,.751,.011)],
        [[1.828,.866,.897],[1.98,.868,.888],face(1,.87,.011)]);
      strip(brake,[[1.842,.852,.901],[1.98,.823,.898],face(1,.813,.018)],
        [[1.842,.861,.901],[1.98,.857,.893],face(1,.856,.018)]);
      const lip = (dx: number, dy: number): Point[] => skin[8].slice(0,6).map(([x,y,z],i) =>
        [x+dx,y+dy*(1-spans[i]**6),z]);
      strip(paint,lip(-.12,0),lip(-.011,.034));
      strip(graphite,lip(-.011,.034),lip(.008,.02));
      strip(paint,lip(.008,.02),lip(0,0));
      for (const z of [.498,.608]) {
        const pipe = (x: number, r: number): Point[] => Array.from({length:13},(_,i) => {
          const a = i*Math.PI/6;
          return [x,.26+r*Math.cos(a),z+r*Math.sin(a)];
        });
        strip(chrome,pipe(2.33,.052),pipe(2.447,.052));
        strip(chrome,pipe(2.447,.052),pipe(2.447,.044));
        strip(well,pipe(2.447,.044),pipe(2.443,0));
      }
    }
    const cy = back ? .813 : .631;
    for (const [s,mat] of [[1,chrome],[.75,seal],[.38,chrome]] as const) {
      band(mat,.025-.008*s,[[0,cy-.049*s,cy+.049*s],[.06*s,cy-.035*s,cy+.035*s],
        [.083*s,cy-.006*s,cy+.006*s]]);
    }
  }

  // Tapered mirror stalk, shell, lower gasket and inset reflective face.
  const mirror = (x: number, y: number, z: number, w: number, h: number): Point[] =>
    [[-.92,-.52],[-.66,-1],[.72,-.89],[1,-.3],[.93,.61],[.53,.97],
      [-.65,1],[-1,.37],[-.92,-.52]].map(([u,v]) => [x,y+v*h,z+u*w]);
  const base = mirror(-.81,.964,.817,.052,.037);
  const neck = mirror(-.739,.988,.914,.058,.034);
  const cap = mirror(-.771,1.037,.96,.067,.041);
  const frame = mirror(-.677,1.043,.97,.111,.066);
  const lip = mirror(-.645,1.043,.97,.108,.062);
  strip(seal,base,neck,true);
  strip(paint,cap,frame,true);
  strip(seal,frame,lip,true);
  const center = (p: Point): Point[] => Array(9).fill(p);
  strip(paint,center([-.794,1.036,.956]),cap,true);
  strip(sideGlass(),lip,center([-.653,1.043,.97]),true);

  // Turned tire and alloy sections in local axle coordinates, with five
  // split spokes. Both axles share the same geometry on each side.
  function ring(r: number, z: number): Point[] {
    return Array.from({length:25},(_,i) => {
      const t = i*Math.PI/12;
      return [r*Math.cos(t),r*Math.sin(t),z];
    });
  }
  const profile: [number,number,Surface][] = [
    [0,-.09,well],[.255,-.09,rubber],[.305,-.112,rubber],[.33,-.095,rubber],
    [radius,-.072,rubber],[radius,.072,rubber],[.33,.099,rubber],[.306,.117,rubber],
    [.268,.118,rubber],[.245,.111,chrome],[.229,.116,graphite],[.211,.081,well],
    [.179,.059,graphite],[.072,.059,graphite],[.059,.113,chrome],[.04,.119,seal],
    [.024,.119,chrome],[0,.12,chrome],
  ];
  for (let i = 0; i < profile.length-1; i++) {
    const [r,z,m] = profile[i], [r1,z1] = profile[i+1];
    wheel.strip(m,ring(r,z),ring(r1,z1));
  }
  for (let i = 0; i < 5; i++) {
    const t = i*2*Math.PI/5;
    for (const sign of [-1,1]) {
      const spoke = (step: number, depth: number): Point[] =>
        [[.052,.0,.114],[.11,.076,.104],[.19,.242,.113],[.235,.304,.114]]
          .map(([r,a,z]) => {
            const angle = t+sign*a+step*.0125/r;
            return [r*Math.cos(angle),r*Math.sin(angle),z-depth];
          });
      const l = spoke(-1,0), r = spoke(1,0);
      wheel.strip(chrome,l,r);
      wheel.strip(graphite,spoke(-1,.026),l);
      wheel.strip(graphite,r,spoke(1,.026));
    }
  }
  for (const side of [-1,1]) {
    body.build(car,side);
    const group = new T.Group();
    group.name = "wheel";
    group.position.set(front,radius,side*.79);
    wheel.build(group,side);
    const other = group.clone();
    other.position.x = rear;
    car.add(group,other);
  }
  interior(car,"camry");
  return car;
}
