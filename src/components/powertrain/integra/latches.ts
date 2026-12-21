// The modeled handle, animation pivot and walk-up interaction share the
// same longitudinal coordinates in metres. Positive Z is the driver's left.
export const positions=[
  {row:"Front",x:-.838,z:.826,angle:1.105,handle:.141,span:1.18},
  {row:"Rear",x:.314,z:.798,angle:1.062,handle:.995,span:.89},
] as const;

export function doorName(row:typeof positions[number]["row"],side:number) {
  return `${row}${side>0 ? "Left":"Right"}Door` as const;
}

export const handles=positions.flatMap(hinge=>[1,-1].map(side=>({
  ...hinge,side,name:doorName(hinge.row,side),
})));
export type Latch="Hatch"|"Hood"|ReturnType<typeof doorName>;
export const latchLabels:Record<Latch,string>={
  Hood:"Hood",Hatch:"Hatch",FrontLeftDoor:"Driver door",FrontRightDoor:"Passenger door",
  RearLeftDoor:"Left rear door",RearRightDoor:"Right rear door",
};
export const isLatch=(key:unknown):key is Latch=>typeof key==="string" && Object.prototype.hasOwnProperty.call(latchLabels,key);
