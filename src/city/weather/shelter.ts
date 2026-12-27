import { MathUtils } from "three";
import { marketRoof, pumpRoof } from "../fuel";

// Water reaches a short way in from the drip line. The open canopy
// admits more wind and wheel splash than the narrow entrance overhang.
const shelters=[
  {...pumpRoof,fade:2.8},
  {...marketRoof,fade:1.1},
];

export function exposure(x:number,z:number) {
  if(Math.abs(x-pumpRoof.x)>13 || Math.abs(z-pumpRoof.z)>24)return 1;
  for(const roof of shelters) {
    const edge=Math.min(roof.length/2-Math.abs(x-roof.x),roof.width/2-Math.abs(z-roof.z));
    if(edge>0)return 1-MathUtils.smoothstep(edge,0,roof.fade);
  }
  return 1;
}

// Metres from the rig origin. On the Sierra the front axle is much
// closer to that origin than the rear axle, particularly when reversing.
export type WheelStations={front:number;rear:number;half:number};
export function tireExposure(x:number,z:number,heading:number,wheels:WheelStations) {
  if(Math.abs(x-pumpRoof.x)>17 || Math.abs(z-pumpRoof.z)>28)return 1;
  const c=Math.cos(heading),s=Math.sin(heading);
  const dx=-s*wheels.half,dz=c*wheels.half;
  const fx=x+c*wheels.front,fz=z+s*wheels.front;
  const rx=x+c*wheels.rear,rz=z+s*wheels.rear;
  return .25*(exposure(fx+dx,fz+dz)+exposure(fx-dx,fz-dz)
    +exposure(rx+dx,rz+dz)+exposure(rx-dx,rz-dz));
}

// Sample at the reflected point, not at the light source. A lamp in
// the dry bay can still produce a streak on the wet approach.
export const shelterGLSL=`
  float roofDepth(vec2 p,vec2 center,vec2 halfSpan) {
    vec2 d=halfSpan-abs(p-center);
    return min(d.x,d.y);
  }
  float rainExposure(vec2 p) {
    return 1.${shelters.map(r=>`-smoothstep(0.,${r.fade},
      roofDepth(p,vec2(${r.x},${r.z}),vec2(${r.length/2},${r.width/2})))`).join("")};
  }
`;
