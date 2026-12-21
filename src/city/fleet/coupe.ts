import * as T from "three";
import { sideGlass } from "./controls";
import { glazing, interior } from "./interiors";

type P = [number, number, number];
type UV = [number, number];
type Surface = (u: number, v: number, depth: number) => P;
const mix = (a: P, b: P, t: number): P => [
  a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
];

// Share vertices within a curved panel, but not across folded sheet-metal edges.
class Panels {
  private parts = new Map<T.Material, { vertices: Map<P, number>; indices: number[] }>();

  face(m: T.Material, a: P, b: P, c: P, d?: P) {
    let part = this.parts.get(m);
    if (!part) {
      part = { vertices: new Map(), indices: [] };
      this.parts.set(m, part);
    }
    const { vertices, indices } = part;
    const index = (p: P) => {
      if (!vertices.has(p)) vertices.set(p, vertices.size);
      return vertices.get(p)!;
    };
    indices.push(index(a), index(b), index(c));
    if (d) indices.push(index(a), index(c), index(d));
  }

  strip(m: T.Material, a: P[], b: P[], closed = false) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      this.face(m, a[i], a[j], b[j], b[i]);
    }
  }

  // Stitch two contours with independent sampling (e.g. wheel arch to shoulder).
  join(m: T.Material, a: P[], b: P[], axis: 0 | 1 | 2 = 0) {
    let i = 0, j = 0;
    while (i + 1 < a.length || j + 1 < b.length) {
      if (j + 1 === b.length || (i + 1 < a.length && a[i + 1][axis] < b[j + 1][axis])) {
        this.face(m, a[i], a[i + 1], b[j]);
        i++;
      } else {
        this.face(m, a[i], b[j + 1], b[j]);
        j++;
      }
    }
  }

  // Convex raised inlay on a local surface. The skirt starts inside its backing.
  inlay(s: Surface, outline: UV[], m: T.Material, depth: number, edge = m, inset = .96, base = -.005) {
    const u = outline.reduce((n, p) => n + p[0], 0) / outline.length;
    const v = outline.reduce((n, p) => n + p[1], 0) / outline.length;
    const ring = (k: number, h: number) => outline.map(([x, y]) => s(u + k * (x - u), v + k * (y - v), h));
    const outer = ring(1, base), inner = ring(inset, depth);
    const [a, b, c] = outer.map(p => new T.Vector3(...p));
    const normal = new T.Vector3(...s(u, v, 1)).sub(new T.Vector3(...s(u, v, 0)));
    if (b.sub(a).cross(c.sub(a)).dot(normal) < 0) {
      outer.reverse();
      inner.reverse();
    }
    this.strip(edge, outer, inner, true);
    const center = s(u, v, depth);
    const cap = inner.map((p): P => [...p]);
    for (let i = 0; i < cap.length; i++) this.face(m, center, cap[i], cap[(i + 1) % cap.length]);
  }

  build(group: T.Group, sides: number[]) {
    for (const [material, { vertices, indices }] of this.parts) {
      const positions: number[] = [], triangles: number[] = [];
      for (const side of sides) {
        const offset = positions.length / 3;
        for (const [x, y, z] of vertices.keys()) positions.push(x, y, side * z);
        for (let i = 0; i < indices.length; i += 3) {
          triangles.push(offset + indices[i], offset + indices[i + (side > 0 ? 1 : 2)],
            offset + indices[i + (side > 0 ? 2 : 1)]);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geometry.setIndex(triangles);
      geometry.computeVertexNormals();
      group.add(new T.Mesh(geometry, material));
    }
  }
}

// Dimensions and stance: 2020 GT fastback, https://www.carmax.com/research/ford/mustang/2020
export function coupe(): T.Group {
  const car = new T.Group();
  const shell = new Panels();
  const metal = (color: number, roughness: number, metalness = .15) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const paint = metal(0xbb3028, .31, .32);
  paint.name = "paint";
  const glass = metal(0x233948, .17, .32);
  glazing(glass);
  const rubber = metal(0x222327, .9, 0);
  const black = metal(0x101319, .43);
  const graphite = metal(0x40464d, .39, .4);
  const alloy = metal(0xb9c1c8, .28, .58);
  const shadow = new T.MeshBasicMaterial({ color: 0x090b0e });
  const lamp = new T.MeshBasicMaterial({ color: 0xe5f6ff, name:"LED" });
  const amber = new T.MeshBasicMaterial({ color: 0xffa024 });
  amber.name="signal";
  const brake = new T.MeshBasicMaterial({ color: 0xe21c29 });
  brake.name = "brake";
  const sequential=brake.clone();
  sequential.name="sequential";
  const front = -1.45, rear = 1.27, radius = .345;
  const oval = (u: number, v: number, w: number, h: number, n = 10): UV[] =>
    Array.from({ length: n }, (_, i) => [u + w * Math.cos(2 * Math.PI * i / n), v + h * Math.sin(2 * Math.PI * i / n)]);

  // The waist pinches in at the door and rises over the rear quarter.
  const waist: P[] = [
    [-2.1,.756,.892], [-1.93,.79,.922], [-1.58,.819,.938], [-1.29,.825,.936],
    [-.97,.803,.916], [-.68,.798,.904], [0,.8,.894], [.47,.818,.903],
    [.79,.866,.929], [1.12,.899,.949], [1.48,.91,.95], [1.88,.919,.932], [2.1,.922,.899],
  ];
  function belt(x: number): P {
    let i = 1;
    while (i < waist.length - 1 && waist[i][0] < x) i++;
    const a = waist[i - 1], b = waist[i];
    return mix(a, b, (x - a[0]) / (b[0] - a[0]));
  }
  function flank(x: number): P[] {
    const top = belt(x), [, y, z] = top;
    return [[x,.15,z-.069], [x,.19,z-.016], [x,.234,z-.022], [x,.303,z-.054],
      [x,radius,z-.052], [x,.525,z-.012], [x,y-.067,z-.018], [x,y-.023,z-.002], top];
  }
  const shoulder: P[] = [];
  const floor = (a: P, b: P) => shell.face(shadow, [a[0],.15,0], [b[0],.15,0], b, a);
  function sides(xs: number[]) {
    const rows = xs.map(flank);
    shoulder.push(...xs.map(belt));
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      shell.strip(black, b.slice(0, 2), a.slice(0, 2));
      shell.strip(paint, b.slice(1), a.slice(1));
      floor(a[0], b[0]);
    }
  }
  function arch(x: number, width: number) {
    const left = flank(x - .48), right = flank(x + .48);
    const crown = [-.38,-.265,-.135,0,.135,.265,.38].map(dx => belt(x + dx));
    shoulder.push(...crown);
    const boundary = [...left, ...crown, ...right.reverse()];
    const loop = (r: number, z: number): P[] => {
      const arc: P[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = Math.PI * i / 16;
        arc.push([x - Math.cos(t) * r, radius + Math.sin(t) * r, z]);
      }
      const leg = (s: number): P[] => [0,.04,.084,.153].map(h =>
        [x + s * (r + (.195 - h) * .04), .15 + h, z - (.195 - h) * .14]);
      return [...leg(-1), ...arc, ...leg(1).reverse()];
    };
    const lip = loop(.374, width - .006), inner = loop(.374, .63);
    const flare = loop(.409, width);
    shell.strip(paint, flare, boundary);
    shell.strip(paint, lip, loop(.409, width));
    shell.strip(black, inner, lip);
    const hub: P = [x, radius, .61];
    for (let i = 1; i < inner.length; i++) shell.face(shadow, hub, inner[i], inner[i - 1]);
    shell.face(shadow, hub, inner[0], inner[inner.length - 1]);
    floor([x-.48,.15,.63], [x+.48,.15,.63]);
  }
  sides([-2.1, front - .48]);
  arch(front, .942);
  sides([front + .48, -.88, -.68, -.3, 0, .47, .65, rear - .48]);
  arch(rear, .9575);
  sides([rear + .48, 1.88, 2.1]);

  // Bumper cross sections, swept back progressively towards each corner.
  const nose: UV[] = [[.15,-2.394],[.18,-2.388],[.205,-2.35],[.36,-2.375],
    [.423,-2.382],[.49,-2.367],[.68,-2.368],[.74,-2.339]];
  const tail: UV[] = [[.15,2.262],[.226,2.32],[.36,2.369],[.41,2.386],
    [.52,2.394],[.62,2.37],[.665,2.326],[.875,2.363],[.925,2.384]];
  const fascia = (profile: UV[], sign: number): Surface => (z, y, depth) => {
    let i = 1;
    while (i < profile.length - 1 && profile[i][0] < y) i++;
    const [lo, a] = profile[i - 1], [hi, b] = profile[i];
    const t = z / .84;
    return [a + (b - a) * (y - lo) / (hi - lo) + sign * (depth - .06*t*t - .092*t**6), y, z];
  };
  const f = fascia(nose, -1), r = fascia(tail, 1);
  const zs = [0,.25,.335,.405,.51,.61,.695,.76,.81,.84];
  function bumper(profile: UV[], s: Surface, back: boolean) {
    const rows = profile.map(([y]) => zs.map(z => s(z, y, 0)));
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = rows.slice(i - 1, i + 1);
      const m = i <= (back ? 2 : 1) ? black : paint;
      shell.strip(m, back ? b : a, back ? a : b);
    }
    const corner = rows.map(row => row[row.length - 1]);
    const side = flank(back ? 2.1 : -2.1);
    shell.join(paint, back ? corner : side, back ? side : corner, 1);
    const base: P = [side[0][0],.15,0];
    const line = [...rows[0], side[0]];
    if (!back) line.reverse();
    for (let i = 1; i < line.length; i++) shell.face(shadow, base, line[i-1], line[i]);
    return rows[rows.length - 1];
  }
  const bonnet = bumper(nose, f, false), trunk = bumper(tail, r, true);

  // Crown, rake and bow at each station, from cowl to the bottom of the backlight.
  const roof = [
    [-.825,.944,.795,.155], [-.788,.967,.789,.145], [-.55,1.108,.733,.119],
    [-.271,1.251,.674,.093], [-.086,1.328,.639,.069], [-.045,1.342,.636,.062],
    [.091,1.365,.629,.044], [.33,1.379,.625,.015], [.535,1.377,.623,-.012],
    [.76,1.351,.624,-.028], [.844,1.335,.627,-.041], [.89,1.324,.633,-.047],
    [1.19,1.242,.658,-.074], [1.51,1.139,.695,-.091], [1.834,1.037,.76,-.114],
    [1.89,1.023,.77,-.119],
  ].map(([x,y,w,bow]) => [0,.33,.59,.78,.915,.971,1].map((t): P =>
    [x + bow*t*t, y - .029*t*t - .01*t**6, w*t]));
  const eaves = roof.map(row => row[6]);
  for (let i = 1; i < roof.length; i++) {
    const a = roof[i-1], b = roof[i];
    const screen = i <= 5 || i >= 11;
    const seal = i === 1 || i === 5 || i === 11 || i === 15;
    shell.strip(screen ? (seal ? black : glass) : paint, a.slice(0,6), b.slice(0,6));
    shell.strip(screen ? black : paint, a.slice(5), b.slice(5));
  }

  // Two longitudinal hood folds, the raised centre and the fender peaks.
  const hood = [bonnet, ...[
    [-2.247,.805,.104,.5], [-2.084,.854,.096,.89], [-1.88,.888,.09,1],
    [-1.5,.927,.088,1], [-1.13,.947,.088,.8], [-.938,.948,.114,.38],
  ].map(([x,y,bow,k]) => zs.map((z,i): P => [
    x + bow*(z/.84)**2,
    y - .04*(z/.84)**2 + k*[0,0,-.009,-.042,-.053,-.039,-.024,-.012,-.016,-.034][i],
    z,
  ]))];
  const deck = [
    [1.986,1.006,-.09], [2.19,.996,-.109], [2.321,1.012,-.132], [2.369,1.006,-.15],
  ].map(([x,y,bow]) => zs.map((z): P => [x + bow*(z/.84)**2, y - .064*(z/.84)**2, z]));
  deck.push(trunk);
  for (const rows of [hood, deck]) {
    for (let i = 1; i < rows.length; i++) shell.strip(paint, rows[i-1], rows[i]);
  }
  const last = <V,>(a: V[]) => a[a.length - 1];
  shell.join(paint, last(hood), roof[0], 2);
  shell.join(paint, last(roof), deck[0], 2);

  // Recessed frameless door glass, gloss-black division post and tapered quarterlight.
  const upper: P[] = [
    [-.563,.938,.796], [-.413,1.031,.767], [-.156,1.174,.713], [.069,1.27,.676],
    [.247,1.305,.659], [.465,1.308,.656], [.671,1.29,.663], [.725,1.281,.666],
    [.965,1.215,.69], [1.209,1.124,.73], [1.432,1.027,.78],
  ];
  const lower: P[] = [
    [-.591,.908,.811], [-.474,.895,.823], [-.19,.895,.828], [.054,.897,.831],
    [.255,.9,.832], [.479,.906,.833], [.699,.917,.834], [.753,.922,.834],
    [1.015,.946,.831], [1.257,.971,.822], [1.444,1.003,.801],
  ];
  const pane = (a: P[], b: P[]) => a.map((p,i): P => {
    const q = mix(p,b[i],.014 / (upper[i][1] - lower[i][1] + .03));
    q[2] -= .006;
    return q;
  });
  const bottom = pane(lower,upper), top = pane(upper,lower);
  shell.strip(black, lower, bottom);
  shell.strip(black, top, upper);
  for (let i = 1; i < upper.length; i++) {
    shell.face(i === 7 || i === 1 ? black : glass, bottom[i-1],bottom[i],top[i],top[i-1]);
  }
  shell.join(paint, [lower[0], ...upper, last(lower)], eaves);
  const sill = [...hood.map(last), eaves[0], ...lower, last(eaves), ...deck.map(last)];
  shell.join(paint, shoulder, sill);

  const door: Surface = (x,y,d) => {
    const profile = flank(x);
    let i = 1;
    while (i < profile.length - 1 && y > profile[i][1]) i++;
    const a = profile[i-1], b = profile[i];
    return [x,y,mix(a,b,(y-a[1])/(b[1]-a[1]))[2]+d];
  };
  for (const x of [-.768,.688]) {
    const cut = flank(x).slice(2).map(([u,y,z],i): P => [u + (i === 0 ? (x < 0 ? .048 : -.062) : 0),y,z+.003]);
    cut.push([x < 0 ? -.635 : .699, x < 0 ? .895 : .915, .832]);
    const edge = cut.map(([u,y,z]): P => [u+.007,y,z]);
    shell.strip(black, edge, cut);
    shell.strip(black, cut, cut.map(([u,y,z]) => [u,y,z-.01]));
    shell.strip(black, edge.map(([u,y,z]) => [u,y,z-.01]), edge);
  }
  shell.inlay(door, [[.406,.743],[.43,.727],[.581,.729],[.614,.756],[.579,.77],[.438,.769]], black,.009);
  shell.inlay(door, [[.419,.751],[.571,.749],[.592,.76],[.566,.775],[.436,.775]], paint,.027,paint,.84);
  shell.inlay(door, [[-.935,.66],[-.827,.66],[-.811,.687],[-.931,.687]], alloy,.005);
  shell.inlay(door, [[-2.083,.39],[-1.957,.397],[-1.95,.424],[-2.078,.42]], amber,.006);
  shell.inlay(door, [[1.819,.427],[2.067,.453],[2.077,.48],[1.846,.46]], brake,.007);

  // Mirror stalk is buried in the sail panel. Cap and reflective face point aft.
  const stalk: Surface = (x,y,d) => [x,y,.818+d];
  shell.inlay(stalk, [[-.535,.924],[-.433,.917],[-.385,.989],[-.474,1.003]], black,.111,black,.56,-.04);
  const mirror: Surface = (z,y,d) => [-.373 + d - .18*(z-.9), y, z];
  const housing: UV[] = [[.856,.98],[.89,.953],[1.01,.96],[1.04,.998],
    [1.029,1.049],[.99,1.068],[.895,1.064],[.861,1.038]];
  const rim = housing.map(([z,y]) => mirror(z,y,0));
  const cap = housing.map(([z,y]) => mirror(.95+(z-.95)*.78,y+.008,-.089));
  shell.strip(paint, rim,cap,true);
  for (let i=0; i<cap.length; i++) shell.face(paint,[-.522,1.014,.944],cap[i],cap[(i+1)%cap.length]);
  shell.inlay(mirror, housing, sideGlass(),.009,black,.8,0);

  // Hood extractors follow the slope between the power bulge and the fender.
  const scoop: Surface = (x,z,d) => [x,.837 + .105*(x+1.88) + .13*(z-.51) + d,z];
  shell.inlay(scoop,[[-1.868,.487],[-1.831,.612],[-1.532,.59],[-1.514,.503]],black,.017,graphite,.86,-.014);
  for (const x of [-1.76,-1.686,-1.612]) {
    shell.inlay(scoop,[[x,.508],[x+.02,.508],[x+.02,.584],[x,.584]],graphite,.027,black,.93,.012);
  }

  // Open at the car centreline so the two halves meet without a vertical seam.
  function recess(s: Surface, outline: UV[], depth: number, surround: T.Material) {
    const outer = outline.map(([z,y]) => s(z,y,-.008));
    const inner = outline.map(([z,y]) => s(z*.975,y*.91+.045*(outline[0][1]+last(outline)[1]),depth));
    if (s === r) { outer.reverse(); inner.reverse(); }
    shell.strip(surround,outer,inner);
    const center = s(0,(outline[0][1]+last(outline)[1])/2, depth);
    for (let i=1; i<inner.length; i++) shell.face(shadow,center,inner[i-1],inner[i]);
  }
  recess(f,[[0,.443],[.342,.443],[.4,.475],[.531,.646],[.493,.687],[0,.692]],.02,black);
  recess(f,[[0,.203],[.444,.203],[.477,.234],[.372,.345],[0,.35]],.016,black);
  for (const [y,w] of [[.25,.429],[.296,.397],[.496,.376],[.544,.412],[.592,.45],[.64,.482]]) {
    shell.inlay(f,[[0,y],[w,y],[w,y+.009],[0,y+.009]],graphite,.027,black,1,.004);
  }
  shell.inlay(f, [[0,.557],[.078,.574],[.095,.598],[.029,.59],[0,.59]],alloy,.045,graphite,.95,.011);
  shell.inlay(f, [[.515,.23],[.723,.226],[.802,.276],[.773,.449],[.658,.411],[.527,.336]],shadow,.018,black,.86,-.02);
  shell.inlay(f, [[.571,.328],[.731,.321],[.772,.363],[.596,.36]],lamp,.031,graphite,.89,.007);
  shell.inlay(f, [[.721,.324],[.765,.332],[.771,.362],[.732,.358]],amber,.038,black,.94,.021);

  // Swept projector housings and the three diagonal LED blades.
  shell.inlay(f, [[.471,.593],[.519,.548],[.7,.544],[.826,.629],[.839,.727],[.608,.671],[.53,.65]],
    black,.023,graphite,.956,-.014);
  shell.inlay(f, oval(.671,.609,.062,.057,12),graphite,.04,alloy,.76,.008);
  shell.inlay(f, oval(.671,.609,.035,.033),lamp,.047,graphite,.88,.034);
  for (const z of [.51,.544,.578]) {
    shell.inlay(f, [[z-.012,.599],[z+.001,.578],[z+.044,.646],[z+.029,.645]], lamp,.038,graphite,.95,.015);
  }
  shell.inlay(f, [[.724,.653],[.807,.65],[.82,.694],[.742,.669]],amber,.039,black,.82,.005);

  // Black deck panel with a stepped triplet of bent, individually bevelled lenses.
  recess(r,[[0,.647],[.395,.647],[.679,.646],[.784,.68],[.812,.847],[.734,.889],[.4,.899],[0,.899]],.024,black);
  for (let i=0; i<3; i++) {
    const z = .371+i*.137, y = .764+i*.004;
    const blade: UV[] = [[z-.052,y-.095],[z+.034,y-.094],[z+.06,y-.008],
      [z+.041,y+.096],[z-.044,y+.098],[z-.022,y-.006]];
    shell.inlay(r,blade,black,.051,graphite,.89,.002);
    const lens: UV[] = blade.map(([u,v]) => [z+(u-z)*.74,y+(v-y)*.896]);
    shell.inlay(r,lens,sequential,.061,black,.88,.037);
  }
  shell.inlay(r, [[0,.74],[.041,.74],[.066,.794],[0,.794]],alloy,.033,graphite,.9,.008);
  shell.inlay(r, [[0,.396],[.205,.396],[.248,.539],[.211,.571],[0,.571]],black,.009,graphite,.95,-.028);
  shell.inlay(r, [[0,.417],[.16,.417],[.16,.55],[0,.55]],alloy,.015,black,.95,.005);
  shell.inlay(r, [[.498,.383],[.752,.389],[.794,.424],[.537,.413]],brake,.014,black,.85,-.01);
  for (const z of [.287,.404]) {
    shell.inlay(r, [[z,.156],[z+.023,.156],[z+.023,.312],[z,.312]], graphite,.025,black,.86);
  }
  for (const z of [.573,.69]) {
    const pipe: Surface = (u,v,d) => [2.365+d,v,u];
    shell.inlay(pipe,oval(z,.262,.055,.055,12),shadow,.001,alloy,.82,-.114);
    const ring = (rad: number) => oval(z,.262,rad,rad,12).map(([u,v]) => pipe(u,v,.003));
    shell.strip(alloy,ring(.045),ring(.055),true);
  }
  shell.build(car,[1,-1]);

  // Revolve the tire, bead, barrel and turned lip about local Z. Right and left
  // wheels use mirrored vertices, not mirrored transforms on the animated pivot.
  const wheel = new Panels();
  const circle = (rad: number, z: number, n = 24) =>
    oval(0,0,rad,rad,n).map(([x,y]): P => [x,y,z]);
  const profile: [number,number,T.Material][] = [
    [.246,-.112,black], [.311,-.119,rubber], [.338,-.102,rubber], [radius,-.08,rubber],
    [radius,.08,rubber], [.338,.102,rubber], [.314,.117,rubber], [.275,.12,rubber],
    [.251,.112,rubber], [.247,.119,alloy], [.231,.119,alloy], [.224,.11,graphite],
    [.224,.054,black], [.182,.054,black], [.169,.056,graphite],
  ];
  const rings = profile.map(([rad,z]) => circle(rad,z));
  for (let i=1; i<rings.length; i++) wheel.strip(profile[i][2],rings[i-1],rings[i],true);
  for (let i=0; i<rings[0].length; i++) {
    const j = (i+1)%rings[0].length;
    wheel.face(black,[0,0,-.112],rings[0][j],rings[0][i]);
    wheel.face(graphite,[0,0,.056],last(rings)[i],last(rings)[j]);
  }
  const rimFace: Surface = (x,y,d) => [x,y,d];
  for (let i=0; i<5; i++) {
    const a = i*Math.PI*2/5, c = Math.cos(a), s = Math.sin(a);
    for (const handed of [-1,1]) {
      const spoke: Surface = (u,v,d) => [u*c-v*s*handed,u*s+v*c*handed,d+.083*u];
      wheel.inlay(spoke,[[.039,-.01],[.114,.004],[.225,.041],[.216,.069],[.105,.032],[.04,.018]],
        alloy,.102,graphite,.91,.066);
    }
    wheel.inlay(rimFace,oval(.043*c,.043*s,.009,.009,6),black,.121,alloy,.73,.11);
  }
  wheel.inlay(rimFace,oval(0,0,.068,.068,15),alloy,.114,graphite,.84,.05);
  wheel.inlay(rimFace,oval(0,0,.03,.03),black,.119,graphite,.8,.111);
  for (const side of [-1,1]) {
    const axle = new T.Group();
    axle.name = "wheel";
    wheel.build(axle,[side]);
    axle.position.set(front,radius,side*.793);
    car.add(axle);
    const aft = axle.clone();
    aft.position.set(rear,radius,side*.827);
    car.add(aft);
  }
  interior(car,"mustang");
  return car;
}
