import { MathUtils } from "three";

// Match the road cameras' normal range until the horizon is fully overcast.
// At 3.25 optical depths FogExp2 transmits less than 0.003% of the surface.
// Interpolate the reciprocal so the clip plane retreats smoothly as it clears.
export const roadRange=14000;
export function roadVisibility(density:number,cloud:number) {
  const cover=MathUtils.smoothstep(cloud,.58,.82);
  if(!cover || density*roadRange<=3.25)return roadRange;
  return 1/MathUtils.lerp(1/roadRange,density/3.25,cover);
}
