// 2021 MINI Cooper Hardtop S, 2-door automatic, CarMax Torrance #70373666.
// https://www.carmax.com/car/70373666 (red / black, panoramic roof, 195/55R16 standard)
// https://img2.carmax.com/assets/70373666/image/3.jpg?height=1050&width=1200
// https://secure.mini.co.id/downloads/319_3Door_5Door.pdf#page=31 (F56 S elevations)
// US listing: 151.9 x 68 x 55.7 in, 98.2 in wheelbase. MINI: 3850 x 1727 x
// 1414 mm, wheelbase 2495, tracks 1485, overhangs 757/598. Keep MINI's axles
// and allow another 4 mm at each bumper for the US length (3858 mm).
import * as T from "three";
import { steeringWheel, sideGlass } from "./controls";

type P = [number, number, number];
type M = T.MeshStandardMaterial;
const front = -1.168, rear = 1.327, radius = .2032 + .195 * .55;
const seq = <A,>(n:number, fn:(i:number)=>A) => Array.from({length:n},(_,i)=>fn(i));
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const lerp = (a:P,b:P,t:number):P => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const move = ([x,y,z]:P,dx:number,dy:number,dz:number):P => [x+dx,y+dy,z+dz];
const loop = (n:number, point:(c:number,s:number)=>P, phase=0) => seq(n,i=>{
  const t=phase+2*Math.PI*i/n;
  return point(Math.cos(t),Math.sin(t));
});
const squircle = (u:number) => Math.sign(u)*Math.sqrt(Math.abs(u));
function at(table:number[][],x:number,col=1) {
  let i=1;
  while (i<table.length-1 && table[i][0]<x) i++;
  const a=table[i-1], b=table[i];
  return mix(a[col],b[col],(x-a[0])/(b[0]-a[0]));
}

// One indexed mesh per finish. Share paint normals across patch boundaries
// but leave edges sharp on applied trim. Reflect and weld the centreline.
function panels() {
  const parts=new Map<M,{xyz:number[]; index:number[]}>();
  function vertices(m:M,rows:P[][]) {
    let part=parts.get(m);
    if (!part) parts.set(m,part={xyz:[],index:[]});
    const start=part.xyz.length/3;
    for (const row of rows) for (const p of row) part.xyz.push(...p);
    return {start,idx:part.index};
  }
  function grid(m:M,rows:P[][],closed=false) {
    const {start,idx}=vertices(m,rows), n=rows[0].length;
    for (let j=1;j<rows.length;j++) for (let i=0;i<(closed ? n : n-1);i++) {
      const a=start+(j-1)*n+i, b=i+1===n ? a-i : a+1;
      idx.push(a,b,a+n, b,b+n,a+n);
    }
  }
  const strip=(m:M,a:P[],b:P[])=>grid(m,[a,b]);
  // Meet the closely sampled arches with the coarser shoulder stations.
  function bridge(m:M,a:P[],b:P[]) {
    const {start,idx}=vertices(m,[a,b]);
    let i=0,j=0;
    while (i+1<a.length || j+1<b.length) {
      const lo=start+i, hi=start+a.length+j;
      if (j+1===b.length || i+1<a.length && a[i][0]+a[i+1][0]<b[j][0]+b[j+1][0]) {
        idx.push(lo,lo+1,hi);
        i++;
      } else {
        idx.push(lo,hi+1,hi);
        j++;
      }
    }
  }
  function face(m:M,rim:P[]) {
    const {start,idx}=vertices(m,[rim]);
    for (let i=2;i<rim.length;i++) idx.push(start,start+i-1,start+i);
  }
  function fan(m:M,center:P,rim:P[],closed=true) {
    const {start,idx}=vertices(m,[[center],rim]);
    for (let i=1;i<rim.length;i++) idx.push(start,start+i,start+i+1);
    if (closed) idx.push(start,start+rim.length,start+1);
  }
  function loft(m:M,rows:P[][]) {
    grid(m,rows,true);
    face(m,rows[0].slice().reverse());
    face(m,rows[rows.length-1]);
  }
  function box(m:M,[x,y,z]:P,l:number,h:number,w:number) {
    const row=(v:number):P[]=>[[x-l/2,v,z-w/2],[x-l/2,v,z+w/2],[x+l/2,v,z+w/2],[x+l/2,v,z-w/2]];
    const a=row(y-h/2), b=row(y+h/2);
    face(m,a.slice().reverse());
    face(m,b);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      if (a[i][2]!==0 || a[j][2]!==0) strip(m,[a[i],a[j]],[b[i],b[j]]);
    }
  }
  function pipe(m:M,path:P[],r:number,n=5,axis:P=[0,0,1]) {
    const points=path.map(p=>new T.Vector3(...p));
    const rows=points.map((p,i)=>{
      const tangent=new T.Vector3().subVectors(points[i+1]??p,points[i-1]??p).normalize();
      const u=new T.Vector3(...axis).cross(tangent).setLength(r), v=tangent.clone().cross(u);
      return loop(n,(c,s)=>p.clone().addScaledVector(u,c).addScaledVector(v,s).toArray());
    });
    grid(m,rows,true);
  }
  function mount(parent:T.Group,signs=[1]) {
    for (const [m,part] of parts) {
      const positions:number[]=[], index:number[]=[];
      const weld=m.name==="paint" ? new Map<string,number>() : undefined;
      const middle:number[]=[];
      for (const sign of signs) {
        const ids:number[]=[];
        for (let i=0;i<part.xyz.length;i+=3) {
          const x=part.xyz[i], y=part.xyz[i+1], z=sign*part.xyz[i+2];
          const key=weld ? [x,y,z].map(v=>Math.round(v*1e5)).join(",") : "";
          let id=z===0 && sign<0 ? middle[i/3] : weld?.get(key);
          if (id===undefined) {
            id=positions.length/3;
            positions.push(x,y,z);
            weld?.set(key,id);
            if (z===0) middle[i/3]=id;
          }
          ids.push(id);
        }
        for (let i=0;i<part.index.length;i+=3) {
          const a=ids[part.index[i]], b=ids[part.index[i+1]], c=ids[part.index[i+2]];
          if (sign>0) index.push(a,b,c);
          else index.push(a,c,b);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      parent.add(new T.Mesh(geo,m));
    }
  }
  return {grid,strip,bridge,face,fan,loft,box,pipe,mount};
}

export function mini():T.Group {
  const car=new T.Group(), shell=panels(), unique=panels();
  const {grid,strip,face,fan,pipe}=shell;
  const finish=(name:string,color:number,roughness=.48,metalness=.12) =>
    new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide});
  const paint=finish("paint",0xd92023,.265,.32), roof=finish("Midnight",0x171c23,.19,.35);
  const trim=finish("Anthracite",0x272c32,.66), black=finish("Piano",0x0e1319,.26);
  const dark=finish("Shadow",0x080b10,.9,0), tyre=finish("Rubber",0x1c1d21,.86,0);
  const chrome=finish("Brightwork",0xe2e8ea,.19,.65), steel=finish("Satin",0x8f9ea9,.32,.46);
  const graphite=finish("Graphite",0x45505b,.34,.38), blue=finish("Optic",0x436179,.19,.35);
  const led=finish("LED",0xe9faff,.16), brake=finish("brake",0xf41425,.19);
  const ruby=finish("Garnet",0x800b21,.22), signal=finish("signal",0xff9617,.2);
  led.emissive.setHex(0x92b4cb);
  brake.emissive.setHex(0x590009);
  signal.emissive.setHex(0x491600);
  const glass=finish("glazing",0x385668,.14,.16), tint=finish("privacy",0x192e41,.14,.25);
  for (const m of [glass,tint]) {
    m.transparent=true;
    m.depthWrite=false;
    m.opacity=m===glass ? .32 : .56;
  }

  // Flanks: bottom of the doors rolls under the rocker, while the waist
  // swells over each wheel. Cut the openings out of the skin, not decals.
  const stations=[
    [-1.60,.68,.79],[-1.46,.767,.828],[-1.26,.78,.841],[-1.07,.776,.845],
    [-.695,.761,.837],[-.43,.757,.833],[.12,.756,.83],
    [.55,.762,.836],[.93,.772,.847],[1.25,.78,.852],[1.46,.78,.843],
    [1.575,.772,.827],[1.747,.75,.768],
  ];
  const top=(x:number):P=>[x,at(stations,x),at(stations,x,2)];
  const side=(x:number,y:number,d=0):P=>{
    const [,h,w]=top(x);
    if (x===-1.6 || x===1.747) {
      return [x,y,w+at([[.155,-.042],[.19,-.017],[.225,-.034],[radius,-.018],[h,0]],y)+d];
    }
    const offset=at([[.15,-.057],[.225,-.034],[radius,-.018],[.41,-.006],[.55,.002],[.68,.006],[.78,0]],y);
    return [x,y,w+offset*T.MathUtils.clamp((h-y)/.064,0,1)+d];
  };
  const arch=.41, innerRail=.47; // Allow for the swept tyre at steering lock.
  const archPoint=(x:number,r:number,i:number):P=>{
    const a=Math.PI*i/14;
    return side(x-r*Math.cos(a),radius+r*Math.sin(a));
  };
  const bottom:P[]=[side(-1.60,radius)];
  for (const x of [front,rear]) {
    const outside=seq(15,i=>archPoint(x,arch,i));
    bottom.push(...outside);
    if (x===front) for (const p of [-.695,-.43,.12,.55]) bottom.push(side(p,radius));
    const lip=(r:number,d:number):P[]=>seq(15,i=>{
      const [u,y]=archPoint(x,r,i);
      return [u,y,.8535+.01*Math.sin(Math.PI*i/14)+d];
    });
    const inner=lip(.349,-.005), ridge=lip(.358,0);
    const vault=inner.map(([u,y]):P=>[u,y,innerRail]);
    grid(trim,[outside,lip(.397,-.007),ridge,inner]);
    strip(dark,inner,vault);
    fan(dark,[x,radius,innerRail],vault,false);
    for (const i of [0,14]) {
      const low=([u,,z]:P):P=>[u,.202,z-.012];
      const edge=[outside[i],ridge[i],inner[i]];
      const foot=edge.map(low);
      foot[0]=side(edge[0][0],.225);
      strip(trim,edge,foot);
      strip(dark,[inner[i],vault[i]],[foot[2],[vault[i][0],.202,innerRail]]);
    }
    if (x===front) {
      const marker=(r:number):P[]=>[0,.06,.12,.18,.24].map(a=>[x-r*Math.cos(a),radius+r*Math.sin(a),.857+.01*Math.sin(a)]);
      strip(signal,marker(.368),marker(.386));
    }
  }
  bottom.push(side(1.747,radius));
  const flanks=[bottom,...[.36,.71].map(t=>bottom.map(([x,y])=>side(x,mix(y,top(x)[1],t))))];
  grid(paint,flanks);
  shell.bridge(paint,flanks[2],stations.map(([x])=>top(x)));
  for (const span of [[-1.6,front-arch],[front+arch,-.43,.12,.55,rear-arch],[rear+arch,1.747]]) {
    const rail=(h:number,d=0)=>span.map(x=>side(x,h,x===-1.6 || x===1.747 ? 0 : d));
    strip(paint,rail(.225),rail(radius));
    grid(trim,[rail(.225),rail(.19,.029),rail(.155,.013)]);
    strip(dark,rail(.155,.013),span.map((x):P=>[x,.155,innerRail]));
  }
  const floor:P[]=[[-1.6,.155,innerRail],[1.747,.155,innerRail]];
  strip(dark,[[-1.6,.155,0],[1.747,.155,0]],floor);
  // Close the tub backs at the chassis rail and the insides of the rockers.
  strip(dark,floor,[[-1.6,radius,innerRail],[1.747,radius,innerRail]]);
  for (const x of [front,rear]) for (const s of [-1,1]) {
    const u=x+s*arch;
    face(trim,[side(u,.225),side(u,.19,.029),side(u,.155,.013),
      [x+s*.349,.157,.827],[x+s*.349,.202,.8365],[x+s*.358,.202,.8415]]);
  }

  // Cowl, chrome belt and shoulder. The belt is nearly level on the F56.
  const belt:P[]=[[-.695,.85,.784],[-.43,.85,.79],[.12,.854,.792],[.55,.86,.791],
    [.93,.869,.786],[1.25,.88,.779],[1.46,.889,.769],[1.575,.893,.757]];
  const shoulder=(p:P):P[]=>{
    const [x,y,z]=p, [,h,w]=top(x);
    return [top(x),[x,mix(h,y,.54),w-.006],[x,mix(h,y,.86),mix(w,z,.48)],p];
  };
  grid(paint,belt.map(p=>shoulder(p).reverse()));

  // Nose undertray and bumper. The centre grille, lights and side ducts
  // each follow the local curvature instead of sharing a flat front plane.
  const bow=[[.155,-1.875],[.19,-1.906],[.225,-1.906],[.26,-1.898],[radius,-1.886],
    [.365,-1.905],[.417,-1.905],[.52,-1.905],[.616,-1.889],[.694,-1.86],[.74,-1.817]];
  const frontFace=(z:number,y:number,d=0):P=>{
    const x=at(bow,y), w=side(-1.6,y)[2];
    const inset=at([[0,0],[.22,.009],[.42,.033],[.514,.053],[.61,.088],[.7,.14],[w-.023,.205],[w,-1.6-x]],z);
    return [x+inset-d,y,z];
  };
  const noseRow=(y:number):P[]=>{
    const w=side(-1.6,y)[2];
    return [0,.22,.246,.393,.42,.472,.53,.61,.7,w-.023,w].map(z=>frontFace(z,y));
  };
  const bumper=bow.slice(0,8).map(([y])=>noseRow(y));
  grid(trim,bumper.slice(0,3));
  grid(paint,bumper.slice(2));
  fan(dark,[-1.6,.155,0],bumper[0],false);
  const bonnetCenter=[
    [-1.905,.52],[-1.889,.616],[-1.86,.694],[-1.817,.74],[-1.717,.786],
    [-1.59,.818],[-1.46,.844],[-1.26,.866],[-1.07,.88],[-.85,.887],
  ];
  const hoodRow=(i:number):P[]=>{
    const [x,y]=bonnetCenter[i];
    return [0,.22,.233,.246,.393,.406,.42].map((z):P=>{
      if (i<=2) return frontFace(z,y);
      const t=Math.min(1,(i-2)/4);
      const dx=i===9 ? .155*(z/.784)**2 : mix(frontFace(z,.694)[0]+1.86,0,t);
      return [x+dx,y-t*.016*(z/.42)**2,z];
    });
  };
  const hood=bonnetCenter.map((_,i)=>hoodRow(i));
  grid(paint,hood);
  // Twin black bonnet stripes with a fine, separated pin line.
  for (const [a,b] of [[1,2],[3,4]]) {
    grid(roof,hood.slice(3).map(row=>row.slice(a,b+1).map(p=>move(p,-.001,.002,0))));
  }
  const hoodWing:P[][]=[
    [hood[6][6],[-1.46,.84,.499],[-1.46,.85,.573],[-1.46,.856,.653],[-1.46,.848,.738],[-1.46,.815,.796],top(-1.46)],
    [hood[7][6],[-1.26,.858,.499],[-1.26,.867,.573],[-1.26,.868,.653],[-1.26,.852,.744],[-1.26,.821,.804],top(-1.26)],
    [hood[8][6],[-1.07,.865,.5],[-1.07,.867,.575],[-1.07,.864,.664],[-1.07,.85,.756],[-1.07,.826,.809],top(-1.07)],
    [hood[9][6],[-.779,.866,.53],[-.755,.861,.615],[-.728,.856,.696],...shoulder(belt[0]).reverse()],
  ];
  grid(paint,hoodWing.slice(0,3));
  grid(paint,[hoodWing[2].slice(0,5),hoodWing[3].slice(0,5)]);
  const end=hoodWing[3].slice(4);
  grid(paint,[hoodWing[2].slice(4,6),end.slice(0,2)]);
  face(paint,[hoodWing[2][5],hoodWing[2][6],end[3],end[2],end[1]]);
  const cowl=[...hood[9],...hoodWing[3].slice(1,5)];
  const scoop=(x:number,y:number,w:number,h:number):P[]=>[[x,y+h,0],[x,y+h*.94,w*.72],
    [x,y+h*.75,w*.91],[x,y+h*.4,w*.98],[x,y-.009,w]];
  const lip=scoop(-1.457,.843,.203,.048);
  grid(paint,[lip,scoop(-1.407,.849,.205,.051),scoop(-1.288,.86,.192,.038),scoop(-1.116,.874,.144,.002)]);
  const throat=scoop(-1.459,.842,.186,.037);
  strip(roof,lip,throat);
  fan(dark,[-1.459,.842,0],throat,false);
  strip(graphite,[[-1.46,.853,0],[-1.46,.85,.174]],[[-1.46,.858,0],[-1.46,.855,.174]]);

  // Each oval lamp is set into a real opening in the clamshell. Bridge the
  // four edges of the bonnet to the leaning bezel, then recess the projector.
  const surround:P[]=[
    ...bumper[7].slice(4,10),side(-1.6,.52),side(-1.6,.605),top(-1.6),
    top(-1.569),top(-1.536),top(-1.497),
    ...hoodWing[0].slice().reverse(),...hood.slice(1,6).reverse().map(row=>row[6]),
  ];
  const lamp=(a:number,b:number,d:number):P=>
    [-1.689+.066*a+.112*b-d,.697+.15*b+.49*d,.601+.153*a+.008*b+.36*d];
  const optic=(r:number,d:number,u=0,v=0,n=24)=>
    loop(n,(c,s)=>lamp(r*c+u,r*s+v,d),-3*Math.PI/4);
  const bucket=optic(1.06,-.012);
  grid(paint,[surround,bucket],true);
  grid(black,[bucket,optic(1.026,.002)],true);
  grid(chrome,[optic(1.026,.002),optic(.973,.014),optic(.902,.013)],true);
  grid(black,[optic(.902,.013),optic(.83,.005)],true);
  grid(led,[optic(.83,.005),optic(.728,.009)],true);
  grid(graphite,[optic(.728,.009),optic(.64,-.023)],true);
  face(black,optic(.64,-.023));
  const pupil=(r:number,d:number)=>optic(r,d,-.026,.113,16);
  grid(steel,[pupil(.434,-.022),pupil(.36,.002)],true);
  grid(blue,[pupil(.36,.002),pupil(.27,.018)],true);
  fan(led,lamp(-.026,.113,.027),pupil(.27,.018));
  const chord=(v:number,r:number)=>[-r,r].map(u=>lamp(u,v,.002));
  strip(steel,chord(-.425,.441),chord(-.327,.508));
  strip(signal,chord(-.56,.272),chord(-.46,.367));

  const grille=(scale:number,d:number):P[]=>[
    [0,.713],[.22,.707],[.363,.698],[.401,.69],[.423,.674],[.44,.648],[.484,.535],
    [.493,.49],[.485,.46],[.41,.36],[.383,.34],[.353,.332],[.206,.328],[0,.328],
  ].map(([z,y])=>frontFace(z*scale,.52+(y-.52)*scale,d));
  const surroundEdge=grille(1,.007), opening=grille(.919,.013);
  strip(black,grille(1.025,.001),surroundEdge);
  grid(chrome,[surroundEdge,grille(.969,.021),opening]);
  // Span the curved radiator mouth with transverse strips so it follows
  // the prow, including the pronounced step at the bumper reinforcement.
  const span=(y:number,w:number,d:number)=>[0,.48,.84,1].map(t=>frontFace(t*w,y,d));
  const mouth=[[.347,.334],[.365,.373],[.417,.419],[.475,.455],[.52,.446],
    [.616,.412],[.654,.39],[.682,.339],[.694,.214]];
  grid(dark,mouth.map(([y,w])=>span(y,w,.009)));
  strip(black,opening,grille(.88,.007));
  // Stagger the zigzags to make open-sided hexagons rather than a flat decal.
  for (let i=0;i<4;i++) {
    const y=.51+.042*i;
    const tooth=(dy:number):P[]=>seq(18,k=>{
      const z=k*.024;
      return frontFace(z,y+((k+i)%2)*.016+dy,.015);
    });
    strip(trim,tooth(0),tooth(.007));
    if (i<3) for (let k=1-i%2;k<17;k+=2) {
      const z=k*.024;
      strip(trim,[frontFace(z-.003,y+.021,.015),frontFace(z+.003,y+.021,.015)],
        [frontFace(z-.003,y+.043,.015),frontFace(z+.003,y+.043,.015)]);
    }
  }
  strip(chrome,span(.583,.419,.019),span(.599,.413,.018));
  grid(black,[span(.366,.391,.016),span(.401,.423,.024),span(.465,.462,.023),span(.486,.466,.015)]);
  strip(graphite,span(.473,.462,.024),span(.481,.463,.021));
  grid(dark,[span(.208,.453,.01),span(.225,.48,.01),span(.26,.489,.01),span(.304,.441,.008)]);
  strip(trim,span(.241,.477,.016),span(.252,.48,.016));
  const fog=(r:number,d:number)=>loop(16,(c,s)=>frontFace(.612+c*r,.366+s*r,d));
  const duct=[[.49,.196],[.509,.284],[.537,.402],[.561,.441],[.601,.459],[.65,.448],
    [.693,.404],[.72,.26],[.713,.216],[.695,.205],[.639,.201]];
  const ductRow=(v:number)=>duct.map(([z,y])=>frontFace(mix(z,.612,v),mix(y,.355,v),.008+.015*v));
  grid(trim,[ductRow(0),ductRow(.096)],true);
  fan(black,frontFace(.612,.354,.012),ductRow(.096));
  grid(chrome,[fog(.072,.034),fog(.059,.039)],true);
  grid(graphite,[fog(.059,.039),fog(.045,.038)],true);
  fan(led,frontFace(.612,.366,.049),fog(.045,.038));
  for (const y of [.235,.264]) {
    const blade=(v:number)=>[.534,.61,.68].map(z=>frontFace(z,v,.019));
    strip(trim,blade(y),blade(y+.009));
  }
  for (const y of [.229,.253]) strip(graphite,span(y,.24,.018),span(y+.007,.24,.018));

  // Tail wraps inward above the bumper. The hatch is narrower than the
  // body; the lamp housings straddle the break to the rear quarters.
  const aft=[[.155,1.849],[.19,1.883],[.225,1.894],[radius,1.919],[.368,1.923],
    [.431,1.916],[.49,1.874],[.56,1.871],[.75,1.865],[.827,1.851],[.903,1.824]];
  const back=(z:number,y:number,d=0):P=>{
    const x=at(aft,y), w=side(1.747,y)[2];
    const dx=at([[0,0],[.205,.004],[.388,.014],[.495,.024],[.56,.034],[.65,.05],
      [.705,.068],[w-.016,.091],[w,x-1.747]],z);
    return [x-dx+d,y,z];
  };
  const backRow=(y:number):P[]=>{
    const w=side(1.747,y)[2];
    return [0,.205,.388,.495,.56,.65,.705,w-.016,w].map(z=>back(z,y));
  };
  const tail=aft.slice(0,9).map(([y])=>backRow(y));
  grid(trim,tail.slice(0,4));
  grid(paint,tail.slice(3).reverse());
  fan(dark,[1.747,.155,0],tail[0],false);
  const hatchBase:P[]=[[1.824,.903,0],[1.82,.902,.205],[1.81,.9,.388],[1.8,.899,.495],
    [1.79,.898,.56],[1.763,.897,.65],[1.731,.896,.703],[1.667,.895,.742],belt[7]];
  const roll=backRow(.827);
  roll[7]=[1.733,.828,.752];
  roll[8]=[1.697,.823,.774];
  grid(paint,[hatchBase,roll,tail[8]]);
  const corner=shoulder(belt[7]);
  fan(paint,roll[8],[tail[8][8],...corner].reverse(),false);
  const hatchSeam=[[.51,.893],[.507,.824],[.505,.71],[.493,.564],[.476,.506],
    [.445,.481],[.388,.477],[.205,.477],[0,.477]];
  pipe(dark,hatchSeam.map(([z,y])=>back(z,y,.003)),.0045,4,[1,0,0]);
  grid(black,[spanBack(.718,.34,.009),spanBack(.743,.329,.028),spanBack(.768,.304,.004)]);
  function spanBack(y:number,w:number,d:number) {
    return [0,.6,1].map(u=>back(w*u,y,d));
  }
  strip(chrome,spanBack(.722,.336,.018),spanBack(.73,.335,.028));
  strip(trim,spanBack(.514,.203,.01),spanBack(.704,.222,.012));
  strip(steel,spanBack(.535,.158,.016),spanBack(.685,.158,.018));
  for (const y of [.549,.673]) shell.box(black,[1.891,y,.127],.006,.01,.01);

  // Smoky red rounded lamp with the LCI diagonal light guides, inner
  // vertical brake bar and amber horizontal indicator.
  const tailLamp=(r:number,d:number)=>loop(20,(c,s)=>{
    const v=r*squircle(s), u=r*squircle(c);
    return back(.617+.097*u-.012*v,.694+.151*v,d);
  });
  grid(black,[tailLamp(1.06,.004),tailLamp(1,.019)],true);
  grid(chrome,[tailLamp(1,.019),tailLamp(.907,.024)],true);
  grid(ruby,[tailLamp(.907,.024),tailLamp(.79,.036)],true);
  fan(ruby,back(.617,.694,.048),tailLamp(.79,.036));
  grid(brake,[tailLamp(.849,.034),tailLamp(.788,.038)],true);
  const guide=(u:number,v:number,d=.052)=>back(.617+.097*u-.012*v,.694+.151*v,d-.013*(u*u+v*v));
  const guideBar=(m:M,u:number,v:number,w:number,h:number,d?:number)=>
    strip(m,[guide(u,v,d),guide(u+w,v,d)],[guide(u,v+h,d),guide(u+w,v+h,d)]);
  for (const s of [-1,1]) {
    strip(brake,[guide(-.28,s*.16),guide(-.28,s*.27)],[guide(.55,s*.564),guide(.48,s*.677)]);
    guideBar(brake,-.63,s>0 ? .13 : -.69,.235,.56);
  }
  guideBar(signal,-.69,-.066,1.37,.132,.057);
  guideBar(led,-.181,-.776,.47,.112,.049);
  const diffuser=(h:number,w:number,d:number)=>[0,.2,.4,.55,.82,1].map(t=>back(w*t,h,d));
  grid(black,[diffuser(.164,.414,.007),diffuser(.225,.455,.009),diffuser(.282,.403,.009)]);
  grid(dark,[diffuser(.334,.297,.004),diffuser(.368,.29,.006),diffuser(.398,.255,.006)]);
  strip(ruby,[back(.456,.329,.006),back(.638,.318,.006)],[back(.475,.365,.006),back(.646,.347,.006)]);
  const exhaust=(x:number,r:number)=>loop(16,(c,s)=>[x,.205+r*s,.059+r*c]);
  grid(chrome,[exhaust(1.797,.048),exhaust(1.923,.049),exhaust(1.926,.04)],true);
  grid(dark,[exhaust(1.926,.04),exhaust(1.898,.04)],true);
  face(dark,exhaust(1.898,.04));

  // Floating hardtop. The windscreens, cant rails, side lights and the
  // two apertures in the roof share edges, not nested transparent shells.
  const across=[0,.25,.47,.667,.766,.791,.865,.957,1];
  const header=(x:number,y:number,w:number,bow:number):P[]=>
    across.map(t=>[x+bow*t*t*t,y-.012*t*t-.024*t**6,w*t]);
  const leading=header(-.471,1.347,.676,.149);
  const trailing=header(1.623,1.33,.655,-.127);
  const windshield=[0,1,3,4,6,7,8,9,10].map(i=>cowl[i]);
  function screen(base:P[],cap:P[],mat:M,d:number) {
    const rows=[0,.028,.072,.42,.78,.934,1].map(h=>base.map((p,i)=>
      move(lerp(p,cap[i],h),d*.019*Math.sin(Math.PI*h)*(1-i/8),0,0)));
    strip(chrome,rows[0],rows[1]);
    strip(black,rows[1],rows[2]);
    grid(mat,rows.slice(2,6).map(row=>row.slice(0,8)));
    grid(black,rows.slice(2,6).map(row=>row.slice(7)));
    strip(black,rows[5],rows[6]);
    return rows;
  }
  const frontGlass=screen(windshield,leading,glass,-1);
  const rearGlass=screen(hatchBase,trailing,tint,1);
  const beltPoint=(x:number):P=>[x,at(belt,x),at(belt,x,2)];
  const rail:P[]=[leading[8],[-.24,1.318,.688],[.02,1.326,.696],[.52,1.327,.699],
    [1.04,1.319,.691],[1.34,1.308,.68],trailing[8]];
  // Lower and upper X stations, with optional top/bottom mask fractions
  // for the rounded corners of the side glass.
  const windowX=[
    [-.695,-.322],[-.634,-.266,.81],[-.602,-.234,.902],[-.43,-.18],[.12,.083],
    [.509,.474],[.523,.489],[.613,.581],[.634,.601],[.93,.93],[1.25,1.224],
    [1.392,1.307,.913],[1.46,1.36,.798,.115],[1.503,1.409,.634,.24],[1.575,1.496],
  ];
  const windows=windowX.map(([x,u,hi=.95,lo=.068])=>{
    const a=beltPoint(x), b:P=[u,at(rail,u),at(rail,u,2)];
    return [0,.028,lo,hi,1].map(t=>move(lerp(a,b,t),0,0,.013*Math.sin(t*Math.PI)));
  });
  grid(chrome,windows.map(col=>col.slice(0,2)));
  grid(black,windows.map(col=>col.slice(1,3)));
  grid(black,windows.map(col=>col.slice(3)));
  for (let i=1;i<windows.length;i++) {
    const pillar=i===1 || i>=13 || (i>=6 && i<=8);
    const m=pillar ? black : i<=5 ? glass : tint;
    strip(m,windows[i-1].slice(2,4),windows[i].slice(2,4));
  }
  // Deep gloss pillars have inner faces so they still read from the cabin.
  for (const i of [0,6,13]) {
    const post=[windows[i][1],windows[i][4],windows[i+1][4],windows[i+1][1]];
    const inside=post.map(p=>move(p,0,-.004,-.034));
    grid(trim,[post,inside],true);
    face(trim,inside);
  }
  const roofRow=(x:number,y:number,w:number,bow=0):P[]=>
    across.map(t=>[x+bow*t*t*t,y-.018*t*t-.027*t**6,w*t]);
  const roofRows=[
    leading,roofRow(-.472,1.372,.692,.151),roofRow(-.4,1.394,.701,.121),
    roofRow(-.283,1.405,.706,.084),roofRow(-.191,1.408,.71,.04),
    roofRow(.347,1.414,.716),roofRow(.448,1.414,.716),roofRow(.975,1.404,.705),
    roofRow(1.207,1.396,.698,-.032),roofRow(1.488,1.379,.683,-.075),
    roofRow(1.622,1.355,.67,-.122),trailing,
  ];
  grid(roof,roofRows.slice(0,5));
  grid(roof,roofRows.slice(4,8).map(row=>row.slice(5)));
  grid(roof,roofRows.slice(7));
  for (const i of [4,5,6]) {
    const rows=roofRows.slice(i,i+2);
    grid(black,rows.map(row=>row.slice(4,6)));
    grid(i===5 ? roof : tint,rows.map(row=>row.slice(0,5)));
  }
  const edge=roofRows.slice(1,-1).map(row=>row[8]);
  const gutter=edge.map(([x,y,z]):P=>[x,y-.013,z+.002]);
  const innerEdge=edge.map(([x]):P=>[x,at(rail,x),at(rail,x,2)]);
  strip(black,edge,gutter);
  strip(roof,gutter,innerEdge);
  face(roof,[leading[8],edge[0],gutter[0],innerEdge[0]]);
  face(roof,[trailing[8],edge[9],gutter[9],innerEdge[9]]);
  const spoiler=(x:number,y:number,w:number):P[]=>[0,.48,.82,1].map(t=>[x-.106*t**4,y-.041*t*t,t*w]);
  const fin=spoiler(1.786,1.349,.668);
  const underside=spoiler(1.754,1.319,.663);
  grid(roof,[spoiler(1.544,1.373,.68),spoiler(1.675,1.367,.678),fin,underside]);
  strip(black,underside,spoiler(1.596,1.303,.651));
  face(roof,[[1.438,1.332,.68],[1.569,1.326,.678],fin[3],underside[3],[1.49,1.262,.651]]);
  strip(brake,[[1.772,1.332,0],[1.771,1.327,.217]],[[1.787,1.345,0],[1.786,1.34,.217]]);
  const blade=(row:P[],x:number,y:number)=>row.slice(1,7).map(p=>move(p,x,y,0));
  pipe(black,blade(frontGlass[2],-.012,.016),.007,4,[0,1,0]);
  pipe(trim,[move(frontGlass[2][2],-.01,0,0),move(frontGlass[2][4],-.018,.017,0)],.009,5,[0,1,0]);
  unique.pipe(black,rearGlass[2].slice(0,4).map(p=>move(p,.014,.026,0)),.011,5,[0,1,0]);
  unique.pipe(trim,[move(hatchBase[0],.009,.014,0),move(rearGlass[2][1],.013,.024,0)],.014,6,[0,1,0]);

  // One long door per side. Carry the cut lines over the shoulder radii.
  const shut=(x:number)=>shoulder(beltPoint(x)).map(p=>move(p,0,0,.003));
  pipe(dark,[...shut(-.669).reverse(),...[
    [-.68,.681],[-.687,.55],[-.68,.41],[-.655,.29],[-.622,.254],[-.55,.249],
    [-.43,.248],[.12,.248],[.451,.25],[.508,.268],[.54,.31],[.564,.41],
    [.577,.55],[.58,.68],
  ].map(([x,y])=>side(x,y,.004)),...shut(.569)],.004,4);
  pipe(dark,[frontFace(.504,.505,.003),frontFace(.61,.505,.003),frontFace(.7,.511,.003),
    frontFace(.755,.529,.004),side(-1.6,.563,.005),side(-1.527,.628,.003),side(-1.427,.67,.003),
    side(-1.33,.716,.004),side(-1.168,.739,.004),side(-1.01,.722,.004),
    side(-.923,.687,.004),side(-.68,.681,.004)],.004,4);
  const handle=(r:number,d:number)=>loop(12,(c,s)=>side(.426+.088*c*r,.755+.033*s*r,d));
  face(trim,handle(1,.006));
  pipe(chrome,[[.336,.756,.836],[.36,.76,.852],[.477,.76,.852],[.504,.755,.836]],.011,7);
  const scuttle=(r:number,d:number)=>loop(12,(c,s)=>side(-.819+.103*squircle(c)*r+.016*s,.652+.033*squircle(s)*r,d));
  grid(chrome,[scuttle(1,.004),scuttle(.88,.013)],true);
  face(black,scuttle(.88,.013));
  strip(signal,[side(-.859,.644,.016),side(-.747,.645,.016)],[side(-.844,.66,.016),side(-.747,.66,.016)]);
  const fuel=(r:number,d:number)=>loop(20,(c,s)=>{
    const [x,y,z]=side(1.01+.078*r*c,.762+.078*r*s,d);
    return [x,y,-z+Math.max(0,y-.78)*.225];
  });
  unique.grid(black,[fuel(1,.002),fuel(.916,.006)],true);
  unique.grid(chrome,[fuel(.916,.006),fuel(.79,.01)],true);
  unique.face(steel,fuel(.79,.01));
  // Piano-black mirror caps on angled stalks, with a recessed silver face.
  pipe(black,[[-.53,.823,.805],[-.54,.878,.856],[-.559,.943,.879]],.027,8,[1,0,0]);
  const mirror=(x:number,r:number)=>loop(16,(c,s)=>[x-.027*c*r,.958+.067*squircle(s)*r,.855+.111*squircle(c)*r]);
  grid(roof,[mirror(-.643,.27),mirror(-.621,.755),mirror(-.57,1),mirror(-.509,.983)],true);
  face(roof,mirror(-.643,.27));
  grid(black,[mirror(-.509,.983),mirror(-.498,.937),mirror(-.501,.839)],true);
  face(sideGlass(),mirror(-.501,.839));
  shell.mount(car,[1,-1]);
  unique.mount(car);

  // The cushion centre is also the datum for the driver's hands and eyes.
  const seat:P=[.032,.435,.373], [sx,sy,sz]=seat;
  const cabin=new T.Group(), inside=panels(), controls=panels();
  cabin.name="Cabin";
  car.add(cabin);
  const leather=finish("Carbon leather",0x272831,.56,0);
  const inlay=finish("Seat weave",0x454752,.86,0);
  const piping=finish("Chili piping",0xba3431,.62,0);
  const screenBlue=finish("Display",0x67e0fc,.28);
  screenBlue.emissive.setHex(0x1c7494);
  inside.box(dark,[.12,.209,.366],1.64,.068,.732);
  inside.box(dark,[1.254,.321,.27],.736,.125,.54);
  inside.box(trim,[1.465,.723,.336],.558,.055,.672);
  inside.box(trim,[1.714,.631,.272],.067,.347,.544);
  inside.box(dark,[-.713,.445,.362],.061,.49,.724);
  inside.box(leather,[-.055,.546,.755],1.305,.601,.076);
  inside.box(leather,[.75,.558,.74],.332,.577,.083);
  inside.box(trim,[1.228,.774,.682],.66,.163,.142);
  inside.strip(trim,belt,belt.map(([x,y,z]):P=>[x,y-.026,z-.082]));
  inside.strip(leather,hatchBase,hatchBase.map(([x,,z]):P=>[x-.072,.732,z*.91]));
  const ovalPanel=(r:number,z:number)=>loop(16,(c,s)=>[-.064+.446*c*r,.619+.152*s*r,z]);
  inside.grid(graphite,[ovalPanel(1,.716),ovalPanel(.928,.699)],true);
  inside.face(black,ovalPanel(.928,.699));
  inside.pipe(leather,[[-.309,.547,.709],[-.178,.546,.644],[.151,.554,.653],[.247,.644,.7]],.034,6);
  inside.pipe(steel,[[-.318,.697,.694],[-.244,.676,.669],[-.203,.678,.694]],.012,6);
  inside.box(piping,[-.051,.813,.711],1.174,.008,.01);
  inside.pipe(trim,[[.555,1.191,.671],[.561,.824,.684],[.51,.332,.663]],.024,5);
  inside.box(steel,[.552,1.176,.665],.062,.069,.027);

  // Separately shaped seat pans, bolsters, centre pads and tapering backs.
  function bucketSeat([x,y,z]:P,rearSeat:boolean) {
    const factor=rearSeat ? .88 : 1;
    const point=(a:number,b:number,c:number):P=>[x+a*factor,y+b*factor,z+c*factor];
    const cross=(u:number,h:number,w:number):P[]=>[
      point(u,h-.1,-w+.026),point(u,h-.055,-w),point(u,h+.025,-w+.014),
      point(u,h+.034,-.166),point(u,h,-.129),point(u,h,.129),
      point(u,h+.034,.166),point(u,h+.025,w-.014),point(u,h-.055,w),point(u,h-.1,w-.026),
    ];
    const cushion=[cross(-.252,-.036,.199),cross(-.219,.009,.235),cross(-.085,-.002,.244),
      cross(.089,-.002,.24),cross(.211,-.009,.219)];
    inside.loft(leather,cushion);
    const pad=(u:number,h:number):P[]=>[point(u,h,-.132),point(u,h,.132)];
    inside.grid(inlay,[pad(-.216,.012),pad(-.085,0),pad(.086,0)]);
    const rib=(v:number,a:number,w:number,b:number):P[]=>[
      point(a+.091,v,-w+.055),point(a+.063,v,-w+.007),point(a-.013,v,-w),
      point(a-b,v,-w+.045),point(a-b,v,-w+.082),point(a,v,-w+.116),
      point(a,v,w-.116),point(a-b,v,w-.082),point(a-b,v,w-.045),
      point(a-.013,v,w),point(a+.063,v,w-.007),point(a+.091,v,w-.055),
    ];
    const backrest=[rib(-.019,.15,.223,.037),rib(.106,.155,.246,.086),
      rib(.357,.211,.254,.097),rib(.515,.245,.228,.055),rib(.576,.271,.167,.014)];
    inside.loft(leather,backrest);
    inside.grid(inlay,backrest.slice(1).map(row=>row.slice(5,7).map(p=>move(p,-.002,0,0))));
    for (const s of [-1,1]) {
      const k=s>0 ? 8 : 3;
      inside.pipe(piping,backrest.slice(1).map(row=>move(row[k],-.003,0,0)),.003,4);
      inside.box(steel,point(.3,.603,s*.062),.015,.101,.015);
    }
    const rest=(v:number,r:number)=>loop(10,(c,s)=>point(.304+.063*r*squircle(s)+(v-.685)*.17,v,.13*r*squircle(c)));
    inside.loft(leather,[rest(.619,.78),rest(.646,1),rest(.784,.96),rest(.803,.723)]);
  }
  bucketSeat(seat,false);
  bucketSeat([.885,.473,.293],true);
  inside.box(trim,[sx,.3,sz],.375,.123,.392);
  inside.box(trim,[.918,.371,.229],.397,.136,.458);
  inside.box(leather,[1.097,.683,.054],.108,.464,.107);
  inside.box(black,[.189,.438,.13],.043,.088,.032);
  inside.box(piping,[.189,.483,.13],.038,.014,.024);

  // Sculpted dash with passenger fascia, barrel vents and centre porthole.
  const beam=(z:number,x:number,h:number):P[]=>[
    [-.832,.64,z],[-.823,h,z],[x-.106,h+.024,z],[x-.027,h,z],
    [x,h-.049,z],[x,.676,z],[x-.059,.597,z],[-.696,.577,z],
  ];
  inside.loft(leather,[beam(0,-.42,.833),beam(.41,-.461,.816),beam(.722,-.517,.798)]);
  const vent=(r:number,x:number)=>loop(12,(c,s)=>[x,.732+r*s,.616+r*c]);
  inside.grid(steel,[vent(.064,-.51),vent(.056,-.481)],true);
  inside.face(black,vent(.056,-.481));
  for (const y of [.705,.732,.759]) inside.box(graphite,[-.478,y,.616],.009,.006,.091);
  controls.box(roof,[-.45,.731,-.373],.046,.126,.331);
  controls.box(steel,[-.424,.683,-.374],.01,.009,.324);
  controls.box(trim,[-.433,.574,0],.144,.284,.343);
  inside.box(black,[-.402,.754,.212],.104,.147,.068);
  for (let i=0;i<5;i++) inside.box(graphite,[-.349,.705+i*.025,.212],.009,.008,.056);
  const dial=(x:number,y:number,z:number,r:number,n=20)=>loop(n,(c,s)=>[x-.128*r*s,y+r*s,z+r*c]);
  const clock=(r:number,d:number)=>dial(-.337+d,.745,0,r,32);
  controls.grid(black,[clock(.174,-.098),clock(.168,-.008)],true);
  controls.grid(steel,[clock(.168,-.008),clock(.154,0)],true);
  controls.grid(screenBlue,[clock(.154,0),clock(.145,.001)],true);
  controls.face(black,clock(.145,.001));
  const flat=(h:number,z:number,d:number):P=>[-.337-.128*h+d,.745+h,z];
  function display(m:M,h:number,z:number,w:number,l:number,d:number) {
    controls.strip(m,[flat(h,z,d),flat(h,z+w,d)],[flat(h+l,z,d),flat(h+l,z+w,d)]);
  }
  display(blue,-.042,-.116,.232,.11,.005);
  for (let i=0;i<4;i++) display(i===1 ? screenBlue : steel,-.027+i*.023,-.101,.115-.011*i,.008,.008);
  display(led,.006,.036,.06,.013,.009);
  for (let i=-2;i<=2;i++) display(steel,-.085,i*.034-.012,.024,.012,.006);
  for (let i=-1;i<=1;i++) {
    controls.grid(steel,[dial(-.378,.531,i*.096,.039,12),dial(-.33,.531,i*.096,.033,12)],true);
    controls.face(black,dial(-.33,.531,i*.096,.033,12));
    controls.box(led,[-.328,.555,i*.096],.006,.009,.004);
  }
  for (let i=-2;i<=2;i++) controls.pipe(i ? steel : piping,
    [[-.354,.455,i*.05],[-.316,.442,i*.05]],i ? .007 : .015,6);
  controls.box(black,[-.079,.316,0],1.029,.151,.205);
  controls.box(leather,[.211,.426,0],.355,.079,.165);
  const shifter=(x:number,y:number,r:number)=>loop(12,(c,s)=>[x+r*s,y,r*c]);
  controls.grid(leather,[shifter(-.176,.392,.075),shifter(-.175,.466,.023)],true);
  controls.loft(black,[shifter(-.175,.452,.023),shifter(-.198,.523,.04),shifter(-.189,.55,.033)]);
  controls.face(steel,shifter(-.189,.551,.025));
  controls.loft(steel,[shifter(-.022,.393,.042),shifter(-.022,.422,.036)]);
  controls.face(black,shifter(-.022,.423,.031));
  for (const z of [sz-.077,sz+.094]) controls.box(graphite,[-.561,.298,z],.047,.09,.086);

  // Column-mounted speedometer and tach, visible through the three-spoke rim.
  const wx=sx-.363, wy=sy+.35;
  for (const [z,r] of [[sz,.086],[sz+.11,.047]]) {
    const gauge=(v:number,x:number)=>dial(wx+x,wy+.061,z,v*r);
    controls.grid(trim,[gauge(1.12,-.164),gauge(1,-.084)],true);
    controls.grid(steel,[gauge(1,-.084),gauge(.918,-.081)],true);
    controls.face(black,gauge(.918,-.081));
    for (let i=-4;i<=4;i++) {
      const t=i*.55;
      const tick=(v:number):P[]=>[t-.033,t+.033].map(a=>{
        const h=v*r*Math.cos(a);
        return [wx-.078-.128*h,wy+.061+h,z+v*r*Math.sin(a)];
      });
      controls.strip(led,tick(.71),tick(.855));
    }
    controls.pipe(piping,[[wx-.074,wy+.061,z],[wx-.079,wy+.061+r*.42,z+r*.51]],.003,4,[1,0,0]);
  }
  const wheelPoint=(h:number,z:number,d=0):P=>[wx-.233*h+d,wy+h,sz+z];
  const rim=seq(24,i=>loop(6,(c,s)=>{
    const angle=2*Math.PI*i/24, r=.167+.017*c;
    return wheelPoint(r*Math.sin(angle),r*Math.cos(angle),.017*s);
  }));
  const rimParts=panels();
  rimParts.grid(leather,[...rim,rim[0]],true);
  controls.pipe(trim,[[wx-.137,wy-.038,sz],[wx,wy,sz]],.049,10);
  rimParts.loft(black,[dial(wx-.043,wy,sz,.078),dial(wx+.033,wy,sz,.063)]);
  rimParts.face(leather,dial(wx+.035,wy,sz,.047));
  rimParts.pipe(steel,[wheelPoint(-.052,0),wheelPoint(-.165,0)],.021,6);
  for (const s of [-1,1]) {
    rimParts.box(trim,wheelPoint(0,s*.107),.041,.057,.116);
    rimParts.box(steel,wheelPoint(-.021,s*.109,.026),.008,.009,.082);
    for (let j=0;j<3;j++) rimParts.box(graphite,wheelPoint(.009,s*(.084+j*.021),.022),.007,.017,.015);
    controls.pipe(black,[wheelPoint(0,s*.036,-.078),wheelPoint(.033,s*.188,-.103)],.012,5);
  }
  steeringWheel(cabin,[wx,wy,sz],.233,group=>rimParts.mount(group));
  controls.box(trim,[-.398,1.242,0],.041,.078,.231);
  controls.box(steel,[-.376,1.242,0],.004,.064,.209);
  controls.pipe(black,[[-.407,1.25,0],[-.481,1.308,0]],.012);
  inside.mount(cabin,[1,-1]);
  controls.mount(cabin);

  // Turn the run-flat and machined lip about local Z. Eight split blades
  // lean out of the dark barrel with a five-lug pattern on the centre boss.
  const wheel=panels();
  const ring=(r:number,z:number,n=24)=>loop(n,(c,s)=>[r*c,r*s,z]);
  const tyreRows=[ring(.255,-.0975),ring(.299,-.087),ring(radius,-.068),
    ring(radius,.068),ring(.302,.087),ring(.263,.0975),ring(.215,.093)];
  wheel.face(dark,tyreRows[0]);
  wheel.grid(tyre,tyreRows,true);
  wheel.grid(steel,[tyreRows[6],ring(.209,.0975),ring(.199,.094)],true);
  wheel.grid(black,[ring(.199,.094),ring(.193,.032)],true);
  wheel.face(dark,ring(.193,.032));
  wheel.face(graphite,ring(.145,.038,16));
  wheel.grid(trim,[ring(.075,.039,16),ring(.064,.082,16)],true);
  wheel.face(roof,ring(.064,.082,16));
  wheel.face(steel,ring(.03,.084,16));
  wheel.face(black,ring(.024,.086,16));
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    for (const s of [-1,1]) {
      const arm=(r:number,u:number,w:number,z:number):P[]=>[-1,1].map(k=>{
        const t=a+s*u+k*w;
        return [r*Math.cos(t),r*Math.sin(t),z];
      });
      const root=arm(.054,.155,.157,.083), mid=arm(.115,.112,.098,.094);
      const tip=arm(.203,.19,.077,.093);
      wheel.grid(roof,[root,mid,tip]);
      for (const j of [0,1]) {
        const edge=[root[j],mid[j],tip[j]];
        wheel.strip(j===0 ? graphite : trim,edge,edge.map(p=>move(p,0,0,-.024)));
      }
    }
  }
  for (let i=0;i<5;i++) {
    const a=2*Math.PI*i/5;
    const bolt=(r:number,z:number)=>loop(6,(c,s)=>[.045*Math.cos(a)+r*c,.045*Math.sin(a)+r*s,z]);
    wheel.grid(black,[bolt(.012,.083),bolt(.008,.089)],true);
    wheel.face(steel,bolt(.008,.089));
  }
  for (const s of [-1,1]) {
    const pivot=new T.Group();
    pivot.name="wheel";
    wheel.mount(pivot,[s]);
    pivot.position.set(front,radius,.7425*s);
    const follower=pivot.clone();
    follower.position.x=rear;
    car.add(pivot,follower);
  }
  return car;
}
