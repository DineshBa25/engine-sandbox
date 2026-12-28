// Metres of aft travel at the main hinge, and metres per screw turn.
export const screwLead=.024;
export function fowlerTravel(angle:number){
  const t=angle/40;
  return .5*t*(1.7-.7*t);
}

// The slats move through a sealed intermediate stop and a slotted
// landing position. The inboard Krueger flaps only use the first stroke.
export const leadingRate=.42;
export function kruegerAngle(leading:number){
  return 136*Math.min(leading,1);
}
export function slatAngle(leading:number){
  return 8*Math.min(leading,1)+14*Math.max(0,leading-1);
}
