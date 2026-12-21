import * as T from "three";
import { sideGlass } from "./controls";
import { glazing, interior } from "./interiors";

type Point = [number, number, number];
type Layer = [y: number, nose: number, tail: number, halfWidth: number, cut: number];
type Material = T.MeshStandardMaterial;

// Flat facets, batched by finish. All coordinates are in metres.
function surfaces() {
  const batches = new Map<Material, number[]>();
  function face(m: Material, points: Point[], winding = 1) {
    let data = batches.get(m);
    if (!data) batches.set(m, data = []);
    if (winding < 0) points = points.slice().reverse();
    for (let i = 2; i < points.length; i++)
      data.push(...points[0], ...points[i - 1], ...points[i]);
  }

  function join(m: Material, a: Point[], b: Point[], winding = 1) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      face(m, [a[i], a[j], b[j], b[i]], winding);
    }
  }

  function solid(m: Material, rings: Point[][]) {
    face(m, rings[0], -1);
    for (let i = 1; i < rings.length; i++) join(m, rings[i - 1], rings[i]);
    face(m, rings[rings.length - 1]);
  }

  function box(m: Material, x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    const l = x - dx / 2, r = x + dx / 2, n = z - dz / 2, f = z + dz / 2;
    solid(m, [y - dy / 2, y + dy / 2].map(h => [[l,h,n], [l,h,f], [r,h,f], [r,h,n]]));
  }

  function loop([y, l, r, w, c]:Layer):Point[] {
    return [
      [l,y,c-w], [l,y,w-c], [l+c,y,w], [r-c,y,w],
      [r,y,w-c], [r,y,c-w], [r-c,y,-w], [l+c,y,-w],
    ];
  }

  function loft(m: Material, ...layers: Layer[]) {
    solid(m, layers.map(loop));
  }

  function skirt(m:Material,...layers:Layer[]) {
    const hoops=layers.map(loop);
    for(let i=1;i<hoops.length;i++) join(m,hoops[i-1],hoops[i]);
  }

  function meshes() {
    return Array.from(batches, ([m, data]) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(data, 3));
      g.computeVertexNormals();
      return new T.Mesh(g, m);
    });
  }
  return { face, join, solid, box, loft, skirt, meshes };
}

export function suv(): T.Group {
  const car = new T.Group();
  const finish = (color: number, roughness = .75, metalness = 0, name = "") => {
    const m = new T.MeshStandardMaterial({ color, roughness, metalness });
    m.name = name;
    return m;
  };
  const paint = finish(0x749596, .32, .22, "paint");
  const brake = finish(0xec2532, .26, 0, "brake");
  const rubber = finish(0x202125);
  const black = finish(0x101419);
  const trim = finish(0x30353a);
  const top = finish(0x42484d);
  const steel = finish(0x717c84, .42, .4);
  const alloy = finish(0xbcc6ca, .32, .48);
  const glass = finish(0x263d4d, .18, .25);
  const sky = finish(0x405969, .2, .25);
  glazing(sky);
  glazing(glass,.54);
  const white = finish(0xeafaff, .22,0,"LED");
  white.emissive.setHex(0x93b7cc);
  const amber = finish(0xff9c25, .3, 0, "signal");
  const axles = [-1.603, 1.346];
  const sides = [-1, 1];
  const radius = .415;
  const { face, join, solid, box, loft, skirt, meshes } = surfaces();

  // The wheel is built with its outboard face toward +Z. Reuse its
  // buffers for the opposite side and the non-rotating tailgate spare.
  const wheel = surfaces();
  const step = Math.PI / 12;
  const polar = (i: number, r: number, z: number): Point =>
    [r * Math.cos(i * step), r * Math.sin(i * step), z];
  const ring = (r: number, z: number) => Array.from({ length: 24 }, (_, i) => polar(i,r,z));
  let last = ring(.334, -.137);
  wheel.face(rubber, last, -1);
  function turn(m: Material, r: number, z: number) {
    const next = ring(r, z);
    wheel.join(m, last, next);
    last = next;
  }
  turn(rubber, .404, -.107);
  turn(rubber, .404, .107);
  turn(rubber, .37, .136);
  turn(rubber, .31, .143);
  turn(rubber, .231, .13);
  turn(black, .226, .135);
  turn(alloy, .218, .142);
  turn(steel, .194, .142);
  turn(trim, .184, .097);
  wheel.face(black, last);
  for (let i = 0; i < 24; i++) {
    // Stagger the shoulders of the tread across the crown.
    const d = i % 2 ? .19 : -.19;
    const lug = (r: number): Point[] => [
      polar(i,r,-.111), polar(i+.72,r,-.111),
      polar(i+.72+d,r,.111), polar(i+d,r,.111),
    ];
    const cap = lug(radius);
    wheel.join(rubber, lug(.392), cap);
    wheel.face(rubber, cap);
    if (i % 4 !== 0) continue;
    const spoke = (z: number): Point[] => [
      polar(i-1.32,.06,z), polar(i-.46,.198,z), polar(i+.46,.198,z), polar(i+1.32,.06,z),
    ];
    wheel.join(steel, spoke(.096), spoke(.135));
    wheel.face(alloy, spoke(.135));
    const [x,y] = polar(i,.056,0);
    wheel.box(black, x,y,.144, .019,.019,.014);
  }
  wheel.solid(steel, [ring(.078,.096), ring(.078,.143)]);
  wheel.solid(trim, [ring(.041,.142), ring(.037,.154)]);
  const parts = wheel.meshes();
  for (const x of axles) {
    box(black, x,radius,0, .125,.125,1.51);
    for (const s of sides) {
      const pivot = new T.Group();
      pivot.name = "wheel";
      pivot.position.set(x,radius,s*.816);
      for (const part of parts) {
        const mesh = part.clone();
        if (s < 0) mesh.rotation.y = Math.PI;
        pivot.add(mesh);
      }
      car.add(pivot);
    }
  }
  const spare = new T.Group();
  spare.position.set(2.251,1.075,0);
  spare.rotation.y = Math.PI / 2;
  spare.add(...parts);
  car.add(spare);

  // Recessed chassis and sheet metal. The sides stop at the arches rather
  // than passing through the tires; each opening has a return and a liner.
  loft(black, [.26,-2.04,1.83,.47,.11], [.43,-2.24,2,.6,.09], [.59,-2.24,2,.6,.09]);
  for(const x of axles) box(black,x,.813,0,1.066,.47,1.18);
  const belt = 1.052, wall = .878, floor = .455;
  const edge = .545;
  for (const s of sides) {
    const panel = (m: Material, xy: [number,number][], w = wall) =>
      face(m, xy.map(([x,y]) => [x,y,w*s]), s);
    const gaps = [[-2.208,axles[0]-edge], [axles[0]+edge,axles[1]-edge], [axles[1]+edge,1.985]];
    for (const [a,b] of gaps) {
      panel(paint, [[a,floor],[b,floor],[b,belt],[a,belt]]);
      face(trim, [[a,floor,.58*s],[b,floor,.58*s],[b,floor,wall*s],[a,floor,wall*s]], s);
    }
    for (const x of axles) {
      const arc = (i: number, r: number, w: number): Point => {
        const angle = Math.PI * i / 14;
        return [x-r*Math.cos(angle), floor+r*.94*Math.sin(angle), w*s];
      };
      for (let i = 0; i < 14; i++) {
        const a = arc(i,edge,wall), b = arc(i+1,edge,wall);
        face(paint, [a,b,[b[0],belt,b[2]],[a[0],belt,a[2]]], s);
        const flare = (m: Material, r: number, w: number, r2: number, w2: number) =>
          face(m, [arc(i,r,w),arc(i+1,r,w),arc(i+1,r2,w2),arc(i,r2,w2)], -s);
        flare(trim,edge,wall,.53,.951);
        flare(top,.53,.951,.514,.965);
        flare(trim,.514,.965,.477,.965);
        flare(black,.477,.965,.477,.59);
      }
      for (const i of [0,14]) {
        face(trim, [arc(i,edge,wall),arc(i,.53,.951),arc(i,.514,.965),
          arc(i,.477,.965),arc(i,.477,.59),arc(i,edge,.59)], i === 0 ? -s : s);
      }
    }
    for (const [x,end] of [[-2.208,-2.293],[1.985,2.07]]) {
      face(paint, [[x,floor,s*wall],[end,floor,s*.793],[end,belt,s*.793],[x,belt,s*wall]],
        x < 0 ? -s : s);
    }
    box(trim,-.13,.464,.858*s, 1.89,.094,.085);
    box(black,-.13,.389,.899*s, 1.8,.07,.15);
    box(steel,-.13,.392,.974*s, 1.72,.023,.006);
    for (const x of [-.79,.53]) box(trim,x,.391,.72*s,.088,.063,.33);

    // Door shuts, rear dogleg, pulls and front fender identification plate.
    for (const x of [-.904,.079,.99]) {
      const y = x > .9 ? .863 : .51;
      panel(black, [[x-.005,y],[x+.005,y],[x+.005,belt],[x-.005,belt]],.88);
    }
    panel(black, [[-.909,.51],[.798,.51],[.798,.521],[-.909,.521]],.88);
    for (const x of [-.083,.826]) {
      box(black,x,1.007,.881*s,.175,.046,.016);
      box(trim,x,1.013,.897*s,.15,.026,.026);
    }
    box(trim,-1.061,.96,s*.879,.103,.073,.008);
    box(amber,-1.061,.976,s*.885,.076,.014,.006);
    box(amber,-2.162,.875,s*.881,.071,.032,.009);
  }
  box(paint,-2.252,.842,0,.082,.42,1.586);
  box(paint,2.025,.817,0,.09,.47,1.586);
  skirt(paint, [belt,-2.293,2.07,wall,.085], [1.112,-2.293,2.07,.884,.091],
    [1.153,-2.278,2.064,.861,.075], [1.173,-2.244,2.055,.834,.058]);
  box(paint,-1.59,1.161,0,1.31,.025,1.57);
  box(trim,1.985,1.161,0,.131,.025,1.557);

  // Clamshell hood with raised fender crests and black trail sights.
  loft(black,[1.171,-2.242,-.924,.76,.042],[1.177,-2.238,-.928,.753,.04]);
  loft(paint,[1.177,-2.237,-.929,.749,.04],[1.21,-2.19,-.949,.693,.036]);
  for (const s of sides) {
    box(black,-2.086,1.191,.788*s,.206,.05,.049);
    box(trim,-2.147,1.23,.788*s,.077,.044,.043);
  }

  // Hardtop and tapered greenhouse. Project the glazing onto the sloped
  // faces so the borders form the A/B/C pillars without intersecting glass.
  loft(black,[1.756,-.601,2.01,.773,.046],[1.793,-.598,2.019,.787,.05]);
  loft(top,[1.791,-.601,2.019,.787,.05],[1.845,-.584,2.012,.785,.066],
    [1.871,-.545,1.982,.75,.067]);
  for (const z of [-.56,-.28,0,.28,.56]) box(top,1.07,1.873,z,1.64,.01,.05);
  for (const x of [.145,1.022]) box(trim,x,1.871,0,.014,.006,1.49);
  for (const s of sides) {
    const windowPoint = (x: number, y: number, inset = 0): Point =>
      [x,y,s*(.846 - (y-1.166)*.081/.603 + inset)];
    // Separate full-height posts and rails, not an opaque box behind the panes.
    const span=(a:number,b:number,c:number,d:number,y=1.218,h=1.716,m=trim)=>
      face(m,[windowPoint(a,y),windowPoint(b,y),windowPoint(d,h),windowPoint(c,h)],s);
    span(-.88,2.017,-.85,2.011,1.166,1.218);
    span(-.574,1.98,-.551,1.978,1.716,1.766);
    let l=-.85,u=-.574;
    for (const [a,b,rake] of [[-.801,.025,.272],[.139,.938,0],[1.106,1.876,0]]) {
      span(l,a,u,a+rake);
      span(a,b,a+rake,b,1.218,1.716,a>1 ? glass:sky);
      l=u=b;
    }
    span(l,2.011,u,1.98);
    face(paint, [windowPoint(-.861,1.174),windowPoint(-.822,1.174),
      windowPoint(-.494,1.752),windowPoint(-.533,1.752)], s);
    box(black,.548,1.178,s*.839,2.884,.029,.021);
    box(trim,-.888,1.236,s*.857,.108,.121,.122);
    box(black,-.84,1.267,s*.959,.096,.048,.176);
    const mirror = new T.Group();
    const shell = surfaces();
    shell.loft(trim,[1.26,-.912,-.764,.081,.023],[1.294,-.931,-.757,.106,.028],
      [1.398,-.917,-.757,.104,.025],[1.421,-.895,-.77,.086,.021]);
    shell.box(sideGlass(),-.756,1.342,0,.006,.102,.153);
    shell.box(white,-.926,1.321,0,.009,.018,.145);
    mirror.position.z = s*.994;
    mirror.add(...shell.meshes());
    car.add(mirror);
  }
  for (const s of sides) {
    const end = (y: number) => s < 0 ? -.922+(y-1.166)*.337/.603 : 2.051-(y-1.166)*.044/.603;
    const p = (z: number,y: number,d = .006): Point => [end(y)+s*d,y,z];
    const aperture=[p(-.745,1.242),p(-.723,1.211),p(.723,1.211),p(.745,1.242),
      p(.674,1.698),p(.646,1.723),p(-.646,1.723),p(-.674,1.698)];
    const edge=[p(-.804,1.187),p(-.79,1.166),p(.79,1.166),p(.804,1.187),
      p(.718,1.742),p(.704,1.764),p(-.704,1.764),p(-.718,1.742)];
    join(black,edge,aperture,-s);
    face(s<0 ? sky:glass,aperture,-s);
    for(const side of sides) {
      const q=(x:number,y:number):Point=>[x,y,side*(.846-(y-1.166)*.081/.603)];
      face(trim,[p(side*.79,1.166),q(s<0 ? -.88:2.017,1.166),q(s<0 ? -.551:1.978,1.764),
        p(side*.704,1.764),p(side*.718,1.742),p(side*.804,1.187)],s*side);
    }
    for (const z of s < 0 ? [-.352,.324] : [0])
      face(black,[p(z-.298,1.23,.011),p(z+.28,1.267,.011),p(z+.28,1.282,.011),p(z-.298,1.245,.011)],-s);
  }

  // Radiused grille surround, recessed vents, circular DRLs and crossbars.
  const grille = (x: number, w: number, h: number, c: number): Point[] => {
    const a = .939-h, b = .939+h;
    return [[x,a,c-w],[x,a,w-c],[x,a+c,w],[x,b-c,w],
      [x,b,w-c],[x,b,c-w],[x,b-c,-w],[x,a+c,-w]];
  };
  solid(trim,[grille(-2.281,.817,.204,.077),grille(-2.315,.799,.19,.075)]);
  face(black,grille(-2.316,.77,.166,.061));
  for (let i = -5; i <= 5; i++) box(trim,-2.321,.939,i*.079,.014,.296,.022);
  box(top,-2.33,.939,0,.023,.087,1.23);
  for (let i = -2; i <= 2; i++) box(alloy,-2.343,.939,i*.072,.007,.031,.047);
  for (const s of sides) {
    const circle = (x: number, r: number): Point[] => ring(r,0).map(([z,y]) => [x,.939+y,.601*s+z]);
    solid(black,[circle(-2.31,.171),circle(-2.344,.163)]);
    join(steel,circle(-2.344,.152),circle(-2.353,.135));
    join(white,circle(-2.353,.135),circle(-2.353,.113));
    join(trim,circle(-2.353,.113),circle(-2.348,.112));
    face(trim,circle(-2.348,.112));
    face(alloy,circle(-2.35,.068));
    face(white,circle(-2.352,.046));
    box(white,-2.355,.939,s*.521,.01,.041,.216);
    box(amber,-2.353,.939,s*.738,.017,.043,.093);
  }
  loft(trim,[.459,-2.336,-2.127,.814,.068],[.523,-2.396,-2.124,.91,.091],
    [.674,-2.396,-2.124,.91,.091],[.717,-2.366,-2.129,.863,.064]);
  loft(steel,[.303,-2.112,-1.96,.414,.055],[.478,-2.349,-2.037,.48,.045]);
  box(black,-2.395,.595,0,.02,.112,.783);
  for (const s of sides) {
    box(black,-2.386,.589,.692*s,.03,.118,.207);
    box(white,-2.401,.589,.692*s,.008,.057,.137);
    box(black,-2.345,.467,.515*s,.085,.09,.101);
  }

  // Swing gate, carrier, high stop light and twin vertical LED housings.
  loft(trim,[.441,1.87,2.161,.798,.071],[.503,1.862,2.215,.911,.098],
    [.653,1.862,2.215,.911,.098],[.694,1.866,2.182,.875,.071]);
  box(black,2.097,1.046,0,.115,.352,.46);
  box(trim,2.118,1.323,0,.047,.38,.111);
  box(black,2.155,1.513,0,.123,.064,.275);
  box(brake,2.218,1.514,0,.009,.036,.241);
  box(trim,2.078,1.057,-.55,.042,.053,.169);
  box(black,2.215,.581,-.606,.019,.151,.318);
  box(alloy,2.226,.581,-.606,.007,.125,.28);
  for (const s of sides) {
    const z = .774*s;
    box(black,2.067,.925,z,.108,.391,.164);
    box(brake,2.115,.925,z,.025,.339,.128);
    box(black,2.128,.929,z,.008,.243,.068);
    box(white,2.133,.888,z,.007,.062,.058);
    box(amber,2.134,.981,z,.009,.078,.063);
    box(brake,2.068,.93,s*.856,.077,.287,.013);
    box(black,2.076,.924,s*.673,.016,.443,.01);
  }
  for (const y of [.795,1.106]) box(trim,2.085,y,.597,.057,.056,.169);
  car.add(...meshes());
  interior(car,"bronco");
  return car;
}
