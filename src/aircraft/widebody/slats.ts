import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {shadow,silver,steel,type V} from "../jet/shape";
import type {WingUV} from "./wingFinish";
import {fullSlat} from "./highLift";
import {section,sectionDistance,skin,type Section} from "./wingPlan";

type Batch=ReturnType<typeof model>;
const origin:V=[0,0,0];

// Two inboard droop noses and six slats per side (Airbus A380 Flight
// Controls, high lift system). Both openings and tracks use these ribs.
export const leading=[[4.98,9.4],[9.45,14.2],[15.44,18.54],[18.59,21.48],[21.53,25.08],
  [26.31,30.54],[30.59,34.87],[34.92,38.79]] as const;
const supports=(a:number,b:number)=>[a+.19*(b-a),a+.81*(b-a)];
// Scale down both flanges inside the thin outboard sections.
const halfWidth=(t:number)=>Math.min(.175*t,.032+.052*t);
const halfHeight=(t:number)=>Math.min(.208*t,.037+.088*t);

// Chord fractions, estimated from a slotted airfoil section. The
// underside ends forward of the upper lip. The returning skin inside
// the slat wraps around the fixed D-nose with the drive retracted.
export const lowerLip=.083;
const railAxis=.11,arcRadius=.108,shoulder=.077,back=.066;
function rib(s:Section,side:number){
  const [z,lead,end,,t]=s;
  const y=skin(s,.14,side,0)[1];
  return (u:number,h:number):V=>[lead+u*(end-lead),y+h*t,side*z];
}

export function slatCove(s:Section,side:number){
  const p=rib(s,side);
  return [skin(s,.137,side),p(.131,.815),p(.113,.756),p(.092,.63),
    p(.076,.435),p(.068,.244),p(back,0),p(.068,-.28),p(.073,-.53),
    skin(s,lowerLip,side,-1)];
}

function noseRib(s:Section,side:number){
  const p=rib(s,side),t=s[4];
  const lip=.097+.05/t,base=.31+.049/t;
  return [skin(s,.14,side),p(.121,.721),p(.103,.602),p(.089,.45),
    p(shoulder+.049*lip*lip,lip),p(shoulder,0),p(shoulder+.015*base*base,-base),
    p(.084,-.644),...[.092,.112,.14].map(u=>skin(s,u,side,-1))];
}

const openings=leading.slice(2).flatMap(([a,b])=>supports(a,b).map(z=>{
  return {z,gap:halfWidth(section(z)[4])+.033};
}));
export const railStations=openings.map(o=>o.z);

// Unlike a slat the inboard nose is hinged, with a closed upper joint.
// Model just the exposed arc between lip and spar so the buried part
// of the cover cannot cross the two end ribs or the upper skin.
export const droopSteps=6,droopAngle=.356;
export function droopSeal(b:Batch,span:Section[],side:number){
  const row=(s:Section,face:number)=>{
    const start=skin(s,.137,side,face),end=skin(s,.14,side,face);
    return Array.from({length:droopSteps+1},(_,i):V=>{
      const t=i/droopSteps;
      return [start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t,start[2]];
    });
  };
  const upper=span.map(s=>row(s,1)),lower=span.map(s=>row(s,-1));
  b.addOwned(loft(upper,undefined,side>0),silver,origin);
  b.addOwned(loft(lower,undefined,side<0),shadow,origin);
  for(const i of [0,span.length-1])
    b.addOwned(loft([upper[i],lower[i]],undefined,(side<0)===(i===0)),steel,origin);
}

// Divide the fixed leading edge at both jambs of each rail. The lower
// lip needs extra clearance for the descending, swept running surface.
// Use the same top and bottom vertices as the wing box at every joint.
export function fixedNose(b:Batch,span:Section[],side:number,paint:WingUV){
  // The closed droop joint already joins the upper and lower skins.
  // Keep flat webs only in the gaps between devices. Their two corners
  // match the ends of the seal even when the spar twists under load.
  const hinged=leading.slice(0,2);
  const first=span.findIndex(s=>s[0]>=leading[2][0])-1;
  for(let i=1;i<=first;i++){
    const from=span[i-1],to=span[i];
    if(hinged.some(([a,b])=>from[0]>=a && to[0]<=b))continue;
    b.addOwned(loft([from,to].map(s=>[skin(s,.14,side),skin(s,.14,side,-1)]),undefined,side<0),steel,origin);
  }
  const stations=span.slice(first).concat(openings.flatMap(({z,gap})=>
    [z-gap,z+gap].map(u=>section(u)))).sort((a,b)=>a[0]-b[0]);
  const rows=stations.map(s=>{
    const z=s[0],points=noseRib(s,side);
    // Taper the rolled edge into a flat web beside each pylon and
    // out at the fence. Keep the skin clear of each fixed island.
    if(z<15.44 || (z>25.08 && z<26.31) || z>38.79)
      for(const p of points)p[0]=points[0][0];
    return points;
  });
  // Smooth the rolled surface across each slot before removing its faces.
  // Each band of the loft contains two indexed triangles per station pair.
  const shell=loft(rows,undefined,side<0);
  const bands=rows[0].length-1,cut=new Set<number>();
  for(const {z,gap} of openings){
    const index=(u:number)=>stations.findIndex(s=>Math.abs(s[0]-u)<1e-7);
    const left=index(z-gap),right=index(z+gap);
    for(let i=left;i<right;i++)cut.add(i);
    const hoop=rows.slice(left,right+1);
    const rim=[...hoop.map(r=>r[4]),rows[right][5],...hoop.reverse().map(r=>r[6]),rows[left][5],rows[left][4]];
    const depth=.14*section(z)[4];
    const inner=rim.map(([x,y,u]):V=>[x+depth,y,u+.014*(z*side-u)/gap]);
    b.addOwned(loft([rim,inner],undefined,side<0),shadow,origin);
  }
  shell.setIndex(Array.from(shell.index!.array).filter((_,i)=>{
    const quad=Math.floor(i/6),band=quad%bands;
    return (band!==4 && band!==5) || !cut.has(Math.floor(quad/bands));
  }));
  // Wrap the existing wear strips around the spar, keeping both
  // rows of fasteners centred on the cut-outs in each bay.
  // Mirror alternate bays so a joint cannot squeeze an entire texture
  // into the narrow strip of metal between adjacent slats.
  for(const [i,[a,end]] of leading.slice(2).entries()){
    const start=stations.findIndex(s=>s[0]===a);
    const bay=stations.slice(start,stations.findIndex(s=>s[0]===end)+1);
    paint.mark(b.vertices+start*(bands+1),"lower",bay,[0,.096,.21,.33,.43,.52,.67,.75,.81,.91,1],i%2===1);
  }
  b.addOwned(shell,silver,origin);
}

// The rail and its leading-edge panel turn around the same virtual
// centre. The rear of the curved rack stays inside the spar. At full
// extension its exposed length tapers towards the wingtip.
export const slatAngle=fullSlat*Math.PI/180;
export function trackRadius(z:number){
  const [,lead,end]=section(z);
  return arcRadius*(end-lead);
}
export function slatPivot(z:number){
  const s=section(z),p=rib(s,1)(railAxis,0);
  p[1]-=trackRadius(z);
  return p;
}
// The exposed arc runs from the moving cove to the fixed aperture.
// Locate its midpoint with the nominal centre of the two rounded faces.
export const rackCentre=.5*(Math.asin((shoulder-railAxis)/arcRadius)+Math.asin((back-railAxis)/arcRadius));

export function slatSlot(z:number){
  const s=section(z),profile=noseRib(s,1);
  const [hx,hy]=slatPivot(z),[x,y]=slatCove(s,1)[0],dx=x-hx,dy=y-hy;
  let last=NaN,width=0;
  function gap(extension:number){
    if(last===extension)return width;
    last=extension;
    const angle=extension*slatAngle,c=Math.cos(angle),h=Math.sin(angle);
    width=sectionDistance(profile,hx+dx*c-dy*h,hy+dx*h+dy*c);
    return width;
  }
  return {gap,closed:gap(0),full:gap(1)};
}

export function slatTracks(b:Batch,a:number,end:number,side:number){
  const stations=supports(a,end);
  const pivots=stations.map(slatPivot);
  for(const [i,station] of stations.entries()){
    const t=section(station)[4],r=trackRadius(station);
    const [x,y,z]=pivots[i];
    // The two flanges and web share edges. Keep the cross section
    // narrow enough to stay beneath the upper skin when retracted.
    const w=halfWidth(t),h=halfHeight(t);
    const row=(angle:number,dy:number,dz:number):V=>[
      x+(r+dy*h)*Math.sin(angle),y+(r+dy*h)*Math.cos(angle),z*side+dz*w
    ];
    // Two bright roller paths flank the recessed centre of the rail.
    // The web and both flanges share an arc through the actual aperture.
    const profile=[[1,-1],[1,-.43],[.94,-.35],[.94,.35],[1,.43],[1,1],
      [.66,1],[.66,.33],[-.66,.33],[-.66,1],[-1,1],[-1,-1],[-.66,-1],
      [-.66,-.33],[.66,-.33],[.66,-1],[1,-1]];
    const steps=[-.565,-.415,-.264,-.108,.048,.225];
    for(const [first,last,color] of [[0,1,silver],[1,4,"#707d87"],[4,5,silver],
      [5,7,steel],[7,8,shadow],[8,13,steel],[13,14,shadow],[14,16,steel]] as const){
      b.addOwned(loft(steps.map(angle=>profile.slice(first,last+1).map(([dy,dz])=>
        row(angle,dy,dz)))),color,origin);
    }
  }
  // A rack turns as one piece, including its two flanges.
  return (z:number)=>pivots[z>(a+end)*.5 ? 1:0];
}
