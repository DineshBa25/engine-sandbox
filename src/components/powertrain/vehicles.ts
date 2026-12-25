import { testDrives } from "./testDrives";
import type { Model } from "../../city/fleet/specs";

export const vehicles = {
  sierra: { name: "GMC Sierra 1500", label:"Sierra", edition: "Elevation / Crew cab", radius: .45, wheelbase: 3.804 },
  integra: { name: "Acura Integra", label:"Integra", edition: "2025 A-Spec / 1.5T / FWD", radius: .322, wheelbase: 2.736 },
  ...testDrives,
};
export type VehicleModel = keyof typeof vehicles;

export function isTestDrive(key:VehicleModel):key is Model {
  return Object.prototype.hasOwnProperty.call(testDrives,key);
}
function isVehicle(key:string|null):key is VehicleModel {
  return !!key && Object.prototype.hasOwnProperty.call(vehicles,key);
}

export function selectedModel(params=new URLSearchParams(location.search)): VehicleModel {
  const requested = params.get("vehicle");
  if (isVehicle(requested)) return requested;
  try {
    const saved=localStorage.getItem("sim.model");
    return isVehicle(saved) ? saved : "sierra";
  } catch { return "sierra"; }
}

/** Bare simulator links return to the previous car. An explicit vehicle
 * link selects its factory paint unless the link specifies a finish. */
export function selectedVehicle() {
  const params=new URLSearchParams(location.search);
  const model=selectedModel(params);
  let hex=params.get("paint");
  if(hex===null && !isVehicle(params.get("vehicle"))) {
    try {
      if(localStorage.getItem("sim.model")===model)hex=localStorage.getItem("sim.paint");
    } catch { /* The factory finish also works without storage. */ }
  }
  return {model,paint:hex && /^[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : ""};
}

// A-Spec CVT: published limits, SI torque and final drive. Target rpm and
// pulley response are approximations, not a factory control map.
export const cvt = { low: 2.645, high: .405, final: 5.048 };
export function pulleyRatio(wheelRpm: number, targetRpm: number, reverse: boolean, final=cvt.final) {
  const target = targetRpm / (Math.max(1, wheelRpm) * final);
  return reverse ? Math.max(1.265, Math.min(target, 1.859)) : Math.max(cvt.high, Math.min(cvt.low, target));
}
export function integraTorque(rpm: number) {
  if (rpm < 1800) return 120 + 140 * rpm / 1800;
  if (rpm <= 5000) return 260;
  return 260 - .023 * (rpm - 5000);
}
