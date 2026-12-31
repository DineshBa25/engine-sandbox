import { MathUtils } from "three";
import { marketRoof, pumpRoof, pavilion, pavilionDepth, stationBlock } from "../fuel";
import { siteAt, type Garage } from "../parking/sites";

// Water reaches a short way in from the drip line. The open canopy
// admits more wind and wheel splash than the narrow entrance overhang.
const shelters=[
  {...pumpRoof,fade:2.8},
  {...marketRoof,fade:1.1},
];

export function exposure(x:number,z:number) {
  if(z>stationBlock.z)return 1-MathUtils.smoothstep(pavilionDepth(x,z),0,1.3);
  if(Math.abs(x-pumpRoof.x)>13 || Math.abs(z-pumpRoof.z)>24)return 1;
  for(const roof of shelters) {
    const edge=Math.min(roof.length/2-Math.abs(x-roof.x),roof.width/2-Math.abs(z-roof.z));
    if(edge>0)return 1-MathUtils.smoothstep(edge,0,roof.fade);
  }
  return 1;
}

// Use the local street level at each garage. The estate entrance is
// well above sea level. Rain can still reach the upper part of a ramp.
export const garageDrying={start:.08,end:2.55};
export function garageCover(garage:Garage|undefined,height:number) {
  return garage && !garage.above ? MathUtils.smoothstep(garage.base-height,garageDrying.start,garageDrying.end):0;
}

// Metres from the rig origin. On the Sierra the front axle is much
// closer to that origin than the rear axle, particularly when reversing.
export type WheelStations={front:number;rear:number;half:number;rearHalf?:number};
export function tireExposure(x:number,z:number,heading:number,wheels:WheelStations,height=0,pitch=0) {
  if(height || pitch) {
    const site=siteAt(x,z);
    if(site && !site.above) {
      // The pose origin can be off-centre. Project each axle separately
      // so the trailing pair retains wet grip longer when descending.
      const grade=-Math.sin(pitch);
      return 1-.5*(garageCover(site,height+grade*wheels.front)
        +garageCover(site,height+grade*wheels.rear));
    }
  }
  if(Math.abs(x-pumpRoof.x)>17 || z<pumpRoof.z-28 || z>pavilion.z+11)return 1;
  const c=Math.cos(heading),s=Math.sin(heading);
  const dx=-s*wheels.half,dz=c*wheels.half;
  const fx=x+c*wheels.front,fz=z+s*wheels.front;
  const rx=x+c*wheels.rear,rz=z+s*wheels.rear;
  return .25*(exposure(fx+dx,fz+dz)+exposure(fx-dx,fz-dz)
    +exposure(rx+dx,rz+dz)+exposure(rx-dx,rz-dz));
}

// Sample at the reflected point, not at the light source. A lamp in
// the dry bay can still produce a streak on the wet approach.
export const pavilionGLSL=`
  float pavilionDepth(vec2 p) {
    vec2 q=abs(p-vec2(${pavilion.x},${pavilion.z}));
    return ${pavilion.edge}-max(max(q.x,q.y),(q.x+q.y)*.70710678);
  }
`;
export const shelterGLSL=pavilionGLSL+`
  float roofDepth(vec2 p,vec2 center,vec2 halfSpan) {
    vec2 d=halfSpan-abs(p-center);
    return min(d.x,d.y);
  }
  float rainExposure(vec2 p) {
    return 1.-smoothstep(0.,1.3,pavilionDepth(p))${shelters.map(r=>`-smoothstep(0.,${r.fade},
      roofDepth(p,vec2(${r.x},${r.z}),vec2(${r.length/2},${r.width/2})))`).join("")};
  }
`;
