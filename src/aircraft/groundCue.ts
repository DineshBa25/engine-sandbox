type GroundState = {ias:number; landingTime:number; pedal:number};

export function brakingOnRoll(s:GroundState) {
  // Ignore residual hydraulic pressure as the parking brake releases.
  return s.ias>=3 && s.pedal>=.05;
}

/** Show a rotation target only on a powered takeoff roll. Both aircraft
 * record landing time in simulation seconds, initially below zero. */
export function groundCue(s:GroundState, power:number, rotation:number, action="Rotate") {
  if (brakingOnRoll(s)) return "Braking";
  if (power < .75) {
    if (s.ias<=20) return "Taxi";
    return s.landingTime>=0 ? "Rollout" : "Ground roll";
  }
  return s.ias>=rotation ? action : "Rotate "+rotation+" kt";
}
