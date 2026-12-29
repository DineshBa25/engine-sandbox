import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {shadow,silver,steel,type V} from "../jet/shape";
import {fullSlat} from "./highLift";
import {section,skin,travelScale,type Section} from "./wingPlan";

type Batch=ReturnType<typeof model>;
const origin:V=[0,0,0];

// Two inboard droop noses and six slats per side (Airbus A380 Flight
// Controls, high lift system). Both openings and tracks use these ribs.
export const leading=[[4.98,9.4],[9.45,14.2],[15.44,18.54],[18.59,21.48],[21.53,25.08],
  [26.31,30.54],[30.59,34.87],[34.92,38.79]] as const;
const supports=(a:number,b:number)=>[a+.19*(b-a),a+.81*(b-a)];
const halfWidth=(t:number)=>.032+.052*t;
const halfHeight=(t:number)=>.037+.088*t;

export function slatCove(s:Section,side:number){
  const top=skin(s,.137,side),bottom=skin(s,.137,side,-1);
  return [0,.28,.83,Math.PI/2,Math.PI-.83,Math.PI-.28,Math.PI].map((a):V=>[
    top[0]-.51*s[4]*Math.sin(a),bottom[1]+(top[1]-bottom[1])*(1+Math.cos(a))*.5,top[2]
  ]);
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
export function fixedNose(b:Batch,span:Section[],side:number){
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
    const [z,,,,t]=s;
    const top=skin(s,.14,side),bottom=skin(s,.14,side,-1);
    const round=(z>=15.44 && z<=25.08) || (z>=26.31 && z<=38.79);
    const radius=(top[1]-bottom[1])/2,mid=top[1]-radius;
    const lip=Math.min(.65*radius,halfHeight(t)+.022+.018*t);
    const base=Math.min(.81*radius,lip+.022+.057*t);
    const at=(h:number):V=>[top[0]-(round ? .386*t*Math.sqrt(1-(h/radius)**2):0),mid+h,z*side];
    return [top,at(.94*radius),at(.5*(.94*radius+lip)),at(lip),at(0),
      at(-base),at(-.5*(.94*radius+base)),at(-.94*radius),bottom];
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
    const rim=[...hoop.map(r=>r[3]),rows[right][4],...hoop.reverse().map(r=>r[5]),rows[left][4],rows[left][3]];
    const depth=.14*section(z)[4];
    const inner=rim.map(([x,y,u]):V=>[x+depth,y,u+.014*(z*side-u)/gap]);
    b.addOwned(loft([rim,inner],undefined,side<0),shadow,origin);
  }
  shell.setIndex(Array.from(shell.index!.array).filter((_,i)=>{
    const quad=Math.floor(i/6),band=quad%bands;
    return (band!==3 && band!==4) || !cut.has(Math.floor(quad/bands));
  }));
  b.addOwned(shell,steel,origin);
}

// The rail and its leading-edge panel turn around the same virtual
// centre. The rear of the curved rack stays inside the spar. At full
// extension its exposed length tapers towards the wingtip.
export const slatAngle=fullSlat*Math.PI/180;
export const trackRadius=(z:number)=>.93*travelScale(z)/Math.sin(slatAngle);
export function slatPivot(z:number){
  const p=skin(section(z),.14,1,0);
  p[1]-=trackRadius(z);
  return p;
}
export function slatTracks(b:Batch,a:number,end:number,side:number){
  for(const station of supports(a,end)){
    const t=section(station)[4],r=trackRadius(station);
    const [x,y,z]=slatPivot(station);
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
    const steps=[-.318,-.137,.051,.231,.42];
    for(const [first,last,color] of [[0,1,silver],[1,4,"#707d87"],[4,5,silver],
      [5,7,steel],[7,8,shadow],[8,13,steel],[13,14,shadow],[14,16,steel]] as const){
      b.addOwned(loft(steps.map(angle=>profile.slice(first,last+1).map(([dy,dz])=>
        row(angle,dy,dz)))),color,origin);
    }
  }
}
