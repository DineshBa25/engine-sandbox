import {onRunwaySurface,pavedHalfWidth,strip} from "./flight";
import {standWidth,wideStand} from "./alderStand";

// Metres in Port Alder. A and B open onto the terminal apron. C serves
// runway 36 arrivals via the narrower northern extension of the parallel.
export const arrivalExit={name:"C",x:-1300} as const;
export const exits=[{name:"A",x:-27},{name:"B",x:-550},arrivalExit] as const;
export const taxi={halfWidth:10,hold:-pavedHalfWidth-4,apron:-46,parallel:-66,radius:16,minX:-588,maxX:-8};
export const jetStand={x:-240,stop:-107,halfWidth:22};
// Tow eye of the tractor waiting beside J1, clear of the jet engines.
export const tugBay={x:jetStand.x+10.5,z:-98};
export const returnLane={
  cx:arrivalExit.x+taxi.radius,cz:taxi.parallel+taxi.radius,
  left:arrivalExit.x-taxi.halfWidth,
  upper:taxi.parallel+taxi.halfWidth,
  lower:taxi.parallel-taxi.halfWidth,
};

// Centerline and lateral offsets of C's elbow, from eastbound to southbound.
export function elbow(angle:number,offset=0){
  const radius=taxi.radius+offset;
  return {x:returnLane.cx-radius*Math.cos(angle),z:returnLane.cz-radius*Math.sin(angle)};
}

// Support the whole tire footprint where surfaces meet. Front and rear
// axles can occupy different pieces of pavement in the same turn.
export function paved(x:number,z:number,margin:number){
  return onRunwaySurface(x,z,margin) || taxiPavement(x,z,margin);
}

// Keep planned taxi operations clear of the emergency surface, including
// when only the nose wheel projects past the end of the runway.
export function taxiPavement(x:number,z:number,margin:number){
  if(x<strip.end+margin || x>strip.start-margin || z>pavedHalfWidth-margin)return false;
  if(z>=-pavedHalfWidth+margin)return true;
  if(x<returnLane.left)
    return -z<=wideStand.end-margin && Math.abs(x-wideStand.x)<=standWidth(-z-margin)-margin;
  if(x<taxi.minX+margin){
    if(x<returnLane.left+margin || z<returnLane.lower+margin)return false;
    const half=taxi.halfWidth-margin;
    if(z>=returnLane.cz)return Math.abs(x-arrivalExit.x)<=half;
    if(x>=returnLane.cx)return Math.abs(z-taxi.parallel)<=half;
    return Math.abs(Math.hypot(x-returnLane.cx,z-returnLane.cz)-taxi.radius)<=half;
  }
  if(z<=taxi.apron-margin){
    if(x>taxi.maxX-margin)return false;
    if(z>=-89+margin)return true;
    // The row of light aircraft is occupied. Only J1 has a jet lead-in.
    return Math.abs(x-jetStand.x)<=jetStand.halfWidth-margin && z>=-113+margin;
  }
  return exits.some(exit=>Math.abs(x-exit.x)<=taxi.halfWidth-margin);
}
