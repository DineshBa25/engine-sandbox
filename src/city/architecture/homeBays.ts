// Shared by the facade shader and projecting trim, in metres from door centre.
export const bays={pitch:4,low:1.814,high:5.45,halfWidth:1.28,halfHeight:.781};
export const surround={jamb:bays.halfWidth+.1,head:bays.halfHeight+.136,sill:bays.halfHeight+.142};
export const garageOffset=9.5;
export const flank={pitch:3.75,garageStart:6.5,garageEnd:14.5,halfWidth:.795};

// Omit the front door bay on the first floor. The upper centre opening
// remains independent even on the short-portico and balcony styles.
export function frontOpenings(h:number) {
  const row=(y:number)=>[-bays.pitch,bays.pitch].map(x=>({x,y}));
  return h>6 ? [...row(bays.low),...row(bays.high),{x:0,y:bays.high}]:row(bays.low);
}

// Wall order from the street: front, right, back, left. Viewed from
// inside, opposite walls have reversed horizontal coordinates.
export function roomBays(side:number,upper:boolean,yaw:number){
  if(!(side%2))return (side===0 && !upper ? [-1,1]:[-1,0,1]).map(i=>i*bays.pitch);
  const garageSide=Math.cos(yaw)>0 ? 1:3;
  const centers=[-1.5,-.5,.5,1.5].map(i=>i*flank.pitch);
  return centers.filter(u=>upper || side!==garageSide ||
    (side===1 ? -u:u)+7.5+flank.halfWidth<flank.garageStart);
}
