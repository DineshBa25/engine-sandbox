import * as T from "three";
import { panels, circle } from "./panels";
import { sideGlass, steeringWheel } from "./controls";

// 2017 911 Carrera S coupe (991.2), silver over red, seven-speed PDK.
// CarMax stock 70168313: https://www.carmax.com/car/70168313
// US dimensions, tracks, tires, brakes and drivetrain (Carrera S column):
// https://newsroom.porsche.com/dam/jcr%3A8a8a3990-34a8-4ae0-a11e-f4bb53abd5e0/2017_911_Carrera_and_Carrera_S_Technical_Specifications.pdf.PDF
// Profile and details used for proportion estimates:
// https://www.auto123.com/en/new-cars/technical-specs/porsche/911/2017/carrera/base/
// https://www.pcarmarket.com/auction/marketplace-2017-porsche-911-c2s
// https://pcarmarket.com/auction/marketplace-2017-porsche-911-carrera-s-11
// https://www.gulfcoastmotorworks.com/vehicle-details/2017-porsche-911-carrera-s-coupe-1982e8c1330d454b92f9153d42f39fc5

type P = [number,number,number];
type M = T.MeshStandardMaterial | T.MeshBasicMaterial;
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const lerp = (a:P,b:P,t:number):P => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const add = ([x,y,z]:P,dx:number,dy:number,dz:number):P => [x+dx,y+dy,z+dz];

export function carrera():T.Group {
  const car=new T.Group();
  const skin=panels(), cabin=panels();
  const {surface,face,rod,box}=skin;
  const finish=(name:string,color:number,roughness=.48,metalness=.08) =>
    new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide});
  const light=(name:string,color:number)=>new T.MeshBasicMaterial({name,color,side:T.DoubleSide});
  const paint=finish("paint",0xbac1c7,.255,.44);
  const led=light("led",0xe3f6ff), signal=light("signal",0xff9227), brake=light("brake",0xf51d31);
  const ruby=finish("Garnet",0x800c20,.21,.32), lens=finish("Optics",0x57778d,.15,.44);
  const dark=finish("Intake",0x080a0e,.83,0), black=finish("Onyx",0x171b22,.29,.23);
  const graphite=finish("Graphite",0x333940,.4,.26), steel=finish("Steel",0x737d88,.33,.54);
  const alloy=finish("alloy",0xc3cbd2,.24,.55), chrome=finish("Satin",0xe4eaec,.19,.54);
  const leather=finish("leather",0x972937,.62,0), insert=finish("Bolster",0x731c29,.59,0);
  const welt=finish("Piping",0xda7171,.53,0), pad=finish("Dashboard",0x262830,.7,0);
  const glass=finish("glass",0x416074,.12,.17);
  glass.transparent=true;
  glass.opacity=.32;
  glass.depthWrite=false;
  const roofGlass=finish("RoofGlass",0x152431,.13,.32);
  roofGlass.transparent=true;
  roofGlass.opacity=.74;
  roofGlass.depthWrite=false;

  // Metres, -X forward. Retain the staggered 245/305 widths, but use
  // the mean of the two nominal radii for the fleet's single roll datum.
  const front=-1.2585, rear=1.1915, radius=.342625, floor=.123;
  const arch=.46;
  // X, shoulder Y/Z, upper rail Y/Z. The lamps sit on their own fender
  // crowns, well above the luggage lid. The waist dips before the rear hips.
  const stations=[
    [front-arch,.655,.852,.775,.655],[-1.626,.701,.866,.81,.67],
    [-1.506,.741,.877,.842,.688],[-1.382,.767,.884,.863,.699],
    [front,.777,.885,.871,.708],[-1.136,.774,.881,.871,.717],
    [-1.016,.76,.872,.864,.725],[-.90,.746,.861,.853,.732],
    [front+arch,.731,.853,.842,.74],[-.723,.722,.847,.832,.744],
    [-.57,.709,.837,.824,.748],[-.39,.698,.83,.82,.749],
    [-.21,.693,.826,.82,.75],[-.066,.693,.824,.821,.75],
    [.075,.698,.825,.824,.749],[.237,.709,.831,.828,.745],
    [.405,.725,.842,.834,.74],[.533,.744,.855,.841,.734],
    [.578,.751,.86,.845,.731],[.652,.762,.869,.85,.726],
    [rear-arch,.775,.878,.858,.72],[.84,.79,.889,.871,.712],
    [.954,.803,.896,.886,.698],[1.074,.812,.901,.904,.679],
    [rear,.817,.902,.92,.66],[1.31,.816,.9,.93,.645],
    [1.433,.809,.893,.926,.633],[1.55,.799,.883,.906,.63],
    [rear+arch,.786,.87,.885,.626],[1.755,.765,.85,.856,.62],
  ];
  const crest=stations.map(([x,,,h,w]):P=>[x,h,w]);
  const side=stations.map(([x,y,w]):P[]=>{
    const k=Math.max(0,1-Math.abs(x-.05)/1.12);
    return [[x,y,w],[x,y-.092,w+.002],[x,.475,w-.003-.009*k],
      [x,.34,w-.014-.022*k],[x,.253,w-.026-.024*k],[x,.218,w-.016-.016*k],
      [x,.159,w-.019],[x,floor,w-.065]];
  });
  const shoulder=stations.map(([x,y,w,h,z],i):P[]=>[
    crest[i],[x,h-.004,mix(z,w,.39)],[x,mix(h,y,.22),mix(z,w,.71)],
    [x,mix(h,y,.53),mix(z,w,.925)],side[i][0],
  ]);
  surface(paint,shoulder);
  for (const sections of [side.slice(8,21),side.slice(28)]) {
    surface(paint,sections.map(row=>row.slice(0,7)));
    surface(black,sections.map(row=>row.slice(6)));
    surface(dark,sections.map(row=>[row[7],[row[7][0],floor,0]]));
  }
  // The arch, splash shield and undertray meet along the same edges.
  // Extra inboard clearance on the front axle accommodates steering lock.
  for (const [start,x,w,inset] of [[0,front,.893,.451],[20,rear,.904,.562]]) {
    const surround=[...side[start].slice().reverse(),...side.slice(start+1,start+8).map(r=>r[0]),...side[start+8]];
    const bend=(r:number,z:number):P[]=>{
      const foot=(d:number):P[]=>[[x+d*(r+.009),floor,z-.066],[x+d*(r+.003),.206,z-.022]];
      const curve=Array.from({length:19},(_,i):P=>{
        const t=i*Math.PI/18;
        return [x-r*Math.cos(t),radius+r*Math.sin(t),z-.015*Math.cos(t)**2];
      });
      return [...foot(-1),...curve,...foot(1).reverse()];
    };
    const edge=bend(.371,w-.005), flange=bend(.381,w);
    const tub=edge.map(([a,b]):P=>[a,b,inset]);
    surface(paint,[edge,flange,bend(.398,w-.002),surround]);
    surface(dark,[tub,edge]);
    face(dark,tub.slice().reverse());
    const cross=(i:number):P[]=>[surround[i],[surround[i][0],floor,inset],[surround[i][0],floor,0]];
    surface(dark,[cross(0).slice(1),cross(22).slice(1)]);
    for (const i of [0,22]) surface(dark,[cross(i).slice(0,2),[edge[i],tub[i]]]);
  }

  // Bumper ordinates continue the complete flank profile around each end.
  // All the small inlets and lenses use this same wrapping surface.
  const spans=[0,.24,.43,.51,.585,.65,.71,.765,.82,.87,.915,.95,.977,.994,1];
  function bumper(back:boolean,profile:number[][],sweep:number[]) {
    const end=side[back ? 29 : 0].slice().reverse(), sign=back ? 1 : -1;
    function at(u:number,y:number,d=0):P {
      let i=1,j=1,k=1;
      while (i<spans.length-1 && spans[i]<u) i++;
      while (j<profile.length-1 && profile[j][0]<y) j++;
      while (k<end.length-1 && end[k][1]<y) k++;
      const a=mix(sweep[i-1],sweep[i],(u-spans[i-1])/(spans[i]-spans[i-1]));
      const x=mix(profile[j-1][1],profile[j][1],(y-profile[j-1][0])/(profile[j][0]-profile[j-1][0]));
      const z=mix(end[k-1][2],end[k][2],(y-end[k-1][1])/(end[k][1]-end[k-1][1]));
      return [mix(x,end[0][0],a)+sign*d*(1-a*.55),y,z*u+d*a];
    }
    const rows=profile.map(([y])=>spans.map((u,i)=>{
      const rise=back ? 0 : y===.535 ? .12 : y===.503 ? .06 : 0;
      return at(u,y+rise*sweep[i]**2);
    }));
    const slice=back ? 3 : 1;
    const wrap=(m:M,lines:P[][])=>surface(m,back ? lines.reverse() : lines);
    wrap(black,rows.slice(0,slice+1));
    wrap(paint,rows.slice(slice));
    face(dark,[[end[0][0],floor,0],...rows[0]]);
    function band(m:M,points:P[],d:number,rim?:M) {
      const rail=(j:number,h:number)=>points.map(p=>at(p[0],p[j],h));
      const a=rail(1,d), b=rail(2,d);
      wrap(m,[a,b]);
      if (!rim) return;
      const c=rail(1,-.004),e=rail(2,-.004),n=a.length-1;
      wrap(rim,[c,a]);
      wrap(rim,[b,e]);
      if (points[0][0]) wrap(rim,[[c[0],a[0]],[e[0],b[0]]]);
      wrap(rim,[[a[n],c[n]],[b[n],e[n]]]);
    }
    return {at,band,top:rows[rows.length-1]};
  }
  const nose=bumper(false,[[floor,-2.206],[.159,-2.233],[.218,-2.211],[.253,-2.206],
    [.34,-2.222],[.428,-2.2495],[.475,-2.242],[.503,-2.23],[.535,-2.206]],
    [0,.023,.07,.102,.137,.171,.212,.254,.309,.374,.46,.565,.70,.84,1]);
  const tail=bumper(true,[[floor,2.009],[.159,2.095],[.218,2.146],[.253,2.165],
    [.34,2.202],[.475,2.235],[.546,2.229],[.616,2.215],[.673,2.207],[.735,2.217],[.765,2.212]],
    [0,.015,.042,.063,.088,.122,.161,.206,.269,.346,.442,.576,.724,.869,1]);

  // Press the hood between raised wings. Each headlamp replaces a rectangular
  // patch in this net: no flat plate behind the reflector to clip its lens.
  const hoodU=[0,.31,.54,.643,.714,.779,.835,.885,.93,.969,1];
  const hood=[
    [.658,.148,1],[.694,.137,1],[.733,.127,1],[.766,.119,.96],[.794,.112,.92],
    [.815,.115,.8],[.833,.14,.65],[.845,.171,.4],[.854,.201,0],
  ].map(([h,bow,k],i)=>{
    const [x,y,z]=crest[i];
    return hoodU.map((u,j):P=>[x-bow*(1-u*u),
      mix(h,y,u**5)+k*[0,-.003,-.011,-.02,-.02,-.01,.008,.02,.021,.014,0][j],z*u]);
  });
  surface(paint,hood);
  const brow=[...hood[0],...shoulder[0].slice(1)];
  const bridge=[0,.25,.5,.75,1].map(t=>brow.map((p,j):P=>{
    if (j===14) return shoulder[0][4];
    const q=lerp(nose.top[j],p,t);
    return add(q,-.006*Math.sin(t*Math.PI),.01*Math.sin(t*Math.PI),0);
  }));
  surface(paint,bridge.map(row=>row.slice(0,5)));
  surface(paint,bridge.map(row=>row.slice(12)));
  const socket=[...bridge[0].slice(4,12),...bridge.slice(0,4).map(row=>row[12]),
    ...brow.slice(5,13).reverse(),...bridge.slice(1,5).reverse().map(row=>row[4])];
  const lamp=(u:number,v:number,d:number):P=>[
    -1.932+.052*u+.117*v-d,.657-.006*u+.105*v+.96*d,.636+.142*u-.015*v+.39*d,
  ];
  const oval=(r:number,d:number)=>socket.map((_,i)=>{
    const a=(i-4)*Math.PI/12-Math.PI/2;
    return lamp(r*Math.cos(a),r*Math.sin(a),d);
  });
  surface(paint,[socket,oval(1.04,-.003),oval(1,0)],true);
  surface(black,[oval(1,0),oval(.947,.004)],true);
  surface(chrome,[oval(.947,.004),oval(.893,.009)],true);
  surface(graphite,[oval(.893,.009),oval(.8,.008)],true);
  face(black,oval(.8,.008));
  const projector=(r:number,d:number)=>circle(16,(c,s)=>lamp(c*r,s*r,d));
  surface(steel,[projector(.53,.009),projector(.474,.021)],true);
  surface(chrome,[projector(.474,.021),projector(.409,.022)],true);
  surface(lens,[projector(.409,.022),projector(.297,.033)],true);
  face(led,projector(.297,.033));
  for (const u of [-.5,.5]) for (const v of [-.44,.44]) {
    const diode=(r:number,d:number)=>circle(8,(c,s)=>lamp(u+r*c,v+r*s,d));
    surface(alloy,[diode(.156,.01),diode(.111,.021)],true);
    face(led,diode(.111,.021));
  }
  function seam(points:P[],dx:number,dz:number) {
    surface(black,[-1,1].map(s=>points.map(p=>add(p,s*dx,.002,s*dz))));
  }
  seam([...bridge.slice(1,4),...hood].map(r=>r[3]),0,.0028);
  surface(black,[-1,1].map(s=>bridge[1].slice(0,4).map(p=>add(p,.004*s,.002+.0015*s,0))));
  // Three intake openings, paired outer light bars, splitter and side repeaters.
  const mouth:P[]=[[0,.183,.356],[.24,.182,.356],[.389,.182,.358],[.43,.19,.36],
    [.451,.214,.36],[.483,.338,.36],[.492,.354,.36]];
  nose.band(dark,mouth,.006,black);
  for (let i=0;i<4;i++) {
    const y=.202+i*.04;
    nose.band(graphite,[0,.24,.404+i*.018].map(u=>[u,y,y+.011]),[.021,.03,.025,.018][i]);
  }
  const cheek:P[]=[[.52,.338,.356],[.558,.21,.373],[.585,.191,.378],[.65,.19,.381],
    [.71,.19,.384],[.765,.194,.387],[.82,.201,.39],[.87,.217,.387],[.887,.239,.373],[.897,.292,.348]];
  nose.band(dark,cheek,.008,black);
  for (const y of [.236,.293,.346]) {
    nose.band(graphite,[y<.25 ? .56 : .547,.65,.71,.765,.82,.87].map(u=>[u,y+.017*u*u,y+.014+.017*u*u]),
      y<.25 ? .034 : y<.3 ? .03 : .017);
  }
  nose.band(black,[[.481,.377,.395],[.51,.365,.422],[.585,.368,.429],[.71,.377,.436],
    [.82,.385,.442],[.87,.396,.437],[.887,.413,.429]],.005,black);
  for (const y of [.384,.404]) {
    nose.band(led,[.519,.585,.65,.71,.765,.82,.866].map(u=>[u,y+.048*(u-.51),y+.01+.048*(u-.51)]),.012);
  }
  nose.band(signal,[[.88,.411,.426],[.915,.413,.445],[.95,.421,.447],[.977,.432,.445]],.007);
  nose.band(graphite,[[0,.143,.154],[.24,.143,.154],[.43,.14,.151],[.585,.134,.147],
    [.71,.133,.147],[.82,.134,.148],[.915,.145,.153],[.977,.154,.157]],.008);

  // The rear screen flows into the slatted engine cover, then turns up
  // into the lip of the stowed spoiler above the two separate tail lamps.
  const across=[0,.245,.47,.66,.795,.854,.902,.94,.972,1];
  const deck=[[.948,.143],[.907,.17],[.869,.222],[.841,.285]].map(([h,bow],i)=>{
    const [x,y,z]=crest[26+i];
    return across.map((u):P=>[x+bow*(1-u**3),mix(h,y,u*u)-.012*Math.sin(u*Math.PI)**2,z*u]);
  });
  surface(paint,deck);
  const trailing=[...deck[3],...shoulder[29].slice(1)];
  const capLine=[...trailing.slice(0,2),lerp(trailing[1],trailing[2],.5),...trailing.slice(2)];
  const lip=tail.top.map((p,i):P=>{
    const q=capLine[i];
    return i===14 ? q : [mix(q[0],p[0],.73),mix(.839,.765,spans[i]**6),mix(q[2],p[2],.73)];
  });
  surface(paint,[capLine,lip,tail.top]);
  surface(black,[-1,1].map(s=>lip.slice(0,9).map(p=>add(p,.002+.003*s,.003-.002*s,0))));
  seam(deck.map(row=>row[6]),0,.003);
  function engine(x:number,z:number,h:number):P {
    const k=Math.abs(z)/.63;
    return [x-.18*k**3,.941-.26*(x-1.6)-.013*Math.sin(k*Math.PI)**2+.008*k*k+h,z];
  }
  const vents=[0,.14,.28,.39,.464,.506,.521];
  const ventEdge=(t:number)=>vents.map(z=>engine(mix(1.628+.039*(z/.521)**9,1.875-.023*(z/.521)**9,t),z,.012));
  const grille=[ventEdge(0),ventEdge(1)];
  surface(black,[grille[0].map(p=>add(p,0,-.024,0)),...grille,grille[1].map(p=>add(p,0,-.024,0))]);
  surface(black,grille.map(row=>[row[6],add(row[6],0,-.024,0)]));
  for (let i=0;i<12;i++) {
    const z=.022+.042*i;
    const fin=(w:number,h:number):P[]=>[1.635+.038*(z/.52)**9,1.865-.023*(z/.52)**9].map(x=>engine(x,z+w,h));
    surface(graphite,[fin(-.007,.012),fin(0,.028),fin(.007,.028),fin(.01,.012)]);
  }
  const marker=(x:number,h:number)=>[0,.12,.22].map(z=>engine(x,z,h));
  surface(black,[marker(1.613,.031),marker(1.65,.031)]);
  surface(brake,[marker(1.624,.033),marker(1.644,.033)]);
  const lights:P[]=[[.397,.734,.752],[.428,.696,.755],[.474,.659,.755],[.51,.647,.756],
    [.585,.647,.758],[.65,.648,.759],[.71,.651,.759],[.765,.657,.759],[.82,.666,.758],
    [.87,.679,.757],[.915,.695,.755],[.95,.712,.752],[.977,.73,.748],[.994,.74,.745]];
  tail.band(ruby,lights,.009,black);
  tail.band(brake,lights.slice(0,-1).map(([u,a,b])=>[u,Math.max(a+.002,b-.023),b-.005]),.016);
  tail.band(brake,lights.slice(2,12).map(([u,a])=>[u,a+.005,a+.017]),.02);
  tail.band(signal,lights.slice(4,11).map(([u,a,b])=>[u,a+.024,Math.min(a+.044,b-.028)]),.017);
  tail.band(chrome,[[.461,.711,.725],[.51,.682,.725],[.568,.681,.724]],.014);
  tail.band(black,[[0,.364,.475],[.17,.364,.475],[.24,.38,.475],[.294,.469,.475]],.011,graphite);
  tail.band(black,[[0,.475,.554],[.17,.475,.554],[.24,.475,.554],[.294,.475,.55],[.32,.529,.55]],.011);
  tail.band(ruby,[[.578,.379,.396],[.65,.379,.4],[.765,.385,.406],[.82,.39,.407],[.87,.396,.404]],.007);
  tail.band(dark,[[.894,.247,.258],[.915,.233,.29],[.95,.22,.326],[.977,.213,.354],
    [.994,.214,.37],[1,.235,.371]],.006,black);
  for (const y of [.251,.29,.329]) {
    tail.band(graphite,[[y<.26 ? .915 : .962,y-.017,y-.008],[.977,y,y+.012],[.997,y+.014,y+.026]],.014);
  }
  // The optional sport exhaust has one large round outlet either side of centre.
  tail.band(black,[[0,.173,.301],[.24,.168,.3],[.43,.166,.299],[.51,.168,.263],[.585,.181,.222]],.018);
  const exhaust=(x:number,r:number)=>circle(16,(c,s)=>[x+.01*s,.222+r*s,.318-r*c]);
  surface(steel,[exhaust(2.09,.064),exhaust(2.225,.064)],true);
  surface(chrome,[exhaust(2.225,.064),exhaust(2.226,.055)],true);
  surface(dark,[exhaust(2.226,.055),exhaust(2.152,.054)],true);
  face(dark,exhaust(2.152,.054));

  // One continuous roof spline in section: bowed windshield, short crown,
  // and the long falling backlight. Each end reuses the actual lid boundary.
  const roofU=[0,.248,.47,.652,.774,.838,.882,.922,.947,.969,1];
  const roof:P[][]=[hood[8],...[
    // Outer drip rail X/Y/Z, centre height and fore/aft bow at the centre.
    [-.744,.882,.73,.896,-.195],[-.581,.997,.687,1.013,-.171],
    [-.398,1.111,.643,1.14,-.141],[-.258,1.187,.613,1.223,-.105],
    [-.199,1.211,.604,1.248,-.087],[-.054,1.245,.591,1.28,-.052],
    [.105,1.257,.584,1.293,-.017],[.28,1.259,.58,1.296,0],
    [.456,1.246,.58,1.285,.018],[.494,1.241,.58,1.28,.021],
    [.615,1.22,.583,1.259,.036],[.709,1.198,.585,1.236,.053],
    [.838,1.161,.589,1.196,.076],[.998,1.107,.596,1.14,.098],
    [1.16,1.044,.607,1.077,.12],[1.285,.99,.619,1.021,.133],
    [1.384,.947,.628,.971,.14],
  ].map(([x,h,w,y,bow])=>roofU.map((u):P=>[x+bow*(1-u*u),mix(y,h,.5*u*u+.5*u**6),w*u])),
    [...deck[0].slice(0,5),lerp(deck[0][4],deck[0][5],.5),...deck[0].slice(5)]];
  const rail=roof.map(row=>row[10]), belt=crest.slice(8,27);
  for (let i=0;i<18;i++) {
    const rows=roof.slice(i,i+2);
    const edge=i<=4 || i>=12 ? 8 : 5;
    const centre=i===0 || i===4 || i===12 || i===17 ? black :
      i<4 || i>12 ? glass : i===5 || i===11 ? paint : roofGlass;
    surface(centre,rows.map(r=>r.slice(0,edge+1)));
    surface(centre===paint ? paint : black,rows.map(r=>r.slice(edge,edge+2)));
    surface(paint,rows.map(r=>r.slice(edge+1)));
  }
  // Keep the A and C pillars substantial from the seat as well as outside.
  for (const start of [0,12]) {
    const rows=roof.slice(start,start===0 ? 6 : 19);
    surface(pad,rows.map(row=>[row[8],add(row[9],start===0 ? .025 : -.022,-.024,-.017),row[10]]));
  }
  const daylight:P[]=[belt[1],[-.52,.961,.704],[-.343,1.068,.666],
    [-.198,1.145,.635],[-.133,1.174,.621],[-.016,1.202,.603],[.132,1.214,.593],
    [.291,1.211,.592],[.468,1.191,.595],[.506,1.185,.596],[.612,1.163,.604],
    [.699,1.142,.61],[.808,1.111,.621],[.945,1.061,.636],[1.079,.999,.65],
    [1.144,.954,.659],belt[16]];
  // Close the sail on a rounded point rather than cutting a triangular
  // quarter window into an upright post.
  const bottom=[...belt.slice(1,16),lerp(belt[15],belt[16],.55),belt[16]];
  const top=[rail[1],...rail.slice(2,16),lerp(rail[15],rail[16],.5),rail[16]];
  surface(paint,top.map((p,i)=>[p,daylight[i]]));
  face(paint,[rail[0],belt[1],rail[1]]);
  surface(paint,rail.slice(16).map((p,i)=>[p,belt[16+i]]));
  const panes=bottom.map((p,i):P[]=>{
    const q=daylight[i], h=q[1]-p[1];
    const along=(t:number,inset:number)=>add(lerp(q,p,t),0,0,h*inset);
    return [q,along(.021,.002),along(.055,-.009),along(.5,.027),along(.952,-.009),p];
  });
  for (let i=1;i<panes.length-2;i++) {
    const span=panes.slice(i,i+2);
    surface(steel,span.map(r=>r.slice(0,2)));
    surface(black,span.map(r=>r.slice(1,3)));
    surface(i===8 ? black : glass,span.map(r=>r.slice(2,5)));
    surface(black,span.map(r=>r.slice(4)));
  }
  for (const i of [1,15]) {
    const point=i===1 ? bottom[0] : bottom[16];
    for (let j=0;j<5;j++) face(j===2 || j===3 ? glass : black,[point,panes[i][j],panes[i][j+1]]);
  }
  const post=(i:number)=>panes[i].map(p=>add(p,0,0,-.044));
  surface(pad,[post(8),post(9)]);
  for (const i of [8,9]) surface(black,[panes[i],post(i)]);
  const wiper=(t:number)=>roof[0].slice(0,9).map((p,i)=>add(lerp(p,roof[1][i],t),-.003,.005,0));
  surface(graphite,[wiper(.34),wiper(.61)]);
  rod(black,wiper(.41)[6],add(roof[0][3],0,.007,0),.008,.013,5);
  // Long frameless doors, flush slots and the ends of the rocker crease.
  for (const i of [9,18]) {
    const line=[...shoulder[i].slice(0,4),...side[i].slice(0,6)];
    const path=line.map((p,j)=>add(p,(i===9 ? 1 : -1)*[0,0,0,0,0,-.006,-.009,-.005,.014,.062][j],
      j<4 ? .002 : 0,j<4 ? .002 : .003));
    surface(black,[path,path.map(p=>add(p,.006,0,0))]);
  }
  const shut=side.slice(9,19).map((row,i)=>add(row[5],i===0 ? .062 : i===9 ? -.062 : 0,0,.003));
  surface(black,[shut,shut.map(p=>add(p,0,.006,0))]);
  const pull=(h:number,w:number):P[]=>[[.306,.733+h*.24,.833+w*.4],[.345,.738+h,.841+w],
    [.467,.749+h,.85+w],[.501,.753+h*.29,.853+w*.35]];
  surface(black,[pull(-.027,0),pull(.022,0)]);
  surface(paint,[pull(.013,-.006),pull(.017,.014),pull(-.009,.018),pull(-.015,-.004)]);
  box(black,.455,.752,.868,.009,.006,.004);
  // Split mirror stalk, teardrop cap and recessed live reflector.
  rod(black,[-.502,.805,.774],[-.443,.891,.835],.027,.019,7);
  rod(black,[-.401,.805,.775],[-.434,.891,.838],.02,.014);
  const mirror=(x:number,r:number):P[]=>[
    [-1,-.04],[-.935,-.63],[-.68,-.946],[.41,-1],[.83,-.82],[1,-.28],
    [.938,.36],[.67,.811],[.17,1],[-.634,.942],[-.931,.649],
  ].map(([u,v])=>[x-.027*u*r,.923+.064*v*r,.885+.104*u*r]);
  const dome=mirror(-.539,.41), edge=mirror(-.423,1);
  face(paint,dome.slice().reverse());
  surface(paint,[dome,mirror(-.506,.807),mirror(-.465,.978),edge],true);
  surface(black,[edge,mirror(-.398,.968),mirror(-.402,.847)],true);
  face(sideGlass(),mirror(-.402,.847));
  skin.single();
  box(black,2.231,.466,0,.024,.172,.339);
  box(alloy,2.246,.466,0,.007,.149,.302);
  box(black,2.219,.571,0,.032,.025,.096);
  box(lens,2.237,.569,0,.006,.012,.023);
  // Right front fuel door follows the crown of the wing.
  const fuel=(r:number)=>circle(20,(c,s)=>{
    const a=(1+r*c-1.016)/.116;
    const b=.15+r*s*17;
    const point=(i:number)=>b<0 ? lerp(shoulder[i][3],side[i][0],-b) :
      b>1 ? lerp(shoulder[i][2],shoulder[i][1],b-1) : lerp(shoulder[i][3],shoulder[i][2],b);
    const p=a<0 ? lerp(point(6),point(7),-a) : lerp(point(6),point(5),a);
    return [p[0],p[1]+.002,-p[2]-.003];
  });
  surface(black,[fuel(.075),fuel(.07)],true);
  skin.build(car);

  // Turn a single 20-inch wheel per axle, then share its buffers between
  // the two hubs. Only the meshes are flipped, never the steering pivots.
  const rubber=finish("rubber",0x222429,.91,0), scarlet=finish("Caliper",0xd92520,.34,.24);
  for (const [x,track,width,disc] of [[front,1.543,.245,.175],[rear,1.518,.305,.165]]) {
    const wheel=panels();
    wheel.single();
    const out=width/2, rim=out-.01;
    const ring=(r:number,z:number,n=24)=>circle(n,(c,s)=>[r*c,r*s,z]);
    const tire=[ring(.259,-rim),ring(.323,-out),ring(radius,-out+.018),
      ring(radius,out-.022),ring(.326,out-.003),ring(.309,out),ring(.264,rim)];
    wheel.surface(rubber,tire,true);
    wheel.face(dark,tire[0].slice().reverse());
    wheel.surface(alloy,[tire[6],ring(.253,rim+.005),ring(.243,rim+.003)],true);
    wheel.surface(graphite,[ring(.243,rim+.003),ring(.24,rim-.086)],true);
    wheel.face(dark,ring(.24,rim-.086));
    wheel.face(steel,ring(disc,rim-.064,20));
    wheel.face(graphite,ring(.095,rim-.063,16));
    wheel.surface(graphite,[ring(.077,rim-.064,15),ring(.075,rim-.017,15)],true);
    wheel.face(alloy,ring(.075,rim-.017,15));
    wheel.face(graphite,ring(.034,rim-.015,12));
    wheel.face(steel,ring(.026,rim-.013,12));
    const clamp=(z:number):P[]=>[[.122,-.071],[.166,-.078],[.192,-.036],[.192,.049],
      [.162,.092],[.122,.073]].map(([a,b])=>[x<0 ? a : -a,b,z]);
    wheel.solid(scarlet,[clamp(rim-.069),clamp(rim-.042)]);
    // Five split pairs. Give the cut faces and the deep webs different
    // finishes so that the fork stays legible even in the traffic batch.
    for (let j=0;j<5;j++) {
      const t=j*2*Math.PI/5, c=Math.cos(t),s=Math.sin(t);
      const point=(a:number,b:number,d:number):P=>[a*c-b*s,a*s+b*c,rim+d];
      for (const sign of [-1,1]) {
        function blade(a:number,b:number,w:number,d:number):P[] {
          return [[-w,d-.027],[-w,d],[w,d],[w,d-.027]].map(([v,h])=>point(a,sign*b+v,h));
        }
        const spoke=[blade(.057,.013,.013,-.016),blade(.12,.021,.014,.004),blade(.241,.056,.012,.004)];
        wheel.surface(alloy,spoke.map(col=>col.slice(1,3)));
        wheel.surface(graphite,spoke.map(col=>col.slice(0,2)));
        wheel.surface(graphite,spoke.map(col=>col.slice(2)));
      }
      const bolt=(r:number,d:number)=>circle(6,(u,v)=>point(.042+u*r,.032+v*r,d));
      wheel.face(dark,bolt(.013,-.016));
      wheel.face(alloy,bolt(.008,-.015));
      for (let k=0;k<3;k++) {
        const a=2*Math.PI*k/15;
        const r=disc-.019-.014*(k%2);
        wheel.face(dark,circle(4,(u,v)=>point(r*Math.cos(a)+u*.004,r*Math.sin(a)+v*.004,-.063)));
      }
    }
    const pivot=new T.Group();
    pivot.name="wheel";
    wheel.build(pivot);
    pivot.position.set(x,radius,track/2);
    const opposite=pivot.clone();
    opposite.position.z*=-1;
    for (const part of opposite.children) part.rotation.y=Math.PI;
    car.add(pivot,opposite);
  }

  // Low 2+2 tub. The red side panels narrow ahead of the rear splash
  // shields; the dark parcel shelf closes the space over the engine.
  const seat=.375;
  const lining=belt.map(([x,y,z]):P[]=>{
    const k=Math.max(0,Math.min(1,(x-.5)/.26));
    const c=x<.73 ? x : .73+.087*(x-.73);
    return [[x,y,z],[x,y-.028,z-.034-k*.034],[Math.min(1.09,x),.614,z-.053-k*.128],
      [c,.427,z-.046-k*.128],[c,.193,.677-.135*k]];
  });
  cabin.surface(pad,lining.map(r=>r.slice(0,2)));
  cabin.surface(leather,lining.map(r=>r.slice(1,4)));
  cabin.surface(black,lining.map(r=>r.slice(3)));
  cabin.surface(pad,[[[.94,.738,0],[.94,.738,.59]],[[1.086,.834,0],[1.086,.834,.638]]]);
  cabin.surface(pad,[across.map(u=>[1.086,.834,.638*u]),deck[0]]);
  cabin.rod(insert,[-.366,.552,.705],[-.261,.49,.637],.038,.035);
  cabin.rod(insert,[-.261,.49,.637],[.32,.499,.675],.035,.04);
  cabin.surface(alloy,[[[-.371,.659,.694],[-.325,.626,.655],[-.193,.626,.672]],
    [[-.371,.677,.695],[-.325,.652,.66],[-.189,.641,.68]]]);
  const speaker=(r:number,z:number)=>circle(12,(c,s)=>[-.449+r*c,.362+r*s,z]);
  cabin.surface(steel,[speaker(.092,.685),speaker(.084,.681)],true);
  cabin.face(black,speaker(.084,.681));
  cabin.box(black,.148,.424,.139,.055,.088,.024);
  cabin.box(scarlet,.148,.47,.139,.034,.006,.019);
  // Saddle, bolsters and integrated head restraint. Concave end caps are
  // triangulated in their own section plane rather than fanned across a dip.
  function bucket(rows:P[][],axis:0|1) {
    cabin.surface(leather,rows,true);
    for (const end of [rows[0],rows[rows.length-1]]) {
      const shape=end.map(p=>new T.Vector2(p[2],p[axis]));
      for (const indices of T.ShapeUtils.triangulateShape(shape,[])) cabin.face(leather,indices.map(i=>end[i]));
    }
    cabin.surface(insert,rows.slice(1,-1).map(row=>row.slice(3,7).map(p=>
      axis===1 ? add(p,0,.002,0) : add(p,-.002,0,0))));
  }
  const cushion=[
    [-.195,.383,.19],[-.166,.427,.223],[-.054,.409,.228],[.047,.374,.228],
    [.112,.368,.224],[.231,.37,.208],
  ].map(([x,h,w]):P[]=>[[x,.21,seat-w*.75],[x,h-.018,seat-w],[x,h+.044,seat-w*.83],
    [x,h+.014,seat-w*.59],[x,h,seat-w*.45],[x,h,seat+w*.45],[x,h+.014,seat+w*.59],
    [x,h+.044,seat+w*.83],[x,h-.018,seat+w],[x,.21,seat+w*.75]]);
  bucket(cushion,1);
  const bolster=[
    [.33,.187,.215,.055],[.436,.205,.226,.097],[.601,.253,.236,.115],
    [.734,.288,.233,.088],[.833,.314,.204,.06],[.908,.331,.14,.016],
    [1.065,.37,.126,.009],[1.127,.412,.086,.002],
  ].map(([y,x,w,d]):P[]=>[[x+.111,y,seat-w*.74],[x+.06,y,seat-w],
    [x-d,y,seat-w*.819],[x-.023,y,seat-w*.61],[x,y,seat-w*.43],[x,y,seat+w*.43],
    [x-.023,y,seat+w*.61],[x-d,y,seat+w*.819],[x+.06,y,seat+w],[x+.111,y,seat+w*.74]]);
  bucket(bolster,0);
  for (const j of [3,6]) {
    const seam=bolster.slice(1,6).map(row=>add(row[j],-.004,0,0));
    cabin.surface(welt,[seam,seam.map(p=>add(p,0,0,.004))]);
  }
  for (const j of [2,3,4,5]) {
    const seam=bolster[j].slice(3,7).map(p=>add(p,-.005,0,0));
    cabin.surface(leather,[seam,seam.map(p=>add(p,0,.005,0))]);
  }
  cabin.surface(black,[[[.219,.382,.603],[.262,.388,.646]],[[.387,.836,.584],[.439,.845,.612]],
    [[.48,.975,.601],[.515,.976,.611]]]);
  const bench=(x:number,y:number,w:number):P[]=>[
    [x,y,.31-w],[x-.034,y+.026,.31-w*.82],[x,y,.31-w*.6],
    [x,y,.31+w*.6],[x-.034,y+.026,.31+w*.82],[x,y,.31+w],
  ];
  cabin.surface(insert,[bench(.454,.26,.189),bench(.491,.373,.212),
    bench(.74,.345,.213),bench(.858,.674,.213),bench(.926,.786,.19),bench(1.015,.778,.184)]);
  cabin.surface(leather,[[[.505,.207,.112],[.505,.414,.112],[.729,.419,.112],
    [.845,.696,.112],[.93,.8,.112]],[[.505,.207,0],[.505,.414,0],[.729,.419,0],
    [.845,.696,0],[.93,.8,0]]]);
  // Layered dash and two pairs of vents. The first cross-section shares
  // vertices with the base of the windshield, including its plan-view bow.
  const dash=(x:number,y:number,w:number)=>hoodU.map((u):P=>[x+.017*u*u,y-.019*u**4,w*u]);
  const topPad=dash(-.49,.816,.715);
  cabin.surface(pad,[hood[8],dash(-.626,.837,.717),topPad,dash(-.464,.773,.713)]);
  cabin.surface(alloy,[dash(-.464,.773,.713),dash(-.46,.746,.713)]);
  cabin.surface(leather,[dash(-.46,.746,.713),dash(-.471,.56,.694),dash(-.542,.495,.683)]);
  cabin.surface(black,[dash(-.542,.495,.683),dash(-.625,.19,.673)]);
  for (const [z,y,w] of [[.068,.771,.054],[.64,.727,.047]]) {
    const vent=(h:number,r:number,d:number):P[]=>[
      [-1,.64],[-.82,1],[.82,1],[1,.63],[1,-.78],[.79,-1],[-.79,-1],[-1,-.78],
    ].map(([a,b])=>[-.426-.17*b*h+d,y+b*h,z+a*r]);
    cabin.surface(black,[vent(.053,w+.01,-.055),vent(.053,w+.01,0)],true);
    cabin.surface(steel,[vent(.053,w+.01,0),vent(.045,w,.002)],true);
    cabin.face(dark,vent(.045,w,.002));
    for (const a of [-.024,0,.024]) {
      cabin.surface(graphite,[a,a+.006].map(b=>[-w,w].map(r=>[-.419-.17*b,y+b,z+r])));
    }
  }
  cabin.single();
  cabin.box(black,.021,.189,0,1.567,.036,1.119);
  cabin.box(pad,.951,.496,0,.143,.525,1.105);
  cabin.box(insert,.338,.261,0,.881,.12,.224);
  // Mirror feed plane: [-.264,1.153,0], width .218. Reflectors in the
  // two door mirrors use SideMirror for the camera's automatic UV crop.
  cabin.rod(black,[-.314,1.216,0],[-.291,1.159,0],.013);
  cabin.box(black,-.288,1.153,0,.039,.068,.234);
  cabin.box(alloy,-.267,1.153,0,.004,.055,.218);

  // Five overlapping dials under a single curved binnacle, central tach
  // proud of the auxiliary instruments. DriverCamera display arguments:
  // cluster [-.376,.780,.375,.098,.098,.217,true], nav [-.410,.652,0,.196,.106,.178].
  const dial=(x:number,y:number,z:number,r:number,n=14)=>circle(n,(a,b)=>
    [x-.22*b*r,y+b*r,z-a*r]);
  const clock=(x:number,y:number,r:number)=>Array.from({length:11},(_,i):P=>{
    const a=i*Math.PI/10;
    return [x-.014*Math.sin(a),y+r*Math.sin(a),r*Math.cos(a)];
  });
  cabin.surface(pad,[clock(-.763,.823,.024),clock(-.648,.843,.064),clock(-.54,.819,.078)]);
  cabin.face(black,clock(-.54,.819,.078));
  cabin.surface(steel,[dial(-.553,.844,0,.043),dial(-.529,.844,0,.038)],true);
  cabin.face(dark,dial(-.529,.844,0,.038));
  cabin.face(chrome,[[-.527,.846,.002],[-.533,.866,.015],[-.526,.843,-.002]]);
  cabin.face(scarlet,[[-.527,.846,0],[-.531,.854,-.03],[-.526,.842,0]]);
  const visor=(x:number,h:number)=>Array.from({length:13},(_,i):P=>{
    const t=i*Math.PI/12;
    return [x-.018*Math.sin(t),.724+h*Math.sin(t),seat+.206*Math.cos(t)];
  });
  cabin.surface(pad,[visor(-.683,.117),visor(-.556,.159),visor(-.405,.158)]);
  cabin.face(black,visor(-.405,.158));
  cabin.box(black,-.435,.716,seat,.064,.068,.402);
  const ice=light("Instruments",0xa9e0f4);
  for (let i=-2;i<=2;i++) {
    const a=Math.abs(i), r=[.06,.048,.036][a], z=seat+i*.078;
    const x=-.382-.008*a, y=.78-.012*a;
    const n=i ? 14 : 22;
    cabin.surface(alloy,[dial(x-.004,y,z,r,n),dial(x,y,z,r-.005,n)],true);
    cabin.face(dark,dial(x,y,z,r-.005,n));
    for (let tick=-5;tick<=5;tick++) {
      const t=tick*.456;
      const mark=(k:number,d:number):P=>[x+.001-.22*r*k*Math.cos(t+d),y+r*k*Math.cos(t+d),z+r*k*Math.sin(t+d)];
      cabin.face(tick< -3 ? scarlet : chrome,[mark(.82,.038),mark(.82,-.038),mark(.63,0)]);
    }
    cabin.face(scarlet,[[x+.003,y+.003,z],[x+.004,y-.004,z],[x+.009,y-r*.44,z+r*.57]]);
    cabin.face(ice,[[x+.008,y-r*.55,z-.011],[x+.008,y-r*.55,z+.011],
      [x+.007,y-r*.45,z+.011],[x+.007,y-r*.45,z-.011]]);
  }
  // Driver anchor [.112,.370,.375], hands at X-.363 / Y+.350.
  const wheelX=-.251, wheelY=.72;
  cabin.rod(black,[-.45,.669,seat],[wheelX,wheelY,seat],.035,.029,8);
  for (const s of [-1,1]) cabin.rod(black,[-.347,.694,seat],[-.324,.746,seat+s*.19],.009,.013,5);
  steeringWheel(car,[wheelX,wheelY,seat],.22,rim=>{
    const part=panels();
    part.single();
    const rimRing=(r:number,d:number)=>dial(wheelX+d,wheelY,seat,r,24);
    part.surface(pad,[rimRing(.156,0),rimRing(.165,-.015),rimRing(.182,-.013),
      rimRing(.188,.009),rimRing(.169,.018),rimRing(.156,0)],true);
    for (const angle of [0,Math.PI/2,Math.PI]) {
      const spoke=(r:number,w:number,d:number):P[]=>[-w,w].map(offset=>{
        const h=offset*Math.cos(angle)-r*Math.sin(angle);
        return [wheelX+d-.22*h,wheelY+h,seat+r*Math.cos(angle)+offset*Math.sin(angle)];
      });
      part.surface(alloy,[spoke(.044,.036,-.012),spoke(.093,.023,.002),spoke(.166,.02,.002)]);
      part.surface(black,[spoke(.061,.021,.005),spoke(.133,.012,.006)]);
      if (angle!==Math.PI/2) {
        part.surface(steel,[spoke(.104,.011,.008),spoke(.114,.011,.008)]);
        part.surface(alloy,[spoke(.105,.068,-.046),spoke(.13,.076,-.036)]);
      }
    }
    part.solid(black,[dial(-.273,wheelY,seat,.058),dial(-.227,wheelY,seat,.054)]);
    part.surface(steel,[dial(-.227,wheelY,seat,.047),dial(-.226,wheelY,seat,.043)],true);
    part.build(rim);
  });
  // PCM face, climate strip and inclined PDK tunnel. The centre of the
  // rubber cup mat is [.076,.497,0], with clearance for the takeaway rim.
  const panel=(y:number,w:number,d:number):P[]=>[-w,w].map(z=>[-.415-.18*(y-.652)+d,y,z]);
  cabin.surface(black,[panel(.53,.14,-.05),panel(.548,.14,0),panel(.721,.14,0),panel(.721,.14,-.052)]);
  cabin.surface(lens,[panel(.598,.101,.002),panel(.706,.101,.002)]);
  for (const y of [.616,.637,.658,.679]) cabin.surface(ice,[panel(y,.074,.003),panel(y+.004,.074,.003)]);
  for (const s of [-1,1]) {
    cabin.solid(steel,[dial(-.41,.613,s*.125,.015,10),dial(-.381,.613,s*.125,.014,10)]);
    for (const y of [.633,.653,.673,.693]) {
      const key=(h:number):P[]=>[.112,.13].map(w=>panel(h,w,.003)[s<0 ? 0 : 1]);
      cabin.surface(graphite,[key(y),key(y+.01)]);
    }
  }
  const tunnel=(x:number,y:number,w:number):P[]=>[[x,.202,-w],[x,y,-w],[x,y,w],[x,.202,w]];
  cabin.surface(insert,[tunnel(-.471,.56,.138),tunnel(-.361,.561,.131),tunnel(-.072,.494,.115),
    tunnel(.168,.494,.115),tunnel(.477,.51,.119)]);
  const consoleRow=(x:number,y:number,w:number):P[]=>[[x,y,-w],[x,y,w]];
  cabin.surface(black,[consoleRow(-.406,.564,.134),consoleRow(-.363,.566,.13),
    consoleRow(-.074,.499,.112),consoleRow(-.012,.497,.111)]);
  for (const s of [-1,1]) {
    const key=(x:number,l:number,w:number):P=>[x,.554-.232*(x+.3)+l,s*w];
    cabin.surface(alloy,[[key(-.362,0,.12),key(-.362,0,.13)],[key(-.067,0,.104),key(-.067,0,.114)]]);
    for (let i=0;i<6;i++) {
      const x=-.341+i*.042;
      cabin.surface(graphite,[x,x+.034].map(a=>[key(a,.003,.065),key(a,.003,.099)]));
      cabin.surface(ice,[x+.017,x+.02].map(a=>[key(a,.004,.072),key(a,.004,.088)]));
    }
  }
  const level=(x:number,y:number,r:number,w=r,slope=0)=>circle(12,(a,b)=>[x+a*r,y-slope*a*r,-b*w]);
  cabin.surface(alloy,[level(-.204,.535,.085,.062,.232),level(-.204,.54,.073,.054,.232)],true);
  cabin.surface(pad,[level(-.204,.54,.073,.054,.232),level(-.193,.606,.016)],true);
  cabin.solid(black,[level(-.194,.596,.024),level(-.205,.642,.038,.031),level(-.208,.663,.026,.028)]);
  cabin.face(alloy,level(-.208,.664,.022,.018));
  cabin.face(black,level(.076,.497,.062));
  cabin.surface(steel,[level(.076,.497,.062),level(.076,.506,.057)],true);
  cabin.box(leather,.312,.506,0,.302,.074,.219);
  const interior=new T.Group();
  interior.name="Cabin";
  cabin.build(interior);
  car.add(interior);
  return car;
}
