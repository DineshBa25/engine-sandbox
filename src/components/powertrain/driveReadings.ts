import type { DrivetrainTelemetry } from "../../engine";

export const parkingLimit = .15; // m/s, also the limit for changing transmissions

export function roadMph(state:DrivetrainTelemetry) {
  return Math.round(state.vehicleSpeed*2.23694);
}

// Keep the selected gear visible. Coasting and rollback can move the car
// in a direction that the letter on the shifter cannot convey.
export function travelCue(state:DrivetrainTelemetry) {
  // A slow slide under a set parking brake can still round to 0 mph.
  if (state.parkingBrake && state.vehicleSpeed>.03) return "Sliding";
  if (state.transmission===state.rollingGear || roadMph(state)===0) return;
  return state.rollingGear==="R" ? "Backward" : "Forward";
}

/** The studio displays scalar telemetry. The road also depends on city
 * activity that can change without any change in the drivetrain. */
export function studioReadoutChanged(previous:DrivetrainTelemetry, next:DrivetrainTelemetry) {
  if (next.running || next.engineRpm || next.vehicleSpeed) return true;
  for (const name in next) {
    const key=name as keyof DrivetrainTelemetry;
    if (next[key]!==previous[key]) return true;
  }
  for (const name in previous) if (!(name in next)) return true;
  return false;
}

export function shifterChanged(previous:DrivetrainTelemetry, next:DrivetrainTelemetry) {
  return previous.manual!==next.manual || previous.transmission!==next.transmission ||
    previous.gear!==next.gear || previous.clutchDown!==next.clutchDown ||
    !!previous.parkingBrake!==!!next.parkingBrake ||
    (previous.vehicleSpeed<=parkingLimit)!==(next.vehicleSpeed<=parkingLimit) ||
    travelCue(previous)!==travelCue(next);
}
