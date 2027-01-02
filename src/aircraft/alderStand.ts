// D is a direct lead-in to the remote widebody stand. Distances east of
// runway 36 are positive here, negative Z in the shared world.
export const wideStand={
  // 30 m taxiway plus 15 m paved either side. The outer engine
  // envelope reaches 28.25 m from D's centre during the turn.
  x:-1500, radius:46, lane:15, shoulder:15, stop:164,
  flare:65, apron:94, halfWidth:54, end:188, hold:82
};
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
