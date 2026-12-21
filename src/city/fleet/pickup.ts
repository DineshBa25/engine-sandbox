// 2021 Ford F-150 Lariat SuperCrew 4x4, 3.5 EcoBoost, silver / black, FX4,
// 5.5 ft Styleside, lined box, running boards, sunroof and upgraded wheels.
// CarMax Gaithersburg #28682087: https://www.carmax.com/car/28682087
// https://media.ford.com/content/dam/fordmedia/North%20America/US/product/2021/f150/pdfs/2021-F-150-Technical-Specs.pdf#page=5
// Ford (in): 231.7 x 79.9 x 77.2, 95.7 across mirrors; WB 145.4, tracks
// 67.9 / 68.3, front overhang 37.6, bumper to cab back 155.8. Box 67.1
// long, 21.4 deep, 50.6 between tubs, loading height 34.9. Modeled on
// 275/60R20s. Profile and box references (geometry only):
// https://www.cars.com/research/ford-f_150-2021/trims/
// https://www.cars.com/explore/owning-the-2021-f150/
import * as T from "three";
import { steeringWheel, sideGlass } from "./controls";

type P = [number, number, number];
type UV = [number, number];
type Finish = T.MeshStandardMaterial;
type Panel = (u:number, v:number, depth:number) => P;
const tau = Math.PI*2;
const front = -1.98755, rear = 1.70561, radius = .419;
const driver: P = [-.38,.938,.461];
const sides = [-1,1];
const series = <A,>(n:number, f:(i:number)=>A) => Array.from({length:n},(_,i)=>f(i));
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const between = (a:P,b:P,t:number):P => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const end = <A,>(a:A[]) => a[a.length-1];

// Each patch shares its internal normals but not its perimeter. Batch directly
// into one indexed buffer per finish, independently for the body and wheels.
function press() {
  const batches = new Map<Finish,{pos:number[],index:number[]}>();
  function vertices(m:Finish, rows:P[][]) {
    let batch = batches.get(m);
    if (!batch) batches.set(m,batch={pos:[],index:[]});
    const base = batch.pos.length/3;
    for (const row of rows) for (const p of row) batch.pos.push(...p);
    return {base,index:batch.index};
  }
  function patch(m:Finish,rows:P[][],closed=false) {
    const {base,index}=vertices(m,rows), n=rows[0].length;
    for (let j=1;j<rows.length;j++) {
      for (let i=0;i<(closed?n:n-1);i++) {
        const a=base+(j-1)*n+i, b=a+(i+1===n ? 1-n:1);
        index.push(a,b,a+n,b,b+n,a+n);
      }
    }
  }
  function face(m:Finish,rim:P[]) {
    const {base,index}=vertices(m,[rim]);
    for (let i=2;i<rim.length;i++) index.push(base,base+i-1,base+i);
  }
  function loft(m:Finish,rows:P[][]) {
    patch(m,rows,true);
    face(m,rows[0].slice().reverse());
    face(m,end(rows));
  }
  function box(m:Finish,x:number,y:number,z:number,l:number,h:number,w:number) {
    const corners = (v:number):P[] => [[x-l/2,v,z-w/2],[x-l/2,v,z+w/2],[x+l/2,v,z+w/2],[x+l/2,v,z-w/2]];
    const a=corners(y-h/2), b=corners(y+h/2);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(m,[a[i],a[j],b[j],b[i]]);
    }
    face(m,b);
    face(m,a.reverse());
  }
  // Horizontal sections: height, centre X, length, width, corner cut.
  function pad(m:Finish,z:number,...profiles:number[][]) {
    loft(m,profiles.map(([y,x,l,w,c])=>bevel(x,z,l,w,c).map(([u,v]):P=>[u,y,v])));
  }
  function tile(m:Finish,project:Panel,u:number,v:number,w:number,h:number,c:number,d:number) {
    face(m,bevel(u,v,w,h,c).map(([a,b])=>project(a,b,d)));
  }
  function line(m:Finish,project:Panel,path:UV[],width:number,d:number) {
    const edge = (s:number) => path.map(([x,y],i)=>{
      const a=path[i-1] ?? path[i], b=path[i+1] ?? path[i];
      const dx=b[0]-a[0], dy=b[1]-a[1], k=s*width/(2*Math.hypot(dx,dy));
      return project(x-dy*k,y+dx*k,d);
    });
    patch(m,[edge(-1),edge(1)]);
  }
  function mount(root:T.Group,sign=1) {
    for (const [m,{pos,index}] of batches) {
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      g.setIndex(index);
      if (sign<0) g.scale(1,1,-1);
      g.computeVertexNormals();
      root.add(new T.Mesh(g,m));
    }
  }
  return {patch,face,loft,box,pad,tile,line,mount};
}

function bevel(x:number,y:number,w:number,h:number,c:number):UV[] {
  const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2;
  return [[l,b+c],[l,t-c],[l+c,t],[r-c,t],[r,t-c],[r,b+c],[r-c,b],[l+c,b]];
}

export function pickup():T.Group {
  const truck=new T.Group(), body=press();
  const {patch,face,loft,box,pad,tile,line}=body;
  const finish=(name:string,color:number,roughness=.46,metalness=.14) =>
    new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide});
  const paint=finish("paint",0xbac3ca,.28,.36);
  const chrome=finish("Polished alloy",0xd9e1e5,.21,.52), satin=finish("Satin nickel",0x919ea8,.31,.42);
  const graphite=finish("Graphite",0x414b56,.34,.38), black=finish("Moulding",0x191f26,.43);
  const voids=finish("Recess",0x090d12,.88,0), liner=finish("Bed liner",0x30363d,.89,0);
  const rubber=finish("All terrain",0x23262a,.84,0), red=finish("Ruby",0x8d1022,.24);
  const led=finish("LED",0xe1f7ff,.15), optic=finish("Reflector",0x90b0c4,.19,.32);
  const brake=finish("brake",0xf52232,.22,.04),signal=finish("signal",0xff931b,.21,.05);
  led.emissive.setHex(0x7593a3);
  brake.emissive.setHex(0x550005);
  signal.emissive.setHex(0x5c2300);
  function glass(opacity:number) {
    const m=finish("glazing",0x223d50,.15,.21);
    m.transparent=true;
    m.depthWrite=false;
    m.opacity=opacity;
    return m;
  }
  const clear=glass(.29), smoked=glass(.52), panorama=glass(.68);

  // Side skin. Carry the lower door scallop and the shoulder through to
  // the stamped flares; build *around* the openings, not over the tires.
  const folds:UV[]=[[.465,.901],[.505,.94],[.58,.96],[.627,.961],[.672,.952],
    [.716,.958],[.79,.969],[1.064,.984],[1.115,.981]];
  function halfWidth(y:number) {
    let i=1;
    while (i+1<folds.length && y>folds[i][0]) i++;
    const [a,b]=folds[i-1],[c,d]=folds[i];
    return mix(b,d,(y-a)/(c-a));
  }
  const arch=.584, nose=-2.635, tail=2.615;
  const edgeZ = (y:number) => .946-.207*(y-1.24);
  // x, beltline height; the front doors drop ahead of the handles.
  const belt:UV[]=[[-1.378,1.323],[-1.243,1.237],[-1.21,1.231],[-.923,1.231],
    [-.885,1.243],[-.786,1.344],[-.754,1.358],[-.04,1.367],[.836,1.379],[1.015,1.381]];
  for (const s of sides) {
    const side:Panel=(x,y,d)=>[x,y,s*(halfWidth(y)+d)];
    const waist:Panel=(x,y,d)=>[x,y,s*(edgeZ(y)+d)];
    const span = (x:number,z:number) => folds.map(([y])=>side(x,y,z));
    for (const [a,b] of [[nose,front-arch],[front+arch,1.015],[1.044,rear-arch],[rear+arch,tail]]) {
      const left=span(a,0), right=span(b,0);
      patch(paint,[left,right]);
      face(black,[left[0],right[0],[b,.465,s*.49],[a,.465,s*.49]]);
    }
    for (const axle of [front,rear]) {
      const outer=[...span(axle-arch,0),...series(9,i=>side(axle+arch*(i-4)/5,1.115,0)),
        ...span(axle+arch,0).reverse()];
      // Nested rounded-square contours blend into a flat pressed lip.
      function contour(rx:number,ry:number,z:number):P[] {
        return outer.map(([x,y])=>{
          const u=(x-axle)/rx, v=(y-.465)/ry;
          const k=(Math.abs(u)**2.32+v**2.32)**(-1/2.32);
          return [axle+u*k*rx,.465+v*k*ry,s*z];
        });
      }
      const rise=axle===front ? .485:.513;
      const crest=contour(.534,rise+.062,1.01473), lip=contour(.493,rise,1.011);
      patch(paint,[outer,contour(.561,rise+.096,.987),crest]);
      patch(paint,[crest,lip]);
      const inner=contour(.493,rise,.967), back=contour(.493,rise,axle===front ? .508:.69);
      patch(paint,[lip,inner]);
      patch(voids,[inner,back]);
      face(voids,back);
    }
    const shoulder=(row:UV[],cap:(x:number,y:number)=>P)=>{
      const top=row.map(([x,y])=>cap(x,y));
      const bottom=row.map(([x])=>side(x,1.115,0));
      const ridge=row.map(([x,y])=>[x,y-.049,.972*s] as P);
      patch(paint,[bottom,ridge]);
      patch(paint,[ridge,row.map(([x,y])=>[x,y-.021,.961*s]),top]);
      return top;
    };
    shoulder(belt,(x,y)=>waist(x,y,0));
    shoulder([[1.044,1.407],[tail,1.407]],(x,y)=>[x,y,s*.939]);
    // Cab-to-box daylight gap, rocker returns, door shut lines and pulls.
    for (const [x,y] of [[1.015,1.381],[1.044,1.407]]) {
      const a=[...span(x,0),[x,y-.049,s*.972] as P,[x,y-.021,s*.961] as P,
        [x,y,s*(x===1.015?edgeZ(y):.939)] as P];
      patch(paint,[a,a.map(([,v]):P=>[x,v,s*.84])]);
    }
    for (const [x,h] of [[-1.296,1.223],[-.04,1.318],[.882,1.331]]) {
      const path=folds.slice(1).map(([y]):UV=>[x,y]);
      path.push([x,h]);
      line(voids,side,path.slice(0,-1),.010,.0025);
      line(voids,(u,v,d)=>[u,v,s*(mix(.981,.972,(v-1.115)/(h-1.115))+d)],
        path.slice(-2),.01,.003);
    }
    line(voids,side,[[-1.296,.51],[.882,.51]],.009,.003);
    for (const x of [-.192,.718]) {
      const mount:Panel=(u,v,d)=>[u,v,s*(.981-.048*(v-1.115)+d)];
      tile(graphite,mount,x,1.225,.206,.067,.026,.004);
      tile(black,mount,x,1.225,.16,.051,.02,.005);
      pad(chrome,s*.99,[1.217,x,.214,.04,.011],[1.239,x,.224,.049,.014],[1.253,x,.19,.034,.012]);
      box(black,x+.062,1.235,s*1.014,.008,.031,.001);
    }
    // Slotted fender vent, no badge or lettering.
    const vent:Panel=(x,y,d)=>[x,y,s*(.981-.073*(y-1.115)+d)];
    tile(chrome,vent,-1.528,1.179,.36,.083,.018,.006);
    tile(black,vent,-1.528,1.18,.344,.067,.013,.008);
    for (let i=0;i<5;i++) line(graphite,vent,[[-1.683+i*.029,1.155],[-1.663+i*.029,1.205]],.011,.01);
    line(satin,vent,[[-1.512,1.18],[-1.388,1.18]],.014,.01);
    pad(black,s*.945,[.337,-.159,2.464,.149,.047],[.399,-.159,2.51,.184,.052]);
    box(satin,-.159,.363,s*1.033,2.387,.026,.007);
    for (const x of [-.955,.573]) box(black,x,.404,s*.853,.093,.13,.127);
    for (const z of [.956,.986,1.016]) box(graphite,-.159,.401,s*z,2.36,.006,.013);
  }

  // Power dome with twin sunken channels, outside ridges and a rolled nose.
  // x at fender, fender height and width, crown, fore/aft bow, relief.
  const hood=[
    [-2.817,1.23,.881,1.263,-.052,0],[-2.797,1.254,.888,1.295,-.06,.1],
    [-2.734,1.278,.911,1.325,-.07,.35],[nose,1.29,.932,1.345,-.07,.74],
    [-2.29,1.308,.942,1.372,-.072,1],[-1.765,1.318,.937,1.395,-.08,1],
    [-1.378,1.323,edgeZ(1.323),1.384,-.09,.78]
  ];
  function bonnet([x,y,w,h,bow,r]:number[],u:number,dy=0):P {
    return [x+bow*(1-u*u),mix(h,y,u*u)+dy*r,w*u];
  }
  for (const s of sides) {
    const rail=(u:number,d=0)=>hood.map(row=>bonnet(row,s*u,d));
    const seam=rail(.837,.003);
    patch(paint,[rail(0),rail(.38),rail(.492,-.005)]);
    patch(paint,[rail(.492,-.005),rail(.55,-.038),rail(.632,-.04)]);
    patch(paint,[rail(.632,-.04),rail(.727,.006),rail(.816,.009),seam]);
    patch(voids,[seam,rail(.845,.003)]);
    patch(paint,[rail(.845,.003),rail(.918,.004),rail(1)]);
    const side=hood.slice(3);
    const fold=side.map(([x,y]):P=>[x,y-.049,s*.972]);
    patch(paint,[side.map(([x]):P=>[x,1.115,s*.981]),fold]);
    patch(paint,[fold,side.map(([x,y]):P=>[x,y-.021,s*.961]),rail(1).slice(3)]);
  }

  // The A pillars, notched side windows and rear glass meet the same roof
  // perimeter. The panorama is a pair of actual openings between the bows.
  const roof=[
    [-.648,1.887,1.923,-.046],[-.562,1.906,1.947,-.019],[-.49,1.913,1.954,0],
    [-.45,1.915,1.956,0],[.111,1.92,1.96088,0],[.181,1.92,1.96088,0],
    [.738,1.912,1.954,0],[.78,1.908,1.95,0],[.925,1.896,1.939,0],
    [.978,1.86,1.886,0]
  ];
  function crown([x,y,h,bow]:number[],u:number):P {
    return [x+bow*(1-u*u),mix(h,y,u**4),edgeZ(y)*u];
  }
  const across=[-1,-.96,-.89,-.776,-.742,-.45,0,.45,.742,.776,.89,.96,1];
  const roofRows=roof.map(row=>across.map(u=>crown(row,u)));
  patch(paint,roofRows.slice(0,3));
  patch(paint,roofRows.slice(7));
  for (const i of [2,3,4,5,6]) {
    const rows=roofRows.slice(i,i+2);
    patch(paint,rows.map(row=>row.slice(0,4)));
    patch(paint,rows.map(row=>row.slice(-4)));
    if (i===3 || i===5) {
      patch(black,rows.map(row=>row.slice(3,5)));
      patch(black,rows.map(row=>row.slice(-5,-3)));
      patch(panorama,rows.map(row=>row.slice(4,-4)));
    } else patch(black,rows.map(row=>row.slice(3,-3)));
  }
  const wind=(u:number,v:number):P=>{
    const a=bonnet(end(hood),u), b=crown(roof[0],u);
    const p=between(a,b,v);
    p[0]-=.067*v*(1-v)*(1-u*u);
    return p;
  };
  const back=(u:number,v:number)=>between([1.015,1.381,edgeZ(1.381)*u],crown(end(roof),u),v);
  const windZ=[-1,-.923,-.888,-.72,-.52,-.26,0,.26,.52,.72,.888,.923,1];
  const hoodEdge:UV[]=[[0,0],[.38,0],[.492,-.005],[.55,-.038],[.632,-.04],[.727,.006],[.816,.009],
    [.837,.003],[.845,.003],[.918,.004],[1,0]];
  for (const project of [wind,back]) {
    const isFront=project===wind;
    const us=isFront?[...hoodEdge.slice(1).reverse().map(([u])=>-u),...hoodEdge.map(([u])=>u)]:
      [-1,-.946,-.898,-.273,-.248,.248,.273,.898,.946,1];
    const vs=isFront?[0,.074,.143,.55,.914,.96,1]:[0,.066,.12,.887,.935,1];
    for (let i=1;i<vs.length;i++) {
      const rows=[vs[i-1],vs[i]].map(v=>us.map(u=>project(u,v)));
      if (isFront && i===1) {
        // Bring the two recessed power-dome channels into the cowl.
        rows[0]=us.map((u,j)=>bonnet(end(hood),u,hoodEdge[Math.abs(j-hoodEdge.length+1)][1]));
        patch(black,rows);
      }
      else if (i===1 || i===vs.length-1) patch(paint,rows);
      else if (i===2 || i===vs.length-2) patch(black,rows);
      else {
        for (let j=1;j<us.length;j++) {
          const mat=j===1 || j===us.length-1 ? paint :
            j===2 || j===us.length-2 || !isFront && (j===4 || j===6) ? black : isFront ? clear:smoked;
          patch(mat,rows.map(row=>row.slice(j-1,j+1)));
        }
      }
    }
  }
  box(paint,1,.923,0,.03,.916,1.68);
  box(black,.972,1.016,0,.032,.735,1.703);
  box(black,.986,1.866,0,.049,.071,.49);
  box(brake,1.013,1.868,0,.012,.05,.32);
  for (const s of sides) {
    box(led,1.012,1.868,s*.2,.013,.048,.064);
    const side:Panel=(x,y,d)=>[x,y,s*(edgeZ(y)+d)];
    function window(outline:UV[],opening:UV[],cx:number,cy:number,m:Finish) {
      const project=(path:UV[],d:number)=>path.map(([x,y])=>side(x,y,d));
      const outer=project(outline,0), frame=project(opening,0);
      const gasket=opening.map(([x,y])=>side(mix(x,cx,.055),mix(y,cy,.084),-.009));
      patch(paint,[outer,frame],true);
      patch(black,[frame,gasket],true);
      const center=side(cx,cy,-.009);
      gasket.forEach((p,i)=>face(m,[center,p,gasket[(i+1)%gasket.length]]));
    }
    window([...belt.slice(0,8),[-.04,1.92],[-.45,1.915],[-.49,1.913],[-.562,1.906],[-.648,1.887]],
      [[-1.211,1.332],[-1.206,1.272],[-1.187,1.257],[-.932,1.257],[-.902,1.27],
        [-.805,1.369],[-.762,1.383],[-.092,1.392],[-.092,1.858],[-.463,1.851],
        [-.52,1.84],[-.573,1.82],[-.61,1.796]],-.59,1.643,clear);
    window([[-.04,1.367],[.836,1.379],[1.015,1.381],[.978,1.86],[.925,1.896],
        [.78,1.908],[.738,1.912],[.181,1.92],[.111,1.92],[-.04,1.92]],
      [[.011,1.393],[.778,1.404],[.838,1.434],[.837,1.798],[.825,1.831],
        [.804,1.842],[.769,1.846],[.181,1.858],[.11,1.858],[.011,1.858]],.416,1.62,smoked);
    face(black,[side(-.098,1.392,.002),side(.016,1.393,.002),side(.016,1.858,.002),side(-.098,1.858,.002)]);
    line(chrome,side,[[-1.209,1.249],[-.927,1.249],[-.896,1.259],[-.796,1.36],
      [-.76,1.373],[.786,1.395],[.84,1.42]],.014,.004);
    line(voids,side,[[-.04,1.367],[-.04,1.92]],.01,.005);
    line(voids,side,[[.884,1.38],[.877,1.821],[.856,1.867],[.815,1.884],[-.545,1.895],[-.646,1.851],
      [-1.285,1.348],[-1.296,1.271]],.009,.005);
    // Pedestal, two-piece mirror cap, turn repeater and rear-facing silver.
    face(black,[side(-1.22,1.26,.011),side(-1.187,1.432,.012),side(-1.046,1.26,.011)]);
    pad(black,1.002*s,[1.254,-1.129,.133,.174,.032],[1.337,-1.088,.143,.211,.033]);
    pad(black,1.096*s,[1.301,-1.087,.117,.201,.028],[1.358,-1.093,.173,.238,.033],
      [1.464,-1.087,.161,.238,.03],[1.492,-1.081,.131,.196,.023]);
    pad(paint,1.096*s,[1.394,-1.115,.14,.238,.028],[1.468,-1.11,.132,.233,.032],
      [1.495,-1.092,.117,.196,.028]);
    tile(sideGlass(),(u,v,d)=>[-1.012+d,v,u*s],1.096,1.403,.184,.136,.022,.009);
    box(signal,-1.182,1.376,1.116*s,.009,.019,.136);
    box(signal,-1.124,1.376,1.215*s,.089,.017,.00078);
  }

  for (const u of [-.8,.04]) {
    const blade=(v:number)=>series(5,i=>{
      const p=wind(u+i*.178,v+i*.008);
      p[1]+=.009;
      return p;
    });
    patch(voids,[blade(.095),blade(.116)]);
  }

  // Recessed grille, raised stepped surround and two horizontal bridges
  // that pass into the stacked optics. All depths follow the bowed fascia.
  const fascia:Panel=(z,y,d)=>[-2.869+.052*(z/.881)**2-d,y,z];
  const frontRow=(y:number,d:number,w=.881)=>windZ.map(u=>fascia(w*u,y,d));
  patch(black,[frontRow(.664,-.009),frontRow(1.222,-.009)]);
  patch(paint,[frontRow(1.212,.001),windZ.map(u=>bonnet(hood[0],u))]);
  const rim:UV[]=[[-.537,.71],[-.594,.742],[-.652,.856],[-.652,1.156],[-.605,1.224],
    [-.555,1.24],[.555,1.24],[.605,1.224],[.652,1.156],[.652,.856],[.594,.742],[.537,.71]];
  function grille(dw:number,dh:number,d:number) {
    return rim.map(([z,y])=>fascia(z*dw,.975+(y-.975)*dh,d));
  }
  patch(graphite,[grille(1.017,1.043,-.015),grille(1,1,.026)],true);
  patch(chrome,[grille(1,1,.026),grille(.976,.947,.038),grille(.94,.861,.031)],true);
  patch(satin,[grille(.94,.861,.031),grille(.924,.846,.003)],true);
  for (let i=0;i<10;i++) {
    const y=.788+.042*i, w=i===0 ? .532:i===1 || i===9 ? .565:.598;
    const row=(h:number,d:number)=>series(9,j=>fascia((j-4)*w/4,h,d));
    patch(graphite,[row(y-.012,.001),row(y+.004,.014)]);
    patch(satin,[row(y+.004,.014),row(y+.01,.012)]);
  }
  for (let i=-10;i<=10;i++) {
    const z=i*.054, inset=Math.abs(i)===10 ? .027:0;
    line(graphite,fascia,[[z,.762+inset],[z,1.189-inset]],.013,.002);
  }
  for (const y of [.939,1.009]) {
    patch(chrome,[frontRow(y-.021,.038,.837),frontRow(y-.012,.053,.837),
      frontRow(y+.013,.053,.837),frontRow(y+.021,.033,.837)]);
    patch(satin,[frontRow(y-.021,.038,.837),frontRow(y-.033,.012,.837)]);
    for (const s of sides) {
      const z=.837*s;
      face(satin,[fascia(z,y-.021,.038),fascia(z,y+.021,.033),fascia(z,y+.013,.053),fascia(z,y-.012,.053)]);
    }
  }
  // Full-width pressed bumper with a lower valance, grille opening and tow eyes.
  const bumper:Panel=(z,y,d)=>[-2.94259+.056*z*z+.013*Math.max(0,1-Math.abs(z)*2.9)-d,y,z];
  function bumperRow(y:number,d:number,w:number,corner:number):P[] {
    return [[corner,y,-w],...windZ.map(u=>bumper(u*(w-.112),y,d)),[corner,y,w]];
  }
  patch(chrome,[bumperRow(.429,-.08,.917,-2.653),bumperRow(.47,-.014,.956,-2.624),
    bumperRow(.505,0,.96,-2.62),bumperRow(.662,0,.964,-2.621),bumperRow(.692,-.019,.963,-2.62)]);
  patch(black,[bumperRow(.692,-.019,.963,-2.62),bumperRow(.709,-.042,.955,-2.621),
    bumperRow(.72,-.099,.941,-2.627)]);
  patch(black,[bumperRow(.429,-.08,.917,-2.653),bumperRow(.405,-.078,.913,-2.649),
    bumperRow(.281,-.141,.825,-2.664)]);
  box(black,-2.707,.571,0,.266,.261,1.662);
  box(black,-2.629,.351,0,.246,.138,1.56);
  const inset=(u:number,v:number,d:number):P=>bumper(u,v,(Math.abs(u)>.54 ? .009:.006)-d);
  for (const s of sides) {
    // Wrap the outer light lens into the fender rather than ending it in a box.
    const head:Panel=(z,y,d)=>fascia(z*s,y,d);
    const wrap:Panel=(x,y,d)=>{
      const t=(x+2.817)/.182;
      return [x,y,s*(.881+.103*(2*t-t*t)+d)];
    };
    const cheek=(y:number):P[]=>[wrap(-2.817,y,0),wrap(-2.77,y,0),wrap(-2.704,y,0),[nose,y,s*halfWidth(y)]];
    patch(black,[cheek(.7),cheek(1.115)]);
    patch(black,[[head(.881,.698,.014),head(.881,1.206,.014)],[wrap(-2.817,.7,0),wrap(-2.817,1.21,0)]]);
    const shoulder:P[]=[[nose,1.115,.981*s],[nose,1.241,.972*s],[nose,1.269,.961*s],
      [nose,1.29,.932*s]];
    patch(paint,[cheek(1.115),[wrap(-2.817,1.21,0),wrap(-2.77,1.221,-.008),
      wrap(-2.704,1.234,-.014),shoulder[1]]]);
    patch(paint,[[wrap(-2.817,1.21,0),wrap(-2.77,1.221,-.008),wrap(-2.704,1.234,-.014),shoulder[1]],
      hood.slice(0,4).map(row=>bonnet(row,s))]);
    face(chrome,[[-2.653,.429,.917*s],[-2.624,.47,.956*s],[-2.62,.505,.96*s],
      [-2.621,.692,.963*s],[-2.643,.692,.861*s],[-2.653,.429,.861*s]]);
    face(black,[[-2.74,.702,.92*s],[nose,.7,.953*s],[nose,.465,.9*s],[-2.74,.465,.89*s]]);
    tile(black,head,.759,.963,.252,.514,.042,.014);
    for (const y of [.848,1.112]) {
      tile(satin,head,.749,y,.171,.124,.021,.025);
      tile(black,head,.749,y,.151,.109,.018,.03);
      tile(optic,head,.749,y,.113,.078,.014,.034);
      tile(led,head,.751,y,.092,.049,.011,.038);
    }
    line(led,head,[[.617,1.207],[.806,1.207],[.841,1.199],[.861,1.169],
      [.861,.844],[.842,.779],[.813,.756],[.603,.756]],.024,.052);
    line(signal,head,[[.668,.975],[.829,.975]],.024,.05);
    line(optic,wrap,[[-2.817,1.191],[-2.77,1.197],[-2.704,1.2],[-2.654,1.199]],.017,.014);
    for (const y of [.824,1.092]) {
      line(signal,wrap,[[-2.745,y-.077],[-2.745,y+.072]],.032,.015);
    }
    line(graphite,wrap,[[-2.817,.965],[-2.766,.965],[-2.71,.965],[nose,.965]],.084,.01);
    // Fog lamps, lower slots and recessed recovery hooks.
    tile(black,inset,s*.713,.567,.289,.174,.036,.005);
    tile(graphite,inset,s*.713,.591,.21,.089,.013,.003);
    tile(led,inset,s*.713,.591,.163,.046,.008,.001);
    tile(black,inset,s*.415,.495,.158,.079,.028,.004);
    line(satin,inset,[[s*.369,.499],[s*.389,.477],[s*.443,.477],[s*.464,.499]],.018,0);
  }
  // The centre face is flat to keep the foremost edge at the bumper datum.
  box(voids,-2.931,.582,0,.018,.143,.674);
  for (const y of [.55,.598]) for (const s of sides) box(graphite,-2.94,y,.249*s,.003,.009,.144);
  box(black,-2.933,.586,0,.017,.177,.338);
  box(satin,-2.94159,.587,0,.002,.141,.298);

  // Open Styleside. The liner turns up the bulkhead, both sides and the
  // tailgate. Leave the flat central 50.6 inches unobstructed between tubs.
  const deck=.88646, railTop=1.43, bulk=1.105, gate=2.80934;
  box(liner,(bulk+gate)/2,deck-.037,0,gate-bulk,.074,1.28524);
  box(liner,(1.044+bulk)/2,1.131,0,bulk-1.044,.543,1.76);
  box(black,1.078,1.414,0,.08,.032,1.756);
  box(liner,gate+.021,1.119,0,.042,.568,1.647);
  for (let i=-9;i<=9;i++) {
    const z=.087*i;
    const beads=Math.abs(i)<=7 ? [[1.127,2.783]]:[[1.127,1.212],[2.197,2.783]];
    for (const [x0,x1] of beads) {
      const rib=(y:number,w:number,p:number):P[]=>[[x0+p,y,z-w],[x0+p,y,z+w],[x1-p,y,z+w],[x1-p,y,z-w]];
      const ridge=rib(deck+.015,.018,.016);
      patch(liner,[rib(deck,.03,0),ridge],true);
      face(liner,ridge);
    }
  }
  for (let i=-4;i<=4;i++) {
    const z=i*.179;
    const pressFace:Panel=(u,v,d)=>[bulk+d,v,u];
    const channel=(w:number,h:number,d:number)=>bevel(z,1.145,w,h,.028).map(([u,v])=>pressFace(u,v,d));
    const high=channel(.096,.35,.018);
    patch(liner,[channel(.14,.394,0),high],true);
    face(liner,high);
    face(black,[[gate-.001,.946,z-.021],[gate-.001,1.306,z-.021],[gate-.001,1.306,z+.021],[gate-.001,.946,z+.021]]);
  }
  for (const s of sides) {
    const wall:Panel=(x,y,d)=>[x,y,s*(.86-d)];
    box(liner,1.959,1.2,s*.887,1.719,.41,.054);
    for (const [a,b] of [[bulk,rear-.428],[rear+.428,gate]]) {
      box(liner,(a+b)/2,deck-.037,s*.75881,b-a,.074,.23238);
      box(liner,(a+b)/2,.933,s*.887,b-a,.128,.054);
    }
    // Taper the floor-side ends as well as the top of each wheelhouse.
    const profile:UV[]=[[-.489,deck],[-.444,.948],[-.35,1.06],[-.273,1.101],
      [-.19,1.114],[.19,1.114],[.273,1.101],[.35,1.06],[.444,.948],[.489,deck]];
    const tub=(z:number,k:number,h:number)=>profile.map(([u,y]):P=>[rear+k*u,deck+h*(y-deck),s*z]);
    const inner=tub(.64262,.889,.792);
    face(liner,inner);
    patch(liner,[inner,tub(.655,.931,.9),tub(.685,.97,.98),tub(.734,1,1),tub(.864,1,1)]);
    for (const x of [rear-.126,rear,rear+.126]) box(black,x,1.114,s*.793,.039,.009,.127);
    for (const x of [1.2,2.383,2.598,2.763]) {
      box(liner,x,1.139,s*.839,.071,.47,.046);
    }
    for (const x of [1.195,2.613]) {
      tile(voids,wall,x,1.237,.128,.111,.015,.049);
      tile(graphite,wall,x,1.237,.099,.085,.016,.051);
      line(satin,wall,[[x-.032,1.255],[x-.023,1.217],[x+.024,1.217],[x+.032,1.255]],.012,.054);
      box(black,x,.952,s*.807,.067,.059,.029);
    }
    tile(black,wall,2.703,1.306,.091,.062,.011,.01);
    tile(optic,wall,2.703,1.306,.07,.038,.009,.013);
    // Cap overhangs both faces. Stake pockets are recessed in its top.
    pad(black,.881*s,[1.396,1.933,1.783,.125,.014],[railTop,1.933,1.783,.142,.019]);
    const top:Panel=(x,z,d)=>[x,railTop+d,z*s];
    for (const x of [1.172,2.677]) {
      tile(graphite,top,x,.884,.103,.069,.011,.001);
      tile(voids,top,x,.884,.083,.05,.007,.002);
    }
    // Rail tapers down into the tail lamp pocket.
    const endPanel=folds.map(([y,z]):P=>[tail,y,s*z]);
    endPanel.push([tail,1.358,s*.972],[tail,1.386,s*.961],[tail,1.407,s*.939]);
    const corner=endPanel.map(([,y,z]):P=>[2.819,y,z*.964]);
    patch(paint,[endPanel,corner]);
    patch(paint,[corner,corner.map(([,y]):P=>[2.846,y,s*.802])]);
    box(black,2.719,.597,s*.791,.226,.247,.252);
  }
  // Flush round fuel door on the driver's side only.
  const fuel=(r:number,d:number)=>series(20,i=>{
    const y=1.182+r*Math.sin(tau*i/20);
    return [1.292+r*Math.cos(tau*i/20),y,.981-.039*(y-1.115)+d] as P;
  });
  patch(voids,[fuel(.084,.003),fuel(.077,.003)],true);
  face(paint,fuel(.077,.003));

  // Folded tailgate skin and latch/camera. Leave the embossing unbranded.
  const tailgate:Panel=(z,y,d)=>[2.867+d,y,z];
  const gateRows=[
    [.743,-.03,.797],[.782,-.001,.797],[.834,.005,.797],[.876,-.007,.797],
    [1.156,-.007,.797],[1.192,.007,.797],[1.323,.007,.797],[1.364,-.005,.797],[1.4,-.011,.797]
  ];
  for (let i=1;i<gateRows.length;i++) {
    patch(paint,gateRows.slice(i-1,i+1).map(([y,d,w])=>[-w,w].map(z=>tailgate(z,y,d))));
  }
  for (const s of sides) {
    patch(black,[gateRows.map(([y,d,w])=>tailgate(s*w,y,d)),
      gateRows.map(([y])=>tailgate(.824*s,y,-.028))]);
    // Side repeat of the U-shaped light pipes on the rear corners.
    const wrap:Panel=(x,y,d)=>[x,y,(.985-.17*(x-tail)+d)*s];
    tile(black,wrap,2.716,1.067,.219,.564,.035,.002);
    tile(red,wrap,2.716,1.067,.202,.541,.028,.005);
    tile(brake,wrap,2.717,1.257,.162,.092,.014,.008);
    tile(brake,wrap,2.717,.881,.162,.078,.012,.008);
    tile(black,wrap,2.692,1.073,.126,.149,.018,.008);
    const lens:Panel=(z,y,d)=>[2.869-(z-.81)*.32+d,y,z*s];
    const outline=bevel(.893,1.067,.174,.566,.024);
    loft(black,[-.057,.004].map(d=>outline.map(([u,v])=>lens(u,v,d))));
    tile(red,lens,.893,1.067,.16,.549,.019,.007);
    tile(black,lens,.887,1.067,.102,.242,.011,.011);
    tile(led,lens,.887,1.051,.076,.083,.01,.016);
    tile(signal,lens,.887,1.142,.08,.042,.007,.016);
    for (const t of sides) {
      const y=1.067+.192*t;
      tile(brake,lens,.889,y,.099,.092,.017,.014);
      for (let i=-1;i<=1;i++) line(red,lens,[[.85,y+.021*i],[.93,y+.021*i]],.006,.017);
    }
    line(brake,lens,[[.831,1.321],[.932,1.321],[.955,1.297],[.955,.839],[.931,.815],[.831,.815]],.017,.02);
  }
  box(black,2.836,1.409,0,.093,.042,1.633);
  box(black,2.875,1.299,0,.04,.125,.354);
  tile(voids,tailgate,0,1.302,.268,.073,.019,.03);
  box(satin,2.898,1.322,0,.011,.023,.226);
  tile(optic,tailgate,0,1.259,.027,.023,.006,.031);
  const emboss=(w:number,h:number,d:number)=>bevel(0,1.017,w,h,.041).map(([u,v])=>tailgate(u,v,d));
  patch(paint,[emboss(1.45,.255,-.007),emboss(1.384,.196,.004)],true);
  face(paint,emboss(1.384,.196,.004));

  // Stepped bumper, inset license pocket, receiver and spare under the bed.
  box(black,2.813,.61,0,.163,.258,1.729);
  box(satin,2.902,.617,0,.017,.143,.297);
  for (const s of sides) {
    pad(chrome,.595*s,[.463,2.777,.225,.689,.046],[.507,2.795,.286,.739,.046],
      [.692,2.795,.29518,.739,.047]);
    pad(black,.595*s,[.689,2.795,.29518,.744,.039],[.741,2.787,.28,.731,.034]);
    for (const x of [2.865,2.891,2.917]) box(graphite,x,.742,s*.592,.013,.006,.558);
    tile(black,(u,v,d)=>[2.94259+d,v,u],.821*s,.584,.043,.043,.012,.00001);
    box(black,2.798,.416,s*.073,.172,.038,.043);
  }
  box(graphite,2.828,.397,0,.223,.104,.113);
  box(voids,2.94,.397,0,.003,.071,.076);
  box(satin,2.903,.504,0,.068,.046,.544);
  const spare=(r:number,y:number)=>series(20,i=>[2.338+r*Math.cos(tau*i/20),y,r*Math.sin(tau*i/20)] as P);
  loft(rubber,[spare(.371,.373),spare(.406,.404),spare(.406,.597),spare(.372,.636)]);
  face(graphite,spare(.219,.37));
  for (const s of sides) {
    box(black,-.03,.412,s*.447,5.415,.185,.122);
    box(graphite,1.71,.307,s*.472,1.344,.064,.065);
  }
  box(black,-1.996,.862,0,1.547,.875,1.012);
  box(black,-2.035,1.159,0,1.37,.247,1.804);
  box(voids,-.196,.482,0,2.398,.085,1.707);
  box(black,1.909,.711,0,1.726,.223,1.217);
  for (const axle of [front,rear]) {
    const pin=(z:number,r:number)=>series(10,i=>[axle+r*Math.cos(tau*i/10),radius+r*Math.sin(tau*i/10),z] as P);
    loft(graphite,[pin(-.713,.068),pin(.713,.068)]);
    loft(black,[pin(-.166,.091),pin(-.08,.18),pin(.08,.18),pin(.166,.091)]);
  }
  const pipe=(z:number,r:number)=>series(12,i=>[2.436+r*Math.cos(tau*i/12),.387+r*Math.sin(tau*i/12),z] as P);
  patch(satin,[pipe(-.496,.056),pipe(-.956,.056),pipe(-.961,.045)],true);
  face(voids,pipe(-.96,.045));

  // Five-place cabin. The cushion insert, column, gauges and wheel share
  // the seated driver's datum rather than the bottom of the door.
  const leather=finish("Charcoal leather",0x262930,.56,.02);
  const insert=finish("Seat inserts",0x44484f,.78,.01);
  const welt=finish("Saddle piping",0x96634c,.61,.05);
  const lcd=finish("Display",0x10293d,.18,.06), ice=finish("Instrument light",0x79cfe7,.21);
  ice.emissive.setHex(0x21507c);
  const [sx,sy,sz]=driver;
  box(liner,-.195,.549,0,2.375,.085,1.79);
  box(black,-1.254,.868,0,.222,.593,1.762);
  for (const s of sides) {
    box(leather,-.155,.894,s*.891,2.282,.651,.085);
    box(leather,.413,1.276,s*.884,1.141,.142,.075);
    box(leather,-.469,1.265,s*.884,.581,.125,.075);
    for (const x of [-.603,.465]) {
      box(insert,x,.985,s*.842,.784,.254,.033);
      box(black,x,1.101,s*.823,.792,.042,.034);
      box(welt,x,1.075,s*.818,.764,.011,.019);
      box(satin,x-.18,1.105,s*.798,.143,.022,.027);
      pad(leather,s*.8,[.837,x,.53,.082,.025],[.926,x,.617,.12,.038]);
      box(black,x-.162,.928,s*.801,.17,.01,.067);
    }
    // Sloped inner B-post, seat belt reel and upper guide.
    const post:Panel=(x,y,d)=>[x,y,s*(edgeZ(y)-d)];
    face(black,[post(-.08,1.21,.044),post(.002,1.21,.044),post(.002,1.89,.044),post(-.08,1.89,.044)]);
    line(leather,post,[[-.017,.85],[-.067,1.633]],.044,.092);
    box(graphite,-.063,1.62,s*.798,.056,.07,.052);
    box(black,-.056,.643,s*.483,1.971,.034,.597);
    for (const row of [0,1]) {
      const x=row ? .555:sx, y=row ? .955:sy, z=s*(row ? .537:sz), w=row ? .513:.536;
      pad(black,z,[.607,x,.37,w-.09,.035],[y-.123,x,.422,w-.046,.033]);
      pad(leather,z,[y-.142,x,.47,w-.03,.045],[y-.054,x-.021,.514,w,.048],
        [y-.007,x,.474,w-.024,.054]);
      pad(insert,z,[y-.028,x,.456,.353,.03],[y,x,.418,.329,.024]);
      pad(leather,z,[y-.023,x+.218,.134,w-.035,.043],[y+.323,x+.278,.146,w,.052],
        [y+.517,x+.304,.128,w-.051,.035],[y+.557,x+.304,.092,w-.119,.031]);
      const panel:Panel=(u,v,d)=>[x+.145+v*.17-d,y+v,z+u];
      tile(insert,panel,0,.273,.329,.482,.036,.012);
      for (const t of sides) {
        line(welt,panel,[[t*.169,.053],[t*.169,.462],[t*.151,.505]],.009,.015);
        box(satin,x+.306,y+.598,z+t*.071,.017,.105,.016);
      }
      for (const v of [.232,.36]) line(leather,panel,[[-.157,v],[.157,v]],.008,.015);
      pad(leather,z,[y+.617,x+.284,.128,.223,.031],[y+.729,x+.277,.154,.265,.039],
        [y+.798,x+.298,.105,.222,.037]);
      box(black,x+.085,y-.004,z-s*.267,.064,.103,.034);
      box(red,x+.085,y+.051,z-s*.267,.042,.013,.023);
    }
  }
  pad(leather,0,[.602,.533,.376,.587,.032],[.942,.534,.48,.569,.033]);
  pad(leather,0,[.92,.765,.151,.6,.04],[1.498,.848,.124,.569,.028]);
  pad(insert,0,[.994,.685,.047,.36,.014],[1.442,.755,.052,.36,.014]);
  pad(leather,0,[1.494,.825,.125,.24,.03],[1.636,.841,.116,.204,.03]);

  // Dashboard brow, 12-inch centre stack, slats, switch bank and cluster.
  pad(leather,0,[.806,-1.156,.328,1.691,.044],[1.171,-1.129,.451,1.711,.052],
    [1.32,-1.153,.469,1.762,.059],[1.35,-1.194,.393,1.71,.065]);
  box(welt,-.904,1.188,0,.017,.039,1.684);
  box(satin,-.904,1.162,0,.016,.012,1.679);
  const dash:Panel=(u,v,d)=>[-.887+d,v,u];
  for (const z of [-.758,-.219,.219,.758]) {
    box(graphite,-.905,1.213,z,.08,.194,.09);
    for (let i=-2;i<=2;i++) line(black,dash,[[z-.033,1.218+.03*i],[z+.033,1.218+.03*i]],.012,.024);
    line(chrome,dash,[[z-.023,1.221],[z+.023,1.221]],.007,.026);
  }
  box(black,-.923,1.115,0,.133,.407,.348);
  tile(satin,dash,0,1.211,.313,.191,.008,.032);
  tile(lcd,dash,0,1.211,.298,.18,.008,.034);
  tile(optic,dash,-.055,1.221,.16,.132,.005,.035);
  line(ice,dash,[[-.122,1.239],[-.064,1.241],[-.034,1.192],[.002,1.192]],.009,.037);
  for (let i=0;i<4;i++) line(ice,dash,[[.048,1.268-.029*i],[.115-.01*i,1.268-.029*i]],.008,.037);
  for (const z of [-.138,-.071,.071,.138]) {
    tile(chrome,dash,z,1.064,.043,.043,.012,.034);
    tile(graphite,dash,z,1.064,.033,.033,.01,.035);
  }
  pad(black,sz,[1.194,-.959,.207,.377,.037],[1.356,-.992,.234,.424,.046],
    [1.398,-1.006,.184,.314,.046]);
  tile(lcd,dash,sz,1.279,.333,.133,.018,.035);
  for (const t of sides) {
    const z=sz+.095*t;
    line(ice,dash,series(13,i=>{
      const a=tau*(i/16-.125);
      return [z+.049*Math.cos(a),1.275+.049*Math.sin(a)];
    }),.006,.037);
    line(welt,dash,[[z,1.275],[z+.026*t,1.305]],.006,.038);
    box(black,-1.062,.691,sz+t*.092,.034,.087,.077);
  }
  // Console, cup wells and folding transmission lever.
  pad(black,0,[.593,-.45,.968,.369,.034],[.911,-.452,.979,.371,.041]);
  pad(leather,0,[.906,-.179,.412,.368,.023],[1.036,-.188,.413,.369,.042],
    [1.062,-.189,.376,.352,.041]);
  box(satin,-.619,.916,0,.436,.016,.322);
  box(graphite,-.619,.924,0,.42,.009,.308);
  for (const x of [-.485,-.625]) {
    const ring=(r:number,y:number)=>series(12,i=>[x+r*Math.cos(tau*i/12),y,-.077+r*Math.sin(tau*i/12)] as P);
    patch(chrome,[ring(.061,.928),ring(.053,.935)],true);
    face(voids,ring(.053,.935));
  }
  pad(black,.066,[.926,-.623,.209,.093,.018],[1.012,-.648,.066,.061,.015],
    [1.052,-.633,.118,.068,.016],[1.069,-.63,.092,.056,.011]);
  box(satin,-.579,1.041,.066,.013,.029,.046);
  const steer:Panel=(u,v,d)=>[sx-.36-.32*v+d,sy+.331+v,sz+u];
  const grip=(r:number,d:number)=>series(20,i=>steer(r*Math.cos(tau*i/20),r*Math.sin(tau*i/20),d));
  const rimParts=press();
  rimParts.patch(black,[grip(.155,-.018),grip(.177,0),grip(.16,.022),grip(.138,0),grip(.155,-.018)],true);
  box(black,sx-.434,sy+.309,sz,.205,.093,.091);
  rimParts.line(leather,steer,[[-.155,.01],[0,-.026],[.155,.01]],.056,0);
  rimParts.line(chrome,steer,[[-.024,-.148],[-.043,-.036],[.043,-.036],[.024,-.148]],.024,.009);
  rimParts.loft(leather,[-.014,.043].map(d=>bevel(0,-.013,.131,.114,.024).map(([u,v])=>steer(u,v,d))));
  for (const t of sides) rimParts.tile(graphite,steer,t*.107,-.001,.048,.039,.008,.006);
  steeringWheel(truck,[sx-.36,sy+.331,sz],.32,rim=>rimParts.mount(rim));
  box(black,-.746,1.847,0,.035,.088,.036);
  box(black,-.718,1.805,0,.052,.076,.256);
  tile(optic,dash,0,1.805,.235,.057,.009,.197);
  body.mount(truck);

  // Six-lug alloys: rolled barrel, machined forked spokes, inset hex nuts
  // and shoulders of the tire. Z is local to the hub, positive outboard.
  const wheel=press();
  const polar=(a:number,r:number,z:number):P=>[Math.cos(a)*r,Math.sin(a)*r,z];
  const segments=24;
  const ring=(r:number,z:number)=>series(segments,i=>polar(tau*i/segments,r,z));
  const turned=(m:Finish,...section:UV[])=>wheel.patch(m,section.map(([r,z])=>ring(r,z)),true);
  wheel.face(black,ring(.274,-.115));
  turned(rubber,[.274,-.115],[.366,-.131],[.404,-.113],[radius,-.086],[radius,.086],
    [.403,.114],[.364,.135],[.306,.1375],[.27,.122]);
  turned(black,[.353,.136],[.335,.1375]);
  turned(chrome,[.27,.122],[.26,.131],[.245,.128]);
  turned(graphite,[.245,.128],[.234,.061],[.224,.048]);
  wheel.face(voids,ring(.224,.048));
  wheel.face(satin,ring(.177,.051));
  const hubRing=(r:number,z:number)=>series(12,i=>polar(tau*i/12,r,z));
  wheel.patch(graphite,[hubRing(.112,.055),hubRing(.099,.12),hubRing(.077,.127)],true);
  wheel.face(chrome,hubRing(.077,.127));
  wheel.face(graphite,hubRing(.041,.13));
  for (let i=0;i<segments;i++) {
    const a=tau*(i+.5)/segments;
    for (const t of sides) {
      wheel.face(black,[polar(a-.044,.417,t*.041),polar(a-.006,.417,t*.041),
        polar(a+.092,.405,t*.113),polar(a+.029,.405,t*.113)]);
    }
  }
  for (let i=0;i<6;i++) {
    const a=tau*i/6;
    for (const t of sides) {
      const spoke=(w:number,d:number)=>[[.085,.158,.163,.129],[.139,.131,.137,.127],
        [.205,.204,.094,.113],[.25,.258,.101,.125]].map(([r,offset,width,z])=>polar(a+t*(offset+width*w),r,z+d));
      wheel.patch(chrome,[spoke(-1,0),spoke(.42,.004),spoke(1,0)]);
      for (const w of sides) wheel.patch(graphite,[spoke(w,0),spoke(w,-.051)]);
    }
    const [x,y]=polar(a+tau/12,.058,0);
    const lug=(r:number,z:number)=>series(6,j=>[x+r*Math.cos(j*tau/6),y+r*Math.sin(j*tau/6),z] as P);
    wheel.patch(black,[lug(.017,.128),lug(.011,.135)],true);
    wheel.face(satin,lug(.011,.135));
  }
  for (const s of sides) {
    const hub=new T.Group();
    hub.name="wheel";
    hub.position.set(front,radius,s*.86233);
    wheel.mount(hub,s);
    const aft=hub.clone();
    aft.position.set(rear,radius,s*.86741);
    truck.add(hub,aft);
  }
  return truck;
}
