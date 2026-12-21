import * as T from "three";
import { sideGlass, steeringWheel } from "./controls";

// 2023 Toyota 4Runner TRD Pro 4WD, Solar Octane / black. CarMax Loveland,
// stock 28925705: https://www.carmax.com/car/28925705
// Toyota US, pp. 18, 22: 191.3 x 75.8 x 72 in (excluding rack), 109.8 in
// wheelbase, 63.2 in tracks, P265/70R17. Body centred, nose along -X.
// https://www.toyota.com/content/dam/toyota/brochures/pdf/2023/4runner_ebrochure.pdf#page=22
// https://pressroom.toyota.com/toyota-4runner-celebrates-historic-run-with-40th-anniversary-special-edition/
// Toyota Product Information, pp. 1-5 (drivetrain, chassis and curb weight):
// https://staging.cedricthecarguy.com/wp-content/uploads/2023/11/2023_Toyota_4Runner_Product_Information.pdf
// Profile and detailing references (overhang split and cabin points estimated):
// https://www.motorauthority.com/news/1139153_2023-toyota-4runner-trd-pro-test-drive-review
// https://www.thetorquereport.com/2023-toyota-4runner-review/
// Basket modelled to 77 in overall: https://www.toyota-4runner.org/3718927-post1.html

type Point = [number,number,number];
type Finish = T.MeshStandardMaterial;
const front = -1.46, rear = front+2.78892, track = 1.60528;
const radius = .2159+.265*.7, halfLength = 2.42951;
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const lerp = (a:Point,b:Point,t:number):Point => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const shift = ([x,y,z]:Point,dx:number,dy:number,dz:number):Point => [x+dx,y+dy,z+dz];
const loop = (n:number,point:(c:number,s:number)=>Point) =>
  Array.from({length:n},(_,i)=>point(Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)));

// Keep hard folds between panels but share normals inside each pressed surface.
// Mirror the left half before adding the asymmetric pieces to the same buffers.
function panels() {
  const batches=new Map<Finish,{v:number[]; f:number[]}>();
  function add(m:Finish,rows:Point[][]) {
    let batch=batches.get(m);
    if(!batch) batches.set(m,batch={v:[],f:[]});
    const offset=batch.v.length/3;
    for(const row of rows) for(const p of row) batch.v.push(...p);
    return {offset,f:batch.f};
  }
  function grid(m:Finish,rows:Point[][],wrap=false) {
    const {offset,f}=add(m,rows), n=rows[0].length;
    for(let j=0;j<rows.length-1;j++) {
      const k=offset+n*j;
      for(let i=0;i<(wrap?n:n-1);i++) {
        const a=k+i,b=k+(i+1)%n;
        f.push(a,b,a+n,b,b+n,a+n);
      }
    }
  }
  function face(m:Finish,row:Point[]) {
    const {offset,f}=add(m,[row]);
    for(let i=2;i<row.length;i++) f.push(offset,offset+i-1,offset+i);
  }
  function solid(m:Finish,rows:Point[][]) {
    grid(m,rows,true);
    face(m,rows[0].slice().reverse());
    face(m,rows[rows.length-1]);
  }
  function box(m:Finish,x:number,y:number,z:number,l:number,h:number,w:number) {
    const a=x-l/2,b=x+l/2,c=z-w/2,d=z+w/2;
    const row=(v:number):Point[]=>[[a,v,c],[a,v,d],[b,v,d],[b,v,c]];
    const lo=row(y-h/2),hi=row(y+h/2);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(m,[lo[i],lo[j],hi[j],hi[i]]);
    }
    face(m,lo.reverse());
    face(m,hi);
  }
  function pipe(m:Finish,path:Point[],r:number,n=6,axis:Point=[0,1,0]) {
    const nodes=path.map(p=>new T.Vector3(...p));
    const sections=nodes.map((p,i)=>{
      const along=new T.Vector3().subVectors(nodes[i+1]??p,nodes[i-1]??p).normalize();
      const u=new T.Vector3(...axis).cross(along).setLength(r),v=along.clone().cross(u);
      return loop(n,(c,s)=>p.clone().addScaledVector(u,c).addScaledVector(v,s).toArray());
    });
    if(path[0][2]===0 && path[path.length-1][2]===0) grid(m,sections,true);
    else solid(m,sections);
  }
  function reflect() {
    for(const {v,f} of batches.values()) {
      const end=v.length, count=f.length, copy:number[]=[];
      for(let i=0;i<end;i+=3) {
        copy.push(v[i+2]===0 ? i/3 : v.length/3);
        if(v[i+2]!==0) v.push(v[i],v[i+1],-v[i+2]);
      }
      for(let i=0;i<count;i+=3) f.push(copy[f[i]],copy[f[i+2]],copy[f[i+1]]);
    }
  }
  function mount(group:T.Group,shared?:typeof batches) {
    for(const [m,{v,f}] of batches) {
      // Pool stationary finishes used by both the interior and the shell.
      const fixed=shared?.get(m);
      if(fixed) {
        const offset=fixed.v.length/3;
        fixed.v.push(...v);
        for(const index of f) fixed.f.push(index+offset);
        continue;
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(v,3));
      g.setIndex(f);
      g.computeVertexNormals();
      group.add(new T.Mesh(g,m));
    }
  }
  return {grid,face,solid,box,pipe,reflect,mount,batches};
}

export function runner():T.Group {
  const car=new T.Group(), shell=panels();
  const {grid,face,solid,box,pipe}=shell;
  const finish=(name:string,color:number,roughness=.44,metalness=.1)=>
    new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide});
  const paint=finish("paint",0xff5019,.267,.31);
  const black=finish("Blackout",0x14171c,.32,.23), liner=finish("Liner",0x090c10,.94,0);
  const trim=finish("Graphite",0x32373e,.53), steel=finish("Steel",0x69737e,.38,.47);
  const silver=finish("Aluminium",0xb3bec8,.29,.58), optic=finish("Optic",0x48627b,.16,.38);
  const ruby=finish("Garnet",0x780b19,.2), brake=finish("brake",0xf31b2d,.17);
  const signal=finish("signal",0xff921f,.2), led=finish("led",0xecfaff,.15);
  brake.emissive.setHex(0x740008);
  signal.emissive.setHex(0x521900);
  led.emissive.setHex(0xb6dafe);
  const glass=finish("glass",0x475f6f,.14,.17), tint=finish("Privacy",0x203545,.15,.24);
  for(const pane of [glass,tint]) {
    pane.transparent=true;
    pane.depthWrite=false;
    pane.opacity=pane===glass ? .32:.59;
  }

  // The narrow door skins run between the flares. At the crease above them
  // the shoulder turns inward to meet the hood, belt moulding and hatch sill.
  const noseX=-2.072,tailX=2.119, cowlX=-.875;
  const belt=(x:number)=>x<cowlX ? mix(1.104,1.192,(x-noseX)/(cowlX-noseX))
    : mix(1.192,1.229,(x-cowlX)/(tailX-cowlX));
  const cheek=[[.4,.835],[.439,.878],[.515,.892],[.61,.885],[.719,.899],
    [.945,.911],[1.028,.912],[1.055,.916]];
  const flank=(x:number):Point[]=>cheek.map(([y,z])=>[x,y,z]);
  const shoulder=(x:number):Point[]=>[[x,1.055,.916],[x,belt(x)-.032,.912],
    [x,belt(x)-.011,.899],[x,belt(x),.873]];
  const archWidth=.563;
  const sillStart=front+archWidth,sillEnd=rear-archWidth;
  const waist=[noseX,front-archWidth,front-.32,front,front+.32,sillStart,cowlX,
    -.76,.26,sillEnd,1.06,1.215,rear,1.485,1.66,rear+archWidth,tailX];
  grid(paint,waist.map(shoulder).reverse());
  for(const [a,b] of [[noseX,front-archWidth],[sillStart,sillEnd],[rear+archWidth,tailX]]) {
    grid(paint,[flank(b),flank(a)]);
    face(liner,[[a,.4,0],[b,.4,0],[b,.4,.835],[a,.4,.835]]);
  }

  // Squared top, flattened leading and trailing shoulders, a turned under
  // painted edge and a continuous black wheel tub, deeper for steering lock.
  for(const x of [front,rear]) {
    const outside=[...flank(x-archWidth),...[x-.32,x,x+.32].map((a):Point=>[a,1.055,.916]),
      ...flank(x+archWidth).reverse()];
    const half=[[.474,.4],[.473,.473],[.462,.552],[.436,.646],[.393,.735],
      [.335,.813],[.268,.86],[.189,.889],[.096,.900]];
    function opening(d:number,w:number):Point[] {
      const side=(s:number)=>half.map(([u,y]):Point=>
        [x+s*u*(1+2*d),y+2*d*(y-.4),w-.019*(u/.474)**4]);
      return [...side(-1),[x,.903+d,w],...side(1).reverse()];
    }
    const lip=opening(0,.951), peak=opening(.019,.96266), outer=opening(.069,.957);
    grid(paint,[lip,peak]);
    grid(paint,[peak,outer,opening(.082,.943)]);
    grid(paint,[opening(.082,.943),outside]);
    const inner=x===front ? .442:.599;
    const tub=lip.map(([u,y]):Point=>[u,y,inner]);
    grid(liner,[tub,lip]);
    face(liner,tub.slice().reverse());
    face(liner,[[x-archWidth,.4,0],[x+archWidth,.4,0],[x+archWidth,.4,inner],[x-archWidth,.4,inner]]);
    for(const i of [0,18]) {
      const foot:Point=[outside[i][0],.4,inner];
      face(liner,[tub[i],lip[i],peak[i],outer[i],opening(.082,.943)[i],outside[i],foot]);
    }
    grid(black,[[[x+.47,.431,.687],[x+.48,.431,.941]],
      [[x+.496,.306,.716],[x+.508,.302,.942]]]);
    box(trim,x,.352,.367,.563,.1,.099);
  }

  // End skins turn through the same vertical section as the side. Normalised
  // transverse stations let the lamps and valances follow each corner.
  const stations=[0,.246,.432,.534,.632,.744,.838,.91,.964,1];
  function end(back:boolean,profile:number[][],sweep:number[]) {
    const x=back ? tailX:noseX, sign=back ? 1:-1;
    const section=[...flank(x),...shoulder(x).slice(1)];
    function at(u:number,y:number,depth=0):Point {
      let i=1,j=1,k=1;
      while(i<stations.length-1 && stations[i]<u) i++;
      while(j<section.length-1 && section[j][1]<y) j++;
      while(k<profile.length-1 && profile[k][0]<y) k++;
      const t=mix(sweep[i-1],sweep[i],(u-stations[i-1])/(stations[i]-stations[i-1]));
      const z=mix(section[j-1][2],section[j][2],(y-section[j-1][1])/(section[j][1]-section[j-1][1]));
      const a=profile[k-1],b=profile[k],dx=mix(a[1],b[1],(y-a[0])/(b[0]-a[0]));
      return [mix(sign*dx,x,t)+sign*depth*(1-.68*t),y,u*z+depth*t];
    }
    const rows=profile.map(([y])=>stations.map(u=>at(u,y)));
    const surface=(m:Finish,lines:Point[][])=>grid(m,back ? lines.reverse():lines);
    surface(black,rows.slice(0,2));
    surface(paint,rows.slice(1));
    const floor:Point[]=[[x,.4,0],...rows[0]];
    face(liner,back ? floor:floor.reverse());
    function band(m:Finish,spans:number[][],d:number,edge?:Finish,...folds:number[]) {
      const points=(index:number,depth:number)=>spans.map(s=>at(s[0],s[index],depth));
      const lo=points(1,d),hi=points(2,d);
      const ridges=folds.map(t=>spans.map(([u,l,h])=>at(u,mix(l,h,t),d)));
      surface(m,[lo,...ridges,hi]);
      if(!edge) return;
      const a=points(1,-.003),b=points(2,-.003),last=a.length-1;
      surface(edge,[a,lo]);
      surface(edge,[hi,b]);
      if(spans[0][0]!==0) face(edge,[a[0],b[0],hi[0],lo[0]]);
      face(edge,[a[last],lo[last],hi[last],b[last]]);
    }
    return {at,band,top:rows[rows.length-1]};
  }
  const nose=end(false,[[.4,2.21],[.439,2.286],[.515,2.376],[.61,2.397],[.719,2.391],
    [.803,2.372],[.945,2.356],[1.028,2.344],[1.055,2.339],[1.072,2.334],[1.093,2.32],[1.104,2.307]],
    [0,.009,.037,.072,.127,.219,.344,.514,.738,1]);
  const tail=end(true,[[.4,2.276],[.439,2.352],[.515,2.417],[.61,halfLength],[.66,2.417],
    [.682,2.395],[.701,2.329],[.719,2.323],[.945,2.332],[1.028,2.327],[1.055,2.325],
    [1.197,2.311],[1.218,2.302],[1.229,2.294]],
    [0,.009,.029,.048,.082,.147,.26,.445,.69,1]);

  // Two separate apertures. The raised, black bridge wraps into the side
  // cheeks of the lower grille; below it the skid slopes back to the frame.
  nose.band(black,[[0,.458,.846],[.246,.461,.841],[.432,.466,.824],[.534,.471,.813],
    [.592,.492,.803],[.632,.535,.802],[.695,.672,.805],[.702,.774,.803]],.021,black,.33);
  nose.band(liner,[[0,.582,.807],[.246,.586,.806],[.432,.594,.794],
    [.534,.61,.786],[.589,.642,.783],[.651,.763,.781]],.022);
  for(const [y,w] of [[.622,.523],[.669,.572],[.714,.598],[.758,.62]]) {
    nose.band(trim,[0,.246,.432,w].map(u=>[u,y+.018*u*u,y+.013+.018*u*u]),.028);
  }
  nose.band(trim,[[0,.488,.545],[.246,.49,.547],[.432,.497,.552],[.534,.508,.565],
    [.57,.53,.58],[.632,.646,.68]],.027);
  nose.band(black,[[0,.569,.651],[.246,.571,.648],[.307,.592,.634]],halfLength-2.397,black,.5);
  nose.band(black,[[0,.802,1.074],[.246,.803,1.074],[.368,.806,1.072],[.429,.816,1.068],
    [.492,.885,1.065],[.531,.961,1.062],[.538,1.017,1.061]],.016,black);
  nose.band(liner,[[0,.835,1.053],[.246,.837,1.053],[.392,.844,1.05],
    [.458,.925,1.047],[.506,1.006,1.044]],.019);
  // Recessed diamond grille and unlettered heritage bar.
  for(let i=0;i<4;i++) {
    const y=.866+i*.05;
    for(let j=0;j<5;j++) {
      const u=.049+j*.095;
      if(u>.39+i*.023) continue;
      const diamond=(r:number)=>[[-.047,0],[0,.025],[.047,0],[0,-.025]].map(([a,b])=>
        nose.at(u+a*r,y+b*r,.023));
      grid(trim,[diamond(1),diamond(.77)],true);
    }
  }
  nose.band(black,[[0,.91,1.003],[.246,.911,1.003],[.408,.915,1.001],[.484,.98,1]],.034,trim);
  nose.band(trim,[[0,.992,1.002],[.246,.992,1.002],[.408,.991,1.001],[.476,.99,1]],.036);
  nose.band(black,[[0,.69,.835],[.12,.69,.835]],.03);
  nose.band(optic,[[0,.708,.82],[.098,.708,.82]],.032);
  nose.band(black,[[.655,.495,.516],[.716,.498,.788],[.75,.51,.811],[.838,.524,.825],
    [.898,.573,.848],[.915,.632,.853],[.931,.839,.861]],.016,black,.34);
  nose.band(liner,[[.719,.549,.613],[.744,.529,.754],[.838,.548,.769],
    [.869,.602,.789],[.903,.785,.821]],.02);
  nose.band(trim,[[.749,.753,.774],[.838,.763,.788],[.88,.799,.826],[.92,.838,.863]],.023);

  // Black-edged stepped headlight, internal reflector shelves, projector and
  // amber corner prism. Keep the lens parts independently relightable.
  nose.band(black,[[.438,1.04,1.066],[.534,.88,1.067],[.602,.853,1.068],[.721,.85,1.074],
    [.81,.892,1.078],[.91,.883,1.082],[.964,.939,1.084],[1,1.023,1.08]],.013,black);
  nose.band(steel,[[.478,1.028,1.052],[.548,.895,1.05],[.608,.873,1.052],
    [.72,.872,1.056],[.81,.91,1.061],[.91,.904,1.064],[.964,.971,1.063],[.99,1.04,1.064]],.018);
  nose.band(black,[[.498,1.028,1.043],[.561,.91,1.034],[.627,.894,1.036],
    [.721,.891,1.043],[.81,.929,1.049],[.91,.93,1.049],[.964,1.022,1.051]],.022);
  nose.band(silver,[[.513,1.002,1.023],[.565,.921,1.022],[.612,.928,1.021],[.625,.996,1.022]],.026);
  nose.band(led,[[.533,.989,1.005],[.566,.959,1.003],[.602,.962,1.004]],.028);
  nose.band(optic,[[.772,.975,1.032],[.838,.947,1.037],[.906,.95,1.04]],.026);
  nose.band(signal,[[.823,.981,.993],[.884,.949,1.029],[.915,.939,1.047],
    [.964,.994,1.049],[.988,1.038,1.054]],.031);
  nose.band(silver,[[.565,.889,.902],[.611,.865,.885],[.72,.866,.882],
    [.81,.901,.918],[.91,.896,.91]],.025);
  for(const [u,y,r] of [[.682,.968,.08],[.796,.643,.072]]) {
    const lens=(k:number,d:number)=>loop(16,(c,s)=>nose.at(u+r*c*k/.91,y+r*s*k,d));
    grid(black,[lens(1.06,.015),lens(1,.038)],true);
    grid(silver,[lens(1,.038),lens(.8,.041)],true);
    grid(optic,[lens(.8,.041),lens(.56,.044)],true);
    face(led,lens(.56,.044));
  }

  // Vertical wraparound tail lamps: two inset stop panels, a silver divider,
  // separate indicator and clear reversing light. The hatch meets their inset.
  tail.band(black,[[.63,1.028,1.205],[.66,.849,1.211],[.709,.839,1.218],
    [.838,.842,1.217],[.91,.849,1.213],[.964,.89,1.206],[1,.971,1.193]],.012,black);
  tail.band(ruby,[[.647,1.042,1.19],[.674,.86,1.198],[.744,.853,1.205],
    [.838,.855,1.204],[.91,.864,1.198],[.964,.915,1.193],[1,1.003,1.179]],.016);
  for(const [lo,hi,endRise] of [[1.125,1.187,0],[.874,.968,.076]]) {
    tail.band(brake,[[.683,lo+.008,hi],[.744,lo,hi],[.838,lo,hi],[.91,lo+.008,hi],
      [.964,lo+endRise*.72,hi+endRise*.31],[.992,lo+endRise+.008,hi+endRise*.56]],.021);
  }
  tail.band(silver,[[.639,.986,1.097],[.744,.977,1.107],[.838,.976,1.109],
    [.91,.985,1.112],[.964,1.015,1.11],[1,1.049,1.101]],.022);
  tail.band(optic,[[.649,1.01,1.079],[.744,.996,1.095],[.838,.995,1.096],
    [.91,1.01,1.1],[.964,1.05,1.1]],.025);
  tail.band(signal,[[.774,1.009,1.082],[.838,1.008,1.084],[.91,1.019,1.089],
    [.964,1.055,1.087]],.029);
  tail.band(led,[[.66,1.027,1.068],[.741,1.013,1.082]],.028);
  tail.band(black,[[0,1.012,1.098],[.246,1.011,1.09],[.432,1.009,1.084],
    [.534,1.007,1.08],[.643,.985,1.082]],.031,black);
  tail.band(trim,[[0,1.087,1.098],[.246,1.081,1.09],[.432,1.075,1.084],
    [.534,1.071,1.08],[.643,1.067,1.082]],.033);
  tail.band(black,[[0,.693,.709],[.246,.692,.708],[.534,.693,.709],[.621,.707,.724],
    [.655,.74,.764],[.666,.85,.862]],.009);
  tail.band(black,[[0,.644,.687],[.246,.644,.687],[.534,.644,.686],[.632,.645,.68],[.696,.651,.666]],.007,black,.38,.85);
  tail.band(black,[[0,.403,.539],[.246,.408,.54],[.432,.42,.539],[.534,.443,.517]],.009,black,.25,.81);
  tail.band(trim,[[0,1.02,1.031],[.246,1.02,1.031],[.432,1.018,1.028],[.601,1.009,1.019]],.034);
  tail.band(black,[[.711,.49,.546],[.838,.486,.544],[.904,.495,.542]],.011);
  tail.band(ruby,[[.728,.501,.535],[.838,.496,.534],[.89,.505,.532]],.015);
  tail.band(black,[[0,.756,.973],[.2,.756,.973],[.282,.812,.973],[.328,.945,.973]],.008);
  tail.band(black,[[.654,.736,.855],[.663,.746,.854]],.014);

  // Hood shoulders kick up on both sides of a broad centre depression.
  const bonnet=[nose.top,...[
    [-2.055,.172,1.15],[-1.96,.104,1.174],[-1.78,.067,1.192],[-1.46,.049,1.209],
    [-1.16,.058,1.221],[-.955,.095,1.224],[cowlX,.124,1.215],
  ].map(([x,bow,h])=>stations.map((u,i):Point=>[
    x-bow*(1-u*u),mix(h,belt(x),u*u)+[0,-.002,-.01,-.014,.003,.014,.009,.004,0,0][i],.873*u,
  ]))];
  grid(paint,bonnet);
  const gap=(path:Point[],dx:number,dy:number,dz:number)=>
    grid(liner,[path,path.map(p=>shift(p,dx,dy,dz))]);
  gap(bonnet.map(row=>shift(row[6],0,.002,-.003)),0,0,.006);
  gap(bonnet[0].slice(0,7).map(p=>shift(p,-.002,.001,0)),.004,.005,0);
  const scoop=(x:number,h:number,w:number,bottom:number):Point[]=>[
    [x,h,0],[x+.004,h-.002,w*.65],[x+.011,h-.009,w*.84],
    [x+.02,h-.021,w*.93],[x+.036,bottom,w],
  ];
  const intake=scoop(-1.901,1.268,.347,1.172);
  grid(paint,[intake,scoop(-1.826,1.278,.357,1.17),scoop(-1.54,1.267,.365,1.184),
    scoop(-1.243,1.23,.373,1.197),scoop(-1.16,1.209,.361,1.176)]);
  grid(paint,[intake,scoop(-1.912,1.252,.318,1.176)]);
  face(liner,[...scoop(-1.912,1.252,.318,1.176),[-1.916,1.171,0]]);
  grid(trim,[[[-1.92,1.212,0],[-1.9,1.212,.269]],[[-1.92,1.22,0],[-1.9,1.22,.264]]]);

  // The front and back lights share their precise perimeter vertices with
  // the roof, shoulder and posts. Leave the moonroof open to the headliner.
  const roofSide=1.728;
  const roof=[
    [-.268,-.122,1.773],[-.191,-.072,1.801],[-.133,0,1.817],
    [-.101,0,1.82],[.371,0,1.8288],[.399,0,1.8288],[.49,0,1.8288],
    [1.28,0,1.827],[1.81,.029,1.815],[1.969,.085,1.781],
  ].map(([x,bow,h])=>stations.map((u,i):Point=>[x+bow*(1-u*u),
    mix(h,roofSide,[0,.004,.019,.032,.046,.07,.117,.205,.448,1][i]),.769*u]));
  grid(paint,roof.slice(0,3));
  grid(paint,roof.slice(2,6).map(row=>row.slice(4)));
  grid(paint,roof.slice(5));
  for(const i of [2,3,4]) {
    grid(black,roof.slice(i,i+2).map(row=>row.slice(i===3 ? 3:0,5)));
  }
  grid(tint,roof.slice(3,5).map(row=>row.slice(0,4)));
  const gutter=roof.slice(1,-1).map(row=>shift(row[6],0,.003,0));
  grid(black,[gutter,gutter.map(p=>shift(p,0,-.002,.017))]);
  for(const z of [.163,.326,.489]) {
    const h=1.829-.014*z;
    grid(paint,[[[.53,h-.007,z-.022],[.554,h,z-.012],[.554,h,z+.012],[.53,h-.007,z+.022]],
      [[1.797,h-.019,z-.022],[1.788,h-.011,z-.012],[1.788,h-.011,z+.012],[1.797,h-.019,z+.022]]]);
  }
  const cowl=bonnet[bonnet.length-1];
  function screen(base:Point[],top:Point[],back:boolean) {
    const row=(t:number)=>base.map((p,i)=>shift(lerp(p,top[i],t),
      (back ? .013 : -.033)*(1-stations[i]**2)*Math.sin(Math.PI*t),0,0));
    const rows=[base,row(.074),row(.49),row(.918),top];
    const patch=(m:Finish,s:Point[][])=>grid(m,back ? s.reverse():s);
    patch(black,rows.slice(0,2));
    patch(back?tint:glass,rows.slice(1,4).map(r=>r.slice(0,8)));
    patch(black,rows.slice(1,4).map(r=>r.slice(7,9)));
    patch(back?black:paint,rows.slice(1,4).map(r=>r.slice(8)));
    patch(black,rows.slice(3));
    return rows;
  }
  screen(cowl,roof[0],false);
  const backlight=screen(tail.top,roof[9],true);
  const roofLip=(x:number,dy:number,depth:number):Point[]=>stations.map(u=>
    [x-.077*u*u,1.798+dy-.053*u**4,depth*u]);
  grid(paint,[roof[9],roofLip(2.108,.012,.784),roofLip(2.28,.002,.799),roofLip(2.294,-.02,.798)]);
  grid(black,[roofLip(2.294,-.02,.798),roofLip(2.237,-.05,.78),backlight[3]]);
  face(black,[roof[9][9],roofLip(2.108,.012,.784)[9],roofLip(2.28,.002,.799)[9],
    roofLip(2.294,-.02,.798)[9],roofLip(2.237,-.05,.78)[9],backlight[3][9]]);
  grid(brake,[[[2.294,1.772,0],[2.289,1.772,.206]],[[2.295,1.795,0],[2.29,1.795,.206]]]);

  // Each pair is the foot and crown of a glazing bar. Taper the front
  // daylight opening and kick the rear door glass up against the wide C-post.
  const pillars=[
    [cowlX,-.268],[-.813,-.214],[-.738,-.168],[-.615,-.135],[.201,.217],
    [.277,.278],[.35,.351],[1.084,1.09],[1.13,1.128],[1.175,1.203],
    [1.279,1.254],[1.48,1.448],[1.523,1.478],[2.036,1.884],[tailX,1.969],
  ];
  const pillarsAt=(i:number,t:number):Point=>{
    const [x,top]=pillars[i];
    return [mix(x,top,t),mix(belt(x),roofSide,t),mix(.873,.769,t)];
  };
  const windowRows=pillars.map((_,i)=>{
    const lo=[.05,.063,.077,.062,.059,.06,.06,.06,.06,.069,.263,.099,.079,.084,.084][i];
    const hi=[.91,.918,.912,.939,.944,.945,.945,.943,.943,.938,.919,.921,.933,.898,.901][i];
    return [0,lo-.023,lo,hi,hi+.023,1].map(k=>pillarsAt(i,k));
  });
  for(let i=0;i<pillars.length-1;i++) {
    const a=windowRows[i],b=windowRows[i+1];
    const post=i===0 || i===10 || i===13, fixed=i===1 || i===4 || i===5 || i===7 || i===11;
    if(post) {
      face(paint,[a[0],b[0],b[5],a[5]]);
      continue;
    }
    if(fixed) face(black,[a[0],b[0],b[4],a[4]]);
    else {
      face(black,[a[0],b[0],b[2],a[2]]);
      face(i<4?glass:tint,[a[2],b[2],b[3],a[3]]);
      face(black,[a[3],b[3],b[4],a[4]]);
    }
    face(paint,[a[4],b[4],b[5],a[5]]);
  }
  const beltMoulding=windowRows.map(row=>shift(row[0],0,-.004,.003));
  grid(black,[beltMoulding,beltMoulding.map(p=>shift(p,0,.012,-.001))]);
  for(const i of [1,5,10]) {
    gap(windowRows[i].map(p=>shift(p,-.003,0,.002)),.006,0,0);
  }
  // Pressed door hems, swage-line pulls and the rear dogleg which lands on
  // the top of the flare, rather than crossing the wheel opening.
  for(const [x,bottom] of [[-.813,-.76],[.277,.256]]) {
    const seam=flank(x).slice(1,-1).concat(shoulder(x)).map(p=>
      shift(p,(bottom-x)*Math.max(0,(.95-p[1])/.511)**2,0,.0025));
    gap(seam,.006,0,0);
  }
  gap([[1.279,1.229,.874],[1.281,1.213,.902],[1.283,1.192,.915],[1.292,1.055,.919],
    [1.299,1.001,.948],[1.295,.97,.961],[1.279,.925,.96266],[1.274,.901,.956]],.007,0,0);
  gap([[-.76,.44,.881],[.256,.44,.881],[.745,.44,.881],[.783,.466,.923],[.8,.519,.958]],0,.006,.002);
  gap([[.8,.519,.958],[.825,.616,.956],[.889,.75,.96],[.974,.876,.956],
    [1.073,.951,.954],[1.166,.98,.948],[1.292,.996,.951]],0,.006,.002);
  for(const x of [.111,1.097]) {
    const y=belt(x)-.129;
    const recess=loop(10,(c,s)=>[x+.113*c,y+.037*s,.917-.001*s]);
    face(black,recess);
    const handle=(dy:number,dz:number):Point[]=>[
      [x-.111,y+.63*dy,.91],[x-.078,y+dy,.937+dz],[x+.069,y+dy,.937+dz],[x+.111,y+.63*dy,.911],
    ];
    grid(paint,[handle(-.016,-.002),handle(-.013,.01),handle(.014,.011),handle(.019,-.012)]);
    box(black,x+.063,y,.949,.013,.008,.003);
  }
  box(black,-.07,.391,.864,1.728,.078,.129);
  pipe(black,[[-.874,.342,.844],[-.797,.343,.922],[.717,.343,.922],[.802,.344,.858]],.032,7);
  for(const x of [-.448,.392]) {
    box(trim,x,.361,.89,.435,.028,.124);
    for(const z of [.893,.918,.943]) face(black,[[x-.2,.377,z],[x-.2,.377,z+.008],
      [x+.2,.377,z+.008],[x+.2,.377,z]]);
  }

  // Black swept mirror foot, body-colour cap, wraparound repeater and a
  // separate, planar reflector for the live rearView texture.
  face(black,[[-.774,1.21,.882],[-.592,1.216,.878],[-.617,1.33,.856]]);
  pipe(black,[[-.686,1.247,.844],[-.637,1.255,.936],[-.579,1.29,.985]],.036,7,[1,0,0]);
  const mirror=(x:number,k:number):Point[]=>[
    [-1,-.48],[-.78,-.91],[.48,-1],[.91,-.72],[1,.195],[.92,.69],
    [.55,.978],[-.566,1],[-.95,.71],
  ].map(([u,v])=>[x+.031*u*k,1.352+.087*v*k,1.011+.122*u*k]);
  const bezel=mirror(-.506,.979),reflector=mirror(-.498,.846);
  face(paint,mirror(-.666,.405));
  grid(paint,[mirror(-.666,.405),mirror(-.627,.858),mirror(-.56,1),bezel],true);
  grid(black,[bezel,mirror(-.488,.955),reflector],true);
  face(sideGlass(),reflector);
  grid(black,[[[-.68,1.323,.975],[-.66,1.308,1.064],[-.564,1.315,1.129],[-.494,1.327,1.131]],
    [[-.682,1.35,.975],[-.662,1.345,1.064],[-.565,1.338,1.131],[-.494,1.343,1.131]]]);
  grid(signal,[[[-.678,1.332,1.007],[-.664,1.323,1.064],[-.566,1.322,1.132],[-.506,1.332,1.134]],
    [[-.678,1.343,1.007],[-.664,1.338,1.064],[-.566,1.335,1.132],[-.506,1.34,1.134]]]);

  // Tubular roof basket with raised leading fairing, cast supports and
  // an open slatted floor. The horizontal rail crown sets overall height.
  for(const x of [.576,1.218,1.835]) {
    solid(black,[[[x-.126,1.795,.569],[x-.113,1.793,.684],[x+.109,1.793,.684],[x+.124,1.795,.569]],
      [[x-.086,1.888,.59],[x-.07,1.888,.667],[x+.068,1.888,.667],[x+.088,1.888,.59]]]);
  }
  pipe(black,[[.341,1.868,0],[.342,1.868,.55],[.375,1.868,.608],[.438,1.868,.631],
    [1.882,1.868,.631],[1.942,1.868,.601],[1.975,1.868,.545],[1.975,1.868,0]],.021);
  pipe(black,[[.425,1.93,0],[.429,1.93,.544],[.46,1.932,.607],[.526,1.9348,.631],
    [1.837,1.9348,.631],[1.91,1.9348,.611],[1.961,1.93,.556],[1.961,1.93,0]],.021,8);
  grid(trim,[[[.324,1.851,0],[.325,1.851,.526],[.35,1.852,.595]],
    [[.414,1.947,0],[.417,1.947,.536],[.448,1.943,.593]]]);
  for(const x of [.536,.99,1.427,1.863]) {
    box(black,x,1.905,.632,.058,.075,.039);
    face(steel,[[x-.013,1.897,.653],[x+.013,1.897,.653],[x+.013,1.91,.653],[x-.013,1.91,.653]]);
  }
  shell.reflect();
  for(const x of [.562,.897,1.233,1.569,1.842]) box(black,x,1.872,0,.062,.03,1.248);
  // Single-sided details: fuel door, both wipers, plate plinth and hitch.
  const fuel=(r:number)=>loop(18,(c,s)=>{
    const y=1.079+r*s;
    return [1.755+r*c,y,y>1.055 ? .918-.025*(y-1.055):.915+.047*(y-1.028)];
  });
  grid(black,[fuel(.091),fuel(.085)],true);
  for(const start of [-.891,-.026]) {
    const blade=(k:number):Point[]=>[0,.25,.5,.75,1].map(t=>{
      const u=start+t*.822;
      const low:Point=[cowlX-.124*(1-u*u),1.215-.023*u*u,.873*u];
      const top:Point=[-.268-.122*(1-u*u),1.773-.045*u**4,.769*u];
      return shift(lerp(low,top,k+.017*t),-.023,.002,0);
    });
    grid(black,[blade(.056),blade(.084)]);
    pipe(black,[blade(.038)[1],blade(.071)[3]],.009,4);
  }
  box(black,2.353,.866,0,.031,.181,.351);
  box(silver,2.371,.866,0,.007,.149,.305);
  box(optic,2.375,.927,0,.003,.019,.297);
  for(const z of [-.101,.101]) {
    face(steel,[[2.378,.915,z-.005],[2.378,.925,z-.005],[2.378,.925,z+.005],[2.378,.915,z+.005]]);
    box(black,2.353,.989,z,.027,.019,.071);
  }
  box(black,2.356,.978,0,.035,.027,.051);
  box(optic,2.376,.978,0,.007,.021,.025);
  box(trim,2.236,.378,0,.145,.077,1.418);
  box(black,2.281,.362,0,.276,.089,.1);
  box(liner,2.421,.36,0,.005,.058,.06);
  box(liner,.002,.359,0,3.46,.105,.768);
  for(const x of [front,rear]) {
    pipe(black,[[x,radius,-.699],[x,radius,.699]],.068,8);
    solid(trim,[[-.129,.087],[0,.153],[.129,.087]].map(([z,r])=>loop(10,(c,s)=>[x+r*c,radius+r*s,z])));
  }
  const level=(x:number,y:number,z:number,r:number,n=12)=>loop(n,(c,s)=>[x+r*c,y,z-r*s]);
  solid(black,[level(1.931,.263,0,.316,16),level(1.931,.295,0,.393,16),level(1.931,.419,0,.393,16)]);
  const skid=(x:number,y:number,w:number):Point[]=>[[x,y,-w],[x,y,w]];
  grid(silver,[skid(-2.365,.492,.388),skid(-2.306,.422,.371),skid(-1.939,.296,.303),skid(-1.642,.28,.296)]);
  for(const z of [-.224,-.112,0,.112,.224]) {
    grid(trim,[[[-2.346,.457,z-.034],[-2.346,.457,z+.034]],[[-2.323,.43,z-.032],[-2.323,.43,z+.032]]]);
  }
  pipe(black,[[1.664,.36,-.433],[2.028,.341,-.544],[2.077,.344,-.743]],.045,8);
  const exhaust=(z:number,r:number)=>loop(12,(c,s)=>[2.081+r*c,.345+r*s,z]);
  grid(steel,[exhaust(-.714,.049),exhaust(-.889,.059),exhaust(-.891,.048)],true);
  face(liner,exhaust(-.89,.048));
  const cabin=new T.Group(), inside=panels();
  cabin.name="Cabin";
  car.add(cabin);
  const leather=finish("leather",0x25272b,.67,0), insert=finish("Perforated",0x3b3c3f,.78,0);
  const stitch=finish("Stitching",0xc43124,.77,0), pad=finish("Dash",0x22252a,.81,0);
  const lcd=finish("Display",0x18354a,.23);
  lcd.emissive.setHex(0x082434);
  const seatX=-.048,seatY=.807,seatZ=.413;
  // Close the sill-to-floor return and the back of the load bay. The low
  // floor stops before each tub; a raised deck bridges the rear axle.
  inside.grid(pad,[[[cowlX,1.192,.873],[.27,belt(.27),.873],[1.27,belt(1.27),.873],[tailX,1.229,.873]],
    [[cowlX,1.175,.787],[.27,1.19,.787],[1.27,1.203,.787],[tailX,1.213,.787]],
    [[cowlX,1.102,.765],[.27,1.119,.765],[1.27,1.133,.765],[tailX,1.143,.765]]]);
  inside.grid(leather,[[[cowlX,1.102,.765],[.27,1.119,.765],[1.27,1.133,.765],[tailX,1.143,.765]],
    [[cowlX,.905,.763],[.27,.905,.763],[1.27,.927,.763],[tailX,.927,.763]],
    [[cowlX,.54,.748],[.27,.54,.748],[.812,.54,.748],[tailX,.942,.748]]]);
  for(const x of [-.516,.465]) {
    inside.grid(trim,[[[x,1.087,.762],[x+.22,1.088,.762],[x+.727,1.1,.762]],
      [[x,1.042,.756],[x+.22,1.043,.756],[x+.727,1.059,.756]]]);
    inside.grid(steel,[[[x,1.081,.757],[x+.69,1.094,.758]],[[x,1.088,.757],[x+.69,1.1,.758]]]);
    inside.box(black,x+.179,1.056,.744,.163,.051,.043);
    inside.box(silver,x+.179,1.061,.72,.118,.017,.013);
    inside.box(pad,x+.412,.913,.72,.56,.063,.126);
    inside.box(black,x+.273,.947,.698,.139,.012,.048);
    inside.pipe(leather,[[x+.184,.937,.699],[x+.293,1.03,.727],[x+.33,1.064,.736]],.025,5,[0,0,1]);
  }
  const post=(i:number,dx:number)=>windowRows[i].map(p=>shift(p,dx,0,-.051));
  for(const i of [0,5,10,13]) {
    const left=post(i,i===0 ? .042:0),right=post(i+1,i===0 ? .017:0);
    inside.grid(pad,[[windowRows[i][0],left[0],right[0],windowRows[i+1][0]],
      [windowRows[i][5],left[5],right[5],windowRows[i+1][5]]]);
  }
  // Headliner returns around the sunroof aperture, visors and grab handles.
  const lining=[0,3,4,7,9].map(i=>[0,3,6,9].map(j=>shift(roof[i][j],0,-.029,j===9?-.018:0)));
  inside.grid(pad,lining.slice(0,2));
  inside.grid(pad,lining.slice(2));
  inside.grid(pad,lining.slice(1,3).map(row=>row.slice(1)));
  for(const j of [1,2]) inside.grid(black,[lining[j].slice(0,2),[roof[j+2][0],roof[j+2][3]]]);
  inside.grid(black,[[lining[1][1],lining[2][1]],[roof[3][3],roof[4][3]]]);
  inside.box(leather,-.228,1.743,seatZ,.154,.029,.438);
  for(const x of [-.038,.803]) inside.pipe(trim,[[x-.116,1.73,.705],[x-.101,1.682,.675],
    [x+.101,1.682,.675],[x+.116,1.73,.705]],.014,5,[0,0,1]);
  // Padded buckets with independently raised outer bolsters, inset panels,
  // red piping and height-adjustable restraints. Coordinates are seat-local.
  function cushion(x:number,y:number,w:number,z:number,rise:number):Point[] {
    return [[x,y-.137,z-w*.86],[x,y-.016,z-w],[x,y+rise,z-w*.82],[x,y,z-w*.57],
      [x,y,z+w*.57],[x,y+rise,z+w*.82],[x,y-.016,z+w],[x,y-.137,z+w*.86]];
  }
  const base=[
    cushion(-.42,.785,.204,seatZ,.019),cushion(-.363,.836,.243,seatZ,.033),
    cushion(-.122,seatY,.242,seatZ,.057),cushion(.07,seatY,.22,seatZ,.041),
  ];
  inside.grid(leather,base,true);
  for(const row of [base[0],base[3]]) {
    inside.face(leather,[row[0],row[1],row[2],row[3]]);
    inside.face(leather,[row[0],row[3],row[4],row[7]]);
    inside.face(leather,[row[4],row[5],row[6],row[7]]);
  }
  inside.grid(insert,base.map(row=>row.slice(3,5).map(p=>shift(p,0,.001,0))));
  const seatBack=[
    [.756,.054,.217,.048],[.924,.096,.247,.098],[1.151,.147,.236,.094],
    [1.296,.19,.219,.058],[1.353,.211,.174,.018],
  ].map(([y,x,w,b]):Point[]=>[
    [x+.104,y,seatZ+w*.85],[x+.074,y,seatZ+w],[x-b*.56,y,seatZ+w*.96],
    [x-b,y,seatZ+w*.766],[x,y,seatZ+w*.574],[x,y,seatZ-w*.574],
    [x-b,y,seatZ-w*.766],[x-b*.56,y,seatZ-w*.96],[x+.074,y,seatZ-w],[x+.104,y,seatZ-w*.85],
  ]);
  inside.grid(leather,seatBack,true);
  for(const end of [seatBack[0],seatBack[4]]) {
    inside.face(leather,end.slice(0,5));
    inside.face(leather,[end[0],end[4],end[5],end[9]]);
    inside.face(leather,end.slice(5));
  }
  inside.grid(insert,seatBack.map(row=>row.slice(4,6).map(p=>shift(p,-.002,0,0))));
  for(const i of [4,5]) {
    const edge=seatBack.map(row=>shift(row[i],-.004,0,0));
    inside.grid(stitch,[edge,edge.map(p=>shift(p,0,0,i===4?-.004:.004))]);
  }
  for(const row of seatBack.slice(1,4)) {
    const line=row.slice(4,6).map(p=>shift(p,-.004,0,0));
    inside.grid(leather,[line,line.map(p=>shift(p,.001,.006,0))]);
  }
  function rest(x:number,y:number,z:number,w:number) {
    const ring=(a:number,b:number):Point[]=>[
      [x-.077,a,z-w*b*.74],[x-.077,a,z+w*b*.74],[x-.04,a,z+w*b],
      [x+.055,a,z+w*b*.87],[x+.055,a,z-w*b*.87],[x-.04,a,z-w*b],
    ];
    inside.solid(leather,[ring(y,.87),ring(y+.048,1),ring(y+.182,.94),ring(y+.204,.76)]);
    for(const s of [-1,1]) inside.box(steel,x,y-.025,z+s*.065,.014,.068,.014);
  }
  rest(.209,1.404,seatZ,.139);
  inside.box(pad,-.123,.602,seatZ,.468,.156,.42);
  inside.box(black,.006,.828,.157,.054,.088,.027);
  inside.box(stitch,.006,.874,.157,.036,.008,.021);
  inside.grid(black,[[[.224,.681,.674],[.283,.681,.673]],[[.265,1.488,.724],[.321,1.488,.724]]]);
  // Rear bench flank, upper cargo trim and transom.
  rest(1.193,1.391,.439,.128);
  inside.box(leather,1.627,.971,.677,1.036,.143,.193);
  inside.grid(pad,[tail.top,tail.top.map(([x,,z])=>[x-.092,1.18,z*.943]),
    tail.top.map(([x,,z])=>[x-.116,.876,z*.919])]);
  inside.grid(pad,[cowl,cowl.map(([x,,z])=>[x+.177,1.205,z*.904]),
    cowl.map(([, ,z])=>[-.598,1.176,z*.904]),cowl.map(([, ,z])=>[-.585,1.127,z*.904])]);
  inside.reflect();
  inside.box(liner,-.045,.501,0,1.739,.081,1.536);
  inside.box(pad,1.495,.873,0,1.41,.113,1.382);
  inside.box(pad,.838,.705,0,.098,.394,1.19);
  inside.solid(leather,[
    [[.621,.705,-.625],[.621,.705,.625],[1.067,.705,.625],[1.067,.705,-.625]],
    [[.601,.849,-.644],[.601,.849,.644],[1.08,.849,.644],[1.08,.849,-.644]],
    [[.647,.865,-.607],[.647,.865,.607],[1.08,.865,.607],[1.08,.865,-.607]],
  ]);
  for(const [z,w] of [[-.394,.47],[0,.309],[.394,.47]]) {
    const row=(x:number,y:number,k:number):Point[]=>[[x,y,z-w*k],[x,y,z+w*k],[x+.134,y,z+w*k],[x+.134,y,z-w*k]];
    inside.solid(leather,[row(.927,.832,.49),row(1.089,1.289,.5),row(1.124,1.341,.453)]);
    inside.grid(insert,[[[.932,.859,z-w*.345],[.932,.859,z+w*.345]],
      [[1.074,1.261,z-w*.345],[1.074,1.261,z+w*.345]]]);
  }
  inside.box(leather,1.157,1.414,0,.136,.161,.235);

  // Header consoles and centre mirror. The feed fits just ahead of the
  // silver insert; the rear camera hook takes [-.407,1.64,.228].
  inside.box(pad,-.283,1.752,0,.131,.056,1.4);
  inside.box(pad,-.244,1.724,0,.178,.06,.221);
  inside.box(steel,-.265,1.692,0,.083,.005,.136);
  inside.pipe(black,[[-.331,1.74,0],[-.424,1.713,0],[-.432,1.664,0]],.016,6,[0,0,1]);
  inside.box(black,-.429,1.64,0,.031,.073,.247);
  inside.box(silver,-.412,1.64,0,.004,.057,.228);

  // Slab dash with upright centre stack, four slatted vents and the deep
  // twin gauge binnacle behind the wheel. Screen overlays face +X, tilt 0.
  // Cluster [-.568,1.17,.413,.308,.122,0], nav [-.513,1.105,0,.178,.104,0].
  inside.box(pad,-.753,.923,0,.331,.438,1.552);
  inside.box(pad,-.813,.711,0,.136,.369,1.552);
  inside.box(trim,-.581,1.048,0,.03,.037,1.517);
  inside.box(silver,-.56,1.069,0,.021,.012,1.487);
  inside.box(black,-.574,.893,-.446,.031,.156,.476);
  inside.box(leather,-.562,.893,-.446,.017,.149,.465);
  inside.box(trim,-.547,.947,-.446,.014,.025,.122);
  for(const z of [-.681,-.173,.173,.681]) {
    const w=Math.abs(z)>.5 ? .12:.066;
    inside.box(steel,-.568,1.118,z,.069,.117,w+.014);
    inside.box(liner,-.531,1.118,z,.009,.101,w);
    for(let i=-2;i<=2;i++) {
      const h=1.114+i*.018;
      inside.face(trim,[[-.525,h,z-w*.48],[-.525,h,z+w*.48],[-.525,h+.007,z+w*.48],[-.525,h+.007,z-w*.48]]);
    }
    inside.box(silver,-.522,1.118,z,.01,.012,w*.49);
  }
  const dash=(x:number,y:number,z:number,r:number,n=14)=>loop(n,(c,s)=>[x,y+r*s,z-r*c]);
  const brow=(x:number,w:number,h:number):Point[]=>[
    [x,1.09,seatZ+w],[x,1.215,seatZ+w],[x,h-.01,seatZ+w*.843],[x,h,seatZ+w*.55],
    [x,h,seatZ-w*.55],[x,h-.01,seatZ-w*.843],[x,1.215,seatZ-w],[x,1.09,seatZ-w],
  ];
  inside.grid(pad,[brow(-.862,.174,1.225),brow(-.625,.201,1.27),brow(-.519,.194,1.273)]);
  inside.face(black,brow(-.586,.193,1.267));
  inside.box(black,-.594,1.163,seatZ,.034,.153,.366);
  for(const z of [seatZ-.091,seatZ+.091]) {
    inside.grid(steel,[dash(-.576,1.17,z,.067,18),dash(-.573,1.17,z,.058,18)],true);
    inside.face(liner,dash(-.573,1.17,z,.058,18));
    for(let i=0;i<=8;i++) {
      const a=i*.58-.75;
      const tick=(r:number,k:number):Point=>[-.572,1.17+r*Math.sin(a+k),z+r*Math.cos(a+k)];
      inside.face(silver,[tick(.046,0),tick(.055,0),tick(.055,.063),tick(.046,.063)]);
    }
    inside.face(stitch,[[-.571,1.166,z],[-.571,1.173,z+.002],[-.571,1.147,z+.045]]);
  }
  inside.box(lcd,-.575,1.169,seatZ,.007,.078,.048);
  inside.box(black,-.559,1.084,0,.076,.252,.267);
  inside.box(steel,-.526,1.105,0,.014,.131,.198);
  inside.box(lcd,-.518,1.105,0,.008,.106,.18);
  inside.box(trim,-.551,.955,0,.118,.128,.354);
  inside.box(black,-.489,.955,0,.01,.107,.326);
  inside.box(lcd,-.481,.961,0,.008,.038,.128);
  for(const s of [-1,1]) {
    const dial=s*.116;
    for(const y of [1.071,1.089,1.107,1.125]) inside.face(trim,[[-.516,y,dial+.011],
      [-.516,y,dial-.011],[-.516,y+.012,dial-.011],[-.516,y+.012,dial+.011]]);
    inside.solid(steel,[dash(-.53,1.15,dial,.016,8),dash(-.503,1.15,dial,.013,8)]);
    inside.grid(silver,[dash(-.49,.958,dial,.041),dash(-.466,.958,dial,.036)],true);
    inside.face(black,dash(-.466,.958,dial,.036));
    inside.box(silver,-.464,.982,dial,.004,.013,.004);
    inside.box(steel,-.529,1.082,s*.205,.047,.225,.017);
  }
  inside.box(black,-.569,.753,0,.093,.31,.318);
  inside.box(liner,-.514,.861,0,.026,.089,.269);

  // Two console wells, automatic selector with a gaiter and the short
  // transfer lever. The front well centre matches the takeaway default.
  inside.box(pad,-.051,.719,0,.952,.372,.304);
  inside.box(trim,-.286,.92,0,.462,.04,.281);
  inside.box(leather,.18,.937,0,.467,.107,.287);
  inside.box(insert,.182,.991,0,.437,.009,.268);
  for(const x of [seatX-.342,-.153]) {
    const well=(y:number,r:number)=>level(x,y,-.046,r,12);
    inside.grid(steel,[well(.94,.059),well(.948,.054)],true);
    inside.grid(black,[well(.948,.054),well(.942,.045)],true);
    inside.face(liner,well(.942,.045));
  }
  inside.box(black,-.304,.945,.074,.347,.015,.102);
  for(const [x,h] of [[-.398,1.024],[-.248,1.085]]) {
    const gear=(y:number,r:number)=>level(x,y,.075,r,8);
    inside.grid(leather,[gear(.952,.046),gear(h-.046,.014)],true);
    inside.grid(steel,[gear(h-.046,.014),gear(h-.014,.016)],true);
    inside.solid(black,[gear(h-.021,.026),gear(h+.015,.038),gear(h+.036,.028)]);
    inside.face(stitch,gear(h+.037,.016));
  }

  // Steering axis through the driver's palms. Only the rim, spokes, buttons
  // and horn pad move; the column and both stalks stay with the dash.
  const wheelX=seatX-.363,wheelY=seatY+.35,slope=.23;
  const wheelPoint=(h:number,w:number,d=0):Point=>[wheelX-slope*h+d,wheelY+h,seatZ+w];
  inside.pipe(black,[[-.608,1.085,seatZ],[wheelX,wheelY,seatZ]],.039,8);
  for(const s of [-1,1]) {
    inside.pipe(black,[[-.495,1.133,seatZ],[-.498,1.166,seatZ+s*.158]],.014,6);
  }
  const controls=panels();
  const rim=(r:number,d:number,n=24)=>loop(n,(c,s)=>wheelPoint(s*r,-c*r,d));
  controls.grid(leather,[rim(.153,0),rim(.165,-.02),rim(.187,-.016),
    rim(.192,.006),rim(.174,.021),rim(.153,0)],true);
  controls.solid(pad,[rim(.053,-.031,12),rim(.066,.014,12),rim(.057,.043,12)]);
  controls.grid(trim,[rim(.049,.044,12),rim(.043,.046,12)],true);
  controls.face(black,rim(.043,.046,12));
  for(const s of [-1,1]) {
    const spoke=(h:number,d:number):Point[]=>[wheelPoint(h,.052*s,d),wheelPoint(h+.016,.172*s,d)];
    controls.grid(black,[spoke(.013,-.013),spoke(.017,.023),spoke(-.044,.02),spoke(-.045,-.012)]);
    controls.grid(steel,[spoke(-.046,.022),spoke(-.034,.024)]);
    const lower=(h:number,w:number)=>[wheelPoint(h,w*s),wheelPoint(h,(w+.021)*s,.014)];
    controls.grid(steel,[lower(-.053,.013),lower(-.123,.011),lower(-.175,.025)]);
    for(let i=0;i<3;i++) {
      const key=(h:number)=>[wheelPoint(h,s*(.082+.024*i),.025),wheelPoint(h,s*(.102+.024*i),.025)];
      controls.grid(trim,[key(-.015),key(.007)]);
      const u=s*(.092+.024*i);
      controls.face(silver,[wheelPoint(-.008,u-.005,.026),wheelPoint(.001,u,.026),wheelPoint(-.008,u+.005,.026)]);
    }
  }
  steeringWheel(cabin,[wheelX,wheelY,seatZ],slope,r=>controls.mount(r));
  inside.mount(cabin,shell.batches);
  shell.mount(car);

  // Revolution profiles in hub space. A/T shoulders with slanted grooves,
  // matte split-six spokes in relief, a recessed rotor and six bright lugs.
  const rubber=finish("rubber",0x232429,.92,0), alloy=finish("alloy",0x34383d,.37,.49);
  const wheel=panels();
  const ring=(r:number,z:number,n=24)=>loop(n,(c,s)=>[r*c,r*s,z]);
  const tyre=[ring(.274,-.12),ring(.37,-.1325),ring(radius,-.096),
    ring(radius,.096),ring(.377,.125),ring(.314,.1325),ring(.228,.108)];
  wheel.face(liner,tyre[0].slice().reverse());
  wheel.grid(rubber,tyre,true);
  for(let i=0;i<24;i++) {
    const tread=(r:number,z:number,k:number):Point=>{
      const a=Math.PI*(i+k)/12;
      return [Math.cos(a)*r,Math.sin(a)*r,z];
    };
    wheel.grid(liner,[[tread(.394,.118,.26),tread(.394,.118,.48)],
      [tread(.339,.132,.03),tread(.339,.132,.185)]]);
  }
  wheel.grid(alloy,[tyre[6],ring(.218,.116),ring(.199,.109)],true);
  wheel.grid(black,[ring(.199,.109),ring(.191,.028)],true);
  wheel.face(liner,ring(.191,.028));
  wheel.face(steel,ring(.162,.033,16));
  wheel.grid(black,[ring(.087,.041,12),ring(.081,.107,12)],true);
  wheel.face(alloy,ring(.081,.107,12));
  wheel.face(black,ring(.049,.109,12));
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
    const local=(r:number,v:number,z:number):Point=>[r*c-v*s,r*s+v*c,z];
    for(const side of [-1,1]) {
      const arm=(r:number,v:number,w:number,z:number)=>[
        local(r,side*(v-w),z-.046),local(r,side*(v-w),z),
        local(r,side*(v+w),z),local(r,side*(v+w),z-.046),
      ];
      const rows=[arm(.069,.015,.016,.107),arm(.126,.028,.012,.122),arm(.216,.064,.017,.109)];
      wheel.grid(black,rows.map(row=>row.slice(0,2)));
      wheel.grid(alloy,rows.map(row=>row.slice(1,3)));
      wheel.grid(black,rows.map(row=>row.slice(2)));
    }
    wheel.face(steel,loop(6,(u,v)=>local(.055+.011*u,.032+.011*v,.11)));
  }
  for(const v of [-.017,0,.017]) {
    wheel.face(stitch,[[v-.009,-.012,.111],[v+.001,-.012,.111],[v+.009,.012,.111],[v-.001,.012,.111]]);
  }
  const hub=new T.Group();
  hub.name="wheel";
  wheel.mount(hub);
  for(const x of [front,rear]) for(const s of [-1,1]) {
    const pivot=hub.clone();
    pivot.position.set(x,radius,s*track/2);
    if(s<0) for(const mesh of pivot.children) mesh.rotation.y=Math.PI;
    car.add(pivot);
  }
  return car;
}
