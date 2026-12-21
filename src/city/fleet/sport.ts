import * as T from "three";
import { steeringWheel, sideGlass } from "./controls";

// 2020 Mazda MX-5 Miata Grand Touring (ND), US automatic, red / tan, soft top stowed.
// CarMax White Marsh, stock 29173874: https://www.carmax.com/car/29173874
// US dimensions (mm): 3915 x 1735, 1240 top UP, wheelbase 2310, tracks 1496 / 1503.
// https://www.mazdausa.com/static/manuals/2020/mx5/contents/10020109.html
// GT equipment, elevations and 205/45R17s:
// https://www.mazdausa.com/siteassets/pdf/owners-optimized/2020/mx-5-miata/2020-mx-5-miata-features-specs.pdf#page=16
// ND overhangs (760 / 845): https://141078898.fs1.hubspotusercontent-eu1.net/hubfs/141078898/mazda_mx-5_brochure.pdf#page=11

type P = [number, number, number];
type Finish = T.MeshStandardMaterial | T.MeshBasicMaterial;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: P, b: P, t: number): P =>
  [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const move = ([x,y,z]: P, dx: number, dy: number, dz: number): P => [x+dx,y+dy,z+dz];
const circle = (n: number, point: (c: number, s: number) => P) =>
  Array.from({length:n}, (_,i) => point(Math.cos(2*Math.PI*i/n), Math.sin(2*Math.PI*i/n)));

// Smooth within a patch, crease between patches. Keep a single indexed mesh per
// finish, including thin double-sided pieces (glass, return lips, cockpit trim).
function workshop() {
  const parts = new Map<Finish, { xyz: number[]; faces: number[] }>();
  function vertices(m: Finish, rows: P[][]) {
    let data = parts.get(m);
    if (!data) parts.set(m, data = {xyz:[], faces:[]});
    const start = data.xyz.length/3;
    for (const row of rows) for (const p of row) data.xyz.push(...p);
    return {start, faces:data.faces};
  }
  function grid(m: Finish, rows: P[][], loop = false) {
    const {start, faces} = vertices(m, rows), n = rows[0].length;
    for (let j=0; j<rows.length-1; j++) {
      const k = start+j*n;
      for (let i=0; i<(loop ? n : n-1); i++) {
        const a = k+i, b = k+(i+1)%n;
        faces.push(a,b,a+n, a+n,b,b+n);
      }
    }
  }
  function cap(m: Finish, rim: P[]) {
    const {start, faces} = vertices(m, [rim]);
    for (let i=2; i<rim.length; i++) faces.push(start,start+i-1,start+i);
  }
  function loft(m: Finish, rings: P[][]) {
    grid(m,rings,true);
    cap(m,rings[0].slice().reverse());
    cap(m,rings[rings.length-1]);
  }
  function box(m: Finish, x: number, y: number, z: number, l: number, h: number, w: number) {
    const a = x-l/2, b = x+l/2, c = z-w/2, d = z+w/2;
    const row = (v: number): P[] => [[a,v,c],[a,v,d],[b,v,d],[b,v,c]];
    const lo = row(y-h/2), hi = row(y+h/2);
    cap(m,lo.slice().reverse());
    cap(m,hi);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      grid(m,[[lo[i],lo[j]],[hi[i],hi[j]]]);
    }
  }
  function tube(m: Finish, path: P[], radius: number, n = 5, axis: P = [0,1,0]) {
    const points = path.map(p => new T.Vector3(...p));
    const rings = points.map((p,i) => {
      const tangent = new T.Vector3().subVectors(points[i+1] ?? p, points[i-1] ?? p).normalize();
      const u = new T.Vector3(...axis).cross(tangent).setLength(radius);
      const v = tangent.clone().cross(u);
      return circle(n,(c,s) => p.clone().addScaledVector(u,c).addScaledVector(v,s).toArray());
    });
    loft(m,rings);
  }
  function reflect() {
    for (const {xyz,faces} of parts.values()) {
      const n = xyz.length, end = faces.length, reflected: number[] = [];
      for (let i=0; i<n; i+=3) {
        // Share the centreline to carry highlights over the crown.
        reflected.push(xyz[i+2]===0 ? i/3 : xyz.length/3);
        if (xyz[i+2]!==0) xyz.push(xyz[i],xyz[i+1],-xyz[i+2]);
      }
      for (let i=0; i<end; i+=3) faces.push(reflected[faces[i]],reflected[faces[i+2]],reflected[faces[i+1]]);
    }
  }
  function build(parent: T.Group) {
    for (const [m,{xyz,faces}] of parts) {
      const g = new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
      g.setIndex(faces);
      g.computeVertexNormals();
      parent.add(new T.Mesh(g,m));
    }
  }
  return {grid,cap,loft,box,tube,reflect,build};
}

export function sport(): T.Group {
  const car = new T.Group();
  const {grid,cap,loft,box,tube,reflect,build} = workshop();
  const finish = (color: number, roughness = .45, metalness = .08, name = "") =>
    new T.MeshStandardMaterial({color, roughness, metalness, name, side:T.DoubleSide});
  const light = (color: number, name = "") => new T.MeshBasicMaterial({color,name,side:T.DoubleSide});
  const paint = finish(0xc32132,.28,.36,"paint");
  const brake = light(0xef182d,"brake"), signal = light(0xff9d22,"signal");
  const led = light(0xe3f7ff,"LED"), ruby = finish(0x750c1a,.21), optic = finish(0x41607a,.17,.32);
  const shade = finish(0x090b10,.92,0), black = finish(0x15191f,.35), trim = finish(0x353a42);
  const rubber = finish(0x232428,.9,0), canvas = finish(0x26262a,.98,0);
  const steel = finish(0x67717d,.34,.44), alloy = finish(0x9ca6b2,.29,.52);
  const bright = finish(0xd3dce1,.24,.46), silver = finish(0xaac6d2,.15,.4);
  const hide = finish(0xbf8254,.63,0), insert = finish(0xd69f70,.71,0), welt = finish(0x845539,.7,0);
  const glass = finish(0x476879,.16,.22);
  glass.transparent = true;
  glass.opacity = .53;
  glass.depthWrite = false;

  const front = -1.1975, rear = 1.1125, radius = .2159 + .205*.45;
  const floor = .145, edge = .42;
  // x, outer shoulder height and width, fender crest / door sill height and width.
  // The front fenders stand proud of the hood, then dive into the door scallops.
  const stations = [
    [front-edge,.640,.804,.694,.676], [-1.56,.668,.826,.729,.693],
    [-1.45,.704,.848,.772,.706], [-1.33,.727,.855,.800,.714],
    [front,.739,.857,.816,.720], [-1.06,.742,.854,.822,.725],
    [-.94,.736,.850,.823,.728], [-.84,.728,.846,.821,.730],
    [front+edge,.722,.844,.820,.731], [-.62,.710,.837,.816,.730],
    [-.46,.695,.829,.811,.727], [-.25,.677,.825,.801,.725],
    [0,.669,.824,.792,.723], [.24,.682,.829,.797,.722],
    [.46,.706,.839,.811,.719], [.61,.729,.847,.829,.717],
    [rear-edge,.745,.850,.842,.715], [.76,.759,.852,.854,.713],
    [.87,.777,.856,.872,.707], [.99,.793,.861,.886,.700],
    [rear,.804,.862,.895,.693], [1.24,.809,.858,.899,.686],
    [1.36,.810,.850,.897,.678], [1.46,.808,.840,.892,.671],
    [rear+edge,.804,.829,.887,.663], [1.62,.797,.810,.880,.646],
    [1.69,.788,.785,.870,.628],
  ];
  const shoulder: P[] = stations.map(([x,y,z]) => [x,y,z]);
  const crest: P[] = stations.map(([x,,,y,z]) => [x,y,z]);
  const last = stations.length-1;
  function flank(i: number): P[] {
    const [x,y,z] = shoulder[i];
    const pinch = Math.max(0,1-Math.abs(x-.2));
    return [[x,floor,z-.077],[x,.18,z-.021],[x,.227,z-.009],
      [x,.279+.058*pinch,z-.019-.033*pinch],[x,.425+.056*pinch,z-.009-.012*pinch],
      [x,y-.09,z+.004],[x,y,z]];
  }
  const skirts = stations.map((_,i) => flank(i));
  const haunch = stations.map(([x,y,z,h,w],i): P[] => [
    crest[i],[x,h-.006,mix(w,z,.34)],[x,mix(h,y,.26),mix(w,z,.67)],
    [x,mix(h,y,.58),mix(w,z,.92)],shoulder[i],
  ]);
  grid(paint,haunch);
  for (const rows of [skirts.slice(8,17),skirts.slice(24)]) {
    grid(shade,[rows.map(row => [row[0][0],floor,0]),rows.map(row => row[0])]);
    rows.reverse();
    grid(black,rows.map(row => row.slice(0,2)));
    grid(paint,rows.map(row => row.slice(1)));
  }

  // A continuous return from the rolled flange to the recessed splash shield.
  // Recess the front liner farther inboard to make room for steering lock.
  for (const [axle,i,w] of [[front,0,.864],[rear,16,.8675]]) {
    const inside = axle===front ? .474 : .55;
    const boundary = [...skirts[i],...shoulder.slice(i+1,i+8),...skirts[i+8].slice().reverse()];
    function horseshoe(r: number, width: number): P[] {
      const leg = (s: number): P[] => [[axle+s*(r+.009),floor,width-.066],
        [axle+s*(r+.002),.211,width-.023]];
      const arc = Array.from({length:17},(_,j): P => {
        const a = Math.PI*j/16;
        return [axle-r*Math.cos(a),radius+r*Math.sin(a),width-.013*Math.cos(a)**2];
      });
      return [...leg(-1),...arc,...leg(1).reverse()];
    }
    const lip = horseshoe(.343,w-.008), roll = horseshoe(.353,w);
    const liner: P[] = lip.map(([x,y]) => [x,y,inside]);
    grid(paint,[lip,roll]);
    grid(paint,[roll,horseshoe(.376,w-.003),boundary]);
    grid(shade,[liner,lip]);
    cap(shade,liner.slice().reverse());
    grid(shade,[[[axle-edge,floor,0],[axle+edge,floor,0]],
      [[axle-edge,floor,inside],[axle+edge,floor,inside]]]);
    for (const j of [0,20]) {
      const end = boundary[j];
      grid(shade,[[[end[0],floor,inside],end],[liner[j],lip[j]]]);
    }
  }

  // Each bumper rolls back to the actual side profile. Map lenses and intakes
  // in the same coordinates so that they wrap the corners with the sheet metal.
  const spans = [0,.26,.46,.54,.63,.72,.80,.87,.927,.973,1];
  function bumper(back: boolean, profile: number[][], sweep: number[]) {
    const side = skirts[back ? last : 0], sign = back ? 1 : -1;
    function at(u: number, y: number, d = 0): P {
      let a = 1, b = 1, c = 1;
      while (a<spans.length-1 && spans[a]<u) a++;
      while (b<profile.length-1 && profile[b][0]<y) b++;
      while (c<side.length-1 && side[c][1]<y) c++;
      const f = mix(sweep[a-1],sweep[a],(u-spans[a-1])/(spans[a]-spans[a-1]));
      const x = mix(profile[b-1][1],profile[b][1],(y-profile[b-1][0])/(profile[b][0]-profile[b-1][0]));
      const w = mix(side[c-1][2],side[c][2],(y-side[c-1][1])/(side[c][1]-side[c-1][1]));
      return [mix(x,side[0][0],f)+sign*d,y,u*(w+d*f)];
    }
    const rows = profile.map(([y]) => spans.map(u => at(u,y)));
    const cut = back ? 3 : 1;
    const skin = (m: Finish, bands: P[][]) => grid(m,back ? bands.reverse() : bands);
    skin(black,rows.slice(0,cut+1));
    skin(paint,rows.slice(cut));
    const base: P = [side[0][0],floor,0];
    const bottom = [base,...rows[0]];
    cap(shade,back ? bottom : bottom.reverse());
    function band(m: Finish, points: P[], d: number, bevel?: Finish) {
      const rail = (k: number, h: number) => points.map(p => at(p[0],p[k],h));
      const low = rail(1,d), high = rail(2,d);
      skin(m,[low,high]);
      if (bevel) {
        const lo = rail(1,-.004), hi = rail(2,-.004), j = points.length-1;
        skin(bevel,[lo,low]);
        skin(bevel,[high,hi]);
        if (points[0][0]>0) skin(bevel,[[lo[0],low[0]],[hi[0],high[0]]]);
        skin(bevel,[[low[j],lo[j]],[high[j],hi[j]]]);
      }
    }
    return {at,band,edge:rows[rows.length-1]};
  }
  const nose = bumper(false,[[floor,-1.889],[.18,-1.926],[.227,-1.916],[.279,-1.912],
    [.425,-1.939],[.483,-1.9575],[.55,-1.948],[.595,-1.924],[.64,-1.881]],
    [0,.037,.117,.165,.232,.318,.424,.54,.68,.835,1]);
  const tail = bumper(true,[[floor,1.786],[.18,1.844],[.227,1.875],[.279,1.905],
    [.425,1.932],[.475,1.936],[.537,1.946],[.603,1.918],[.698,1.914],[.788,1.928]],
    [0,.025,.091,.136,.187,.259,.354,.464,.61,.793,1]);

  // Bow the leading edges, pinch a valley into the long hood on either side
  // of the engine and bring the ridges together at the base of the screen.
  const hood = [
    [.668,.162,.22],[.689,.154,.45],[.713,.136,.75],[.735,.114,.93],
    [.752,.094,1],[.766,.079,1],[.778,.070,.92],[.785,.069,.83],
    [.791,.077,.72],[.802,.116,.41],[.815,.186,0],
  ].map(([h,bow,k],i) => {
    const [x,y,w] = crest[i];
    return spans.map((u,j): P => [
      x-bow*(1-u*u),
      mix(h,y,u**4)+k*[0,-.002,-.012,-.023,-.033,-.039,-.034,-.021,-.009,.001,0][j],w*u,
    ]);
  });
  const deck = [
    [.904,.264],[.907,.229],[.906,.181],[.898,.145],[.890,.124],
    [.885,.122],[.886,.137],[.893,.165],[.894,.189],
  ].map(([h,bow],i) => {
    const [x,y,w] = crest[i+18];
    return spans.map((u): P => [x+bow*(1-u**4),mix(h,y,u*u)-.009*Math.sin(u*Math.PI)**2,w*u]);
  });
  // Carry the rolled shoulder sections all the way round the bumper corners.
  function turn(lid: P[], end: P[], side: P[]) {
    return [.34,.67,.92].map((t,i) => {
      const lift = side[i+1][1]-mix(side[0][1],side[4][1],t);
      return lid.map((p,j) => move(between(p,end[j],t),0,lift*spans[j]**3,0));
    });
  }
  grid(paint,[nose.edge,...turn(hood[0],nose.edge,haunch[0]).reverse(),...hood]);
  grid(paint,[...deck,...turn(deck[8],tail.edge,haunch[last]),tail.edge]);
  function shut(rows: P[][], j: number) {
    const line = (d: number) => rows.map(row => move(row[j],0,.002,d));
    grid(black,[line(.0026),line(-.0026)]);
  }
  shut(hood,5);
  shut(deck,6);
  for (const row of [hood[0].slice(0,6),deck[0].slice(0,7),deck[8].slice(0,7)]) {
    grid(black,[-.003,.003].map(dx => row.map(p => move(p,dx,.002,0))));
  }
  const sill = crest.slice(10,19);
  const lip = sill.map(p => move(p,0,-.002,-.021));
  grid(black,[lip,sill]);
  grid(paint,[lip.map(p => move(p,0,-.070,-.022)),lip]);
  for (const i of [9,16]) {
    const line = skirts[i].slice(2).map(p => move(p,0,0,.003));
    for (const p of haunch[i].slice(0,4).reverse()) line.push(move(p,0,.002,.002));
    line[0][0] += i===9 ? .052 : -.076;
    line[1][0] += i===9 ? .009 : -.038;
    grid(black,[line.map(p => move(p,.006,0,0)),line]);
  }
  const foot = skirts.slice(9,17).map(row => move(row[2],0,0,.002));
  foot[0][0] += .052;
  foot[7][0] -= .076;
  grid(black,[foot,foot.map(p => move(p,0,.006,0))]);
  // A recessed pull and keyless button, and the repeaters behind the front arches.
  const handle = (dy: number, dz: number): P[] =>
    [[.411,.729+dy*.38,.828+dz*.4],[.44,.733+dy,.842+dz],[.557,.748+dy,.849+dz],
      [.591,.753+dy*.38,.838+dz*.4]];
  grid(black,[handle(-.024,0),handle(.018,0)]);
  grid(paint,[handle(-.009,.002),handle(-.006,.014),handle(.013,.013),handle(.018,-.006)]);
  box(black,.562,.751,.862,.012,.009,.005);
  grid(bright,[[[-.756,.575,.85],[-.66,.58,.846]],[[-.749,.6,.85],[-.667,.602,.846]]]);
  grid(signal,[[[-.74,.58,.852],[-.675,.584,.848]],[[-.733,.591,.852],[-.68,.593,.848]]]);

  // The broad "smile" is a deep black mouth with a turned-in lip, recessed
  // horizontal ribs and two separate slash-shaped DRL pockets.
  nose.band(shade,[[0,.194,.447],[.26,.201,.449],[.46,.22,.456],[.54,.236,.463],
    [.607,.282,.468],[.63,.326,.47],[.654,.429,.471],[.66,.46,.472]],.005,black);
  nose.band(trim,[[0,.194,.206],[.26,.201,.213],[.46,.22,.232],[.54,.236,.249],
    [.61,.282,.301],[.63,.326,.362],[.661,.438,.468]],.017);
  for (const [y,u,d] of [[.239,.485,.02],[.279,.55,.026],[.32,.59,.024],[.362,.605,.02],[.407,.62,.015]]) {
    nose.band(black,[0,.26,.46,u].map(t => [t,y+.026*t*t,y+.011+.026*t*t]),d);
  }
  nose.band(black,[[.688,.246,.263],[.72,.226,.291],[.8,.21,.331],
    [.87,.219,.368],[.911,.256,.38],[.932,.372,.389]],.007,black);
  nose.band(steel,[[.73,.25,.267],[.8,.27,.308],[.87,.311,.348],[.908,.337,.362]],.014);
  nose.band(led,[[.747,.263,.282],[.8,.28,.302],[.87,.317,.341],[.897,.337,.355]],.018);
  nose.band(signal,[[.938,.387,.418],[.973,.392,.42],[1,.403,.423]],.005);

  // Swept, nearly triangular eyelids, with round projector barrels inboard.
  nose.band(black,[[.434,.542,.55],[.49,.496,.562],[.54,.482,.578],[.61,.48,.592],
    [.67,.49,.605],[.72,.514,.613],[.8,.555,.624],[.87,.593,.632],[.955,.63,.639]],.009,trim);
  nose.band(steel,[[.474,.538,.545],[.54,.498,.566],[.63,.507,.585],[.72,.545,.602],
    [.8,.582,.615],[.87,.609,.626],[.925,.628,.635]],.015);
  nose.band(optic,[[.637,.518,.566],[.72,.542,.596],[.8,.572,.611],[.87,.604,.623]],.019);
  nose.band(bright,[[.64,.5,.508],[.72,.524,.539],[.8,.566,.578],[.87,.599,.605]],.021);
  nose.band(signal,[[.706,.562,.577],[.8,.591,.606],[.851,.61,.617]],.024);
  const lens = (r: number, d: number) =>
    circle(16,(c,s) => nose.at(.595+r*c/.844,.538+r*s,d));
  grid(black,[lens(.055,.01),lens(.053,.025)],true);
  grid(bright,[lens(.053,.025),lens(.043,.028)],true);
  grid(optic,[lens(.043,.028),lens(.032,.03)],true);
  cap(led,lens(.032,.031));

  // ND combination lamps: a circular stop ring with an independent indicator
  // in the slim tail that sweeps right round the corner of the quarter panel.
  tail.band(ruby,[[.635,.671,.767],[.72,.651,.772],[.8,.65,.776],[.87,.676,.778],
    [.927,.706,.779],[.973,.747,.78],[.999,.768,.781]],.009,black);
  tail.band(brake,[[.692,.742,.762],[.8,.746,.764],[.87,.751,.768],
    [.927,.759,.771],[.973,.764,.774],[.995,.77,.776]],.016);
  tail.band(signal,[[.707,.679,.727],[.8,.677,.731],[.87,.704,.741],[.926,.738,.749]],.016);
  const halo = (r: number, d: number) =>
    circle(20,(c,s) => tail.at(.608+r*c/.785,.698-r*s,d));
  grid(black,[halo(.089,-.003),halo(.087,.016)],true);
  grid(ruby,[halo(.087,.016),halo(.078,.022)],true);
  grid(brake,[halo(.078,.022),halo(.053,.023)],true);
  grid(ruby,[halo(.053,.023),halo(.047,.017)],true);
  cap(black,halo(.047,.017));
  cap(brake,halo(.032,.019));
  tail.band(black,[[0,.355,.531],[.19,.356,.53],[.26,.382,.531],[.338,.502,.536]],.006,trim);
  tail.band(black,[[.49,.306,.362],[.63,.299,.366],[.72,.304,.366],[.8,.328,.366],[.831,.352,.364]],.009);
  tail.band(bright,[[.523,.318,.353],[.63,.311,.355],[.68,.314,.356]],.013);
  tail.band(ruby,[[.68,.313,.357],[.72,.319,.358],[.8,.345,.36]],.014);
  tail.band(ruby,[[.945,.449,.469],[.973,.449,.479],[1,.453,.478]],.004);
  tail.band(trim,[[0,.58,.585],[.26,.578,.584],[.46,.58,.586],[.515,.603,.611],
    [.534,.631,.639]],.003);

  // A bowed, free-standing windscreen. The header rolls over into a thick
  // black latch rail and each A pillar returns to the little fixed quarterlight.
  const cowl = hood[hood.length-1];
  const screen = (t: number) => spans.map((u,j): P => {
    const top: P = [-.128+.109*u*u,1.197-.038*u**4,.62*u];
    return move(between(cowl[j],top,t),-.025*Math.sin(Math.PI*t),0,0);
  });
  const base = screen(.088), brow = screen(.92), header = screen(1);
  const panes = [base,screen(.49),brow];
  grid(black,[cowl,base]);
  grid(glass,panes.map(row => row.slice(0,9)));
  grid(black,panes.map(row => row.slice(8)));
  const underside = header.map(p => move(p,.053,-.034,0));
  grid(black,[brow,header,header.map(p => move(p,.041,.005,0)),underside,
    brow.map(p => move(p,.028,-.026,0)),brow]);
  const posts = [cowl,...panes,header];
  grid(black,posts.map(row => [row[10],move(row[10],.036,-.014,.004),move(row[8],.026,-.021,0)]));
  const vent: P = [-.228,.801,.715], corner = move(panes[1][10],.028,-.019,0);
  cap(glass,[cowl[10],vent,corner]);
  tube(black,[vent,corner],.009,5,[0,0,1]);

  // Door-mounted, body-colour mirror with a swept foot and recessed silver face.
  tube(black,[[-.276,.777,.773],[-.244,.821,.812],[-.224,.862,.842]],.023,7,[1,0,0]);
  const mirror = (x: number, scale: number): P[] => [
    [-1,-.48],[-.69,-.94],[.59,-1],[.93,-.65],[1,.13],
    [.84,.68],[.36,1],[-.55,.96],[-.94,.57],
  ].map(([u,v]) => [x-.017*u,.895+.057*v*scale,.864+.095*u*scale]);
  const mouth = mirror(-.161,1), rim = mirror(-.142,.96);
  const dome = mirror(-.269,.48);
  cap(paint,dome);
  grid(paint,[dome,mirror(-.221,.91),mouth],true);
  grid(black,[mouth,rim,mirror(-.146,.825)],true);
  cap(sideGlass(),mirror(-.146,.825));

  // Open tub: painted door caps above tan pads, black footwells and a
  // stitched armrest. The folded cloth top spans the shelf behind the hoops.
  const pad = lip.map(p => move(p,0,-.070,-.022));
  const lower: P[] = pad.map(([x,,z]) => [x>.69 ? .69+(x-.69)*.25 : x,.474,z-.027]);
  grid(black,[pad,pad.map(p => move(p,0,-.021,-.008))]);
  grid(hide,[pad.map(p => move(p,0,-.021,-.008)),lower]);
  grid(black,[lower,lower.map(([x,,z]) => [x,.22,z-.01])]);
  tube(black,[[-.167,.554,.653],[-.06,.509,.613],[.337,.502,.613],[.423,.51,.645]],.032,6);
  tube(bright,[[-.168,.645,.658],[-.115,.636,.64],[-.05,.64,.65]],.009);
  const shelf: P[] = spans.map(u => [.793,.864-.013*u*u,.684*u]);
  grid(canvas,[shelf,shelf.map(p => move(p,.04,.016,0)),deck[0].map(p => move(p,-.043,.007,-.012*p[2])),deck[0]]);
  grid(black,[shelf,shelf.map(([, ,z]) => [.751,.66,z]),shelf.map(([, ,z]) => [.711,.215,z])]);
  const fold = deck[0].map((p,i) => move(between(shelf[i],p,.61),0,.015,0));
  grid(black,[fold,fold.map(p => move(p,.015,.002,0))]);
  cap(canvas,[shelf[10],sill[7],sill[8],deck[0][9]]);
  const dash: P[] = spans.map(u => [-.303+.044*u*u,.779-.03*u*u,.69*u]);
  grid(black,[cowl,dash.map(p => move(p,-.049,.022,0)),dash,
    dash.map(p => move(p,.015,-.115,0))]);
  grid(trim,[dash.map(p => move(p,.015,-.115,0)),dash.map(p => move(p,.016,-.131,0))]);
  grid(black,[dash.map(p => move(p,.016,-.131,0)),dash.map(p => move(p,-.018,-.273,0)),
    dash.map(([, ,z]) => [-.498,.211,z])]);

  // Sculpted buckets. Round over each bolster independently of the sunken
  // centre, then narrow the shoulder wings into the integrated head restraint.
  const seat = .368;
  function upholstery(rows: P[][], axis: 0 | 1) {
    grid(hide,rows,true);
    // The deep seat bolsters make the end sections concave.
    for (const end of [rows[0].slice().reverse(),rows[rows.length-1]]) {
      const outline = end.map(([x,y,z]) => new T.Vector2(z,axis===0 ? y : x));
      for (const face of T.ShapeUtils.triangulateShape(outline,[])) cap(hide,face.map(i => end[i]));
    }
  }
  const cushion = [
    [.019,.374,.184],[.055,.435,.212],[.163,.42,.218],[.368,.371,.216],[.476,.365,.185],
  ].map(([x,y,w]): P[] => [[x,.25,seat-w*.77],[x,y-.026,seat-w],[x,y+.049,seat-w*.89],
    [x,y+.041,seat-w*.7],[x,y,seat-w*.54],[x,y,seat+w*.54],[x,y+.041,seat+w*.7],
    [x,y+.049,seat+w*.89],[x,y-.026,seat+w],[x,.25,seat+w*.77]]);
  upholstery(cushion,0);
  grid(insert,cushion.map(row => row.slice(4,6).map(p => move(p,0,.003,0))));
  const backrest = [
    [.33,.392,.187,.059],[.438,.417,.208,.092],[.589,.465,.222,.112],
    [.731,.511,.227,.084],[.806,.536,.21,.053],[.862,.546,.157,.029],
    [.902,.552,.12,.005],[1.022,.574,.113,.002],[1.076,.607,.093,.002],
    [1.09,.645,.067,.001],
  ].map(([y,x,w,k]): P[] => [
    [x+.113,y,seat-w*.72],[x+.072,y,seat-w],[x-k*.78,y,seat-w*.94],
    [x-k,y,seat-w*.78],[x-.012,y,seat-w*.56],[x,y,seat],
    [x-.012,y,seat+w*.56],[x-k,y,seat+w*.78],[x-k*.78,y,seat+w*.94],
    [x+.072,y,seat+w],[x+.113,y,seat+w*.72],
  ]);
  upholstery(backrest,1);
  const middle = backrest.slice(1,6).map(row => row.slice(4,7).map(p => move(p,-.003,0,0)));
  grid(insert,middle);
  for (const row of middle.slice(1,4)) {
    grid(welt,[row.map(p => move(p,-.002,0,0)),row.map(p => move(p,-.002,.004,0))]);
  }
  for (const j of [4,6]) {
    const stitch = backrest.slice(1,7).map(row => move(row[j],-.004,0,0));
    grid(welt,[stitch,stitch.map(p => move(p,-.001,0,.004))]);
  }
  const neck = backrest[6].slice(1,10);
  grid(welt,[neck.map(p => move(p,-.001,0,0)),neck.map(p => move(p,-.001,.005,0))]);
  box(black,.402,.43,.141,.051,.081,.028);
  box(ruby,.402,.472,.141,.037,.007,.019);
  grid(black,[[[.379,.337,.584],[.435,.339,.594]],[[.57,.773,.595],[.614,.781,.61]],
    [[.707,.873,.56],[.752,.882,.577]]]);

  // Broad U-section rollover fairings with the padded inner return and an
  // open centre, rather than a roof or a solid wall behind the headrests.
  const hoop = (inset: number, x: number): P[] =>
    [[-.191,.848],[-.167,1.026],[-.141,1.076],[-.084,1.1],[.084,1.1],
      [.141,1.076],[.167,1.026],[.191,.848]].map(([z,y]) =>
      [x+.17*(y-.86),y-inset*Math.min(1,(y-.848)*5),seat+z*(1-inset*4.8)]);
  grid(black,[hoop(0,.723),hoop(0,.799),hoop(.009,.826),hoop(.06,.826),
    hoop(.069,.784),hoop(.069,.723),hoop(0,.723)]);
  grid(trim,[hoop(.012,.827),hoop(.021,.827)]);
  reflect();

  // Below here details are asymmetric or span the centreline.
  box(black,.096,.211,0,1.286,.026,1.36);
  box(trim,.81,.948,0,.022,.17,.399);
  box(black,.822,.951,0,.006,.138,.37);
  for (let i=-2; i<=2; i++) {
    const y = .95+i*.023;
    grid(trim,[[[.826,y,.18],[.826,y,-.18]],[[.826,y+.006,.18],[.826,y+.006,-.18]]]);
  }
  box(black,-.084,1.149,0,.029,.072,.025);
  box(black,-.064,1.1,0,.031,.062,.217);
  box(silver,-.047,1.1,0,.004,.048,.2);
  for (const i of [0,1]) {
    const wiper = (t: number): P[] => [0,.25,.5,.75,1].map(k => {
      const u = -.82+i*.85+.77*k;
      return [-.654+.186*u*u+.466*t,.815+.382*t,.721*u];
    });
    grid(trim,[wiper(.049),wiper(.075)]);
    tube(black,[[-.609,.831,-.17+i*.62],wiper(.06)[2]],.008,4);
  }

  // Project round bezels and dials onto their own tilted axes. The large tach
  // sits behind an open three-spoke wheel, not on the face of the steering boss.
  const dial = (x: number, y: number, z: number, r: number, n = 12) =>
    circle(n,(c,s) => [x-.24*s*r,y+s*r,z-c*r]);
  for (const z of [-.574,.163,.573]) {
    grid(alloy,[dial(-.28,.708,z,.047),dial(-.272,.708,z,.038)],true);
    cap(shade,dial(-.272,.708,z,.038));
    box(steel,-.27,.708,z,.013,.008,.068);
  }
  const hoodlet = (x: number, r: number) => Array.from({length:10},(_,i): P => {
    const t = Math.PI*i/9;
    return [x,.743+r*Math.sin(t),seat+.172*Math.cos(t)];
  });
  grid(black,[hoodlet(-.467,.059),hoodlet(-.37,.118),hoodlet(-.253,.136)]);
  cap(shade,hoodlet(-.253,.136));
  box(shade,-.27,.728,seat,.037,.091,.333);
  for (const j of [-1,0,1]) {
    const z = seat+j*.099, r = j ? .041 : .061;
    grid(steel,[dial(-.228,.771,z,r),dial(-.226,.771,z,r-.006)],true);
    cap(black,dial(-.226,.771,z,r-.006));
    tube(ruby,[[-.222,.771,z],[-.229,.794,z-.022]],.003,4);
  }
  const wheelY = .697, wheelX = -.085;
  const rimRing = (r: number, dx: number) => dial(wheelX+dx,wheelY,seat,r,20);
  const rimParts=workshop();
  rimParts.grid(black,[rimRing(.145,0),rimRing(.153,-.019),rimRing(.177,-.015),
    rimRing(.18,.005),rimRing(.164,.021),rimRing(.145,0)],true);
  tube(black,[[-.304,.661,seat],[wheelX,wheelY,seat]],.045,8);
  for (const t of [0,Math.PI/2,Math.PI]) {
    const spoke = (r: number, w: number, d: number): P[] => [-w,w].map(v => {
      const h = -Math.sin(t)*r+Math.cos(t)*v;
      return [wheelX-.24*h+d,wheelY+h,seat+r*Math.cos(t)+Math.sin(t)*v];
    });
    rimParts.grid(alloy,[spoke(.04,.03,0),spoke(.096,.023,.006),spoke(.16,.018,.003)]);
    rimParts.grid(trim,[spoke(.06,.018,.005),spoke(.139,.013,.011)]);
  }
  rimParts.loft(black,[dial(-.104,wheelY,seat,.073),dial(-.052,wheelY,seat,.061)]);
  rimParts.grid(bright,[dial(-.049,wheelY,seat,.019),dial(-.047,wheelY,seat,.014)],true);
  steeringWheel(car,[wheelX,wheelY,seat],.24,rim=>rimParts.build(rim));

  // Raised Mazda Connect tablet, climate stack, automatic selector, rotary
  // commander and the lever alongside the passenger side of the tunnel.
  box(black,-.355,.824,0,.039,.119,.204);
  box(optic,-.334,.832,0,.004,.091,.177);
  grid(steel,[[[-.331,.795,.083],[-.331,.795,-.083]],[[-.331,.801,.083],[-.331,.801,-.083]]]);
  box(shade,-.271,.711,-.012,.029,.054,.218);
  for (const y of [.70,.714,.728]) {
    grid(trim,[[[-.252,y,.092],[-.252,y,-.116]],[[-.252,y+.005,.092],[-.252,y+.005,-.116]]]);
  }
  box(trim,-.259,.537,0,.1,.208,.256);
  for (const z of [-.079,0,.079]) {
    grid(alloy,[dial(-.207,.582,z,.033,10),dial(-.19,.582,z,.028,10)],true);
    cap(black,dial(-.19,.582,z,.028,10));
  }
  box(black,.237,.341,0,.909,.23,.253);
  box(trim,.01,.451,0,.422,.027,.208);
  box(black,.411,.462,0,.395,.046,.236);
  const level = (x: number, y: number, r: number) => circle(10,(c,s) => [x+r*c,y,-r*s]);
  grid(alloy,[level(-.043,.466,.078),level(-.043,.474,.061)],true);
  grid(black,[level(-.043,.474,.061),level(-.051,.528,.016)],true);
  loft(steel,[level(-.051,.516,.014),level(-.055,.575,.014)]);
  loft(black,[level(-.052,.55,.024),level(-.061,.589,.036),level(-.063,.609,.024)]);
  loft(alloy,[level(.128,.465,.034),level(.128,.491,.034)]);
  cap(black,level(.128,.492,.028));
  tube(black,[[.25,.423,-.099],[.182,.498,-.106],[.005,.53,-.118]],.016,6);

  // Winged oval emblems. The front one follows the sloping nose skin.
  for (const back of [false,true]) {
    const badge = (u: number, v: number, d: number): P => {
      const z = .064*u;
      return back ? [1.925+d,.719+.049*v,z] : [-1.932+.024*v-d,.588+.039*v,z];
    };
    const oval = (s: number, d: number) => circle(16,(u,v) => badge(s*u,s*v,d));
    cap(black,oval(1,0));
    grid(bright,[oval(1,0),oval(.83,.003)],true);
    grid(bright,[0,.16].map(dy => [-.86,-.36,0,.36,.86].map(u =>
      badge(u,Math.sqrt(Math.abs(u))*.78-.42+dy,.004))));
  }
  // Small slanted MX-5 script on the left of the trunk, drawn as metal strokes.
  for (const path of [
    [[0,0],[0,3],[2,1],[4,3],[4,0]], [[5,0],[9,3]], [[5,3],[9,0]],
    [[10,1.5],[12,1.5]], [[17,3],[13,3],[13,1.6],[17,1.6],[17,0],[13,0]],
  ]) {
    for (let i=1; i<path.length; i++) {
      const [x,y] = path[i-1], [u,v] = path[i];
      const f = .0028/Math.hypot(u-x,v-y);
      const end = (a: number, b: number): P[] => [-f,f].map(d =>
        tail.at(.444-.012*(a+.28*b)+d*(v-y),.647+.009*b+d*(u-x),.005));
      grid(bright,[end(x,y),end(u,v)]);
    }
  }
  const plaque = (y: number, d: number, inset: number): P[] =>
    [.192+inset,.315-inset].map(u => {
      const [x,,z] = tail.at(u,y,d);
      return [x,y,-z];
    });
  grid(alloy,[plaque(.65,.005,0),plaque(.669,.005,0)]);
  grid(optic,[plaque(.654,.006,.007),plaque(.66,.006,.007)]);
  box(black,1.943,.444,0,.02,.174,.343);
  box(bright,1.9545,.444,0,.006,.149,.303);
  box(steel,1.947,.547,0,.021,.019,.124);
  box(black,1.943,.531,0,.024,.022,.029);
  loft(paint,[[[1.113,.89,-.201],[1.113,.89,.201],[1.24,.89,.194],[1.24,.89,-.194]],
    [[1.196,.936,-.165],[1.196,.936,.165],[1.231,.933,.159],[1.231,.933,-.159]]]);
  box(brake,1.234,.92,0,.011,.017,.318);
  loft(paint,[circle(8,(c,s) => [1.403+.09*c,.881,.035*s]),
    circle(8,(c,s) => [1.447+.023*c,.958,.009*s])]);
  tube(black,[[1.547,.855,-.641],[1.568,.935,-.643]],.021,7,[1,0,0]);
  tube(black,[[1.568,.934,-.643],[1.621,1.188,-.642]],.006,5,[1,0,0]);
  const fuel = (r: number) => circle(18,(c,s) =>
    [.919+r*c,.74+r*s,.863+.048*r*c-.32*Math.max(0,r*s-.042)]);
  grid(black,[fuel(.067),fuel(.062)],true);
  for (const z of [-.518,-.425]) {
    const pipe = (x: number, r: number) => circle(12,(c,s) => [x,.224+r*s,z-r*c]);
    grid(steel,[pipe(1.765,.042),pipe(1.93,.042)],true);
    grid(bright,[pipe(1.93,.042),pipe(1.932,.035)],true);
    grid(shade,[pipe(1.932,.035),pipe(1.898,.033)],true);
    cap(shade,pipe(1.898,.033));
  }
  build(car);

  // Turn the sidewall, rim and barrel around local Z. Only the wheel meshes
  // on the far side are turned over; every hub retains identity rotation.
  const wheel = workshop();
  const ring = (r: number, z: number, n = 24) => circle(n,(c,s) => [c*r,s*r,z]);
  const tire = [ring(.229,-.09),ring(.285,-.1025),ring(radius,-.077),
    ring(radius,.077),ring(.297,.095),ring(.27,.1025),ring(.228,.092)];
  wheel.cap(shade,tire[0].slice().reverse());
  wheel.grid(rubber,tire,true);
  wheel.grid(alloy,[tire[6],ring(.221,.098),ring(.207,.094)],true);
  wheel.grid(trim,[ring(.207,.094),ring(.20,.028)],true);
  wheel.cap(shade,ring(.20,.028));
  wheel.cap(steel,ring(.14,.039,16));
  wheel.grid(trim,[ring(.067,.03,12),ring(.059,.087,12)],true);
  wheel.cap(trim,ring(.059,.087,12));
  wheel.cap(alloy,ring(.055,.088,12));
  wheel.cap(black,ring(.027,.09,12));
  wheel.cap(bright,ring(.012,.091,8));
  // Eight chiselled spokes and a four-bolt circle, as on the dark silver GT wheels.
  for (let i=0; i<8; i++) {
    const a = Math.PI*i/4, c = Math.cos(a), s = Math.sin(a);
    const section = (r: number, w: number, h: number): P[] =>
      [[-w,h-.027],[-w,h-.008],[-.59*w,h],[.59*w,h],[w,h-.008],[w,h-.027]]
        .map(([v,z]) => [r*c-v*s,r*s+v*c,z]);
    const rows = [section(.047,.021,.088),section(.124,.014,.101),section(.219,.02,.095)];
    wheel.grid(steel,rows.map(row => row.slice(0,2)));
    wheel.grid(alloy,rows.map(row => row.slice(1,5)));
    wheel.grid(steel,rows.map(row => row.slice(4)));
    if (i%2===0) {
      const bolt = (r: number, z: number) => ring(r,z,6).map(p => move(p,.044*c,.044*s,0));
      wheel.grid(black,[bolt(.012,.089),bolt(.008,.094)],true);
      wheel.cap(bright,bolt(.008,.094));
    }
  }
  const hub = new T.Group();
  hub.name = "wheel";
  wheel.build(hub);
  for (const [x,track] of [[front,1.496],[rear,1.503]]) {
    for (const side of [-1,1]) {
      const pivot = hub.clone();
      pivot.position.set(x,radius,side*track/2);
      if (side<0) for (const mesh of pivot.children) mesh.rotation.y = Math.PI;
      car.add(pivot);
    }
  }
  return car;
}
