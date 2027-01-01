import {MathUtils} from "three";
import type {Pose} from "../plan";
import {growers,homesteads,picnicTable,tunnelCentres,yards} from "./farmGround";
import {standSite} from "./orchardArbor";

const yard=yards[0];
export const parasolRoof={...picnicTable,radius:1.77,rim:2.207,peak:2.69,base:yard.level-.09,
  lampRadius:1.47,lampHeight:2.044};
export const ciderRoof={x:yard.x+standSite.x,z:yard.z+standSite.z-.11,
  width:17*.235,half:1.135,peak:3.192,slope:Math.tan(.306)};
const porch={start:4.71,half:7.26,run:2.93,drop:.81,high:3.95};
const corner=Math.SQRT2-1;

// Rain extends 27 m around the eye. Even allowing for the kitchen
// extension, the volume can only meet one of the farmhouses at a time.
export function nearbyHouse(x:number,z:number){
  return x<735 ? undefined:homesteads.find(h=>Math.abs(h.x-x)<36 && Math.abs(h.z-z)<39);
}

// In this orientation the parasol has a rib on each coordinate axis.
// Measure along the two adjacent panel edges, including the short facet.
export function orchardRainGain(p:Pick<Pose,"x"|"z"|"height">){
  for(const g of growers){
    const end=30.5-Math.abs(p.z-g.z);
    if(end<=0 || p.height>g.level+5.51)continue;
    for(const u of tunnelCentres){
      const dx=Math.abs(p.x-g.x-u);
      if(dx<5.6 && p.height<g.level+1.36+4.15*Math.sqrt(1-(dx/5.6)**2))
        return 1-.58*MathUtils.smoothstep(Math.min(end,5.6-dx),0,2.92);
    }
  }
  const house=nearbyHouse(p.x,p.z);
  if(house){
    const out=(house.z-p.z)*house.side-porch.start;
    if(out>=0 && out<porch.run && p.height<house.level+porch.high-out*porch.drop/porch.run){
      const inside=Math.min(porch.half-Math.abs(p.x-house.x),porch.run-out);
      if(inside>0)return 1-.49*MathUtils.smoothstep(inside,0,1.3);
    }
  }
  if(Math.abs(p.x-yard.x-29)>12 || Math.abs(p.z-yard.z-3)>7 || p.height>yard.level+3.96)return 1;
  const t=parasolRoof,u=Math.abs(p.x-t.x),v=Math.abs(p.z-t.z);
  const edge=Math.max(u,v)+corner*Math.min(u,v);
  if(edge<t.radius && p.height<t.base+t.peak-(t.peak-t.rim)*edge/t.radius)
    return 1-.34*MathUtils.smoothstep(t.radius-edge,0,.85);
  const d=Math.abs(p.z-ciderRoof.z);
  if(d<ciderRoof.half && p.height<yard.level+ciderRoof.peak-d*ciderRoof.slope){
    const inside=Math.min(ciderRoof.width/2-Math.abs(p.x-ciderRoof.x),ciderRoof.half-d);
    return 1-.36*MathUtils.smoothstep(inside,0,.82);
  }
  return 1;
}

const t=parasolRoof;
// Mask each drop in world space. Rain beyond the awning remains visible
// from a sheltered bench, including when the player turns around.
export const orchardCoverGLSL=`
  if(farm.w!=0.){
    // Local +Z points into the garden. Test the gables separately so
    // rain can still fall in the inside corner beside the kitchen.
    vec3 q=p-farm.xyz;
    q.z*=farm.w;
    float rear=abs(q.z-7.2);
    float outFront=-q.z-${porch.start};
    if((abs(q.x)<7.68 && abs(q.z)<5.25 && q.y<9.37-abs(q.z)*.62917) ||
       (abs(q.x+3.2)<4.13 && rear<3.05 && q.y<5.16-rear*.58846) ||
       (abs(q.x)<${porch.half} && outFront>=0. && outFront<${porch.run} &&
        q.y<${porch.high}-outFront*${(porch.drop/porch.run).toFixed(6)}))exposure=0.;
  }
  if(p.x>1090. && p.x<3150. && p.y<17.){
    ${growers.map(g=>`
      if(abs(p.z-(${g.z.toFixed(4)}))<30.5){
        float bed=p.x-${(g.x+tunnelCentres[0]).toFixed(1)};
        float dx=abs(bed-13.*clamp(floor(bed/13.+.5),0.,3.))/5.6;
        if(dx<1. && p.y<${(g.level+1.36).toFixed(4)}+4.15*sqrt(1.-dx*dx))exposure=0.;
      }`).join("")}
  }
  if(abs(p.x-${ciderRoof.x.toFixed(2)})<14. && abs(p.z-(${ciderRoof.z.toFixed(3)}))<11. && p.y<${(yard.level+4).toFixed(3)}){
    vec2 seat=abs(p.xz-vec2(${t.x},${t.z.toFixed(4)}));
    float edge=max(seat.x,seat.y)+${corner.toFixed(6)}*min(seat.x,seat.y);
    if(edge<${t.radius} && p.y<${(t.base+t.peak).toFixed(4)}-edge*${((t.peak-t.rim)/t.radius).toFixed(6)})exposure=0.;
    vec2 stall=abs(p.xz-vec2(${ciderRoof.x.toFixed(2)},${ciderRoof.z.toFixed(4)}));
    if(stall.x<${ciderRoof.width/2} && stall.y<${ciderRoof.half} &&
        p.y<${(yard.level+ciderRoof.peak).toFixed(4)}-stall.y*${ciderRoof.slope.toFixed(6)})exposure=0.;
  }`;
