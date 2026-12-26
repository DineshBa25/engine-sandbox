import { newFlight, type Flight } from "./flight";

// Elapsed time has no readout in the hangar. Compare against the last
// published sample so a series of small movements still reaches the UI.
const hangarFields=(Object.keys(newFlight()) as (keyof Flight)[]).filter(key=>key!=="elapsed");

export function needsFlightReadout(s:Flight, previous:Flight) {
  if(s.runway || previous.runway || s.ignition || previous.ignition || s.rpm || previous.rpm)return true;
  for(const key of hangarFields) {
    if(s[key]===previous[key])continue;
    // The damped surfaces converge asymptotically. Use the same threshold
    // as the static hangar scene, keeping the pilot's input values exact.
    if((key==="aileron" || key==="elevator" || key==="rudder" || key==="pedal") &&
       Math.abs(s[key]-previous[key])<.0001)continue;
    return true;
  }
  return false;
}
