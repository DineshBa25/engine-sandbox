// Both rudder panels turn about one swept spar. The section coordinate
// v is measured from the foot of the lower panel. Dimensions estimated.
export const spar=.763,top=1.102;
export function finPoint(u:number,v:number):[number,number]{
  return [56.7+8.66*v+u*(14.42-7.36*v),11.4+11.55*v];
}
export const rudderPanels=[
  [0,.49925],[.50075,top]
] as const;
export const rudderDegrees=(command:number)=>30*command;
export const rudderRate=72;
