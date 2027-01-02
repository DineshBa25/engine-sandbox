// D is a direct lead-in to the remote widebody stand. Distances east of
// runway 36 are positive here, negative Z in the shared world.
export const wideStand={
  // 30 m taxiway plus 20 m paved either side. Sweep the whole
  // nacelle past the runway corner, including the rear of the cowl.
  x:-1500, radius:46, lane:15, shoulder:20, stop:164,
  flare:65, apron:94, halfWidth:64, end:188, hold:82,
  // Continue straight after the turn. With the main trucks 60 m
  // from the threshold, the tail still has 22 m of pavement behind it.
  backtrack:74
};
// The tow pin rests in the centre of the equipment box ahead of W1.
export const tugHome=wideStand.stop+12;
export const standMasts=[wideStand.apron+13,wideStand.stop+3];
export const throat=wideStand.lane+wideStand.shoulder;
export function standWidth(east:number){
  const {flare,apron,halfWidth}=wideStand;
  const t=Math.max(0,Math.min(1,(east-flare)/(apron-flare)));
  return throat+(halfWidth-throat)*t;
}
export const standArc=wideStand.radius*Math.PI/2;
// Measured at the main trucks. Station zero is the runway tangent.
export function standPath(d:number){
  const {x,radius:r}=wideStand;
  if(d<=0)return {u:0,v:x+r-d,yaw:0};
  if(d>=standArc)return {u:r+d-standArc,v:x,yaw:-Math.PI/2};
  const a=d/r;
  return {u:r*(1-Math.cos(a)),v:x+r*(1-Math.sin(a)),yaw:-a};
}

// The two arcs share the straight along D. Reflect the lead-in about
// the taxiway axis for a nose-south push onto runway 18.
export function southPath(d:number){
  const p=standPath(d);
  return {u:p.u,v:2*wideStand.x-p.v,yaw:-Math.PI-p.yaw};
}
export const release18=southPath(-wideStand.backtrack).v;
