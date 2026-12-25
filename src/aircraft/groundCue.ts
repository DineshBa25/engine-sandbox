type GroundState = {ias:number; landingTime:number};

/** Show a rotation target only on a powered takeoff roll. Both aircraft
 * record landing time in simulation seconds, initially below zero. */
export function groundCue(s:GroundState, power:number, rotation:number) {
  if (power < .75) return s.landingTime>=0 && s.ias>20 ? "Rollout" : "Taxi";
  return s.ias>=rotation ? "Rotate" : "Rotate "+rotation+" kt";
}
